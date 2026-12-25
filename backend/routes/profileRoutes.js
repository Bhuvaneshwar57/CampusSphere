const express = require('express');
const profileController = require('../controllers/profileController');
const { authenticateJWT } = require('../middleware/authMiddleware');
const { uploadProfile } = require('../config/upload');

const router = express.Router();

router.use(authenticateJWT);
router.get('/', profileController.getProfile);
router.put('/', profileController.updateProfile);
router.post('/avatar', uploadProfile.single('avatar'), profileController.uploadAvatar);

module.exports = router;
