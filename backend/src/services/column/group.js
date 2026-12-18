'use strict';

const { ColumnGroup } = require('../../models');

class ColumnGroupService {
    /**
     * Returns all column groups as select options.
     * @returns {Promise<Array<{value: string, label: string}>>}
     */
    async getGroupOptions() {
        const groups = await ColumnGroup.findAll({
            attributes: ['group_id', 'group_name'],
            order: [['position', 'ASC'], ['group_name', 'ASC']],
        });
        return groups.map(g => ({ value: String(g.group_id), label: g.group_name }));
    }
}

module.exports = new ColumnGroupService();
