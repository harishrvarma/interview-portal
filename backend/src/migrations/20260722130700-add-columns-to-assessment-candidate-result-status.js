'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const tableInfo = await queryInterface.describeTable('assessment_candidate_result_status');

    if (!tableInfo.position) {
      await queryInterface.addColumn('assessment_candidate_result_status', 'position', {
        type: Sequelize.DECIMAL(5, 2),
        allowNull: false,
        defaultValue: 0.00
      });
    }

    if (!tableInfo.is_editable) {
      await queryInterface.addColumn('assessment_candidate_result_status', 'is_editable', {
        type: Sequelize.TINYINT(1),
        allowNull: false,
        defaultValue: 1
      });
    }

    if (!tableInfo.is_selectable) {
      await queryInterface.addColumn('assessment_candidate_result_status', 'is_selectable', {
        type: Sequelize.TINYINT(1),
        allowNull: false,
        defaultValue: 1
      });
    }

    if (!tableInfo.is_deletable) {
      await queryInterface.addColumn('assessment_candidate_result_status', 'is_deletable', {
        type: Sequelize.TINYINT(1),
        allowNull: false,
        defaultValue: 1
      });
    }

    if (!tableInfo.is_default) {
      await queryInterface.addColumn('assessment_candidate_result_status', 'is_default', {
        type: Sequelize.TINYINT(1),
        allowNull: false,
        defaultValue: 0
      });
    }

    if (!tableInfo.updated_at) {
      await queryInterface.addColumn('assessment_candidate_result_status', 'updated_at', {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP')
      });
    }

    // Seed entity_column records for entity_id: 71 (assessment_candidate_result_status)
    const now = new Date();
    const newColumns = [
      {
        entity_id: 71,
        name: 'Next Status IDs',
        code: 'next_status_ids',
        description: 'Next Statuses Allowed',
        group_id: 91,
        filter_component: 'text',
        position: 5,
        is_default_checked: 1,
        is_enabled: 1,
        is_static: 0,
        alignment: 'Left',
        is_sortable: 1,
        is_filtrable: 1,
        created_at: now,
        updated_at: now
      },
      {
        entity_id: 71,
        name: 'Position',
        code: 'position',
        description: 'Position order index',
        group_id: 91,
        filter_component: 'number_range',
        position: 6,
        is_default_checked: 1,
        is_enabled: 1,
        is_static: 0,
        alignment: 'Left',
        is_sortable: 1,
        is_filtrable: 1,
        created_at: now,
        updated_at: now
      },
      {
        entity_id: 71,
        name: 'Is Editable',
        code: 'is_editable',
        description: 'Is Editable Flag',
        group_id: 91,
        filter_component: 'multiselect',
        position: 7,
        is_default_checked: 1,
        is_enabled: 1,
        is_static: 1,
        alignment: 'Left',
        ref_code: 'boolean_status',
        is_sortable: 1,
        is_filtrable: 1,
        created_at: now,
        updated_at: now
      },
      {
        entity_id: 71,
        name: 'Is Selectable',
        code: 'is_selectable',
        description: 'Is Selectable Flag',
        group_id: 91,
        filter_component: 'multiselect',
        position: 8,
        is_default_checked: 1,
        is_enabled: 1,
        is_static: 1,
        alignment: 'Left',
        ref_code: 'boolean_status',
        is_sortable: 1,
        is_filtrable: 1,
        created_at: now,
        updated_at: now
      },
      {
        entity_id: 71,
        name: 'Is Deletable',
        code: 'is_deletable',
        description: 'Is Deletable Flag',
        group_id: 91,
        filter_component: 'multiselect',
        position: 9,
        is_default_checked: 1,
        is_enabled: 1,
        is_static: 1,
        alignment: 'Left',
        ref_code: 'boolean_status',
        is_sortable: 1,
        is_filtrable: 1,
        created_at: now,
        updated_at: now
      },
      {
        entity_id: 71,
        name: 'Is Default',
        code: 'is_default',
        description: 'Is Default Status Flag',
        group_id: 91,
        filter_component: 'multiselect',
        position: 10,
        is_default_checked: 1,
        is_enabled: 1,
        is_static: 0,
        alignment: 'Left',
        ref_code: 'boolean_status',
        is_sortable: 1,
        is_filtrable: 1,
        created_at: now,
        updated_at: now
      },
      {
        entity_id: 71,
        name: 'Updated At',
        code: 'updated_at',
        description: 'Last Updated Date',
        group_id: 91,
        filter_component: 'date_range',
        position: 11,
        is_default_checked: 0,
        is_enabled: 1,
        is_static: 0,
        alignment: 'Left',
        is_sortable: 1,
        is_filtrable: 1,
        created_at: now,
        updated_at: now
      }
    ];

    for (const col of newColumns) {
      const [existing] = await queryInterface.sequelize.query(
        `SELECT column_id FROM entity_column WHERE entity_id = 71 AND code = '${col.code}'`
      );
      if (!existing || existing.length === 0) {
        await queryInterface.bulkInsert('entity_column', [col]);
      }
    }
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn('assessment_candidate_result_status', 'position');
    await queryInterface.removeColumn('assessment_candidate_result_status', 'is_editable');
    await queryInterface.removeColumn('assessment_candidate_result_status', 'is_selectable');
    await queryInterface.removeColumn('assessment_candidate_result_status', 'is_deletable');
    await queryInterface.removeColumn('assessment_candidate_result_status', 'is_default');
    await queryInterface.removeColumn('assessment_candidate_result_status', 'updated_at');
    await queryInterface.sequelize.query(
      `DELETE FROM entity_column WHERE entity_id = 71 AND code IN ('next_status_ids', 'position', 'is_editable', 'is_selectable', 'is_deletable', 'is_default', 'updated_at')`
    );
  }
};
