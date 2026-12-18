const express = require('express');
const router  = express.Router();
const assessmentPaperController = require('../controllers/assessmentPaper');
const authMiddleware = require('../middlewares/auth');

router.post('/list', [authMiddleware], assessmentPaperController.getList.bind(assessmentPaperController));
router.post('/assessment/:assessmentId/candidates', [authMiddleware], assessmentPaperController.getAssignedCandidates.bind(assessmentPaperController));
router.get('/assessment/:assessmentId/papers', [authMiddleware], assessmentPaperController.getPapersForAssessment.bind(assessmentPaperController));
router.post('/assessment/:assessmentId/assign', [authMiddleware], assessmentPaperController.assignCandidates.bind(assessmentPaperController));
router.post('/assessment/:assessmentId/unassign', [authMiddleware], assessmentPaperController.unassignCandidates.bind(assessmentPaperController));
router.post('/:assessmentPaperId/calculate-result', [authMiddleware], assessmentPaperController.calculateResult.bind(assessmentPaperController));
router.post('/:assessmentPaperId/start-calculate', [authMiddleware], assessmentPaperController.startCalculate.bind(assessmentPaperController));
router.put('/:id', [authMiddleware], assessmentPaperController.update.bind(assessmentPaperController));
router.post('/:id/extend-time', [authMiddleware], assessmentPaperController.extendTime.bind(assessmentPaperController));

module.exports = router;
