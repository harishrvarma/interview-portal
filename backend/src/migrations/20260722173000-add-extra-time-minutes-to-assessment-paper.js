'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const tableInfo = await queryInterface.describeTable('assessment_paper');
    if (!tableInfo.extra_time_minutes) {
      await queryInterface.addColumn('assessment_paper', 'extra_time_minutes', {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0
      });
    }

    await queryInterface.sequelize.query(
      "DELETE FROM entity_column WHERE entity_id = 29 AND code = 'extra_time_minutes'"
    );

    const [columns] = await queryInterface.sequelize.query(
      "SELECT column_id FROM entity_column WHERE entity_id = 52 AND code = 'extra_time_minutes'"
    );

    if (columns.length === 0) {
      await queryInterface.bulkInsert('entity_column', [{
        entity_id: 52,
        name: 'Extra Time',
        code: 'extra_time_minutes',
        description: 'Extra time added in minutes',
        group_id: 14,
        filter_component: null,
        position: 11,
        is_default_checked: 1,
        is_enabled: 1,
        is_static: 1,
        alignment: 'Center',
        ref_code: null,
        created_at: new Date(),
        updated_at: new Date(),
        column_width: 100,
        is_sortable: 1,
        is_filtrable: 0
      }]);
    }
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(
      "DELETE FROM entity_column WHERE entity_id = 52 AND code = 'extra_time_minutes'"
    );

    const tableInfo = await queryInterface.describeTable('assessment_paper');
    if (tableInfo.extra_time_minutes) {
      await queryInterface.removeColumn('assessment_paper', 'extra_time_minutes');
    }
  }
};
