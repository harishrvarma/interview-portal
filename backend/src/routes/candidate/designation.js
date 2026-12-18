const express = require('express');
const router  = express.Router();
const designationController = require('../../controllers/candidate/designation');
const authMiddleware    = require('../../middlewares/auth');
const decryptId        = require('../../middlewares/decryptId');
const { validate }      = require('../../middlewares/validation');
const { createDesignationSchema, updateDesignationSchema } = require('../../validators/candidate/designation');

router.post('/list',          [authMiddleware],                                      designationController.getList.bind(designationController));
router.post('/',              [authMiddleware, validate(createDesignationSchema, 'body')],  designationController.create.bind(designationController));
router.get('/:id',            [authMiddleware, decryptId],                           designationController.getSingle.bind(designationController));
router.put('/:id',            [authMiddleware, decryptId, validate(updateDesignationSchema, 'body')], designationController.update.bind(designationController));
router.post('/mass-delete',  [authMiddleware],                                      designationController.massDelete.bind(designationController));
router.delete('/:id',         [authMiddleware, decryptId],                           designationController.delete.bind(designationController));

module.exports = router;
