const express = require('express');
const router  = express.Router();
const AssessmentController = require('../controllers/assessment');
const authMiddleware = require('../middlewares/auth');
const decryptId = require('../middlewares/decryptId');
const { createAssessmentSchema, updateAssessmentSchema } = require('../validators/assessment');
const { validate } = require('../middlewares/validation');

router.get('/options', [authMiddleware], AssessmentController.getOptions.bind(AssessmentController));
router.get('/generate-url-key', [authMiddleware], AssessmentController.generateUrlKey.bind(AssessmentController));
router.get('/papers/generate-url-key', [authMiddleware], AssessmentController.generatePaperUrlKey.bind(AssessmentController));
router.get('/relations', [authMiddleware], AssessmentController.getMappedRelations.bind(AssessmentController));
router.post('/list', [authMiddleware], AssessmentController.getAssessments.bind(AssessmentController));
router.post('/', [authMiddleware, validate(createAssessmentSchema, 'body')], AssessmentController.createAssessment.bind(AssessmentController));
router.get('/:id/tab/:tabName', [authMiddleware, decryptId], AssessmentController.getSingleTab.bind(AssessmentController));
router.put('/:id/tab/:tabName', [authMiddleware, decryptId, validate(updateAssessmentSchema, 'body')], AssessmentController.updateAssessmentTab.bind(AssessmentController));
router.post('/:id/papers/map', [authMiddleware, decryptId], AssessmentController.mapPaper.bind(AssessmentController));
router.delete('/:id/papers/:paperId', [authMiddleware, decryptId], AssessmentController.unmapPaper.bind(AssessmentController));
router.get('/:id/candidates', [authMiddleware, decryptId], AssessmentController.getMappedCandidates.bind(AssessmentController));
router.get('/:id/selectable-candidates', [authMiddleware, decryptId], AssessmentController.getSelectableCandidates.bind(AssessmentController));
router.get('/:id/search-candidates', [authMiddleware, decryptId], AssessmentController.searchCandidatesForMapping.bind(AssessmentController));
router.post('/:id/candidates/map', [authMiddleware, decryptId], AssessmentController.mapCandidate.bind(AssessmentController));
router.delete('/:id/candidates/:assessmentCandidateId', [authMiddleware, decryptId], AssessmentController.unmapCandidate.bind(AssessmentController));
router.put('/:id/status', [authMiddleware, decryptId], AssessmentController.updateStatus.bind(AssessmentController));
router.post('/mass-unarchive', [authMiddleware], AssessmentController.massUnarchive.bind(AssessmentController));
router.post('/mass-delete', [authMiddleware], AssessmentController.massDelete.bind(AssessmentController));

module.exports = router;
