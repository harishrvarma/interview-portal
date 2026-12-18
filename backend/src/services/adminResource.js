'use strict';

const { AdminResource } = require('../models');
const coreService = require('./core');
const { ValidationError } = require('../utils/errors');
const { Op } = require('sequelize');

class AdminResourceService {
    async getActiveResources() {
        const resources = await AdminResource.findAll({
            where: { is_active: 1 },
            order: [['position', 'ASC']]
        });

        const resourceMap = {};
        resources.forEach(r => {
            resourceMap[r.resource_id] = {
                resource_id: r.resource_id,
                parent_resource_id: r.parent_resource_id,
                name: r.name,
                method: r.method,
                route: r.route,
                position: r.position,
                subResources: []
            };
        });

        const hierarchicalResources = [];
        resources.forEach(r => {
            const mapped = resourceMap[r.resource_id];
            if (r.parent_resource_id === null) {
                hierarchicalResources.push(mapped);
            } else {
                const parent = resourceMap[r.parent_resource_id];
                if (parent) {
                    parent.subResources.push(mapped);
                }
            }
        });

        return hierarchicalResources;
    }

    async getParentResourceOptions() {
        const parentResources = await AdminResource.findAll({
            where: { is_active: 1 },
            attributes: ['resource_id', 'name', 'path_ids'],
            order: [['path_ids', 'ASC']],
            raw: true
        });

        const nameMap = {};
        parentResources.forEach(r => {
            nameMap[r.resource_id] = r.name;
        });

        return parentResources.map(r => {
            const pathSegments = r.path_ids ? r.path_ids.split('/') : [String(r.resource_id)];
            const hierarchicalLabel = pathSegments.map(id => nameMap[id] || id).join('/');
            return {
                value: String(r.resource_id),
                label: hierarchicalLabel,
                path_ids: r.path_ids
            };
        });
    }

    async getById(id) {
        return await AdminResource.findByPk(id, {
            include: [{ model: AdminResource, as: 'parent', attributes: ['resource_id', 'name'] }]
        });
    }

    async create(data) {
        const resource = await AdminResource.create(data);
        let path_ids = String(resource.resource_id);
        let level_depth = 0;

        if (data.parent_resource_id) {
            const parent = await AdminResource.findByPk(data.parent_resource_id);
            if (parent) {
                const parentPath = parent.path_ids && !String(parent.path_ids).includes('null')
                    ? parent.path_ids
                    : String(parent.resource_id);
                path_ids = `${parentPath}/${resource.resource_id}`;
                level_depth = (parent.level_depth || 0) + 1;
            }
        }

        await resource.update({ path_ids, level_depth });
        return resource;
    }

