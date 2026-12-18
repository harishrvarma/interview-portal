'use strict';

const {
    QuestionPaper,
    QuestionPaperSection,
    QuestionPaperQuestion,
    QuestionPaperStatus,
    Question,
    QuestionOption,
    QuestionType,
    QuestionPolicy,
    Admin,
    DifficultyStatus,
    QuestionCategoryMap,
    Category,
    AssessmentCandidateAnswer,
    AssessmentCandidatePaper,
    AssessmentPaper,
    QuestionTestCase,
    ExecutionEnvironment,
    Designation,
    QuestionPaperDesignationMap,
    sequelize
} = require('../models');
const coreService = require('./core');
const Helper = require('../helpers/data');
const { ValidationError } = require('../utils/errors');
const { Op } = require('sequelize');

class QuestionPaperService {
    async savePaperMappings(paperId, designationId, transaction) {
        // Sync designation maps
        await QuestionPaperDesignationMap.destroy({ where: { paper_id: paperId }, transaction });
        if (designationId) {
            await QuestionPaperDesignationMap.create({
                paper_id: paperId,
                designation_id: parseInt(designationId, 10)
            }, { transaction });
        }
    }

    async getOptions() {
        const [statuses, policies, difficultyStatuses, designations] = await Promise.all([
            QuestionPaperStatus.findAll({
                order: [['status_id', 'ASC']],
                raw: true
            }),
            QuestionPolicy.findAll({
                where: { is_active: 1 },
                order: [['title', 'ASC']],
                raw: true
            }),
            DifficultyStatus.findAll({
                order: [['position', 'ASC']],
                raw: true
            }),
            Designation.findAll({
                order: [['name', 'ASC']],
                raw: true
            })
        ]);

        return {
            statusOptions: statuses.map(s => ({
                value: String(s.status_id),
                label: s.display_label,
                is_selectable: s.is_selectable,
                next_status_ids: Array.isArray(s.next_status_ids) ? s.next_status_ids.map(Number) : []
            })),
            policyOptions: policies.map(p => ({
                value: String(p.policy_id),
                label: p.title || `Policy #${p.policy_id}`
            })),
            difficultyOptions: difficultyStatuses.map(d => ({
                value: String(d.difficulty_status_id),
                label: d.display_label
            })),
            designationOptions: designations.map(d => ({
                value: String(d.designation_id),
                label: d.name
            }))
        };
    }

    async getQuestionPaperById(id) {
        return await QuestionPaper.findByPk(id, {
            include: [
                { model: Designation, as: 'designations', attributes: ['designation_id', 'name'] },
                { model: QuestionPaperStatus, as: 'status', attributes: ['status_id', 'display_label'] },
                { model: QuestionPolicy, as: 'policy', attributes: ['policy_id', 'title'] },
                { model: Admin, as: 'creator', attributes: ['id', 'first_name', 'last_name'] },
                { model: Admin, as: 'approver', attributes: ['id', 'first_name', 'last_name'] },
                { model: DifficultyStatus, as: 'difficultyStatus', attributes: ['difficulty_status_id', 'display_label'] }
            ]
        });
    }

    async getQuestionPaperTab(id, tabName) {
        const paper = await this.getQuestionPaperById(id);
        if (!paper) {
            throw new ValidationError('Question paper not found.');
        }

        if (tabName === 'info') {
            const raw = paper.toJSON();
            raw.difficulty_level = raw.difficulty_status_id;
            raw.question_count = await QuestionPaperQuestion.count({ where: { paper_id: id } });
            raw.designation_id = raw.designations && raw.designations[0] ? raw.designations[0].designation_id : "";
            return { paper: raw };
        } else if (tabName === 'questions') {
            // Fetch sections with their questions and corresponding question info
            const sections = await QuestionPaperSection.findAll({
                where: { paper_id: id },
                order: [['position', 'ASC']],
                include: [
                    {
                        model: QuestionPaperQuestion,
                        as: 'paperQuestions',
                        order: [['position', 'ASC']],
                        include: [
                            {
                                model: Question,
                                as: 'question',
                                attributes: ['question_id', 'question_code', 'question_text', 'question_type_id', 'difficulty_status_id', 'is_archived'],
                                include: [
                                    {
                                        model: DifficultyStatus,
                                        as: 'difficultyStatus',
                                        attributes: ['display_label', 'default_time']
                                    },
                                    {
                                        model: QuestionCategoryMap,
                                        as: 'categoryMaps',
                                        attributes: ['category_id'],
                                        include: [
                                            { model: Category, as: 'category', attributes: ['category_name'] }
                                        ]
                                    }
                                ]
                            }
                        ]
                    }
                ]
            });

            // Find all paper_question_ids to check if they have candidate answers
            const allPaperQuestionIds = [];
            for (const sec of sections) {
                if (sec.paperQuestions) {
                    for (const pq of sec.paperQuestions) {
                        allPaperQuestionIds.push(pq.paper_question_id);
                    }
                }
            }

            const answeredIdsSet = new Set();
            if (allPaperQuestionIds.length > 0) {
                const answeredQuestions = await AssessmentCandidateAnswer.findAll({
                    where: {
                        paper_question_id: {
                            [Op.in]: allPaperQuestionIds
                        }
                    },
                    attributes: ['paper_question_id'],
                    raw: true
                });
                for (const a of answeredQuestions) {
                    answeredIdsSet.add(a.paper_question_id);
                }
            }

            // Map it to tab-friendly JSON
            const formattedSections = sections.map(sec => {
                const s = sec.toJSON();
                s.questions = (s.paperQuestions || []).map(pq => {
                    const questionData = pq.question || {};
                    const categoryNames = (questionData.categoryMaps || [])
                        .map(cm => cm.category?.category_name)
                        .filter(Boolean)
                        .join(', ');
                    return {
                        question_id: pq.question_id,
                        question_code: questionData.question_code,
                        question_text: questionData.question_text,
                        question_type_id: questionData.question_type_id,
                        category_name: categoryNames || '—',
                        difficulty_level: questionData.difficultyStatus?.display_label || '—',
                        default_time: questionData.difficultyStatus?.default_time,
                        assigned_marks: pq.assigned_marks,
                        is_required: pq.is_required,
                        paper_question_id: pq.paper_question_id,
                        is_archived: Number(questionData.is_archived) === 1 ? 1 : 0,
                        has_answers: answeredIdsSet.has(pq.paper_question_id) ? 1 : 0
                    };
                }).sort((a, b) => a.paper_question_id - b.paper_question_id);
                delete s.paperQuestions;
                return s;
            });

            // Check if any student has submitted
            const submittedCount = await AssessmentCandidatePaper.count({
                where: {
                    paper_id: id,
                    submitted_at: { [Op.ne]: null }
                }
            });

            // Check if results are generated
            const { AssessmentCandidateResult } = require('../models');
            const resultCount = await AssessmentCandidateResult.count({
                include: [{
                    model: AssessmentCandidatePaper,
                    as: 'candidatePaper',
                    required: true,
                    where: { paper_id: id }
                }]
            });

            const preventUpdates = (submittedCount > 0 || resultCount > 0) ? 1 : 0;

            return { sections: formattedSections, prevent_updates: preventUpdates };
        } else {
            throw new ValidationError('Invalid tab name.');
        }
    }

