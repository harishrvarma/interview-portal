'use strict';

const { ExecutionEnvironment } = require('../models');
const coreService = require('./core');
const { ValidationError } = require('../utils/errors');
const { Op } = require('sequelize');

class ExecutionEnvironmentService {
    async create(data) {
        const existing = await ExecutionEnvironment.findOne({ where: { runtime_code: data.runtime_code } });
        if (existing) throw new ValidationError('Execution environment with this runtime code already exists.');
        return await ExecutionEnvironment.create(data);
    }

    async update(id, data) {
        if (data.runtime_code) {
            const existing = await ExecutionEnvironment.findOne({
                where: { runtime_code: data.runtime_code, id: { [Op.ne]: id } }
            });
            if (existing) throw new ValidationError('Execution environment with this runtime code already exists.');
        }
        return await ExecutionEnvironment.update(data, { where: { id } });
    }

    async getById(id) {
        return await ExecutionEnvironment.findByPk(id);
    }

    async delete(id) {
        return await ExecutionEnvironment.destroy({ where: { id } });
    }

    async massUpdateStatus(ids, status) {
        return await ExecutionEnvironment.update(
            { is_active: status },
            { where: { id: ids } }
        );
    }

    async get({ filters = {}, page = 1, limit = 10, sort_by = 'id', sort_dir = 'DESC' }) {
        const where = {};

        coreService.applyFilters(where, [
            { type: 'number_range', column: 'id',                     value: filters.id },
            { type: 'text',         column: 'runtime_name',           value: filters.runtime_name },
            { type: 'text',         column: 'runtime_code',           value: filters.runtime_code },
            { type: 'multiselect',  column: 'runtime_type',           value: filters.runtime_type },
            { type: 'number_range', column: 'judge0_language_id',     value: filters.judge0_language_id },
            { type: 'text',         column: 'judge0_language_name',   value: filters.judge0_language_name },
            { type: 'text',         column: 'monaco_language_id',     value: filters.monaco_language_id },
            { type: 'text',         column: 'file_extension',         value: filters.file_extension },
            { type: 'text',         column: 'version',                value: filters.version },
            { type: 'multiselect',  column: 'supports_stdin',         value: filters.supports_stdin, cast: 'int' },
            { type: 'multiselect',  column: 'supports_function_mode', value: filters.supports_function_mode, cast: 'int' },
            { type: 'multiselect',  column: 'is_supported_in_judge0', value: filters.is_supported_in_judge0, cast: 'int' },
            { type: 'multiselect',  column: 'is_supported_in_monaco', value: filters.is_supported_in_monaco, cast: 'int' },
            { type: 'multiselect',  column: 'is_working',             value: filters.is_working, cast: 'int' },
            { type: 'multiselect',  column: 'is_active',              value: filters.is_active, cast: 'int' },
            { type: 'text',         column: 'execution_engine',       value: filters.execution_engine },
            { type: 'text',         column: 'execution_api_url',      value: filters.execution_api_url },
        ]);

        const ALLOWED = [
            'id', 'runtime_name', 'runtime_code', 'runtime_type', 'judge0_language_id',
            'judge0_language_name', 'monaco_language_id', 'file_extension', 'version',
            'supports_stdin', 'supports_function_mode', 'is_supported_in_judge0',
            'is_supported_in_monaco', 'is_working', 'is_active', 'data_type', 'execution_engine', 'execution_api_url', 'created_at', 'updated_at'
        ];
        const orderBy = ALLOWED.includes(sort_by) ? sort_by : 'id';
        const orderDir = ['ASC', 'DESC'].includes((sort_dir || '').toUpperCase()) ? sort_dir.toUpperCase() : 'DESC';
        const offset = (page - 1) * limit;

        const { rows, count } = await ExecutionEnvironment.findAndCountAll({
            where,
            limit,
            offset,
            order: [[orderBy, orderDir]]
        });

        const grid_rows = rows.map(r => {
            const raw = r.toJSON();
            raw.id = raw.id; // Keep as numeric ID for grid matching onDeleteRow, etc.
            return raw;
        });

        return {
            grid_rows,
            pagination: {
                current_page: page,
                items_per_page: limit,
                total_items: count,
                total_pages: Math.ceil(count / limit) || 1
            }
        };
    }
}

module.exports = new ExecutionEnvironmentService();
