'use strict';

const express = require('express');
const router = express.Router();
const questionSourceController = require('../controllers/questionSource');
const authMiddleware = require('../middlewares/auth');

router.post('/list', [authMiddleware], questionSourceController.getList.bind(questionSourceController));
router.get('/options', [authMiddleware], questionSourceController.getOptions.bind(questionSourceController));
router.get('/:id', [authMiddleware], questionSourceController.getById.bind(questionSourceController));
router.post('/', [authMiddleware], questionSourceController.create.bind(questionSourceController));
router.put('/:id', [authMiddleware], questionSourceController.update.bind(questionSourceController));
router.delete('/:id', [authMiddleware], questionSourceController.delete.bind(questionSourceController));

module.exports = router;
