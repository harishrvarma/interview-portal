'use strict';

module.exports = {
  async up(queryInterface) {
    const now = new Date();

    const [entityRows] = await queryInterface.sequelize.query(
      `SELECT entity_id FROM entity WHERE entity_code = 'admin' LIMIT 1`
    );
    const entityId = entityRows[0].entity_id;

    await queryInterface.bulkInsert('entity_massaction', [
      {
        entity_id:         entityId,
        action_code:       'update_status',
        label:             'Update Status',
        api_endpoint:      '/admin/update-status',
        method:            'POST',
        selection_type:    'multiple',
        on_success:        'refresh_grid',
        on_success_config: null,
        position:          1.00,
        is_active:         1,
        created_at:        now,
        updated_at:        now,
      },
    ]);

    const [maRows] = await queryInterface.sequelize.query(
      `SELECT massaction_id FROM entity_massaction WHERE entity_id = ${entityId} AND action_code = 'update_status' LIMIT 1`
    );
    const massactionId = maRows[0].massaction_id;

    await queryInterface.bulkInsert('entity_massaction_fields', [
      {
        massaction_id:    massactionId,
        parent_field_id:  null,
        parent_option_id: null,
        field_name:       'status',
        label:            'Status',
        field_type:       'select',
        placeholder:      'Select status',
        is_required:      1,
        source_type:      'static',
        option_api:       null,
        position:         1.00,
        created_at:       now,
        updated_at:       now,
      },
    ]);

    const [fieldRows] = await queryInterface.sequelize.query(
      `SELECT field_id FROM entity_massaction_field WHERE massaction_id = ${massactionId} AND field_name = 'status' LIMIT 1`
    );
    const fieldId = fieldRows[0].field_id;

    await queryInterface.bulkInsert('entity_massaction_field_option', [
      { field_id: fieldId, option_label: 'Active',   option_value: '1', position: 1.00, created_at: now, updated_at: now },
      { field_id: fieldId, option_label: 'Inactive', option_value: '0', position: 2.00, created_at: now, updated_at: now },
    ]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('entity_massaction_field_option', null, {});
    await queryInterface.bulkDelete('entity_massaction_field', null, {});
    await queryInterface.bulkDelete('entity_massaction', null, {});
  },
};
