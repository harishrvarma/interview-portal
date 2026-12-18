'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. Add code column to question_paper table if it doesn't exist
    const tableInfo = await queryInterface.describeTable('question_paper');
    if (!tableInfo.code) {
      await queryInterface.addColumn('question_paper', 'code', {
        type: Sequelize.STRING(100),
        allowNull: true,
        after: 'paper_id'
      });

      // 2. Backfill code for existing question_paper records
      const [records] = await queryInterface.sequelize.query(
        `SELECT paper_id FROM question_paper WHERE code IS NULL OR code = ''`
      );

      for (const rec of records) {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');
        const seconds = String(now.getSeconds()).padStart(2, '0');
        const rand = String(Math.floor(100 + Math.random() * 900));
        const generatedCode = `QPR${year}${month}${day}${hours}${minutes}${seconds}${rand}`;

        await queryInterface.sequelize.query(
          `UPDATE question_paper SET code = :code WHERE paper_id = :id`,
          {
            replacements: { code: generatedCode, id: rec.paper_id }
          }
        );
      }
    }

    // 3. Register 'code' column in entity_column for question_paper entity
    const [entities] = await queryInterface.sequelize.query(
      `SELECT entity_id FROM entity WHERE entity_code = 'question_paper' LIMIT 1`
    );

    if (entities && entities.length > 0) {
      const entityId = entities[0].entity_id;

      const [existingCol] = await queryInterface.sequelize.query(
        `SELECT column_id FROM entity_column WHERE entity_id = :entityId AND code = 'code' LIMIT 1`,
        { replacements: { entityId } }
      );

      if (!existingCol || existingCol.length === 0) {
        // Find default group_id for this entity
        const [groups] = await queryInterface.sequelize.query(
          `SELECT group_id FROM entity_column_group WHERE entity_id = :entityId LIMIT 1`,
          { replacements: { entityId } }
        );
        const groupId = groups && groups.length > 0 ? groups[0].group_id : null;

        await queryInterface.sequelize.query(
          `INSERT INTO entity_column 
            (entity_id, name, code, description, group_id, filter_component, position, is_default_checked, is_enabled, is_static, alignment, is_sortable, is_filtrable, created_at, updated_at)
           VALUES 
            (:entityId, 'Paper Code', 'code', 'Paper Code', :groupId, 'text', 1.5, 1, 1, 1, 'Left', 1, 1, NOW(), NOW())`,
          {
            replacements: { entityId, groupId }
          }
        );
      }
    }
  },

  async down(queryInterface, Sequelize) {
    const tableInfo = await queryInterface.describeTable('question_paper');
    if (tableInfo.code) {
      await queryInterface.removeColumn('question_paper', 'code');
    }

    const [entities] = await queryInterface.sequelize.query(
      `SELECT entity_id FROM entity WHERE entity_code = 'question_paper' LIMIT 1`
    );

    if (entities && entities.length > 0) {
      const entityId = entities[0].entity_id;
      await queryInterface.sequelize.query(
        `DELETE FROM entity_column WHERE entity_id = :entityId AND code = 'code'`,
        { replacements: { entityId } }
      );
    }
  }
};
