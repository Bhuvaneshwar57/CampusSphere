const express = require('express');
const reportController = require('../controllers/reportController');
const { authenticateJWT } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

const router = express.Router();

router.use(authenticateJWT);

router.get('/attendance', reportController.exportAttendance);
router.get('/results', authorizeRoles('student'), reportController.exportResults);
router.get('/department', authorizeRoles('hod', 'super_admin'), reportController.exportDepartmentReport);

module.exports = router;
