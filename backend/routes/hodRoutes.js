const express = require('express');
const { body } = require('express-validator');
const hodController = require('../controllers/hodController');
const { authenticateJWT } = require('../middleware/authMiddleware');
const { authorizeRoles, enforceDepartmentScope } = require('../middleware/roleMiddleware');
const { validateRequest } = require('../middleware/validateRequest');

const router = express.Router();

router.use(authenticateJWT, authorizeRoles('hod'), enforceDepartmentScope);

router.get('/dashboard', hodController.getDashboard);
router.get('/students', hodController.getStudents);
router.get('/professors', hodController.getProfessors);
router.post(
  '/professor-assignments',
  [
    body('professorId').isInt(),
    body('subjectId').isInt(),
    body('semesterId').isInt(),
    body('sectionId').isInt(),
  ],
  validateRequest,
  hodController.assignProfessorSubject
);
router.delete('/professor-assignments/:id', hodController.removeProfessorAssignment);

router.get('/meta', hodController.getDepartmentMeta);
router.post(
  '/subjects',
  [body('code').trim().notEmpty(), body('name').trim().notEmpty(), body('semesterId').isInt()],
  validateRequest,
  hodController.createSubject
);
router.put('/subjects/:id', hodController.updateSubject);
router.post(
  '/sections',
  [body('semesterId').isInt(), body('name').trim().notEmpty()],
  validateRequest,
  hodController.createSection
);

router.get('/timetables', hodController.getTimetables);
router.post('/timetables', hodController.saveTimetableSlot);
router.delete('/timetables/:id', hodController.deleteTimetableSlot);

router.get('/monitoring', hodController.getMonitoring);
router.get('/approvals', hodController.getApprovals);
router.put('/approvals/:id', hodController.reviewApproval);

module.exports = router;
