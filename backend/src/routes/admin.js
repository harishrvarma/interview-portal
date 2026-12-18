const express = require('express');
const router  = express.Router();
const AdminController  = require('../controllers/admin');
const authMiddleware   = require('../middlewares/auth');
const decryptId        = require('../middlewares/decryptId');
const { createAdminSchema } = require('../validators/admin');
const { validate }     = require('../middlewares/validation');

router.get('/options',       [authMiddleware],                          AdminController.getOptions.bind(AdminController));
router.post('/register',     [validate(createAdminSchema, 'body')],     AdminController.createAdmin.bind(AdminController));
router.post('/',             [authMiddleware],                          AdminController.createAdmin.bind(AdminController));
router.post('/list',         [authMiddleware],                          AdminController.getAdmins.bind(AdminController));
router.post('/update-status',[authMiddleware],                          AdminController.massUpdateStatus.bind(AdminController));
router.get('/:id',           [authMiddleware, decryptId],               AdminController.getAdmin.bind(AdminController));
router.put('/:id',           [authMiddleware, decryptId],               AdminController.updateAdmin.bind(AdminController));
router.delete('/:id',        [authMiddleware, decryptId],               AdminController.deleteAdmin.bind(AdminController));

module.exports = router;
