const { queryOne } = require('../config/db');

function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Unauthorized.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Required role: ${allowedRoles.join(' or ')}.`,
      });
    }
    return next();
  };
}

function enforceDepartmentScope(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'Unauthorized.' });
  }
  if (req.user.role === 'super_admin') {
    return next();
  }
  if (req.user.role === 'hod' && !req.user.departmentId) {
    return res.status(403).json({ success: false, message: 'HOD account is not assigned to any department.' });
  }
  const requestedDeptId = req.params.departmentId || req.query.departmentId || req.body?.departmentId;
  if (requestedDeptId && Number(requestedDeptId) !== Number(req.user.departmentId)) {
    return res.status(403).json({ success: false, message: 'Cross-department access is prohibited.' });
  }
  return next();
}

async function verifyProfessorSubjectAccess(professorId, subjectId, sectionId = null) {
  if (!professorId || !subjectId) return false;
  let sql = 'SELECT id FROM professor_subjects WHERE professor_id = ? AND subject_id = ?';
  const params = [professorId, subjectId];
  if (sectionId) {
    sql += ' AND section_id = ?';
    params.push(sectionId);
  }
  const row = await queryOne(sql, params);
  return Boolean(row);
}

module.exports = {
  authorizeRoles,
  enforceDepartmentScope,
  verifyProfessorSubjectAccess,
};
