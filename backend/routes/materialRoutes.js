const express = require('express');
const { body } = require('express-validator');
const materialController = require('../controllers/materialController');
const { authenticateJWT } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { uploadMaterial } = require('../config/upload');
const { validateRequest } = require('../middleware/validateRequest');

const router = express.Router();

router.use(authenticateJWT);

router.get('/', materialController.listMaterials);
router.post(
  '/',
  authorizeRoles('professor', 'hod'),
  uploadMaterial.single('file'),
  [
    body('subjectId').isInt().withMessage('Valid subject is required.'),
    body('title').trim().notEmpty().withMessage('Material title is required.'),
  ],
  validateRequest,
  materialController.createMaterial
);
router.put('/:id', authorizeRoles('professor', 'hod'), materialController.updateMaterial);
router.delete('/:id', authorizeRoles('professor', 'hod'), materialController.deleteMaterial);
router.post('/:id/bookmark', authorizeRoles('student'), materialController.toggleBookmark);

module.exports = router;
