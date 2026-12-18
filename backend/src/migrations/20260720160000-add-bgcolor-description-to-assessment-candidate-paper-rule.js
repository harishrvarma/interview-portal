'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // 1. Add bgcolor and description columns to assessment_candidate_paper_rule table if they don't exist
    const tableDescription = await queryInterface.describeTable('assessment_candidate_paper_rule');

    if (!tableDescription.bgcolor) {
      await queryInterface.addColumn('assessment_candidate_paper_rule', 'bgcolor', {
        type: Sequelize.STRING(20),
        allowNull: true,
        defaultValue: null
      });
    }

    if (!tableDescription.description) {
      await queryInterface.addColumn('assessment_candidate_paper_rule', 'description', {
        type: Sequelize.TEXT,
        allowNull: true,
        defaultValue: null
      });
    }

    // 2. Insert entity_column records for bgcolor and description for entity_id = 54 (assessment_candidate_paper_rule)
    const [existingBgcolor] = await queryInterface.sequelize.query(`
      SELECT column_id FROM entity_column WHERE entity_id = 54 AND code = 'bgcolor';
    `);

    if (!existingBgcolor || existingBgcolor.length === 0) {
      await queryInterface.sequelize.query(`
        INSERT INTO entity_column 
          (entity_id, name, code, description, group_id, filter_component, position, is_default_checked, is_enabled, is_static, alignment, is_sortable, is_filtrable, column_width, created_at, updated_at)
        VALUES 
          (54, 'Background Color', 'bgcolor', 'Rule background badge color', 9, 'color', 9.00, 1, 1, 0, 'Center', 1, 1, 120, NOW(), NOW());
      `);
    }

    const [existingDesc] = await queryInterface.sequelize.query(`
      SELECT column_id FROM entity_column WHERE entity_id = 54 AND code = 'description';
    `);

    if (!existingDesc || existingDesc.length === 0) {
      await queryInterface.sequelize.query(`
        INSERT INTO entity_column 
          (entity_id, name, code, description, group_id, filter_component, position, is_default_checked, is_enabled, is_static, alignment, is_sortable, is_filtrable, column_width, created_at, updated_at)
        VALUES 
          (54, 'Description', 'description', 'Rule description', 9, 'text', 10.00, 1, 1, 0, 'Left', 1, 1, 200, NOW(), NOW());
      `);
    }
  },

  down: async (queryInterface, Sequelize) => {
    // 1. Remove entity_column entries for bgcolor and description
    await queryInterface.sequelize.query(`
      DELETE FROM entity_column WHERE entity_id = 54 AND code IN ('bgcolor', 'description');
    `);

    // 2. Remove columns from assessment_candidate_paper_rule table
    const tableDescription = await queryInterface.describeTable('assessment_candidate_paper_rule');

    if (tableDescription.description) {
      await queryInterface.removeColumn('assessment_candidate_paper_rule', 'description');
    }

    if (tableDescription.bgcolor) {
      await queryInterface.removeColumn('assessment_candidate_paper_rule', 'bgcolor');
    }
  }
};
