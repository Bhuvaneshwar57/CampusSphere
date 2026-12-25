const { query, queryOne } = require('../config/db');
const { recordAudit } = require('../services/auditService');
const { createBulkNotifications } = require('../services/notificationService');

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

async function getDashboard(req, res, next) {
  try {
    const professorId = req.user.professorId;

    const assignedClasses = await query(
      `SELECT ps.*, sub.code AS subject_code, sub.name AS subject_name, sub.subject_type,
              sem.number AS semester_number, sem.name AS semester_name,
              sec.name AS section_name, sec.room_number,
              (SELECT COUNT(*) FROM student_enrollments se
               WHERE se.subject_id = ps.subject_id AND se.section_id = ps.section_id AND se.semester_id = ps.semester_id) AS student_count
       FROM professor_subjects ps
       JOIN subjects sub ON sub.id = ps.subject_id
       JOIN semesters sem ON sem.id = ps.semester_id
       JOIN sections sec ON sec.id = ps.section_id
       WHERE ps.professor_id = ?
       ORDER BY sub.code, sec.name`,
      [professorId]
    );

    const totalStudentsRow = await queryOne(
      `SELECT COUNT(DISTINCT se.student_id) AS total_students
       FROM professor_subjects ps
       JOIN student_enrollments se ON se.subject_id = ps.subject_id AND se.section_id = ps.section_id AND se.semester_id = ps.semester_id
       WHERE ps.professor_id = ?`,
      [professorId]
    );

    const pendingEvalRow = await queryOne(
      `SELECT COUNT(*) AS pending_count
       FROM assignment_submissions asub
       JOIN assignments a ON a.id = asub.assignment_id
       WHERE a.professor_id = ? AND asub.status IN ('submitted', 'late')`,
      [professorId]
    );

    const todayName = DAY_NAMES[new Date().getDay()];
    const todaysClasses = await query(
      `SELECT t.*, sub.code AS subject_code, sub.name AS subject_name, sec.name AS section_name
       FROM timetables t
       JOIN subjects sub ON sub.id = t.subject_id
       JOIN sections sec ON sec.id = t.section_id
       WHERE t.professor_id = ? AND t.day_of_week = ? AND t.is_active = 1
       ORDER BY t.start_time`,
      [professorId, todayName]
    );

    const recentSubmissions = await query(
      `SELECT asub.id, asub.submitted_at, asub.status, asub.file_name,
              a.title AS assignment_title, sub.code AS subject_code,
              s.usn, u.full_name AS student_name
       FROM assignment_submissions asub
       JOIN assignments a ON a.id = asub.assignment_id
       JOIN subjects sub ON sub.id = a.subject_id
       JOIN students s ON s.id = asub.student_id
       JOIN users u ON u.id = s.user_id
       WHERE a.professor_id = ?
       ORDER BY asub.submitted_at DESC
       LIMIT 6`,
      [professorId]
    );

    const attendanceOverview = await query(
      `SELECT sub.code AS subject_code, sec.name AS section_name,
              COUNT(a.id) AS total_records,
              ROUND(IFNULL(SUM(CASE WHEN a.status IN ('present','on_duty') THEN 1 ELSE 0 END) * 100.0 / NULLIF(COUNT(a.id), 0), 0), 1) AS avg_attendance
       FROM professor_subjects ps
       JOIN subjects sub ON sub.id = ps.subject_id
       JOIN sections sec ON sec.id = ps.section_id
       LEFT JOIN attendance a ON a.subject_id = ps.subject_id AND a.section_id = ps.section_id
       WHERE ps.professor_id = ?
       GROUP BY ps.id, sub.code, sec.name`,
      [professorId]
    );

    const classPerformance = await query(
      `SELECT sub.code AS subject_code,
              ROUND(IFNULL(AVG(im.total_internal), 0), 1) AS avg_internal,
              COUNT(im.id) AS graded_count
       FROM professor_subjects ps
       JOIN subjects sub ON sub.id = ps.subject_id
       LEFT JOIN internal_marks im ON im.subject_id = ps.subject_id AND im.semester_id = ps.semester_id
       WHERE ps.professor_id = ?
       GROUP BY sub.id, sub.code`,
      [professorId]
    );

    return res.json({
      success: true,
      data: {
        stats: {
          assignedSubjects: assignedClasses.length,
          totalStudents: Number(totalStudentsRow?.total_students || 0),
          todaysClassesCount: todaysClasses.length,
          pendingEvaluations: Number(pendingEvalRow?.pending_count || 0),
        },
        todayName,
        assignedClasses,
        todaysClasses,
        recentSubmissions,
        attendanceOverview,
        classPerformance,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function getAssignedClasses(req, res, next) {
  try {
    const classes = await query(
      `SELECT ps.*, sub.code AS subject_code, sub.name AS subject_name, sub.credits, sub.subject_type, sub.syllabus_summary,
              sem.number AS semester_number, sem.name AS semester_name,
              sec.name AS section_name, sec.room_number, d.code AS department_code, d.name AS department_name,
              (SELECT COUNT(*) FROM student_enrollments se
               WHERE se.subject_id = ps.subject_id AND se.section_id = ps.section_id AND se.semester_id = ps.semester_id) AS student_count
       FROM professor_subjects ps
       JOIN subjects sub ON sub.id = ps.subject_id
       JOIN semesters sem ON sem.id = ps.semester_id
       JOIN sections sec ON sec.id = ps.section_id
       JOIN departments d ON d.id = sub.department_id
       WHERE ps.professor_id = ?
       ORDER BY sem.number, sub.code, sec.name`,
      [req.user.professorId]
    );
    return res.json({ success: true, classes });
  } catch (err) {
    return next(err);
  }
}

async function getStudents(req, res, next) {
  try {
    const { subjectId, sectionId, search } = req.query;
    let sql = `
      SELECT DISTINCT s.id AS student_id, s.usn, s.admission_number, u.full_name, u.email, u.phone,
             sec.id AS section_id, sec.name AS section_name, sem.number AS semester_number,
             sub.id AS subject_id, sub.code AS subject_code, sub.name AS subject_name,
             ROUND(IFNULL((
               SELECT SUM(CASE WHEN a.status IN ('present','on_duty') THEN 1 ELSE 0 END) * 100.0 / NULLIF(COUNT(a.id), 0)
               FROM attendance a WHERE a.student_id = s.id AND a.subject_id = sub.id
             ), 100), 1) AS attendance_pct,
             IFNULL((
               SELECT im.total_internal FROM internal_marks im
               WHERE im.student_id = s.id AND im.subject_id = sub.id AND im.semester_id = se.semester_id
               LIMIT 1
             ), 0) AS total_internal
      FROM professor_subjects ps
      JOIN student_enrollments se ON se.subject_id = ps.subject_id AND se.section_id = ps.section_id AND se.semester_id = ps.semester_id
      JOIN students s ON s.id = se.student_id
      JOIN users u ON u.id = s.user_id
      JOIN subjects sub ON sub.id = se.subject_id
      JOIN sections sec ON sec.id = se.section_id
      JOIN semesters sem ON sem.id = se.semester_id
      WHERE ps.professor_id = ?`;
    const params = [req.user.professorId];

    if (subjectId) {
      sql += ' AND sub.id = ?';
      params.push(subjectId);
    }
    if (sectionId) {
      sql += ' AND sec.id = ?';
      params.push(sectionId);
    }
    if (search) {
      sql += ' AND (s.usn LIKE ? OR u.full_name LIKE ?)';
      const like = `%${search}%`;
      params.push(like, like);
    }

    sql += ' ORDER BY sub.code, sec.name, s.usn';
    const students = await query(sql, params);
    return res.json({ success: true, students });
  } catch (err) {
    return next(err);
  }
}

async function getTimetable(req, res, next) {
  try {
    const slots = await query(
      `SELECT t.*, sub.code AS subject_code, sub.name AS subject_name, sec.name AS section_name, sem.number AS semester_number
       FROM timetables t
       JOIN subjects sub ON sub.id = t.subject_id
       JOIN sections sec ON sec.id = t.section_id
       JOIN semesters sem ON sem.id = t.semester_id
       WHERE t.professor_id = ? AND t.is_active = 1
       ORDER BY FIELD(t.day_of_week, 'Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'), t.start_time`,
      [req.user.professorId]
    );
    return res.json({ success: true, slots });
  } catch (err) {
    return next(err);
  }
}

async function getAnalytics(req, res, next) {
  try {
    const professorId = req.user.professorId;

    const subjectAnalytics = await query(
      `SELECT sub.id AS subject_id, sub.code, sub.name, sec.name AS section_name,
              COUNT(DISTINCT se.student_id) AS enrolled_students,
              ROUND(IFNULL((
                SELECT SUM(CASE WHEN a.status IN ('present','on_duty') THEN 1 ELSE 0 END) * 100.0 / NULLIF(COUNT(a.id), 0)
                FROM attendance a WHERE a.subject_id = sub.id AND a.section_id = sec.id
              ), 0), 1) AS attendance_pct,
              ROUND(IFNULL((
                SELECT AVG(im.total_internal) FROM internal_marks im WHERE im.subject_id = sub.id
              ), 0), 1) AS avg_internal,
              ROUND(IFNULL((
                SELECT COUNT(asub.id) * 100.0 / NULLIF(COUNT(DISTINCT a2.id) * COUNT(DISTINCT se.student_id), 0)
                FROM assignments a2
                LEFT JOIN assignment_submissions asub ON asub.assignment_id = a2.id
                WHERE a2.subject_id = sub.id AND a2.section_id = sec.id
              ), 0), 1) AS assignment_completion_pct
       FROM professor_subjects ps
       JOIN subjects sub ON sub.id = ps.subject_id
       JOIN sections sec ON sec.id = ps.section_id
       LEFT JOIN student_enrollments se ON se.subject_id = ps.subject_id AND se.section_id = ps.section_id
       WHERE ps.professor_id = ?
       GROUP BY ps.id, sub.id, sub.code, sub.name, sec.id, sec.name`,
      [professorId]
    );

    const atRiskStudents = await query(
      `SELECT DISTINCT s.id AS student_id, s.usn, u.full_name, sub.code AS subject_code,
              ROUND(IFNULL((
                SELECT SUM(CASE WHEN a.status IN ('present','on_duty') THEN 1 ELSE 0 END) * 100.0 / NULLIF(COUNT(a.id), 0)
                FROM attendance a WHERE a.student_id = s.id AND a.subject_id = sub.id
              ), 100), 1) AS attendance_pct,
              IFNULL(im.total_internal, 0) AS total_internal
       FROM professor_subjects ps
       JOIN student_enrollments se ON se.subject_id = ps.subject_id AND se.section_id = ps.section_id
       JOIN students s ON s.id = se.student_id
       JOIN users u ON u.id = s.user_id
       JOIN subjects sub ON sub.id = se.subject_id
       LEFT JOIN internal_marks im ON im.student_id = s.id AND im.subject_id = sub.id
       WHERE ps.professor_id = ?
       HAVING attendance_pct < 75 OR total_internal < 25
       ORDER BY attendance_pct ASC, total_internal ASC`,
      [professorId]
    );

    return res.json({ success: true, subjectAnalytics, atRiskStudents });
  } catch (err) {
    return next(err);
  }
}

async function submitApprovalRequest(req, res, next) {
  try {
    const { requestType, targetTable, targetRecordId = null, title, proposedPayload, reason } = req.body;
    const result = await query(
      `INSERT INTO approval_requests
       (requester_user_id, department_id, request_type, target_table, target_record_id, title, proposed_payload, reason)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        req.user.departmentId,
        requestType,
        targetTable,
        targetRecordId || null,
        title,
        JSON.stringify(proposedPayload || {}),
        reason,
      ]
    );

    const hods = await query('SELECT user_id FROM hods WHERE department_id = ?', [req.user.departmentId]);
    await createBulkNotifications(
      hods.map((h) => h.user_id),
      {
        category: 'approval',
        title: `New Approval Request: ${title}`,
        message: `${req.user.fullName} requested ${requestType.replace(/_/g, ' ')}.`,
        link: '/hod/approvals',
      }
    );

    await recordAudit({
      userId: req.user.id,
      action: 'APPROVAL_REQUEST_SUBMITTED',
      entityType: 'approval_requests',
      entityId: result.insertId,
      newValues: { requestType, title },
      ipAddress: req.ip,
    });

    return res.status(201).json({ success: true, message: 'Request submitted to HOD for approval.' });
  } catch (err) {
    return next(err);
  }
}

async function getMyRequests(req, res, next) {
  try {
    const requests = await query(
      `SELECT ar.*, u.full_name AS reviewer_name
       FROM approval_requests ar
       LEFT JOIN users u ON u.id = ar.reviewed_by
       WHERE ar.requester_user_id = ?
       ORDER BY ar.created_at DESC`,
      [req.user.id]
    );
    return res.json({ success: true, requests });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getDashboard,
  getAssignedClasses,
  getStudents,
  getTimetable,
  getAnalytics,
  submitApprovalRequest,
  getMyRequests,
};
