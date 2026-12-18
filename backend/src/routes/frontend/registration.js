'use strict';

const express = require('express');
const router  = express.Router();
const RegistrationController = require('../../controllers/frontend/registration');
const CandidateController = require('../../controllers/frontend/candidate');
const { 
    checkRegistrationSchema,
    personalSchema,
    academicSchema,
    documentsSchema
} = require('../../validators/frontend/registration');
const { validate } = require('../../middlewares/validation');
const upload = require('../../middlewares/multer');
const candidateAuth = require('../../middlewares/candidateAuth');

// Draft recovery data API
router.get('/draft-data', RegistrationController.getDraftData.bind(RegistrationController));
router.post('/verify-token', RegistrationController.verifyToken.bind(RegistrationController));
router.post('/clear-session', RegistrationController.clearSession.bind(RegistrationController));
router.post('/login', CandidateController.login.bind(CandidateController));
router.get('/me', candidateAuth, CandidateController.me.bind(CandidateController));
router.post('/change-password', candidateAuth, CandidateController.changePassword.bind(CandidateController));
router.get('/drives', candidateAuth, CandidateController.getDrives.bind(CandidateController));


// Assessment check and mapped colleges list
router.get('/:url_key', [validate(checkRegistrationSchema, 'params')], RegistrationController.checkAssessment.bind(RegistrationController));
router.get('/:url_key/colleges', [validate(checkRegistrationSchema, 'params')], RegistrationController.getCollegesByAssessment.bind(RegistrationController));
router.get('/:url_key/designations', [validate(checkRegistrationSchema, 'params')], RegistrationController.getDesignationsByAssessment.bind(RegistrationController));
router.get('/:url_key/academic-options', [validate(checkRegistrationSchema, 'params')], RegistrationController.getAcademicOptions.bind(RegistrationController));

// Independent steps saves
router.post('/personal', [validate(personalSchema, 'body')], RegistrationController.savePersonal.bind(RegistrationController));
router.post('/academic', [validate(academicSchema, 'body')], RegistrationController.saveAcademic.bind(RegistrationController));

// File uploads step save
router.post(
    '/documents', 
    upload.fields([
        { name: 'resume', maxCount: 1 },
        { name: 'profile_photo', maxCount: 1 }
    ]),
    [validate(documentsSchema, 'body')],
    RegistrationController.saveDocuments.bind(RegistrationController)
);

module.exports = router;
