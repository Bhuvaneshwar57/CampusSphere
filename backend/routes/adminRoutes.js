const express = require('express');
const { body } = require('express-validator');
const adminController = require('../controllers/adminController');
const { authenticateJWT } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { validateRequest } = require('../middleware/validateRequest');

const router = express.Router();

router.use(authenticateJWT, authorizeRoles('super_admin'));

router.get('/dashboard', adminController.getDashboard);
router.get('/users', adminController.listUsers);
router.post(
  '/users',
  [
    body('role').isIn(['student', 'professor', 'hod', 'super_admin']),
    body('username').trim().notEmpty(),
    body('email').isEmail(),
    body('fullName').trim().notEmpty(),
  ],
  validateRequest,
  adminController.createUser
);
router.patch('/users/:id/status', adminController.toggleUserStatus);
router.post(
  '/users/:id/reset-password',
  [body('newPassword').isLength({ min: 6 }).withMessage('Password must be at least 6 characters.')],
  validateRequest,
  adminController.resetUserPassword
);

router.get('/structure', adminController.getAcademicStructure);
router.post('/departments', [body('code').trim().notEmpty(), body('name').trim().notEmpty()], validateRequest, adminController.createDepartment);
router.post('/academic-years', [body('label').trim().notEmpty(), body('startDate').notEmpty(), body('endDate').notEmpty()], validateRequest, adminController.createAcademicYear);
router.post('/semesters', [body('academicYearId').isInt(), body('number').isInt(), body('name').trim().notEmpty()], validateRequest, adminController.createSemester);
router.post('/sections', [body('departmentId').isInt(), body('semesterId').isInt(), body('name').trim().notEmpty()], validateRequest, adminController.createSection);
router.post('/subjects', [body('code').trim().notEmpty(), body('name').trim().notEmpty(), body('departmentId').isInt(), body('semesterId').isInt()], validateRequest, adminController.createSubject);

router.get('/audit-logs', adminController.getAuditLogs);
router.get('/settings', adminController.getSettings);
router.put('/settings', adminController.updateSettings);

module.exports = router;
