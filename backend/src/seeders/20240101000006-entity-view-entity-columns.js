'use strict';

module.exports = {
  async up(queryInterface) {
    const now = new Date();

    // ── 1. entity record ──────────────────────────────────────
    await queryInterface.bulkInsert('entity', [{
      entity_code:            'entity_view',
      entity_name:            'Entity View',
      default_sort_field:     'view_id',
      default_sort_direction: 'DESC',
      status:                 1,
      created_at:             now,
      updated_at:             now,
    }]);

    const [[entityRow]] = await queryInterface.sequelize.query(
      `SELECT entity_id FROM entity WHERE entity_code = 'entity_view' LIMIT 1`
    );
    const entityId = entityRow.entity_id;

    const [[group]] = await queryInterface.sequelize.query(
      `SELECT group_id FROM column_group WHERE group_code = 'general' LIMIT 1`
    );
    const groupId = group.group_id;

    // ── 2. entity_column ─────────────────────────────────────
    await queryInterface.bulkInsert('entity_column', [
      { entity_id: entityId, name: 'ID',             code: 'view_id',        group_id: groupId, filter_component: 'number_range', description: 'View ID',          position: 1.00,  is_default_checked: 1, is_enabled: 1, created_at: now, updated_at: now },
      { entity_id: entityId, name: 'Entity Name',    code: 'entity_name',    group_id: groupId, filter_component: 'multiselect',  description: 'Entity Name',      position: 2.00,  is_default_checked: 1, is_enabled: 1, created_at: now, updated_at: now },
      { entity_id: entityId, name: 'View Code',      code: 'view_code',      group_id: groupId, filter_component: 'text',         description: 'View Code',        position: 3.00,  is_default_checked: 1, is_enabled: 1, created_at: now, updated_at: now },
      { entity_id: entityId, name: 'Label',          code: 'label',          group_id: groupId, filter_component: 'text',         description: 'View Label',       position: 4.00,  is_default_checked: 1, is_enabled: 1, created_at: now, updated_at: now },
      { entity_id: entityId, name: 'Render Mode',    code: 'render_mode',    group_id: groupId, filter_component: 'multiselect',  description: 'Render Mode',      position: 5.00,  is_default_checked: 1, is_enabled: 1, created_at: now, updated_at: now },
      { entity_id: entityId, name: 'View Status',    code: 'is_active',      group_id: groupId, filter_component: 'multiselect',  description: 'View Status',      position: 6.00,  is_default_checked: 1, is_enabled: 1, created_at: now, updated_at: now },
      { entity_id: entityId, name: 'Tab Code',       code: 'tab_code',       group_id: groupId, filter_component: 'text',         description: 'Tab Code',         position: 7.00,  is_default_checked: 1, is_enabled: 1, created_at: now, updated_at: now },
      { entity_id: entityId, name: 'Tab Label',      code: 'tab_label',      group_id: groupId, filter_component: 'text',         description: 'Tab Label',        position: 8.00,  is_default_checked: 1, is_enabled: 1, created_at: now, updated_at: now },
      { entity_id: entityId, name: 'Component Name', code: 'component_name', group_id: groupId, filter_component: 'text',         description: 'Component Name',   position: 9.00,  is_default_checked: 1, is_enabled: 1, created_at: now, updated_at: now },
      { entity_id: entityId, name: 'Tab Position',   code: 'tab_position',   group_id: groupId, filter_component: 'number_range', description: 'Tab Position',     position: 10.00, is_default_checked: 1, is_enabled: 1, created_at: now, updated_at: now },
      { entity_id: entityId, name: 'Is Default',     code: 'is_default',     group_id: groupId, filter_component: 'multiselect',  description: 'Is Default Tab',   position: 11.00, is_default_checked: 1, is_enabled: 1, created_at: now, updated_at: now },
      { entity_id: entityId, name: 'Status',         code: 'tab_is_active',  group_id: groupId, filter_component: 'multiselect',  description: 'Tab Status',       position: 12.00, is_default_checked: 1, is_enabled: 1, created_at: now, updated_at: now },
    ]);

    // ── 3. entity_view ────────────────────────────────────────
    await queryInterface.bulkInsert('entity_view', [{
      entity_id:   entityId,
      view_code:   'entity_view_form',
      label:       'Entity View Form',
      render_mode: 'page',
      position:    1.00,
      is_active:   1,
      created_at:  now,
      updated_at:  now,
    }]);

    const [[viewRow]] = await queryInterface.sequelize.query(
      `SELECT view_id FROM entity_view WHERE entity_id = ${entityId} AND view_code = 'entity_view_form' LIMIT 1`
    );

    // ── 4. entity_view_tab ───────────────────────────────────
    // ── 4. entity_view_tab ───────────────────────────────────
    await queryInterface.bulkInsert('entity_view_tab', [
      {
        view_id:        viewRow.view_id,
        tab_code:       'entity_view_info',
        label:          'View Info',
        component_name: 'EntityViewInfoTab',
        position:       1.00,
        is_default:     1,
        is_active:      1,
        created_at:     now,
        updated_at:     now,
      },
      {
        view_id:        viewRow.view_id,
        tab_code:       'entity_view_tab',
        label:          'View Tabs',
        component_name: 'EntityViewTabsTab',
        position:       2.00,
        is_default:     0,
        is_active:      1,
        created_at:     now,
        updated_at:     now,
      },
    ]);

  },

  async down(queryInterface) {
    const [[entityRow]] = await queryInterface.sequelize.query(
      `SELECT entity_id FROM entity WHERE entity_code = 'entity_view' LIMIT 1`
    );
    if (entityRow) {
      await queryInterface.bulkDelete('entity_column', { entity_id: entityRow.entity_id }, {});
      const [viewRows] = await queryInterface.sequelize.query(
        `SELECT view_id FROM entity_view WHERE entity_id = ${entityRow.entity_id}`
      );
      if (viewRows.length) {
        const viewIds = viewRows.map(r => r.view_id);
        await queryInterface.bulkDelete('entity_view_tab', { view_id: viewIds }, {});
      }
      await queryInterface.bulkDelete('entity_view', { entity_id: entityRow.entity_id }, {});
    }
    await queryInterface.bulkDelete('entity', { entity_code: 'entity_view' }, {});
  },
};
