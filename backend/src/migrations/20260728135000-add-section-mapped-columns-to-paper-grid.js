'use strict';

module.exports = {
    async up(queryInterface) {
        // Add section_mapped_questions and section_mapped_marks columns to entity 44 (Question Paper)
        await queryInterface.bulkInsert('entity_column', [
            {
                column_id: 9529,
                entity_id: 44,
                name: 'Mapped Questions',
                code: 'section_mapped_questions',
                description: 'Number of questions mapped to this section',
                group_id: 87,
                filter_component: null,
                position: 14,
                is_default_checked: 1,
                is_enabled: 1,
                is_static: 0,
                alignment: 'Center',
                ref_code: null,
                created_at: new Date(),
                updated_at: new Date(),
                column_width: 110,
                is_sortable: 0,
                is_filtrable: 0
            },
            {
                column_id: 9530,
                entity_id: 44,
                name: 'Section Marks',
                code: 'section_mapped_marks',
                description: 'Total marks of questions mapped to this section',
                group_id: 87,
                filter_component: null,
                position: 15,
                is_default_checked: 1,
                is_enabled: 1,
                is_static: 0,
                alignment: 'Center',
                ref_code: null,
                created_at: new Date(),
                updated_at: new Date(),
                column_width: 100,
                is_sortable: 0,
                is_filtrable: 0
            }
        ], {});
    },

    async down(queryInterface) {
        await queryInterface.bulkDelete('entity_column', {
            column_id: [9529, 9530]
        }, {});
    }
};
