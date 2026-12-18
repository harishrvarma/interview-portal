'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();
    try {
      await queryInterface.sequelize.query(
        `DELETE FROM \`category\` WHERE \`category_name\` LIKE 'Listening Comprehension'`,
        { transaction }
      );

      await queryInterface.sequelize.query(
        `DELETE FROM \`category\` WHERE \`category_type_id\` IN (1, 2)`,
        { transaction }
      );

      await queryInterface.sequelize.query(
        `DELETE FROM \`category_type\` WHERE \`category_type_id\` IN (1, 2)`,
        { transaction }
      );

      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async down(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();
    try {
      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }
};
