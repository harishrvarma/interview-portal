'use strict';

const fs = require('fs');
const path = require('path');

function parseCsv(content) {
    const lines = content.split(/\r?\n/);
    const data = [];

    for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;

        const regex = /(?:^|,)(?:"([^"]*)"|([^,]*))/g;
        const matches = [];
        let match;
        while ((match = regex.exec(line)) !== null) {
            let val = match[1] !== undefined ? match[1] : match[2];
            matches.push(val ? val.trim() : '');
        }

        if (matches.length >= 4) {
            const type = matches[1];
            const cat1 = matches[2];
            const cat2 = matches[3];
            if (type && cat1 && cat2) {
                data.push({ type, cat1, cat2 });
            }
        }
    }
    return data;
}

module.exports = {
    up: async (queryInterface, Sequelize) => {
        const transaction = await queryInterface.sequelize.transaction();
        try {
            // 1. Make category_type_id column nullable in category table
            await queryInterface.changeColumn('category', 'category_type_id', {
                type: Sequelize.INTEGER,
                allowNull: true
            }, { transaction });

            // 2. Read type.csv if available
            const csvPath = path.join(__dirname, '../type.csv');
            if (!fs.existsSync(csvPath)) {
                throw new Error(`type.csv not found at ${csvPath}`);
            }

            const csvContent = fs.readFileSync(csvPath, 'utf8');
            const data = parseCsv(csvContent);

            // 3. Process Level 1 Categories (15 Types)
            const [types] = await queryInterface.sequelize.query(
                `SELECT * FROM category_type ORDER BY category_type_id ASC`,
                { transaction }
            );

            const typeToL1Map = {};
            for (const t of types) {
                const [existing] = await queryInterface.sequelize.query(
                    `SELECT category_id FROM category WHERE category_name = :name AND parent_category_id IS NULL AND level_depth = 1 LIMIT 1`,
                    { replacements: { name: t.category_type }, transaction }
                );

                let l1Id;
                if (existing && existing.length > 0) {
                    l1Id = existing[0].category_id;
                } else {
                    const [ins] = await queryInterface.sequelize.query(
                        `INSERT INTO category (category_name, parent_category_id, level_depth, position, is_active, created_at, update_at)
                         VALUES (:name, NULL, 1, :pos, 1, NOW(), NOW())`,
                        { replacements: { name: t.category_type, pos: t.position || 1 }, transaction }
                    );
                    l1Id = ins;
                }

                await queryInterface.sequelize.query(
                    `UPDATE category SET path_ids = CAST(:l1Id AS CHAR), parent_category_id = NULL, level_depth = 1 WHERE category_id = :l1Id`,
                    { replacements: { l1Id }, transaction }
                );
                typeToL1Map[t.category_type] = l1Id;
            }

            // 4. Process Level 2 Categories (213 CATEGORY 1 entries under their respective Level 1 types)
            const l2KeyToId = {};
            for (const item of data) {
                const l1Id = typeToL1Map[item.type];
                if (!l1Id) continue;

                const key = `${l1Id}||${item.cat1}`;
                if (!l2KeyToId[key]) {
                    const [existing] = await queryInterface.sequelize.query(
                        `SELECT category_id FROM category WHERE category_name = :cat1 AND parent_category_id = :l1Id LIMIT 1`,
                        { replacements: { cat1: item.cat1, l1Id }, transaction }
                    );

                    let l2Id;
                    if (existing && existing.length > 0) {
                        l2Id = existing[0].category_id;
                    } else {
                        const [ins] = await queryInterface.sequelize.query(
                            `INSERT INTO category (category_name, parent_category_id, level_depth, position, is_active, created_at, update_at)
                             VALUES (:cat1, :l1Id, 2, 1, 1, NOW(), NOW())`,
                            { replacements: { cat1: item.cat1, l1Id }, transaction }
                        );
                        l2Id = ins;
                    }

                    await queryInterface.sequelize.query(
                        `UPDATE category SET parent_category_id = :l1Id, level_depth = 2, path_ids = CONCAT(:l1Id, '/', :l2Id) WHERE category_id = :l2Id`,
                        { replacements: { l1Id, l2Id }, transaction }
                    );
                    l2KeyToId[key] = l2Id;
                }
            }

            // 5. Process Level 3 Categories (894 CATEGORY 2 entries under their respective Level 2 categories)
            for (const item of data) {
                const l1Id = typeToL1Map[item.type];
                if (!l1Id) continue;

                const l2Key = `${l1Id}||${item.cat1}`;
                const l2Id = l2KeyToId[l2Key];
                if (!l2Id) continue;

                const [existing] = await queryInterface.sequelize.query(
                    `SELECT category_id FROM category WHERE category_name = :cat2 AND parent_category_id = :l2Id LIMIT 1`,
                    { replacements: { cat2: item.cat2, l2Id }, transaction }
                );

                let l3Id;
                if (existing && existing.length > 0) {
                    l3Id = existing[0].category_id;
                } else {
                    const [ins] = await queryInterface.sequelize.query(
                        `INSERT INTO category (category_name, parent_category_id, level_depth, position, is_active, created_at, update_at)
                         VALUES (:cat2, :l2Id, 3, 1, 1, NOW(), NOW())`,
                        { replacements: { cat2: item.cat2, l2Id }, transaction }
                    );
                    l3Id = ins;
                }

                await queryInterface.sequelize.query(
                    `UPDATE category SET parent_category_id = :l2Id, level_depth = 3, path_ids = CONCAT(:l1Id, '/', :l2Id, '/', :l3Id) WHERE category_id = :l3Id`,
                    { replacements: { l1Id, l2Id, l3Id }, transaction }
                );
            }

            await transaction.commit();
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    },

    down: async (queryInterface, Sequelize) => {
    }
};
