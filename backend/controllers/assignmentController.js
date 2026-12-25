const { query, queryOne } = require('../config/db');
const { verifyProfessorSubjectAccess } = require('../middleware/roleMiddleware');
const { createBulkNotifications, createNotification } = require('../services/notificationService');
const { recordAudit } = require('../services/auditService');

async function listAssignments(req, res, next) {
  try {
    const { subjectId, status } = req.query;
    const params = [];
    let sql = `
      SELECT a.*, sub.code AS subject_code, sub.name AS subject_name,
             sec.name AS section_name, u.full_name AS professor_name`;

    if (req.user.role === 'student') {
      sql += `, asub.id AS submission_id, asub.file_url AS submission_file_url, asub.file_name AS submission_file_name,
                asub.student_notes, asub.submitted_at, asub.marks_obtained, asub.feedback, asub.status AS submission_status`;
    } else {
      sql += `, (SELECT COUNT(*) FROM assignment_submissions s2 WHERE s2.assignment_id = a.id) AS submission_count,
                (SELECT COUNT(*) FROM student_enrollments se2 WHERE se2.subject_id = a.subject_id AND se2.section_id = a.section_id) AS total_students,
                (SELECT COUNT(*) FROM assignment_submissions s3 WHERE s3.assignment_id = a.id AND s3.status = 'submitted') AS pending_evaluations`;
    }

    sql += `
      FROM assignments a
      JOIN subjects sub ON sub.id = a.subject_id
      JOIN sections sec ON sec.id = a.section_id
      JOIN professors p ON p.id = a.professor_id
      JOIN users u ON u.id = p.user_id`;

    if (req.user.role === 'student') {
      sql += `
      JOIN student_enrollments se ON se.subject_id = a.subject_id AND se.section_id = a.section_id AND se.student_id = ?
      LEFT JOIN assignment_submissions asub ON asub.assignment_id = a.id AND asub.student_id = ?
      WHERE a.is_published = 1`;
      params.push(req.user.studentId, req.user.studentId);
    } else if (req.user.role === 'professor') {
      sql += ' WHERE a.professor_id = ?';
      params.push(req.user.professorId);
    } else if (req.user.role === 'hod') {
      sql += ' WHERE sub.department_id = ?';
      params.push(req.user.departmentId);
    } else {
      sql += ' WHERE 1=1';
    }

    if (subjectId) {
      sql += ' AND a.subject_id = ?';
      params.push(subjectId);
    }

    if (req.user.role === 'student' && status) {
      if (status === 'pending') {
        sql += ' AND asub.id IS NULL';
      } else {
        sql += ' AND asub.status = ?';
        params.push(status);
      }
    }

    sql += ' ORDER BY a.due_date ASC';
    const assignments = await query(sql, params);
    return res.json({ success: true, assignments });
  } catch (err) {
    return next(err);
  }
}

async function createAssignment(req, res, next) {
  try {
    const { subjectId, sectionId, title, instructions, maxMarks = 20, dueDate, allowResubmission = true } = req.body;

    if (req.user.role === 'professor') {
      const allowed = await verifyProfessorSubjectAccess(req.user.professorId, subjectId, sectionId);
      if (!allowed) {
        return res.status(403).json({ success: false, message: 'You are not assigned to this subject and section.' });
      }
    }

    const attachmentUrl = req.file ? `/api/files/assignments/${req.file.filename}` : null;
    const attachmentName = req.file ? req.file.originalname : null;

    const result = await query(
      `INSERT INTO assignments (subject_id, section_id, professor_id, title, instructions, max_marks, due_date, attachment_url, attachment_name, allow_resubmission)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        subjectId,
        sectionId,
        req.user.professorId,
        title,
        instructions,
        Number(maxMarks),
        dueDate,
        attachmentUrl,
        attachmentName,
        allowResubmission === 'false' || allowResubmission === false ? 0 : 1,
      ]
    );

    const enrolled = await query(
      `SELECT DISTINCT s.user_id
       FROM student_enrollments se
       JOIN students s ON s.id = se.student_id
       WHERE se.subject_id = ? AND se.section_id = ?`,
      [subjectId, sectionId]
    );
    await createBulkNotifications(
      enrolled.map((e) => e.user_id),
      {
        category: 'assignment',
        title: `New Assignment: ${title}`,
        message: `Due on ${dueDate}. Max marks: ${maxMarks}.`,
        link: '/student/assignments',
      }
    );

    await recordAudit({
      userId: req.user.id,
      action: 'ASSIGNMENT_CREATED',
      entityType: 'assignments',
      entityId: result.insertId,
      newValues: { title, subjectId, sectionId, dueDate },
      ipAddress: req.ip,
    });

    const assignment = await queryOne('SELECT * FROM assignments WHERE id = ?', [result.insertId]);
    return res.status(201).json({ success: true, message: 'Assignment created successfully.', assignment });
  } catch (err) {
    return next(err);
  }
}

async function deleteAssignment(req, res, next) {
  try {
    const existing = await queryOne('SELECT * FROM assignments WHERE id = ?', [req.params.id]);
    if (!existing) return res.status(404).json({ success: false, message: 'Assignment not found.' });
    if (req.user.role === 'professor' && existing.professor_id !== req.user.professorId) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }
    await query('DELETE FROM assignments WHERE id = ?', [req.params.id]);
    return res.json({ success: true, message: 'Assignment deleted.' });
  } catch (err) {
    return next(err);
  }
}

async function submitAssignment(req, res, next) {
  try {
    const assignmentId = req.params.id;
    const studentId = req.user.studentId;
    const { studentNotes = '' } = req.body;

    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please attach a submission file.' });
    }

    const assignment = await queryOne(
      `SELECT a.*
       FROM assignments a
       JOIN student_enrollments se ON se.subject_id = a.subject_id AND se.section_id = a.section_id
       WHERE a.id = ? AND se.student_id = ?`,
      [assignmentId, studentId]
    );

    if (!assignment) {
      return res.status(404).json({ success: false, message: 'Assignment not found for your enrolled section.' });
    }

    const existing = await queryOne(
      'SELECT * FROM assignment_submissions WHERE assignment_id = ? AND student_id = ?',
      [assignmentId, studentId]
    );

    if (existing && !assignment.allow_resubmission && existing.status !== 'resubmit_requested') {
      return res.status(400).json({ success: false, message: 'Resubmission is not permitted for this assignment.' });
    }

    const fileUrl = `/api/files/submissions/${req.file.filename}`;
    const fileName = req.file.originalname;
    const isLate = new Date() > new Date(assignment.due_date);
    const nextStatus = isLate ? 'late' : 'submitted';

    if (existing) {
      await query(
        `UPDATE assignment_submissions
         SET file_url = ?, file_name = ?, student_notes = ?, submitted_at = NOW(), status = ?
         WHERE id = ?`,
        [fileUrl, fileName, studentNotes, nextStatus, existing.id]
      );
    } else {
      await query(
        `INSERT INTO assignment_submissions (assignment_id, student_id, file_url, file_name, student_notes, status)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [assignmentId, studentId, fileUrl, fileName, studentNotes, nextStatus]
      );
    }

    const prof = await queryOne('SELECT user_id FROM professors WHERE id = ?', [assignment.professor_id]);
    if (prof) {
      await createNotification({
        userId: prof.user_id,
        category: 'assignment',
        title: `Submission Received: ${assignment.title}`,
        message: `${req.user.fullName} (${req.user.usn}) uploaded a solution.`,
        link: '/professor/evaluations',
      });
    }

    return res.json({
      success: true,
      message: existing ? 'Assignment resubmitted successfully.' : 'Assignment submitted successfully.',
    });
  } catch (err) {
    return next(err);
  }
}

