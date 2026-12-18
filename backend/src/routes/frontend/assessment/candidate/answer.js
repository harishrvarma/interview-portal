'use strict';

const express = require('express');
const router = express.Router();
const candidateAuth = require('../../../../middlewares/candidateAuth');
const CandidateAnswerController = require('../../../../controllers/frontend/assessment/candidate/answer');

router.post('/save', candidateAuth, CandidateAnswerController.saveAnswer.bind(CandidateAnswerController));

module.exports = router;
