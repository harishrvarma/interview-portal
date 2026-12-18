'use strict';

const { sendResponse } = require('../../helpers/response');
const { ValidationError } = require('../../utils/errors');
const entityConfigService = require('../../services/entity/config');
const Helper = require('../../helpers/data');
const { EntityColumn } = require('../../models');

class EntityConfigController {
    async getConfig(req, res, next) {
        try {
            const { entity_code } = req.query;
            if (!entity_code) throw new ValidationError('entity_code is required.');

            const config = await entityConfigService.getConfig(entity_code);
            if (!config) throw new ValidationError(`Entity "${entity_code}" not found.`);

            return sendResponse(res, { success: true, message: 'Entity config fetched.', data: config });
        } catch (error) {
            next(error);
        }
    }

    async getColumnOptions(req, res, next) {
        try {
            const { column_code, entity_id, ...parentParams } = { ...req.query, ...req.body };
            if (!column_code) throw new ValidationError('column_code is required.');
            if (!entity_id) throw new ValidationError('entity_id is required.');

            let numericEntityId = parseInt(entity_id);
            if (isNaN(numericEntityId)) {
                numericEntityId = parseInt(await Helper.decryptValue(entity_id));
                if (isNaN(numericEntityId)) throw new ValidationError('Invalid entity id.');
            }

            const options = await entityConfigService.getColumnOptions(numericEntityId, column_code, parentParams);
            return sendResponse(res, { success: true, message: 'Column options fetched.', data: options });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = new EntityConfigController();
