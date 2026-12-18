const express    = require('express');
const router     = express.Router();
const auth       = require('../../middlewares/auth');
const { validate } = require('../../middlewares/validation');
const TableFieldController = require('../../controllers/table/field');
const { createTableFieldSchema, updateTableFieldSchema } = require('../../validators/table/field');

router.get('/options',          [auth],                                                  TableFieldController.getOptions.bind(TableFieldController));
router.get('/columns',          [auth],                                                  TableFieldController.getTableColumns.bind(TableFieldController));
router.post('/list',            [auth],                                                  TableFieldController.getTableFields.bind(TableFieldController));
router.post('/',                [auth, validate(createTableFieldSchema, 'body')],        TableFieldController.createTableField.bind(TableFieldController));
router.get('/edit',             [auth],                                                  TableFieldController.getTableField.bind(TableFieldController));
router.put('/edit',             [auth, validate(updateTableFieldSchema, 'body')],        TableFieldController.updateTableField.bind(TableFieldController));
router.delete('/:id',           [auth],                                                  TableFieldController.deleteTableField.bind(TableFieldController));

module.exports = router;
