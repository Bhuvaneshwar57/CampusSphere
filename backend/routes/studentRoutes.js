const express = require('express');
const { body } = require('express-validator');
const studentController = require('../controllers/studentController');
const { authenticateJWT } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { validateRequest } = require('../middleware/validateRequest');

const router = express.Router();

router.use(authenticateJWT, authorizeRoles('student'));

router.get('/dashboard', studentController.getDashboard);
router.get('/subjects', studentController.getSubjects);
router.get('/attendance', studentController.getAttendance);
router.get('/timetable', studentController.getTimetable);
router.get('/internal-marks', studentController.getInternalMarks);
router.get('/results', studentController.getExamResults);
router.get('/progress', studentController.getAcademicProgress);

router.get('/planner', studentController.getPlannerTasks);
router.post(
  '/planner',
  [body('title').trim().notEmpty().withMessage('Task title is required.')],
  validateRequest,
  studentController.createPlannerTask
);
router.put('/planner/:id', studentController.updatePlannerTask);
router.delete('/planner/:id', studentController.deletePlannerTask);

module.exports = router;
