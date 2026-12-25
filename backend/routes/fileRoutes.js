const express = require('express');
const { serveUploadedFile } = require('../controllers/fileController');
const { authenticateJWT } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/:bucket/:filename', authenticateJWT, serveUploadedFile);

module.exports = router;
