const { query } = require('../config/db');
const { toCsv, streamPdfTable } = require('../services/reportService');
const { computeGpaFromResults } = require('../services/gpaService');

async function exportAttendance(req, res, next) {
  try {
    const format = (req.query.format || 'csv').toLowerCase();
    let rows = [];
    let title = 'Attendance Report';

    if (req.user.role === 'student') {
      title = `Student Attendance Report - ${req.user.usn}`;
      const raw = await query(
        `SELECT sub.code AS subject_code, sub.name AS subject_name,
                COUNT(a.id) AS total_classes,
                SUM(CASE WHEN a.status = 'present' THEN 1 ELSE 0 END) AS present_count,
                SUM(CASE WHEN a.status = 'absent' THEN 1 ELSE 0 END) AS absent_count,
                SUM(CASE WHEN a.status = 'on_duty' THEN 1 ELSE 0 END) AS on_duty_count
         FROM student_enrollments se
         JOIN subjects sub ON sub.id = se.subject_id
         LEFT JOIN attendance a ON a.student_id = se.student_id AND a.subject_id = se.subject_id
         WHERE se.student_id = ?
         GROUP BY sub.id, sub.code, sub.name
         ORDER BY sub.code`,
        [req.user.studentId]
      );
      rows = raw.map((r) => {
        const total = Number(r.total_classes || 0);
        const attended = Number(r.present_count || 0) + Number(r.on_duty_count || 0);
        return {
          ...r,
          percentage: total > 0 ? `${((attended / total) * 100).toFixed(1)}%` : '100.0%',
        };
      });
      const columns = [
        { key: 'subject_code', label: 'Code' },
        { key: 'subject_name', label: 'Subject' },
        { key: 'total_classes', label: 'Total' },
        { key: 'present_count', label: 'Present' },
        { key: 'on_duty_count', label: 'On Duty' },
        { key: 'absent_count', label: 'Absent' },
        { key: 'percentage', label: 'Attendance %' },
      ];
      if (format === 'pdf') {
        return streamPdfTable(res, {
          filename: `attendance_${req.user.usn}.pdf`,
          title,
          subtitle: `Student: ${req.user.fullName} (${req.user.usn})`,
          columns,
          rows,
        });
      }
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="attendance_${req.user.usn}.csv"`);
      return res.send(toCsv(columns, rows));
    }

    // Professor or HOD attendance report
    const params = [];
    let sql = `
      SELECT s.usn, u.full_name AS student_name, sub.code AS subject_code, sec.name AS section_name,
             COUNT(a.id) AS total_classes,
             SUM(CASE WHEN a.status IN ('present','on_duty') THEN 1 ELSE 0 END) AS attended_classes
      FROM student_enrollments se
      JOIN students s ON s.id = se.student_id
      JOIN users u ON u.id = s.user_id
      JOIN subjects sub ON sub.id = se.subject_id
      JOIN sections sec ON sec.id = se.section_id
      LEFT JOIN attendance a ON a.student_id = s.id AND a.subject_id = sub.id
      WHERE 1=1`;

    if (req.user.role === 'professor') {
      sql += ` AND EXISTS (SELECT 1 FROM professor_subjects ps WHERE ps.professor_id = ? AND ps.subject_id = se.subject_id AND ps.section_id = se.section_id)`;
      params.push(req.user.professorId);
      title = `Faculty Class Attendance Report - ${req.user.fullName}`;
    } else if (req.user.role === 'hod') {
      sql += ' AND s.department_id = ?';
      params.push(req.user.departmentId);
      title = 'Department Attendance Report';
    }
    if (req.query.subjectId) {
      sql += ' AND se.subject_id = ?';
      params.push(req.query.subjectId);
    }

    sql += ' GROUP BY s.usn, u.full_name, sub.code, sec.name ORDER BY sub.code, s.usn';
    const raw = await query(sql, params);
    rows = raw.map((r) => {
      const total = Number(r.total_classes || 0);
      const attended = Number(r.attended_classes || 0);
      return {
        ...r,
        percentage: total > 0 ? `${((attended / total) * 100).toFixed(1)}%` : '100.0%',
      };
    });

    const columns = [
      { key: 'usn', label: 'USN' },
      { key: 'student_name', label: 'Student Name' },
      { key: 'subject_code', label: 'Subject' },
      { key: 'section_name', label: 'Sec' },
      { key: 'attended_classes', label: 'Attended' },
      { key: 'total_classes', label: 'Total' },
      { key: 'percentage', label: 'Attendance %' },
    ];

    if (format === 'pdf') {
      return streamPdfTable(res, { filename: 'attendance_report.pdf', title, columns, rows });
    }
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="attendance_report.csv"');
    return res.send(toCsv(columns, rows));
  } catch (err) {
    return next(err);
  }
}

async function exportResults(req, res, next) {
  try {
    const format = (req.query.format || 'pdf').toLowerCase();
    const results = await query(
      `SELECT sub.code AS subject_code, sub.name AS subject_name, sub.credits,
              er.internal_marks, er.external_marks, er.total_marks, er.grade, er.grade_points, er.result_status,
              sem.name AS semester_name
       FROM examination_results er
       JOIN examinations ex ON ex.id = er.examination_id
       JOIN semesters sem ON sem.id = ex.semester_id
       JOIN subjects sub ON sub.id = er.subject_id
       WHERE er.student_id = ? AND ex.status = 'published'
       ORDER BY sem.number, sub.code`,
      [req.user.studentId]
    );
    const cgpa = computeGpaFromResults(results);

    const columns = [
      { key: 'semester_name', label: 'Semester' },
      { key: 'subject_code', label: 'Code' },
      { key: 'subject_name', label: 'Subject' },
      { key: 'internal_marks', label: 'Internal' },
      { key: 'external_marks', label: 'External' },
      { key: 'total_marks', label: 'Total' },
      { key: 'grade', label: 'Grade' },
      { key: 'result_status', label: 'Status' },
    ];

    if (format === 'csv') {
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="results_${req.user.usn}.csv"`);
      return res.send(toCsv(columns, results));
    }

    return streamPdfTable(res, {
      filename: `results_${req.user.usn}.pdf`,
      title: `Official Examination Grade Report - ${req.user.usn}`,
      subtitle: `Student: ${req.user.fullName} | USN: ${req.user.usn} | Cumulative CGPA: ${cgpa}`,
      columns,
      rows: results,
      summaryLines: [`Cumulative CGPA: ${cgpa}`],
    });
  } catch (err) {
    return next(err);
  }
}

