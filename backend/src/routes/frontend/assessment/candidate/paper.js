'use strict';

const express = require('express');
const router = express.Router();
const candidateAuth = require('../../../../middlewares/candidateAuth');
const CandidatePaperController = require('../../../../controllers/frontend/assessment/candidate/paper');

router.get('/exam/:url_key', candidateAuth, CandidatePaperController.getExamDetails.bind(CandidatePaperController));
router.get('/exam/:url_key/violation-config', candidateAuth, CandidatePaperController.getViolationConfig.bind(CandidatePaperController));
router.post('/exam/:url_key/log-violation', candidateAuth, CandidatePaperController.logViolation.bind(CandidatePaperController));
router.post('/exam/:url_key/start-section', candidateAuth, CandidatePaperController.startSection.bind(CandidatePaperController));
router.post('/exam/:url_key/submit-section', candidateAuth, CandidatePaperController.submitSection.bind(CandidatePaperController));
router.post('/exam/:url_key/heartbeat', candidateAuth, CandidatePaperController.heartbeat.bind(CandidatePaperController));
router.post('/exam/:url_key/run-node-code', candidateAuth, CandidatePaperController.runNodeCode.bind(CandidatePaperController));
router.post('/exam/:url_key/capture-photo', candidateAuth, CandidatePaperController.capturePhoto.bind(CandidatePaperController));
router.post('/submit', candidateAuth, CandidatePaperController.submitExam.bind(CandidatePaperController));

module.exports = router;
