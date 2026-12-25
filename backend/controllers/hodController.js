const { query, queryOne, withTransaction } = require('../config/db');
const { recordAudit } = require('../services/auditService');
const { createNotification } = require('../services/notificationService');

async function getDashboard(req, res, next) {
  try {
    const deptId = req.user.departmentId;

    const department = await queryOne('SELECT * FROM departments WHERE id = ?', [deptId]);
    const counts = await queryOne(
      `SELECT
        (SELECT COUNT(*) FROM students s JOIN users u ON u.id = s.user_id WHERE s.department_id = ? AND u.is_active = 1) AS total_students,
        (SELECT COUNT(*) FROM professors p JOIN users u ON u.id = p.user_id WHERE p.department_id = ? AND u.is_active = 1) AS total_professors,
        (SELECT COUNT(*) FROM subjects WHERE department_id = ? AND is_active = 1) AS total_subjects,
        (SELECT COUNT(*) FROM approval_requests WHERE department_id = ? AND status = 'pending') AS pending_approvals`,
      [deptId, deptId, deptId, deptId]
    );

    const semesterCounts = await query(
      `SELECT sem.number AS semester_number, sem.name AS semester_name, sem.is_active, COUNT(s.id) AS student_count
       FROM semesters sem
       LEFT JOIN students s ON s.current_semester_id = sem.id AND s.department_id = ?
       GROUP BY sem.id, sem.number, sem.name, sem.is_active
       HAVING student_count > 0 OR sem.is_active = 1
       ORDER BY sem.number`,
      [deptId]
    );

    const deptAttendanceRow = await queryOne(
      `SELECT ROUND(IFNULL(SUM(CASE WHEN a.status IN ('present','on_duty') THEN 1 ELSE 0 END) * 100.0 / NULLIF(COUNT(a.id), 0), 100), 1) AS dept_attendance
       FROM attendance a
       JOIN students s ON s.id = a.student_id
       WHERE s.department_id = ?`,
      [deptId]
    );

    const lowAttendanceStudents = await query(
      `SELECT s.id AS student_id, s.usn, u.full_name, sem.number AS semester_number, sec.name AS section_name,
              ROUND(SUM(CASE WHEN a.status IN ('present','on_duty') THEN 1 ELSE 0 END) * 100.0 / COUNT(a.id), 1) AS attendance_pct
       FROM students s
       JOIN users u ON u.id = s.user_id
       JOIN semesters sem ON sem.id = s.current_semester_id
       JOIN sections sec ON sec.id = s.section_id
       JOIN attendance a ON a.student_id = s.id
       WHERE s.department_id = ?
       GROUP BY s.id, s.usn, u.full_name, sem.number, sec.name
       HAVING attendance_pct < 75
       ORDER BY attendance_pct ASC
       LIMIT 10`,
      [deptId]
    );

    const subjectPerformance = await query(
      `SELECT sub.code, sub.name,
              ROUND(IFNULL(AVG(im.total_internal), 0), 1) AS avg_internal,
              ROUND(IFNULL((
                SELECT SUM(CASE WHEN a.status IN ('present','on_duty') THEN 1 ELSE 0 END) * 100.0 / NULLIF(COUNT(a.id), 0)
                FROM attendance a WHERE a.subject_id = sub.id
              ), 0), 1) AS attendance_pct
       FROM subjects sub
       LEFT JOIN internal_marks im ON im.subject_id = sub.id
       WHERE sub.department_id = ? AND sub.is_active = 1
       GROUP BY sub.id, sub.code, sub.name
       ORDER BY sub.code`,
      [deptId]
    );

    const facultyWorkload = await query(
      `SELECT p.id, p.faculty_id, u.full_name, p.designation,
              COUNT(ps.id) AS assigned_sections,
              IFNULL(SUM(ps.weekly_hours), 0) AS total_weekly_hours
       FROM professors p
       JOIN users u ON u.id = p.user_id
       LEFT JOIN professor_subjects ps ON ps.professor_id = p.id
       WHERE p.department_id = ?
       GROUP BY p.id, p.faculty_id, u.full_name, p.designation
       ORDER BY total_weekly_hours DESC`,
      [deptId]
    );

    return res.json({
      success: true,
      data: {
        department,
        stats: {
          ...counts,
          deptAttendance: Number(deptAttendanceRow?.dept_attendance || 100),
          lowAttendanceCount: lowAttendanceStudents.length,
        },
        semesterCounts,
        lowAttendanceStudents,
        subjectPerformance,
        facultyWorkload,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function getStudents(req, res, next) {
  try {
    const deptId = req.user.departmentId;
    const { semesterId, sectionId, search, supportOnly } = req.query;

    let sql = `
      SELECT s.id AS student_id, s.usn, s.admission_number, u.full_name, u.email, u.phone, u.is_active,
             sem.id AS semester_id, sem.number AS semester_number, sem.name AS semester_name,
             sec.id AS section_id, sec.name AS section_name,
             ROUND(IFNULL((
               SELECT SUM(CASE WHEN a.status IN ('present','on_duty') THEN 1 ELSE 0 END) * 100.0 / NULLIF(COUNT(a.id), 0)
               FROM attendance a WHERE a.student_id = s.id
             ), 100), 1) AS attendance_pct,
             ROUND(IFNULL((
               SELECT AVG(im.total_internal) FROM internal_marks im WHERE im.student_id = s.id
             ), 0), 1) AS avg_internal
      FROM students s
      JOIN users u ON u.id = s.user_id
      JOIN semesters sem ON sem.id = s.current_semester_id
      JOIN sections sec ON sec.id = s.section_id
      WHERE s.department_id = ?`;
    const params = [deptId];

    if (semesterId) {
      sql += ' AND s.current_semester_id = ?';
      params.push(semesterId);
    }
    if (sectionId) {
      sql += ' AND s.section_id = ?';
      params.push(sectionId);
    }
    if (search) {
      sql += ' AND (s.usn LIKE ? OR u.full_name LIKE ? OR u.email LIKE ?)';
      const like = `%${search}%`;
      params.push(like, like, like);
    }
    if (supportOnly === 'true') {
      sql += ' HAVING attendance_pct < 75 OR avg_internal < 28';
    }

    sql += ' ORDER BY sem.number, sec.name, s.usn';
    const students = await query(sql, params);
    return res.json({ success: true, students });
  } catch (err) {
    return next(err);
  }
}

async function getProfessors(req, res, next) {
  try {
    const deptId = req.user.departmentId;
    const professors = await query(
      `SELECT p.*, u.full_name, u.email, u.phone, u.is_active, u.last_login_at,
              IFNULL(SUM(ps.weekly_hours), 0) AS total_weekly_hours,
              COUNT(ps.id) AS assignment_count
       FROM professors p
       JOIN users u ON u.id = p.user_id
       LEFT JOIN professor_subjects ps ON ps.professor_id = p.id
       WHERE p.department_id = ?
       GROUP BY p.id
       ORDER BY u.full_name`,
      [deptId]
    );

    const assignments = await query(
      `SELECT ps.*, sub.code AS subject_code, sub.name AS subject_name,
              sem.number AS semester_number, sec.name AS section_name,
              u.full_name AS professor_name
       FROM professor_subjects ps
       JOIN professors p ON p.id = ps.professor_id
       JOIN users u ON u.id = p.user_id
       JOIN subjects sub ON sub.id = ps.subject_id
       JOIN semesters sem ON sem.id = ps.semester_id
       JOIN sections sec ON sec.id = ps.section_id
       WHERE p.department_id = ?
       ORDER BY sem.number, sub.code, sec.name`,
      [deptId]
    );

    return res.json({ success: true, professors, assignments });
  } catch (err) {
    return next(err);
  }
}

async function assignProfessorSubject(req, res, next) {
  try {
    const deptId = req.user.departmentId;
    const { professorId, subjectId, semesterId, sectionId, weeklyHours = 4 } = req.body;

    const prof = await queryOne('SELECT id, department_id FROM professors WHERE id = ?', [professorId]);
    const sub = await queryOne('SELECT id, department_id FROM subjects WHERE id = ?', [subjectId]);
    if (!prof || prof.department_id !== deptId || !sub || sub.department_id !== deptId) {
      return res.status(403).json({ success: false, message: 'Professor and subject must belong to your department.' });
    }

    const ay = await queryOne('SELECT id FROM academic_years WHERE is_current = 1 LIMIT 1');
    const academicYearId = ay?.id || 2;

    await query(
      `INSERT INTO professor_subjects (professor_id, subject_id, semester_id, section_id, academic_year_id, weekly_hours)
       VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE weekly_hours = VALUES(weekly_hours)`,
      [professorId, subjectId, semesterId, sectionId, academicYearId, Number(weeklyHours)]
    );

    await recordAudit({
      userId: req.user.id,
      action: 'PROFESSOR_SUBJECT_ASSIGNED',
      entityType: 'professor_subjects',
      newValues: { professorId, subjectId, semesterId, sectionId, weeklyHours },
      ipAddress: req.ip,
    });

    return res.status(201).json({ success: true, message: 'Subject assigned to professor.' });
  } catch (err) {
    return next(err);
  }
}

async function removeProfessorAssignment(req, res, next) {
  try {
    const deptId = req.user.departmentId;
    const row = await queryOne(
      `SELECT ps.id FROM professor_subjects ps
       JOIN professors p ON p.id = ps.professor_id
       WHERE ps.id = ? AND p.department_id = ?`,
      [req.params.id, deptId]
    );
    if (!row) return res.status(404).json({ success: false, message: 'Assignment not found in your department.' });
    await query('DELETE FROM professor_subjects WHERE id = ?', [req.params.id]);
    return res.json({ success: true, message: 'Faculty subject assignment removed.' });
  } catch (err) {
    return next(err);
  }
}

async function getDepartmentMeta(req, res, next) {
  try {
    const deptId = req.user.departmentId;
    const subjects = await query(
      `SELECT sub.*, sem.number AS semester_number, sem.name AS semester_name
       FROM subjects sub
       JOIN semesters sem ON sem.id = sub.semester_id
       WHERE sub.department_id = ?
       ORDER BY sem.number, sub.code`,
      [deptId]
    );
    const sections = await query(
      `SELECT sec.*, sem.number AS semester_number, sem.name AS semester_name,
              (SELECT COUNT(*) FROM students s WHERE s.section_id = sec.id) AS student_count
       FROM sections sec
       JOIN semesters sem ON sem.id = sec.semester_id
       WHERE sec.department_id = ?
       ORDER BY sem.number, sec.name`,
      [deptId]
    );
    const semesters = await query('SELECT * FROM semesters ORDER BY number');
    return res.json({ success: true, subjects, sections, semesters });
  } catch (err) {
    return next(err);
  }
}

async function createSubject(req, res, next) {
  try {
    const deptId = req.user.departmentId;
    const { code, name, semesterId, credits = 4, subjectType = 'theory', syllabusSummary = '' } = req.body;
    const result = await query(
      `INSERT INTO subjects (code, name, department_id, semester_id, credits, subject_type, syllabus_summary)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [code.toUpperCase(), name, deptId, semesterId, Number(credits), subjectType, syllabusSummary]
    );
    return res.status(201).json({ success: true, message: 'Subject created.', id: result.insertId });
  } catch (err) {
    return next(err);
  }
}

async function updateSubject(req, res, next) {
  try {
    const deptId = req.user.departmentId;
    const { name, credits, subjectType, syllabusSummary, isActive } = req.body;
    const result = await query(
      `UPDATE subjects
       SET name = COALESCE(?, name),
           credits = COALESCE(?, credits),
           subject_type = COALESCE(?, subject_type),
           syllabus_summary = COALESCE(?, syllabus_summary),
           is_active = COALESCE(?, is_active)
       WHERE id = ? AND department_id = ?`,
      [name ?? null, credits ?? null, subjectType ?? null, syllabusSummary ?? null, isActive ?? null, req.params.id, deptId]
    );
    if (!result.affectedRows) return res.status(404).json({ success: false, message: 'Subject not found in your department.' });
    return res.json({ success: true, message: 'Subject updated.' });
  } catch (err) {
    return next(err);
  }
}

async function createSection(req, res, next) {
  try {
    const deptId = req.user.departmentId;
    const { semesterId, name, roomNumber = '', capacity = 60 } = req.body;
    const result = await query(
      'INSERT INTO sections (department_id, semester_id, name, room_number, capacity) VALUES (?, ?, ?, ?, ?)',
      [deptId, semesterId, name.toUpperCase(), roomNumber, Number(capacity)]
    );
    return res.status(201).json({ success: true, message: 'Section created.', id: result.insertId });
  } catch (err) {
    return next(err);
  }
}

async function getTimetables(req, res, next) {
  try {
    const deptId = req.user.departmentId;
    const { sectionId } = req.query;
    let sql = `
      SELECT t.*, sub.code AS subject_code, sub.name AS subject_name,
             sec.name AS section_name, sem.number AS semester_number,
             u.full_name AS professor_name
      FROM timetables t
      JOIN subjects sub ON sub.id = t.subject_id
      JOIN sections sec ON sec.id = t.section_id
      JOIN semesters sem ON sem.id = t.semester_id
      JOIN professors p ON p.id = t.professor_id
      JOIN users u ON u.id = p.user_id
      WHERE t.department_id = ?`;
    const params = [deptId];
    if (sectionId) {
      sql += ' AND t.section_id = ?';
      params.push(sectionId);
    }
    sql += " ORDER BY sec.name, FIELD(t.day_of_week, 'Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'), t.start_time";
    const slots = await query(sql, params);
    return res.json({ success: true, slots });
  } catch (err) {
    return next(err);
  }
}

async function saveTimetableSlot(req, res, next) {
  try {
    const deptId = req.user.departmentId;
    const { semesterId, sectionId, subjectId, professorId, dayOfWeek, startTime, endTime, roomNumber, sessionType = 'lecture' } = req.body;
    const result = await query(
      `INSERT INTO timetables (department_id, semester_id, section_id, subject_id, professor_id, day_of_week, start_time, end_time, room_number, session_type)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [deptId, semesterId, sectionId, subjectId, professorId, dayOfWeek, startTime, endTime, roomNumber, sessionType]
    );
    return res.status(201).json({ success: true, message: 'Timetable slot added.', id: result.insertId });
  } catch (err) {
    return next(err);
  }
}

async function deleteTimetableSlot(req, res, next) {
  try {
    const result = await query('DELETE FROM timetables WHERE id = ? AND department_id = ?', [req.params.id, req.user.departmentId]);
    if (!result.affectedRows) return res.status(404).json({ success: false, message: 'Slot not found.' });
    return res.json({ success: true, message: 'Timetable slot removed.' });
  } catch (err) {
    return next(err);
  }
}

async function getMonitoring(req, res, next) {
  try {
    const deptId = req.user.departmentId;

    const exams = await query(
      `SELECT ex.*, sem.number AS semester_number, sem.name AS semester_name,
              (SELECT COUNT(*) FROM examination_results er WHERE er.examination_id = ex.id) AS result_count
       FROM examinations ex
       JOIN semesters sem ON sem.id = ex.semester_id
       WHERE ex.department_id = ?
       ORDER BY ex.start_date DESC`,
      [deptId]
    );

    const internalProgress = await query(
      `SELECT sub.code, sub.name,
              COUNT(DISTINCT se.student_id) AS enrolled,
              COUNT(DISTINCT im.student_id) AS marks_entered,
              ROUND(IFNULL(AVG(im.total_internal), 0), 1) AS avg_internal
       FROM subjects sub
       LEFT JOIN student_enrollments se ON se.subject_id = sub.id
       LEFT JOIN internal_marks im ON im.subject_id = sub.id
       WHERE sub.department_id = ? AND sub.is_active = 1
       GROUP BY sub.id, sub.code, sub.name
       ORDER BY sub.code`,
      [deptId]
    );

    const assignments = await query(
      `SELECT a.id, a.title, a.due_date, a.max_marks, sub.code AS subject_code, sec.name AS section_name,
              u.full_name AS professor_name,
              (SELECT COUNT(*) FROM student_enrollments se WHERE se.subject_id = a.subject_id AND se.section_id = a.section_id) AS total_students,
              (SELECT COUNT(*) FROM assignment_submissions asub WHERE asub.assignment_id = a.id) AS submitted_count,
              (SELECT COUNT(*) FROM assignment_submissions asub WHERE asub.assignment_id = a.id AND asub.status = 'evaluated') AS evaluated_count
       FROM assignments a
       JOIN subjects sub ON sub.id = a.subject_id
       JOIN sections sec ON sec.id = a.section_id
       JOIN professors p ON p.id = a.professor_id
       JOIN users u ON u.id = p.user_id
       WHERE sub.department_id = ?
       ORDER BY a.due_date DESC`,
      [deptId]
    );

    return res.json({ success: true, exams, internalProgress, assignments });
  } catch (err) {
    return next(err);
  }
}

async function getApprovals(req, res, next) {
  try {
    const deptId = req.user.departmentId;
    const requests = await query(
      `SELECT ar.*, req_u.full_name AS requester_name, req_u.email AS requester_email,
              rev_u.full_name AS reviewer_name
       FROM approval_requests ar
       JOIN users req_u ON req_u.id = ar.requester_user_id
       LEFT JOIN users rev_u ON rev_u.id = ar.reviewed_by
       WHERE ar.department_id = ?
       ORDER BY FIELD(ar.status, 'pending', 'approved', 'rejected'), ar.created_at DESC`,
      [deptId]
    );
    return res.json({ success: true, requests });
  } catch (err) {
    return next(err);
  }
}

async function reviewApproval(req, res, next) {
  try {
    const deptId = req.user.departmentId;
    const { status, reviewNotes = '' } = req.body;
    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status must be approved or rejected.' });
    }

    const request = await queryOne(
      'SELECT * FROM approval_requests WHERE id = ? AND department_id = ?',
      [req.params.id, deptId]
    );
    if (!request) return res.status(404).json({ success: false, message: 'Approval request not found in your department.' });
    if (request.status !== 'pending') {
      return res.status(400).json({ success: false, message: 'Request has already been reviewed.' });
    }

    const payload = typeof request.proposed_payload === 'string'
      ? JSON.parse(request.proposed_payload)
      : (request.proposed_payload || {});

    await withTransaction(async (conn) => {
      await conn.execute(
        `UPDATE approval_requests
         SET status = ?, reviewed_by = ?, review_notes = ?, reviewed_at = NOW()
         WHERE id = ?`,
        [status, req.user.id, reviewNotes, request.id]
      );

      if (status === 'approved') {
        if (request.request_type === 'attendance_correction' && payload.student_id && payload.subject_id && payload.attendance_date) {
          await conn.execute(
            `UPDATE attendance
             SET status = ?
             WHERE student_id = ? AND subject_id = ? AND attendance_date = ? AND period_number = ?`,
            [payload.status || 'on_duty', payload.student_id, payload.subject_id, payload.attendance_date, payload.period_number || 1]
          );
        } else if (request.request_type === 'timetable_change' && (payload.timetable_id || request.target_record_id)) {
          const ttId = payload.timetable_id || request.target_record_id;
          await conn.execute(
            `UPDATE timetables
             SET room_number = COALESCE(?, room_number),
                 start_time = COALESCE(?, start_time),
                 end_time = COALESCE(?, end_time)
             WHERE id = ? AND department_id = ?`,
            [payload.room_number ?? null, payload.start_time ?? null, payload.end_time ?? null, ttId, deptId]
          );
        } else if (request.request_type === 'marks_correction' && (payload.internal_mark_id || request.target_record_id)) {
          const imId = payload.internal_mark_id || request.target_record_id;
          await conn.execute(
            `UPDATE internal_marks
             SET ia1_marks = COALESCE(?, ia1_marks),
                 ia2_marks = COALESCE(?, ia2_marks),
                 ia3_marks = COALESCE(?, ia3_marks),
                 total_internal = COALESCE(?, total_internal)
             WHERE id = ?`,
            [payload.ia1_marks ?? null, payload.ia2_marks ?? null, payload.ia3_marks ?? null, payload.total_internal ?? null, imId]
          );
        }
      }
    });

    await createNotification({
      userId: request.requester_user_id,
      category: 'approval',
      title: `Approval Request ${status === 'approved' ? 'Approved' : 'Rejected'}`,
      message: `${request.title}${reviewNotes ? ` — Note: ${reviewNotes}` : ''}`,
      link: '/professor/timetable',
    });

    await recordAudit({
      userId: req.user.id,
      action: `APPROVAL_${status.toUpperCase()}`,
      entityType: 'approval_requests',
      entityId: request.id,
      newValues: { status, reviewNotes },
      ipAddress: req.ip,
    });

    return res.json({ success: true, message: `Request ${status} successfully.` });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getDashboard,
  getStudents,
  getProfessors,
  assignProfessorSubject,
  removeProfessorAssignment,
  getDepartmentMeta,
  createSubject,
  updateSubject,
  createSection,
  getTimetables,
  saveTimetableSlot,
  deleteTimetableSlot,
  getMonitoring,
  getApprovals,
  reviewApproval,
};