    async update(id, data) {
        const resource = await AdminResource.findByPk(id);
        if (!resource) throw new ValidationError('Resource not found.');

        const oldPath = resource.path_ids;
        const oldLevelDepth = resource.level_depth || 0;

        const needsRecalculation = 
            resource.path_ids === null || 
            resource.level_depth === null || 
            String(resource.path_ids).includes('null') ||
            (data.parent_resource_id !== undefined && data.parent_resource_id !== resource.parent_resource_id);

        if (needsRecalculation) {
            const parentId = data.parent_resource_id !== undefined ? data.parent_resource_id : resource.parent_resource_id;
            if (parentId) {
                // Circular reference check
                const newParent = await AdminResource.findByPk(parentId);
                if (newParent) {
                    const parentPathSegments = newParent.path_ids ? newParent.path_ids.split('/') : [String(newParent.resource_id)];
                    if (parentPathSegments.includes(String(id))) {
                        throw new ValidationError('A resource cannot be moved under its own descendant.');
                    }
                    const parentPath = newParent.path_ids && !String(newParent.path_ids).includes('null')
                        ? newParent.path_ids 
                        : String(newParent.resource_id);
                    data.path_ids = `${parentPath}/${id}`;
                    data.level_depth = (newParent.level_depth || 0) + 1;
                }
            } else {
                data.path_ids = String(id);
                data.level_depth = 0;
            }
        }

        await AdminResource.update(data, { where: { resource_id: id } });

        // If path changed, update descendants recursively
        if (oldPath && data.path_ids && data.path_ids !== oldPath) {
            const descendants = await AdminResource.findAll({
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
        const childrenCount = await AdminResource.count({ where: { parent_resource_id: id } });
        if (childrenCount > 0) {
            throw new ValidationError('Cannot delete a parent resource that has sub-resources associated with it.');
        }
        return await AdminResource.destroy({ where: { resource_id: id } });
    }

    async updateStatus(ids, status) {
        return await AdminResource.update({ is_active: status }, { where: { resource_id: ids } });
    }

    async sync() {
        const fs = require('fs');
        const path = require('path');
        const routesDir = path.join(__dirname, '..', 'routes');

        const fileMappings = {
            'admin.js': { prefix: '/api/admin', pathSegments: ['Settings', 'Admin Settings', 'Admins'] },
            'adminRole.js': { prefix: '/api/admin-roles', pathSegments: ['Settings', 'Admin Settings', 'Admin Roles'] },
            'adminResource.js': { prefix: '/api/admin-resources', pathSegments: ['Settings', 'Admin Settings', 'Admin Resources'] },
            'assessment.js': { prefix: '/api/assessments', pathSegments: ['Assessment Management', 'Assessments'] },
            'assessmentCandidate.js': { prefix: '/api/assessment-candidates', pathSegments: ['Assessment Management', 'Candidates'] },
            'assessmentPaper.js': { prefix: '/api/assessment-papers', pathSegments: ['Assessment Management', 'Papers'] },
            'assessmentCandidatePaper.js': { prefix: '/api/assessment-candidate-papers', pathSegments: ['Assessment Management', 'Attempts'] },
            'assessment/candidate/paper/rule.js': { prefix: '/api/assessment-candidate-paper-rules', pathSegments: ['Assessment Management', 'Attempt Rules'] },
            'assessmentCandidateResult.js': { prefix: '/api/assessment-results', pathSegments: ['Assessment Management', 'Results'] },
            'assessmentCandidateStatus.js': { prefix: '/api/assessment-candidate-statuses', pathSegments: ['Assessment Management', 'Candidate Statuses'] },
            'assessmentStatus.js': { prefix: '/api/assessment-statuses', pathSegments: ['Assessment Management', 'Assessment Statuses'] },
            'assessmentCandidatePaperStatus.js': { prefix: '/api/assessment-candidate-paper-statuses', pathSegments: ['Assessment Management', 'Candidate Paper Statuses'] },
            'assessmentService.js': { prefix: '/api/assessment-services', pathSegments: ['Assessment Management', 'Services'] },
            'assessmentViolationType.js': { prefix: '/api/assessment-violation-types', pathSegments: ['Assessment Management', 'Violation Types'] },
            'assessmentViolationRule.js': { prefix: '/api/assessment-violation-rules', pathSegments: ['Assessment Management', 'Violation Rules'] },
            'assessmentCandidateViolationSummary.js': { prefix: '/api/assessment-candidate-violation-summaries', pathSegments: ['Assessment Management', 'Violation Summaries'] },
            'question.js': { prefix: '/api/questions', pathSegments: ['Question Bank', 'Questions'] },
            'questionPaper.js': { prefix: '/api/question-papers', pathSegments: ['Question Bank', 'Question Papers'] },
            'categoryType.js': { prefix: '/api/category-types', pathSegments: ['Question Bank', 'Category Types'] },
            'questionStatus.js': { prefix: '/api/question-statuses', pathSegments: ['Question Bank', 'Question Statuses'] },
            'questionType.js': { prefix: '/api/question-types', pathSegments: ['Question Bank', 'Question Types'] },
            'questionPaperStatus.js': { prefix: '/api/question-paper-statuses', pathSegments: ['Question Bank', 'Paper Statuses'] },
            'college/course/branch/collegeCourseBranchMap.js': { prefix: '/api/college-course-branch-maps', pathSegments: ['Academic Configuration', 'Colleges & Branches'] },
            'college.js': { prefix: '/api/colleges', pathSegments: ['Academic Configuration', 'Colleges'] },
            'college/course.js': { prefix: '/api/college-courses', pathSegments: ['Academic Configuration', 'Courses'] },
            'college/course/branch.js': { prefix: '/api/college-course-branches', pathSegments: ['Academic Configuration', 'Branches'] },
            'university.js': { prefix: '/api/universities', pathSegments: ['Academic Configuration', 'Universities'] },
            'district.js': { prefix: '/api/districts', pathSegments: ['Academic Configuration', 'Districts'] },
            'collegeType.js': { prefix: '/api/college-types', pathSegments: ['Academic Configuration', 'College Types'] },
            'collegeBranchSeat.js': { prefix: '/api/college-branch-seats', pathSegments: ['Academic Configuration', 'College Branch Seats'] },
            'candidate.js': { prefix: '/api/candidates', pathSegments: ['Candidate Management', 'Candidates'] },
            'candidateStatus.js': { prefix: '/api/candidate-statuses', pathSegments: ['Candidate Management', 'Candidate Statuses'] },
            'candidateType.js': { prefix: '/api/candidate-types', pathSegments: ['Candidate Management', 'Candidate Types'] },
            'candidate/designation.js': { prefix: '/api/candidate/designations', pathSegments: ['Candidate Management', 'Candidate Designations'] },
            'designation.js': { prefix: '/api/designations', pathSegments: ['Candidate Management', 'Designations'] },
            'department.js': { prefix: '/api/departments', pathSegments: ['Candidate Management', 'Departments'] },
            'category.js': { prefix: '/api/categories', pathSegments: ['Candidate Management', 'Categories'] },
            'categoryType.js': { prefix: '/api/category-types', pathSegments: ['Candidate Management', 'Category Types'] },
            'menu.js': { prefix: '/api/menus', pathSegments: ['Settings', 'Manage Menus'] },
            'entity.js': { prefix: '/api/entities', pathSegments: ['Settings', 'Entity Management', 'Entities'] },
            'entityConfig.js': { prefix: '/api/entity-config', pathSegments: ['Settings', 'Entity Management', 'Entity Config'] },
            'entity/view.js': { prefix: '/api/entity-views', pathSegments: ['Settings', 'Entity Management', 'Entity Views & Tabs'] },
            'entity/column.js': { prefix: '/api/columns', pathSegments: ['Settings', 'Entity Management', 'Columns'] },
            'entity/columnGroup.js': { prefix: '/api/column-groups', pathSegments: ['Settings', 'Entity Management', 'Column Groups'] },
            'entity/massaction.js': { prefix: '/api/massactions', pathSegments: ['Settings', 'Entity Management', 'Mass Actions'] },
            'table/field.js': { prefix: '/api/table-fields', pathSegments: ['Settings', 'Entity Management', 'Table Fields'] },
            'executionEnvironment.js': { prefix: '/api/execution-environments', pathSegments: ['Settings', 'System Settings', 'Execution Environments'] },
            'config.js': { prefix: '/api/configs', pathSegments: ['Settings', 'System Settings', 'Configs'] },
            'config/field.js': { prefix: '/api/config-fields', pathSegments: ['Settings', 'System Settings', 'Config Fields'] }
        };

        const cleanRoutePath = (base, sub) => {
            if (sub === '/') return base;
            return base + (sub.startsWith('/') ? sub : '/' + sub);
        };

        const getSingular = (plural) => {
            if (plural === 'Colleges & Branches') return 'College & Branch';
            if (plural === 'Violation Summaries') return 'Violation Summary';
            if (plural === 'Violation Rules') return 'Violation Rule';
            if (plural === 'Violation Types') return 'Violation Type';
            if (plural === 'Attempt Rules') return 'Attempt Rule';
            if (plural === 'Candidate Statuses') return 'Candidate Status';
            if (plural === 'Assessment Statuses') return 'Assessment Status';
            if (plural === 'Candidate Paper Statuses') return 'Candidate Paper Status';
            if (plural === 'Category Types') return 'Category Type';
            if (plural === 'Paper Statuses') return 'Paper Status';
            if (plural === 'Manage Menus') return 'Menu';
            if (plural === 'Entity Views & Tabs') return 'Entity View & Tab';
            if (plural === 'Entity Config') return 'Entity Config';
            if (plural === 'Entity Management') return 'Entity';
            
            if (plural.endsWith('ies')) return plural.slice(0, -3) + 'y';
            if (plural.endsWith('es')) {
                if (plural.endsWith('ches')) return plural.slice(0, -2);
                if (plural.endsWith('ses')) return plural.slice(0, -2);
                return plural.slice(0, -1);
            }
            if (plural.endsWith('s') && !plural.endsWith('ss')) return plural.slice(0, -1);
            return plural;
        };

        const getActionName = (method, subPath, pluralName) => {
            const singular = getSingular(pluralName);
            
            if (subPath === '/' || subPath === '') {
                if (method === 'POST') return `Create ${singular}`;
                if (method === 'GET') return `Get ${singular} List`;
                return `${method} ${singular}`;
            }
            if (subPath === '/list' || subPath === 'list') return `View ${singular} List`;
            if (subPath === '/options' || subPath === 'options') return `Get ${singular} Options`;
            if (subPath === '/:id' || subPath === ':id') {
                if (method === 'GET') return `Get ${singular} Details`;
                if (method === 'PUT') return `Update ${singular}`;
                if (method === 'DELETE') return `Delete ${singular}`;
            }
            
            let cleaned = subPath.replace(/^\//, '').replace(/\/:[a-zA-Z0-9_]+/g, '');
            cleaned = cleaned.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
            cleaned = cleaned.split('/').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
            return `${cleaned} ${singular} (${method})`;
        };

        const resolveFolderId = async (pathSegments) => {
            let parentId = null;
            for (let i = 0; i < pathSegments.length; i++) {
                const segmentName = pathSegments[i];
                let folder = await AdminResource.findOne({
                    where: {
                        parent_resource_id: parentId,
                        name: segmentName,
                        route: null
                    }
                });

                if (!folder) {
                    const depth = i;
                    folder = await AdminResource.create({
                        parent_resource_id: parentId,
                        name: segmentName,
                        route: null,
                        method: null,
                        position: 0.00,
                        is_active: 1,
                        level_depth: depth
                    });

                    const path_ids = parentId ? `${parentId}/${folder.resource_id}` : String(folder.resource_id);
                    await folder.update({ path_ids });
                    
                    folder = await AdminResource.findByPk(folder.resource_id);
                }
                parentId = folder.resource_id;
            }
            return parentId;
        };

        let newInsertedCount = 0;
        let deletedCount = 0;
        const validRoutesSet = new Set();

        for (const [fileRelPath, config] of Object.entries(fileMappings)) {
            const fullPath = path.join(routesDir, fileRelPath.replace(/\//g, path.sep));
            if (!fs.existsSync(fullPath)) continue;

            const content = fs.readFileSync(fullPath, 'utf8');
            const lines = content.split('\n');
            
            let folderId = null;

            for (const line of lines) {
                const match = line.match(/router\.(get|post|put|delete)\(\s*['"]([^'"]+)['"]/i);
                if (match) {
                    const method = match[1].toUpperCase();
                    const subPath = match[2];
                    const fullRoute = cleanRoutePath(config.prefix, subPath);
                    const pluralName = config.pathSegments[config.pathSegments.length - 1];
                    const actionName = getActionName(method, subPath, pluralName);

                    validRoutesSet.add(`${method}:${fullRoute}`);

                    if (folderId === null) {
                        folderId = await resolveFolderId(config.pathSegments);
                    }

                    const existing = await AdminResource.findOne({
                        where: {
                            parent_resource_id: folderId,
                            method,
                            route: fullRoute
                        }
                    });

                    if (!existing) {
                        const newAction = await AdminResource.create({
                            parent_resource_id: folderId,
                            name: actionName,
                            method,
                            route: fullRoute,
                            position: 0.00,
                            is_active: 1,
                            level_depth: config.pathSegments.length
                        });

                        const parent = await AdminResource.findByPk(folderId);
                        const path_ids = parent && parent.path_ids ? `${parent.path_ids}/${newAction.resource_id}` : String(newAction.resource_id);
                        await newAction.update({ path_ids });
                        newInsertedCount++;
                    }
                }
            }
        }

        const Sequelize = require('sequelize');
        const dbRoutes = await AdminResource.findAll({
            where: {
                route: { [Sequelize.Op.ne]: null },
                method: { [Sequelize.Op.ne]: null }
            }
        });

        for (const dbRes of dbRoutes) {
            const key = `${dbRes.method}:${dbRes.route}`;
            if (!validRoutesSet.has(key)) {
                await AdminResource.destroy({ where: { resource_id: dbRes.resource_id } });
                deletedCount++;
            }
        }

        return { success: true, inserted: newInsertedCount, deleted: deletedCount };
    }

    async get({ filters = {}, page = 1, limit = 10, sort_by = 'path_ids', sort_dir = 'ASC' }) {
        const where = {};

        coreService.applyFilters(where, [
            { type: 'number_range', column: 'resource_id',        value: filters.resource_id || filters.id },
            { type: 'multiselect',  column: 'parent_resource_id', value: filters.parent_resource_id, cast: 'int' },
            { type: 'text',         column: 'name',               value: filters.name },
            { type: 'text',         column: 'method',             value: filters.method },
            { type: 'text',         column: 'route',              value: filters.route },
            { type: 'number_range', column: 'position',           value: filters.position },
            { type: 'multiselect',  column: 'is_active',          value: filters.is_active || filters.status, cast: 'int' }
        ]);

        const ALLOWED_SORT_FIELDS = ['resource_id', 'parent_resource_id', 'name', 'method', 'route', 'position', 'is_active', 'path_ids', 'created_at'];
        const ALLOWED_SORT_DIRS   = ['ASC', 'DESC'];

        const orderBy  = ALLOWED_SORT_FIELDS.includes(sort_by)               ? sort_by               : 'path_ids';
        const orderDir = ALLOWED_SORT_DIRS.includes(sort_dir.toUpperCase())  ? sort_dir.toUpperCase() : 'ASC';

        const offset = (page - 1) * limit;

        const { rows, count } = await AdminResource.findAndCountAll({
            where,
            include: [{ model: AdminResource, as: 'parent', attributes: ['resource_id', 'name'] }],
            limit,
            offset,
            order: [[orderBy, orderDir]]
        });

        const allResources = await AdminResource.findAll({
            attributes: ['resource_id', 'name']
        });
        const nameMap = {};
        allResources.forEach(r => {
            nameMap[r.resource_id] = r.name;
        });

        const formattedRows = rows.map(row => {
            const raw = row.toJSON();
            raw.id = raw.resource_id;
            raw.name = row.name;
            
            if (raw.parent_resource_id && raw.path_ids) {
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

module.exports = new AdminResourceService();
