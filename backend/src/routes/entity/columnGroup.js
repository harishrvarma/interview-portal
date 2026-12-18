const express    = require('express');
const router     = express.Router();
const auth       = require('../../middlewares/auth');
const { validate } = require('../../middlewares/validation');
const ColumnGroupController = require('../../controllers/entity/columnGroup');
const { createColumnGroupSchema, updateColumnGroupSchema } = require('../../validators/entity/columnGroup');

router.get('/options',          [auth],                                                  ColumnGroupController.getOptions.bind(ColumnGroupController));
router.post('/list',            [auth],                                                  ColumnGroupController.getGroups.bind(ColumnGroupController));
router.post('/',                [auth, validate(createColumnGroupSchema, 'body')],       ColumnGroupController.createGroup.bind(ColumnGroupController));
router.get('/edit',             [auth],                                                  ColumnGroupController.getGroup.bind(ColumnGroupController));
router.put('/edit',             [auth, validate(updateColumnGroupSchema, 'body')],       ColumnGroupController.updateGroup.bind(ColumnGroupController));
router.post('/map-columns',     [auth],                                                  ColumnGroupController.mapColumns.bind(ColumnGroupController));
router.get('/columns',          [auth],                                                  ColumnGroupController.getGroupColumns.bind(ColumnGroupController));
router.put('/positions',        [auth],                                                  ColumnGroupController.updatePositions.bind(ColumnGroupController));
router.delete('/:id',           [auth],                                                  ColumnGroupController.deleteGroup.bind(ColumnGroupController));

module.exports = router;
