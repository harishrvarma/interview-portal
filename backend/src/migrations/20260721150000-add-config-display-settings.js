'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // 1. Find General folder ID
    const [generalFolders] = await queryInterface.sequelize.query(`
      SELECT config_id FROM config WHERE config_key = 'general_settings' OR label = 'General' LIMIT 1;
    `);

    let generalId = 11;
    if (generalFolders && generalFolders.length > 0) {
      generalId = generalFolders[0].config_id;
    }

    // 2. Check if Config link already exists
    const [existingLinks] = await queryInterface.sequelize.query(`
      SELECT config_id FROM config WHERE config_key = 'config_display_settings';
    `);

    let configLinkId;
    if (existingLinks && existingLinks.length > 0) {
      configLinkId = existingLinks[0].config_id;
    } else {
      const [linkResult] = await queryInterface.sequelize.query(`
        INSERT INTO config 
          (parent_id, config_key, label, value, config_type, icon, description, position, created_at, updated_at)
        VALUES 
          (${generalId}, 'config_display_settings', 'Config', NULL, 'LINK', 'Settings', NULL, 2.00, NOW(), NOW());
      `);
      configLinkId = linkResult;
    }

    // 3. Check if config section already exists
    const [existingSections] = await queryInterface.sequelize.query(`
      SELECT config_id FROM config WHERE config_key = 'config_display_section';
    `);

    let configSectionId;
    if (existingSections && existingSections.length > 0) {
      configSectionId = existingSections[0].config_id;
    } else {
      const [secResult] = await queryInterface.sequelize.query(`
        INSERT INTO config 
          (parent_id, config_key, label, value, config_type, icon, description, position, created_at, updated_at)
        VALUES 
          (${configLinkId}, 'config_display_section', 'config', NULL, 'SECTION', 'Settings', NULL, 1.00, NOW(), NOW());
      `);
      configSectionId = secResult;
    }

    // 4. Check if config field already exists
    const [existingFields] = await queryInterface.sequelize.query(`
      SELECT config_field_id FROM config_field WHERE config_key = 'show_config_action_icons';
    `);

    let configFieldId;
    if (existingFields && existingFields.length > 0) {
      configFieldId = existingFields[0].config_field_id;
    } else {
      const [fieldResult] = await queryInterface.sequelize.query(`
        INSERT INTO config_field 
          (config_id, config_key, label, value, default_value, description, input_type, is_required, position, created_at, updated_at)
        VALUES 
          (${configSectionId}, 'show_config_action_icons', 'Show / Hide Add / Edit Icons on Config', '1', '1', 'Control the visibility of Add and Edit action icons across the configuration tree.', 'SELECT', 1, 1.00, NOW(), NOW());
      `);
      configFieldId = fieldResult;

      // 5. Add options (Yes = 1, No = 0)
      await queryInterface.sequelize.query(`
        INSERT INTO config_field_option 
          (config_field_id, label, value, position, created_at, updated_at)
        VALUES 
          (${configFieldId}, 'Yes', '1', 1.00, NOW(), NOW()),
          (${configFieldId}, 'No', '0', 2.00, NOW(), NOW());
      `);
    }
  },

  down: async (queryInterface, Sequelize) => {
    // Delete options & field
    const [fields] = await queryInterface.sequelize.query(`
      SELECT config_field_id FROM config_field WHERE config_key = 'show_config_action_icons';
    `);
    if (fields && fields.length > 0) {
      const fieldId = fields[0].config_field_id;
      await queryInterface.sequelize.query(`DELETE FROM config_field_option WHERE config_field_id = ${fieldId};`);
      await queryInterface.sequelize.query(`DELETE FROM config_field WHERE config_field_id = ${fieldId};`);
    }

    // Delete section & link
    await queryInterface.sequelize.query(`DELETE FROM config WHERE config_key = 'config_display_section';`);
    await queryInterface.sequelize.query(`DELETE FROM config WHERE config_key = 'config_display_settings';`);
  }
};