async function exportDepartmentReport(req, res, next) {
  try {
    const format = (req.query.format || 'pdf').toLowerCase();
    const type = req.query.type || 'performance';
    const deptId = req.user.departmentId;

    if (type === 'workload') {
      const rows = await query(
        `SELECT p.faculty_id, u.full_name, p.designation,
                COUNT(ps.id) AS assigned_classes, IFNULL(SUM(ps.weekly_hours), 0) AS weekly_hours
         FROM professors p
         JOIN users u ON u.id = p.user_id
         LEFT JOIN professor_subjects ps ON ps.professor_id = p.id
         WHERE p.department_id = ?
         GROUP BY p.id, p.faculty_id, u.full_name, p.designation
         ORDER BY weekly_hours DESC`,
        [deptId]
      );
      const columns = [
        { key: 'faculty_id', label: 'Faculty ID' },
        { key: 'full_name', label: 'Professor' },
        { key: 'designation', label: 'Designation' },
        { key: 'assigned_classes', label: 'Classes' },
        { key: 'weekly_hours', label: 'Weekly Hours' },
      ];
      if (format === 'csv') {
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename="faculty_workload.csv"');
        return res.send(toCsv(columns, rows));
      }
      return streamPdfTable(res, { filename: 'faculty_workload.pdf', title: 'Department Faculty Workload Report', columns, rows });
    }

    const rows = await query(
      `SELECT s.usn, u.full_name, sem.number AS semester, sec.name AS section,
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
       WHERE s.department_id = ?
       ORDER BY sem.number, sec.name, s.usn`,
      [deptId]
    );
    const columns = [
      { key: 'usn', label: 'USN' },
      { key: 'full_name', label: 'Student Name' },
      { key: 'semester', label: 'Sem' },
      { key: 'section', label: 'Sec' },
      { key: 'attendance_pct', label: 'Attendance %' },
      { key: 'avg_internal', label: 'Avg Internal (/50)' },
    ];
    if (format === 'csv') {
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="department_student_progress.csv"');
      return res.send(toCsv(columns, rows));
    }
    return streamPdfTable(res, {
      filename: 'department_student_progress.pdf',
      title: 'Department Student Progress & Attendance Report',
      columns,
      rows,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  exportAttendance,
  exportResults,
  exportDepartmentReport,
};
