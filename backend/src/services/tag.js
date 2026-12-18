'use strict';

const { Tag, sequelize } = require('../models');
const coreService = require('./core');
const { ValidationError } = require('../utils/errors');
const tagValidator = require('../validators/tag');
const { Op } = require('sequelize');

class TagService {
    async checkDuplicateName(name, excludeId = null) {
        const where = {
            name: name.trim()
        };
        if (excludeId) {
            where.tag_id = { [Op.ne]: excludeId };
        }
        const existing = await Tag.findOne({ where });
        if (existing) {
            throw new ValidationError('A tag with this name already exists.', { name: 'A tag with this name already exists.' });
        }
    }

    async get({ filters = {}, page = 1, limit = 10, sort_by = 'position', sort_dir = 'ASC' }) {
        const where = {};

        coreService.applyFilters(where, [
            { type: 'number_range', column: 'tag_id', value: filters.tag_id || filters.id },
            { type: 'text', column: 'name', value: filters.name },
            { type: 'number_range', column: 'position', value: filters.position },
            { type: 'multiselect', column: 'is_active', value: filters.is_active || filters.status, cast: 'int' }
        ]);

        const ALLOWED_SORT_FIELDS = ['tag_id', 'name', 'position', 'is_active', 'created_at', 'update_at'];
        const ALLOWED_SORT_DIRS = ['ASC', 'DESC'];

        const orderBy = ALLOWED_SORT_FIELDS.includes(sort_by) ? sort_by : 'position';
        const orderDir = ALLOWED_SORT_DIRS.includes(sort_dir.toUpperCase()) ? sort_dir.toUpperCase() : 'ASC';

        const offset = (page - 1) * limit;

        const { rows, count } = await Tag.findAndCountAll({
            where,
            limit,
            offset,
            order: [[orderBy, orderDir]],
            distinct: true
        });

        const formattedRows = rows.map(row => {
            const raw = row.toJSON();
            raw.id = raw.tag_id;
            return raw;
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
        const tag = await Tag.findByPk(id);
        if (!tag) return null;
        const raw = tag.toJSON();
        raw.id = raw.tag_id;
        return raw;
    }

    async create(data) {
        tagValidator.validateTagData(data, false);
        await this.checkDuplicateName(data.name);

        const positionVal = data.position !== undefined && data.position !== null && data.position !== ''
            ? Number(data.position)
            : 0;

        const tag = await Tag.create({
            name: data.name.trim(),
            position: positionVal,
            is_active: data.is_active !== undefined ? Number(data.is_active) : 1
        });

        const raw = tag.toJSON();
        raw.id = raw.tag_id;
        return raw;
    }

    async update(id, data) {
        const tag = await Tag.findByPk(id);
        if (!tag) {
            throw new ValidationError('Tag not found.');
        }

        tagValidator.validateTagData(data, true);

        if (data.name !== undefined && data.name.trim() !== tag.name) {
            await this.checkDuplicateName(data.name, id);
        }

        const updateData = {};
        if (data.name !== undefined) updateData.name = data.name.trim();
        if (data.position !== undefined) updateData.position = data.position !== '' ? Number(data.position) : 0;
        if (data.is_active !== undefined) updateData.is_active = Number(data.is_active);

        await tag.update(updateData);

        const raw = tag.toJSON();
        raw.id = raw.tag_id;
        return raw;
    }

    async delete(id) {
        const tag = await Tag.findByPk(id);
        if (!tag) {
            throw new ValidationError('Tag not found.');
        }
        await tag.destroy();
        return true;
    }

    async massDelete(ids) {
        const transaction = await sequelize.transaction();
        try {
            const deletedCount = await Tag.destroy({
                where: { tag_id: ids },
                transaction
            });
            await transaction.commit();
            return { deletedCount };
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }
}

module.exports = new TagService();
