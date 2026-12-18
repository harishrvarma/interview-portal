const express = require('express');
const router  = express.Router();
const categoryController = require('../controllers/category');
const authMiddleware    = require('../middlewares/auth');
const decryptId        = require('../middlewares/decryptId');
const { validate }      = require('../middlewares/validation');
const { createCategorySchema, updateCategorySchema } = require('../validators/category');

router.post('/list',          [authMiddleware],                                      categoryController.getList.bind(categoryController));
router.get('/options',        [authMiddleware],                                      categoryController.getOptions.bind(categoryController));
router.post('/',              [authMiddleware, validate(createCategorySchema, 'body')],  categoryController.create.bind(categoryController));
router.get('/:id',            [authMiddleware, decryptId],                           categoryController.getSingle.bind(categoryController));
router.put('/:id',            [authMiddleware, decryptId, validate(updateCategorySchema, 'body')], categoryController.update.bind(categoryController));
router.post('/mass-delete',  [authMiddleware],                                      categoryController.massDelete.bind(categoryController));
router.delete('/:id',         [authMiddleware, decryptId],                           categoryController.delete.bind(categoryController));

module.exports = router;
