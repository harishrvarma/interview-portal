'use strict';

const {
    Question,
    QuestionOption,
    QuestionType,
    QuestionStatus,
    Admin,
    QuestionCategoryMap,
    Category,
    CategoryType,
    QuestionTagMap,
    Tag,
    QuestionMedia,
    QuestionOptionMedia,
    DifficultyStatus,
    QuestionPaperQuestion,
    QuestionTestCase,
    ExecutionEnvironment,
    QuestionCodingMap,
    QuestionSource,
    sequelize
} = require('../models');
const coreService = require('./core');
const Helper = require('../helpers/data');
const { ValidationError } = require('../utils/errors');
const { Op } = require('sequelize');

class QuestionService {
    async getOptions() {
        const [types, statuses, categories, tags, difficultyStatuses, executionEnvironments, sources] = await Promise.all([
            QuestionType.findAll({
                where: { status: 1 },
                order: [['position', 'ASC']],
                raw: true
            }),
            QuestionStatus.findAll({
                order: [['position', 'ASC']],
                raw: true
            }),
            Category.findAll({
                where: { is_active: 1 },
                order: [['position', 'ASC']],
                raw: true
            }),
            Tag.findAll({
                where: { is_active: 1 },
                order: [['position', 'ASC']],
                raw: true
            }),
            DifficultyStatus.findAll({
                order: [['position', 'ASC']],
                raw: true
            }),
            ExecutionEnvironment.findAll({
                where: {
                    runtime_type: ['programming_language', 'scripting'],
                    supports_function_mode: 1,
                    is_active: 1
                },
                order: [['runtime_name', 'ASC']],
                raw: true
            }),
            QuestionSource.findAll({
                attributes: ['source_id', 'name', 'primary_key'],
                order: [['name', 'ASC']],
                raw: true
            })
        ]);

        const nameMap = {};
        categories.forEach(c => {
            nameMap[c.category_id] = c.category_name;
        });

        const parentIdSet = new Set(
            categories
                .map(c => c.parent_category_id)
                .filter(Boolean)
                .map(Number)
        );

        const leafCategories = categories.filter(c => !parentIdSet.has(Number(c.category_id)));

        return {
            typeOptions: types.map(t => ({
                value: String(t.question_type_id),
                label: t.type_name,
                code: t.type_code,
                max_options_allowed: t.max_options_allowed ?? null
            })),
            statusOptions: statuses.map(s => ({
                value: String(s.status_id),
                label: s.display_label,
                is_selectable: s.is_selectable,
                next_status_ids: Array.isArray(s.next_status_ids) ? s.next_status_ids.map(Number) : []
            })),
            categoryOptions: leafCategories.map(c => {
                const pathSegments = c.path_ids ? c.path_ids.split('/') : [String(c.category_id)];
                const fullPathLabel = pathSegments.map(id => nameMap[id] || id).join(' / ');
                const level1Id = pathSegments[0];
                return {
                    value: String(c.category_id),
                    label: fullPathLabel,
                    category_type_id: level1Id ? String(level1Id) : null,
                    category_type_name: level1Id ? (nameMap[level1Id] || null) : null
                };
            }),
            tagOptions: tags.map(t => ({
                value: String(t.tag_id),
                label: t.name
            })),
            difficultyOptions: difficultyStatuses.map(d => ({
                value: String(d.difficulty_status_id),
                label: d.display_label
            })),
            sourceOptions: sources.map(s => ({
                value: String(s.source_id),
                label: s.primary_key ? `${s.name} (${s.primary_key})` : s.name,
                name: s.name,
                primary_key: s.primary_key || ''
            })),
            executionEnvironmentOptions: executionEnvironments.map(env => ({
                value: env.runtime_code,
                label: env.runtime_name,
                code: env.runtime_code,
                judge0_language_id: env.judge0_language_id,
                monaco_language_id: env.monaco_language_id,
                execution_engine: env.execution_engine,
                execution_api_url: env.execution_api_url,
                data_type: env.data_type || null
            }))
        };
    }

    async getQuestionTypeOptions() {
        const types = await QuestionType.findAll({
            where: { status: 1 },
            order: [['position', 'ASC']],
            raw: true
        });
        return types.map(t => ({
            value: String(t.question_type_id),
            label: t.type_name
        }));
    }

    async getQuestionStatusOptions(ids = null) {
        const statuses = await QuestionStatus.findAll({
            order: [['position', 'ASC']],
            raw: true
        });

        let allowedStatusIds = null;

        if (ids) {
            const idList = (Array.isArray(ids) ? ids : String(ids).split(',')).map(Number).filter(Boolean);
            if (idList.length > 0) {
                const questions = await Question.findAll({
                    where: { question_id: idList },
                    attributes: ['status_id'],
                    raw: true
                });

                for (const q of questions) {
                    const currentStatusId = q.status_id;
                    const statusRecord = statuses.find(s => s.status_id === currentStatusId);
                    const nextIds = statusRecord && Array.isArray(statusRecord.next_status_ids)
                        ? statusRecord.next_status_ids.map(Number)
                        : [];

                    // Allow the current status of each question to stay selectable
                    const questionAllowed = new Set([...nextIds, currentStatusId]);

                    if (allowedStatusIds === null) {
                        allowedStatusIds = questionAllowed;
                    } else {
                        // Intersection of allowed statuses across all selected questions
                        allowedStatusIds = new Set([...allowedStatusIds].filter(x => questionAllowed.has(x)));
                    }
                }
            }
        }

        return statuses.map(s => ({
            value: String(s.status_id),
            label: s.display_label,
            next_status_ids: Array.isArray(s.next_status_ids) ? s.next_status_ids.map(Number) : [],
            disabled: allowedStatusIds !== null ? !allowedStatusIds.has(s.status_id) : false
        }));
    }

    async checkDuplicateCode(code, excludeId = null) {
        const whereClause = { question_code: code };
        if (excludeId) {
            whereClause.question_id = { [Op.ne]: excludeId };
        }
        const existing = await Question.findOne({ where: whereClause, attributes: ['question_id'] });
        if (existing) {
            throw new ValidationError('Question with this code already exists.');
        }
    }

    async getExistingCodes() {
        const questions = await Question.findAll({
            attributes: ['question_id', 'question_code'],
            raw: true
        });
        return questions.map(q => ({
            id: q.question_id,
            code: q.question_code
        }));
    }

