'use strict';

const { Menu } = require('../models');
const coreService = require('./core');
const { ValidationError } = require('../utils/errors');
const { Op } = require('sequelize');

class MenuService {
    async getActiveMenus() {
        const menus = await Menu.findAll({
            where: { is_active: 1 },
            order: [['position', 'ASC']]
        });

        // Hierarchy building recursively:
        const menuMap = {};
        menus.forEach(m => {
            menuMap[m.menu_id] = {
                menu_id: m.menu_id,
                parent_id: m.parent_id,
                title: m.title,
                route_path: m.route_path,
                menu_type: m.menu_type,
                icon_class: m.icon_class,
                position: m.position,
                subMenus: []
            };
        });

        const hierarchicalMenus = [];
        menus.forEach(m => {
            const mapped = menuMap[m.menu_id];
            if (m.parent_id === null) {
                hierarchicalMenus.push(mapped);
            } else {
                const parent = menuMap[m.parent_id];
                if (parent) {
                    parent.subMenus.push(mapped);
                }
            }
        });

        return hierarchicalMenus;
    }

    async getParentMenuOptions() {
        const parentMenus = await Menu.findAll({
            attributes: ['menu_id', 'title', 'path_ids', 'menu_type', 'position'],
            order: [['position', 'ASC'], ['title', 'ASC']],
            raw: true
        });
        const nameMap = {};
        parentMenus.forEach(m => {
            nameMap[m.menu_id] = m.title;
        });
        return parentMenus.map(m => {
            const pathSegments = m.path_ids ? m.path_ids.split('/') : [String(m.menu_id)];
            const hierarchicalLabel = pathSegments.map(id => nameMap[id] || id).join(' / ');
            return {
                value: String(m.menu_id),
                label: hierarchicalLabel,
                path_ids: m.path_ids,
                menu_type: m.menu_type,
                position: Number(m.position || 0)
            };
        });
    }

    async getById(id) {
        return await Menu.findByPk(id, {
            include: [{ model: Menu, as: 'parent', attributes: ['menu_id', 'title'] }]
        });
    }

    async create(data) {
        if (String(data.menu_type).toUpperCase() === 'FOLDER') {
            data.route_path = null;
        }
        const menu = await Menu.create(data);
        let path_ids = String(menu.menu_id);
        let level_depth = 0;

        if (data.parent_id) {
            const parent = await Menu.findByPk(data.parent_id);
            if (parent) {
                const parentPath = parent.path_ids && !String(parent.path_ids).includes('null')
                    ? parent.path_ids
                    : String(parent.menu_id);
                path_ids = `${parentPath}/${menu.menu_id}`;
                level_depth = (parent.level_depth || 0) + 1;
            }
        }

        await menu.update({ path_ids, level_depth });
        return menu;
    }

    async update(id, data) {
        const menu = await Menu.findByPk(id);
        if (!menu) throw new ValidationError('Menu not found.');

        if (data.menu_type && String(data.menu_type).toUpperCase() === 'FOLDER') {
            data.route_path = null;
        }

        const oldPath = menu.path_ids;
        const oldLevelDepth = menu.level_depth || 0;

        const needsRecalculation = 
            menu.path_ids === null || 
            menu.level_depth === null || 
            String(menu.path_ids).includes('null') ||
            (data.parent_id !== undefined && data.parent_id !== menu.parent_id);

        if (needsRecalculation) {
            const parentId = data.parent_id !== undefined ? data.parent_id : menu.parent_id;
            if (parentId) {
                // Circular check
                const newParent = await Menu.findByPk(parentId);
                if (newParent) {
                    const parentPathSegments = newParent.path_ids ? newParent.path_ids.split('/') : [String(newParent.menu_id)];
                    if (parentPathSegments.includes(String(id))) {
                         throw new ValidationError('A menu cannot be moved under its own descendant.');
                    }
                    const parentPath = newParent.path_ids && !String(newParent.path_ids).includes('null')
                        ? newParent.path_ids 
                        : String(newParent.menu_id);
                    data.path_ids = `${parentPath}/${id}`;
                    data.level_depth = (newParent.level_depth || 0) + 1;
                }
            } else {
                data.path_ids = String(id);
                data.level_depth = 0;
            }
        }

        await Menu.update(data, { where: { menu_id: id } });

        // If path changed, update descendants recursively
        if (oldPath && data.path_ids && data.path_ids !== oldPath) {
            const descendants = await Menu.findAll({
                where: {
                    path_ids: {
                        [Op.like]: `${oldPath}/%`
                     }
                }
            });

            for (const desc of descendants) {
                const relativePath = desc.path_ids.slice(oldPath.length);
                const newDescPath = data.path_ids + relativePath;
                const newDescDepth = data.level_depth + ((desc.level_depth || 0) - oldLevelDepth);
                await desc.update({ path_ids: newDescPath, level_depth: newDescDepth });
            }
        }
    }

