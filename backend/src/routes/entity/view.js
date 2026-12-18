const express   = require('express');
const auth      = require('../../middlewares/auth');
const decryptId = require('../../middlewares/decryptId');
const { validate } = require('../../middlewares/validation');
const ctrl      = require('../../controllers/entity/view');
const { createEntityViewSchema, listEntityViewSchema } = require('../../validators/entity/view');

// ── Config fetch router  (mounted at /api/entity-view) ────────────────────────
const configRouter = express.Router();
configRouter.get('/', auth, ctrl.getView.bind(ctrl));

// ── CRUD manage router  (mounted at /api/entity-views) ────────────────────────
const manageRouter = express.Router();
manageRouter.get('/options',  [auth],                                          ctrl.getOptions.bind(ctrl));
manageRouter.post('/list',    [auth],  ctrl.list.bind(ctrl));
manageRouter.post('/',        [auth, validate(createEntityViewSchema, 'body')],ctrl.create.bind(ctrl));
manageRouter.get('/:id',      [auth, decryptId],                               ctrl.getOne.bind(ctrl));
manageRouter.put('/:id',      [auth, decryptId],                               ctrl.update.bind(ctrl));
manageRouter.delete('/:id',   [auth, decryptId],                               ctrl.remove.bind(ctrl));

module.exports = { configRouter, manageRouter };
