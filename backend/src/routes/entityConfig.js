const express = require('express');
const router = express.Router();
const authMiddleware = require('../middlewares/auth');
const entityConfigController = require('../controllers/entity/config');

router.get('/', authMiddleware, entityConfigController.getConfig);
router.post('/column-options', authMiddleware, entityConfigController.getColumnOptions);

module.exports = router;
