const express = require('express');
const { body } = require('express-validator');
const marksController = require('../controllers/marksController');
const { authenticateJWT } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { validateRequest } = require('../middleware/validateRequest');

const router = express.Router();

router.use(authenticateJWT);

router.get('/', authorizeRoles('professor', 'hod', 'super_admin'), marksController.getMarksSheet);
router.post(
  '/bulk',
  authorizeRoles('professor'),
  [
    body('subjectId').isInt().withMessage('Valid subjectId is required.'),
    body('sectionId').isInt().withMessage('Valid sectionId is required.'),
    body('entries').isArray({ min: 1 }).withMessage('Marks entries are required.'),
  ],
  validateRequest,
  marksController.saveBulkMarks
);
router.get('/audit-history', authorizeRoles('professor', 'hod', 'super_admin'), marksController.getMarksAuditHistory);

module.exports = router;
