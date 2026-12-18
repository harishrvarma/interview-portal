'use strict';

module.exports = {
  async up(queryInterface) {
    const now = new Date();

    await queryInterface.bulkInsert('entity', [{
      entity_code:            'table_field',
      entity_name:            'Table Field',
      default_sort_field:     'field_id',
      default_sort_direction: 'DESC',
      status:                 1,
      created_at:             now,
      updated_at:             now,
    }]);

    const [[entityRow]] = await queryInterface.sequelize.query(
      `SELECT entity_id FROM entity WHERE entity_code = 'table_field' LIMIT 1`
    );
    const entityId = entityRow.entity_id;

    const [[group]] = await queryInterface.sequelize.query(
      `SELECT group_id FROM column_group WHERE group_code = 'general' LIMIT 1`
    );
    const groupId = group.group_id;

    await queryInterface.bulkInsert('entity_column', [
      { entity_id: entityId, name: 'ID',           code: 'field_id',        group_id: groupId, filter_component: 'number_range', description: 'Field ID',      position: 1.00, is_default_checked: 1, is_enabled: 1, created_at: now, updated_at: now },
      { entity_id: entityId, name: 'Ref Code',     code: 'ref_code',        group_id: groupId, filter_component: 'text',         description: 'Reference Code',position: 2.00, is_default_checked: 1, is_enabled: 1, created_at: now, updated_at: now },
      { entity_id: entityId, name: 'Table Name',   code: 'table_name',      group_id: groupId, filter_component: 'text',         description: 'Table Name',    position: 3.00, is_default_checked: 1, is_enabled: 1, created_at: now, updated_at: now },
      { entity_id: entityId, name: 'Field Label',  code: 'field_label',     group_id: groupId, filter_component: 'text',         description: 'Field Label',   position: 4.00, is_default_checked: 1, is_enabled: 1, created_at: now, updated_at: now },
      { entity_id: entityId, name: 'Field Name',   code: 'field_name',      group_id: groupId, filter_component: 'text',         description: 'Field Name',    position: 5.00, is_default_checked: 1, is_enabled: 1, created_at: now, updated_at: now },
      { entity_id: entityId, name: 'Data Type',    code: 'data_type',       group_id: groupId, filter_component: 'text',         description: 'Data Type',     position: 6.00, is_default_checked: 1, is_enabled: 1, created_at: now, updated_at: now },
      { entity_id: entityId, name: 'Configurable', code: 'is_configurable', group_id: groupId, filter_component: 'multiselect',  description: 'Configurable',  position: 7.00, is_default_checked: 1, is_enabled: 1, created_at: now, updated_at: now },
      { entity_id: entityId, name: 'Active',       code: 'is_active',       group_id: groupId, filter_component: 'multiselect',  description: 'Active Status', position: 8.00, is_default_checked: 1, is_enabled: 1, created_at: now, updated_at: now },
    ]);

    await queryInterface.bulkInsert('entity_view', [{
      entity_id:   entityId,
      view_code:   'table_field_form',
      label:       'Table Field Form',
      render_mode: 'page',
      position:    1.00,
      is_active:   1,
      created_at:  now,
      updated_at:  now,
    }]);

    const [[viewRow]] = await queryInterface.sequelize.query(
      `SELECT view_id FROM entity_view WHERE entity_id = ${entityId} AND view_code = 'table_field_form' LIMIT 1`
    );

    await queryInterface.bulkInsert('entity_view_tab', [
      {
        view_id:        viewRow.view_id,
        tab_code:       'field_info',
        label:          'Field Info',
        component_name: 'FieldInfoTab',
        position:       1.00,
        is_default:     1,
        is_active:      1,
        created_at:     now,
        updated_at:     now,
      },
      {
        view_id:        viewRow.view_id,
        tab_code:       'field_options',
        label:          'Field Options',
        component_name: 'FieldOptionsTab',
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
      `SELECT entity_id FROM entity WHERE entity_code = 'table_field' LIMIT 1`
    );
    if (!entityRow) return;

    await queryInterface.bulkDelete('entity_column', { entity_id: entityRow.entity_id }, {});

    const [viewRows] = await queryInterface.sequelize.query(
      `SELECT view_id FROM entity_view WHERE entity_id = ${entityRow.entity_id}`
    );
    if (viewRows.length) {
      const viewIds = viewRows.map(r => r.view_id);
      await queryInterface.bulkDelete('entity_view_tab', { view_id: viewIds }, {});
    }

    await queryInterface.bulkDelete('entity_view', { entity_id: entityRow.entity_id }, {});
    await queryInterface.bulkDelete('entity', { entity_code: 'table_field' }, {});
  },
};
