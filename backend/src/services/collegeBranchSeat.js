'use strict';

const { CollegeBranchSeat, College, CollegeCourseBranch } = require('../models');
const coreService = require('./core');
const { ValidationError } = require('../utils/errors');

class CollegeBranchSeatService {
    async create(data) {
        const existing = await CollegeBranchSeat.findOne({
            where: { college_id: data.college_id, branch_id: data.branch_id }
        });
        if (existing) throw new ValidationError('A seat record for this college and branch already exists.');
        return await CollegeBranchSeat.create(data);
    }

    async update(id, data) {
        return await CollegeBranchSeat.update(data, { where: { branch_seat_id: id } });
    }

    async getById(id) {
        return await CollegeBranchSeat.findByPk(id, {
            include: [
                { model: College,           as: 'college', attributes: ['college_id', 'name'] },
                { model: CollegeCourseBranch, as: 'branch', attributes: ['branch_id', ['display_label', 'branch_name']] },
            ]
        });
    }

    async delete(id) {
        return await CollegeBranchSeat.destroy({ where: { branch_seat_id: id } });
    }

    async massDelete(ids) {
        const { sequelize } = require('../models');
        const transaction = await sequelize.transaction();
        try {
            const deletedCount = await CollegeBranchSeat.destroy({ where: { branch_seat_id: ids }, transaction });
            await transaction.commit();
            return { deletedCount };
        } catch (error) {
            await transaction.rollback();
            if (error.name === 'SequelizeForeignKeyConstraintError') {
                throw new ValidationError('Some of the selected records cannot be deleted because they are referenced by other records.');
            }
            throw error;
        }
    }

    async get({ filters = {}, page = 1, limit = 10, sort_by = 'branch_seat_id', sort_dir = 'DESC' }) {
        const where = {};

        coreService.applyFilters(where, [
            { type: 'number_range', column: 'branch_seat_id',               value: filters.branch_seat_id || filters.id },
            { type: 'multiselect',  column: 'name',                         value: filters.college_name, alias: 'college' },
            { type: 'multiselect',  column: 'display_label',                value: filters.branch_name, alias: 'branch' },
            { type: 'multiselect',  column: 'is_aicte_approved',            value: filters.is_aicte_approved, cast: 'int' },
            { type: 'number_range', column: 'intake_2026_27',               value: filters.intake_2026_27 },
            { type: 'number_range', column: 'management_seats_gujcet',      value: filters.management_seats_gujcet },
            { type: 'number_range', column: 'management_seats_jee',         value: filters.management_seats_jee },
            { type: 'number_range', column: 'management_seats_nri',         value: filters.management_seats_nri },
            { type: 'number_range', column: 'gujcet_tfws',                  value: filters.gujcet_tfws },
            { type: 'number_range', column: 'government_seats_gujcet_total',value: filters.government_seats_gujcet_total },
            { type: 'number_range', column: 'govt_bifurcation_sc',          value: filters.govt_bifurcation_sc },
            { type: 'number_range', column: 'govt_bifurcation_sc_ph',       value: filters.govt_bifurcation_sc_ph },
            { type: 'number_range', column: 'govt_bifurcation_ews',         value: filters.govt_bifurcation_ews },
            { type: 'number_range', column: 'govt_bifurcation_ews_ph',      value: filters.govt_bifurcation_ews_ph },
            { type: 'number_range', column: 'govt_bifurcation_st',          value: filters.govt_bifurcation_st },
            { type: 'number_range', column: 'govt_bifurcation_st_ph',       value: filters.govt_bifurcation_st_ph },
            { type: 'number_range', column: 'govt_bifurcation_sebc',        value: filters.govt_bifurcation_sebc },
            { type: 'number_range', column: 'govt_bifurcation_sebc_ph',     value: filters.govt_bifurcation_sebc_ph },
            { type: 'number_range', column: 'govt_bifurcation_ds',          value: filters.govt_bifurcation_ds },
            { type: 'number_range', column: 'govt_bifurcation_open',        value: filters.govt_bifurcation_open },
            { type: 'number_range', column: 'govt_bifurcation_open_ph',     value: filters.govt_bifurcation_open_ph },
            { type: 'date_range',   column: 'nba_validity_date',            value: filters.nba_validity_date },
        ]);

        const orderDir = ['ASC', 'DESC'].includes((sort_dir || '').toUpperCase()) ? sort_dir.toUpperCase() : 'DESC';
        let order = [['branch_seat_id', 'DESC']];
        if (sort_by === 'college_name') {
            order = [[{ model: College, as: 'college' }, 'name', orderDir]];
        } else if (sort_by === 'branch_name') {
            order = [[{ model: CollegeCourseBranch, as: 'branch' }, 'display_label', orderDir]];
        } else if (sort_by) {
            const ALLOWED = [
                'branch_seat_id', 'is_aicte_approved', 'intake_2026_27',
                'management_seats_gujcet', 'management_seats_jee', 'management_seats_nri',
                'gujcet_tfws', 'government_seats_gujcet_total', 'nba_validity_date', 'created_at'
            ];
            if (ALLOWED.includes(sort_by)) {
                order = [[sort_by, orderDir]];
            }
        }

        const offset = (page - 1) * limit;

        const { rows, count } = await CollegeBranchSeat.findAndCountAll({
            where,
            distinct: true,
            limit,
            offset,
            order,
            subQuery: false,
            include: [
                { model: College,             as: 'college', attributes: ['college_id', 'name'] },
                { model: CollegeCourseBranch, as: 'branch',  attributes: ['branch_id', ['display_label', 'branch_name']] },
            ]
        });

        const grid_rows = rows.map(r => {
            const raw = r.toJSON();
            raw.id           = Number(raw.branch_seat_id);
            raw.college_name = raw.college?.name ?? null;
            raw.branch_name  = raw.branch?.branch_name ?? null;
            return raw;
        });

        return {
            grid_rows,
            pagination: { current_page: page, items_per_page: limit, total_items: count, total_pages: Math.ceil(count / limit) }
        };
    }
}

module.exports = new CollegeBranchSeatService();
