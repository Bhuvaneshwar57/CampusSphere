const express = require('express');
const aiController = require('../controllers/aiController');
const { authenticateJWT } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticateJWT);
router.get('/status', aiController.getStatus);
router.post('/ask', aiController.ask);
router.post('/summarize', aiController.summarize);
router.post('/generate-quiz', aiController.generateQuiz);

module.exports = router;
