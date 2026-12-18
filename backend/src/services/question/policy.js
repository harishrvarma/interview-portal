'use strict';

const { QuestionPolicy, QuestionPolicySection, QuestionPolicyRule, QuestionPaper, Designation, Category, QuestionType, DifficultyStatus, sequelize } = require('../../models');
const coreService = require('../core');
const { ValidationError } = require('../../utils/errors');
const { Op } = require('sequelize');

class QuestionPolicyService {
    async create(data) {
        return await QuestionPolicy.create(data);
    }

    async update(id, tabName, data) {
        const policy = await QuestionPolicy.findByPk(id);
        if (!policy) {
            throw new ValidationError('Question Policy not found.');
        }

        if (tabName === 'info' || !tabName) {
            if (data.difficulty_level && !data.difficulty_status_id) {
                data.difficulty_status_id = parseInt(data.difficulty_level, 10);
            }
            await QuestionPolicy.update(data, { where: { policy_id: id } });
            return await this.getById(id);
        } else if (tabName === 'rule') {
            const { sections } = data;
            if (!Array.isArray(sections)) {
                throw new ValidationError('Sections must be an array.');
            }

            const transaction = await sequelize.transaction();
            try {
                const existingSections = await QuestionPolicySection.findAll({
                    where: { policy_id: id },
                    transaction
                });
                const existingSectionIds = existingSections.map(s => s.section_id);
                const updatedSectionIds = [];

                const getSectionLetter = (idx) => {
                    let letter = "";
                    let n = idx;
                    while (n >= 0) {
                        letter = String.fromCharCode((n % 26) + 65) + letter;
                        n = Math.floor(n / 26) - 1;
                    }
                    return letter;
                };

                // Validate no duplicate rule combination across any sections and fixed time duration requirement
                const policyRuleMap = new Map();

                for (let sIdx = 0; sIdx < sections.length; sIdx++) {
                    const secData = sections[sIdx];
                    const secName = secData.name?.trim() || `Section ${getSectionLetter(sIdx)}`;

                    if (parseInt(secData.fixed_time, 10) === 1) {
                        const duration = secData.max_allowed_minutes !== "" && secData.max_allowed_minutes != null ? parseInt(secData.max_allowed_minutes, 10) : null;
                        if (!duration || duration <= 0) {
                            throw new ValidationError(`Duration (Min) is required when Fixed Time is set to Yes for section '${secName}'.`);
                        }
                    }

                    const rulesList = secData.rules || [];
                    if (rulesList.length === 0) {
                        throw new ValidationError(`At least one rule must be added for section '${secName}'.`);
                    }

                    for (let rIdx = 0; rIdx < rulesList.length; rIdx++) {
                        const r = rulesList[rIdx];
                        const catId = r.category_id ? String(r.category_id) : "";
                        const typeId = r.question_type_id ? String(r.question_type_id) : "";
                        const diffId = r.difficulty_status_id ? String(r.difficulty_status_id) : "any";

                        const comboKey = `${catId}_${typeId}_${diffId}`;
                        if (policyRuleMap.has(comboKey)) {
                            const existingSecName = policyRuleMap.get(comboKey);
                            if (existingSecName === secName) {
                                throw new ValidationError(`Duplicate rule combination (Category, Question Type, and Difficulty Status) found in '${secName}'. Each rule must be unique.`);
                            } else {
                                throw new ValidationError(`The same rule combination (Category, Question Type, and Difficulty Status) is already defined in '${existingSecName}'. Each rule must be unique across all sections.`);
                            }
                        }
                        policyRuleMap.set(comboKey, secName);
                    }
                }

                for (let sIdx = 0; sIdx < sections.length; sIdx++) {
                    const secData = sections[sIdx];
                    let secRecord;

                    const secPayload = {
                        policy_id: id,
                        name: secData.name?.trim() || `Section ${getSectionLetter(sIdx)}`,
                        instruction_text: secData.instruction_text || null,
                        fixed_time: secData.fixed_time != null ? parseInt(secData.fixed_time, 10) : 2,
                        max_allowed_minutes: secData.max_allowed_minutes !== "" && secData.max_allowed_minutes != null ? parseInt(secData.max_allowed_minutes, 10) : null,
                        position: (sIdx + 1) * 1.0
                    };

                    if (secData.section_id) {
                        await QuestionPolicySection.update(secPayload, {
                            where: { section_id: secData.section_id, policy_id: id },
                            transaction
                        });
                        secRecord = await QuestionPolicySection.findByPk(secData.section_id, { transaction });
                    } else {
                        secRecord = await QuestionPolicySection.create(secPayload, { transaction });
                    }

                    const secId = secRecord.section_id;
                    updatedSectionIds.push(secId);

                    // Manage Rules for this section
                    const existingRules = await QuestionPolicyRule.findAll({
                        where: { section_id: secId, policy_id: id },
                        transaction
                    });
                    const existingRuleIds = existingRules.map(r => r.rule_id);
                    const updatedRuleIds = [];

                    const rulesList = secData.rules || [];
                    for (let rIdx = 0; rIdx < rulesList.length; rIdx++) {
                        const ruleData = rulesList[rIdx];
                        const rulePayload = {
                            policy_id: id,
                            section_id: secId,
                            category_id: parseInt(ruleData.category_id, 10),
                            question_type_id: parseInt(ruleData.question_type_id, 10),
                            difficulty_status_id: ruleData.difficulty_status_id ? parseInt(ruleData.difficulty_status_id, 10) : null,
                            question_count: parseInt(ruleData.question_count || 1, 10),
                            position: ruleData.position != null ? parseFloat(ruleData.position) : (rIdx + 1) * 1.0
                        };

                        if (ruleData.rule_id) {
                            await QuestionPolicyRule.update(rulePayload, {
                                where: { rule_id: ruleData.rule_id, policy_id: id },
                                transaction
                            });
                            updatedRuleIds.push(ruleData.rule_id);
                        } else {
                            const newRule = await QuestionPolicyRule.create(rulePayload, { transaction });
                            updatedRuleIds.push(newRule.rule_id);
                        }
                    }

                    // Delete removed rules in section
                    const rulesToDelete = existingRuleIds.filter(rid => !updatedRuleIds.includes(rid));
                    if (rulesToDelete.length > 0) {
                        await QuestionPolicyRule.destroy({
                            where: { rule_id: rulesToDelete },
                            transaction
                        });
                    }
                }

                // Delete removed sections
                const sectionsToDelete = existingSectionIds.filter(sid => !updatedSectionIds.includes(sid));
                if (sectionsToDelete.length > 0) {
                    await QuestionPolicyRule.destroy({
                        where: { section_id: sectionsToDelete },
                        transaction
                    });
                    await QuestionPolicySection.destroy({
                        where: { section_id: sectionsToDelete },
                        transaction
                    });
                }

                await transaction.commit();
                return await this.getPolicyTab(id, 'rule');
            } catch (error) {
                await transaction.rollback();
                throw error;
            }
        }
    }

