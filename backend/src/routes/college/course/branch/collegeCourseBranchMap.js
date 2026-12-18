const express = require('express');
const router  = express.Router();
const collegeCourseBranchMapController = require('../../../../controllers/college/course/branch/collegeCourseBranchMap');
const authMiddleware   = require('../../../../middlewares/auth');
const decryptId        = require('../../../../middlewares/decryptId');
const { validate }     = require('../../../../middlewares/validation');
const { createMapSchema, updateMapSchema } = require('../../../../validators/college/course/branch/collegeCourseBranchMap');

router.get('/options',      [authMiddleware],                                           collegeCourseBranchMapController.getOptions.bind(collegeCourseBranchMapController));
router.get('/relations',    [authMiddleware],                                           collegeCourseBranchMapController.getMappedRelations.bind(collegeCourseBranchMapController));
router.post('/list',        [authMiddleware],                                           collegeCourseBranchMapController.getList.bind(collegeCourseBranchMapController));
router.post('/',            [authMiddleware, validate(createMapSchema, 'body')],        collegeCourseBranchMapController.create.bind(collegeCourseBranchMapController));
router.get('/:id',          [authMiddleware, decryptId],                                collegeCourseBranchMapController.getSingle.bind(collegeCourseBranchMapController));
router.put('/:id',          [authMiddleware, decryptId, validate(updateMapSchema, 'body')], collegeCourseBranchMapController.update.bind(collegeCourseBranchMapController));
router.post('/mass-delete',  [authMiddleware],                                           collegeCourseBranchMapController.massDelete.bind(collegeCourseBranchMapController));
router.delete('/:id',       [authMiddleware, decryptId],                                collegeCourseBranchMapController.delete.bind(collegeCourseBranchMapController));

module.exports = router;
