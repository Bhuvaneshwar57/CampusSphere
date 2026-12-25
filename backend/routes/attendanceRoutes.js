const express = require('express');
const { body } = require('express-validator');
const attendanceController = require('../controllers/attendanceController');
const { authenticateJWT } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { validateRequest } = require('../middleware/validateRequest');

const router = express.Router();

router.use(authenticateJWT);

router.get('/sheet', authorizeRoles('professor', 'hod', 'super_admin'), attendanceController.getAttendanceSheet);
router.post(
  '/mark',
  authorizeRoles('professor'),
  [
    body('subjectId').isInt().withMessage('Valid subjectId is required.'),
    body('sectionId').isInt().withMessage('Valid sectionId is required.'),
    body('attendanceDate').notEmpty().withMessage('Attendance date is required.'),
    body('entries').isArray({ min: 1 }).withMessage('Attendance entries cannot be empty.'),
  ],
  validateRequest,
  attendanceController.markAttendance
);
router.get('/reports', authorizeRoles('professor', 'hod', 'super_admin'), attendanceController.getAttendanceReports);

module.exports = router;
