'use strict';

const express = require('express');
const router = express.Router();
const tagController = require('../controllers/tag');

router.get('/options', tagController.getOptions);
router.post('/list', tagController.getList);
router.get('/:id', tagController.getSingle);
router.post('/create', tagController.create);
router.put('/:id', tagController.update);
router.delete('/:id', tagController.delete);
router.post('/mass-delete', tagController.massDelete);

module.exports = router;
