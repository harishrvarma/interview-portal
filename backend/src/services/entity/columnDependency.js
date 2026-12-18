'use strict';

const { EntityColumn, EntityColumnDependency, Entity, sequelize } = require('../../models');
const { Op } = require('sequelize');
const { ValidationError } = require('../../utils/errors');
const Helper = require('../../helpers/data');

async function decryptValue(val) {
    if (!val) return val;
    if (typeof val === 'number') return val;
    try {
        const decrypted = await Helper.decryptValue(val);
        const parsed = parseInt(decrypted);
        if (!isNaN(parsed)) return parsed;
    } catch (e) {
        // Fallback to parsing original value as int if it isn't encrypted
    }
    const parsed = parseInt(val);
    if (!isNaN(parsed)) return parsed;
    return val;
}

function hasCycle(adj) {
    const visited = {}; // 0 = unvisited, 1 = visiting, 2 = visited

    function dfs(u) {
        visited[u] = 1;
        const neighbors = adj[u] || [];
        for (const v of neighbors) {
            if (visited[v] === 1) {
                return true;
            }
            if (!visited[v]) {
                if (dfs(v)) return true;
            }
        }
        visited[u] = 2;
        return false;
    }

    for (const node in adj) {
        if (!visited[node]) {
            if (dfs(node)) return true;
        }
    }
    return false;
}

class ColumnDependencyService {
    async getDependencyInfo(selectedChildIdsEncrypted) {
        if (!selectedChildIdsEncrypted || !Array.isArray(selectedChildIdsEncrypted)) {
            throw new ValidationError('Selected columns must be an array.');
        }

        const childIds = [];
        for (const encId of selectedChildIdsEncrypted) {
            const decId = await decryptValue(encId);
            if (decId && !isNaN(decId)) {
                childIds.push(decId);
            }
        }

        if (childIds.length === 0) {
            throw new ValidationError('Invalid or empty selected column IDs.');
        }

        const selectedColumns = await EntityColumn.findAll({
            where: { column_id: childIds },
            include: [{ model: Entity, as: 'entity', attributes: ['entity_name'] }],
            attributes: ['column_id', 'name', 'code', 'entity_id']
        });

        if (selectedColumns.length === 0) {
            throw new ValidationError('No selected columns found in database.');
        }

        const results = [];
        for (const col of selectedColumns) {
            const parentColumns = await EntityColumn.findAll({
                where: {
                    entity_id: col.entity_id,
                    is_enabled: 1,
                    column_id: { [Op.ne]: col.column_id }
                },
                attributes: ['column_id', 'name', 'code'],
                order: [['name', 'ASC']]
            });

            const existingDeps = await EntityColumnDependency.findAll({
                where: {
                    dependent_column_id: col.column_id
                },
                attributes: ['column_id', 'optional']
            });

            results.push({
                column_id: col.column_id,
                name: col.name,
                code: col.code,
                entity_id: col.entity_id,
                entity_name: col.entity?.entity_name || '—',
                parentOptions: parentColumns.map(p => ({
                    value: String(p.column_id),
                    label: `${p.name} (${p.code})`
                })),
                existingDependencies: existingDeps.map(dep => ({
                    parent_id: dep.column_id,
                    optional: dep.optional
                }))
            });
        }

        return results;
    }

    async saveDependencies(payloadDependencies) {
        if (!payloadDependencies || !Array.isArray(payloadDependencies)) {
            throw new ValidationError('Dependencies payload must be an array.');
        }

        const decDependencies = [];
        const childIds = [];

        for (const item of payloadDependencies) {
            const childId = await decryptValue(item.child_id);
            if (!childId || isNaN(childId)) {
                throw new ValidationError('Invalid child column ID.');
            }
            childIds.push(childId);

            const parents = [];
            const parentIdsSet = new Set();

            for (const p of item.parents) {
                const parentId = await decryptValue(p.parent_id);
                if (!parentId || isNaN(parentId)) {
                    throw new ValidationError('Invalid parent column selected.');
                }
                if (childId === parentId) {
                    throw new ValidationError('A column cannot depend on itself.');
                }
                if (parentIdsSet.has(parentId)) {
                    throw new ValidationError('Duplicate parent column selected for a child.');
                }
                parentIdsSet.add(parentId);
                parents.push({
                    parent_id: parentId,
                    optional: p.optional ? 1 : 0
                });
            }

            decDependencies.push({
                child_id: childId,
                parents
            });
        }

        const childColumns = await EntityColumn.findAll({
            where: { column_id: childIds },
            attributes: ['column_id', 'entity_id']
        });

        if (childColumns.length !== childIds.length) {
            throw new ValidationError('One or more selected child columns do not exist.');
        }

        const childToEntityMap = {};
        for (const col of childColumns) {
            childToEntityMap[col.column_id] = col.entity_id;
        }

        const updatesByEntity = {};
        for (const item of decDependencies) {
            const entityId = childToEntityMap[item.child_id];
            if (!updatesByEntity[entityId]) {
                updatesByEntity[entityId] = [];
            }
            updatesByEntity[entityId].push(item);
        }

        for (const entityId of Object.keys(updatesByEntity)) {
            const entityColumns = await EntityColumn.findAll({
                where: { entity_id: entityId },
                attributes: ['column_id']
            });
            const entityColumnIds = entityColumns.map(c => c.column_id);

            const entityChildIds = [];
            for (const item of updatesByEntity[entityId]) {
                entityChildIds.push(item.child_id);
                for (const p of item.parents) {
                    if (!entityColumnIds.includes(p.parent_id)) {
                        throw new ValidationError(`Parent column ID ${p.parent_id} does not belong to the same entity.`);
                    }
                }
            }

            const existingDeps = await EntityColumnDependency.findAll({
                where: {
                    dependent_column_id: { [Op.in]: entityColumnIds }
                },
                attributes: ['column_id', 'dependent_column_id']
            });

            const adj = {};
            for (const colId of entityColumnIds) {
                adj[colId] = [];
            }

            for (const dep of existingDeps) {
                if (!entityChildIds.includes(dep.dependent_column_id)) {
                    adj[dep.column_id].push(dep.dependent_column_id);
                }
            }

            for (const item of updatesByEntity[entityId]) {
                for (const p of item.parents) {
                    adj[p.parent_id].push(item.child_id);
                }
            }

            if (hasCycle(adj)) {
                throw new ValidationError('Circular dependency detected. Saving this mapping would generate a circular flow.');
            }
        }

        await sequelize.transaction(async (t) => {
            await EntityColumnDependency.destroy({
                where: {
                    dependent_column_id: { [Op.in]: childIds }
                },
                transaction: t
            });

            const inserts = [];
            for (const item of decDependencies) {
                for (const p of item.parents) {
                    inserts.push({
                        column_id: p.parent_id,
                        dependent_column_id: item.child_id,
                        optional: p.optional
                    });
                }
            }

            if (inserts.length > 0) {
                await EntityColumnDependency.bulkCreate(inserts, { transaction: t });
            }
        });

        return { success: true };
    }
}

module.exports = new ColumnDependencyService();