    async applyPolicyToPaper(paperId, policyId, transaction) {
        const questionPolicyService = require('./question/policy');
        const availability = await questionPolicyService.checkPolicyAvailability(policyId);

        if (!availability.is_valid) {
            const failedRules = [];
            for (const sec of availability.sections) {
                for (const rule of sec.rules) {
                    if (!rule.is_satisfied) {
                        failedRules.push(`${sec.name}: ${rule.category_name} - ${rule.question_type_name} (${rule.difficulty_status_name}) required ${rule.required_count}, available ${rule.available_count}`);
                    }
                }
            }
            throw new ValidationError(`Policy requirements not satisfied: ${failedRules.join('; ')}`);
        }

        const difficultyStatuses = await DifficultyStatus.findAll({ raw: true, transaction });
        const diffMarksMap = new Map(difficultyStatuses.map(d => [d.difficulty_status_id, d.default_marks != null ? Number(d.default_marks) : 1]));

        const existingSections = await QuestionPaperSection.findAll({
            where: { paper_id: paperId },
            attributes: ['paper_section_id'],
            transaction
        });
        const sectionIds = existingSections.map(s => s.paper_section_id);

        if (sectionIds.length > 0) {
            await QuestionPaperQuestion.destroy({ where: { section_id: sectionIds }, transaction });
            await QuestionPaperSection.destroy({ where: { paper_id: paperId }, transaction });
        } else {
            await QuestionPaperQuestion.destroy({ where: { paper_id: paperId }, transaction });
        }

        const { Question, QuestionStatus, QuestionCategoryMap, Category } = require('../models');

        const allCategories = await Category.findAll({ attributes: ['category_id', 'path_ids'], raw: true, transaction });
        const categorySubtreeMap = new Map();
        for (const cat of allCategories) {
            const catId = cat.category_id;
            const pathPrefix = cat.path_ids ? String(cat.path_ids) : String(catId);
            const matchingCatIds = allCategories
                .filter(c => c.path_ids && (c.path_ids === pathPrefix || c.path_ids.startsWith(`${pathPrefix}/`)))
                .map(c => c.category_id);
            categorySubtreeMap.set(catId, matchingCatIds.length > 0 ? matchingCatIds : [catId]);
        }

        for (let sIdx = 0; sIdx < availability.sections.length; sIdx++) {
            const secData = availability.sections[sIdx];
            const paperSection = await QuestionPaperSection.create({
                paper_id: paperId,
                policy_section_id: secData.section_id,
                name: secData.name,
                fixed_time: secData.fixed_time != null ? secData.fixed_time : 2,
                max_allowed_minutes: secData.max_allowed_minutes,
                instruction_text: secData.instruction_text,
                position: (sIdx + 1) * 1.0
            }, { transaction });

            for (const rule of secData.rules) {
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

                const selectedQuestions = await Question.findAll({
                    where,
                    include,
                    order: sequelize.random(),
                    limit: rule.required_count,
                    transaction
                });

                for (const q of selectedQuestions) {
                    const assignedMarks = q.difficulty_status_id ? (diffMarksMap.get(q.difficulty_status_id) || 1) : 1;
                    await QuestionPaperQuestion.create({
                        paper_id: paperId,
                        section_id: paperSection.paper_section_id,
                        question_id: q.question_id,
                        assigned_marks: assignedMarks,
                        is_required: 1
                    }, { transaction });
                }
            }
        }
    }

