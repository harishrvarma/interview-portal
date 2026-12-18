'use strict';

const { QuestionSource, Question } = require('../models');
const coreService = require('./core');
const { ValidationError } = require('../utils/errors');

class QuestionSourceService {
    async get({ filters = {}, page = 1, limit = 10, sort_by = 'source_id', sort_dir = 'DESC' }) {
        const where = {};

        coreService.applyFilters(where, [
            { type: 'number_range', column: 'source_id', value: filters.source_id || filters.id },
            { type: 'multiselect', column: 'name', value: filters.name },
            { type: 'text', column: 'url', value: filters.url },
            { type: 'text', column: 'primary_key', value: filters.primary_key },
            { type: 'text', column: 'note', value: filters.note },
            { type: 'date_range', column: 'created_at', value: filters.created_at }
        ]);

        const ALLOWED_SORT_FIELDS = ['source_id', 'name', 'url', 'primary_key', 'note', 'created_at'];
        const ALLOWED_SORT_DIRS = ['ASC', 'DESC'];

        const orderBy = ALLOWED_SORT_FIELDS.includes(sort_by) ? sort_by : 'source_id';
        const orderDir = ALLOWED_SORT_DIRS.includes(sort_dir.toUpperCase()) ? sort_dir.toUpperCase() : 'DESC';

        const offset = (page - 1) * limit;

        const { rows, count } = await QuestionSource.findAndCountAll({
            where,
            limit,
            offset,
            order: [[orderBy, orderDir]]
        });

        const formattedRows = rows.map(row => {
            const raw = row.toJSON();
            return {
                ...raw,
                id: raw.source_id
            };
        });

        return {
            grid_rows: formattedRows,
            pagination: {
                current_page: page,
                items_per_page: limit,
                total_items: count,
                total_pages: Math.ceil(count / limit)
            }
        };
    }

    async getById(id) {
        const source = await QuestionSource.findByPk(id);
        if (!source) {
            throw new ValidationError('Question source not found.');
        }
        return source;
    }

    async getDropdownOptions() {
        const sources = await QuestionSource.findAll({
            attributes: ['source_id', 'name', 'primary_key'],
            order: [['name', 'ASC']],
            raw: true
        });
        return sources.map(s => ({
            label: s.primary_key ? `${s.name} (${s.primary_key})` : s.name,
            value: String(s.source_id),
            primary_key: s.primary_key || ''
        }));
    }

    async create(data) {
        if (!data.name || !String(data.name).trim()) {
            throw new ValidationError('Name is required.');
        }

        const source = await QuestionSource.create({
            name: String(data.name).trim(),
            url: data.url ? String(data.url).trim() : null,
            primary_key: data.primary_key ? String(data.primary_key).trim() : null,
            note: data.note ? String(data.note).trim() : null
        });

        return source;
    }

    async update(id, data) {
        const source = await QuestionSource.findByPk(id);
        if (!source) {
            throw new ValidationError('Question source not found.');
        }

        const updateData = {};
        if (data.name !== undefined) {
            if (!data.name || !String(data.name).trim()) {
                throw new ValidationError('Name cannot be empty.');
            }
            updateData.name = String(data.name).trim();
        }
        if (data.url !== undefined) updateData.url = data.url ? String(data.url).trim() : null;
        if (data.primary_key !== undefined) updateData.primary_key = data.primary_key ? String(data.primary_key).trim() : null;
        if (data.note !== undefined) updateData.note = data.note ? String(data.note).trim() : null;

        await source.update(updateData);
        return source;
    }

    async delete(id) {
        const source = await QuestionSource.findByPk(id);
        if (!source) {
            throw new ValidationError('Question Source not found.');
        }

        // Check if referenced by any questions
        const linkedCount = await Question.count({ where: { source_id: id } });
        if (linkedCount > 0) {
            throw new ValidationError(`Cannot delete Question Source as it is currently linked to ${linkedCount} question(s).`);
        }

        await source.destroy();
        return { success: true };
    }
}

module.exports = new QuestionSourceService();
