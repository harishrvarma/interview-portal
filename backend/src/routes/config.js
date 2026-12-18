const express = require('express');
const router  = express.Router();
const controller = require('../controllers/config');
const authMiddleware = require('../middlewares/auth');
const decryptId        = require('../middlewares/decryptId');
const { validate }     = require('../middlewares/validation');
const { createConfigSchema, updateConfigSchema } = require('../validators/config');

router.get('/',               [authMiddleware], controller.getHierarchy.bind(controller));
router.get('/compiler-settings', [authMiddleware], controller.getCompilerSettings.bind(controller));
router.get('/value/:key', [authMiddleware], controller.getConfigValueByKey.bind(controller));
router.get('/details/:key', [authMiddleware], controller.getConfigFieldDetails.bind(controller));
router.get('/:id/sections',    [authMiddleware, decryptId], controller.getLinkSections.bind(controller));
router.post('/',              [authMiddleware, validate(createConfigSchema, 'body')], controller.create.bind(controller));
router.put('/:id',            [authMiddleware, decryptId, validate(updateConfigSchema, 'body')], controller.update.bind(controller));
router.post('/save-settings', [authMiddleware], controller.saveSettings.bind(controller));
router.delete('/:id',         [authMiddleware, decryptId], controller.delete.bind(controller));

module.exports = router;
