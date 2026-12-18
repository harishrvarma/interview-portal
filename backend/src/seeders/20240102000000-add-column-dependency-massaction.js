'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const now = new Date();

    const [entityRows] = await queryInterface.sequelize.query(
      `SELECT entity_id FROM entity WHERE entity_code = 'column' LIMIT 1`
    );
    if (!entityRows || entityRows.length === 0) {
      throw new Error("Column entity not found in database.");
    }
    const entityId = entityRows[0].entity_id;

    // Check if the mass action already exists
    const [existing] = await queryInterface.sequelize.query(
      `SELECT massaction_id FROM entity_massaction WHERE entity_id = ${entityId} AND action_code = 'add_dependency' LIMIT 1`
    );

    if (!existing || existing.length === 0) {
      await queryInterface.bulkInsert('entity_massaction', [
        {
          entity_id:         entityId,
          action_code:       'add_dependency',
          label:             'Add Dependency',
          api_endpoint:      '/columns/dependency',
          method:            'POST',
          selection_type:    'multiple',
          on_success:        'modal',
          on_success_config: JSON.stringify({
            modal_type: 'dependency_modal',
            props: {
              refresh_on_close: true
            }
          }),
          position:          2.00,
          is_active:         1,
          created_at:        now,
          updated_at:        now,
        },
      ]);
    }
  },

  async down(queryInterface, Sequelize) {
    const [entityRows] = await queryInterface.sequelize.query(
      `SELECT entity_id FROM entity WHERE entity_code = 'column' LIMIT 1`
    );
    if (entityRows && entityRows.length > 0) {
      const entityId = entityRows[0].entity_id;
      await queryInterface.sequelize.query(
        `DELETE FROM entity_massaction WHERE entity_id = ${entityId} AND action_code = 'add_dependency'`
      );
    }
  },
};
