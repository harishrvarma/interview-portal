'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. Create question_source table if it does not exist
    const hasSourceTable = await queryInterface.showAllTables().then(tables => tables.includes('question_source'));
    if (!hasSourceTable) {
      await queryInterface.createTable('question_source', {
        source_id: {
          type: Sequelize.INTEGER,
          primaryKey: true,
          autoIncrement: true,
          allowNull: false
        },
        name: {
          type: Sequelize.STRING(255),
          allowNull: false
        },
        url: {
          type: Sequelize.STRING(500),
          allowNull: true,
          defaultValue: null
        },
        primary_key: {
          type: Sequelize.STRING(255),
          allowNull: true,
          defaultValue: null
        },
        note: {
          type: Sequelize.TEXT,
          allowNull: true
        },
        created_at: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
        },
        update_at: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP')
        }
      });
    }

    // 2. Add columns source_id and source_primary_id to question table
    const questionTable = await queryInterface.describeTable('question');
    if (!questionTable.source_id) {
      await queryInterface.addColumn('question', 'source_id', {
        type: Sequelize.INTEGER,
        allowNull: true,
        defaultValue: null,
        references: {
          model: 'question_source',
          key: 'source_id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL'
      });
    }
    if (!questionTable.source_primary_id) {
      await queryInterface.addColumn('question', 'source_primary_id', {
        type: Sequelize.STRING(255),
        allowNull: true,
        defaultValue: null
      });
    }

    // 3. Seed entity table record for question_source (entity_code: 'question_source')
    let [entities] = await queryInterface.sequelize.query(
      "SELECT entity_id FROM entity WHERE entity_code = 'question_source'"
    );
    let sourceEntityId;
    if (entities.length === 0) {
      const [insertResult] = await queryInterface.sequelize.query(
        "INSERT INTO entity (entity_code, entity_name, default_sort_field, default_sort_direction, status, created_at, updated_at) VALUES ('question_source', 'Question Source', 'source_id', 'DESC', 1, NOW(), NOW())"
      );
      sourceEntityId = insertResult;
    } else {
      sourceEntityId = entities[0].entity_id;
    }

    // Fetch confirmed entity_id if insertResult was ID or check query
    const [fetchedEntities] = await queryInterface.sequelize.query(
      "SELECT entity_id FROM entity WHERE entity_code = 'question_source'"
    );
    if (fetchedEntities.length > 0) {
      sourceEntityId = fetchedEntities[0].entity_id;
    }

    // 3.1 Seed entity_view and entity_view_tab for question_source
    const [views] = await queryInterface.sequelize.query(
      `SELECT view_id FROM entity_view WHERE entity_id = ${sourceEntityId} AND view_code = 'question_source_form'`
    );
    let viewId;
    if (views.length === 0) {
      await queryInterface.sequelize.query(
        `INSERT INTO entity_view (entity_id, view_code, label, render_mode, position, is_active, created_at, updated_at) VALUES (${sourceEntityId}, 'question_source_form', 'Question Source Form', 'page', 1.00, 1, NOW(), NOW())`
      );
      const [fetchedViews] = await queryInterface.sequelize.query(
        `SELECT view_id FROM entity_view WHERE entity_id = ${sourceEntityId} AND view_code = 'question_source_form'`
      );
      viewId = fetchedViews[0].view_id;
    } else {
      viewId = views[0].view_id;
    }

    const [tabs] = await queryInterface.sequelize.query(
      `SELECT tab_id FROM entity_view_tab WHERE view_id = ${viewId} AND tab_code = 'question_source_info'`
    );
    if (tabs.length === 0) {
      await queryInterface.sequelize.query(
        `INSERT INTO entity_view_tab (view_id, tab_code, label, component_name, position, is_default, is_active, created_at, updated_at) VALUES (${viewId}, 'question_source_info', 'General Info', 'QuestionSourceInfoTab', 1.00, 1, 1, NOW(), NOW())`
      );
    }

    // 4. Seed entity_column_group table record for question_source
    let [groups] = await queryInterface.sequelize.query(
      `SELECT group_id FROM entity_column_group WHERE entity_id = ${sourceEntityId} AND group_code = 'general'`
    );
    let sourceGroupId;
    if (groups.length === 0) {
      await queryInterface.sequelize.query(
        `INSERT INTO entity_column_group (entity_id, group_name, group_code, position, created_at, updated_at) VALUES (${sourceEntityId}, 'General', 'general', 1.00, NOW(), NOW())`
      );
      const [fetchedGroups] = await queryInterface.sequelize.query(
        `SELECT group_id FROM entity_column_group WHERE entity_id = ${sourceEntityId} AND group_code = 'general'`
      );
      sourceGroupId = fetchedGroups[0].group_id;
    } else {
      sourceGroupId = groups[0].group_id;
    }

    // 5. Seed entity_column table records for question_source
    const columnsToSeed = [
      { code: 'source_id', name: 'ID', description: 'Primary Key', pos: 1, type: 'number_range' },
      { code: 'name', name: 'Name', description: 'Source Name', pos: 2, type: 'text' },
      { code: 'url', name: 'URL', description: 'Source URL', pos: 3, type: 'text' },
      { code: 'primary_key', name: 'Primary Key', description: 'Primary Key Mapping', pos: 4, type: 'text' },
      { code: 'note', name: 'Note', description: 'Note/Description', pos: 5, type: 'text' },
      { code: 'created_at', name: 'Created At', description: 'Creation Timestamp', pos: 6, type: 'date_range' }
    ];

    for (const col of columnsToSeed) {
      const [existingCol] = await queryInterface.sequelize.query(
        `SELECT column_id FROM entity_column WHERE entity_id = ${sourceEntityId} AND code = '${col.code}'`
      );
      if (existingCol.length === 0) {
        await queryInterface.sequelize.query(
          `INSERT INTO entity_column (entity_id, name, code, description, group_id, filter_component, position, is_default_checked, is_enabled, is_static, alignment, created_at, updated_at, column_width, is_sortable, is_filtrable) VALUES (${sourceEntityId}, '${col.name}', '${col.code}', '${col.description}', ${sourceGroupId}, '${col.type}', ${col.pos}, 1, 1, 1, 'Left', NOW(), NOW(), 120, 1, 1)`
        );
      }
    }

    // 6. Seed entity_column for question entity (entity_id: 29) for source_id and source_primary_id
    const questionColsToSeed = [
      { code: 'source_id', name: 'Source', description: 'Question Source Reference', pos: 11, type: 'select' },
      { code: 'source_primary_id', name: 'Source Primary ID', description: 'External Source Primary Key ID', pos: 12, type: 'text' }
    ];

    for (const col of questionColsToSeed) {
      const [existingCol] = await queryInterface.sequelize.query(
        `SELECT column_id FROM entity_column WHERE entity_id = 29 AND code = '${col.code}'`
      );
      if (existingCol.length === 0) {
        await queryInterface.sequelize.query(
          `INSERT INTO entity_column (entity_id, name, code, description, group_id, filter_component, position, is_default_checked, is_enabled, is_static, alignment, created_at, updated_at, column_width, is_sortable, is_filtrable) VALUES (29, '${col.name}', '${col.code}', '${col.description}', 38, '${col.type}', ${col.pos}, 1, 1, 1, 'Left', NOW(), NOW(), 120, 1, 1)`
        );
      }
    }

    // 7. Seed Admin Navigation Menu Item
    const [menus] = await queryInterface.sequelize.query(
      "SELECT menu_id FROM menu WHERE route_path = '/admin/question-sources'"
    );
    if (menus.length === 0) {
      const [parentMenu] = await queryInterface.sequelize.query(
        "SELECT menu_id, path_ids, level_depth FROM menu WHERE title = 'Question' AND menu_type = 'FOLDER'"
      );
      let parentId = null;
      let parentPath = '';
      let levelDepth = 0;
      if (parentMenu.length > 0) {
        parentId = parentMenu[0].menu_id;
        parentPath = parentMenu[0].path_ids || String(parentId);
        levelDepth = (parentMenu[0].level_depth || 0) + 1;
      }
      await queryInterface.sequelize.query(
        `INSERT INTO menu (parent_id, title, menu_type, route_path, icon_class, position, is_active, level_depth, created_at, updated_at) VALUES (${parentId ? parentId : 'NULL'}, 'Question Sources', 'LINK', '/admin/question-sources', 'database', 3.00, 1, ${levelDepth}, NOW(), NOW())`
      );
      const [newMenu] = await queryInterface.sequelize.query(
        "SELECT menu_id FROM menu WHERE route_path = '/admin/question-sources'"
      );
      if (newMenu.length > 0) {
        const id = newMenu[0].menu_id;
        const pathIds = parentId ? `${parentPath}/${id}` : String(id);
        await queryInterface.sequelize.query(`UPDATE menu SET path_ids = '${pathIds}' WHERE menu_id = ${id}`);
      }
    }
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.sequelize.query("DELETE FROM menu WHERE route_path = '/admin/question-sources'");
    await queryInterface.sequelize.query("DELETE FROM entity_column WHERE entity_id = 29 AND code IN ('source_id', 'source_primary_id')");
    
    const [fetchedEntities] = await queryInterface.sequelize.query(
      "SELECT entity_id FROM entity WHERE entity_code = 'question_source'"
    );
    if (fetchedEntities.length > 0) {
      const sourceEntityId = fetchedEntities[0].entity_id;
      const [fetchedViews] = await queryInterface.sequelize.query(
        `SELECT view_id FROM entity_view WHERE entity_id = ${sourceEntityId}`
      );
      for (const v of fetchedViews) {
        await queryInterface.sequelize.query(`DELETE FROM entity_view_tab WHERE view_id = ${v.view_id}`);
      }
      await queryInterface.sequelize.query(`DELETE FROM entity_view WHERE entity_id = ${sourceEntityId}`);
      await queryInterface.sequelize.query(`DELETE FROM entity_column WHERE entity_id = ${sourceEntityId}`);
      await queryInterface.sequelize.query(`DELETE FROM entity_column_group WHERE entity_id = ${sourceEntityId}`);
      await queryInterface.sequelize.query(`DELETE FROM entity WHERE entity_id = ${sourceEntityId}`);
    }

    const questionTable = await queryInterface.describeTable('question');
    if (questionTable.source_id) {
      await queryInterface.removeColumn('question', 'source_id');
    }
    if (questionTable.source_primary_id) {
      await queryInterface.removeColumn('question', 'source_primary_id');
    }

    const hasSourceTable = await queryInterface.showAllTables().then(tables => tables.includes('question_source'));
    if (hasSourceTable) {
      await queryInterface.dropTable('question_source');
    }
  }
};
