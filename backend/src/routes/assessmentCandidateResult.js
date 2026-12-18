const express = require('express');
const router  = express.Router();
const assessmentCandidateResultController = require('../controllers/assessmentCandidateResult');
const authMiddleware = require('../middlewares/auth');

router.post('/list', [authMiddleware], assessmentCandidateResultController.getList.bind(assessmentCandidateResultController));
router.get('/status-options', [authMiddleware], assessmentCandidateResultController.getStatusOptions.bind(assessmentCandidateResultController));
router.post('/mass-status', [authMiddleware], assessmentCandidateResultController.massUpdateStatus.bind(assessmentCandidateResultController));
router.get('/result-status-options', [authMiddleware], assessmentCandidateResultController.getResultStatusOptions.bind(assessmentCandidateResultController));
router.post('/mass-result-status', [authMiddleware], assessmentCandidateResultController.massUpdateResultStatus.bind(assessmentCandidateResultController));
router.get('/:id', [authMiddleware], assessmentCandidateResultController.getDetail.bind(assessmentCandidateResultController));

router.put('/:id', [authMiddleware], assessmentCandidateResultController.updateSettings.bind(assessmentCandidateResultController));
router.post('/:id/extend-time', [authMiddleware], assessmentCandidateResultController.extendTime.bind(assessmentCandidateResultController));
router.get('/candidate-paper/:candidatePaperId/captures', [authMiddleware], assessmentCandidateResultController.getCapturedImages.bind(assessmentCandidateResultController));
router.delete('/candidate-paper/:candidatePaperId/captures', [authMiddleware], assessmentCandidateResultController.clearCapturedImages.bind(assessmentCandidateResultController));

module.exports = router;
