'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const tableInfo = await queryInterface.describeTable('assessment_candidate_result');

    if (!tableInfo.status_id) {
      await queryInterface.addColumn('assessment_candidate_result', 'status_id', {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 1,
        references: {
          model: 'assessment_candidate_result_status',
          key: 'status_id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT'
      });
    } else {
      // Find foreign key constraints on status_id in assessment_candidate_result
      const [fks] = await queryInterface.sequelize.query(`
        SELECT CONSTRAINT_NAME 
        FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE 
        WHERE TABLE_SCHEMA = DATABASE() 
          AND TABLE_NAME = 'assessment_candidate_result' 
          AND COLUMN_NAME = 'status_id' 
          AND REFERENCED_TABLE_NAME IS NOT NULL
      `);

      for (const fk of fks) {
        await queryInterface.sequelize.query(
          `ALTER TABLE assessment_candidate_result DROP FOREIGN KEY \`${fk.CONSTRAINT_NAME}\``
        );
      }

      // Update any existing NULL status_id values to 1
      await queryInterface.sequelize.query(
        `UPDATE assessment_candidate_result SET status_id = 1 WHERE status_id IS NULL OR status_id = 0`
      );

      // Alter column to enforce NOT NULL and default 1
      await queryInterface.sequelize.query(
        `ALTER TABLE assessment_candidate_result MODIFY status_id INT NOT NULL DEFAULT 1`
      );

      // Re-add foreign key constraint with RESTRICT
      try {
        await queryInterface.sequelize.query(`
          ALTER TABLE assessment_candidate_result 
          ADD CONSTRAINT fk_assessment_candidate_result_status_id 
          FOREIGN KEY (status_id) REFERENCES assessment_candidate_result_status(status_id) 
          ON UPDATE CASCADE ON DELETE RESTRICT
        `);
      } catch (err) {
        // FK may already exist
      }
    }

    // Seed entity_column record for status_id under entity_id: 59 (assessment_candidate_result)
    const now = new Date();
    const [existingCol] = await queryInterface.sequelize.query(
      `SELECT column_id FROM entity_column WHERE entity_id = 59 AND code = 'status_id'`
    );

    if (!existingCol || existingCol.length === 0) {
      await queryInterface.bulkInsert('entity_column', [
        {
          entity_id: 59,
          name: 'Result Status',
          code: 'status_id',
          description: 'Result Status',
          group_id: 59,
          filter_component: 'multiselect',
          position: 15,
          is_default_checked: 1,
          is_enabled: 1,
          is_static: 0,
          alignment: 'Left',
          ref_code: 'assessment_candidate_result_status',
          is_sortable: 1,
          is_filtrable: 1,
          created_at: now,
          updated_at: now
        }
      ]);
    }
  },

  async down(queryInterface, Sequelize) {
    const tableInfo = await queryInterface.describeTable('assessment_candidate_result');
    if (tableInfo.status_id) {
      await queryInterface.sequelize.query(
        `ALTER TABLE assessment_candidate_result MODIFY status_id INT NULL`
      );
    }
  }
};