    async create(data) {
        // Enforce defaults
        if (!data.code || !String(data.code).trim()) {
            const now = new Date();
            const year = now.getFullYear();
            const month = String(now.getMonth() + 1).padStart(2, '0');
            const day = String(now.getDate()).padStart(2, '0');
            const hours = String(now.getHours()).padStart(2, '0');
            const minutes = String(now.getMinutes()).padStart(2, '0');
            const seconds = String(now.getSeconds()).padStart(2, '0');
            const rand = String(Math.floor(100 + Math.random() * 900));
            data.code = `QPR${year}${month}${day}${hours}${minutes}${seconds}${rand}`;
        }

        if (!data.status_id) {
            data.status_id = 1; // DRAFT
        }
        if (data.difficulty_level !== undefined) {
            const parsed = parseInt(data.difficulty_level, 10);
            data.difficulty_status_id = isNaN(parsed) ? null : parsed;
        }
        if (!data.difficulty_status_id) {
            throw new ValidationError('Difficulty status is required.');
        }

        const designationId = data.designation_id;

        const paperData = { ...data };
        delete paperData.category_id;
        delete paperData.designation_id;

        const transaction = await sequelize.transaction();
        try {
            const targetStatus = await QuestionPaperStatus.findByPk(paperData.status_id, { transaction });
            const isDraft = !targetStatus || (targetStatus.status_code || '').toUpperCase() === 'DRAFT' || Number(targetStatus.status_id) === 1;
            if (!isDraft) {
                throw new ValidationError('New papers cannot be saved directly in this status. Please save the paper as Draft first, configure sections/questions, and then update the status.');
            }

            const paper = await QuestionPaper.create(paperData, { transaction });
            await this.savePaperMappings(paper.paper_id, designationId, transaction);

            if (paperData.policy_id) {
                await this.applyPolicyToPaper(paper.paper_id, paperData.policy_id, transaction);
            }

            if (targetStatus) {
                const statusCode = (targetStatus.status_code || '').toUpperCase();
                if (statusCode === 'APPROVED' || statusCode === 'PUBLISHED') {
                    await this.validatePaperApproval(paper.paper_id, paperData, transaction);
                }
            }

            await transaction.commit();
            return paper;
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async update(id, tabName, data) {
        const paper = await QuestionPaper.findByPk(id);
        if (!paper) {
            throw new ValidationError('Question paper not found.');
        }

        // Check if current status allows editing
        if (paper.status_id) {
            const status = await QuestionPaperStatus.findByPk(paper.status_id, { attributes: ['is_editable'] });
            if (status && status.is_editable !== 1) {
                throw new ValidationError('This paper cannot be edited because its current status does not allow editing.');
            }
        }

        const transaction = await sequelize.transaction();
        try {
            if (tabName === 'info') {
                if (data.difficulty_level !== undefined) {
                    const parsed = parseInt(data.difficulty_level, 10);
                    data.difficulty_status_id = isNaN(parsed) ? null : parsed;
                }
                if (data.difficulty_level !== undefined && !data.difficulty_status_id) {
                    throw new ValidationError('Difficulty status is required.');
                }

                if (data.status_id) {
                    const targetStatus = await QuestionPaperStatus.findByPk(data.status_id, { transaction });
                    const isDraft = !targetStatus || (targetStatus.status_code || '').toUpperCase() === 'DRAFT' || Number(targetStatus.status_id) === 1;
                    if (!isDraft) {
                        const questionCount = await QuestionPaperQuestion.count({ where: { paper_id: id }, transaction });
                        if (questionCount === 0) {
                            throw new ValidationError('Cannot save paper in this status because no questions are assigned to this paper.');
                        }
                    }
                    if (targetStatus) {
                        const statusCode = (targetStatus.status_code || '').toUpperCase();
                        if (statusCode === 'APPROVED' || statusCode === 'PUBLISHED') {
                            await this.validatePaperApproval(id, data, transaction);
                        }
                    }
                }

                const designationId = data.designation_id;

                const paperData = { ...data };
                delete paperData.category_id;
                delete paperData.designation_id;

                const isRebuildRequested = Boolean(paperData.rebuild_paper);
                const isPolicyChanged = String(paper.policy_id || '') !== String(paperData.policy_id || '');

                delete paperData.rebuild_paper;

                await QuestionPaper.update(paperData, {
                    where: { paper_id: id },
                    transaction
                });

                await this.savePaperMappings(id, designationId, transaction);

                if (paperData.policy_id && (isRebuildRequested || isPolicyChanged || !paper.policy_id)) {
                    await this.applyPolicyToPaper(id, paperData.policy_id, transaction);
                }
            } else if (tabName === 'questions') {
                const { AssessmentCandidateResult } = require('../models');

                // Check if any student has submitted this paper
                const submittedCount = await AssessmentCandidatePaper.count({
                    where: {
                        paper_id: id,
                        submitted_at: { [Op.ne]: null }
                    },
                    transaction
                });

                if (submittedCount > 0) {
                    throw new ValidationError('Cannot update questions or sections because at least one candidate has already submitted their exam for this paper.');
                }

                // Check if any results have been generated for this paper
                const resultCount = await AssessmentCandidateResult.count({
                    include: [{
                        model: AssessmentCandidatePaper,
                        as: 'candidatePaper',
                        required: true,
                        where: { paper_id: id }
                    }],
                    transaction
                });

                if (resultCount > 0) {
                    throw new ValidationError('Cannot update questions or sections because results have already been generated for this paper.');
                }

                const incomingSections = data.sections || [];

                const currentStatus = await QuestionPaperStatus.findByPk(paper.status_id, { transaction });
                const isDraft = !currentStatus || (currentStatus.status_code || '').toUpperCase() === 'DRAFT' || Number(currentStatus.status_id) === 1;
                if (!isDraft) {
                    let totalIncomingQuestions = 0;
                    for (const sec of incomingSections) {
                        totalIncomingQuestions += (sec.questions || []).length;
                    }
                    if (totalIncomingQuestions === 0) {
                        throw new ValidationError('Cannot save paper because no questions are assigned, but the paper status is set to a status that requires questions.');
                    }
                }

                // 1. Fetch current sections in DB
                const currentSections = await QuestionPaperSection.findAll({
                    where: { paper_id: id },
                    transaction
                });

                // Fetch all existing question paper questions for this paper
                const allDbQuestions = await QuestionPaperQuestion.findAll({
                    where: { paper_id: id },
                    transaction
                });

                const dbQuestionsMap = new Map();
                for (const r of allDbQuestions) {
                    const key = `${r.section_id}_${r.question_id}`;
                    dbQuestionsMap.set(key, r);
                }

                // 2. Identify sections to delete
                const incomingSectionIds = incomingSections
                    .map(s => s.paper_section_id)
                    .filter(Boolean)
                    .map(Number);

                const sectionsToDelete = currentSections.filter(
                    cs => !incomingSectionIds.includes(cs.paper_section_id)
                );

                // 3. Save / Update incoming sections and their questions
                const keptKeys = new Set();

                for (let i = 0; i < incomingSections.length; i++) {
                    const sec = incomingSections[i];
                    if (!sec.name || !sec.name.trim()) {
                        throw new ValidationError('Section name is required.');
                    }
                    const fixedTime = sec.fixed_time != null ? parseInt(sec.fixed_time) : 2;
                    const maxMins = sec.max_allowed_minutes != null && sec.max_allowed_minutes !== '' ? parseInt(sec.max_allowed_minutes) : null;

                    if (fixedTime === 1) {
                        if (maxMins === null || isNaN(maxMins) || maxMins <= 0) {
                            throw new ValidationError(`Duration is required and must be greater than 0 for fixed-time section: "${sec.name}".`);
                        }
                    }

                    const sectionData = {
                        paper_id: id,
                        name: sec.name,
                        instruction_text: sec.instruction_text || null,
                        max_allowed_minutes: fixedTime === 1 ? maxMins : null,
                        fixed_time: fixedTime,
                        position: sec.position !== undefined ? parseFloat(sec.position) : (i + 1.0)
                    };

                    let sectionId = sec.paper_section_id;
                    if (sectionId) {
                        await QuestionPaperSection.update(sectionData, {
                            where: { paper_section_id: sectionId, paper_id: id },
                            transaction
                        });
                    } else {
                        const newSec = await QuestionPaperSection.create(sectionData, { transaction });
                        sectionId = newSec.paper_section_id;
                    }

                    const incomingQuestions = sec.questions || [];
                    for (const q of incomingQuestions) {
                        const key = `${sec.paper_section_id || 0}_${q.question_id}`;
                        const newKey = `${sectionId}_${q.question_id}`;
                        keptKeys.add(newKey);

                        if (sec.paper_section_id && dbQuestionsMap.has(key)) {
                            const existingRecord = dbQuestionsMap.get(key);
                            await existingRecord.update({
                                section_id: sectionId,
                                is_required: q.is_required !== undefined ? parseInt(q.is_required) : 1,
                                assigned_marks: q.assigned_marks !== undefined ? parseFloat(q.assigned_marks) : 0.00
                            }, { transaction });
                        } else {
                            await QuestionPaperQuestion.create({
                                paper_id: id,
                                section_id: sectionId,
                                question_id: q.question_id,
                                is_required: q.is_required !== undefined ? parseInt(q.is_required) : 1,
                                assigned_marks: q.assigned_marks !== undefined ? parseFloat(q.assigned_marks) : 0.00
                            }, { transaction });
                        }
                    }
                }

                // 4. Identify which questions need to be deleted
                const deleteIds = [];

                for (const r of allDbQuestions) {
                    const key = `${r.section_id}_${r.question_id}`;
                    if (!keptKeys.has(key)) {
                        deleteIds.push(r.paper_question_id);
                    }
                }

                if (deleteIds.length > 0) {
                    const candidatePaperCount = await AssessmentCandidatePaper.count({
                        where: { paper_id: id },
                        transaction
                    });
                    if (candidatePaperCount > 0) {
                        throw new ValidationError('Cannot remove questions because candidate papers have already been generated for this paper.');
                    }

                    const assessmentPaperCount = await AssessmentPaper.count({
                        where: { paper_id: id },
                        transaction
                    });
                    if (assessmentPaperCount > 0) {
                        throw new ValidationError('Cannot remove questions because this paper is already mapped to an assessment.');
                    }

                    const referencedAnswers = await AssessmentCandidateAnswer.findAll({
                        where: { paper_question_id: { [Op.in]: deleteIds } },
                        attributes: ['paper_question_id'],
                        raw: true,
                        transaction
                    });

                    if (referencedAnswers.length > 0) {
                        const referencedPaperQuestionIds = [...new Set(referencedAnswers.map(a => a.paper_question_id))];
                        const referencedQuestions = await QuestionPaperQuestion.findAll({
                            where: { paper_question_id: referencedPaperQuestionIds },
                            include: [{ model: Question, as: 'question', attributes: ['question_code'] }],
                            transaction
                        });
                        const codes = referencedQuestions.map(rq => rq.question?.question_code).filter(Boolean);
                        const codesStr = codes.length > 0 ? ` [${codes.join(', ')}]` : '';
                        throw new ValidationError(`Cannot remove question(s)${codesStr} because candidates have already answered them.`);
                    }

                    await QuestionPaperQuestion.destroy({
                        where: { paper_question_id: { [Op.in]: deleteIds } },
                        transaction
                    });
                }

                // 5. Delete removed sections
                if (sectionsToDelete.length > 0) {
                    const sectionIdsToDelete = sectionsToDelete.map(s => s.paper_section_id);
                    await QuestionPaperSection.destroy({
                        where: { paper_section_id: sectionIdsToDelete },
                        transaction
                    });
                }

                // 6. Calculate total section marks and update total_marks of the paper
                const questionsForPaper = await QuestionPaperQuestion.findAll({
                    where: { paper_id: id },
                    transaction
                });
                let totalSectionMarks = 0;
                for (const q of questionsForPaper) {
                    totalSectionMarks += parseFloat(q.assigned_marks || 0);
                }

                await QuestionPaper.update({ total_marks: totalSectionMarks }, {
                    where: { paper_id: id },
                    transaction
                });

                if (currentStatus) {
                    const statusCode = (currentStatus.status_code || '').toUpperCase();
                    if (statusCode === 'APPROVED' || statusCode === 'PUBLISHED') {
                        await this.validatePaperApproval(id, null, transaction);
                    }
                }

            } else {
                throw new ValidationError('Invalid tab name.');
            }

            await transaction.commit();
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async delete(id) {
        const paper = await QuestionPaper.findByPk(id);
        if (!paper) {
            throw new ValidationError('Question paper not found.');
        }
        await paper.update({ is_archived: 1 });
        return true;
    }

    async get({ filters = {}, page = 1, limit = 10, sort_by = 'paper_id', sort_dir = 'DESC' }) {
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
            { type: 'multiselect', column: 'paper_id', value: filters.paper_id || filters.id, cast: 'int' },
            { type: 'text', column: 'code', value: filters.code },
            { type: 'text', column: 'title', value: filters.title },
            { type: 'multiselect', column: 'designation_id', value: filters.designation_id, table: 'QuestionPaperDesignationMap', primaryKey: 'paper_id' },
            { type: 'multiselect', column: 'difficulty_status_id', value: filters.difficulty_status_id || filters.difficulty_level, cast: 'int' },
            { type: 'amount_range', column: 'total_marks', value: filters.total_marks },
            { type: 'number_range', column: 'duration_minutes', value: filters.duration_minutes },
            { type: 'multiselect', column: 'status_id', value: filters.status_id, cast: 'int' },
            { type: 'date_range', column: 'created_at', value: filters.created_at }
        ]);

        const sectionWhere = {};
        let hasSectionFilter = false;

        if (filters.section_name) {
            sectionWhere.name = { [Op.like]: `%${filters.section_name}%` };
            hasSectionFilter = true;
        }
        if (filters.section_fixed_time !== undefined && filters.section_fixed_time !== null && filters.section_fixed_time !== '') {
            sectionWhere.fixed_time = Number(filters.section_fixed_time);
            hasSectionFilter = true;
        }
        if (filters.section_duration) {
            const val = filters.section_duration;
            if (typeof val === 'object') {
                sectionWhere.max_allowed_minutes = {};
                if (val.min !== undefined && val.min !== '') sectionWhere.max_allowed_minutes[Op.gte] = Number(val.min);
                if (val.max !== undefined && val.max !== '') sectionWhere.max_allowed_minutes[Op.lte] = Number(val.max);
            } else if (val !== '') {
                sectionWhere.max_allowed_minutes = Number(val);
            }
            hasSectionFilter = true;
        }
        if (filters.section_instructions) {
            sectionWhere.instruction_text = { [Op.like]: `%${filters.section_instructions}%` };
            hasSectionFilter = true;
        }

        if (hasSectionFilter) {
            const matchingSections = await QuestionPaperSection.findAll({
                where: sectionWhere,
                attributes: ['paper_id'],
                raw: true
            });
            const matchingPaperIds = [...new Set(matchingSections.map(s => s.paper_id))];
            if (where.paper_id) {
                let existingIds = [];
                if (where.paper_id[Op.in]) {
                    existingIds = where.paper_id[Op.in];
                } else if (Array.isArray(where.paper_id)) {
                    existingIds = where.paper_id;
                } else {
                    existingIds = [where.paper_id];
                }
                where.paper_id = { [Op.in]: existingIds.map(Number).filter(id => matchingPaperIds.includes(id)) };
            } else {
                where.paper_id = { [Op.in]: matchingPaperIds };
            }
        }

        const ALLOWED_SORT_FIELDS = [
            'paper_id', 'code', 'title', 'difficulty_status_id',
            'total_marks', 'duration_minutes',
            'status_id', 'created_at'
        ];
        const ALLOWED_SORT_DIRS = ['ASC', 'DESC'];

        const orderBy = ALLOWED_SORT_FIELDS.includes(sort_by) ? sort_by : 'paper_id';
        const orderDir = ALLOWED_SORT_DIRS.includes(sort_dir.toUpperCase()) ? sort_dir.toUpperCase() : 'DESC';

        const offset = (page - 1) * limit;

        const { rows, count } = await QuestionPaper.findAndCountAll({
            where,
            include: [
                { model: Designation, as: 'designations', attributes: ['designation_id', 'name'], through: { attributes: [] } },
                { model: QuestionPaperStatus, as: 'status', attributes: ['status_id', 'display_label', 'is_editable', 'bgcolor', 'description'] },
                { model: Admin, as: 'creator', attributes: ['id', 'first_name', 'last_name'] },
                { model: DifficultyStatus, as: 'difficultyStatus', attributes: ['difficulty_status_id', 'display_label', 'bgcolor', 'description'] }
            ],
            distinct: true,
            subQuery: false,
            limit,
            offset,
            order: [[orderBy, orderDir]]
        });

        const paperIds = rows.map(r => r.paper_id);
        const questionCounts = paperIds.length > 0 ? await QuestionPaperQuestion.findAll({
            attributes: [
                'paper_id',
                [sequelize.fn('COUNT', sequelize.col('paper_question_id')), 'count']
            ],
            where: { paper_id: { [Op.in]: paperIds } },
            group: ['paper_id'],
            raw: true
        }) : [];

        const countMap = {};
        questionCounts.forEach(c => {
            countMap[c.paper_id] = parseInt(c.count) || 0;
        });

        const sections = paperIds.length > 0 ? await QuestionPaperSection.findAll({
            where: { paper_id: paperIds },
            attributes: ['paper_section_id', 'paper_id', 'name', 'instruction_text', 'max_allowed_minutes', 'fixed_time'],
            order: [['position', 'ASC'], ['paper_section_id', 'ASC']]
        }) : [];

        // Fetch per-section question counts and marks totals
        const sectionIds = sections.map(s => s.paper_section_id);
        const sectionQuestionAgg = sectionIds.length > 0 ? await QuestionPaperQuestion.findAll({
            attributes: [
                'section_id',
                [sequelize.fn('COUNT', sequelize.col('paper_question_id')), 'q_count'],
                [sequelize.fn('SUM', sequelize.col('assigned_marks')), 'marks_total']
            ],
            where: { section_id: { [Op.in]: sectionIds } },
            group: ['section_id'],
            raw: true
        }) : [];

        const sectionAggMap = {};
        for (const agg of sectionQuestionAgg) {
            sectionAggMap[agg.section_id] = {
                q_count: parseInt(agg.q_count) || 0,
                marks_total: parseFloat(agg.marks_total) || 0
            };
        }

        const sectionsByPaper = {};
        for (const sec of sections) {
            if (!sectionsByPaper[sec.paper_id]) {
                sectionsByPaper[sec.paper_id] = [];
            }
            const agg = sectionAggMap[sec.paper_section_id] || { q_count: 0, marks_total: 0 };
            sectionsByPaper[sec.paper_id].push({
                ...sec.toJSON(),
                q_count: agg.q_count,
                marks_total: agg.marks_total
            });
        }

        const stripHtml = (html) => {
            if (!html) return '—';
            const stripped = html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
            if (!stripped) return '—';
            if (stripped.length > 80) {
                return stripped.substring(0, 80) + '...';
            }
            return stripped;
        };

        const formattedRows = [];
        for (const row of rows) {
            const raw = row.toJSON();
            const designationName = (raw.designations || []).map(d => d.name).join(', ') || '—';
            const statusLabel = raw.status?.display_label || '—';
            const statusBgcolor = raw.status?.bgcolor || null;
            const statusDescription = raw.status?.description || null;
            const difficultyStatusId = raw.difficultyStatus?.display_label || '—';
            const difficultyLevel = raw.difficultyStatus?.display_label || '—';
            const difficultyBgcolor = raw.difficultyStatus?.bgcolor || null;
            const difficultyDescription = raw.difficultyStatus?.description || null;
            const createdBy = raw.creator ? `${raw.creator.first_name} ${raw.creator.last_name}`.trim() : '—';
            const isEditable = raw.status ? raw.status.is_editable : 1;
            const mappedQuestions = countMap[raw.paper_id] || 0;

            const paperSections = sectionsByPaper[raw.paper_id] || [];
            if (paperSections.length === 0) {
                formattedRows.push({
                    ...raw,
                    id: raw.paper_id,
                    designation_name: designationName,
                    status_id: statusLabel,
                    status_label: statusLabel,
                    status_bgcolor: statusBgcolor,
                    status_description: statusDescription,
                    difficulty_status_id: difficultyStatusId,
                    difficulty_level: difficultyLevel,
                    difficulty_status_bgcolor: difficultyBgcolor,
                    difficulty_status_description: difficultyDescription,
                    created_by: createdBy,
                    mapped_questions: mappedQuestions,
                    is_editable: isEditable,
                    section_name: '—',
                    section_fixed_time: null,
                    section_duration: '—',
                    section_instructions: '—',
                    section_mapped_questions: 0,
                    section_mapped_marks: '—'
                });
            } else {
                for (const sec of paperSections) {
                    formattedRows.push({
                        ...raw,
                        id: raw.paper_id,
                        designation_name: designationName,
                        status_id: statusLabel,
                        status_label: statusLabel,
                        status_bgcolor: statusBgcolor,
                        status_description: statusDescription,
                        difficulty_status_id: difficultyStatusId,
                        difficulty_level: difficultyLevel,
                        difficulty_status_bgcolor: difficultyBgcolor,
                        difficulty_status_description: difficultyDescription,
                        created_by: createdBy,
                        mapped_questions: mappedQuestions,
                        is_editable: isEditable,
                        section_name: sec.name || '—',
                        section_fixed_time: sec.fixed_time,
                        section_duration: sec.max_allowed_minutes != null ? `${sec.max_allowed_minutes} Min` : '—',
                        section_instructions: stripHtml(sec.instruction_text),
                        section_mapped_questions: sec.q_count || 0,
                        section_mapped_marks: sec.marks_total != null ? Number(sec.marks_total).toFixed(2) : '0.00'
                    });
                }
            }
        }

        const options = await this.getOptions();

        return {
            grid_rows: formattedRows,
            categoryOptions: options.categoryOptions,
            statusOptions: options.statusOptions,
            policyOptions: options.policyOptions,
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

    async getSectionWisePaperDetails(id) {
        const paper = await this.getQuestionPaperById(id);
        if (!paper) {
            throw new ValidationError('Question paper not found.');
        }

        const [sections, executionEnvironments] = await Promise.all([
            QuestionPaperSection.findAll({
                where: { paper_id: id },
                order: [['position', 'ASC']],
                include: [
                    {
                        model: QuestionPaperQuestion,
                        as: 'paperQuestions',
                        include: [
                            {
                                model: Question,
                                as: 'question',
                                include: [
                                    { model: QuestionOption, as: 'options' },
                                    { model: DifficultyStatus, as: 'difficultyStatus' },
                                    { model: QuestionType, as: 'questionType' },
                                    { model: QuestionTestCase, as: 'testCases' }
                                ]
                            }
                        ]
                    }
                ]
            }),
            ExecutionEnvironment.findAll({ raw: true })
        ]);

        const execEnvMap = {};
        for (const ee of executionEnvironments) {
            execEnvMap[ee.runtime_code] = ee.runtime_name;
        }

        // Assemble with full structural snapshot info
        const resultSections = sections.map(sec => {
            const s = sec.toJSON();
            s.questions = (s.paperQuestions || []).map(pq => {
                const q = pq.question || {};
                const options = (q.options || []).map(o => ({
                    ...o,
                    option_text: Helper.cleanMediaUrls(o.option_text)
                })).sort((a, b) => {
                    const posA = a.position !== undefined && a.position !== null ? parseFloat(a.position) : 0;
                    const posB = b.position !== undefined && b.position !== null ? parseFloat(b.position) : 0;
                    if (posA !== posB) return posA - posB;
                    const keyA = (a.option_key || '').toUpperCase();
                    const keyB = (b.option_key || '').toUpperCase();
                    if (keyA && keyB) return keyA.localeCompare(keyB);
                    return (a.option_id || 0) - (b.option_id || 0);
                });
                const testCases = q.testCases || [];

                let answerLanguageLabel = '';
                if (q.config_json) {
                    try {
                        const parsed = typeof q.config_json === 'string' ? JSON.parse(q.config_json) : q.config_json;
                        const langCode = parsed?.answer_language;
                        if (langCode) {
                            answerLanguageLabel = execEnvMap[langCode] || langCode;
                        }
                    } catch (e) {
                        // ignore
                    }
                }

                return {
                    paper_question_id: pq.paper_question_id,
                    question_id: pq.question_id,
                    assigned_marks: pq.assigned_marks,
                    is_required: pq.is_required,
                    question_text: Helper.cleanMediaUrls(q.question_text || '—'),
                    question_code: q.question_code || '—',
                    difficulty_level: q.difficultyStatus?.display_label || '—',
                    question_type: q.questionType ? {
                        type_code: q.questionType.type_code,
                        type_name: q.questionType.type_name
                    } : null,
                    answer_explanation: Helper.cleanMediaUrls(q.answer_explanation || ''),
                    answer_text: q.answer_text || '',
                    config_json: q.config_json || null,
                    answer_language_label: answerLanguageLabel,
                    options: options,
                    test_cases: testCases
                };
            }).sort((a, b) => a.paper_question_id - b.paper_question_id);
            delete s.paperQuestions;
            return s;
        });

        const paperData = paper.toJSON();
        paperData.category_name = (paperData.categories || []).map(c => c.category_name).join(', ') || '—';
        paperData.designation_name = (paperData.designations || []).map(d => d.name).join(', ') || '—';
        paperData.status_label = paperData.status?.display_label || '—';

        return {
            paper: paperData,
            sections: resultSections
        };
    }

    async getQuestionPaperStatusOptions(ids = null) {
        const statuses = await QuestionPaperStatus.findAll({
            order: [['status_id', 'ASC']],
            raw: true
        });

        let allowedStatusIds = null;

        if (ids) {
            const idList = (Array.isArray(ids) ? ids : String(ids).split(',')).map(Number).filter(Boolean);
            if (idList.length > 0) {
                const papers = await QuestionPaper.findAll({
                    where: { paper_id: idList },
                    attributes: ['status_id'],
                    raw: true
                });

                for (const paper of papers) {
                    const currentStatusId = paper.status_id;
                    const statusRecord = statuses.find(s => s.status_id === currentStatusId);
                    const nextIds = statusRecord && Array.isArray(statusRecord.next_status_ids)
                        ? statusRecord.next_status_ids.map(Number)
                        : [];

                    // Allow the current status of each paper to stay selectable
                    const paperAllowed = new Set([...nextIds, currentStatusId]);

                    if (allowedStatusIds === null) {
                        allowedStatusIds = paperAllowed;
                    } else {
                        // Intersection of allowed statuses across all selected papers
                        allowedStatusIds = new Set([...allowedStatusIds].filter(x => paperAllowed.has(x)));
                    }
                }
            }
        }

        return statuses.map(s => ({
            value: String(s.status_id),
            label: s.display_label,
            disabled: allowedStatusIds !== null ? !allowedStatusIds.has(s.status_id) : false
        }));
    }

    async validatePaperApproval(paperId, incomingData = null, transaction = null) {
        const paper = await QuestionPaper.findByPk(paperId, { transaction });
        if (!paper) {
            throw new ValidationError('Question paper not found.');
        }

        let expectedTotalMarks = paper.total_marks;
        let expectedDuration = paper.duration_minutes;

        if (incomingData) {
            if ('total_marks' in incomingData) {
                expectedTotalMarks = incomingData.total_marks !== '' && incomingData.total_marks !== null
                    ? parseFloat(incomingData.total_marks)
                    : null;
            }
            if ('duration_minutes' in incomingData) {
                expectedDuration = incomingData.duration_minutes !== '' && incomingData.duration_minutes !== null
                    ? parseInt(incomingData.duration_minutes)
                    : null;
            }
        }

        const questions = await QuestionPaperQuestion.findAll({
            where: { paper_id: paperId },
            transaction
        });
        let actualTotalMarks = 0;
        for (const q of questions) {
            actualTotalMarks += parseFloat(q.assigned_marks || 0);
        }

        const sections = await QuestionPaperSection.findAll({
            where: { paper_id: paperId },
            transaction
        });
        let actualDuration = 0;
        for (const s of sections) {
            if (s.fixed_time === 1) {
                actualDuration += parseInt(s.max_allowed_minutes || 0);
            }
        }

        const expectedTotalMarksFormatted = parseFloat(expectedTotalMarks || 0).toFixed(2);
        const actualTotalMarksFormatted = parseFloat(actualTotalMarks || 0).toFixed(2);

        const expectedDurationVal = parseInt(expectedDuration || 0);
        const actualDurationVal = parseInt(actualDuration || 0);

        if (expectedTotalMarksFormatted !== actualTotalMarksFormatted || actualDurationVal > expectedDurationVal) {
            const reasons = [];
            if (expectedTotalMarksFormatted !== actualTotalMarksFormatted) {
                reasons.push(`Total marks mismatch: paper has ${expectedTotalMarksFormatted} marks, but sum of questions is ${actualTotalMarksFormatted} marks.`);
            }
            if (actualDurationVal > expectedDurationVal) {
                reasons.push(`Duration mismatch: sum of fixed-time sections (${actualDurationVal} minutes) must be less than or equal to the paper duration (${expectedDurationVal} minutes).`);
            }
            throw new ValidationError(`Validation failed for APPROVED status. Reason: ${reasons.join(' ')}`);
        }
    }

    async massUpdateStatus(ids, status) {
        const targetStatus = await QuestionPaperStatus.findByPk(status);
        if (targetStatus) {
            const isDraft = (targetStatus.status_code || '').toUpperCase() === 'DRAFT' || Number(targetStatus.status_id) === 1;
            if (!isDraft) {
                for (const id of ids) {
                    const questionCount = await QuestionPaperQuestion.count({ where: { paper_id: id } });
                    if (questionCount === 0) {
                        throw new ValidationError(`Cannot update status because question paper (ID: ${id}) has no questions assigned.`);
                    }
                }
            }
            const statusCode = (targetStatus.status_code || '').toUpperCase();
            if (statusCode === 'APPROVED' || statusCode === 'PUBLISHED') {
                for (const id of ids) {
                    await this.validatePaperApproval(id);
                }
            }
        }
        return await QuestionPaper.update({ status_id: status }, { where: { paper_id: ids } });
    }

    async massUnarchive(ids) {
        if (!ids || !Array.isArray(ids) || ids.length === 0) {
            throw new ValidationError('ids array is required.');
        }
        const [affectedCount] = await QuestionPaper.update(
            { is_archived: 0 },
            { where: { paper_id: ids } }
        );
        return { restoredCount: affectedCount };
    }

    async massDelete(ids) {
        if (!ids || !Array.isArray(ids) || ids.length === 0) {
            throw new ValidationError('ids array is required.');
        }

        const papers = await QuestionPaper.findAll({
            where: { paper_id: ids },
            include: [{
                model: QuestionPaperStatus,
                as: 'status'
            }]
        });

        const deletableIds = [];
        let skippedCount = 0;

        for (const paper of papers) {
            const status = paper.status;
            if (status && status.is_deletable === 0) {
                skippedCount++;
            } else {
                deletableIds.push(paper.paper_id);
            }
        }

        let deletedCount = 0;
        if (deletableIds.length > 0) {
            const [affectedCount] = await QuestionPaper.update(
                { is_archived: 1 },
                { where: { paper_id: deletableIds } }
            );
            deletedCount = affectedCount;
        }

        return { deletedCount, skippedCount };
    }

}

module.exports = new QuestionPaperService();
