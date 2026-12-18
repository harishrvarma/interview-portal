const express = require('express');
const router  = express.Router();
const departmentController = require('../controllers/department');
const authMiddleware    = require('../middlewares/auth');
const decryptId        = require('../middlewares/decryptId');
const { validate }      = require('../middlewares/validation');
const { createDepartmentSchema, updateDepartmentSchema } = require('../validators/department');

router.post('/list',          [authMiddleware],                                      departmentController.getList.bind(departmentController));
router.post('/',              [authMiddleware, validate(createDepartmentSchema, 'body')],  departmentController.create.bind(departmentController));
router.get('/:id',            [authMiddleware, decryptId],                           departmentController.getSingle.bind(departmentController));
router.put('/:id',            [authMiddleware, decryptId, validate(updateDepartmentSchema, 'body')], departmentController.update.bind(departmentController));
router.delete('/:id',         [authMiddleware, decryptId],                           departmentController.delete.bind(departmentController));

module.exports = router;
