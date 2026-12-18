const express = require('express');
const router  = express.Router();
const assessmentCandidateController = require('../controllers/assessmentCandidate');
const authMiddleware = require('../middlewares/auth');
const decryptId        = require('../middlewares/decryptId');

router.post('/list',          [authMiddleware],                                                          assessmentCandidateController.getList.bind(assessmentCandidateController));
router.get('/options',        [authMiddleware],                                                          assessmentCandidateController.getOptions.bind(assessmentCandidateController));
router.get('/status-options', [authMiddleware],                                                          assessmentCandidateController.getStatusOptions.bind(assessmentCandidateController));
router.get('/:id',            [authMiddleware, decryptId],                                               assessmentCandidateController.getSingle.bind(assessmentCandidateController));
router.delete('/:id',         [authMiddleware, decryptId],                                               assessmentCandidateController.delete.bind(assessmentCandidateController));
router.post('/update-status', [authMiddleware],                                                          assessmentCandidateController.updateStatus.bind(assessmentCandidateController));
router.get('/:id/papers',         [authMiddleware, decryptId],                                           assessmentCandidateController.getCandidatePapers.bind(assessmentCandidateController));
router.post('/:id/manage-papers', [authMiddleware, decryptId],                                           assessmentCandidateController.manageCandidatePapers.bind(assessmentCandidateController));

module.exports = router;
