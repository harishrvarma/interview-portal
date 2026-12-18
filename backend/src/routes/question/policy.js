'use strict';

const express = require('express');
const router  = express.Router();
const questionPolicyController = require('../../controllers/question/policy');
const authMiddleware = require('../../middlewares/auth');
const decryptId = require('../../middlewares/decryptId');
const { validate } = require('../../middlewares/validation');
const {
    createQuestionPolicySchema,
    updateQuestionPolicyInfoSchema,
    updateQuestionPolicyRuleSchema
} = require('../../validators/question/policy');

const validateTab = (req, res, next) => {
    const { tabName } = req.params;
    if (tabName === 'rule') {
        return validate(updateQuestionPolicyRuleSchema, 'body')(req, res, next);
    }
    return validate(updateQuestionPolicyInfoSchema, 'body')(req, res, next);
};

router.get('/options', [authMiddleware], questionPolicyController.getOptions.bind(questionPolicyController));
router.post('/list', [authMiddleware], questionPolicyController.getPolicies.bind(questionPolicyController));
router.post('/mass-delete', [authMiddleware], questionPolicyController.massDelete.bind(questionPolicyController));
router.post('/', [authMiddleware, validate(createQuestionPolicySchema, 'body')], questionPolicyController.createPolicy.bind(questionPolicyController));
router.get('/:id/check-availability', [authMiddleware, decryptId], questionPolicyController.checkPolicyAvailability.bind(questionPolicyController));
router.get('/:id/tab/:tabName', [authMiddleware, decryptId], questionPolicyController.getSingleTab.bind(questionPolicyController));
router.put('/:id/tab/:tabName', [authMiddleware, decryptId, validateTab], questionPolicyController.updatePolicyTab.bind(questionPolicyController));
router.delete('/:id', [authMiddleware, decryptId], questionPolicyController.deletePolicy.bind(questionPolicyController));

module.exports = router;
