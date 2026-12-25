const { verifyToken } = require('../utils/jwt');
const { queryOne } = require('../config/db');

async function authenticateJWT(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : (req.query.token ? String(req.query.token).trim() : '');

    if (!token) {
      return res.status(401).json({ success: false, message: 'Authentication required. Please log in.' });
    }

    const decoded = verifyToken(token);
    const user = await queryOne(
      `SELECT u.id, u.username, u.email, u.full_name, u.phone, u.avatar_url, u.theme_preference, u.is_active,
              r.name AS role, r.display_name AS role_display,
              s.id AS student_id, s.usn, s.department_id AS student_dept_id, s.current_semester_id, s.section_id,
              p.id AS professor_id, p.faculty_id AS prof_faculty_id, p.department_id AS prof_dept_id,
              h.id AS hod_id, h.faculty_id AS hod_faculty_id, h.department_id AS hod_dept_id
       FROM users u
       JOIN roles r ON r.id = u.role_id
       LEFT JOIN students s ON s.user_id = u.id
       LEFT JOIN professors p ON p.user_id = u.id
       LEFT JOIN hods h ON h.user_id = u.id
       WHERE u.id = ?`,
      [decoded.userId]
    );

    if (!user || !user.is_active) {
      return res.status(401).json({ success: false, message: 'Account is inactive or no longer exists.' });
    }

    req.user = {
      id: user.id,
      username: user.username,
      email: user.email,
      fullName: user.full_name,
      phone: user.phone,
      avatarUrl: user.avatar_url,
      themePreference: user.theme_preference,
      role: user.role,
      roleDisplay: user.role_display,
      studentId: user.student_id || null,
      usn: user.usn || null,
      semesterId: user.current_semester_id || null,
      sectionId: user.section_id || null,
      professorId: user.professor_id || null,
      hodId: user.hod_id || null,
      facultyId: user.prof_faculty_id || user.hod_faculty_id || null,
      departmentId: user.student_dept_id || user.prof_dept_id || user.hod_dept_id || null,
    };

    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Session expired. Please sign in again.' });
    }
    return res.status(401).json({ success: false, message: 'Invalid authentication token.' });
  }
}

module.exports = { authenticateJWT };
