const express = require('express');
const { globalSearch } = require('../controllers/searchController');
const { authenticateJWT } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', authenticateJWT, globalSearch);

module.exports = router;
