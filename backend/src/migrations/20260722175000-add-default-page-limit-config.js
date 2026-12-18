'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // 1. Find Grid Section ID
    const [sections] = await queryInterface.sequelize.query(`
      SELECT config_id FROM config WHERE config_key = 'grid_section' LIMIT 1;
    `);

    let gridSectionId = 13; // default fallback
    if (sections && sections.length > 0) {
      gridSectionId = sections[0].config_id;
    }

    // 2. Check if default_page_limit field already exists
    const [existingFields] = await queryInterface.sequelize.query(`
      SELECT config_field_id FROM config_field WHERE config_key = 'default_page_limit';
    `);

    if (existingFields.length === 0) {
      await queryInterface.sequelize.query(`
        INSERT INTO config_field 
          (config_id, config_key, label, value, default_value, description, input_type, is_required, position, created_at, updated_at)
        VALUES 
          (${gridSectionId}, 'default_page_limit', 'Default Page Limit', '20', '20', 'Default number of records to show per page on all grids.', 'SELECT', 1, 2.00, NOW(), NOW());
      `);

      // Get the inserted id
      const [newFields] = await queryInterface.sequelize.query(`
        SELECT config_field_id FROM config_field WHERE config_key = 'default_page_limit' LIMIT 1;
      `);
      const configFieldId = newFields[0].config_field_id;

      // Add options (20, 30, 50, 100, 200, 500)
      await queryInterface.sequelize.query(`
        INSERT INTO config_field_option 
          (config_field_id, label, value, position, created_at, updated_at)
        VALUES 
          (${configFieldId}, '20', '20', 1.00, NOW(), NOW()),
          (${configFieldId}, '30', '30', 2.00, NOW(), NOW()),
          (${configFieldId}, '50', '50', 3.00, NOW(), NOW()),
          (${configFieldId}, '100', '100', 4.00, NOW(), NOW()),
          (${configFieldId}, '200', '200', 5.00, NOW(), NOW()),
          (${configFieldId}, '500', '500', 6.00, NOW(), NOW());
      `);
    }
  },

  down: async (queryInterface, Sequelize) => {
    const [fields] = await queryInterface.sequelize.query(`
      SELECT config_field_id FROM config_field WHERE config_key = 'default_page_limit';
    `);
    if (fields && fields.length > 0) {
      const fieldId = fields[0].config_field_id;
      await queryInterface.sequelize.query(`DELETE FROM config_field_option WHERE config_field_id = ${fieldId};`);
      await queryInterface.sequelize.query(`DELETE FROM config_field WHERE config_field_id = ${fieldId};`);
    }
  }
};
