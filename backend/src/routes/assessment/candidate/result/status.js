'use strict';
const express = require('express');
const router  = express.Router();
const controller = require('../../../../controllers/assessment/candidate/result/status');
const authMiddleware = require('../../../../middlewares/auth');
const decryptId = require('../../../../middlewares/decryptId');
const { validate } = require('../../../../middlewares/validation');
const { createSchema, updateSchema } = require('../../../../validators/assessment/candidate/result/status');

router.get('/options',        [authMiddleware],                            controller.getOptions.bind(controller));
router.post('/list',          [authMiddleware],                            controller.getList.bind(controller));
router.post('/',              [authMiddleware, validate(createSchema, 'body')], controller.create.bind(controller));
router.get('/:id',            [authMiddleware, decryptId],                 controller.getSingle.bind(controller));
router.put('/:id',            [authMiddleware, decryptId, validate(updateSchema, 'body')], controller.update.bind(controller));
router.delete('/:id',         [authMiddleware, decryptId],                 controller.delete.bind(controller));

module.exports = router;