    async getById(id) {
        return await QuestionPolicy.findByPk(id, {
            include: [
                { model: Designation, as: 'designation', attributes: ['designation_id', 'name'] },
                { model: DifficultyStatus, as: 'difficultyStatus', attributes: ['difficulty_status_id', 'display_label', 'bgcolor'] }
            ]
        });
    }

    async getPolicyTab(id, tabName) {
        const policy = await QuestionPolicy.findByPk(id, {
            include: [
                { model: Designation, as: 'designation', attributes: ['designation_id', 'name'] },
                { model: DifficultyStatus, as: 'difficultyStatus', attributes: ['difficulty_status_id', 'display_label', 'bgcolor'] }
            ]
        });
        if (!policy) {
            throw new ValidationError('Question Policy not found.');
        }

        if (tabName === 'info') {
            return { policy: policy.toJSON() };
        } else if (tabName === 'rule') {
            const fullPolicy = await QuestionPolicy.findByPk(id, {
                include: [
                    {
                        model: QuestionPolicySection,
                        as: 'sections',
                        include: [
                            {
                                model: QuestionPolicyRule,
                                as: 'rules'
                            }
                        ]
                    }
                ],
                order: [
                    [{ model: QuestionPolicySection, as: 'sections' }, 'position', 'ASC'],
                    [{ model: QuestionPolicySection, as: 'sections' }, { model: QuestionPolicyRule, as: 'rules' }, 'position', 'ASC']
                ]
            });

            const policyRaw = fullPolicy ? fullPolicy.toJSON() : policy.toJSON();
            const sections = (policyRaw.sections || []).map(sec => ({
                section_id: sec.section_id,
                name: sec.name,
                fixed_time: sec.fixed_time != null ? sec.fixed_time : 2,
                max_allowed_minutes: sec.max_allowed_minutes != null ? sec.max_allowed_minutes : "",
                instruction_text: sec.instruction_text || "",
                position: sec.position,
                rules: (sec.rules || []).map(r => ({
                    rule_id: r.rule_id,
                    category_id: r.category_id != null ? String(r.category_id) : "",
                    question_type_id: r.question_type_id != null ? String(r.question_type_id) : "",
                    difficulty_status_id: r.difficulty_status_id != null ? String(r.difficulty_status_id) : "",
                    question_count: r.question_count != null ? r.question_count : 1,
                    position: r.position
                }))
            }));

            if (sections.length === 0) {
                sections.push({
                    section_id: null,
                    name: "Section A",
                    fixed_time: 2,
                    max_allowed_minutes: "",
                    instruction_text: "",
                    position: 1.0,
                    rules: []
                });
            }

            return { policy: policyRaw, sections };
        } else {
            throw new ValidationError('Invalid tab name.');
        }
    }