    async getQuestionById(id) {
        return await Question.findByPk(id, {
            include: [
                { model: QuestionType, as: 'questionType', attributes: ['question_type_id', 'type_name', 'type_code'] },
                { model: QuestionStatus, as: 'status', attributes: ['status_id', 'display_label'] },
                { model: DifficultyStatus, as: 'difficultyStatus', attributes: ['difficulty_status_id', 'display_label'] },
                { model: Admin, as: 'creator', attributes: ['id', 'first_name', 'last_name'] },
                { 
                    model: QuestionCategoryMap, 
                    as: 'categoryMaps', 
                    attributes: ['category_id'],
                    include: [
                        { model: Category, as: 'category', attributes: ['category_name'] }
                    ]
                },
                { 
                    model: QuestionTagMap, 
                    as: 'tagMaps', 
                    attributes: ['tag_id'],
                    include: [
                        { model: Tag, as: 'tag', attributes: ['name'] }
                    ]
                }
            ]
        });
    }

    async getQuestionTab(id, tabName) {
        const [question, executionEnvironments] = await Promise.all([
            this.getQuestionById(id),
            ExecutionEnvironment.findAll({ raw: true })
        ]);
        if (!question) {
            throw new ValidationError('Question not found.');
        }

        const execEnvMap = {};
        for (const ee of executionEnvironments) {
            execEnvMap[ee.runtime_code] = ee.runtime_name;
        }

        let answerLanguageLabel = '';
        if (question.config_json) {
            try {
                const parsed = typeof question.config_json === 'string' ? JSON.parse(question.config_json) : question.config_json;
                const langCode = parsed?.answer_language;
                if (langCode) {
                    answerLanguageLabel = execEnvMap[langCode] || langCode;
                }
            } catch (e) {
                // ignore
            }
        }

        if (tabName === 'info') {
            const hasOptions = await QuestionOption.count({ where: { question_id: id } }) > 0;
            const isAssigned = await QuestionPaperQuestion.count({ where: { question_id: id } }) > 0;
            const raw = question.toJSON();
            raw.difficulty_level = raw.difficulty_status_id;
            raw.category_id = (raw.categoryMaps || []).map(cm => cm.category_id).filter(Boolean);
            raw.tag_id = (raw.tagMaps || []).map(tm => tm.tag_id);
            raw.answer_language_label = answerLanguageLabel;
            return { question: raw, hasOptions, isAssigned: isAssigned > 0 };
        } else if (tabName === 'options') {
            const options = await QuestionOption.findAll({
                where: { question_id: id },
                order: [['position', 'ASC']],
                raw: true
            });
            return { options };
        } else if (tabName === 'categories') {
            const raw = question.toJSON();
            const category_id = (raw.categoryMaps || []).map(cm => cm.category_id).filter(Boolean);
            const tag_id = (raw.tagMaps || []).map(tm => tm.tag_id);
            return { category_id, tag_id };
        } else if (tabName === 'coding') {
            const testCases = await QuestionTestCase.findAll({
                where: { question_id: id },
                order: [['position', 'ASC']],
                raw: true
            });
            const codingMaps = await QuestionCodingMap.findAll({
                where: { question_id: id },
                include: [{
                    model: ExecutionEnvironment,
                    as: 'executionEnvironment',
                    attributes: ['runtime_code']
                }],
                raw: true,
                nest: true
            });
            return {
                testCases,
                config_json: question.config_json,
                answer_text: question.answer_text,
                answer_language_label: answerLanguageLabel,
                execution_environments: codingMaps.map(m => m.executionEnvironment?.runtime_code).filter(Boolean)
            };
        } else {
            throw new ValidationError('Invalid tab name.');
        }
    }

    async resolveSourcePrimaryId(data) {
        let sourceObj = null;
        const hasProvidedSource = data.source_id !== undefined && data.source_id !== null && String(data.source_id).trim() !== '';

        if (hasProvidedSource) {
            // 1. Try finding by numeric PK
            if (!isNaN(Number(data.source_id))) {
                sourceObj = await QuestionSource.findByPk(Number(data.source_id));
            }

            // 2. If not found by PK, try finding by name (case-insensitive)
            if (!sourceObj) {
                const searchName = String(data.source_id).trim().toLowerCase();
                sourceObj = await QuestionSource.findOne({
                    where: sequelize.where(sequelize.fn('LOWER', sequelize.col('name')), searchName)
                });
                if (sourceObj) {
                    data.source_id = sourceObj.source_id;
                }
            }
        } else {
            // 3. If NO source_id was provided at all, default to 'Manual'
            sourceObj = await QuestionSource.findOne({
                where: sequelize.where(sequelize.fn('LOWER', sequelize.col('name')), 'manual')
            });
            if (sourceObj) {
                data.source_id = sourceObj.source_id;
            }
        }

        const isManual = sourceObj && sourceObj.name ? sourceObj.name.toLowerCase() === 'manual' : false;
        const crypto = require('crypto');

        if (isManual || !data.source_primary_id || !String(data.source_primary_id).trim()) {
            const rawText = data.question_text || '';
            const textWithoutHtml = rawText.replace(/<[^>]*>/g, '');
            const normalizedText = textWithoutHtml.replace(/\s+/g, '');
            data.source_primary_id = crypto.createHash('md5').update(normalizedText).digest('hex');
        } else {
            data.source_primary_id = String(data.source_primary_id).trim();
        }
    }

    async checkDuplicateSource(sourceId, sourcePrimaryId, excludeQuestionId = null) {
        if (!sourceId || !sourcePrimaryId) return;

        const whereClause = {
            source_id: sourceId,
            source_primary_id: sourcePrimaryId
        };
        if (excludeQuestionId) {
            whereClause.question_id = { [Op.ne]: excludeQuestionId };
        }

        const existing = await Question.findOne({
            where: whereClause,
            attributes: ['question_id', 'source_id']
        });

        if (existing) {
            let sourceName = 'Manual';
            const sourceObj = await QuestionSource.findByPk(sourceId);
            if (sourceObj) sourceName = sourceObj.name;
            throw new ValidationError(`This question already exists with '${sourceName}' question source.`);
        }
    }

