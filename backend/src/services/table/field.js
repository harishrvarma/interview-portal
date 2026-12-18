'use strict';

const { TableField, TableFieldOption, sequelize } = require('../../models');
const { Op } = require('sequelize');
const { ValidationError } = require('../../utils/errors');
const coreService = require('../core');

class TableFieldService {

    // ── Database tables options ────────────────────────────────
    async getFormOptions() {
        const tables = await sequelize.getQueryInterface().showAllTables();
        const filteredTables = tables.filter(t => t !== 'sequelizemeta' && t !== 'SequelizeMeta');
        return {
            tableOptions: filteredTables.map(t => ({ value: t, label: t }))
        };
    }

    // ── Database table columns ────────────────────────────────
    async getTableColumns(tableName) {
        const tables = await sequelize.getQueryInterface().showAllTables();
        if (!tables.includes(tableName)) {
            throw new ValidationError(`Table '${tableName}' does not exist.`);
        }
        const columns = await sequelize.getQueryInterface().describeTable(tableName);
        return {
            columnOptions: Object.keys(columns).map(col => ({ value: col, label: col }))
        };
    }

    // ── Get by PK ─────────────────────────────────────────────
    async getTableFieldById(id, tab = 'field_info') {
        if (tab === 'field_options') {
            return await TableFieldOption.findAll({
                where: { field_id: id },
                order: [['position', 'ASC']]
            });
        }
        return await TableField.findByPk(id);
    }

    // ── Check duplicate code within same table ────────────────
    async getFieldByName(table_name, field_name, excludeId = null) {
        if (!table_name || !field_name) return null;
        const where = { table_name, field_name };
        if (excludeId) where.field_id = { [Op.ne]: excludeId };
        return await TableField.findOne({ where });
    }

    async getFieldByRefCode(ref_code, excludeId = null) {
        if (!ref_code) return null;
        const where = { ref_code };
        if (excludeId) where.field_id = { [Op.ne]: excludeId };
        return await TableField.findOne({ where });
    }

    // ── Create ────────────────────────────────────────────────
    async create(data) {
        return await sequelize.transaction(async (transaction) => {
            const fieldData = { ...data };
            const options = fieldData.options || [];
            delete fieldData.options;

            // Auto-generate ref_code if table_name or field_name is selected
            let ref_code = fieldData.ref_code;
            if (fieldData.table_name || fieldData.field_name) {
                const parts = [];
                if (fieldData.table_name) parts.push(fieldData.table_name);
                if (fieldData.field_name) parts.push(fieldData.field_name);
                ref_code = parts.join('_');
            }

            if (!ref_code || !ref_code.trim()) {
                throw new ValidationError('Reference code is required.');
            }

            fieldData.ref_code = ref_code.trim();

            // Validate duplicate table_name + field_name
            if (fieldData.table_name && fieldData.field_name) {
                const duplicate = await this.getFieldByName(fieldData.table_name, fieldData.field_name);
                if (duplicate) {
                    throw new ValidationError(`Field '${fieldData.field_name}' already exists in table '${fieldData.table_name}'.`);
                }
            }

            // Validate duplicate ref_code
            const duplicateRef = await this.getFieldByRefCode(fieldData.ref_code);
            if (duplicateRef) {
                throw new ValidationError(`Reference code '${fieldData.ref_code}' already exists.`);
            }

            // Check only one option is_default
            if (options.filter(opt => parseInt(opt.is_default) === 1).length > 1) {
                throw new ValidationError('Only one option can be set as default.');
            }

            const field = await TableField.create(fieldData, { transaction });

            // Create options
            for (let i = 0; i < options.length; i++) {
                const opt = options[i];
                let parsedMetadata = null;
                if (opt.metadata_json) {
                    try {
                        parsedMetadata = typeof opt.metadata_json === 'string'
                            ? JSON.parse(opt.metadata_json)
                            : opt.metadata_json;
                    } catch (e) {
                        throw new ValidationError('Invalid JSON format in option metadata.');
                    }
                }

                await TableFieldOption.create({
                    field_id: field.field_id,
                    option_label: opt.option_label,
                    option_value: opt.option_value,
                    position: opt.position !== undefined && opt.position !== null && opt.position !== '' ? parseFloat(opt.position) : i + 1,
                    is_default: opt.is_default || 0,
                    is_active: opt.is_active ?? 1,
                    metadata_json: parsedMetadata
                }, { transaction });
            }

            return field;
        });
    }

