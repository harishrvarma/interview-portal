const express = require('express');
const router  = express.Router();
const collegeCourseController = require('../../controllers/college/course');
const authMiddleware          = require('../../middlewares/auth');
const decryptId              = require('../../middlewares/decryptId');
const { validate }            = require('../../middlewares/validation');
const { createCourseSchema, updateCourseSchema } = require('../../validators/college/course');

router.post('/list', [authMiddleware], collegeCourseController.getList.bind(collegeCourseController));
router.post('/',     [authMiddleware, validate(createCourseSchema, 'body')], collegeCourseController.create.bind(collegeCourseController));
router.get('/:id',   [authMiddleware, decryptId], collegeCourseController.getSingle.bind(collegeCourseController));
router.put('/:id',   [authMiddleware, decryptId, validate(updateCourseSchema, 'body')], collegeCourseController.update.bind(collegeCourseController));
router.post('/mass-delete',  [authMiddleware],                                      collegeCourseController.massDelete.bind(collegeCourseController));
router.delete('/:id', [authMiddleware, decryptId], collegeCourseController.delete.bind(collegeCourseController));

module.exports = router;
