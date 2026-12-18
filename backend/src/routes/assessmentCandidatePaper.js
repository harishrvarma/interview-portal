const express = require('express');
const router  = express.Router();
const assessmentCandidatePaperController = require('../controllers/assessmentCandidatePaper');
const authMiddleware = require('../middlewares/auth');

router.post('/list', [authMiddleware], assessmentCandidatePaperController.getList.bind(assessmentCandidatePaperController));
router.get('/status-options', [authMiddleware], assessmentCandidatePaperController.getStatusOptions.bind(assessmentCandidatePaperController));
router.post('/mass-status', [authMiddleware], assessmentCandidatePaperController.massUpdateStatus.bind(assessmentCandidatePaperController));
router.get('/:id', [authMiddleware], assessmentCandidatePaperController.getDetail.bind(assessmentCandidatePaperController));
router.put('/:id', [authMiddleware], assessmentCandidatePaperController.updateSettings.bind(assessmentCandidatePaperController));
router.post('/:id/extend-time', [authMiddleware], assessmentCandidatePaperController.extendTime.bind(assessmentCandidatePaperController));
router.get('/candidate-paper/:candidatePaperId/captures', [authMiddleware], assessmentCandidatePaperController.getCapturedImages.bind(assessmentCandidatePaperController));
router.delete('/candidate-paper/:candidatePaperId/captures', [authMiddleware], assessmentCandidatePaperController.clearCapturedImages.bind(assessmentCandidatePaperController));

module.exports = router;