    async delete(id) {
        const transaction = await sequelize.transaction();
        try {
            await QuestionPaper.update({ policy_id: null }, { where: { policy_id: id }, transaction });
            await QuestionPolicyRule.destroy({ where: { policy_id: id }, transaction });
            await QuestionPolicySection.destroy({ where: { policy_id: id }, transaction });
            await QuestionPolicy.destroy({ where: { policy_id: id }, transaction });
            await transaction.commit();
            return true;
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async massDelete({ ids, select_all, filters }) {
        let where = {};
        if (select_all) {
            where = this.buildWhereClause(filters);
        } else if (Array.isArray(ids) && ids.length > 0) {
            where = { policy_id: ids };
        } else {
            throw new ValidationError('No policy records selected for deletion.');
        }

        const transaction = await sequelize.transaction();
        try {
            const policies = await QuestionPolicy.findAll({ where, attributes: ['policy_id'], transaction });
            const policyIds = policies.map(p => p.policy_id);

            if (policyIds.length > 0) {
                await QuestionPaper.update({ policy_id: null }, { where: { policy_id: policyIds }, transaction });
                await QuestionPolicyRule.destroy({ where: { policy_id: policyIds }, transaction });
                await QuestionPolicySection.destroy({ where: { policy_id: policyIds }, transaction });
                await QuestionPolicy.destroy({ where: { policy_id: policyIds }, transaction });
            }

            await transaction.commit();
            return { deletedCount: policyIds.length };
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async getOptions() {
        const [difficultyStatuses, categories, questionTypes, designations] = await Promise.all([
            DifficultyStatus.findAll({
                order: [['position', 'ASC']],
                raw: true
            }),
            Category.findAll({
                order: [['position', 'ASC']],
                raw: true
            }),
            QuestionType.findAll({
                order: [['position', 'ASC']],
                raw: true
            }),
            Designation.findAll({
                order: [['name', 'ASC']],
                raw: true
            })
        ]);

        const catNameMap = new Map(categories.map(c => [c.category_id, c.category_name]));
        const parentCatIds = new Set(categories.map(c => c.parent_category_id).filter(Boolean));

        const leafCategories = categories.filter(c => {
            if (parentCatIds.has(c.category_id)) return false;
            const pathPrefix = c.path_ids ? String(c.path_ids) : String(c.category_id);
            const hasChild = categories.some(other => other.category_id !== c.category_id && other.path_ids && (other.path_ids === pathPrefix || other.path_ids.startsWith(`${pathPrefix}/`)));
            return !hasChild;
        });

        const categoryOptions = leafCategories.map(c => {
            const pathIdList = c.path_ids ? c.path_ids.split('/').map(v => parseInt(v, 10)).filter(Boolean) : [c.category_id];
            const fullPathLabel = pathIdList.map(id => catNameMap.get(id) || String(id)).join(' / ');
            return {
                value: String(c.category_id),
                label: fullPathLabel
            };
        });

        return {
            difficultyOptions: difficultyStatuses.map(d => ({
                value: String(d.difficulty_status_id),
                label: d.display_label,
                default_marks: d.default_marks != null ? Number(d.default_marks) : 1
            })),
            categoryOptions,
            typeOptions: questionTypes.map(t => ({
                value: String(t.question_type_id),
                label: t.display_label || t.type_name
            })),
            designationOptions: designations.map(d => ({
                value: String(d.designation_id),
                label: d.name
            })),
            statusOptions: [
                { value: "1", label: "Active" },
                { value: "0", label: "Inactive" }
            ]
        };
    }

    async get({ filters = {}, page = 1, limit = 10, sort_by = 'policy_id', sort_dir = 'DESC' }) {
        const where = {};

        coreService.applyFilters(where, [
            { type: 'number_range', column: 'policy_id',            value: filters.policy_id || filters.id },
            { type: 'text',         column: 'title',                value: filters.title },
            { type: 'text',         column: 'description',          value: filters.description },
            { type: 'number_range', column: 'total_marks',          value: filters.total_marks },
            { type: 'number_range', column: 'duration_minutes',     value: filters.duration_minutes },
            { type: 'multiselect',  column: 'designation_id',       value: filters.designation_id || filters.designation, cast: 'int' },
            { type: 'multiselect',  column: 'difficulty_status_id', value: filters.difficulty_status_id || filters.difficulty_level, cast: 'int' },
            { type: 'multiselect',  column: 'is_active',            value: filters.is_active || filters.status, cast: 'int' },
            { type: 'date_range',   column: 'created_at',           value: filters.created_at }
        ]);

        const ALLOWED_SORT_FIELDS = ['policy_id', 'title', 'total_marks', 'duration_minutes', 'designation_id', 'difficulty_status_id', 'is_active', 'created_at', 'updated_at'];
        const ALLOWED_SORT_DIRS   = ['ASC', 'DESC'];

        const orderBy  = ALLOWED_SORT_FIELDS.includes(sort_by)               ? sort_by               : 'policy_id';
        const orderDir = ALLOWED_SORT_DIRS.includes(sort_dir.toUpperCase())  ? sort_dir.toUpperCase() : 'DESC';

        const offset = (page - 1) * limit;

        const { rows, count } = await QuestionPolicy.findAndCountAll({
            where,
            include: [
                { model: Designation, as: 'designation', attributes: ['designation_id', 'name'] },
                { model: DifficultyStatus, as: 'difficultyStatus', attributes: ['difficulty_status_id', 'display_label', 'bgcolor', 'description'] }
            ],
            distinct: true,
            limit,
            offset,
            order: [[orderBy, orderDir]]
        });

        const formattedRows = rows.map(row => {
            const raw = row.toJSON();
            raw.id = raw.policy_id;
            raw.designation_name = raw.designation?.name || raw.designation?.display_label || raw.designation?.designation_name || '—';
            raw.difficulty_status_label = raw.difficultyStatus?.display_label || '—';
            raw.difficulty_status_bgcolor = raw.difficultyStatus?.bgcolor || null;
            return raw;
        });

        return {
            grid_rows: formattedRows,
            pagination: {
                current_page:   page,
                items_per_page: limit,
                total_items:    count,
                total_pages:    Math.ceil(count / limit)
            }
        };
    }

    async checkPolicyAvailability(policyId) {
        const policy = await QuestionPolicy.findByPk(policyId, {
            include: [
                {
                    model: QuestionPolicySection,
                    as: 'sections',
                    include: [{
                        model: QuestionPolicyRule,
                        as: 'rules'
                    }]
                }
            ],
            order: [
                [{ model: QuestionPolicySection, as: 'sections' }, 'position', 'ASC'],
                [{ model: QuestionPolicySection, as: 'sections' }, { model: QuestionPolicyRule, as: 'rules' }, 'position', 'ASC']
            ]
        });

        if (!policy) {
            throw new ValidationError('Question Policy not found.');
        }

        const [categories, questionTypes, difficultyStatuses] = await Promise.all([
            Category.findAll({ raw: true }),
            QuestionType.findAll({ raw: true }),
            DifficultyStatus.findAll({ raw: true })
        ]);

        const catNameMap = new Map(categories.map(c => [c.category_id, c.category_name]));
        const categoryMap = new Map(categories.map(c => {
            const pathIdList = c.path_ids ? c.path_ids.split('/').map(v => parseInt(v, 10)).filter(Boolean) : [c.category_id];
            const fullPathLabel = pathIdList.map(id => catNameMap.get(id) || String(id)).join(' / ');
            return [c.category_id, fullPathLabel];
        }));
        const typeMap = new Map(questionTypes.map(t => [t.question_type_id, t.display_label || t.type_name]));
        const difficultyMap = new Map(difficultyStatuses.map(d => [d.difficulty_status_id, d.display_label]));

        const categorySubtreeMap = new Map();
        for (const cat of categories) {
            const catId = cat.category_id;
            const pathPrefix = cat.path_ids ? String(cat.path_ids) : String(catId);
            const matchingCatIds = categories
                .filter(c => c.path_ids && (c.path_ids === pathPrefix || c.path_ids.startsWith(`${pathPrefix}/`)))
                .map(c => c.category_id);
            categorySubtreeMap.set(catId, matchingCatIds.length > 0 ? matchingCatIds : [catId]);
        }

        const { Question, QuestionStatus, QuestionCategoryMap } = require('../../models');

        let isValid = true;
        const evaluatedSections = [];

        for (const sec of (policy.sections || [])) {
            const evaluatedRules = [];

            for (const rule of (sec.rules || [])) {
                const reqCount = parseInt(rule.question_count || 1, 10);
                const targetCatId = parseInt(rule.category_id, 10);
                const targetCatIds = categorySubtreeMap.get(targetCatId) || [targetCatId];

                const where = {
                    is_archived: 0,
                    question_type_id: parseInt(rule.question_type_id, 10)
                };
                if (rule.difficulty_status_id) {
                    where.difficulty_status_id = parseInt(rule.difficulty_status_id, 10);
                }

                const include = [
                    {
                        model: QuestionStatus,
                        as: 'status',
                        required: true,
                        where: { is_selectable: 1 }
                    },
                    {
                        model: QuestionCategoryMap,
                        as: 'categoryMaps',
                        required: true,
                        where: { category_id: { [Op.in]: targetCatIds } }
                    }
                ];

                const availCount = await Question.count({
                    where,
                    include,
                    distinct: true
                });

                const isSatisfied = availCount >= reqCount;
                if (!isSatisfied) {
                    isValid = false;
                }

                evaluatedRules.push({
                    rule_id: rule.rule_id,
                    category_id: rule.category_id,
                    category_name: categoryMap.get(rule.category_id) || 'Unknown Category',
                    question_type_id: rule.question_type_id,
                    question_type_name: typeMap.get(rule.question_type_id) || 'Unknown Type',
                    difficulty_status_id: rule.difficulty_status_id,
                    difficulty_status_name: rule.difficulty_status_id ? (difficultyMap.get(rule.difficulty_status_id) || 'Unknown Difficulty') : 'Any Difficulty',
                    required_count: reqCount,
                    available_count: availCount,
                    is_satisfied: isSatisfied
                });
            }

            evaluatedSections.push({
                section_id: sec.section_id,
                name: sec.name,
                fixed_time: sec.fixed_time,
                max_allowed_minutes: sec.max_allowed_minutes,
                instruction_text: sec.instruction_text,
                rules: evaluatedRules
            });
        }

        return {
            is_valid: isValid,
            policy: {
                policy_id: policy.policy_id,
                name: policy.name,
                title: policy.title,
                description: policy.description,
                designation_id: policy.designation_id,
                total_marks: policy.total_marks,
                duration_minutes: policy.duration_minutes,
                difficulty_status_id: policy.difficulty_status_id
            },
            sections: evaluatedSections
        };
    }
}

module.exports = new QuestionPolicyService();
