'use strict';

const { sendResponse }    = require('../../helpers/response');
const { ValidationError } = require('../../utils/errors');
const Helper              = require('../../helpers/data');
const columnGroupService   = require('../../services/entity/columnGroup');

class EntityColumnGroupController {

    // ── Form options ──────────────────────────────────────────
    async getOptions(req, res, next) {
        try {
            const data = await columnGroupService.getFormOptions();
            return sendResponse(res, { success: true, message: 'Options fetched successfully', data });
        } catch (error) { next(error); }
    }

    // ── Grid list ─────────────────────────────────────────────
    async getGroups(req, res, next) {
        try {
            const { page, limit, sort_by, sort_dir } = req.query;

            const data = await columnGroupService.get({
                filters:  req.body,
                page:     parseInt(page)  || 1,
                limit:    parseInt(limit) || 10,
                sort_by:  sort_by  || 'group_id',
                sort_dir: sort_dir || 'DESC',
            });
            return sendResponse(res, { success: true, message: 'Column groups fetched successfully', data });
        } catch (error) { next(error); }
    }

    // ── Single group for edit ────────────────────────────────
    async getGroup(req, res, next) {
        try {
            const { gid } = req.query;
            if (!gid) throw new ValidationError('Group ID is required.');

            const groupId = parseInt(await Helper.decryptValue(gid));
            if (isNaN(groupId)) throw new ValidationError('Invalid group id.');

            const data = await columnGroupService.getGroupById(groupId);
            if (!data) throw new ValidationError('Group not found.');

            const formOptions = await columnGroupService.getFormOptions();
            return sendResponse(res, { success: true, message: 'Group fetched successfully', data: { group: data, ...formOptions } });
        } catch (error) { next(error); }
    }

    // ── Create ────────────────────────────────────────────────
    async createGroup(req, res, next) {
        try {
            const group = await columnGroupService.create(req.body);
            return sendResponse(res, { success: true, message: 'Group created successfully', data: { group } });
        } catch (error) { next(error); }
    }

    // ── Update ────────────────────────────────────────────────
    async updateGroup(req, res, next) {
        try {
            const { gid } = req.query;
            if (!gid) throw new ValidationError('Group ID is required.');

            const groupId = parseInt(await Helper.decryptValue(gid));
            if (isNaN(groupId)) throw new ValidationError('Invalid group id.');

            await columnGroupService.update(groupId, req.body);
            return sendResponse(res, { success: true, message: 'Group updated successfully' });
        } catch (error) { next(error); }
    }

    // ── Delete ────────────────────────────────────────────────
    async deleteGroup(req, res, next) {
        try {
            const groupId = parseInt(await Helper.decryptValue(req.params.id));
            if (isNaN(groupId)) throw new ValidationError('Invalid group id.');

            await columnGroupService.delete(groupId);
            return sendResponse(res, { success: true, message: 'Group deleted successfully' });
        } catch (error) { next(error); }
    }

    // ── Map columns to group ──────────────────────────────────
    async mapColumns(req, res, next) {
        try {
            const { group_id, entity_id, column_ids } = req.body;
            
            if (!group_id) throw new ValidationError('Group ID is required.');
            if (!entity_id) throw new ValidationError('Entity ID is required.');
            if (!Array.isArray(column_ids)) throw new ValidationError('Column IDs must be an array.');

            const groupId = parseInt(group_id);
            const entityId = parseInt(entity_id);
            const columnIds = column_ids.map(Number);

            if (isNaN(groupId)) throw new ValidationError('Invalid group id.');
            if (isNaN(entityId)) throw new ValidationError('Invalid entity id.');

            await columnGroupService.mapColumns(groupId, entityId, columnIds);
            return sendResponse(res, { success: true, message: 'Columns mapped successfully' });
        } catch (error) { next(error); }
    }

    // ── Get columns for a group (for map-columns tab) ─────────
    async getGroupColumns(req, res, next) {
        try {
            const { gid } = req.query;
            if (!gid) throw new ValidationError('Group ID is required.');

            const groupId = parseInt(await Helper.decryptValue(gid));
            if (isNaN(groupId)) throw new ValidationError('Invalid group id.');

            const columns = await columnGroupService.getGroupColumns(groupId);
            return sendResponse(res, {
                success: true,
                message: 'Columns fetched successfully',
                data: { group_id: groupId, columns }
            });
        } catch (error) { next(error); }
    }

    // ── Update multiple group positions ─────────────────────
    async updatePositions(req, res, next) {
        try {
            const { positions } = req.body;
            if (!Array.isArray(positions)) throw new ValidationError('Positions must be an array.');

            await columnGroupService.updatePositions(positions);
            return sendResponse(res, { success: true, message: 'Column group positions updated successfully.' });
        } catch (error) { next(error); }
    }
}

module.exports = new EntityColumnGroupController();
