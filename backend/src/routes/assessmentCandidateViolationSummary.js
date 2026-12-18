'use strict';
const express = require('express');
const router  = express.Router();
const controller   = require('../controllers/assessmentCandidateViolationSummary');
const authMiddleware = require('../middlewares/auth');
const decryptId    = require('../middlewares/decryptId');
const { validate } = require('../middlewares/validation');
const { createSchema, updateSchema } = require('../validators/assessmentCandidateViolationSummary');

router.post('/list', [authMiddleware], controller.getList.bind(controller));
router.get('/logs',  [authMiddleware], controller.getViolationLogs.bind(controller));
router.get('/config/:id', [authMiddleware, decryptId], controller.getViolationConfig.bind(controller));
router.post('/trigger', [authMiddleware], controller.triggerViolation.bind(controller));
router.post('/',     [authMiddleware, validate(createSchema, 'body')], controller.create.bind(controller));
router.get('/:id',   [authMiddleware, decryptId], controller.getSingle.bind(controller));
router.put('/:id',   [authMiddleware, decryptId, validate(updateSchema, 'body')], controller.update.bind(controller));
router.delete('/clear/:candidate_paper_id', [authMiddleware], controller.clearViolations.bind(controller));
router.delete('/:id',[authMiddleware, decryptId], controller.delete.bind(controller));

module.exports = router;
