'use strict';

const { Category, sequelize } = require('../models');
const coreService = require('./core');
const { ValidationError } = require('../utils/errors');
const { Op } = require('sequelize');

class CategoryService {
    // Return standard options
    async getCategoryOptions() {
        return await this.getCategoryHierarchyOptions();
    }

    // Return flat options formatted as php/session/cookie
    async getCategoryHierarchyOptions(onlyLeaves = true, activeOnly = true) {
        // Fetch ALL categories for nameMap so inactive parents resolve to their name (not raw ID)
        const allCategories = await Category.findAll({
            attributes: ['category_id', 'category_name', 'parent_category_id', 'path_ids', 'is_active'],
            order: [['category_name', 'ASC']],
            raw: true
        });

        const nameMap = {};
        const parentMap = {};
        allCategories.forEach(c => {
            nameMap[c.category_id] = c.category_name;
            parentMap[c.category_id] = c.parent_category_id;
        });

        const getFullPath = (c) => {
            if (c.path_ids) return c.path_ids;
            const path = [c.category_id];
            let curr = c.parent_category_id;
            const visited = new Set([c.category_id]);
            while (curr && !visited.has(curr)) {
                visited.add(curr);
                path.unshift(curr);
                curr = parentMap[curr];
            }
            return path.join('/');
        };

        // Filter by active status if requested
        const sourceCategories = activeOnly
            ? allCategories.filter(c => c.is_active === 1 || c.is_active === '1')
            : allCategories;

        let targetCategories = sourceCategories;
        if (onlyLeaves) {
            const parentIdSet = new Set(
                sourceCategories
                    .map(c => c.parent_category_id)
                    .filter(Boolean)
                    .map(Number)
            );
            targetCategories = sourceCategories.filter(c => !parentIdSet.has(Number(c.category_id)));
        }

        return targetCategories.map(c => {
            const fullPath = getFullPath(c);
            const pathSegments = fullPath.split('/');
            const hierarchicalLabel = pathSegments.map(id => nameMap[id] || id).join(' / ');
            return {
                value: String(c.category_id),
                label: hierarchicalLabel,
                path_ids: fullPath,
                is_active: c.is_active
            };
        });
    }

