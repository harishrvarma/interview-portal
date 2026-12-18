'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();
    try {
      // 1. Update 'xobin' to 'Xobin'
      await queryInterface.sequelize.query(
        `UPDATE question_source SET name = 'Xobin', update_at = NOW() WHERE LOWER(name) = 'xobin'`,
        { transaction }
      );

      // 2. Delete where question_source.name = 'Manually Added'
      await queryInterface.sequelize.query(
        `DELETE FROM question_source WHERE name = 'Manually Added'`,
        { transaction }
      );

      // 3. Update 'manual' to 'Manual' and add note = 'Will be used for manually added questions'
      await queryInterface.sequelize.query(
        `UPDATE question_source SET name = 'Manual', note = 'Will be used for manually added questions', update_at = NOW() WHERE LOWER(name) = 'manual'`,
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
      // Revert 'Manual' to 'manual' and clear note
      await queryInterface.sequelize.query(
        `UPDATE question_source SET name = 'manual', note = NULL, update_at = NOW() WHERE name = 'Manual'`,
        { transaction }
      );

      // Revert 'Xobin' to 'xobin'
      await queryInterface.sequelize.query(
        `UPDATE question_source SET name = 'xobin', update_at = NOW() WHERE name = 'Xobin'`,
        { transaction }
      );

      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }
};
