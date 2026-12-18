const express = require('express');
const router  = express.Router();
const menuController = require('../controllers/menu');
const authMiddleware = require('../middlewares/auth');
const decryptId        = require('../middlewares/decryptId');
const { validate }     = require('../middlewares/validation');
const { createMenuSchema, updateMenuSchema } = require('../validators/menu');

router.get('/',               [authMiddleware],                                      menuController.getMenus.bind(menuController));
router.post('/list',          [authMiddleware],                                      menuController.getList.bind(menuController));
router.get('/options',        [authMiddleware],                                      menuController.getOptions.bind(menuController));
router.post('/',              [authMiddleware, validate(createMenuSchema, 'body')],  menuController.create.bind(menuController));
router.get('/:id',            [authMiddleware, decryptId],                           menuController.getSingle.bind(menuController));
router.put('/:id',            [authMiddleware, decryptId, validate(updateMenuSchema, 'body')], menuController.update.bind(menuController));
router.delete('/:id',         [authMiddleware, decryptId],                           menuController.delete.bind(menuController));
router.post('/update-status', [authMiddleware],                                      menuController.updateStatus.bind(menuController));

module.exports = router;