async function getSubmissions(req, res, next) {
  try {
    const assignment = await queryOne('SELECT * FROM assignments WHERE id = ?', [req.params.id]);
    if (!assignment) return res.status(404).json({ success: false, message: 'Assignment not found.' });
    if (req.user.role === 'professor' && assignment.professor_id !== req.user.professorId) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    const submissions = await query(
      `SELECT s.id AS student_id, s.usn, u.full_name, u.email,
              asub.id AS submission_id, asub.file_url, asub.file_name, asub.student_notes,
              asub.submitted_at, asub.marks_obtained, asub.feedback, asub.status, asub.evaluated_at
       FROM student_enrollments se
       JOIN students s ON s.id = se.student_id
       JOIN users u ON u.id = s.user_id
       LEFT JOIN assignment_submissions asub ON asub.assignment_id = ? AND asub.student_id = s.id
       WHERE se.subject_id = ? AND se.section_id = ?
       ORDER BY s.usn`,
      [assignment.id, assignment.subject_id, assignment.section_id]
    );

    return res.json({ success: true, assignment, submissions });
  } catch (err) {
    return next(err);
  }
}

async function evaluateSubmission(req, res, next) {
  try {
    const { submissionId } = req.params;
    const { marksObtained, feedback = '', status = 'evaluated' } = req.body;

    const submission = await queryOne(
      `SELECT asub.*, a.professor_id, a.title AS assignment_title, a.max_marks, s.user_id AS student_user_id
       FROM assignment_submissions asub
       JOIN assignments a ON a.id = asub.assignment_id
       JOIN students s ON s.id = asub.student_id
       WHERE asub.id = ?`,
      [submissionId]
    );

    if (!submission) return res.status(404).json({ success: false, message: 'Submission not found.' });
    if (req.user.role === 'professor' && submission.professor_id !== req.user.professorId) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    if (marksObtained !== undefined && marksObtained !== null && Number(marksObtained) > Number(submission.max_marks)) {
      return res.status(400).json({
        success: false,
        message: `Marks cannot exceed max marks (${submission.max_marks}).`,
      });
    }

    const allowedStatus = ['evaluated', 'resubmit_requested'].includes(status) ? status : 'evaluated';
    await query(
      `UPDATE assignment_submissions
       SET marks_obtained = ?, feedback = ?, status = ?, evaluated_by = ?, evaluated_at = NOW()
       WHERE id = ?`,
      [
        marksObtained !== undefined && marksObtained !== '' ? Number(marksObtained) : null,
        feedback,
        allowedStatus,
        req.user.professorId,
        submissionId,
      ]
    );

    await createNotification({
      userId: submission.student_user_id,
      category: 'assignment',
      title: allowedStatus === 'resubmit_requested' ? `Resubmission Requested: ${submission.assignment_title}` : `Assignment Evaluated: ${submission.assignment_title}`,
      message: allowedStatus === 'resubmit_requested' ? `Feedback: ${feedback}` : `Score: ${marksObtained}/${submission.max_marks}. ${feedback}`,
      link: '/student/assignments',
    });

    await recordAudit({
      userId: req.user.id,
      action: 'ASSIGNMENT_EVALUATED',
      entityType: 'assignment_submissions',
      entityId: submissionId,
      newValues: { marksObtained, status: allowedStatus },
      ipAddress: req.ip,
    });

    return res.json({ success: true, message: 'Evaluation saved successfully.' });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listAssignments,
  createAssignment,
  deleteAssignment,
  submitAssignment,
  getSubmissions,
  evaluateSubmission,
};
