const express    = require('express');
const router     = express.Router();
const auth       = require('../../middlewares/auth');
const { validate } = require('../../middlewares/validation');
const ColumnController = require('../../controllers/entity/column');
const { createEntityColumnSchema, updateEntityColumnSchema, listEntityColumnSchema, saveColumnDependencySchema, updatePositionsSchema } = require('../../validators/entity/column');

router.get('/options',          [auth],                                                  ColumnController.getOptions.bind(ColumnController));
router.post('/list',            [auth],        ColumnController.getColumns.bind(ColumnController));
router.post('/',                [auth, validate(createEntityColumnSchema, 'body')],      ColumnController.createColumn.bind(ColumnController));
router.get('/edit',             [auth],                                                  ColumnController.getColumn.bind(ColumnController));
router.put('/edit',             [auth, validate(updateEntityColumnSchema, 'body')],      ColumnController.updateColumn.bind(ColumnController));
router.put('/positions',        [auth, validate(updatePositionsSchema, 'body')],         ColumnController.updatePositions.bind(ColumnController));
router.get('/dependency-info',  [auth],                                                  ColumnController.getDependencyInfo.bind(ColumnController));
router.post('/dependency',      [auth, validate(saveColumnDependencySchema, 'body')],    ColumnController.saveDependencies.bind(ColumnController));
router.delete('/:id',           [auth],                                                  ColumnController.deleteColumn.bind(ColumnController));

module.exports = router;
