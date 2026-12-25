const express = require('express');
const { body } = require('express-validator');
const assignmentController = require('../controllers/assignmentController');
const { authenticateJWT } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { uploadAssignment, uploadSubmission } = require('../config/upload');
const { validateRequest } = require('../middleware/validateRequest');

const router = express.Router();

router.use(authenticateJWT);

router.get('/', assignmentController.listAssignments);
router.post(
  '/',
  authorizeRoles('professor'),
  uploadAssignment.single('attachment'),
  [
    body('subjectId').isInt().withMessage('Subject is required.'),
    body('sectionId').isInt().withMessage('Section is required.'),
    body('title').trim().notEmpty().withMessage('Title is required.'),
    body('instructions').trim().notEmpty().withMessage('Instructions are required.'),
    body('dueDate').notEmpty().withMessage('Due date is required.'),
  ],
  validateRequest,
  assignmentController.createAssignment
);
router.delete('/:id', authorizeRoles('professor'), assignmentController.deleteAssignment);

router.post('/:id/submit', authorizeRoles('student'), uploadSubmission.single('file'), assignmentController.submitAssignment);
router.get('/:id/submissions', authorizeRoles('professor', 'hod'), assignmentController.getSubmissions);
router.put('/submissions/:submissionId/evaluate', authorizeRoles('professor'), assignmentController.evaluateSubmission);

module.exports = router;
