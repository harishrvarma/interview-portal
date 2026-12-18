'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // 1. Add is_default column to assessment_status
    await queryInterface.addColumn('assessment_status', 'is_default', {
      type: Sequelize.TINYINT(1),
      allowNull: false,
      defaultValue: 0,
      after: 'is_deletable'
    });

    // 2. Set is_default = 1 for the Draft status (status_id = 1 or status_code = 'DRAFT')
    await queryInterface.sequelize.query(`
      UPDATE assessment_status 
      SET is_default = 1 
      WHERE status_id = 1 OR status_code = 'DRAFT';
    `);

    // 3. Add column metadata in entity_column table for Drive Statuses (entity_id = 38)
    const [existingCol] = await queryInterface.sequelize.query(`
      SELECT column_id FROM entity_column WHERE entity_id = 38 AND code = 'is_default';
    `);

    if (!existingCol || existingCol.length === 0) {
      await queryInterface.sequelize.query(`
        INSERT INTO entity_column 
          (entity_id, name, code, description, group_id, filter_component, position, is_default_checked, is_enabled, is_static, alignment, is_sortable, is_filtrable, created_at, updated_at)
        VALUES 
          (38, 'Is Default', 'is_default', 'Is Default Status', 16, 'multiselect', 11.00, 1, 1, 0, 'Left', 1, 1, NOW(), NOW());
      `);
    }
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.sequelize.query(`
      DELETE FROM entity_column WHERE entity_id = 38 AND code = 'is_default';
    `);
    await queryInterface.removeColumn('assessment_status', 'is_default');
  }
};
