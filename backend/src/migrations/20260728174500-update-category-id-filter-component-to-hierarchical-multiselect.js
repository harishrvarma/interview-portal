'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(`
      UPDATE entity_column 
      SET filter_component = 'hierarchical_multiselect' 
      WHERE code = 'category_id'
    `);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(`
      UPDATE entity_column 
      SET filter_component = 'multiselect' 
      WHERE code = 'category_id'
    `);
  }
};
