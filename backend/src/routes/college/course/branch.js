const express = require('express');
const router  = express.Router();
const collegeCourseBranchController = require('../../../controllers/college/course/branch');
const authMiddleware          = require('../../../middlewares/auth');
const decryptId              = require('../../../middlewares/decryptId');
const { validate }            = require('../../../middlewares/validation');
const { createBranchSchema, updateBranchSchema } = require('../../../validators/college/course/branch');

router.post('/list', [authMiddleware], collegeCourseBranchController.getList.bind(collegeCourseBranchController));
router.post('/',     [authMiddleware, validate(createBranchSchema, 'body')], collegeCourseBranchController.create.bind(collegeCourseBranchController));
router.get('/:id',   [authMiddleware, decryptId], collegeCourseBranchController.getSingle.bind(collegeCourseBranchController));
router.put('/:id',   [authMiddleware, decryptId, validate(updateBranchSchema, 'body')], collegeCourseBranchController.update.bind(collegeCourseBranchController));
router.post('/mass-delete',  [authMiddleware],                                      collegeCourseBranchController.massDelete.bind(collegeCourseBranchController));
router.delete('/:id', [authMiddleware, decryptId], collegeCourseBranchController.delete.bind(collegeCourseBranchController));

module.exports = router;
