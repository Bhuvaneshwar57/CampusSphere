const { query, queryOne, withTransaction } = require('../config/db');
const { verifyProfessorSubjectAccess } = require('../middleware/roleMiddleware');
const { recordAudit } = require('../services/auditService');
const { createBulkNotifications } = require('../services/notificationService');

async function getAttendanceSheet(req, res, next) {
  try {
    const { subjectId, sectionId, date, period = 1 } = req.query;
    if (!subjectId || !sectionId || !date) {
      return res.status(400).json({ success: false, message: 'subjectId, sectionId, and date are required.' });
    }

    if (req.user.role === 'professor') {
      const allowed = await verifyProfessorSubjectAccess(req.user.professorId, subjectId, sectionId);
      if (!allowed) {
        return res.status(403).json({ success: false, message: 'You are not assigned to this subject and section.' });
      }
    }

    const students = await query(
      `SELECT s.id AS student_id, s.usn, u.full_name, u.avatar_url,
              a.id AS attendance_id, a.status, a.remarks
       FROM student_enrollments se
       JOIN students s ON s.id = se.student_id
       JOIN users u ON u.id = s.user_id
       LEFT JOIN attendance a
         ON a.student_id = s.id
        AND a.subject_id = ?
        AND a.attendance_date = ?
        AND a.period_number = ?
       WHERE se.subject_id = ? AND se.section_id = ? AND u.is_active = 1
       ORDER BY s.usn`,
      [subjectId, date, Number(period), subjectId, sectionId]
    );

    const alreadyMarked = students.some((s) => Boolean(s.attendance_id));
    return res.json({ success: true, alreadyMarked, students });
  } catch (err) {
    return next(err);
  }
}

async function markAttendance(req, res, next) {
  try {
    const { subjectId, sectionId, attendanceDate, periodNumber = 1, entries = [], allowOverwrite = false } = req.body;

    const allowed = await verifyProfessorSubjectAccess(req.user.professorId, subjectId, sectionId);
    if (!allowed) {
      return res.status(403).json({ success: false, message: 'You are not assigned to this subject and section.' });
    }

    const existing = await queryOne(
      `SELECT COUNT(*) AS cnt FROM attendance
       WHERE subject_id = ? AND section_id = ? AND attendance_date = ? AND period_number = ?`,
      [subjectId, sectionId, attendanceDate, Number(periodNumber)]
    );

    if (existing.cnt > 0 && !allowOverwrite) {
      return res.status(409).json({
        success: false,
        message: 'Attendance for this subject, section, date, and period already exists. Enable edit mode to update.',
      });
    }

    await withTransaction(async (conn) => {
      for (const entry of entries) {
        await conn.execute(
          `INSERT INTO attendance (student_id, subject_id, section_id, professor_id, attendance_date, period_number, status, remarks)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE
             status = VALUES(status),
             remarks = VALUES(remarks),
             professor_id = VALUES(professor_id)`,
          [
            entry.studentId,
            subjectId,
            sectionId,
            req.user.professorId,
            attendanceDate,
            Number(periodNumber),
            entry.status,
            entry.remarks || null,
          ]
        );
      }
    });

    await recordAudit({
      userId: req.user.id,
      action: existing.cnt > 0 ? 'ATTENDANCE_UPDATED' : 'ATTENDANCE_MARKED',
      entityType: 'attendance',
      entityId: `${subjectId}-${sectionId}-${attendanceDate}-P${periodNumber}`,
      newValues: { count: entries.length, attendanceDate, periodNumber },
      ipAddress: req.ip,
    });

    // Notify absent students if needed
    const absentIds = entries.filter((e) => e.status === 'absent').map((e) => e.studentId);
    if (absentIds.length > 0) {
      const sub = await queryOne('SELECT code, name FROM subjects WHERE id = ?', [subjectId]);
      const absentUsers = await query(
        `SELECT user_id FROM students WHERE id IN (${absentIds.map(() => '?').join(',')})`,
        absentIds
      );
      await createBulkNotifications(
        absentUsers.map((u) => u.user_id),
        {
          category: 'attendance',
          title: `Absent Marked: ${sub?.code || 'Class'}`,
          message: `You were marked absent for ${sub?.name || 'class'} on ${attendanceDate} (Period ${periodNumber}).`,
          link: '/student/attendance',
        }
      );
    }

    return res.json({
      success: true,
      message: existing.cnt > 0 ? 'Attendance updated successfully.' : 'Attendance saved successfully.',
    });
  } catch (err) {
    return next(err);
  }
}

async function getAttendanceReports(req, res, next) {
  try {
    const { subjectId, sectionId } = req.query;
    let sql = `
      SELECT s.id AS student_id, s.usn, u.full_name,
             sub.id AS subject_id, sub.code AS subject_code, sub.name AS subject_name,
             sec.name AS section_name,
             COUNT(a.id) AS total_classes,
             SUM(CASE WHEN a.status = 'present' THEN 1 ELSE 0 END) AS present_count,
             SUM(CASE WHEN a.status = 'absent' THEN 1 ELSE 0 END) AS absent_count,
             SUM(CASE WHEN a.status = 'on_duty' THEN 1 ELSE 0 END) AS on_duty_count
      FROM student_enrollments se
      JOIN students s ON s.id = se.student_id
      JOIN users u ON u.id = s.user_id
      JOIN subjects sub ON sub.id = se.subject_id
      JOIN sections sec ON sec.id = se.section_id
      LEFT JOIN attendance a ON a.student_id = s.id AND a.subject_id = sub.id
      WHERE 1=1`;
    const params = [];

    if (req.user.role === 'professor') {
      sql += ` AND EXISTS (
        SELECT 1 FROM professor_subjects ps
        WHERE ps.professor_id = ? AND ps.subject_id = se.subject_id AND ps.section_id = se.section_id
      )`;
      params.push(req.user.professorId);
    } else if (req.user.role === 'hod') {
      sql += ' AND s.department_id = ?';
      params.push(req.user.departmentId);
    }

    if (subjectId) {
      sql += ' AND se.subject_id = ?';
      params.push(subjectId);
    }
    if (sectionId) {
      sql += ' AND se.section_id = ?';
      params.push(sectionId);
    }

    sql += ' GROUP BY s.id, s.usn, u.full_name, sub.id, sub.code, sub.name, sec.name ORDER BY sub.code, s.usn';
    const rows = await query(sql, params);

    const report = rows.map((r) => {
      const total = Number(r.total_classes || 0);
      const attended = Number(r.present_count || 0) + Number(r.on_duty_count || 0);
      return {
        ...r,
        total_classes: total,
        present_count: Number(r.present_count || 0),
        absent_count: Number(r.absent_count || 0),
        on_duty_count: Number(r.on_duty_count || 0),
        percentage: total > 0 ? Number(((attended / total) * 100).toFixed(1)) : 100,
      };
    });

    return res.json({ success: true, report });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getAttendanceSheet,
  markAttendance,
  getAttendanceReports,
};
