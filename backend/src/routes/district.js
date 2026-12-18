const express = require('express');
const router  = express.Router();
const controller     = require('../controllers/district');
const authMiddleware = require('../middlewares/auth');
const decryptId      = require('../middlewares/decryptId');
const { validate }   = require('../middlewares/validation');
const { createDistrictSchema, updateDistrictSchema } = require('../validators/district');

router.get('/options',  [authMiddleware],                                                   controller.getOptions.bind(controller));
router.post('/list',    [authMiddleware],                                                   controller.getList.bind(controller));
router.post('/',        [authMiddleware, validate(createDistrictSchema, 'body')],           controller.create.bind(controller));
router.get('/:id',      [authMiddleware, decryptId],                                        controller.getSingle.bind(controller));
router.put('/:id',      [authMiddleware, decryptId, validate(updateDistrictSchema, 'body')], controller.update.bind(controller));
router.post('/mass-delete',  [authMiddleware],                                                   controller.massDelete.bind(controller));
router.delete('/:id',   [authMiddleware, decryptId],                                        controller.delete.bind(controller));

module.exports = router;
