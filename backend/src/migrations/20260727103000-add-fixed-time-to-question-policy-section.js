'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. Add fixed_time to question_policy_section
    const sectionTableInfo = await queryInterface.describeTable('question_policy_section');
    if (!sectionTableInfo.fixed_time) {
      await queryInterface.addColumn('question_policy_section', 'fixed_time', {
        type: Sequelize.TINYINT,
        allowNull: false,
        defaultValue: 2
      });
    }

    // 2. Remove marks_per_question, negative_marks, and is_active from question_policy_rule
    const ruleTableInfo = await queryInterface.describeTable('question_policy_rule');
    if (ruleTableInfo.marks_per_question) {
      await queryInterface.removeColumn('question_policy_rule', 'marks_per_question');
    }
    if (ruleTableInfo.negative_marks) {
      await queryInterface.removeColumn('question_policy_rule', 'negative_marks');
    }
    if (ruleTableInfo.is_active) {
      await queryInterface.removeColumn('question_policy_rule', 'is_active');
    }

    // 3. Add title, description, total_marks, duration_minutes, difficulty_status_id to question_policy
    const policyTableInfo = await queryInterface.describeTable('question_policy');
    if (!policyTableInfo.title) {
      await queryInterface.addColumn('question_policy', 'title', {
        type: Sequelize.STRING(255),
        allowNull: true
      });
    }
    if (!policyTableInfo.description) {
      await queryInterface.addColumn('question_policy', 'description', {
        type: Sequelize.TEXT,
        allowNull: true
      });
    }
    if (!policyTableInfo.total_marks) {
      await queryInterface.addColumn('question_policy', 'total_marks', {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true
      });
    }
    if (!policyTableInfo.duration_minutes) {
      await queryInterface.addColumn('question_policy', 'duration_minutes', {
        type: Sequelize.INTEGER,
        allowNull: true
      });
    }
    if (!policyTableInfo.difficulty_status_id) {
      await queryInterface.addColumn('question_policy', 'difficulty_status_id', {
        type: Sequelize.INTEGER,
        allowNull: true
      });
    }
  },

  async down(queryInterface, Sequelize) {
    // 1. Remove fixed_time from question_policy_section
    const sectionTableInfo = await queryInterface.describeTable('question_policy_section');
    if (sectionTableInfo.fixed_time) {
      await queryInterface.removeColumn('question_policy_section', 'fixed_time');
    }

    // 2. Restore marks_per_question, negative_marks, and is_active in question_policy_rule
    const ruleTableInfo = await queryInterface.describeTable('question_policy_rule');
    if (!ruleTableInfo.marks_per_question) {
      await queryInterface.addColumn('question_policy_rule', 'marks_per_question', {
        type: Sequelize.DECIMAL(5, 2),
        allowNull: true
      });
    }
    if (!ruleTableInfo.negative_marks) {
      await queryInterface.addColumn('question_policy_rule', 'negative_marks', {
        type: Sequelize.DECIMAL(5, 2),
        allowNull: true
      });
    }
    if (!ruleTableInfo.is_active) {
      await queryInterface.addColumn('question_policy_rule', 'is_active', {
        type: Sequelize.TINYINT,
        allowNull: true,
        defaultValue: 1
      });
    }

    // 3. Remove title, description, total_marks, duration_minutes, difficulty_status_id from question_policy
    const policyTableInfo = await queryInterface.describeTable('question_policy');
    if (policyTableInfo.title) {
      await queryInterface.removeColumn('question_policy', 'title');
    }
    if (policyTableInfo.description) {
      await queryInterface.removeColumn('question_policy', 'description');
    }
    if (policyTableInfo.total_marks) {
      await queryInterface.removeColumn('question_policy', 'total_marks');
    }
    if (policyTableInfo.duration_minutes) {
      await queryInterface.removeColumn('question_policy', 'duration_minutes');
    }
    if (policyTableInfo.difficulty_status_id) {
      await queryInterface.removeColumn('question_policy', 'difficulty_status_id');
    }
  }
};
