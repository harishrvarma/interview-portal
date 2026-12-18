'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const [existingMins] = await queryInterface.sequelize.query(
      "SELECT column_id FROM entity_column WHERE entity_id = 52 AND code = 'paper_duration_minutes'"
    );

    if (existingMins.length === 0) {
      await queryInterface.bulkInsert('entity_column', [{
        entity_id: 52,
        name: 'Paper Minutes',
        code: 'paper_duration_minutes',
        description: 'Question paper duration in minutes',
        group_id: 14,
        filter_component: null,
        position: 3.10,
        is_default_checked: 1,
        is_enabled: 1,
        is_static: 1,
        alignment: 'Center',
        ref_code: null,
        created_at: new Date(),
        updated_at: new Date(),
        column_width: 110,
        is_sortable: 0,
        is_filtrable: 0
      }]);
    }

    const [existingMarks] = await queryInterface.sequelize.query(
      "SELECT column_id FROM entity_column WHERE entity_id = 52 AND code = 'paper_total_marks'"
    );

    if (existingMarks.length === 0) {
      await queryInterface.bulkInsert('entity_column', [{
        entity_id: 52,
        name: 'Total Marks',
        code: 'paper_total_marks',
        description: 'Question paper total marks',
        group_id: 14,
        filter_component: null,
        position: 3.20,
        is_default_checked: 1,
        is_enabled: 1,
        is_static: 1,
        alignment: 'Center',
        ref_code: null,
        created_at: new Date(),
        updated_at: new Date(),
        column_width: 100,
        is_sortable: 0,
        is_filtrable: 0
      }]);
    }
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(
      "DELETE FROM entity_column WHERE entity_id = 52 AND code IN ('paper_duration_minutes', 'paper_total_marks')"
    );
  }
};
