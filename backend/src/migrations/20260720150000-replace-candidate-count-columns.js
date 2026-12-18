'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // 1. Delete old registered_candidates and draft_candidates entity_column records for Drive entity (entity_id = 26)
    await queryInterface.sequelize.query(`
      DELETE FROM entity_column 
      WHERE entity_id = 26 AND code IN ('registered_candidates', 'draft_candidates');
    `);

    // 2. Insert new unified Candidates entity_column record if not exists
    const [existingCol] = await queryInterface.sequelize.query(`
      SELECT column_id FROM entity_column WHERE entity_id = 26 AND code = 'candidates';
    `);

    if (!existingCol || existingCol.length === 0) {
      await queryInterface.sequelize.query(`
        INSERT INTO entity_column 
          (entity_id, name, code, description, group_id, filter_component, position, is_default_checked, is_enabled, is_static, alignment, is_sortable, is_filtrable, column_width, created_at, updated_at)
        VALUES 
          (26, 'Candidates', 'candidates', 'Count of all candidates', 7, NULL, 15.00, 1, 1, 1, 'Center', 1, 1, 100, NOW(), NOW());
      `);
    }
  },

  down: async (queryInterface, Sequelize) => {
    // Remove Candidates column
    await queryInterface.sequelize.query(`
      DELETE FROM entity_column WHERE entity_id = 26 AND code = 'candidates';
    `);

    // Restore registered_candidates and draft_candidates columns
    await queryInterface.sequelize.query(`
      INSERT INTO entity_column 
        (entity_id, name, code, description, group_id, filter_component, position, is_default_checked, is_enabled, is_static, alignment, is_sortable, is_filtrable, column_width, created_at, updated_at)
      VALUES 
        (26, 'Candidate (REGISTERED)', 'registered_candidates', 'Count of registered candidates', 7, NULL, 15.00, 1, 1, 1, 'Center', 1, 1, 111, NOW(), NOW()),
        (26, 'Candidate (DRAFT)', 'draft_candidates', 'Count of draft candidates', 7, NULL, 16.00, 1, 1, 1, 'Center', 1, 1, 108, NOW(), NOW());
    `);
  }
};
