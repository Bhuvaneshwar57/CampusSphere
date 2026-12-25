const { query, queryOne } = require('../config/db');
const { computeGpaFromResults } = require('../services/gpaService');

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

async function getThreshold() {
  const row = await queryOne("SELECT setting_value FROM system_settings WHERE setting_key = 'low_attendance_threshold'");
  return Number(row?.setting_value || 75);
}

async function getDashboard(req, res, next) {
  try {
    const studentId = req.user.studentId;
    const threshold = await getThreshold();

    const student = await queryOne(
      `SELECT s.*, u.full_name, u.email, u.phone, u.avatar_url,
              d.code AS department_code, d.name AS department_name,
              sem.number AS semester_number, sem.name AS semester_name,
              sec.name AS section_name, sec.room_number
       FROM students s
       JOIN users u ON u.id = s.user_id
       JOIN departments d ON d.id = s.department_id
       JOIN semesters sem ON sem.id = s.current_semester_id
       JOIN sections sec ON sec.id = s.section_id
       WHERE s.id = ?`,
      [studentId]
    );

    const subjectAttendance = await query(
      `SELECT sub.id AS subject_id, sub.code, sub.name, sub.credits,
              COUNT(a.id) AS total_classes,
              SUM(CASE WHEN a.status IN ('present', 'on_duty') THEN 1 ELSE 0 END) AS attended_classes
       FROM student_enrollments se
       JOIN subjects sub ON sub.id = se.subject_id
       LEFT JOIN attendance a ON a.student_id = se.student_id AND a.subject_id = se.subject_id
       WHERE se.student_id = ? AND se.semester_id = ?
       GROUP BY sub.id, sub.code, sub.name, sub.credits
       ORDER BY sub.code`,
      [studentId, student.current_semester_id]
    );

    let totalClasses = 0;
    let totalAttended = 0;
    const attendanceBySubject = subjectAttendance.map((s) => {
      const total = Number(s.total_classes || 0);
      const attended = Number(s.attended_classes || 0);
      totalClasses += total;
      totalAttended += attended;
      const percentage = total > 0 ? Number(((attended / total) * 100).toFixed(1)) : 100;
      return { ...s, total_classes: total, attended_classes: attended, percentage, is_low: total > 0 && percentage < threshold };
    });

    const overallAttendance = totalClasses > 0 ? Number(((totalAttended / totalClasses) * 100).toFixed(1)) : 100;

    const todayName = DAY_NAMES[new Date().getDay()];
    const todaysTimetable = await query(
      `SELECT t.*, sub.code AS subject_code, sub.name AS subject_name, u.full_name AS professor_name
       FROM timetables t
       JOIN subjects sub ON sub.id = t.subject_id
       JOIN professors p ON p.id = t.professor_id
       JOIN users u ON u.id = p.user_id
       WHERE t.section_id = ? AND t.day_of_week = ? AND t.is_active = 1
       ORDER BY t.start_time`,
      [student.section_id, todayName]
    );

    const upcomingAssignments = await query(
      `SELECT a.id, a.title, a.due_date, a.max_marks, sub.code AS subject_code, sub.name AS subject_name,
              asub.status AS submission_status, asub.marks_obtained
       FROM assignments a
       JOIN subjects sub ON sub.id = a.subject_id
       LEFT JOIN assignment_submissions asub ON asub.assignment_id = a.id AND asub.student_id = ?
       WHERE a.section_id = ? AND a.is_published = 1
       ORDER BY a.due_date ASC
       LIMIT 6`,
      [studentId, student.section_id]
    );

    const announcements = await query(
      `SELECT a.*, u.full_name AS author_name
       FROM announcements a
       JOIN users u ON u.id = a.author_user_id
       WHERE a.target_role IN ('all', 'student')
         AND (a.department_id IS NULL OR a.department_id = ?)
         AND (a.section_id IS NULL OR a.section_id = ?)
       ORDER BY a.is_pinned DESC, a.created_at DESC
       LIMIT 5`,
      [student.department_id, student.section_id]
    );

    const internalMarks = await query(
      `SELECT im.*, sub.code AS subject_code, sub.name AS subject_name
       FROM internal_marks im
       JOIN subjects sub ON sub.id = im.subject_id
       WHERE im.student_id = ? AND im.semester_id = ?
       ORDER BY sub.code`,
      [studentId, student.current_semester_id]
    );

    const plannerTasks = await query(
      `SELECT t.*, sub.code AS subject_code
       FROM study_planner_tasks t
       LEFT JOIN subjects sub ON sub.id = t.subject_id
       WHERE t.user_id = ? AND t.is_completed = 0
       ORDER BY t.due_date ASC
       LIMIT 5`,
      [req.user.id]
    );

    const allResults = await query(
      `SELECT er.*, sub.credits, sem.number AS semester_number, sem.name AS semester_name
       FROM examination_results er
       JOIN examinations ex ON ex.id = er.examination_id
       JOIN semesters sem ON sem.id = ex.semester_id
       JOIN subjects sub ON sub.id = er.subject_id
       WHERE er.student_id = ? AND ex.status = 'published'`,
      [studentId]
    );
    const cgpa = computeGpaFromResults(allResults);

    return res.json({
      success: true,
      data: {
        student,
        threshold,
        stats: {
          enrolledSubjects: attendanceBySubject.length,
          overallAttendance,
          lowAttendanceCount: attendanceBySubject.filter((a) => a.is_low).length,
          pendingAssignments: upcomingAssignments.filter((a) => !a.submission_status).length,
          cgpa,
        },
        todayName,
        todaysTimetable,
        attendanceBySubject,
        upcomingAssignments,
        announcements,
        internalMarks,
        plannerTasks,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function getSubjects(req, res, next) {
  try {
    const subjects = await query(
      `SELECT sub.*, se.semester_id, se.section_id,
              u.full_name AS professor_name, p.faculty_id, p.cabin_number, u.email AS professor_email,
              (SELECT COUNT(*) FROM study_materials sm WHERE sm.subject_id = sub.id AND sm.is_published = 1) AS material_count
       FROM student_enrollments se
       JOIN subjects sub ON sub.id = se.subject_id
       LEFT JOIN professor_subjects ps ON ps.subject_id = sub.id AND ps.section_id = se.section_id AND ps.semester_id = se.semester_id
       LEFT JOIN professors p ON p.id = ps.professor_id
       LEFT JOIN users u ON u.id = p.user_id
       WHERE se.student_id = ?
       ORDER BY sub.code`,
      [req.user.studentId]
    );
    return res.json({ success: true, subjects });
  } catch (err) {
    return next(err);
  }
}

async function getAttendance(req, res, next) {
  try {
    const studentId = req.user.studentId;
    const threshold = await getThreshold();
    const { subjectId, month } = req.query;

    const subjectSummary = await query(
      `SELECT sub.id AS subject_id, sub.code, sub.name,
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
      [studentId]
    );

    const summary = subjectSummary.map((row) => {
      const total = Number(row.total_classes || 0);
      const attended = Number(row.present_count || 0) + Number(row.on_duty_count || 0);
      const percentage = total > 0 ? Number(((attended / total) * 100).toFixed(1)) : 100;
      return {
        ...row,
        total_classes: total,
        present_count: Number(row.present_count || 0),
        absent_count: Number(row.absent_count || 0),
        on_duty_count: Number(row.on_duty_count || 0),
        percentage,
        is_low: total > 0 && percentage < threshold,
      };
    });

    let historySql = `
      SELECT a.id, a.attendance_date, a.period_number, a.status, a.remarks,
             sub.id AS subject_id, sub.code AS subject_code, sub.name AS subject_name,
             u.full_name AS professor_name
      FROM attendance a
      JOIN subjects sub ON sub.id = a.subject_id
      JOIN professors p ON p.id = a.professor_id
      JOIN users u ON u.id = p.user_id
      WHERE a.student_id = ?`;
    const params = [studentId];

    if (subjectId) {
      historySql += ' AND a.subject_id = ?';
      params.push(subjectId);
    }
    if (month) {
      historySql += " AND DATE_FORMAT(a.attendance_date, '%Y-%m') = ?";
      params.push(month);
    }
    historySql += ' ORDER BY a.attendance_date DESC, a.period_number ASC';

    const history = await query(historySql, params);

    const monthly = await query(
      `SELECT DATE_FORMAT(a.attendance_date, '%Y-%m') AS month,
              COUNT(*) AS total_classes,
              SUM(CASE WHEN a.status IN ('present', 'on_duty') THEN 1 ELSE 0 END) AS attended_classes
       FROM attendance a
       WHERE a.student_id = ?
       GROUP BY DATE_FORMAT(a.attendance_date, '%Y-%m')
       ORDER BY month DESC`,
      [studentId]
    );

    return res.json({
      success: true,
      threshold,
      summary,
      history,
      monthly: monthly.map((m) => ({
        ...m,
        percentage: m.total_classes > 0 ? Number(((m.attended_classes / m.total_classes) * 100).toFixed(1)) : 100,
      })),
    });
  } catch (err) {
    return next(err);
  }
}

async function getTimetable(req, res, next) {
  try {
    const slots = await query(
      `SELECT t.*, sub.code AS subject_code, sub.name AS subject_name, sub.subject_type,
              u.full_name AS professor_name, p.cabin_number
       FROM timetables t
       JOIN subjects sub ON sub.id = t.subject_id
       JOIN professors p ON p.id = t.professor_id
       JOIN users u ON u.id = p.user_id
       WHERE t.section_id = ? AND t.is_active = 1
       ORDER BY FIELD(t.day_of_week, 'Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'), t.start_time`,
      [req.user.sectionId]
    );

    const exams = await query(
      `SELECT ex.*, sem.name AS semester_name
       FROM examinations ex
       JOIN semesters sem ON sem.id = ex.semester_id
       WHERE ex.department_id = ? AND ex.semester_id = ?
       ORDER BY ex.start_date ASC`,
      [req.user.departmentId, req.user.semesterId]
    );

    return res.json({ success: true, slots, exams });
  } catch (err) {
    return next(err);
  }
}

async function getInternalMarks(req, res, next) {
  try {
    const marks = await query(
      `SELECT im.*, sub.code AS subject_code, sub.name AS subject_name, sub.credits, sub.subject_type,
              u.full_name AS professor_name
       FROM internal_marks im
       JOIN subjects sub ON sub.id = im.subject_id
       JOIN professors p ON p.id = im.professor_id
       JOIN users u ON u.id = p.user_id
       WHERE im.student_id = ?
       ORDER BY sub.code`,
      [req.user.studentId]
    );
    return res.json({ success: true, marks });
  } catch (err) {
    return next(err);
  }
}

async function getExamResults(req, res, next) {
  try {
    const exams = await query(
      `SELECT DISTINCT ex.id, ex.name, ex.exam_type, ex.start_date, ex.end_date, ex.status,
              sem.number AS semester_number, sem.name AS semester_name, ay.label AS academic_year
       FROM examinations ex
       JOIN semesters sem ON sem.id = ex.semester_id
       JOIN academic_years ay ON ay.id = ex.academic_year_id
       JOIN examination_results er ON er.examination_id = ex.id
       WHERE er.student_id = ? AND ex.status = 'published'
       ORDER BY ex.start_date DESC`,
      [req.user.studentId]
    );

    const results = await query(
      `SELECT er.*, sub.code AS subject_code, sub.name AS subject_name, sub.credits,
              ex.name AS examination_name, sem.number AS semester_number, sem.name AS semester_name
       FROM examination_results er
       JOIN examinations ex ON ex.id = er.examination_id
       JOIN semesters sem ON sem.id = ex.semester_id
       JOIN subjects sub ON sub.id = er.subject_id
       WHERE er.student_id = ? AND ex.status = 'published'
       ORDER BY sem.number DESC, sub.code ASC`,
      [req.user.studentId]
    );

    const semesterWise = exams.map((exam) => {
      const rows = results.filter((r) => r.examination_id === exam.id);
      return {
        ...exam,
        sgpa: computeGpaFromResults(rows),
        results: rows,
      };
    });

    const cgpa = computeGpaFromResults(results);

    return res.json({ success: true, cgpa, semesterWise, results });
  } catch (err) {
    return next(err);
  }
}

async function getAcademicProgress(req, res, next) {
  try {
    const studentId = req.user.studentId;
    const internalTrend = await query(
      `SELECT sub.code AS subject, im.ia1_marks AS ia1, im.ia2_marks AS ia2, im.ia3_marks AS ia3,
              im.total_internal AS total, im.max_internal AS max
       FROM internal_marks im
       JOIN subjects sub ON sub.id = im.subject_id
       WHERE im.student_id = ?
       ORDER BY sub.code`,
      [studentId]
    );

    const attendanceVsMarks = await query(
      `SELECT sub.code AS subject,
              ROUND(IFNULL(SUM(CASE WHEN a.status IN ('present','on_duty') THEN 1 ELSE 0 END) * 100.0 / NULLIF(COUNT(a.id), 0), 100), 1) AS attendancePct,
              IFNULL(MAX(im.total_internal), 0) AS internalTotal
       FROM student_enrollments se
       JOIN subjects sub ON sub.id = se.subject_id
       LEFT JOIN attendance a ON a.student_id = se.student_id AND a.subject_id = se.subject_id
       LEFT JOIN internal_marks im ON im.student_id = se.student_id AND im.subject_id = se.subject_id
       WHERE se.student_id = ?
       GROUP BY sub.id, sub.code
       ORDER BY sub.code`,
      [studentId]
    );

    const semesterResults = await query(
      `SELECT sem.number AS semester_number, sem.name AS semester_name, er.grade_points, sub.credits
       FROM examination_results er
       JOIN examinations ex ON ex.id = er.examination_id
       JOIN semesters sem ON sem.id = ex.semester_id
       JOIN subjects sub ON sub.id = er.subject_id
       WHERE er.student_id = ? AND ex.status = 'published'`,
      [studentId]
    );

    const semMap = new Map();
    for (const r of semesterResults) {
      if (!semMap.has(r.semester_number)) {
        semMap.set(r.semester_number, { semester: `Sem ${r.semester_number}`, rows: [] });
      }
      semMap.get(r.semester_number).rows.push(r);
    }
    const sgpaHistory = Array.from(semMap.values()).map((entry) => ({
      semester: entry.semester,
      sgpa: computeGpaFromResults(entry.rows),
    }));

    return res.json({
      success: true,
      internalTrend,
      attendanceVsMarks,
      sgpaHistory,
    });
  } catch (err) {
    return next(err);
  }
}

async function getPlannerTasks(req, res, next) {
  try {
    const tasks = await query(
      `SELECT t.*, sub.code AS subject_code, sub.name AS subject_name
       FROM study_planner_tasks t
       LEFT JOIN subjects sub ON sub.id = t.subject_id
       WHERE t.user_id = ?
       ORDER BY t.is_completed ASC, t.due_date ASC, t.created_at DESC`,
      [req.user.id]
    );
    return res.json({ success: true, tasks });
  } catch (err) {
    return next(err);
  }
}

async function createPlannerTask(req, res, next) {
  try {
    const { title, notes = '', subjectId = null, dueDate = null, priority = 'medium' } = req.body;
    const result = await query(
      `INSERT INTO study_planner_tasks (user_id, subject_id, title, notes, due_date, priority)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [req.user.id, subjectId || null, title, notes, dueDate || null, priority]
    );
    const task = await queryOne('SELECT * FROM study_planner_tasks WHERE id = ?', [result.insertId]);
    return res.status(201).json({ success: true, message: 'Study task added.', task });
  } catch (err) {
    return next(err);
  }
}

async function updatePlannerTask(req, res, next) {
  try {
    const { id } = req.params;
    const { title, notes, dueDate, priority, isCompleted } = req.body;
    await query(
      `UPDATE study_planner_tasks
       SET title = COALESCE(?, title),
           notes = COALESCE(?, notes),
           due_date = COALESCE(?, due_date),
           priority = COALESCE(?, priority),
           is_completed = COALESCE(?, is_completed)
       WHERE id = ? AND user_id = ?`,
      [title ?? null, notes ?? null, dueDate ?? null, priority ?? null, isCompleted ?? null, id, req.user.id]
    );
    const task = await queryOne('SELECT * FROM study_planner_tasks WHERE id = ? AND user_id = ?', [id, req.user.id]);
    if (!task) return res.status(404).json({ success: false, message: 'Planner task not found.' });
    return res.json({ success: true, task });
  } catch (err) {
    return next(err);
  }
}

async function deletePlannerTask(req, res, next) {
  try {
    const result = await query('DELETE FROM study_planner_tasks WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (!result.affectedRows) return res.status(404).json({ success: false, message: 'Planner task not found.' });
    return res.json({ success: true, message: 'Task removed.' });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getDashboard,
  getSubjects,
  getAttendance,
  getTimetable,
  getInternalMarks,
  getExamResults,
  getAcademicProgress,
  getPlannerTasks,
  createPlannerTask,
  updatePlannerTask,
  deletePlannerTask,
};