    async delete(id) {
        // Optional safety check: do not delete folder if it has child menus
        const childrenCount = await Menu.count({ where: { parent_id: id } });
        if (childrenCount > 0) {
            throw new ValidationError('Cannot delete a parent menu that has sub-menus associated with it.');
        }
        return await Menu.destroy({ where: { menu_id: id } });
    }

    async updateStatus(ids, status) {
        return await Menu.update({ is_active: status }, { where: { menu_id: ids } });
    }

    async get({ filters = {}, page = 1, limit = 10, sort_by = 'path_ids', sort_dir = 'ASC' }) {
        const where = {};

        coreService.applyFilters(where, [
            { type: 'number_range', column: 'menu_id',   value: filters.menu_id || filters.id },
            { type: 'multiselect',  column: 'parent_id', value: filters.parent_id, cast: 'int' },
            { type: 'text',         column: 'title',     value: filters.title },
            { type: 'multiselect',  column: 'menu_type', value: filters.menu_type },
            { type: 'text',         column: 'route_path', value: filters.route_path },
            { type: 'text',         column: 'icon_class', value: filters.icon_class },
            { type: 'number_range', column: 'position',  value: filters.position },
            { type: 'multiselect',  column: 'is_active',  value: filters.is_active || filters.status, cast: 'int' }
        ]);

        const ALLOWED_SORT_FIELDS = ['menu_id', 'parent_id', 'title', 'menu_type', 'route_path', 'position', 'is_active', 'path_ids', 'created_at'];
        const ALLOWED_SORT_DIRS   = ['ASC', 'DESC'];

        const orderBy  = ALLOWED_SORT_FIELDS.includes(sort_by)               ? sort_by               : 'path_ids';
        const orderDir = ALLOWED_SORT_DIRS.includes(sort_dir.toUpperCase())  ? sort_dir.toUpperCase() : 'ASC';

        const offset = (page - 1) * limit;

        const { rows, count } = await Menu.findAndCountAll({
            where,
            include: [{ model: Menu, as: 'parent', attributes: ['menu_id', 'title'] }],
            limit,
            offset,
            order: [[orderBy, orderDir]]
        });

        const allMenus = await Menu.findAll({
            attributes: ['menu_id', 'title']
        });
        const nameMap = {};
        allMenus.forEach(m => {
            nameMap[m.menu_id] = m.title;
        });

        const formattedRows = rows.map(row => {
            const raw = row.toJSON();
            raw.id = raw.menu_id;
            
            // Format title with simple name
            raw.title = row.title;
            
            // Format parent path hierarchically
            if (raw.parent_id && raw.path_ids) {
                const pathSegments = raw.path_ids.split('/');
                const parentSegments = pathSegments.slice(0, -1);
                raw.parent_path = parentSegments.map(id => nameMap[id] || id).join('/');
            } else {
                raw.parent_path = null;
            }
            
            return raw;
        });

        return {
            grid_rows: formattedRows,
            pagination: {
                current_page:   page,
                items_per_page: limit,
                total_items:    count,
                total_pages:    Math.ceil(count / limit)
            }
        };
    }
}

module.exports = new MenuService();
