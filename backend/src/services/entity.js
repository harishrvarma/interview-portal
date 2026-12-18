const { Entity } = require('../models');
const coreService = require('./core');
const Helper      = require('../helpers/data');

class EntityService {
    async getOptions() {
        return { statusOptions: Helper.getStatusOptions() };
    }

    async getEntityOptions() {
        const entities = await Entity.findAll({
            where: { status: 1 },
            attributes: ['entity_id', 'entity_name'],
            order: [['entity_name', 'ASC']],
        });
        return entities.map(e => ({ value: String(e.entity_id), label: e.entity_name }));
    }

    async getEntityById(id) {
        return await Entity.findByPk(id);
    }

    async getEntityByCode(entity_code) {
        return await Entity.findOne({ where: { entity_code } });
    }

    async create(data) {
        return await Entity.create(data);
    }

    async update(id, data) {
        return await Entity.update(data, { where: { entity_id: id } });
    }

    async delete(id) {
        return await Entity.destroy({ where: { entity_id: id } });
    }

    async get({ filters = {}, page = 1, limit = 10, sort_by = 'entity_id', sort_dir = 'DESC' }) {
        const where = {};

        coreService.applyFilters(where, [
            { type: 'text',        column: 'entity_code',            value: filters.entity_code },
            { type: 'multiselect', column: 'entity_id',              value: filters.entity_name, cast: 'int' },
            { type: 'text',        column: 'default_sort_field',     value: filters.default_sort_field },
            { type: 'multiselect', column: 'default_sort_direction', value: filters.default_sort_direction },
            { type: 'multiselect', column: 'status',                 value: filters.status },
        ]);

        const ALLOWED_SORT_FIELDS = ['entity_id', 'entity_code', 'entity_name', 'default_sort_field', 'default_sort_direction', 'status'];
        const ALLOWED_SORT_DIRS   = ['ASC', 'DESC'];

        const orderBy  = ALLOWED_SORT_FIELDS.includes(sort_by)              ? sort_by               : 'entity_id';
        const orderDir = ALLOWED_SORT_DIRS.includes(sort_dir.toUpperCase()) ? sort_dir.toUpperCase() : 'DESC';

        const offset = (page - 1) * limit;

        const { rows, count } = await Entity.findAndCountAll({
            where,
            attributes: {
                include: [
                    [
                        Entity.sequelize.literal(`(
                            SELECT COUNT(*)
                            FROM entity_column_group AS cg
                            WHERE cg.entity_id = Entity.entity_id
                        )`),
                        'groups_count'
                    ]
                ]
            },
            limit,
            offset,
            order: [[orderBy, orderDir]],
        });

        return {
            grid_rows:    rows,
            statusOptions: Helper.getStatusOptions(),
            pagination: {
                current_page:   page,
                items_per_page: limit,
                total_items:    count,
                total_pages:    Math.ceil(count / limit),
            },
        };
    }
}

module.exports = new EntityService();
