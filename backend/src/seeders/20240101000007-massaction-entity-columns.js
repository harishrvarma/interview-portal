'use strict';

module.exports = {
  async up(queryInterface) {
    const now = new Date();

    // ── 1. entity record ──────────────────────────────────────
    await queryInterface.bulkInsert('entity', [{
      entity_code:            'massaction',
      entity_name:            'Mass Action',
      default_sort_field:     'massaction_id',
      default_sort_direction: 'DESC',
      status:                 1,
      created_at:             now,
      updated_at:             now,
    }]);

    const [[entityRow]] = await queryInterface.sequelize.query(
      `SELECT entity_id FROM entity WHERE entity_code = 'massaction' LIMIT 1`
    );
    const entityId = entityRow.entity_id;

    const [[group]] = await queryInterface.sequelize.query(
      `SELECT group_id FROM column_group WHERE group_code = 'general' LIMIT 1`
    );
    const groupId = group.group_id;

    // ── 2. entity_column for massaction entity ───────────────
    await queryInterface.bulkInsert('entity_column', [
      // Massaction level columns
      { entity_id: entityId, name: 'ID',               code: 'massaction_id',    group_id: groupId, filter_component: 'number_range', description: 'Massaction ID',       position: 1.00,  is_default_checked: 1, is_enabled: 1, created_at: now, updated_at: now },
      { entity_id: entityId, name: 'Entity',           code: 'entity_name',      group_id: groupId, filter_component: 'multiselect',  description: 'Entity Name',        position: 2.00,  is_default_checked: 1, is_enabled: 1, created_at: now, updated_at: now },
      { entity_id: entityId, name: 'Action Code',      code: 'action_code',      group_id: groupId, filter_component: 'text',         description: 'Action Code',        position: 3.00,  is_default_checked: 1, is_enabled: 1, created_at: now, updated_at: now },
      { entity_id: entityId, name: 'Label',            code: 'label',            group_id: groupId, filter_component: 'text',         description: 'Label',              position: 4.00,  is_default_checked: 1, is_enabled: 1, created_at: now, updated_at: now },
      { entity_id: entityId, name: 'API Endpoint',     code: 'api_endpoint',     group_id: groupId, filter_component: 'text',         description: 'API Endpoint',       position: 5.00,  is_default_checked: 1, is_enabled: 1, created_at: now, updated_at: now },
      { entity_id: entityId, name: 'Method',           code: 'method',           group_id: groupId, filter_component: 'multiselect',  description: 'HTTP Method',        position: 6.00,  is_default_checked: 1, is_enabled: 1, created_at: now, updated_at: now },
      { entity_id: entityId, name: 'Selection Type',   code: 'selection_type',   group_id: groupId, filter_component: 'multiselect',  description: 'Selection Type',     position: 7.00,  is_default_checked: 1, is_enabled: 1, created_at: now, updated_at: now },
      { entity_id: entityId, name: 'On Success',       code: 'on_success',       group_id: groupId, filter_component: 'multiselect',  description: 'On Success Action',  position: 8.00,  is_default_checked: 1, is_enabled: 1, created_at: now, updated_at: now },
      { entity_id: entityId, name: 'Position',         code: 'position',         group_id: groupId, filter_component: 'number_range', description: 'Position',           position: 9.00,  is_default_checked: 1, is_enabled: 1, created_at: now, updated_at: now },
      { entity_id: entityId, name: 'Active',           code: 'is_active',        group_id: groupId, filter_component: 'multiselect',  description: 'Is Active',          position: 10.00, is_default_checked: 1, is_enabled: 1, created_at: now, updated_at: now },
      // Field level columns
      { entity_id: entityId, name: 'Field Name',       code: 'field_name',       group_id: groupId, filter_component: 'text',         description: 'Field Name',         position: 11.00, is_default_checked: 1, is_enabled: 1, created_at: now, updated_at: now },
      { entity_id: entityId, name: 'Field Label',      code: 'field_label',      group_id: groupId, filter_component: 'text',         description: 'Field Label',        position: 12.00, is_default_checked: 1, is_enabled: 1, created_at: now, updated_at: now },
      { entity_id: entityId, name: 'Field Type',       code: 'field_type',       group_id: groupId, filter_component: 'multiselect',  description: 'Field Type',         position: 13.00, is_default_checked: 0, is_enabled: 1, created_at: now, updated_at: now },
      { entity_id: entityId, name: 'Field Required',   code: 'is_required',      group_id: groupId, filter_component: 'multiselect',  description: 'Is Required',        position: 14.00, is_default_checked: 0, is_enabled: 1, created_at: now, updated_at: now },
      { entity_id: entityId, name: 'Source Type',      code: 'source_type',      group_id: groupId, filter_component: 'multiselect',  description: 'Source Type',        position: 15.00, is_default_checked: 0, is_enabled: 1, created_at: now, updated_at: now },
      // Option level columns
      { entity_id: entityId, name: 'Option Label',     code: 'option_label',     group_id: groupId, filter_component: 'text',         description: 'Option Label',       position: 16.00, is_default_checked: 0, is_enabled: 1, created_at: now, updated_at: now },
      { entity_id: entityId, name: 'Option Value',     code: 'option_value',     group_id: groupId, filter_component: 'text',         description: 'Option Value',       position: 17.00, is_default_checked: 0, is_enabled: 1, created_at: now, updated_at: now },
    ]);

    // ── 3. entity_view ────────────────────────────────────────
    await queryInterface.bulkInsert('entity_view', [{
      entity_id:   entityId,
      view_code:   'massaction_form',
      label:       'Mass Action Form',
      render_mode: 'page',
      position:    1.00,
      is_active:   1,
      created_at:  now,
      updated_at:  now,
    }]);

    const [[viewRow]] = await queryInterface.sequelize.query(
      `SELECT view_id FROM entity_view WHERE entity_id = ${entityId} AND view_code = 'massaction_form' LIMIT 1`
    );

    // ── 4. entity_view_tab ───────────────────────────────────
    await queryInterface.bulkInsert('entity_view_tab', [
      {
        view_id:        viewRow.view_id,
        tab_code:       'massaction_info',
        label:          'Mass Action Info',
        component_name: 'MassactionInfoTab',
        position:       1.00,
        is_default:     1,
        is_active:      1,
        created_at:     now,
        updated_at:     now,
      },
      {
        view_id:        viewRow.view_id,
        tab_code:       'massaction_fields',
        label:          'Mass Action Fields',
        component_name: 'MassactionFieldsTab',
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
      `SELECT entity_id FROM entity WHERE entity_code = 'massaction' LIMIT 1`
    );
    if (entityRow) {
      await queryInterface.bulkDelete('entity_column', { entity_id: entityRow.entity_id }, {});
    }
    await queryInterface.bulkDelete('entity_view_tab', { tab_code: 'massaction_info' }, {});
    await queryInterface.bulkDelete('entity_view_tab', { tab_code: 'massaction_fields' }, {});
    await queryInterface.bulkDelete('entity_view', { view_code: 'massaction_form' }, {});
    await queryInterface.bulkDelete('entity', { entity_code: 'massaction' }, {});
  },
};
