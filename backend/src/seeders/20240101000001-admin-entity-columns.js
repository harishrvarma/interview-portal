'use strict';

module.exports = {
  async up(queryInterface) {
    const now = new Date();

    // ── 1. entity ───────────────────────────────────────────
    await queryInterface.bulkInsert('entity', [{
      entity_code:            'admin',
      entity_name:            'Admin',
      default_sort_field:     'id',
      default_sort_direction: 'DESC',
      status:                 1,
      created_at:             now,
      updated_at:             now,
    }]);

    const [[adminEntity]] = await queryInterface.sequelize.query(
      `SELECT entity_id FROM entity WHERE entity_code = 'admin' LIMIT 1`
    );
    const entityId = adminEntity.entity_id;

    // ── 2. column_groups ──────────────────────────────────────
    await queryInterface.bulkInsert('column_groups', [{
      group_name: 'General',
      group_code: 'general',
      position: 1.00,
      created_at: now,
      updated_at: now,
    }]);

    const [[group]] = await queryInterface.sequelize.query(
      `SELECT group_id FROM column_groups WHERE group_code = 'general' LIMIT 1`
    );
    const groupId = group.group_id;

    // ── 3. entity_columns for admin ───────────────────────────
    await queryInterface.bulkInsert('entity_columns', [
      { entity_id: entityId, name: 'ID',             code: 'id',              group_id: groupId, filter_component: 'number_range', description: 'ID',              position: 1.00, is_default_checked: 1, is_enabled: 1, created_at: now, updated_at: now },
      { entity_id: entityId, name: 'First Name',     code: 'first_name',      group_id: groupId, filter_component: 'text',         description: 'First Name',      position: 2.00, is_default_checked: 1, is_enabled: 1, created_at: now, updated_at: now },
      { entity_id: entityId, name: 'Last Name',      code: 'last_name',       group_id: groupId, filter_component: 'text',         description: 'Last Name',       position: 3.00, is_default_checked: 1, is_enabled: 1, created_at: now, updated_at: now },
      { entity_id: entityId, name: 'Email',          code: 'email',           group_id: groupId, filter_component: 'text',         description: 'Email',           position: 4.00, is_default_checked: 1, is_enabled: 1, created_at: now, updated_at: now },
      { entity_id: entityId, name: 'Role',           code: 'role_id',         group_id: groupId, filter_component: 'multiselect',  description: 'Role',            position: 5.00, is_default_checked: 1, is_enabled: 1, created_at: now, updated_at: now },
      { entity_id: entityId, name: 'Status',         code: 'status',          group_id: groupId, filter_component: 'multiselect',  description: 'Status',          position: 6.00, is_default_checked: 1, is_enabled: 1, created_at: now, updated_at: now },
      { entity_id: entityId, name: 'Last Login',     code: 'last_login_date', group_id: groupId, filter_component: 'date_range',   description: 'Last Login Date', position: 7.00, is_default_checked: 1, is_enabled: 1, created_at: now, updated_at: now },
    ]);
  },

  async down(queryInterface) {
    const [[adminEntity]] = await queryInterface.sequelize.query(
      `SELECT entity_id FROM entity WHERE entity_code = 'admin' LIMIT 1`
    );
    if (adminEntity) {
      await queryInterface.bulkDelete('entity_columns', { entity_id: adminEntity.entity_id }, {});
    }
    await queryInterface.bulkDelete('column_groups', { group_code: 'general' }, {});
    await queryInterface.bulkDelete('entity', { entity_code: 'admin' }, {});
  },
};
