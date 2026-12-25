const express = require('express');
const { body } = require('express-validator');
const quizController = require('../controllers/quizController');
const { authenticateJWT } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { validateRequest } = require('../middleware/validateRequest');

const router = express.Router();

router.use(authenticateJWT);

router.get('/', quizController.listQuizzes);
router.post(
  '/',
  authorizeRoles('professor'),
  [
    body('subjectId').isInt(),
    body('sectionId').isInt(),
    body('title').trim().notEmpty(),
    body('questions').isArray({ min: 1 }),
  ],
  validateRequest,
  quizController.createQuiz
);
router.delete('/:id', authorizeRoles('professor'), quizController.deleteQuiz);

router.post('/:id/start', authorizeRoles('student'), quizController.startQuizAttempt);
router.post('/:id/submit', authorizeRoles('student'), quizController.submitQuizAttempt);
router.get('/:id/results', quizController.getQuizResults);

module.exports = router;
