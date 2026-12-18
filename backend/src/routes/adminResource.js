const express = require('express');
const router  = express.Router();
const adminResourceController = require('../controllers/adminResource');
const authMiddleware = require('../middlewares/auth');
const decryptId        = require('../middlewares/decryptId');
const { validate }     = require('../middlewares/validation');
const { createAdminResourceSchema, updateAdminResourceSchema } = require('../validators/adminResource');

router.get('/',               [authMiddleware],                                              adminResourceController.getResources.bind(adminResourceController));
router.post('/list',          [authMiddleware],                                              adminResourceController.getList.bind(adminResourceController));
router.get('/options',        [authMiddleware],                                              adminResourceController.getOptions.bind(adminResourceController));
router.post('/',              [authMiddleware, validate(createAdminResourceSchema, 'body')],  adminResourceController.create.bind(adminResourceController));
router.get('/:id',            [authMiddleware, decryptId],                                   adminResourceController.getSingle.bind(adminResourceController));
router.put('/:id',            [authMiddleware, decryptId, validate(updateAdminResourceSchema, 'body')], adminResourceController.update.bind(adminResourceController));
router.delete('/:id',         [authMiddleware, decryptId],                                   adminResourceController.delete.bind(adminResourceController));
router.post('/update-status', [authMiddleware],                                              adminResourceController.updateStatus.bind(adminResourceController));
router.post('/sync',          [authMiddleware],                                              adminResourceController.sync.bind(adminResourceController));

module.exports = router;
