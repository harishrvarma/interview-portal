'use strict';

const fs = require('fs');
const path = require('path');

/**
 * Helper to parse type.csv file into structured JSON records
 */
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
    async up(queryInterface, Sequelize) {
        const transaction = await queryInterface.sequelize.transaction();
        try {
            const csvPath = path.join(__dirname, '../type.csv');
            if (!fs.existsSync(csvPath)) {
                throw new Error(`CSV file not found at path: ${csvPath}`);
            }
            const csvContent = fs.readFileSync(csvPath, 'utf8');
            const data = parseCsv(csvContent);

            // 1. Process category_type entries
            const distinctTypes = [];
            const typeSet = new Set();
            data.forEach(item => {
                if (!typeSet.has(item.type)) {
                    typeSet.add(item.type);
                    distinctTypes.push(item.type);
                }
            });

            const typeIdMap = new Map();

            for (let i = 0; i < distinctTypes.length; i++) {
                const typeName = distinctTypes[i];
                const position = i + 1;

                const [existing] = await queryInterface.sequelize.query(
                    `SELECT category_type_id FROM category_type WHERE category_type = :typeName`,
                    {
                        replacements: { typeName },
                        type: Sequelize.QueryTypes.SELECT,
                        transaction
                    }
                );

                let categoryTypeId;
                if (existing) {
                    categoryTypeId = existing.category_type_id;
                } else {
                    await queryInterface.sequelize.query(
                        `INSERT INTO category_type (category_type, position, is_active, created_at, update_at) VALUES (:typeName, :position, 1, NOW(), NOW())`,
                        {
                            replacements: { typeName, position },
                            type: Sequelize.QueryTypes.INSERT,
                            transaction
                        }
                    );

                    const [fetched] = await queryInterface.sequelize.query(
                        `SELECT category_type_id FROM category_type WHERE category_type = :typeName`,
                        {
                            replacements: { typeName },
                            type: Sequelize.QueryTypes.SELECT,
                            transaction
                        }
                    );
                    categoryTypeId = fetched.category_type_id;
                }

                typeIdMap.set(typeName, categoryTypeId);
            }

            // 2. Process Level 1 Categories (parent_category_id = NULL)
            const level1Map = new Map(); // typeName -> list of cat1 names
            data.forEach(item => {
                if (!level1Map.has(item.type)) {
                    level1Map.set(item.type, []);
                }
                const list = level1Map.get(item.type);
                if (!list.includes(item.cat1)) {
                    list.push(item.cat1);
                }
            });

            const cat1IdMap = new Map(); // key: typeName + '||' + cat1Name -> cat1Id

            for (const [typeName, cat1List] of level1Map.entries()) {
                const typeId = typeIdMap.get(typeName);

                for (let i = 0; i < cat1List.length; i++) {
                    const cat1Name = cat1List[i];
                    const position = i + 1;

                    const [existingCat1] = await queryInterface.sequelize.query(
                        `SELECT category_id FROM category WHERE category_type_id = :typeId AND parent_category_id IS NULL AND category_name = :cat1Name`,
                        {
                            replacements: { typeId, cat1Name },
                            type: Sequelize.QueryTypes.SELECT,
                            transaction
                        }
                    );

                    let cat1Id;
                    if (existingCat1) {
                        cat1Id = existingCat1.category_id;
                    } else {
                        await queryInterface.sequelize.query(
                            `INSERT INTO category (category_type_id, parent_category_id, category_name, level_depth, position, is_active, created_at, update_at) VALUES (:typeId, NULL, :cat1Name, 0, :position, 1, NOW(), NOW())`,
                            {
                                replacements: { typeId, cat1Name, position },
                                type: Sequelize.QueryTypes.INSERT,
                                transaction
                            }
                        );

                        const [fetchedCat1] = await queryInterface.sequelize.query(
                            `SELECT category_id FROM category WHERE category_type_id = :typeId AND parent_category_id IS NULL AND category_name = :cat1Name`,
                            {
                                replacements: { typeId, cat1Name },
                                type: Sequelize.QueryTypes.SELECT,
                                transaction
                            }
                        );
                        cat1Id = fetchedCat1.category_id;

                        await queryInterface.sequelize.query(
                            `UPDATE category SET path_ids = :pathIds WHERE category_id = :cat1Id`,
                            {
                                replacements: { pathIds: String(cat1Id), cat1Id },
                                type: Sequelize.QueryTypes.UPDATE,
                                transaction
                            }
                        );
                    }

                    cat1IdMap.set(`${typeName}||${cat1Name}`, cat1Id);
                }
            }

            // 3. Process Level 2 Categories (parent_category_id = cat1Id)
            const level2Map = new Map(); // key: typeName + '||' + cat1Name -> list of cat2 names
            data.forEach(item => {
                const key = `${item.type}||${item.cat1}`;
                if (!level2Map.has(key)) {
                    level2Map.set(key, []);
                }
                const list = level2Map.get(key);
                if (!list.includes(item.cat2)) {
                    list.push(item.cat2);
                }
            });

            for (const [key, cat2List] of level2Map.entries()) {
                const [typeName, cat1Name] = key.split('||');
                const typeId = typeIdMap.get(typeName);
                const parentId = cat1IdMap.get(key);

                for (let i = 0; i < cat2List.length; i++) {
                    const cat2Name = cat2List[i];
                    const position = i + 1;

                    const [existingCat2] = await queryInterface.sequelize.query(
                        `SELECT category_id FROM category WHERE category_type_id = :typeId AND parent_category_id = :parentId AND category_name = :cat2Name`,
                        {
                            replacements: { typeId, parentId, cat2Name },
                            type: Sequelize.QueryTypes.SELECT,
                            transaction
                        }
                    );

                    if (!existingCat2) {
                        await queryInterface.sequelize.query(
                            `INSERT INTO category (category_type_id, parent_category_id, category_name, level_depth, position, is_active, created_at, update_at) VALUES (:typeId, :parentId, :cat2Name, 1, :position, 1, NOW(), NOW())`,
                            {
                                replacements: { typeId, parentId, cat2Name, position },
                                type: Sequelize.QueryTypes.INSERT,
                                transaction
                            }
                        );

                        const [fetchedCat2] = await queryInterface.sequelize.query(
                            `SELECT category_id FROM category WHERE category_type_id = :typeId AND parent_category_id = :parentId AND category_name = :cat2Name`,
                            {
                                replacements: { typeId, parentId, cat2Name },
                                type: Sequelize.QueryTypes.SELECT,
                                transaction
                            }
                        );
                        const cat2Id = fetchedCat2.category_id;

                        await queryInterface.sequelize.query(
                            `UPDATE category SET path_ids = :pathIds WHERE category_id = :cat2Id`,
                            {
                                replacements: { pathIds: `${parentId}/${cat2Id}`, cat2Id },
                                type: Sequelize.QueryTypes.UPDATE,
                                transaction
                            }
                        );
                    }
                }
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
            const csvPath = path.join(__dirname, '../type.csv');
            if (fs.existsSync(csvPath)) {
                const csvContent = fs.readFileSync(csvPath, 'utf8');
                const data = parseCsv(csvContent);

                const distinctTypes = [...new Set(data.map(d => d.type).filter(Boolean))];

                for (const typeName of distinctTypes) {
                    const [typeRow] = await queryInterface.sequelize.query(
                        `SELECT category_type_id FROM category_type WHERE category_type = :typeName`,
                        {
                            replacements: { typeName },
                            type: Sequelize.QueryTypes.SELECT,
                            transaction
                        }
                    );

                    if (typeRow) {
                        const typeId = typeRow.category_type_id;

                        await queryInterface.sequelize.query(
                            `DELETE FROM category WHERE category_type_id = :typeId AND level_depth = 1`,
                            {
                                replacements: { typeId },
                                type: Sequelize.QueryTypes.DELETE,
                                transaction
                            }
                        );

                        await queryInterface.sequelize.query(
                            `DELETE FROM category WHERE category_type_id = :typeId AND level_depth = 0`,
                            {
                                replacements: { typeId },
                                type: Sequelize.QueryTypes.DELETE,
                                transaction
                            }
                        );

                        await queryInterface.sequelize.query(
                            `DELETE FROM category_type WHERE category_type_id = :typeId`,
                            {
                                replacements: { typeId },
                                type: Sequelize.QueryTypes.DELETE,
                                transaction
                            }
                        );
                    }
                }
            }
            await transaction.commit();
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }
};
