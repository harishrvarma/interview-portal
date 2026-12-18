const express    = require('express');
const router     = express.Router();
const auth       = require('../../middlewares/auth');
const { validate } = require('../../middlewares/validation');
const MassactionController = require('../../controllers/entity/massaction');
const { createEntityMassactionSchema, updateEntityMassactionSchema, listEntityMassactionSchema } = require('../../validators/entity/massaction');

router.get('/options',  [auth],                                                  MassactionController.getOptions.bind(MassactionController));
router.post('/list',    [auth],    MassactionController.list.bind(MassactionController));
router.post('/',        [auth, validate(createEntityMassactionSchema, 'body')],  MassactionController.create.bind(MassactionController));
router.get('/edit',     [auth],                                                  MassactionController.getByIdForTab.bind(MassactionController));
router.put('/edit',     [auth, validate(updateEntityMassactionSchema, 'body')],  MassactionController.update.bind(MassactionController));
router.delete('/:id',   [auth],                                                  MassactionController.delete.bind(MassactionController));

module.exports = router;
