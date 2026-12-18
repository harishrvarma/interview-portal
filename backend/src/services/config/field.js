'use strict';

const { ConfigField, ConfigFieldOption } = require('../../models');
const { ValidationError } = require('../../utils/errors');

class ConfigFieldService {
    async create(data) {
        const { sequelize } = require('../../models');
        const transaction = await sequelize.transaction();
        try {
            // Check config key uniqueness under this config
            const existing = await ConfigField.findOne({
                where: { config_id: data.config_id, config_key: data.config_key },
                transaction
            });
            if (existing) {
                throw new ValidationError(`Field key "${data.config_key}" already exists under this section.`);
            }

            const field = await ConfigField.create({
                config_id: data.config_id,
                config_key: data.config_key,
                label: data.label,
                value: data.value || null,
                default_value: data.default_value || null,
                description: data.description || null,
                input_type: data.input_type,
                is_required: data.is_required || 0,
                position: data.position || 1.00
            }, { transaction });

            // If select/multiselect/boolean, handle options
            const inputType = String(data.input_type).toUpperCase();
            if (['SELECT', 'MULTISELECT', 'BOOLEAN'].includes(inputType) && data.options && Array.isArray(data.options)) {
                const optionsToCreate = data.options.map((opt, idx) => ({
                    config_field_id: field.config_field_id,
                    label: opt.label,
                    value: opt.value,
                    position: opt.position || (idx + 1.0)
                }));
                await ConfigFieldOption.bulkCreate(optionsToCreate, { transaction });
            }

            await transaction.commit();
            return field;
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async update(id, data) {
        const { sequelize } = require('../../models');
        const transaction = await sequelize.transaction();
        try {
            const field = await ConfigField.findByPk(id, { transaction });
            if (!field) {
                throw new ValidationError('Field not found.');
            }

            // Check config key uniqueness under this config
            if (data.config_key && data.config_key !== field.config_key) {
                const { Op } = require('sequelize');
                const existing = await ConfigField.findOne({
                    where: {
                        config_id: field.config_id,
                        config_key: data.config_key,
                        config_field_id: { [Op.ne]: id }
                    },
                    transaction
                });
                if (existing) {
                    throw new ValidationError(`Field key "${data.config_key}" already exists under this section.`);
                }
            }

            await field.update({
                config_key: data.config_key !== undefined ? data.config_key : field.config_key,
                label: data.label !== undefined ? data.label : field.label,
                value: data.value !== undefined ? data.value : field.value,
                default_value: data.default_value !== undefined ? data.default_value : field.default_value,
                description: data.description !== undefined ? data.description : field.description,
                input_type: data.input_type !== undefined ? data.input_type : field.input_type,
                is_required: data.is_required !== undefined ? data.is_required : field.is_required,
                position: data.position !== undefined ? data.position : field.position
            }, { transaction });

            const inputType = String(field.input_type).toUpperCase();
            if (['SELECT', 'MULTISELECT', 'BOOLEAN'].includes(inputType)) {
                // Drop old options and bulk insert new options if provided
                await ConfigFieldOption.destroy({ where: { config_field_id: id }, transaction });
                if (data.options && Array.isArray(data.options)) {
                    const optionsToCreate = data.options.map((opt, idx) => ({
                        config_field_id: id,
                        label: opt.label,
                        value: opt.value,
                        position: opt.position || (idx + 1.0)
                    }));
                    await ConfigFieldOption.bulkCreate(optionsToCreate, { transaction });
                }
            } else {
                // If changed to non-option type, clear choices
                await ConfigFieldOption.destroy({ where: { config_field_id: id }, transaction });
            }

            await transaction.commit();
            return field;
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async delete(id) {
        return await ConfigField.destroy({ where: { config_field_id: id } });
    }
}

module.exports = new ConfigFieldService();
