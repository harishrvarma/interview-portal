const express = require('express');
const router  = express.Router();
const questionController = require('../controllers/question');
const authMiddleware = require('../middlewares/auth');
const decryptId = require('../middlewares/decryptId');
const { validate } = require('../middlewares/validation');
const upload = require('../middlewares/multer');
const {
    createQuestionSchema,
    updateQuestionInfoSchema,
    updateQuestionOptionsSchema,
    updateQuestionCategoriesSchema,
    updateQuestionCodingSchema
} = require('../validators/question');
const { ValidationError } = require('../utils/errors');

// Middleware to dynamically validate tab schemas
const validateQuestionTab = (req, res, next) => {
    const { tabName } = req.params;
    if (tabName === 'info') {
        return validate(updateQuestionInfoSchema, 'body')(req, res, next);
    } else if (tabName === 'options') {
        return validate(updateQuestionOptionsSchema, 'body')(req, res, next);
    } else if (tabName === 'categories') {
        return validate(updateQuestionCategoriesSchema, 'body')(req, res, next);
    } else if (tabName === 'coding') {
        return validate(updateQuestionCodingSchema, 'body')(req, res, next);
    } else {
        next(new ValidationError('Invalid tab name.'));
    }
};

router.get('/options', [authMiddleware], questionController.getOptions.bind(questionController));
router.get('/check-code', [authMiddleware], questionController.checkCodeExists.bind(questionController));
router.get('/existing-codes', [authMiddleware], questionController.getExistingCodes.bind(questionController));
router.post('/list', [authMiddleware], questionController.getQuestions.bind(questionController));
router.post('/', [authMiddleware, validate(createQuestionSchema, 'body')], questionController.createQuestion.bind(questionController));
router.get('/:id/tab/:tabName', [authMiddleware, decryptId], questionController.getSingleTab.bind(questionController));
router.put('/:id/tab/:tabName', [authMiddleware, decryptId, validateQuestionTab], questionController.updateQuestionTab.bind(questionController));
router.get('/status-options', [authMiddleware], questionController.getStatusOptions.bind(questionController));
router.post('/upload-image', [authMiddleware, upload.single('image')], questionController.uploadImage.bind(questionController));
router.post('/upload-option-image', [authMiddleware, upload.single('question_option_image')], questionController.uploadOptionImage.bind(questionController));
router.post('/validate-import', [authMiddleware], questionController.validateImport.bind(questionController));
router.post('/save-import', [authMiddleware], questionController.saveImport.bind(questionController));
router.post('/update-status', [authMiddleware], questionController.massUpdateStatus.bind(questionController));
router.post('/mass-delete', [authMiddleware], questionController.massDelete.bind(questionController));
router.post('/mass-unarchive', [authMiddleware], questionController.massUnarchive.bind(questionController));
router.post('/run-node-code', [authMiddleware], questionController.runNodeCode.bind(questionController));
router.get('/tag-options', [authMiddleware], questionController.getTagOptions.bind(questionController));
router.post('/mass-add-tag', [authMiddleware], questionController.massAddTag.bind(questionController));
router.post('/mass-remove-tag', [authMiddleware], questionController.massRemoveTag.bind(questionController));
router.post('/mass-clear-tags', [authMiddleware], questionController.massClearTags.bind(questionController));
router.get('/:id/tags', [authMiddleware, decryptId], questionController.getQuestionTags.bind(questionController));
router.put('/:id/tags', [authMiddleware, decryptId], questionController.updateQuestionTags.bind(questionController));

module.exports = router;