    async create(data) {
        await this.checkDuplicateCode(data.question_code);

        if (data.status_id) {
            const statusRecord = await QuestionStatus.findByPk(data.status_id);
            if (statusRecord && statusRecord.is_selectable === 1) {
                throw new ValidationError('New questions cannot be created in a selectable status directly. Please save the question as Draft first, add options, and then update the status.');
            }
        }

        if (data.difficulty_level !== undefined) {
            data.difficulty_status_id = data.difficulty_level;
        }

        if (data.source_id !== undefined) {
            data.source_id = data.source_id ? Number(data.source_id) : null;
        }
        
        await this.resolveSourcePrimaryId(data);
        if (data.source_id && data.source_primary_id) {
            await this.checkDuplicateSource(data.source_id, data.source_primary_id);
        }

        if (data.question_text) {
            data.question_text = Helper.cleanMediaUrls(data.question_text);
        }

        const { category_id, ...questionData } = data;

        const categoryIds = Array.isArray(category_id) ? category_id.filter(Boolean) : (category_id ? [category_id] : []);
        if (categoryIds.length === 0) {
            throw new ValidationError('Category is required.');
        }

        const transaction = await sequelize.transaction();
        try {
            const question = await Question.create(questionData, { transaction });

            if (questionData.question_text) {
                await this.syncQuestionMedia(question.question_id, questionData.question_text, transaction);
            }

            const categoryIds = Array.isArray(category_id)
                ? category_id.map(Number).filter(Boolean)
                : (category_id ? [Number(category_id)] : []);

            for (const catId of categoryIds) {
                await QuestionCategoryMap.create({
                    question_id: question.question_id,
                    category_id: catId,
                    is_primary: 1
                }, { transaction });
            }

            await transaction.commit();
            return question;
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async update(id, tabName, data) {
        const question = await Question.findByPk(id, {
            include: [{ model: QuestionType, as: 'questionType' }]
        });
        if (!question) {
            throw new ValidationError('Question not found.');
        }

        // Check if current status allows editing
        if (question.status_id) {
            const status = await QuestionStatus.findByPk(question.status_id, { attributes: ['is_editable'] });
            if (status && status.is_editable !== 1) {
                throw new ValidationError('This question cannot be edited because its current status does not allow editing.');
            }
        }

        if (tabName === 'info') {
            if (data.question_code) {
                await this.checkDuplicateCode(data.question_code, id);
            }

            if (data.difficulty_level !== undefined) {
                data.difficulty_status_id = data.difficulty_level;
            }

            if (data.source_id !== undefined) {
                data.source_id = data.source_id ? Number(data.source_id) : null;
            }

            const fullDataForHash = {
                source_id: data.source_id !== undefined ? data.source_id : question.source_id,
                source_primary_id: data.source_primary_id !== undefined ? data.source_primary_id : question.source_primary_id,
                question_text: data.question_text !== undefined ? data.question_text : question.question_text
            };
            await this.resolveSourcePrimaryId(fullDataForHash);
            data.source_id = fullDataForHash.source_id;
            data.source_primary_id = fullDataForHash.source_primary_id;

            if (fullDataForHash.source_id && fullDataForHash.source_primary_id) {
                await this.checkDuplicateSource(fullDataForHash.source_id, fullDataForHash.source_primary_id, id);
            }

            if (data.question_text) {
                data.question_text = Helper.cleanMediaUrls(data.question_text);
            }

            if (data.question_type_id !== undefined && Number(data.question_type_id) !== Number(question.question_type_id)) {
                const draftStatus = await QuestionStatus.findOne({ where: { status_code: 'DRAFT' } });
                const draftStatusId = draftStatus ? draftStatus.status_id : 1;
                if (Number(question.status_id) !== Number(draftStatusId)) {
                    throw new ValidationError('Question type cannot be changed because the question is not in Draft status.');
                }
                const isAssigned = await QuestionPaperQuestion.findOne({ where: { question_id: id } });
                if (isAssigned) {
                    throw new ValidationError('Question type cannot be changed because this question is already assigned to a question paper.');
                }
            }

            const { category_id, ...questionData } = data;

            const categoryIds = Array.isArray(category_id) ? category_id.filter(Boolean) : [];
            if (categoryIds.length === 0) {
                throw new ValidationError('Category is required.');
            }

            const transaction = await sequelize.transaction();
            try {
                if (data.status_id) {
                    const statusRecord = await QuestionStatus.findByPk(data.status_id, { transaction });
                    if (statusRecord && statusRecord.is_selectable === 1) {
                        const questionRecord = await Question.findByPk(id, {
                            include: [{ model: QuestionType, as: 'questionType' }],
                            transaction
                        });
                        const isCoding = questionRecord?.questionType?.type_code === 'CODING';
                        const isSqlQuery = questionRecord?.questionType?.type_code === 'SQL_QUERY';
                        if (isCoding || isSqlQuery) {
                            const testCases = await QuestionTestCase.findAll({
                                where: { question_id: id },
                                transaction
                            });
                            const hasVisible = testCases.some(tc => Number(tc.is_hidden) === 0);
                            const hasHidden = testCases.some(tc => Number(tc.is_hidden) === 1);

                            if (isCoding) {
                                let configJson = questionRecord.config_json || {};
                                if (typeof configJson === 'string') {
                                    try {
                                        configJson = JSON.parse(configJson);
                                    } catch (e) {
                                        configJson = {};
                                    }
                                }
                                const configArguments = configJson.arguments || configJson.parameters || [];

                                if (!hasVisible || !hasHidden || configArguments.length === 0) {
                                    throw new ValidationError('Cannot set status to selectable because coding questions require at least one visible test case, one hidden test case, and a non-empty argument list.');
                                }
                            } else if (isSqlQuery) {
                                if (!hasVisible || !hasHidden) {
                                    throw new ValidationError('Cannot set status to selectable because SQL query questions require at least one visible test case and one hidden test case.');
                                }
                            }
                        } else {
                            const optionCount = await QuestionOption.count({ where: { question_id: id }, transaction });
                            if (optionCount === 0) {
                                throw new ValidationError('Cannot set status to selectable because no options are added to this question.');
                            }
                        }
                    }
                }
                await Question.update(questionData, { where: { question_id: id }, transaction });
                if (questionData.question_text) {
                    await this.syncQuestionMedia(id, questionData.question_text, transaction);
                }

                // Sync categories
                if (category_id !== undefined) {
                    await QuestionCategoryMap.destroy({ where: { question_id: id }, transaction });

                    const categoryIds = Array.isArray(category_id)
                        ? category_id.map(Number).filter(Boolean)
                        : (category_id ? [Number(category_id)] : []);

                    for (const catId of categoryIds) {
                        await QuestionCategoryMap.create({
                            question_id: id,
                            category_id: catId,
                            is_primary: 1
                        }, { transaction });
                    }
                }

                await transaction.commit();
                return await Question.findByPk(id);
            } catch (error) {
                await transaction.rollback();
                throw error;
            }
        } else if (tabName === 'categories') {
            const { category_id } = data;
            const categoryIds = Array.isArray(category_id)
                ? category_id.map(Number).filter(Boolean)
                : (category_id ? [Number(category_id)] : []);
            const transaction = await sequelize.transaction();
            try {
                await QuestionCategoryMap.destroy({ where: { question_id: id }, transaction });

                for (const catId of categoryIds) {
                    await QuestionCategoryMap.create({
                        question_id: id,
                        category_id: catId,
                        is_primary: 1
                    }, { transaction });
                }

                await transaction.commit();
            } catch (error) {
                await transaction.rollback();
                throw error;
            }
        } else if (tabName === 'options') {
            const transaction = await sequelize.transaction();
            try {
                const incomingOptions = data.options || [];

                // Get question type and max_options_allowed validation
                const questionRecord = await Question.findByPk(id, {
                    include: [{ model: QuestionType, as: 'questionType' }],
                    transaction
                });

                if (incomingOptions.length === 0 && questionRecord) {
                    const statusRecord = await QuestionStatus.findByPk(questionRecord.status_id, { transaction });
                    if (statusRecord && statusRecord.is_selectable === 1) {
                        throw new ValidationError('Cannot save empty options because the question status is currently set to a selectable state.');
                    }
                }

                if (questionRecord && questionRecord.questionType && questionRecord.questionType.max_options_allowed !== null) {
                    if (incomingOptions.length > questionRecord.questionType.max_options_allowed) {
                        throw new ValidationError(`Maximum of ${questionRecord.questionType.max_options_allowed} options are allowed for this question type.`);
                    }
                }

                // Get existing options
                const existingOptions = await QuestionOption.findAll({
                    where: { question_id: id },
                    transaction
                });

                const incomingOptionIds = incomingOptions
                    .map(opt => opt.option_id)
                    .filter(Boolean)
                    .map(Number);

                // Identify options to delete
                const optionsToDelete = existingOptions.filter(
                    extOpt => !incomingOptionIds.includes(extOpt.option_id)
                );

                if (optionsToDelete.length > 0) {
                    await QuestionOption.destroy({
                        where: { option_id: optionsToDelete.map(o => o.option_id) },
                        transaction
                    });
                }

                // Save or update incoming options
                for (let i = 0; i < incomingOptions.length; i++) {
                    const opt = incomingOptions[i];

                    // Generate key (A, B, C...) and position (1, 2, 3...)
                    const generatedKey = String.fromCharCode(65 + i); // 65 is 'A'
                    const cleanedOptionText = Helper.cleanMediaUrls(opt.option_text);
                    const optionData = {
                        question_id: id,
                        option_text: cleanedOptionText,
                        is_correct: opt.is_correct ? parseInt(opt.is_correct) : 0,
                        position: opt.position ? parseFloat(opt.position) : (i + 1.0),
                        option_key: opt.option_key || generatedKey
                    };

                    let optionRecord;
                    if (opt.option_id) {
                        await QuestionOption.update(optionData, {
                            where: { option_id: opt.option_id, question_id: id },
                            transaction
                        });
                        optionRecord = await QuestionOption.findByPk(opt.option_id, { transaction });
                    } else {
                        optionRecord = await QuestionOption.create(optionData, { transaction });
                    }

                    // Sync option media
                    await this.syncOptionMedia(optionRecord.option_id, opt.option_text, transaction);
                }

                await transaction.commit();
            } catch (error) {
                await transaction.rollback();
                throw error;
            }
        } else if (tabName === 'coding') {
            const transaction = await sequelize.transaction();
            try {
                const incomingTestCases = data.testCases || [];

                // 1. At least one visible & one hidden test case required when question status is selectable.
                const statusRecord = await QuestionStatus.findByPk(question.status_id, { transaction });
                if (statusRecord && statusRecord.is_selectable === 1) {
                    const hasVisible = incomingTestCases.some(tc => Number(tc.is_hidden) === 0);
                    const hasHidden = incomingTestCases.some(tc => Number(tc.is_hidden) === 1);
                    const isSqlQuery = question.questionType?.type_code === 'SQL_QUERY';

                    if (isSqlQuery) {
                        if (!hasVisible || !hasHidden) {
                            throw new ValidationError('Cannot set status to selectable because SQL query questions require at least one visible test case and one hidden test case.');
                        }
                    } else {
                        if (!hasVisible || !hasHidden) {
                            throw new ValidationError('At least one visible and one hidden test case are required.');
                        }
                    }
                }

                if (question.questionType?.type_code === 'SQL_QUERY') {
                    let configJson = data.config_json || {};
                    if (typeof configJson === 'string') {
                        try {
                            configJson = JSON.parse(configJson);
                        } catch (e) {
                            configJson = {};
                        }
                    }
                    if (!configJson.schema_sql || !configJson.schema_sql.trim()) {
                        throw new ValidationError('Schema SQL (DDL) is required.');
                    }
                }

                // 2. Argument list validation (for CODING questions only)
                if (question.questionType?.type_code === 'CODING') {
                    let configJson = data.config_json || {};
                    if (typeof configJson === 'string') {
                        try {
                            configJson = JSON.parse(configJson);
                        } catch (e) {
                            configJson = {};
                        }
                    }
                    const configArguments = configJson.arguments || configJson.parameters || [];
                    if (configArguments.length === 0) {
                        throw new ValidationError('Argument list should be non-empty.');
                    }

                    // 3. Argument list count should match with each test case's input_data lines.
                    const numArguments = configArguments.length;
                    for (let i = 0; i < incomingTestCases.length; i++) {
                        const tc = incomingTestCases[i];
                        const inputs = tc.input_data ? tc.input_data.split('\n') : [];
                        if (inputs.length !== numArguments) {
                            throw new ValidationError(`Test Case #${i + 1} input count (${inputs.length}) does not match the argument list count (${numArguments}).`);
                        }
                    }
                }

                let finalConfigJson = data.config_json;
                if (question.questionType?.type_code === 'SQL_QUERY' && finalConfigJson) {
                    if (typeof finalConfigJson === 'string') {
                        try {
                            finalConfigJson = JSON.parse(finalConfigJson);
                        } catch (e) {
                            finalConfigJson = {};
                        }
                    }
                    finalConfigJson = {
                        schema_sql: finalConfigJson.schema_sql || "",
                        starter_sql: finalConfigJson.starter_sql || "",
                        order_matters: finalConfigJson.order_matters !== undefined ? Boolean(finalConfigJson.order_matters) : false,
                        check_column_names: finalConfigJson.check_column_names !== undefined ? Boolean(finalConfigJson.check_column_names) : false
                    };
                } else if (question.questionType?.type_code === 'CODING' && finalConfigJson) {
                    if (typeof finalConfigJson === 'string') {
                        try {
                            finalConfigJson = JSON.parse(finalConfigJson);
                        } catch (e) {
                            finalConfigJson = {};
                        }
                    }
                    finalConfigJson = {
                        ...finalConfigJson,
                        function_name: finalConfigJson.function_name?.trim() || "solve"
                    };
                }

                await Question.update({
                    config_json: finalConfigJson || null,
                    answer_text: data.answer_text || null
                }, { where: { question_id: id }, transaction });

                // Sync execution environments mapping
                if (data.execution_environments !== undefined) {
                    await QuestionCodingMap.destroy({
                        where: { question_id: id },
                        transaction
                    });

                    const incomingCodes = Array.isArray(data.execution_environments)
                        ? data.execution_environments.filter(Boolean)
                        : [];

                    if (incomingCodes.length > 0) {
                        const envs = await ExecutionEnvironment.findAll({
                            where: { runtime_code: incomingCodes },
                            attributes: ['id'],
                            transaction
                        });

                        for (const env of envs) {
                            await QuestionCodingMap.create({
                                question_id: id,
                                execution_environment_id: env.id
                            }, { transaction });
                        }
                    }
                }

                // 2. Load existing test cases
                const existingTestCases = await QuestionTestCase.findAll({
                    where: { question_id: id },
                    transaction
                });

                const incomingTestCaseIds = incomingTestCases
                    .map(tc => tc.test_case_id)
                    .filter(Boolean)
                    .map(Number);

                // Identify test cases to delete
                const testCasesToDelete = existingTestCases.filter(
                    extTc => !incomingTestCaseIds.includes(extTc.test_case_id)
                );

                if (testCasesToDelete.length > 0) {
                    await QuestionTestCase.destroy({
                        where: { test_case_id: testCasesToDelete.map(tc => tc.test_case_id) },
                        transaction
                    });
                }

                // Save or update test cases
                for (let i = 0; i < incomingTestCases.length; i++) {
                    const tc = incomingTestCases[i];
                    const testCaseData = {
                        question_id: id,
                        input_data: tc.input_data || '',
                        expected_output: tc.expected_output || '',
                        is_hidden: tc.is_hidden ? parseInt(tc.is_hidden) : 0,
                        position: tc.position ? parseFloat(tc.position) : (i + 1.0)
                    };

                    if (tc.test_case_id) {
                        await QuestionTestCase.update(testCaseData, {
                            where: { test_case_id: tc.test_case_id, question_id: id },
                            transaction
                        });
                    } else {
                        await QuestionTestCase.create(testCaseData, { transaction });
                    }
                }

                await transaction.commit();
            } catch (error) {
                await transaction.rollback();
                throw error;
            }
        } else {
            throw new ValidationError('Invalid tab name.');
        }
    }

    async delete(id) {
        const question = await Question.findByPk(id);
        if (!question) {
            throw new ValidationError('Question not found.');
        }
        await question.update({ is_archived: 1 });
        return true;
    }

    async get({ filters = {}, page = 1, limit = 10, sort_by = 'question_id', sort_dir = 'DESC' }) {
        const where = {};

        if (filters.is_archived !== undefined) {
            where.is_archived = filters.is_archived;
        } else {
            const configService = require('./config');
            const showArchived = await configService.getConfigByKey('show_archived_records');
            if (showArchived !== '1') {
                where.is_archived = 0;
            }
        }

        coreService.applyFilters(where, [
            { type: 'number_range', column: 'question_id', value: filters.question_id || filters.id },
            { type: 'text', column: 'question_code', value: filters.question_code },
            { type: 'text', column: 'question_text', value: filters.question_text },
            { type: 'multiselect', column: 'question_type_id', value: filters.question_type_id, cast: 'int' },
            { type: 'multiselect', column: 'difficulty_status_id', value: filters.difficulty_status_id || filters.difficulty_level, cast: 'int' },
            { type: 'multiselect', column: 'status_id', value: filters.status_id, cast: 'int' },
            { type: 'text', column: 'source_primary_id', value: filters.source_primary_id },
            { type: 'date_range', column: 'created_at', value: filters.created_at }
        ]);

        if (filters.source_id !== undefined && filters.source_id !== null && filters.source_id !== '') {
            const raw = Array.isArray(filters.source_id)
                ? filters.source_id.map(v => String(v).trim()).filter(Boolean)
                : String(filters.source_id).split(',').map(v => v.trim()).filter(Boolean);

            let hasNullSource = false;
            const sourceIds = [];
            raw.forEach(v => {
                if (v.toLowerCase() === 'null' || v.toLowerCase() === 'undefined') {
                    hasNullSource = true;
                } else {
                    const num = Number(v);
                    if (!isNaN(num)) {
                        sourceIds.push(num);
                    }
                }
            });

            if (hasNullSource && sourceIds.length > 0) {
                where.source_id = {
                    [Op.or]: [
                        { [Op.in]: sourceIds },
                        null
                    ]
                };
            } else if (hasNullSource) {
                where.source_id = null;
            } else if (sourceIds.length > 0) {
                where.source_id = { [Op.in]: sourceIds };
            }
        }

        if (filters.exclude_ids && Array.isArray(filters.exclude_ids) && filters.exclude_ids.length > 0) {
            where.question_id = where.question_id || {};
            where.question_id[Op.notIn] = filters.exclude_ids.map(Number).filter(v => !isNaN(v));
        }

        if (filters.is_selectable !== undefined) {
            const isSelectableVal = filters.is_selectable ? 1 : 0;
            where[Op.and] = where[Op.and] || [];
            where[Op.and].push({
                status_id: {
                    [Op.in]: sequelize.literal(`(
                        SELECT status_id FROM question_status
                        WHERE is_selectable = ${isSelectableVal}
                    )`)
                }
            });
        }

        // Custom category_id filter via subquery (including descendant categories)
        if (filters.category_id) {
            const rawCatIds = Array.isArray(filters.category_id)
                ? filters.category_id.map(v => String(v).trim()).filter(Boolean)
                : String(filters.category_id).split(',').map(v => v.trim()).filter(Boolean);
            const catIds = rawCatIds.map(Number).filter(v => !isNaN(v));
            if (catIds.length) {
                const descendantConditions = catIds
                    .map(id => `path_ids = '${id}' OR path_ids LIKE '${id}/%' OR path_ids LIKE '%/${id}/%' OR path_ids LIKE '%/${id}'`)
                    .join(' OR ');

                where[Op.and] = where[Op.and] || [];
                where[Op.and].push({
                    question_id: {
                        [Op.in]: sequelize.literal(`(
                            SELECT question_id FROM question_category_map
                            WHERE category_id IN (
                                SELECT category_id FROM category
                                WHERE category_id IN (${catIds.join(',')}) OR (${descendantConditions})
                            )
                        )`)
                    }
                });
            }
        }

        // Custom tag_id filter via subquery to handle many-to-many relationship
        if (filters.tag_id) {
            const rawTagIds = Array.isArray(filters.tag_id)
                ? filters.tag_id.map(v => String(v).trim()).filter(Boolean)
                : String(filters.tag_id).split(',').map(v => v.trim()).filter(Boolean);
            const tagIds = rawTagIds.map(Number).filter(v => !isNaN(v));
            if (tagIds.length) {
                where[Op.and] = where[Op.and] || [];
                where[Op.and].push({
                    question_id: {
                        [Op.in]: sequelize.literal(`(
                            SELECT question_id FROM question_tag_map
                            WHERE tag_id IN (${tagIds.join(',')})
                        )`)
                    }
                });
            }
        }

        const ALLOWED_SORT_FIELDS = [
            'question_id', 'question_code', 'question_text', 'question_type_id',
            'difficulty_status_id', 'status_id', 'source_id', 'source_primary_id', 'created_at'
        ];
        const ALLOWED_SORT_DIRS = ['ASC', 'DESC'];

        const orderBy = ALLOWED_SORT_FIELDS.includes(sort_by) ? sort_by : 'question_id';
        const orderDir = ALLOWED_SORT_DIRS.includes(sort_dir.toUpperCase()) ? sort_dir.toUpperCase() : 'DESC';

        const offset = (page - 1) * limit;

        const count = await Question.count({
            where,
            distinct: true,
            col: 'Question.question_id'
        });

        const matchingQuestions = await Question.findAll({
            attributes: ['question_id'],
            where,
            order: [[orderBy, orderDir]],
            limit,
            offset,
            raw: true
        });

        const questionIds = matchingQuestions.map(q => q.question_id);

        let rows = [];
        let mappedSet = new Set();
        if (questionIds.length > 0) {
            rows = await Question.findAll({
                where: {
                    question_id: {
                        [Op.in]: questionIds
                    }
                },
                include: [
                    { model: QuestionType, as: 'questionType', attributes: ['question_type_id', 'type_name', 'type_code'] },
                    { model: QuestionStatus, as: 'status', attributes: ['status_id', 'display_label', 'is_editable', 'bgcolor', 'description'] },
                    { model: QuestionSource, as: 'source', attributes: ['source_id', 'name', 'primary_key'] },
                    { model: Admin, as: 'creator', attributes: ['id', 'first_name', 'last_name'] },
                    { model: DifficultyStatus, as: 'difficultyStatus', attributes: ['difficulty_status_id', 'display_label', 'bgcolor', 'description', 'default_marks', 'default_time'] },
                    {
                        model: QuestionCategoryMap,
                        as: 'categoryMaps',
                        attributes: ['category_id'],
                        include: [
                            { model: Category, as: 'category', attributes: ['category_name'] }
                        ]
                    },
                    {
                        model: QuestionTagMap,
                        as: 'tagMaps',
                        attributes: ['tag_id'],
                        include: [
                            { model: Tag, as: 'tag', attributes: ['name'] }
                        ]
                    }
                ],
                order: [[orderBy, orderDir]]
            });

            const mappedQuestions = await QuestionPaperQuestion.findAll({
                where: {
                    question_id: {
                        [Op.in]: questionIds
                    }
                },
                attributes: ['question_id'],
                raw: true
            });
            mappedSet = new Set(mappedQuestions.map(mq => mq.question_id));
        }

        const formattedRows = rows.map(row => {
            const raw = row.toJSON();
            raw.id = raw.question_id;
            raw.question_type_id = raw.questionType?.type_name || '';
            raw.question_type_code = raw.questionType?.type_code || '';
            raw.status_id = raw.status?.display_label || '';
            raw.status_bgcolor = raw.status?.bgcolor || null;
            raw.status_description = raw.status?.description || null;
            raw.is_editable = raw.status?.is_editable ?? 1;
            raw.is_mapped_to_paper = mappedSet.has(raw.question_id) ? 1 : 0;
            raw.difficulty_status_id = raw.difficultyStatus?.display_label || '—';
            raw.difficulty_level = raw.difficultyStatus?.display_label || '—';
            raw.difficulty_status_bgcolor = raw.difficultyStatus?.bgcolor || null;
            raw.difficulty_status_description = raw.difficultyStatus?.description || null;
            raw.default_marks = raw.difficultyStatus?.default_marks ?? 1;
            raw.default_time = raw.difficultyStatus?.default_time ?? null;
            raw.source_name = raw.source?.name || '—';
            raw.source_id = raw.source?.name || '—';
            raw.source_primary_id = raw.source_primary_id || '—';
            raw.created_by = raw.creator ? `${raw.creator.first_name} ${raw.creator.last_name}`.trim() : '';
            raw.category_id = (raw.categoryMaps || [])
                .map(cm => cm.category?.category_name)
                .filter(Boolean)
                .join(', ') || '—';
            raw.tag_id = (raw.tagMaps || [])
                .map(tm => tm.tag?.name)
                .filter(Boolean)
                .join(', ') || '—';
            return raw;
        });

        const options = await this.getOptions();

        return {
            grid_rows: formattedRows,
            typeOptions: options.typeOptions,
            statusOptions: options.statusOptions,
            difficultyOptions: options.difficultyOptions,
            filters,
            pagination: {
                current_page: page,
                items_per_page: limit,
                total_items: count,
                total_pages: Math.ceil(count / limit)
            }
        };
    }

    async massUpdateStatus(ids, status) {
        const statusRecord = await QuestionStatus.findByPk(status);
        const isSelectable = statusRecord && statusRecord.is_selectable === 1;

        if (!isSelectable) {
            const [affectedCount] = await Question.update({ status_id: status }, { where: { question_id: ids } });
            return {
                updatedCount: affectedCount,
                skippedCount: 0
            };
        }

        const questions = await Question.findAll({
            where: { question_id: ids },
            include: [
                { model: QuestionType, as: 'questionType' },
                { model: QuestionOption, as: 'options' },
                { model: QuestionTestCase, as: 'testCases' }
            ]
        });

        const validIds = [];
        for (const question of questions) {
            const isCoding = question.questionType?.type_code === 'CODING';
            const isSqlQuery = question.questionType?.type_code === 'SQL_QUERY';
            if (isCoding || isSqlQuery) {
                const testCases = question.testCases || [];
                const hasVisible = testCases.some(tc => Number(tc.is_hidden) === 0);
                const hasHidden = testCases.some(tc => Number(tc.is_hidden) === 1);

                if (isCoding) {
                    let configJson = question.config_json || {};
                    if (typeof configJson === 'string') {
                        try {
                            configJson = JSON.parse(configJson);
                        } catch (e) {
                            configJson = {};
                        }
                    }
                    const configArguments = configJson.arguments || configJson.parameters || [];

                    if (hasVisible && hasHidden && configArguments.length > 0) {
                        validIds.push(question.question_id);
                    }
                } else if (isSqlQuery) {
                    if (hasVisible && hasHidden) {
                        validIds.push(question.question_id);
                    }
                }
            } else {
                const optionCount = question.options ? question.options.length : 0;
                if (optionCount > 0) {
                    validIds.push(question.question_id);
                }
            }
        }

        if (validIds.length === 0) {
            return {
                updatedCount: 0,
                skippedCount: ids.length
            };
        }

        const [affectedCount] = await Question.update({ status_id: status }, { where: { question_id: validIds } });
        return {
            updatedCount: affectedCount,
            skippedCount: ids.length - affectedCount
        };
    }


    async massDelete(ids) {
        if (!ids || !Array.isArray(ids) || ids.length === 0) {
            throw new ValidationError('ids array is required.');
        }

        const questions = await Question.findAll({
            where: { question_id: ids },
            include: [{
                model: QuestionStatus,
                as: 'status'
            }]
        });

        const deletableIds = [];
        let skippedCount = 0;

        for (const question of questions) {
            const status = question.status;
            if (status && status.is_deletable === 0) {
                skippedCount++;
            } else {
                deletableIds.push(question.question_id);
            }
        }

        let deletedCount = 0;
        if (deletableIds.length > 0) {
            const [affectedCount] = await Question.update(
                { is_archived: 1 },
                { where: { question_id: deletableIds } }
            );
            deletedCount = affectedCount;
        }

        return { deletedCount, skippedCount };
    }

    async massUnarchive(ids) {
        if (!ids || !Array.isArray(ids) || ids.length === 0) {
            throw new ValidationError('ids array is required.');
        }
        const [affectedCount] = await Question.update(
            { is_archived: 0 },
            { where: { question_id: ids } }
        );
        return { restoredCount: affectedCount };
    }

    async syncQuestionMedia(questionId, questionText, transaction) {
        const fs = require('fs');
        const path = require('path');

        const imageRegex = /!\[.*?\]\((.*?)\)/g;
        const htmlImgRegex = /<img[^>]+src=["']([^"']+)["']/g;
        const urls = [];
        let match;
        while ((match = imageRegex.exec(questionText)) !== null) {
            urls.push(match[1]);
        }
        while ((match = htmlImgRegex.exec(questionText)) !== null) {
            urls.push(match[1]);
        }

        const currentMediaPaths = [];

        for (const url of urls) {
            const filenameMatch = url.match(/(?:^|\/)public\/question\/media\/([^\/?#]+)/);
            if (filenameMatch) {
                const filename = filenameMatch[1];
                const relativePath = `public/question/media/${filename}`;
                currentMediaPaths.push(relativePath);

                const existing = await QuestionMedia.findOne({
                    where: {
                        question_id: questionId,
                        file_path: relativePath
                    },
                    transaction
                });

                if (!existing) {
                    const fullPath = path.join(__dirname, '../../public/question/media', filename);
                    let fileSize = null;
                    if (fs.existsSync(fullPath)) {
                        const stats = fs.statSync(fullPath);
                        fileSize = stats.size;
                    }

                    const ext = path.extname(filename).toLowerCase();
                    const mimeTypes = {
                        '.png': 'image/png',
                        '.jpg': 'image/jpeg',
                        '.jpeg': 'image/jpeg',
                        '.gif': 'image/gif',
                        '.webp': 'image/webp'
                    };
                    const mimeType = mimeTypes[ext] || 'application/octet-stream';

                    await QuestionMedia.create({
                        question_id: questionId,
                        media_type: 'IMAGE',
                        file_title: filename,
                        file_path: relativePath,
                        mime_type: mimeType,
                        file_size_bytes: fileSize,
                        position: 1.00
                    }, { transaction });
                }
            }
        }

        await QuestionMedia.destroy({
            where: {
                question_id: questionId,
                file_path: {
                    [Op.notIn]: currentMediaPaths.length > 0 ? currentMediaPaths : ['']
                }
            },
            transaction
        });
    }

    async syncOptionMedia(optionId, optionText, transaction) {
        const fs = require('fs');
        const path = require('path');

        const imageRegex = /!\[.*?\]\((.*?)\)/g;
        const htmlImgRegex = /<img[^>]+src=["']([^"']+)["']/g;
        const urls = [];
        let match;
        if (optionText) {
            while ((match = imageRegex.exec(optionText)) !== null) {
                urls.push(match[1]);
            }
            while ((match = htmlImgRegex.exec(optionText)) !== null) {
                urls.push(match[1]);
            }
        }

        const currentMediaPaths = [];

        for (const url of urls) {
            const filenameMatch = url.match(/(?:^|\/)public\/question_option\/media\/([^\/?#]+)/);
            if (filenameMatch) {
                const filename = filenameMatch[1];
                const relativePath = `public/question_option/media/${filename}`;
                currentMediaPaths.push(relativePath);

                const existing = await QuestionOptionMedia.findOne({
                    where: {
                        question_option_id: optionId,
                        file_path: relativePath
                    },
                    transaction
                });

                if (!existing) {
                    const fullPath = path.join(__dirname, '../../public/question_option/media', filename);
                    let fileSize = null;
                    if (fs.existsSync(fullPath)) {
                        const stats = fs.statSync(fullPath);
                        fileSize = stats.size;
                    }

                    const ext = path.extname(filename).toLowerCase();
                    const mimeTypes = {
                        '.png': 'image/png',
                        '.jpg': 'image/jpeg',
                        '.jpeg': 'image/jpeg',
                        '.gif': 'image/gif',
                        '.webp': 'image/webp'
                    };
                    const mimeType = mimeTypes[ext] || 'application/octet-stream';

                    await QuestionOptionMedia.create({
                        question_option_id: optionId,
                        media_type: 'IMAGE',
                        file_title: filename,
                        file_path: relativePath,
                        mime_type: mimeType,
                        file_size_bytes: fileSize,
                        position: 1.00
                    }, { transaction });
                }
            }
        }

        await QuestionOptionMedia.destroy({
            where: {
                question_option_id: optionId,
                file_path: {
                    [Op.notIn]: currentMediaPaths.length > 0 ? currentMediaPaths : ['']
                }
            },
            transaction
        });
    }

    async runNodeCode(code, testCases, configJson) {
        const { wrapCode, compareOutputs } = require('../utils/codeRunner');
        const vm = require('vm');

        let config = configJson;
        if (typeof config === 'string') {
            try {
                config = JSON.parse(config);
            } catch (e) {
                config = {};
            }
        }
        const returnType = config?.return_type || 'integer';

        const wrappedCode = wrapCode(code, 'javascript', configJson);
        const cases = [];

        for (let idx = 0; idx < testCases.length; idx++) {
            const tc = testCases[idx];
            const inputData = tc.input_data || '';
            const expected = (tc.expected_output || '').trim();
            
            let stdout = '';
            let stderr = '';
            let exitCode = 0;
            let passed = false;
            let status = 'Failed';

            const mockFs = {
                readFileSync: (fd, encoding) => {
                    if (fd === 0 || fd === '0') {
                        return inputData;
                    }
                    throw new Error("Only stdin read is allowed in sandbox.");
                }
            };

            const sandbox = {
                require: (mod) => {
                    if (mod === 'fs') return mockFs;
                    if (['path', 'util', 'crypto', 'buffer'].includes(mod)) {
                        return require(mod);
                    }
                    throw new Error(`Module ${mod} is not allowed in this sandbox.`);
                },
                console: {
                    log: (...args) => {
                        stdout += args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ') + '\n';
                    },
                    error: (...args) => {
                        stderr += args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ') + '\n';
                    }
                },
                process: {
                    exit: (code) => {
                        exitCode = code ?? 0;
                        throw new Error(`process.exit(${exitCode})`);
                    }
                }
            };

            const context = vm.createContext(sandbox);
            
            try {
                const script = new vm.Script(wrappedCode);
                script.runInContext(context, { timeout: 2000 }); // 2 seconds timeout guard
                
                const actual = stdout.trim();
                passed = exitCode === 0 && compareOutputs(actual, expected, returnType);
                status = exitCode === 0 ? (passed ? 'Accepted' : 'Wrong Answer') : 'Runtime Error';
            } catch (err) {
                if (err.message && err.message.includes('process.exit')) {
                    const actual = stdout.trim();
                    passed = exitCode === 0 && compareOutputs(actual, expected, returnType);
                    status = exitCode === 0 ? (passed ? 'Accepted' : 'Wrong Answer') : 'Runtime Error';
                } else if (err.message && err.message.includes('timeout')) {
                    status = 'Time Limit Exceeded';
                    stderr = 'Execution timed out (2 seconds limit exceeded).';
                } else {
                    status = 'Runtime Error';
                    stderr = err.message || String(err);
                }
            }

            cases.push({
                index: idx,
                passed,
                stdin: inputData,
                expected: tc.expected_output,
                stdout: stdout,
                stderr: stderr,
                status
            });
        }

        const passed = cases.every(c => c.passed);
        return { passed, cases };
    }

    async getTagOptions() {
        const tags = await Tag.findAll({
            where: { is_active: 1 },
            attributes: ['tag_id', 'name'],
            order: [['name', 'ASC']],
            raw: true
        });
        return tags.map(t => ({
            value: t.name,
            label: t.name
        }));
    }

    async massAddTag({ ids = [], select_all = false, payload = {}, filterValues = {} }) {
        const tagName = payload?.tag_name?.trim();
        if (!tagName) {
            throw new ValidationError('Tag name is required.');
        }

        // 1. Find or create tag in tag table
        const [tagRecord] = await Tag.findOrCreate({
            where: { name: tagName },
            defaults: { is_active: 1 }
        });

        let targetIds = ids;
        if (select_all) {
            targetIds = await this.getQuestionIdsMatchingFilters(filterValues);
        }

        if (!targetIds || targetIds.length === 0) {
            throw new ValidationError('No questions selected for mass action.');
        }

        const transaction = await sequelize.transaction();
        try {
            for (const qId of targetIds) {
                await QuestionTagMap.findOrCreate({
                    where: {
                        question_id: qId,
                        tag_id: tagRecord.tag_id
                    },
                    defaults: {
                        is_primary: 0
                    },
                    transaction
                });
            }
            await transaction.commit();
            return {
                addedCount: targetIds.length,
                tag_name: tagRecord.name
            };
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async massRemoveTag({ ids = [], select_all = false, payload = {}, filterValues = {} }) {
        const tagName = payload?.tag_name?.trim();
        if (!tagName) {
            throw new ValidationError('Tag name is required.');
        }

        const tagRecord = await Tag.findOne({
            where: { name: tagName }
        });

        if (!tagRecord) {
            return { removedCount: 0 };
        }

        let targetIds = ids;
        if (select_all) {
            targetIds = await this.getQuestionIdsMatchingFilters(filterValues);
        }

        if (!targetIds || targetIds.length === 0) {
            throw new ValidationError('No questions selected for mass action.');
        }

        const deletedCount = await QuestionTagMap.destroy({
            where: {
                question_id: targetIds,
                tag_id: tagRecord.tag_id
            }
        });

        return { removedCount: deletedCount };
    }

    async massClearTags({ ids = [], select_all = false, filterValues = {} }) {
        let targetIds = ids;
        if (select_all) {
            targetIds = await this.getQuestionIdsMatchingFilters(filterValues);
        }

        if (!targetIds || targetIds.length === 0) {
            throw new ValidationError('No questions selected for mass action.');
        }

        const deletedCount = await QuestionTagMap.destroy({
            where: { question_id: targetIds }
        });

        return { clearedCount: targetIds.length, removedMappings: deletedCount };
    }

    async getQuestionIdsMatchingFilters(filters = {}) {
        const where = {};
        coreService.applyFilters(where, [
            { type: 'number_range', column: 'question_id',          value: filters.question_id || filters.id },
            { type: 'text',         column: 'question_code',        value: filters.question_code },
            { type: 'multiselect',  column: 'question_type_id',     value: filters.question_type_id },
            { type: 'multiselect',  column: 'difficulty_status_id', value: filters.difficulty_status_id },
            { type: 'multiselect',  column: 'status_id',            value: filters.status_id },
            { type: 'multiselect',  column: 'source_id',            value: filters.source_id }
        ]);
        const questions = await Question.findAll({ where, attributes: ['question_id'], raw: true });
        return questions.map(q => q.question_id);
    }
}

module.exports = new QuestionService();
