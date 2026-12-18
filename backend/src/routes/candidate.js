'use strict';

const express = require('express');
const router  = express.Router();
const candidateController = require('../controllers/candidate');
const authMiddleware    = require('../middlewares/auth');
const decryptId        = require('../middlewares/decryptId');
const { validate }      = require('../middlewares/validation');
const upload            = require('../middlewares/multer');
const { personalSchema, academicSchema, documentsSchema } = require('../validators/candidate');

router.post('/list',          [authMiddleware],                                       candidateController.getList.bind(candidateController));
router.get('/options',        [authMiddleware],                                       candidateController.getOptions.bind(candidateController));
router.post('/personal',      [authMiddleware, validate(personalSchema, 'body')],    candidateController.savePersonal.bind(candidateController));
router.post('/academic',      [authMiddleware, validate(academicSchema, 'body')],    candidateController.saveAcademic.bind(candidateController));
router.post(
    '/documents',
    [
        authMiddleware,
        upload.fields([
            { name: 'resume', maxCount: 1 },
            { name: 'profile_photo', maxCount: 1 }
        ]),
        validate(documentsSchema, 'body')
    ],
    candidateController.saveDocuments.bind(candidateController)
);
router.get('/status-options', [authMiddleware],                                       candidateController.getStatusOptions.bind(candidateController));
router.post('/mass-status',   [authMiddleware],                                       candidateController.massUpdateStatus.bind(candidateController));
router.get('/active-options', [authMiddleware],                                       candidateController.getActiveOptions.bind(candidateController));
router.post('/mass-active',   [authMiddleware],                                       candidateController.massUpdateActiveStatus.bind(candidateController));
router.post('/mass-unarchive', [authMiddleware],                                      candidateController.massUnarchive.bind(candidateController));
router.post('/mass-delete',    [authMiddleware],                                      candidateController.massDelete.bind(candidateController));
router.get('/:id',            [authMiddleware, decryptId],                            candidateController.getSingle.bind(candidateController));

module.exports = router;
