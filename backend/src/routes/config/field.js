const express = require('express');
const router  = express.Router();
const controller = require('../../controllers/config/field');
const authMiddleware = require('../../middlewares/auth');
const { validate }     = require('../../middlewares/validation');
const { createFieldSchema, updateFieldSchema } = require('../../validators/config/field');
const decryptId = require('../../middlewares/decryptId');

router.post('/', [authMiddleware, validate(createFieldSchema, 'body')], controller.create.bind(controller));
router.put('/:id', [authMiddleware, decryptId, validate(updateFieldSchema, 'body')], controller.update.bind(controller));
router.delete('/:id', [authMiddleware, decryptId], controller.delete.bind(controller));

module.exports = router;
