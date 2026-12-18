'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const transaction = await queryInterface.sequelize.transaction();
    try {
      // 1. Update filter_component for source_id in entity_column of question entity
      await queryInterface.sequelize.query(
        `UPDATE entity_column 
         SET filter_component = 'multiselect' 
         WHERE code = 'source_id' AND entity_id = (SELECT entity_id FROM entity WHERE entity_code = 'question')`,
        { transaction }
      );

      // 2. Update filter_component for name in entity_column of question_source entity
      await queryInterface.sequelize.query(
        `UPDATE entity_column 
         SET filter_component = 'multiselect' 
         WHERE code = 'name' AND entity_id = (SELECT entity_id FROM entity WHERE entity_code = 'question_source')`,
        { transaction }
      );

      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  down: async (queryInterface, Sequelize) => {
    const transaction = await queryInterface.sequelize.transaction();
    try {
      // 1. Restore filter_component to select
      await queryInterface.sequelize.query(
        `UPDATE entity_column 
         SET filter_component = 'select' 
         WHERE code = 'source_id' AND entity_id = (SELECT entity_id FROM entity WHERE entity_code = 'question')`,
        { transaction }
      );

      // 2. Restore filter_component to text
      await queryInterface.sequelize.query(
        `UPDATE entity_column 
         SET filter_component = 'text' 
         WHERE code = 'name' AND entity_id = (SELECT entity_id FROM entity WHERE entity_code = 'question_source')`,
        { transaction }
      );

      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }
};
