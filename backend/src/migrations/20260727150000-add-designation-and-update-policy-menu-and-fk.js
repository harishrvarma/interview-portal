'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();
    try {
      // 1. Add designation_id column to question_policy table
      const policyTableInfo = await queryInterface.describeTable('question_policy');
      if (!policyTableInfo.designation_id) {
        await queryInterface.addColumn('question_policy', 'designation_id', {
          type: Sequelize.INTEGER,
          allowNull: true,
          references: {
            model: 'designation',
            key: 'designation_id'
          },
          onUpdate: 'CASCADE',
          onDelete: 'SET NULL'
        }, { transaction });
      }

      // 2. Add entity_column record for designation_id under question_policy entity
      const [entities] = await queryInterface.sequelize.query(
        `SELECT entity_id FROM entity WHERE entity_code = 'question_policy'`,
        { transaction }
      );

      if (entities.length > 0) {
        const policyEntityId = entities[0].entity_id;
        const [groups] = await queryInterface.sequelize.query(
          `SELECT group_id FROM entity_column_group WHERE entity_id = ${policyEntityId} AND group_code = 'general' LIMIT 1`,
          { transaction }
        );
        const groupId = groups.length > 0 ? groups[0].group_id : null;

        const [existingCols] = await queryInterface.sequelize.query(
          `SELECT column_id FROM entity_column WHERE entity_id = ${policyEntityId} AND code = 'designation_id'`,
          { transaction }
        );

        if (existingCols.length === 0 && groupId) {
          await queryInterface.sequelize.query(
            `INSERT INTO entity_column (group_id, entity_id, code, name, filter_component, ref_code, position, is_default_checked, is_enabled, is_static, alignment, is_sortable, is_filtrable, created_at, updated_at)
             VALUES (${groupId}, ${policyEntityId}, 'designation_id', 'Designation', 'multiselect', 'designation', 2.50, 1, 1, 1, 'Center', 1, 1, NOW(), NOW())`,
            { transaction }
          );
        }
      }

      // 3. Move "Question Policies" Menu Item under "Questions" Folder Menu
      const [questionFolders] = await queryInterface.sequelize.query(
        `SELECT menu_id, path_ids, level_depth FROM menu WHERE title IN ('Questions', 'Question Management', 'Questions & Papers') ORDER BY (title = 'Questions') DESC, (title = 'Question Management') DESC, menu_id ASC LIMIT 1`,
        { transaction }
      );

      if (questionFolders.length > 0) {
        const targetParent = questionFolders[0];
        const [policyMenus] = await queryInterface.sequelize.query(
          `SELECT menu_id FROM menu WHERE route_path = '/admin/question-policies' OR title = 'Question Policies' LIMIT 1`,
          { transaction }
        );

        if (policyMenus.length > 0) {
          const policyMenuId = policyMenus[0].menu_id;
          const newPathIds = `${targetParent.path_ids}/${policyMenuId}`;
          const newLevelDepth = targetParent.level_depth + 1;

          await queryInterface.sequelize.query(
            `UPDATE menu SET parent_id = ${targetParent.menu_id}, path_ids = '${newPathIds}', level_depth = ${newLevelDepth} WHERE menu_id = ${policyMenuId}`,
            { transaction }
          );
        }
      }

      // 4. Update Foreign Key constraint on question_paper (policy_id) to ON DELETE SET NULL
      const [foreignKeys] = await queryInterface.sequelize.query(
        `SELECT CONSTRAINT_NAME 
         FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE 
         WHERE TABLE_SCHEMA = DATABASE() 
           AND TABLE_NAME = 'question_paper' 
           AND COLUMN_NAME = 'policy_id' 
           AND REFERENCED_TABLE_NAME IS NOT NULL`,
        { transaction }
      );

      for (const fk of foreignKeys) {
        await queryInterface.sequelize.query(
          `ALTER TABLE question_paper DROP FOREIGN KEY \`${fk.CONSTRAINT_NAME}\``,
          { transaction }
        );
      }

      await queryInterface.sequelize.query(
        `ALTER TABLE question_paper 
         ADD CONSTRAINT fk_question_paper_question_policy 
         FOREIGN KEY (policy_id) REFERENCES question_policy(policy_id) 
         ON DELETE SET NULL ON UPDATE CASCADE`,
        { transaction }
      );

      // 5. Update entity_column label for 'name' from 'Policy Code' to 'Policy Name'
      if (entities.length > 0) {
        const policyEntityId = entities[0].entity_id;
        await queryInterface.sequelize.query(
          `UPDATE entity_column SET name = 'Policy Name' WHERE entity_id = ${policyEntityId} AND code = 'name'`,
          { transaction }
        );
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
      // Remove designation_id from question_policy
      const policyTableInfo = await queryInterface.describeTable('question_policy');
      if (policyTableInfo.designation_id) {
        await queryInterface.removeColumn('question_policy', 'designation_id', { transaction });
      }

      // Remove entity_column record for designation_id
      const [entities] = await queryInterface.sequelize.query(
        `SELECT entity_id FROM entity WHERE entity_code = 'question_policy'`,
        { transaction }
      );
      if (entities.length > 0) {
        const policyEntityId = entities[0].entity_id;
        await queryInterface.sequelize.query(
          `DELETE FROM entity_column WHERE entity_id = ${policyEntityId} AND code = 'designation_id'`,
          { transaction }
        );
      }

      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }
};
