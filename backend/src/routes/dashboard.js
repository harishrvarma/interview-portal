const express = require('express');
const router  = express.Router();
const DashboardController = require('../controllers/dashboard');
const authMiddleware = require('../middlewares/auth');

router.get('/', [authMiddleware], DashboardController.getDashboardData.bind(DashboardController));

module.exports = router;
