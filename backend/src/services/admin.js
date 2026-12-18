const { Admin, AdminRole } = require('../models');
const roleService     = require('./admin/role');
const coreService     = require('./core');
const Helper          = require('../helpers/data');

class AdminService {
    async getAdminOptions() {
        const admins = await Admin.findAll({
            attributes: ['id', 'first_name', 'last_name'],
            order: [['first_name', 'ASC']],
            raw: true
        });
        return admins.map(a => ({
            value: String(a.id),
            label: `${a.first_name} ${a.last_name}`.trim()
        }));
    }

    async getOptions() {
        return {
            roleOptions:   await roleService.getRoleOptions(),
            statusOptions: Helper.getStatusOptions(),
        };
    }

    async getAdminById(id) {
        return await Admin.findByPk(id, {
            include: [{ model: AdminRole, as: 'role', attributes: ['role_id', 'name'], required: false }],
            attributes: { exclude: ['password'] }
        });
    }

    async getAdminByEmail(email) {
        return await Admin.findOne({ where: { email } });
    }

    async create(data) {
        return await Admin.create(data);
    }

    async get({ filters = {}, page = 1, limit = 10, sort_by = 'created_at', sort_dir = 'DESC' }) {
        const where = {};

        coreService.applyFilters(where, [
            { type: 'text',        column: 'first_name',      value: filters.first_name },
            { type: 'text',        column: 'last_name',       value: filters.last_name },
            { type: 'text',        column: 'email',           value: filters.email },
            { type: 'multiselect', column: 'status',          value: filters.status },
            { type: 'multiselect', column: 'role_id',         value: filters.role_id },
            { type: 'count',       column: 'id',              value: filters.id },
            { type: 'date_range',  column: 'last_login_date', value: filters.last_login_date },
        ]);

        const ALLOWED_SORT_FIELDS = ['id', 'first_name', 'last_name', 'email', 'status', 'created_at', 'last_login_date'];
        const ALLOWED_SORT_DIRS   = ['ASC', 'DESC'];

        const orderBy  = ALLOWED_SORT_FIELDS.includes(sort_by)               ? sort_by               : 'created_at';
        const orderDir = ALLOWED_SORT_DIRS.includes(sort_dir.toUpperCase())  ? sort_dir.toUpperCase() : 'DESC';

        const offset = (page - 1) * limit;

        const { rows, count } = await Admin.findAndCountAll({
            where,
            include: [{ model: AdminRole, as: 'role', attributes: ['role_id', 'name'], required: false }],
            attributes: { exclude: ['password'] },
            limit,
            offset,
            order: [[orderBy, orderDir]],
        });

        return {
            grid_rows:    rows,
            roleOptions:  await roleService.getRoleOptions(),
            statusOptions: Helper.getStatusOptions(),
            filters,
            pagination: {
                current_page:   page,
                items_per_page: limit,
                total_items:    count,
                total_pages:    Math.ceil(count / limit),
            },
        };
    }

    async massUpdateStatus(ids, status) {
        return await Admin.update({ status }, { where: { id: ids } });
    }

    async update(adminId, data) {
        return await Admin.update(data, { where: { id: adminId } });
    }

    async delete(adminId) {
        return await Admin.destroy({ where: { id: adminId } });
    }
}

module.exports = new AdminService();
