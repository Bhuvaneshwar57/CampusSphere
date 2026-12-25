const express = require('express');
const { body } = require('express-validator');
const professorController = require('../controllers/professorController');
const { authenticateJWT } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { validateRequest } = require('../middleware/validateRequest');

const router = express.Router();

router.use(authenticateJWT, authorizeRoles('professor'));

router.get('/dashboard', professorController.getDashboard);
router.get('/classes', professorController.getAssignedClasses);
router.get('/students', professorController.getStudents);
router.get('/timetable', professorController.getTimetable);
router.get('/analytics', professorController.getAnalytics);
router.get('/requests', professorController.getMyRequests);
router.post(
  '/requests',
  [
    body('requestType').isIn(['attendance_correction', 'timetable_change', 'marks_correction']),
    body('targetTable').trim().notEmpty(),
    body('title').trim().notEmpty().withMessage('Request title is required.'),
    body('reason').trim().notEmpty().withMessage('Reason is required.'),
  ],
  validateRequest,
  professorController.submitApprovalRequest
);

module.exports = router;
