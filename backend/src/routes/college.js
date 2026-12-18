const express = require('express');
const router  = express.Router();
const collegeController = require('../controllers/college');
const authMiddleware    = require('../middlewares/auth');
const decryptId        = require('../middlewares/decryptId');
const { validate }      = require('../middlewares/validation');
const { createCollegeSchema, updateCollegeSchema } = require('../validators/college');

router.post('/list',          [authMiddleware],                                      collegeController.getList.bind(collegeController));
router.post('/',              [authMiddleware, validate(createCollegeSchema, 'body')],  collegeController.create.bind(collegeController));
router.get('/:id',            [authMiddleware, decryptId],                           collegeController.getSingle.bind(collegeController));
router.put('/:id',            [authMiddleware, decryptId, validate(updateCollegeSchema, 'body')], collegeController.update.bind(collegeController));
router.post('/mass-delete',  [authMiddleware],                                      collegeController.massDelete.bind(collegeController));
router.delete('/:id',         [authMiddleware, decryptId],                           collegeController.delete.bind(collegeController));

module.exports = router;
