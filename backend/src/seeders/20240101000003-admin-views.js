'use strict';

module.exports = {
  async up(queryInterface) {
    const now = new Date();

    const [entityRows] = await queryInterface.sequelize.query(
      `SELECT entity_id FROM entity WHERE entity_code = 'admin' LIMIT 1`
    );
    const entityId = entityRows[0].entity_id;

    await queryInterface.bulkInsert('entity_view', [
      {
        entity_id:   entityId,
        view_code:   'admin_form',
        label:       'Admin Form',
        render_mode: 'page',
        position:    1.00,
        is_active:   1,
        created_at:  now,
        updated_at:  now,
      },
    ]);

    const [viewRows] = await queryInterface.sequelize.query(
      `SELECT view_id FROM entity_view WHERE entity_id = ${entityId} AND view_code = 'admin_form' LIMIT 1`
    );
    const viewId = viewRows[0].view_id;

    await queryInterface.bulkInsert('entity_view_tab', [
      {
        view_id:        viewId,
        tab_code:       'admin_info',
        label:          'Admin Info',
        component_name: 'AdminInfoTab',
        position:       1.00,
        is_default:     1,
        is_active:      1,
        created_at:     now,
        updated_at:     now,
      }
    ]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('entity_view_tab', null, {});
    await queryInterface.bulkDelete('entity_view', null, {});
  },
};
