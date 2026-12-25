const { query } = require('../config/db');

async function globalSearch(req, res, next) {
  try {
    const q = String(req.query.q || '').trim();
    if (q.length < 2) {
      return res.json({ success: true, results: { subjects: [], materials: [], assignments: [], announcements: [], people: [] } });
    }
    const like = `%${q}%`;

    let subjects = [];
    let materials = [];
    let assignments = [];
    let announcements = [];
    let people = [];

    if (req.user.role === 'student') {
      subjects = await query(
        `SELECT sub.id, sub.code, sub.name
         FROM student_enrollments se JOIN subjects sub ON sub.id = se.subject_id
         WHERE se.student_id = ? AND (sub.code LIKE ? OR sub.name LIKE ?) LIMIT 6`,
        [req.user.studentId, like, like]
      );
      materials = await query(
        `SELECT sm.id, sm.title, sm.material_type, sub.code AS subject_code
         FROM study_materials sm
         JOIN student_enrollments se ON se.subject_id = sm.subject_id AND se.student_id = ?
         JOIN subjects sub ON sub.id = sm.subject_id
         WHERE sm.is_published = 1 AND (sm.title LIKE ? OR sm.module_title LIKE ?) LIMIT 6`,
        [req.user.studentId, like, like]
      );
      assignments = await query(
        `SELECT a.id, a.title, a.due_date, sub.code AS subject_code
         FROM assignments a
         JOIN student_enrollments se ON se.subject_id = a.subject_id AND se.section_id = a.section_id AND se.student_id = ?
         JOIN subjects sub ON sub.id = a.subject_id
         WHERE a.title LIKE ? LIMIT 6`,
        [req.user.studentId, like]
      );
      announcements = await query(
        `SELECT id, title, priority, created_at FROM announcements
         WHERE target_role IN ('all', 'student') AND (department_id IS NULL OR department_id = ?) AND title LIKE ? LIMIT 5`,
        [req.user.departmentId, like]
      );
    } else {
      const deptClause = req.user.role === 'super_admin' ? '' : 'AND sub.department_id = ?';
      const deptParams = req.user.role === 'super_admin' ? [like, like] : [req.user.departmentId, like, like];

      subjects = await query(
        `SELECT sub.id, sub.code, sub.name FROM subjects sub WHERE 1=1 ${deptClause} AND (sub.code LIKE ? OR sub.name LIKE ?) LIMIT 6`,
        deptParams
      );
      materials = await query(
        `SELECT sm.id, sm.title, sm.material_type, sub.code AS subject_code
         FROM study_materials sm JOIN subjects sub ON sub.id = sm.subject_id
         WHERE 1=1 ${deptClause} AND (sm.title LIKE ? OR sm.module_title LIKE ?) LIMIT 6`,
        deptParams
      );
      assignments = await query(
        `SELECT a.id, a.title, a.due_date, sub.code AS subject_code
         FROM assignments a JOIN subjects sub ON sub.id = a.subject_id
         WHERE 1=1 ${deptClause} AND (a.title LIKE ? OR sub.code LIKE ?) LIMIT 6`,
        deptParams
      );
      announcements = await query(
        `SELECT id, title, priority, created_at FROM announcements WHERE title LIKE ? LIMIT 5`,
        [like]
      );

      if (req.user.role === 'hod' || req.user.role === 'super_admin') {
        const pDept = req.user.role === 'hod' ? 'AND COALESCE(s.department_id, p.department_id) = ?' : '';
        const pParams = req.user.role === 'hod' ? [req.user.departmentId, like, like, like, like] : [like, like, like, like];
        people = await query(
          `SELECT u.id, u.full_name, u.email, r.display_name AS role, COALESCE(s.usn, p.faculty_id) AS institutional_id
           FROM users u
           JOIN roles r ON r.id = u.role_id
           LEFT JOIN students s ON s.user_id = u.id
           LEFT JOIN professors p ON p.user_id = u.id
           WHERE 1=1 ${pDept} AND (u.full_name LIKE ? OR u.username LIKE ? OR s.usn LIKE ? OR p.faculty_id LIKE ?)
           LIMIT 8`,
          pParams
        );
      }
    }

    return res.json({ success: true, results: { subjects, materials, assignments, announcements, people } });
  } catch (err) {
    return next(err);
  }
}

module.exports = { globalSearch };