    async create(data) {
        const transaction = await sequelize.transaction();
        try {
            const existing = await Category.findOne({
                where: { category_name: data.category_name, parent_category_id: data.parent_category_id || null },
                transaction
            });
            if (existing) {
                throw new ValidationError('Category with this name already exists under this parent.');
            }

            const category = await Category.create(data, { transaction });
            let path_ids = String(category.category_id);
            let level_depth = 0;

            if (data.parent_category_id) {
                const parent = await Category.findByPk(data.parent_category_id, { transaction });
                if (parent) {
                    path_ids = `${parent.path_ids}/${category.category_id}`;
                    level_depth = (parent.level_depth || 0) + 1;
                }
            }

            await category.update({ path_ids, level_depth }, { transaction });

            await transaction.commit();
            return category;
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async update(id, data) {
        const transaction = await sequelize.transaction();
        try {
            const category = await Category.findByPk(id, { transaction });
            if (!category) throw new ValidationError('Category not found.');

            if (data.category_name && data.category_name !== category.category_name) {
                const existing = await Category.findOne({
                    where: {
                        category_name: data.category_name,
                        parent_category_id: data.parent_category_id !== undefined ? data.parent_category_id : category.parent_category_id,
                        category_id: { [Op.ne]: id }
                    },
                    transaction
                });
                if (existing) {
                    throw new ValidationError('Category with this name already exists under this parent.');
                }
            }

            const oldPath = category.path_ids;
            const oldLevelDepth = category.level_depth || 0;

            if (data.parent_category_id !== undefined && data.parent_category_id !== category.parent_category_id) {
                if (data.parent_category_id) {
                    // Circular check
                    const newParent = await Category.findByPk(data.parent_category_id, { transaction });
                    if (newParent) {
                        const parentPathSegments = newParent.path_ids.split('/');
                        if (parentPathSegments.includes(String(id))) {
                             throw new ValidationError('A category cannot be moved under its own descendant.');
                        }
                        data.path_ids = `${newParent.path_ids}/${id}`;
                        data.level_depth = (newParent.level_depth || 0) + 1;
                    }
                } else {
                    data.path_ids = String(id);
                    data.level_depth = 0;
                }
            }

            await Category.update(data, { where: { category_id: id }, transaction });

            // If path changed, update descendants recursively
            if (data.path_ids && data.path_ids !== oldPath) {
                const descendants = await Category.findAll({
                    where: {
                        path_ids: {
                            [Op.like]: `${oldPath}/%`
                         }
                    },
                    transaction
                });

                for (const desc of descendants) {
                    const relativePath = desc.path_ids.slice(oldPath.length);
                    const newDescPath = data.path_ids + relativePath;
                    const newDescDepth = data.level_depth + ((desc.level_depth || 0) - oldLevelDepth);
                    await desc.update({ path_ids: newDescPath, level_depth: newDescDepth }, { transaction });
                }
            }

            await transaction.commit();
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async getById(id) {
        return await Category.findByPk(id);
    }

    async delete(id) {
        try {
            // Move direct children to root before deleting parent
            const children = await Category.findAll({ where: { parent_category_id: id } });
            for (const child of children) {
                const oldPath = child.path_ids;
                const oldLevelDepth = child.level_depth || 0;
                const newPath = String(child.category_id);
                const newLevel = 0;

                await child.update({ parent_category_id: null, path_ids: newPath, level_depth: newLevel });

                // Update children's descendants
                const descendants = await Category.findAll({
                    where: {
                        path_ids: {
                            [Op.like]: `${oldPath}/%`
                        }
                    }
                });
                for (const desc of descendants) {
                    const relativePath = desc.path_ids.slice(oldPath.length);
                    const newDescPath = newPath + relativePath;
                    const newDescDepth = newLevel + ((desc.level_depth || 0) - oldLevelDepth);
                    await desc.update({ path_ids: newDescPath, level_depth: newDescDepth });
                }
            }
            return await Category.destroy({ where: { category_id: id } });
        } catch (error) {
            if (error.name === 'SequelizeForeignKeyConstraintError') {
                throw new ValidationError('This record cannot be deleted because it is referenced by other records.');
            }
            throw error;
        }
    }

    async massDelete(ids) {
        const transaction = await sequelize.transaction();
        try {
            // Move direct children of all selected categories to root before deleting
            const children = await Category.findAll({ where: { parent_category_id: ids }, transaction });
            for (const child of children) {
                const oldPath = child.path_ids;
                const oldLevelDepth = child.level_depth || 0;
                const newPath = String(child.category_id);
                const newLevel = 0;

                await child.update({ parent_category_id: null, path_ids: newPath, level_depth: newLevel }, { transaction });

                // Update children's descendants
                const descendants = await Category.findAll({
                    where: {
                        path_ids: {
                            [Op.like]: `${oldPath}/%`
                        }
                    },
                    transaction
                });
                for (const desc of descendants) {
                    const relativePath = desc.path_ids.slice(oldPath.length);
                    const newDescPath = newPath + relativePath;
                    const newDescDepth = newLevel + ((desc.level_depth || 0) - oldLevelDepth);
                    await desc.update({ path_ids: newDescPath, level_depth: newDescDepth }, { transaction });
                }
            }

            const deletedCount = await Category.destroy({ where: { category_id: ids }, transaction });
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

    async get({ filters = {}, page = 1, limit = 10, sort_by = 'path_ids', sort_dir = 'ASC' }) {
        const where = {};

        coreService.applyFilters(where, [
            { type: 'number_range', column: 'category_id',        value: filters.category_id || filters.id },
            { type: 'multiselect',  column: 'parent_category_id', value: filters.parent_category_id || filters.category_type_id },
            { type: 'multiselect',  column: 'level_depth',        value: filters.level_depth },
            { type: 'multiselect',  column: 'is_active',          value: filters.is_active || filters.status, cast: 'int' }
        ]);

        const rawNameFilter = filters.category_name || filters.name;
        let nameTokens = [];
        if (Array.isArray(rawNameFilter)) {
            nameTokens = rawNameFilter.map(v => String(v).trim()).filter(Boolean);
        } else if (typeof rawNameFilter === 'string' && rawNameFilter.trim()) {
            nameTokens = rawNameFilter.split(',').map(v => v.trim()).filter(Boolean);
        }

        if (nameTokens.length > 0) {
            const tokenOrConditions = [];

            for (const token of nameTokens) {
                const cleanToken = token.includes('/') ? token.split('/').pop().trim() : token;
                if (!cleanToken) continue;

                const isNum = !isNaN(Number(cleanToken)) && cleanToken !== '';

                const searchWhere = isNum
                    ? { [Op.or]: [{ category_id: Number(cleanToken) }, { category_name: { [Op.like]: `%${cleanToken}%` } }] }
                    : { category_name: { [Op.like]: `%${cleanToken}%` } };

                const matchedCategories = await Category.findAll({
                    where: searchWhere,
                    attributes: ['category_id'],
                    raw: true
                });

                const matchedIds = matchedCategories.map(c => String(c.category_id));
                if (isNum) matchedIds.push(cleanToken);

                tokenOrConditions.push({ category_name: { [Op.like]: `%${cleanToken}%` } });
                if (isNum) {
                    tokenOrConditions.push({ category_id: Number(cleanToken) });
                }
                for (const id of matchedIds) {
                    tokenOrConditions.push({ path_ids: { [Op.like]: `%${id}%` } });
                }
            }

            if (tokenOrConditions.length > 0) {
                where[Op.and] = where[Op.and] || [];
                where[Op.and].push({ [Op.or]: tokenOrConditions });
            }
        }

        const ALLOWED_SORT_FIELDS = ['category_id', 'category_name', 'parent_category_id', 'level_depth', 'position', 'is_active', 'path_ids', 'created_at', 'update_at'];
        const ALLOWED_SORT_DIRS   = ['ASC', 'DESC'];

        const sortByField = sort_by === 'name' ? 'category_name' : sort_by;
        const orderBy  = ALLOWED_SORT_FIELDS.includes(sortByField)              ? sortByField               : 'path_ids';
        const orderDir = ALLOWED_SORT_DIRS.includes(sort_dir.toUpperCase()) ? sort_dir.toUpperCase() : 'ASC';

        const offset = (page - 1) * limit;

        const { rows, count } = await Category.findAndCountAll({
            where,
            limit,
            offset,
            order: [
                [orderBy, orderDir]
            ],
            distinct: true
        });

        // Resolve hierarchical names for current rows
        const allCategories = await Category.findAll({
            attributes: ['category_id', 'category_name']
        });
        const nameMap = {};
        allCategories.forEach(c => {
            nameMap[c.category_id] = c.category_name;
        });

        const formattedRows = rows.map(row => {
            const raw = row.toJSON();
            raw.id = raw.category_id;
            
            // Format name to show php/session/cookie format
            const pathSegments = raw.path_ids ? raw.path_ids.split('/') : [String(raw.category_id)];
            raw.category_name = pathSegments.map(id => nameMap[id] || id).join('/');
            
            const level1Id = pathSegments[0];
            const level1Name = level1Id ? (nameMap[level1Id] || null) : null;

            raw.category_type = level1Name;
            raw.category_type_name = level1Name;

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

module.exports = new CategoryService();
