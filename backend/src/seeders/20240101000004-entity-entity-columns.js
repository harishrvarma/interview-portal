'use strict';

module.exports = {
  async up(queryInterface) {
    const now = new Date();

    // ── 1. entity record ──────────────────────────────────────
    await queryInterface.bulkInsert('entity', [{
      entity_code:            'entity',
      entity_name:            'Entity',
      default_sort_field:     'entity_id',
      default_sort_direction: 'DESC',
      status:                 1,
      created_at:             now,
      updated_at:             now,
    }]);

    const [[entityRow]] = await queryInterface.sequelize.query(
      `SELECT entity_id FROM entity WHERE entity_code = 'entity' LIMIT 1`
    );
    const entityId = entityRow.entity_id;

    const [[group]] = await queryInterface.sequelize.query(
      `SELECT group_id FROM column_group WHERE group_code = 'general' LIMIT 1`
    );
    const groupId = group.group_id;

    // ── 2. entity_columns for entity ─────────────────────────
    await queryInterface.bulkInsert('entity_columns', [
      { entity_id: entityId, name: 'ID',                     code: 'entity_id',              group_id: groupId, filter_component: 'number_range', description: 'Entity ID',               position: 1.00, is_default_checked: 1, is_enabled: 1, created_at: now, updated_at: now },
      { entity_id: entityId, name: 'Entity Code',            code: 'entity_code',            group_id: groupId, filter_component: 'text',         description: 'Entity Code',             position: 2.00, is_default_checked: 1, is_enabled: 1, created_at: now, updated_at: now },
      { entity_id: entityId, name: 'Entity Name',            code: 'entity_name',            group_id: groupId, filter_component: 'multiselect',  description: 'Entity Name',             position: 3.00, is_default_checked: 1, is_enabled: 1, created_at: now, updated_at: now },
      { entity_id: entityId, name: 'Default Sort Field',     code: 'default_sort_field',     group_id: groupId, filter_component: 'text',         description: 'Default Sort Field',      position: 4.00, is_default_checked: 1, is_enabled: 1, created_at: now, updated_at: now },
      { entity_id: entityId, name: 'Default Sort Direction', code: 'default_sort_direction', group_id: groupId, filter_component: 'multiselect',  description: 'Default Sort Direction',  position: 5.00, is_default_checked: 1, is_enabled: 1, created_at: now, updated_at: now },
      { entity_id: entityId, name: 'Status',                 code: 'status',                 group_id: groupId, filter_component: 'multiselect',  description: 'Status',                  position: 6.00, is_default_checked: 1, is_enabled: 1, created_at: now, updated_at: now },
    ]);

    // ── 3. entity_view ────────────────────────────────────────
    await queryInterface.bulkInsert('entity_view', [{
      entity_id:   entityId,
      view_code:   'entity_form',
      label:       'Entity Form',
      render_mode: 'page',
      position:    1.00,
      is_active:   1,
      created_at:  now,
      updated_at:  now,
    }]);

    const [[viewRow]] = await queryInterface.sequelize.query(
      `SELECT view_id FROM entity_view WHERE entity_id = ${entityId} AND view_code = 'entity_form' LIMIT 1`
    );

    await queryInterface.bulkInsert('entity_view_tab', [{
      view_id:        viewRow.view_id,
      tab_code:       'entity_info',
      label:          'Entity Info',
      component_name: 'EntityInfoTab',
      position:       1.00,
      is_default:     1,
      is_active:      1,
      created_at:     now,
      updated_at:     now,
    }]);
  },

  async down(queryInterface) {
    const [[entityRow]] = await queryInterface.sequelize.query(
      `SELECT entity_id FROM entity WHERE entity_code = 'entity' LIMIT 1`
    );
    if (entityRow) {
      await queryInterface.bulkDelete('entity_columns', { entity_id: entityRow.entity_id }, {});
    }
    await queryInterface.bulkDelete('entity_view_tab', { tab_code: 'entity_info' }, {});
    await queryInterface.bulkDelete('entity_view', { view_code: 'entity_form' }, {});
    await queryInterface.bulkDelete('entity', { entity_code: 'entity' }, {});
  },
};
