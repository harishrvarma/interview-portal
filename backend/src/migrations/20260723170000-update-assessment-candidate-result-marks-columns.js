'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const transaction = await queryInterface.sequelize.transaction();
    try {
      const [entities] = await queryInterface.sequelize.query(
        `SELECT entity_id FROM entity WHERE entity_code = 'assessment_candidate_result'`,
        { transaction }
      );
      const entityId = entities[0]?.entity_id || 59;

      const [groups] = await queryInterface.sequelize.query(
        `SELECT group_id FROM entity_column_group WHERE entity_id = :entityId AND group_code = 'marks'`,
        { replacements: { entityId }, transaction }
      );
      const groupId = groups[0]?.group_id || 81;

      // 1. Update label of 'obtained_marks' column from 'Obtained Marks' to 'Correct Marks'
      await queryInterface.sequelize.query(
        `UPDATE entity_column SET name = 'Correct Marks' WHERE entity_id = :entityId AND code = 'obtained_marks'`,
        { replacements: { entityId }, transaction }
      );

      // 2. Insert or update 'final_marks' column record in entity_column table
      const [existingCols] = await queryInterface.sequelize.query(
        `SELECT column_id FROM entity_column WHERE entity_id = :entityId AND code = 'final_marks'`,
        { replacements: { entityId }, transaction }
      );

      if (existingCols.length === 0) {
        await queryInterface.sequelize.query(
          `INSERT INTO entity_column (
            entity_id, name, code, description, group_id, filter_component, position,
            is_default_checked, is_enabled, is_static, alignment, ref_code, created_at, updated_at, column_width, is_sortable, is_filtrable
          ) VALUES (
            :entityId, 'Final Marks', 'final_marks', 'Final Marks (Correct Marks - Negative Marks)', :groupId, NULL, 10.50,
            1, 1, 1, 'Center', NULL, NOW(), NOW(), 96, 1, 1
          )`,
          { replacements: { entityId, groupId }, transaction }
        );
      } else {
        await queryInterface.sequelize.query(
          `UPDATE entity_column SET name = 'Final Marks', position = 10.50, group_id = :groupId, is_enabled = 1, is_default_checked = 1 WHERE entity_id = :entityId AND code = 'final_marks'`,
          { replacements: { entityId, groupId }, transaction }
        );
      }

      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  down: async (queryInterface, Sequelize) => {
    const transaction = await queryInterface.sequelize.transaction();
    try {
      const [entities] = await queryInterface.sequelize.query(
        `SELECT entity_id FROM entity WHERE entity_code = 'assessment_candidate_result'`,
        { transaction }
      );
      const entityId = entities[0]?.entity_id || 59;

      await queryInterface.sequelize.query(
        `UPDATE entity_column SET name = 'Obtained Marks' WHERE entity_id = :entityId AND code = 'obtained_marks'`,
        { replacements: { entityId }, transaction }
      );

      await queryInterface.sequelize.query(
        `DELETE FROM entity_column WHERE entity_id = :entityId AND code = 'final_marks'`,
        { replacements: { entityId }, transaction }
      );

      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }
};
