'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();
    try {
      const recordsToInsert = [
        { name: 'manual', primary_key: null },
        { name: 'xobin', primary_key: 'qid' }
      ];

      for (const record of recordsToInsert) {
        const [existing] = await queryInterface.sequelize.query(
          `SELECT source_id FROM question_source WHERE name = :name`,
          {
            replacements: { name: record.name },
            type: Sequelize.QueryTypes.SELECT,
            transaction
          }
        );

        if (!existing) {
          await queryInterface.bulkInsert(
            'question_source',
            [{
              name: record.name,
              primary_key: record.primary_key,
              created_at: new Date(),
              update_at: new Date()
            }],
            { transaction }
          );
        }
      }

      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async down(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();
    try {
      await queryInterface.sequelize.query(
        `DELETE FROM question_source WHERE name IN ('manual', 'xobin')`,
        { transaction }
      );
      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }
};
