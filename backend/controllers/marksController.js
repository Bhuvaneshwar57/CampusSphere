const { query, queryOne, withTransaction } = require('../config/db');
const { verifyProfessorSubjectAccess } = require('../middleware/roleMiddleware');
const { recordAudit } = require('../services/auditService');
const { createBulkNotifications } = require('../services/notificationService');

async function getMarksSheet(req, res, next) {
  try {
    const { subjectId, sectionId } = req.query;
    if (!subjectId || !sectionId) {
      return res.status(400).json({ success: false, message: 'subjectId and sectionId are required.' });
    }

    if (req.user.role === 'professor') {
      const allowed = await verifyProfessorSubjectAccess(req.user.professorId, subjectId, sectionId);
      if (!allowed) return res.status(403).json({ success: false, message: 'Access denied to this class.' });
    }

    const students = await query(
      `SELECT s.id AS student_id, s.usn, u.full_name, se.semester_id,
              im.id AS mark_id,
              IFNULL(im.ia1_marks, 0) AS ia1_marks,
              IFNULL(im.ia2_marks, 0) AS ia2_marks,
              IFNULL(im.ia3_marks, 0) AS ia3_marks,
              IFNULL(im.assignment_marks, 0) AS assignment_marks,
              IFNULL(im.lab_marks, 0) AS lab_marks,
              IFNULL(im.total_internal, 0) AS total_internal,
              IFNULL(im.max_internal, 50) AS max_internal,
              IFNULL(im.is_locked, 0) AS is_locked
       FROM student_enrollments se
       JOIN students s ON s.id = se.student_id
       JOIN users u ON u.id = s.user_id
       LEFT JOIN internal_marks im ON im.student_id = s.id AND im.subject_id = se.subject_id AND im.semester_id = se.semester_id
       WHERE se.subject_id = ? AND se.section_id = ?
       ORDER BY s.usn`,
      [subjectId, sectionId]
    );

    const avg = students.length
      ? Number((students.reduce((acc, s) => acc + Number(s.total_internal || 0), 0) / students.length).toFixed(2))
      : 0;

    return res.json({ success: true, classAverage: avg, students });
  } catch (err) {
    return next(err);
  }
}

async function saveBulkMarks(req, res, next) {
  try {
    const { subjectId, sectionId, entries = [] } = req.body;
    const allowed = await verifyProfessorSubjectAccess(req.user.professorId, subjectId, sectionId);
    if (!allowed) return res.status(403).json({ success: false, message: 'Access denied to this class.' });

    const sub = await queryOne('SELECT semester_id, code, name FROM subjects WHERE id = ?', [subjectId]);
    if (!sub) return res.status(404).json({ success: false, message: 'Subject not found.' });

    const updatedUsers = [];

    await withTransaction(async (conn) => {
      for (const row of entries) {
        const ia1 = Number(row.ia1_marks || 0);
        const ia2 = Number(row.ia2_marks || 0);
        const ia3 = Number(row.ia3_marks || 0);
        const asg = Number(row.assignment_marks || 0);
        const lab = Number(row.lab_marks || 0);
        // Best 2 of 3 IAs averaged (out of 25) + assignment/lab scaled cleanly or direct total_internal if provided
        const bestTwoAvg = (ia1 + ia2 + ia3 - Math.min(ia1, ia2, ia3)) / 2;
        const computedTotal =
          row.total_internal !== undefined && row.total_internal !== ''
            ? Number(row.total_internal)
            : Number(Math.min(50, bestTwoAvg + asg * 0.5 + lab * 0.5).toFixed(2));

        const [existingRows] = await conn.execute(
          'SELECT * FROM internal_marks WHERE student_id = ? AND subject_id = ? AND semester_id = ?',
          [row.student_id, subjectId, sub.semester_id]
        );
        const prev = existingRows[0] || null;

        await conn.execute(
          `INSERT INTO internal_marks
           (student_id, subject_id, semester_id, professor_id, ia1_marks, ia2_marks, ia3_marks, assignment_marks, lab_marks, total_internal, max_internal)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 50.00)
           ON DUPLICATE KEY UPDATE
             ia1_marks = VALUES(ia1_marks),
             ia2_marks = VALUES(ia2_marks),
             ia3_marks = VALUES(ia3_marks),
             assignment_marks = VALUES(assignment_marks),
             lab_marks = VALUES(lab_marks),
             total_internal = VALUES(total_internal),
             professor_id = VALUES(professor_id)`,
          [row.student_id, subjectId, sub.semester_id, req.user.professorId, ia1, ia2, ia3, asg, lab, computedTotal]
        );

        await recordAudit({
          userId: req.user.id,
          action: prev ? 'INTERNAL_MARKS_UPDATED' : 'INTERNAL_MARKS_CREATED',
          entityType: 'internal_marks',
          entityId: `${row.student_id}-${subjectId}`,
          oldValues: prev ? { total_internal: prev.total_internal, ia1: prev.ia1_marks, ia2: prev.ia2_marks } : null,
          newValues: { total_internal: computedTotal, ia1, ia2, ia3, asg, lab },
          ipAddress: req.ip,
        });

        const [stu] = await conn.execute('SELECT user_id FROM students WHERE id = ?', [row.student_id]);
        if (stu[0]) updatedUsers.push(stu[0].user_id);
      }
    });

    await createBulkNotifications(updatedUsers, {
      category: 'exam',
      title: `Internal Marks Updated: ${sub.code}`,
      message: `Your internal assessment marks for ${sub.name} have been updated.`,
      link: '/student/internal-marks',
    });

    return res.json({ success: true, message: 'Internal marks saved with audit log.' });
  } catch (err) {
    return next(err);
  }
}

async function getMarksAuditHistory(req, res, next) {
  try {
    const logs = await query(
      `SELECT al.*, u.full_name AS actor_name
       FROM audit_logs al
       LEFT JOIN users u ON u.id = al.user_id
       WHERE al.entity_type = 'internal_marks'
       ORDER BY al.created_at DESC
       LIMIT 40`
    );
    return res.json({ success: true, logs });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getMarksSheet,
  saveBulkMarks,
  getMarksAuditHistory,
};
