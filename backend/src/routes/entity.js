const express = require('express');
const router  = express.Router();
const EntityController = require('../controllers/entity');
const authMiddleware   = require('../middlewares/auth');
const decryptId        = require('../middlewares/decryptId');
const { validate }     = require('../middlewares/validation');
const { createEntitySchema, updateEntitySchema, listEntitySchema } = require('../validators/entity');

router.get('/options',  [authMiddleware],                                            EntityController.getOptions.bind(EntityController));
router.post('/list',    [authMiddleware],        EntityController.getEntities.bind(EntityController));
router.post('/',        [authMiddleware, validate(createEntitySchema, 'body')],      EntityController.createEntity.bind(EntityController));
router.get('/:id',      [authMiddleware, decryptId],                                 EntityController.getEntity.bind(EntityController));
router.put('/:id',      [authMiddleware, decryptId, validate(updateEntitySchema, 'body')], EntityController.updateEntity.bind(EntityController));
router.delete('/:id',   [authMiddleware, decryptId],                                 EntityController.deleteEntity.bind(EntityController));

module.exports = router;
