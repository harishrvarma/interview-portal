const fs = require('fs');
const path = require('path');

const BASE = '\\\\192.168.0.19\\html\\python_projects\\applications\\harish-i\\backend\\src';

const entities = [
  { name: 'assessmentStatus',          service: 'assessmentStatus',          pk: 'status_id' },
  { name: 'candidateStatus',           service: 'candidateStatus',           pk: 'status_id' },
  { name: 'candidateType',             service: 'candidateType',             pk: 'candidate_type_id' },
  { name: 'categoryType',              service: 'categoryType',              pk: 'category_type_id' },
  { name: 'questionStatus',            service: 'questionStatus',            pk: 'status_id' },
  { name: 'questionType',              service: 'questionType',              pk: 'question_type_id' },
];

function controllerTemplate(name, service) {
  return `'use strict';

const { sendResponse } = require('../helpers/response');
const { ValidationError } = require('../utils/errors');
const service = require('../services/${service}');

class ${name.charAt(0).toUpperCase() + name.slice(1)}Controller {
    async getList(req, res, next) {
        try {
            const { page, limit, sort_by, sort_dir } = req.query;
            const data = await service.get({ filters: req.body, page: parseInt(page) || 1, limit: parseInt(limit) || 10, sort_by, sort_dir });
            return sendResponse(res, { success: true, message: 'Fetched successfully', data });
        } catch (error) { next(error); }
    }

    async getSingle(req, res, next) {
        try {
            const { id } = req.params;
            const record = await service.getById(id);
            if (!record) throw new ValidationError('Record not found.');
            return sendResponse(res, { success: true, message: 'Fetched successfully', data: record });
        } catch (error) { next(error); }
    }

    async create(req, res, next) {
        try {
            const record = await service.create({ ...req.body });
            return sendResponse(res, { success: true, message: 'Created successfully.', data: record, statusCode: 201 });
        } catch (error) { next(error); }
    }

    async update(req, res, next) {
        try {
            const { id } = req.params;
            await service.update(id, { ...req.body });
            return sendResponse(res, { success: true, message: 'Updated successfully.' });
        } catch (error) { next(error); }
    }

    async delete(req, res, next) {
        try {
            const { id } = req.params;
            await service.delete(id);
            return sendResponse(res, { success: true, message: 'Deleted successfully.' });
        } catch (error) { next(error); }
    }
}

module.exports = new ${name.charAt(0).toUpperCase() + name.slice(1)}Controller();
`;
}

function routeTemplate(name, validator) {
  const C = name.charAt(0).toUpperCase() + name.slice(1);
  return `'use strict';
const express = require('express');
const router  = express.Router();
const controller   = require('../controllers/${name}');
const authMiddleware = require('../middlewares/auth');
const decryptId    = require('../middlewares/decryptId');
const { validate } = require('../middlewares/validation');
const { createSchema, updateSchema } = require('../validators/${validator}');

router.post('/list', [authMiddleware], controller.getList.bind(controller));
router.post('/',     [authMiddleware, validate(createSchema, 'body')], controller.create.bind(controller));
router.get('/:id',   [authMiddleware, decryptId], controller.getSingle.bind(controller));
router.put('/:id',   [authMiddleware, decryptId, validate(updateSchema, 'body')], controller.update.bind(controller));
router.delete('/:id',[authMiddleware, decryptId], controller.delete.bind(controller));

module.exports = router;
`;
}

const validatorMap = {
  assessmentStatus: 'assessmentStatus',
  candidateStatus:  'candidateStatus',
  candidateType:    'candidateType',
  categoryType:     'categoryType',
  questionStatus:   'questionStatus',
  questionType:     'questionType',
};

for (const e of entities) {
  const ctrlPath = path.join(BASE, 'controllers', e.name + '.js');
  const routePath = path.join(BASE, 'routes', e.name + '.js');

  fs.writeFileSync(ctrlPath, controllerTemplate(e.name, e.service));
  console.log('Created controller:', ctrlPath);

  fs.writeFileSync(routePath, routeTemplate(e.name, validatorMap[e.name]));
  console.log('Created route:', routePath);
}

console.log('Done!');
