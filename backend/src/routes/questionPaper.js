const express = require('express');
const router  = express.Router();
const questionPaperController = require('../controllers/questionPaper');
const authMiddleware = require('../middlewares/auth');
const decryptId = require('../middlewares/decryptId');
const { validate } = require('../middlewares/validation');
const {
    createQuestionPaperSchema,
    updateQuestionPaperInfoSchema,
    updateQuestionPaperQuestionsSchema
} = require('../validators/questionPaper');
const { ValidationError } = require('../utils/errors');

// Middleware to dynamically validate tab schemas
const validateQuestionPaperTab = (req, res, next) => {
    const { tabName } = req.params;
    if (tabName === 'info') {
        return validate(updateQuestionPaperInfoSchema, 'body')(req, res, next);
    } else if (tabName === 'questions') {
        return validate(updateQuestionPaperQuestionsSchema, 'body')(req, res, next);
    } else {
        next(new ValidationError('Invalid tab name.'));
    }
};

router.get('/options', [authMiddleware], questionPaperController.getOptions.bind(questionPaperController));
router.post('/list', [authMiddleware], questionPaperController.getQuestionPapers.bind(questionPaperController));
router.post('/', [authMiddleware, validate(createQuestionPaperSchema, 'body')], questionPaperController.createQuestionPaper.bind(questionPaperController));
router.get('/status-options', [authMiddleware], questionPaperController.getStatusOptions.bind(questionPaperController));
router.get('/:id/view', [authMiddleware, decryptId], questionPaperController.getSectionWiseDetails.bind(questionPaperController));
router.get('/:id/tab/:tabName', [authMiddleware, decryptId], questionPaperController.getSingleTab.bind(questionPaperController));
router.put('/:id/tab/:tabName', [authMiddleware, decryptId, validateQuestionPaperTab], questionPaperController.updateQuestionPaperTab.bind(questionPaperController));
router.post('/update-status', [authMiddleware], questionPaperController.massUpdateStatus.bind(questionPaperController));
router.post('/mass-unarchive', [authMiddleware], questionPaperController.massUnarchive.bind(questionPaperController));
router.post('/mass-delete', [authMiddleware], questionPaperController.massDelete.bind(questionPaperController));

module.exports = router;
