'use strict';

const { AssessmentCandidateResultStatus } = require('../../../../models');
const coreService = require('../../../core');
const { ValidationError } = require('../../../../utils/errors');
const { Op } = require('sequelize');

class AssessmentCandidateResultStatusService {
    async create(data) {
        const existing = await AssessmentCandidateResultStatus.findOne({ where: { status_code: data.status_code } });
        if (existing) throw new ValidationError('Status code already exists.');
        const record = await AssessmentCandidateResultStatus.create(data);

        // Populate default next_status_ids or ensure self-inclusion
        const allRecords = await AssessmentCandidateResultStatus.findAll({ attributes: ['status_id'] });
        const allIds = allRecords.map(r => r.status_id);

        let nextIds = data.next_status_ids;
        if (!nextIds || (Array.isArray(nextIds) && nextIds.length === 0)) {
            nextIds = allIds;
        } else {
            const intIds = nextIds.map(Number).filter(id => !isNaN(id));
            if (!intIds.includes(record.status_id)) {
                intIds.push(record.status_id);
            }
            nextIds = intIds;
        }
        await record.update({ next_status_ids: nextIds });
        return record;
    }

    async update(id, data) {
        if (data.status_code) {
            const existing = await AssessmentCandidateResultStatus.findOne({
                where: { status_code: data.status_code, status_id: { [Op.ne]: id } }
            });
            if (existing) throw new ValidationError('Status code already exists.');
        }

        if (data.next_status_ids && Array.isArray(data.next_status_ids)) {
            const intIds = data.next_status_ids.map(Number).filter(nid => !isNaN(nid));
            const numId = parseInt(id);
            if (!intIds.includes(numId)) {
                intIds.push(numId);
            }
            data.next_status_ids = intIds;
        }

        return await AssessmentCandidateResultStatus.update(data, { where: { status_id: id } });
    }

    async getOptions() {
        const records = await AssessmentCandidateResultStatus.findAll({
            order: [['position', 'ASC'], ['status_id', 'ASC']],
            raw: true
        });
        return records.map(r => ({
            value: String(r.status_id),
            label: r.display_label,
            next_status_ids: Array.isArray(r.next_status_ids) ? r.next_status_ids.map(Number) : []
        }));
    }

    async getById(id) {
        return await AssessmentCandidateResultStatus.findByPk(id);
    }

    async delete(id) {
        return await AssessmentCandidateResultStatus.destroy({ where: { status_id: id } });
    }

    async get({ filters = {}, page = 1, limit = 10, sort_by = 'status_id', sort_dir = 'ASC' }) {
        const where = {};
        coreService.applyFilters(where, [
            { type: 'number_range', column: 'status_id',     value: filters.status_id },
            { type: 'multiselect',  column: 'status_code',   value: filters.status_code },
            { type: 'multiselect',  column: 'display_label', value: filters.display_label },
            { type: 'text',         column: 'bgcolor',       value: filters.bgcolor },
            { type: 'text',         column: 'description',   value: filters.description },
            { type: 'number_range', column: 'position',      value: filters.position },
            { type: 'multiselect',  column: 'is_editable',   value: filters.is_editable },
            { type: 'multiselect',  column: 'is_selectable', value: filters.is_selectable },
            { type: 'multiselect',  column: 'is_deletable',  value: filters.is_deletable },
            { type: 'multiselect',  column: 'is_default',    value: filters.is_default },
        ]);

        const ALLOWED = ['status_id', 'status_code', 'display_label', 'next_status_ids', 'bgcolor', 'description', 'position', 'is_editable', 'is_selectable', 'is_deletable', 'is_default', 'created_at', 'updated_at'];
        const orderBy  = ALLOWED.includes(sort_by) ? sort_by : 'status_id';
        const orderDir = ['ASC', 'DESC'].includes(sort_dir.toUpperCase()) ? sort_dir.toUpperCase() : 'ASC';
        const offset = (page - 1) * limit;

        const { rows, count } = await AssessmentCandidateResultStatus.findAndCountAll({ where, limit, offset, order: [[orderBy, orderDir]] });
        
        const allStatuses = await AssessmentCandidateResultStatus.findAll({ attributes: ['status_id', 'display_label'], raw: true });
        const statusMap = allStatuses.reduce((acc, curr) => {
            acc[curr.status_id] = curr.display_label;
            return acc;
        }, {});

        const grid_rows = rows.map(r => {
            const raw = r.toJSON();
            raw.id = raw.status_id;
            if (Array.isArray(raw.next_status_ids)) {
                raw.next_status_ids = raw.next_status_ids.map(id => statusMap[id]).filter(Boolean);
            } else {
                raw.next_status_ids = [];
            }
            return raw;
        });

        return { grid_rows, pagination: { current_page: page, items_per_page: limit, total_items: count, total_pages: Math.ceil(count / limit) } };
    }
}

module.exports = new AssessmentCandidateResultStatusService();
