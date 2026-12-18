const express = require('express');
const router  = express.Router();
const adminRoleController = require('../controllers/adminRole');
const authMiddleware    = require('../middlewares/auth');
const decryptId        = require('../middlewares/decryptId');
const { validate }      = require('../middlewares/validation');
const { createAdminRoleSchema, updateAdminRoleSchema } = require('../validators/adminRole');

router.post('/list',  [authMiddleware],                                      adminRoleController.getList.bind(adminRoleController));
router.post('/',      [authMiddleware, validate(createAdminRoleSchema, 'body')],  adminRoleController.create.bind(adminRoleController));
router.get('/:id',    [authMiddleware, decryptId],                           adminRoleController.getSingle.bind(adminRoleController));
router.put('/:id',    [authMiddleware, decryptId, validate(updateAdminRoleSchema, 'body')], adminRoleController.update.bind(adminRoleController));
router.delete('/:id', [authMiddleware, decryptId],                           adminRoleController.delete.bind(adminRoleController));

module.exports = router;
