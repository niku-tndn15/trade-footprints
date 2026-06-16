const express = require('express');
const { getHealth } = require('../controllers/healthController');
const { ask } = require('../controllers/askController');

const router = express.Router();

router.get('/health', getHealth);
router.post('/ask', ask);

module.exports = router;