    // ── Update ────────────────────────────────────────────────
    async update(id, data) {
        return await sequelize.transaction(async (transaction) => {
            const fieldData = { ...data };
            const options = fieldData.options || [];
            delete fieldData.options;

            const currentField = await TableField.findByPk(id, { transaction });
            if (!currentField) {
                throw new ValidationError('Table field not found.');
            }

            // Merge current values with incoming data for ref_code generation
            const table_name = fieldData.table_name !== undefined ? fieldData.table_name : currentField.table_name;
            const field_name = fieldData.field_name !== undefined ? fieldData.field_name : currentField.field_name;

            let ref_code = fieldData.ref_code !== undefined ? fieldData.ref_code : currentField.ref_code;
            if (table_name || field_name) {
                const parts = [];
                if (table_name) parts.push(table_name);
                if (field_name) parts.push(field_name);
                ref_code = parts.join('_');
            }

            if (!ref_code || !ref_code.trim()) {
                throw new ValidationError('Reference code is required.');
            }

            fieldData.ref_code = ref_code.trim();

            // Validate duplicate
            if (table_name && field_name) {
                const duplicate = await this.getFieldByName(table_name, field_name, id);
                if (duplicate) {
                    throw new ValidationError(`Field '${field_name}' already exists in table '${table_name}'.`);
                }
            }

            // Validate duplicate ref_code
            const duplicateRef = await this.getFieldByRefCode(fieldData.ref_code, id);
            if (duplicateRef) {
                throw new ValidationError(`Reference code '${fieldData.ref_code}' already exists.`);
            }

            // Check only one option is_default
            if (options.filter(opt => parseInt(opt.is_default) === 1).length > 1) {
                throw new ValidationError('Only one option can be set as default.');
            }

            await TableField.update(fieldData, { where: { field_id: id }, transaction });

            if (data.options !== undefined) {
                const existingOptions = await TableFieldOption.findAll({
                    where: { field_id: id },
                    transaction
                });

                const existingIds = existingOptions.map(o => o.field_option_id);
                const incomingIds = options.map(o => o.field_option_id).filter(Boolean).map(Number);

                // Options to delete
                const idsToDelete = existingIds.filter(eid => !incomingIds.includes(eid));
                if (idsToDelete.length > 0) {
                    await TableFieldOption.destroy({
                        where: { field_option_id: idsToDelete },
                        transaction
                    });
                }

                // Options to create or update
                for (let i = 0; i < options.length; i++) {
                    const opt = options[i];
                    let parsedMetadata = null;
                    if (opt.metadata_json) {
                        try {
                            parsedMetadata = typeof opt.metadata_json === 'string'
                                ? JSON.parse(opt.metadata_json)
                                : opt.metadata_json;
                        } catch (e) {
                            throw new ValidationError('Invalid JSON format in option metadata.');
                        }
                    }

                    const optData = {
                        field_id: id,
                        option_label: opt.option_label,
                        option_value: opt.option_value,
                        position: opt.position !== undefined && opt.position !== null && opt.position !== '' ? parseFloat(opt.position) : i + 1,
                        is_default: opt.is_default || 0,
                        is_active: opt.is_active ?? 1,
                        metadata_json: parsedMetadata
                    };

                    if (opt.field_option_id) {
                        await TableFieldOption.update(optData, {
                            where: { field_option_id: opt.field_option_id },
                            transaction
                        });
                    } else {
                        await TableFieldOption.create(optData, { transaction });
                    }
                }
            }
        });
    }

    // ── Delete ────────────────────────────────────────────────
    async delete(id) {
        await TableField.destroy({ where: { field_id: id } });
    }

    async getFieldOptions(tablename, fieldname, activeOnly = true) {
        const whereField = { table_name: tablename, field_name: fieldname };
        if (activeOnly) {
            whereField.is_active = 1;
        }
        const field = await TableField.findOne({ where: whereField });
        if (!field) return [];

        const whereOption = { field_id: field.field_id };
        if (activeOnly) {
            whereOption.is_active = 1;
        }

        const options = await TableFieldOption.findAll({
            where: whereOption,
            order: [['position', 'ASC']]
        });

        return options.map(opt => ({
            value: opt.option_value,
            label: opt.option_label
        }));
    }

    async getFieldOptionsByRefCode(refCode, activeOnly = true) {
        const whereField = { ref_code: refCode };
        if (activeOnly) {
            whereField.is_active = 1;
        }
        const field = await TableField.findOne({ where: whereField });
        if (!field) return [];

        const whereOption = { field_id: field.field_id };
        if (activeOnly) {
            whereOption.is_active = 1;
        }

        const options = await TableFieldOption.findAll({
            where: whereOption,
            order: [['position', 'ASC']]
        });

        return options.map(opt => ({
            value: opt.option_value,
            label: opt.option_label
        }));
    }

    // ── Grid list ─────────────────────────────────────────────
    async get({ filters = {}, page = 1, limit = 10, sort_by = 'field_id', sort_dir = 'DESC' }) {
        const where = {};

        coreService.applyFilters(where, [
            { type: 'number_range', column: 'field_id',        value: filters.field_id },
            { type: 'text',         column: 'ref_code',        value: filters.ref_code },
            { type: 'text',         column: 'table_name',      value: filters.table_name },
            { type: 'text',         column: 'field_label',     value: filters.field_label },
            { type: 'text',         column: 'field_name',      value: filters.field_name },
            { type: 'text',         column: 'data_type',       value: filters.data_type },
            { type: 'multiselect',  column: 'is_configurable', value: filters.is_configurable },
            { type: 'multiselect',  column: 'is_active',       value: filters.is_active },
        ]);

        const ALLOWED_SORT = ['field_id', 'ref_code', 'table_name', 'field_label', 'field_name', 'data_type', 'is_active'];
        const orderBy  = ALLOWED_SORT.includes(sort_by)                   ? sort_by               : 'field_id';
        const orderDir = ['ASC', 'DESC'].includes(sort_dir.toUpperCase()) ? sort_dir.toUpperCase() : 'DESC';

        const { count, rows } = await TableField.findAndCountAll({
            where,
            order:  [[orderBy, orderDir]],
            limit,
            offset: (page - 1) * limit,
        });

        const Helper = require('../../helpers/data');

        return {
            grid_rows: await Promise.all(rows.map(async (row) => ({
                id:                 await Helper.encryptValue(String(row.field_id)),
                field_id:          row.field_id,
                ref_code:          row.ref_code,
                table_name:        row.table_name,
                field_label:       row.field_label,
                field_name:        row.field_name,
                data_type:         row.data_type,
                is_configurable:   row.is_configurable,
                is_active:         row.is_active,
            }))),
            pagination: {
                current_page:   page,
                items_per_page: limit,
                total_items:    count,
                total_pages:    Math.ceil(count / limit) || 1,
            },
        };
    }
}

module.exports = new TableFieldService();
