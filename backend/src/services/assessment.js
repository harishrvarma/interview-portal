'use strict';

const {
    Assessment,
    AssessmentTemplate,
    AssessmentStatus,
    AssessmentType,
    Admin,
    Category,
    Designation,
    AssessmentCategoryMap,
    AssessmentDesignationMap,
    AssessmentCollegeMap,
    AssessmentCourseMap,
    AssessmentBranchMap,
    CollegeCourseBranchMap,
    College,
    CollegeCourse,
    CollegeCourseBranch,
    AssessmentPaper,
    QuestionPaper,
    QuestionPaperStatus,
    AssessmentCandidate,
    AssessmentCandidatePaper,
    AssessmentCandidateAnswer,
    AssessmentCandidateResult,
    AssessmentStatusRule,
    sequelize
} = require('../models');
const coreService = require('./core');
const Helper = require('../helpers/data');
const { ValidationError } = require('../utils/errors');
const { Op } = require('sequelize');

class AssessmentService {
    async getOptions() {
        const [
            templateOptions,
            statusOptions,
            adminOptions,
            categoryOptions,
            designationOptions,
            collegeOptions,
            typeOptions
        ] = await Promise.all([
            Helper.getColumnOptions('template_id'),
            Helper.getColumnOptions('assessment_status_id'),
            Helper.getColumnOptions('created_by_id'),
            Helper.getColumnOptions('category_id'),
            Helper.getColumnOptions('designation_id'),
            Helper.getColumnOptions('mapped_college_id'),
            Helper.getColumnOptions('assessment_type_id')
        ]);

        return {
            templateOptions,
            statusOptions,
            adminOptions,
            categoryOptions,
            designationOptions,
            collegeOptions,
            typeOptions,
            registrationOptions: [
                { value: '1', label: 'Yes' },
                { value: '0', label: 'No' }
            ]
        };
    }

    async getMappedRelations(collegeIds, courseIds = null) {
        const collegeCourseBranchMapService = require('./college/course/branch/collegeCourseBranchMap');
        return await collegeCourseBranchMapService.getMappedRelationsOptions(collegeIds, courseIds);
    }

    async getAssessmentById(id) {
        return await Assessment.findByPk(id, {
            include: [
                { model: AssessmentTemplate, as: 'template', attributes: ['template_id', 'title'] },
                { model: AssessmentStatus, as: 'status', attributes: ['status_id', 'display_label'] },
                { model: Admin, as: 'creator', attributes: ['id', 'first_name', 'last_name'] },
                { model: Admin, as: 'approver', attributes: ['id', 'first_name', 'last_name'] }
            ]
        });
    }

    async getAssessmentTab(id, tabName) {
        const assessment = await this.getAssessmentById(id);
        if (!assessment) {
            throw new ValidationError('Drive not found');
        }

        if (tabName === 'info') {
            const [categories, designations, colleges, courses, branches] = await Promise.all([
                AssessmentCategoryMap.findAll({ where: { assessment_id: id }, attributes: ['category_id'], raw: true }),
                AssessmentDesignationMap.findAll({ where: { assessment_id: id }, attributes: ['designation_id'], raw: true }),
                AssessmentCollegeMap.findAll({ where: { assessment_id: id }, attributes: ['college_id'], raw: true }),
                AssessmentCourseMap.findAll({ where: { assessment_id: id }, attributes: ['course_id'], raw: true }),
                AssessmentBranchMap.findAll({ where: { assessment_id: id }, attributes: ['branch_id'], raw: true })
            ]);

            return {
                assessment,
                category_ids: categories.map(c => c.category_id),
                designation_ids: designations.map(d => d.designation_id),
                college_ids: colleges.map(c => c.college_id),
                course_ids: courses.map(c => c.course_id),
                branch_ids: branches.map(b => b.branch_id)
            };
        } else if (tabName === 'mapping') {
            const [colleges, courses, branches] = await Promise.all([
                AssessmentCollegeMap.findAll({ where: { assessment_id: id }, attributes: ['college_id'], raw: true }),
                AssessmentCourseMap.findAll({ where: { assessment_id: id }, attributes: ['course_id'], raw: true }),
                AssessmentBranchMap.findAll({ where: { assessment_id: id }, attributes: ['branch_id'], raw: true })
            ]);

            return {
                college_ids: colleges.map(c => c.college_id),
                course_ids: courses.map(c => c.course_id),
                branch_ids: branches.map(b => b.branch_id)
            };
        } else if (tabName === 'papers') {
            const [mappedPapers, availablePapers] = await Promise.all([
                AssessmentPaper.findAll({
                    where: { assessment_id: id },
                    include: [
                        {
                            model: QuestionPaper,
                            as: 'paper',
                            attributes: ['title', 'duration_minutes', 'total_marks', 'is_archived']
                        }
                    ],
                    order: [['assessment_paper_id', 'DESC']]
                }),
                QuestionPaper.findAll({
                    include: [{
                        model: QuestionPaperStatus,
                        as: 'status',
                        required: true,
                        where: { is_selectable: 1 },
                        attributes: []
                    }],
                    where: {
                        status_id: { [Op.ne]: null },
                        is_archived: 0
                    },
                    attributes: ['paper_id', 'title', 'duration_minutes', 'total_marks'],
                    order: [['title', 'ASC']]
                })
            ]);

            return {
                mapped_papers: mappedPapers.map(mp => {
                    const json = mp.toJSON();
                    return {
                        ...json,
                        title: mp.paper?.title || '',
                        duration_minutes: mp.paper?.duration_minutes || 0,
                        total_marks: mp.paper?.total_marks != null ? parseFloat(mp.paper.total_marks) : 0,
                        is_archived: mp.paper?.is_archived || 0
                    };
                }),
                paper_options: availablePapers.map(p => {
                    const marks = p.total_marks != null ? parseFloat(p.total_marks) : 0;
                    const mins = p.duration_minutes || 0;
                    return {
                        value: String(p.paper_id),
                        label: p.title,
                        total_marks: marks,
                        duration_minutes: mins
                    };
                })
            };
        } else {
            throw new ValidationError('Invalid tab name');
        }
    }

    async generateUniqueUrlKey() {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        const generate = () => Array.from({ length: 16 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
        let key, exists;
        do {
            key = generate();
            exists = await Assessment.findOne({ where: { registration_url_key: key }, attributes: ['assessment_id'] });
        } while (exists);
        return key;
    }

    async generateUniquePaperUrlKey() {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        const generate = () => Array.from({ length: 16 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
        let key, exists;
        do {
            key = generate();
            exists = await AssessmentPaper.findOne({ where: { url_key: key }, attributes: ['assessment_paper_id'] });
        } while (exists);
        return key;
    }

    async checkDuplicateCode(code, excludeId = null) {
        const whereClause = { assessment_code: code };
        if (excludeId) {
            whereClause.assessment_id = { [Op.ne]: excludeId };
        }
        const existing = await Assessment.findOne({ where: whereClause });
        if (existing) {
            throw new ValidationError('Drive with this code already exists.');
        }
    }

    async validateTechnicalDesignations(designationIds, categoryIds) {
        if (!Array.isArray(designationIds) || designationIds.length === 0) {
            throw new ValidationError('Validation failed', [{ field: 'designation_ids', message: 'At least one designation is required.' }]);
        }

        const designations = await Designation.findAll({
            where: {
                designation_id: designationIds,
                is_technical: 1
            }
        });

        if (designations.length > 0) {
            if (!Array.isArray(categoryIds) || categoryIds.length === 0) {
                throw new ValidationError('Validation failed', [{ field: 'category_ids', message: 'Technology is required for technical designations.' }]);
            }
        }
    }

    validateInfoTab(data) {
        data.registration_required = 1;
        if (data.registration_start_at === 'Invalid date' || data.registration_start_at === '') {
            data.registration_start_at = null;
        }
        if (data.registration_end_at === 'Invalid date' || data.registration_end_at === '') {
            data.registration_end_at = null;
        }

        const errors = [];
        if (!data.assessment_code || !data.assessment_code.trim()) {
            errors.push({ field: 'assessment_code', message: 'Drive code is required.' });
        }
        if (!data.title || !data.title.trim()) {
            errors.push({ field: 'title', message: 'Title is required.' });
        }

        if (!data.college_ids || !Array.isArray(data.college_ids) || data.college_ids.length === 0) {
            errors.push({ field: 'college_ids', message: 'College is required.' });
        }
        if (!data.course_ids || !Array.isArray(data.course_ids) || data.course_ids.length === 0) {
            errors.push({ field: 'course_ids', message: 'Course is required.' });
        }
        if (!data.branch_ids || !Array.isArray(data.branch_ids) || data.branch_ids.length === 0) {
            errors.push({ field: 'branch_ids', message: 'Branch is required.' });
        }
        if (!data.registration_url_key || !data.registration_url_key.trim()) {
            errors.push({ field: 'registration_url_key', message: 'Registration URL Key is required.' });
        }
        if (!data.registration_start_at) {
            errors.push({ field: 'registration_start_at', message: 'Registration Start At is required.' });
        }
        if (!data.registration_end_at) {
            errors.push({ field: 'registration_end_at', message: 'Registration End At is required.' });
        }

        if (data.registration_start_at && data.registration_end_at) {
            const rStart = new Date(data.registration_start_at);
            const rEnd = new Date(data.registration_end_at);
            if (!isNaN(rStart.getTime()) && !isNaN(rEnd.getTime()) && rStart.getTime() > rEnd.getTime()) {
                errors.push({ field: 'registration_start_at', message: 'Registration Start At cannot be greater than Registration End At.' });
                errors.push({ field: 'registration_end_at', message: 'Registration End At cannot be less than Registration Start At.' });
            }
        }

        if (errors.length > 0) {
            throw new ValidationError('Validation failed', errors);
        }
    }

    async create(data) {
        await this.checkDuplicateCode(data.assessment_code);
        this.validateInfoTab(data);
        await this.validateTechnicalDesignations(data.designation_ids, data.category_ids);

        const transaction = await sequelize.transaction();
        try {
            const assessment = await Assessment.create(data, { transaction });

            if (Array.isArray(data.category_ids) && data.category_ids.length > 0) {
                const categoryMaps = data.category_ids.map(cid => ({
                    assessment_id: assessment.assessment_id,
                    category_id: cid
                }));
                await AssessmentCategoryMap.bulkCreate(categoryMaps, { transaction });
            }

            if (Array.isArray(data.designation_ids) && data.designation_ids.length > 0) {
                const designationMaps = data.designation_ids.map(did => ({
                    assessment_id: assessment.assessment_id,
                    designation_id: did
                }));
                await AssessmentDesignationMap.bulkCreate(designationMaps, { transaction });
            }

            // In case mapping tab data is provided on create
            if (Array.isArray(data.college_ids) && data.college_ids.length > 0) {
                const collegeMaps = data.college_ids.map(cid => ({
                    assessment_id: assessment.assessment_id,
                    college_id: cid
                }));
                await AssessmentCollegeMap.bulkCreate(collegeMaps, { transaction });
            }

            if (Array.isArray(data.course_ids) && data.course_ids.length > 0) {
                const courseMaps = data.course_ids.map(cid => ({
                    assessment_id: assessment.assessment_id,
                    course_id: cid
                }));
                await AssessmentCourseMap.bulkCreate(courseMaps, { transaction });
            }

            if (Array.isArray(data.branch_ids) && data.branch_ids.length > 0) {
                const branchMaps = data.branch_ids.map(bid => ({
                    assessment_id: assessment.assessment_id,
                    branch_id: bid
                }));
                await AssessmentBranchMap.bulkCreate(branchMaps, { transaction });
            }

            await transaction.commit();
            return assessment;
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async update(id, tabName, data) {
        const assessment = await Assessment.findByPk(id);
        if (!assessment) {
            throw new ValidationError('Drive not found');
        }

        // Check if current status allows editing
        if (assessment.assessment_status_id) {
            const status = await AssessmentStatus.findByPk(assessment.assessment_status_id, { attributes: ['is_editable'] });
            if (status && status.is_editable !== 1) {
                throw new ValidationError('This drive cannot be edited because its current status does not allow editing.');
            }
        }

        if (tabName === 'info') {
            this.validateInfoTab(data);
            await this.validateTechnicalDesignations(data.designation_ids, data.category_ids);
        }

        const transaction = await sequelize.transaction();
        try {
            if (tabName === 'info') {
                if (data.assessment_code) {
                    await this.checkDuplicateCode(data.assessment_code, id);
                }
                await Assessment.update(data, { where: { assessment_id: id }, transaction });

                // Sync categories
                await AssessmentCategoryMap.destroy({ where: { assessment_id: id }, transaction });
                if (Array.isArray(data.category_ids) && data.category_ids.length > 0) {
                    const categoryMaps = data.category_ids.map(cid => ({
                        assessment_id: id,
                        category_id: cid
                    }));
                    await AssessmentCategoryMap.bulkCreate(categoryMaps, { transaction });
                }

                // Sync designations
                await AssessmentDesignationMap.destroy({ where: { assessment_id: id }, transaction });
                if (Array.isArray(data.designation_ids) && data.designation_ids.length > 0) {
                    const designationMaps = data.designation_ids.map(did => ({
                        assessment_id: id,
                        designation_id: did
                    }));
                    await AssessmentDesignationMap.bulkCreate(designationMaps, { transaction });
                }

                // Sync colleges
                await AssessmentCollegeMap.destroy({ where: { assessment_id: id }, transaction });
                if (Array.isArray(data.college_ids) && data.college_ids.length > 0) {
                    const collegeMaps = data.college_ids.map(cid => ({
                        assessment_id: id,
                        college_id: cid
                    }));
                    await AssessmentCollegeMap.bulkCreate(collegeMaps, { transaction });
                }

                // Sync courses
                await AssessmentCourseMap.destroy({ where: { assessment_id: id }, transaction });
                if (Array.isArray(data.course_ids) && data.course_ids.length > 0) {
                    const courseMaps = data.course_ids.map(cid => ({
                        assessment_id: id,
                        course_id: cid
                    }));
                    await AssessmentCourseMap.bulkCreate(courseMaps, { transaction });
                }

                // Sync branches
                await AssessmentBranchMap.destroy({ where: { assessment_id: id }, transaction });
                if (Array.isArray(data.branch_ids) && data.branch_ids.length > 0) {
                    const branchMaps = data.branch_ids.map(bid => ({
                        assessment_id: id,
                        branch_id: bid
                    }));
                    await AssessmentBranchMap.bulkCreate(branchMaps, { transaction });
                }
            } else if (tabName === 'mapping') {
                // Sync colleges
                await AssessmentCollegeMap.destroy({ where: { assessment_id: id }, transaction });
                if (Array.isArray(data.college_ids) && data.college_ids.length > 0) {
                    const collegeMaps = data.college_ids.map(cid => ({
                        assessment_id: id,
                        college_id: cid
                    }));
                    await AssessmentCollegeMap.bulkCreate(collegeMaps, { transaction });
                }

                // Sync courses
                await AssessmentCourseMap.destroy({ where: { assessment_id: id }, transaction });
                if (Array.isArray(data.course_ids) && data.course_ids.length > 0) {
                    const courseMaps = data.course_ids.map(cid => ({
                        assessment_id: id,
                        course_id: cid
                    }));
                    await AssessmentCourseMap.bulkCreate(courseMaps, { transaction });
                }

                // Sync branches
                await AssessmentBranchMap.destroy({ where: { assessment_id: id }, transaction });
                if (Array.isArray(data.branch_ids) && data.branch_ids.length > 0) {
                    const branchMaps = data.branch_ids.map(bid => ({
                        assessment_id: id,
                        branch_id: bid
                    }));
                    await AssessmentBranchMap.bulkCreate(branchMaps, { transaction });
                }
            } else if (tabName === 'papers') {
                const papers = data.papers || [];
                if (papers.length === 0) {
                    throw new ValidationError('Validation failed', [{
                        field: 'papers',
                        message: 'You have not mapped any Question paper to Drive, please links some paper to save.'
                    }]);
                }

                // Validate paper timings before making any changes
                const keepPaperIds = papers.map(p => p.paper_id).filter(Boolean);
                const questionPapers = await QuestionPaper.findAll({
                    where: { paper_id: keepPaperIds },
                    attributes: ['paper_id', 'title', 'duration_minutes']
                });
                const qpMap = {};
                questionPapers.forEach(qp => {
                    qpMap[qp.paper_id] = qp;
                });

                const validationErrors = [];
                for (const p of papers) {
                    if (!p.exam_date || !p.exam_start_time || !p.exam_end_time) {
                        validationErrors.push({
                            field: `papers_${p.paper_id}_exam_date`,
                            message: `Exam schedule (Date, Start Time, and End Time) is required for paper "${qpMap[p.paper_id]?.title || ''}".`
                        });
                    } else {
                        if (p.exam_start_time >= p.exam_end_time) {
                            validationErrors.push({
                                field: `papers_${p.paper_id}_exam_end_time`,
                                message: `End Time must be after Start Time for paper "${qpMap[p.paper_id]?.title || ''}".`
                            });
                        } else {
                            const [startH, startM] = p.exam_start_time.split(':').map(Number);
                            const [endH, endM] = p.exam_end_time.split(':').map(Number);
                            const duration = (endH * 60 + endM) - (startH * 60 + startM);
                            const paperDuration = qpMap[p.paper_id]?.duration_minutes || 0;
                            if (duration < paperDuration) {
                                validationErrors.push({
                                    field: `papers_${p.paper_id}_exam_end_time`,
                                    message: `Assessment paper timing duration (${duration} minutes) must be greater than or equal to the question paper total duration (${paperDuration} minutes).`
                                });
                            }
                        }
                        if (assessment.registration_end_at) {
                            const examStart = new Date(`${p.exam_date}T${p.exam_start_time}`);
                            const regEnd = new Date(assessment.registration_end_at);
                            if (!isNaN(examStart.getTime()) && !isNaN(regEnd.getTime())) {
                                if (examStart <= regEnd) {
                                    validationErrors.push({
                                        field: `papers_${p.paper_id}_exam_date`,
                                        message: `Exam start must be after the drive's registration close time for paper "${qpMap[p.paper_id]?.title || ''}".`
                                    });
                                }
                            }
                        }
                    }
                }
                if (validationErrors.length > 0) {
                    throw new ValidationError('Validation failed', validationErrors);
                }

                // 1. Delete papers that are not in the new list
                await AssessmentPaper.destroy({
                    where: {
                        assessment_id: id,
                        paper_id: { [Op.notIn]: keepPaperIds }
                    },
                    transaction
                });

                // 2. For each paper, upsert
                for (const p of papers) {
                    const existing = await AssessmentPaper.findOne({
                        where: { assessment_id: id, paper_id: p.paper_id },
                        transaction
                    });

                    const paperData = {
                        assessment_id: id,
                        paper_id: p.paper_id,
                        url_key: p.url_key || null,
                        passing_percentage: (p.passing_percentage != null && p.passing_percentage !== "") ? parseFloat(p.passing_percentage) : 40,
                        shuffle_questions: p.shuffle_questions != null ? parseInt(p.shuffle_questions) : 1,
                        shuffle_options: p.shuffle_options != null ? parseInt(p.shuffle_options) : 1,
                        negative_marking_enabled: p.negative_marking_enabled != null ? parseInt(p.negative_marking_enabled) : 0,
                        negative_mark_percentage: p.negative_mark_percentage != null ? parseFloat(p.negative_mark_percentage) : 0,
                        auto_submit_on_violation: p.auto_submit_on_violation != null ? parseInt(p.auto_submit_on_violation) : 0,
                        instructions: p.instructions || null,
                        exam_date: p.exam_date || null,
                        exam_start_time: p.exam_start_time || null,
                        exam_end_time: p.exam_end_time || null,
                        is_active: p.is_active != null ? parseInt(p.is_active) : 1,
                    };


                    if (existing) {
                        const formatVal = val => (val === undefined || val === null) ? '' : String(val).trim();
                        let timeOrDateChanged = false;
                        if (formatVal(existing.exam_date) !== formatVal(p.exam_date) ||
                            formatVal(existing.exam_start_time) !== formatVal(p.exam_start_time) ||
                            formatVal(existing.exam_end_time) !== formatVal(p.exam_end_time)) {
                            timeOrDateChanged = true;
                        }

                        await existing.update(paperData, { transaction });

                        if (timeOrDateChanged) {
                            const candidate_start_at = (p.exam_date && p.exam_start_time) ? new Date(`${p.exam_date}T${p.exam_start_time}`) : null;
                            const candidate_end_at = (p.exam_date && p.exam_end_time) ? new Date(`${p.exam_date}T${p.exam_end_time}`) : null;

                            await AssessmentCandidatePaper.update({
                                candidate_start_at,
                                candidate_end_at
                            }, {
                                where: { assessment_paper_id: existing.assessment_paper_id },
                                transaction
                            });
                        }
                    } else {
                        await AssessmentPaper.create(paperData, { transaction });
                    }
                }
            } else {
                throw new ValidationError('Invalid tab name');
            }

            await transaction.commit();
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async delete(id) {
        const assessment = await Assessment.findByPk(id);
        if (!assessment) {
            throw new ValidationError('Drive not found');
        }
        await assessment.update({ is_archived: 1 });
        return true;
    }

    async get({ filters = {}, page = 1, limit = 10, sort_by = 'assessment_id', sort_dir = 'DESC' }) {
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
            { type: 'multiselect', column: 'assessment_id', value: filters.assessment_id || filters.id, cast: 'int' },
            { type: 'multiselect', column: 'template_id', value: filters.template_id, cast: 'int' },
            { type: 'text', column: 'assessment_code', value: filters.assessment_code },
            { type: 'text', column: 'title', value: filters.title },
            { type: 'text', column: 'description', value: filters.description },
            { type: 'multiselect', column: 'assessment_type_id', value: filters.assessment_type_id, cast: 'int' },
            { type: 'number_range', column: 'max_attempts', value: filters.max_attempts },
            { type: 'multiselect', column: 'assessment_status_id', value: filters.assessment_status_id, cast: 'int' },
            { type: 'multiselect', column: 'created_by_id', value: filters.created_by_id, cast: 'int' },
            { type: 'multiselect', column: 'approved_by_id', value: filters.approved_by_id, cast: 'int' },
            { type: 'text', column: 'registration_url_key', value: filters.registration_url_key },
            { type: 'date_range', column: 'registration_start_at', value: filters.registration_start_at },
            { type: 'date_range', column: 'registration_end_at', value: filters.registration_end_at },
            { type: 'multiselect', column: 'name', value: filters.college, alias: 'collegeMaps.college' }
        ]);

        const rules = await AssessmentStatusRule.findAll({ raw: true });

        if (filters.drive_status_rule) {
            const filterVals = Array.isArray(filters.drive_status_rule) 
                ? filters.drive_status_rule 
                : [filters.drive_status_rule].filter(Boolean);

            if (filterVals.length > 0) {
                const ids = filterVals.map(val => parseInt(val, 10)).filter(id => !isNaN(id));
                if (ids.length > 0) {
                    // Map selected rule status_ids to their display_labels, and expand to all matching rule records
                    const selectedRules = rules.filter(r => ids.includes(r.status_id));
                    const selectedLabels = selectedRules.map(r => r.display_label).filter(Boolean);
                    const matchedRules = rules.filter(r => selectedLabels.includes(r.display_label));

                    const ruleConditions = [];
                    for (const r of matchedRules) {
                        const cond = {
                            assessment_status_id: r.assessment_status_id,
                            [Op.and]: []
                        };

                        // Assessment Timeframe condition
                        if (r.assessment_timeframe === 'FUTURE') {
                            cond[Op.and].push(sequelize.literal('NOW() < Assessment.registration_start_at'));
                        } else if (r.assessment_timeframe === 'PRESENT') {
                            cond[Op.and].push(sequelize.literal('NOW() BETWEEN Assessment.registration_start_at AND Assessment.registration_end_at'));
                        } else if (r.assessment_timeframe === 'PAST') {
                            cond[Op.and].push(sequelize.literal('NOW() > Assessment.registration_end_at'));
                        } else if (r.assessment_timeframe === null) {
                            cond[Op.and].push(sequelize.literal('(Assessment.registration_start_at IS NULL OR Assessment.registration_end_at IS NULL)'));
                        }

                        // Paper Timeframe condition
                        if (r.paper_timeframe === 'PRESENT') {
                            cond[Op.and].push(sequelize.literal(`
                                EXISTS (
                                    SELECT 1 FROM assessment_paper AS ap 
                                    WHERE ap.assessment_id = Assessment.assessment_id 
                                      AND ap.is_active = 1
                                      AND ap.exam_date IS NOT NULL 
                                      AND ap.exam_start_time IS NOT NULL 
                                      AND ap.exam_end_time IS NOT NULL
                                      AND NOW() BETWEEN CONCAT(ap.exam_date, ' ', ap.exam_start_time) AND CONCAT(ap.exam_date, ' ', ap.exam_end_time)
                                )
                            `));
                        } else if (r.paper_timeframe === 'FUTURE') {
                            cond[Op.and].push(sequelize.literal(`
                                NOT EXISTS (
                                    SELECT 1 FROM assessment_paper AS ap 
                                    WHERE ap.assessment_id = Assessment.assessment_id 
                                      AND ap.is_active = 1
                                      AND ap.exam_date IS NOT NULL 
                                      AND ap.exam_start_time IS NOT NULL 
                                      AND ap.exam_end_time IS NOT NULL
                                      AND NOW() BETWEEN CONCAT(ap.exam_date, ' ', ap.exam_start_time) AND CONCAT(ap.exam_date, ' ', ap.exam_end_time)
                                )
                            `));
                            cond[Op.and].push(sequelize.literal(`
                                EXISTS (
                                    SELECT 1 FROM assessment_paper AS ap 
                                    WHERE ap.assessment_id = Assessment.assessment_id 
                                      AND ap.is_active = 1
                                      AND ap.exam_date IS NOT NULL 
                                      AND ap.exam_start_time IS NOT NULL 
                                      AND ap.exam_end_time IS NOT NULL
                                      AND NOW() < CONCAT(ap.exam_date, ' ', ap.exam_start_time)
                                )
                            `));
                        } else if (r.paper_timeframe === 'PAST') {
                            cond[Op.and].push(sequelize.literal(`
                                EXISTS (
                                    SELECT 1 FROM assessment_paper AS ap 
                                    WHERE ap.assessment_id = Assessment.assessment_id 
                                      AND ap.is_active = 1
                                      AND ap.exam_date IS NOT NULL 
                                      AND ap.exam_start_time IS NOT NULL 
                                      AND ap.exam_end_time IS NOT NULL
                                )
                            `));
                            cond[Op.and].push(sequelize.literal(`
                                NOT EXISTS (
                                    SELECT 1 FROM assessment_paper AS ap 
                                    WHERE ap.assessment_id = Assessment.assessment_id 
                                      AND ap.is_active = 1
                                      AND ap.exam_date IS NOT NULL 
                                      AND ap.exam_start_time IS NOT NULL 
                                      AND ap.exam_end_time IS NOT NULL
                                      AND NOW() <= CONCAT(ap.exam_date, ' ', ap.exam_end_time)
                                )
                            `));
                        } else if (r.paper_timeframe === null) {
                            cond[Op.and].push(sequelize.literal(`
                                NOT EXISTS (
                                    SELECT 1 FROM assessment_paper AS ap 
                                    WHERE ap.assessment_id = Assessment.assessment_id 
                                      AND ap.is_active = 1
                                      AND ap.exam_date IS NOT NULL 
                                      AND ap.exam_start_time IS NOT NULL 
                                      AND ap.exam_end_time IS NOT NULL
                                )
                            `));
                        }

                        if (cond[Op.and].length === 0) {
                            delete cond[Op.and];
                        }
                        ruleConditions.push(cond);
                    }

                    if (ruleConditions.length > 0) {
                        where[Op.and] = where[Op.and] || [];
                        where[Op.and].push({ [Op.or]: ruleConditions });
                    }
                }
            }
        }

        const ALLOWED_SORT_FIELDS = [
            'assessment_id', 'template_id', 'assessment_code', 'title', 'description',
            'assessment_type_id', 'max_attempts', 'registration_required', 'assessment_status_id',
            'created_by_id', 'approved_by_id', 'registration_url_key',
            'registration_start_at', 'registration_end_at', 'college'
        ];
        const ALLOWED_SORT_DIRS = ['ASC', 'DESC'];

        const orderBy = ALLOWED_SORT_FIELDS.includes(sort_by) ? sort_by : 'assessment_id';
        const orderDir = ALLOWED_SORT_DIRS.includes(sort_dir.toUpperCase()) ? sort_dir.toUpperCase() : 'DESC';

        const offset = (page - 1) * limit;

        const order = orderBy === 'college'
            ? [[{ model: AssessmentCollegeMap, as: 'collegeMaps' }, { model: College, as: 'college' }, 'name', orderDir]]
            : [[orderBy, orderDir]];

        const matchRule = (assessmentStatusId, assessmentTf, paperTf) => {
            const matched = rules.find(r => 
                Number(r.assessment_status_id) === Number(assessmentStatusId) &&
                r.assessment_timeframe === assessmentTf && 
                r.paper_timeframe === paperTf
            );
            return matched || { display_label: '—', status_code: null, bgcolor: null };
        };

        const { rows, count } = await Assessment.findAndCountAll({
            where,
            distinct: true,
            attributes: {
                include: [
                    [
                        sequelize.literal(`(
                            SELECT COUNT(*)
                            FROM assessment_paper AS ap
                            WHERE ap.assessment_id = Assessment.assessment_id
                        )`),
                        'assigned_papers_count'
                    ],
                    [
                        sequelize.literal(`(
                            SELECT COUNT(*)
                            FROM assessment_candidate AS ac
                            WHERE ac.assessment_id = Assessment.assessment_id
                        )`),
                        'candidates_count'
                    ]
                ]
            },
            include: [
                { model: AssessmentTemplate, as: 'template', attributes: ['template_id', 'title'] },
                { model: AssessmentStatus, as: 'status', attributes: ['status_id', 'display_label', 'is_editable', 'is_selectable', 'is_deletable', 'bgcolor', 'description'] },
                { model: AssessmentType, as: 'type', attributes: ['id', 'display_label'] },
                { model: Admin, as: 'creator', attributes: ['id', 'first_name', 'last_name'] },
                { model: Admin, as: 'approver', attributes: ['id', 'first_name', 'last_name'] },
                {
                    model: AssessmentCollegeMap,
                    as: 'collegeMaps',
                    include: [{ model: College, as: 'college', attributes: ['college_id', 'name'] }]
                },
                {
                    model: AssessmentPaper,
                    as: 'papers',
                    attributes: ['exam_date', 'exam_start_time', 'exam_end_time', 'is_active']
                }
            ],
            subQuery: false,
            limit,
            offset,
            order
        });

        // Map creator/approver names to readable labels if needed for Grid rendering
        const formattedRows = rows.map(row => {
            const raw = row.toJSON();
            raw.id = raw.assessment_id;
            // Provide values that the grid column configurations expect
            raw.template = raw.template?.title || '';
            raw.created_by = raw.creator ? `${raw.creator.first_name} ${raw.creator.last_name}`.trim() : '';
            raw.approved_by = raw.approver ? `${raw.approver.first_name} ${raw.approver.last_name}`.trim() : '';
            raw.assessment_status = raw.status?.display_label || '';
            raw.assessment_status_bgcolor = raw.status?.bgcolor || null;
            raw.assessment_status_description = raw.status?.description || null;
            raw.is_editable = raw.status ? raw.status.is_editable : 1;
            raw.is_deletable = raw.status ? raw.status.is_deletable : 1;
            raw.assessment_type = raw.type?.display_label || '';
            raw.college = (raw.collegeMaps || [])
                .map(cm => cm.college?.name)
                .filter(Boolean)
                .join(', ') || '—';
            raw.assigned_papers = raw.assigned_papers_count != null ? Number(raw.assigned_papers_count) : 0;
            raw.candidates = raw.candidates_count != null ? Number(raw.candidates_count) : 0;

            // --- Compute Registration / Assessment Timeframe ---
            let assessmentTf = null;
            if (raw.registration_start_at && raw.registration_end_at) {
                const now = new Date();
                const regStart = new Date(raw.registration_start_at);
                const regEnd = new Date(raw.registration_end_at);
                if (now < regStart) {
                    assessmentTf = 'FUTURE';
                } else if (regStart <= now && now <= regEnd) {
                    assessmentTf = 'PRESENT';
                } else {
                    assessmentTf = 'PAST';
                }
            }

            // --- Compute Paper Timeframe ---
            let paperTf = null;
            if (Array.isArray(raw.papers) && raw.papers.length > 0) {
                const activePapers = raw.papers.filter(p => Number(p.is_active) === 1);
                const paperTimeframes = activePapers.map(p => {
                    if (!p.exam_date || !p.exam_start_time || !p.exam_end_time) {
                        return null;
                    }
                    const now = new Date();
                    const pStart = new Date(`${p.exam_date}T${p.exam_start_time}`);
                    const pEnd = new Date(`${p.exam_date}T${p.exam_end_time}`);
                    if (now < pStart) {
                        return 'FUTURE';
                    } else if (pStart <= now && now <= pEnd) {
                        return 'PRESENT';
                    } else {
                        return 'PAST';
                    }
                }).filter(Boolean);

                if (paperTimeframes.length > 0) {
                    if (paperTimeframes.includes('PRESENT')) {
                        paperTf = 'PRESENT';
                    } else if (paperTimeframes.includes('FUTURE')) {
                        paperTf = 'FUTURE';
                    } else if (paperTimeframes.includes('PAST')) {
                        paperTf = 'PAST';
                    }
                }
            }

            const matchedRule = matchRule(raw.assessment_status_id, assessmentTf, paperTf);
            raw.drive_status_rule = matchedRule.display_label || '';
            raw.drive_status_rule_code = matchedRule.status_code;
            raw.drive_status_rule_bgcolor = matchedRule.bgcolor;
            raw.drive_status_rule_description = matchedRule.description || '';

            return raw;
        });

        const options = await this.getOptions();

        return {
            grid_rows: formattedRows,
            templateOptions: options.templateOptions,
            statusOptions: options.statusOptions,
            adminOptions: options.adminOptions,
            typeOptions: options.typeOptions,
            registrationOptions: options.registrationOptions,
            filters,
            pagination: {
                current_page: page,
                items_per_page: limit,
                total_items: count,
                total_pages: Math.ceil(count / limit)
            }
        };
    }

    async getAssessmentOptions() {
        const assessments = await Assessment.findAll({
            where: { is_archived: 0 },
            attributes: ['assessment_id', 'title'],
            order: [['title', 'ASC']],
            raw: true
        });
        return assessments.map(a => ({
            value: String(a.assessment_id),
            label: a.title
        }));
    }

    async getMappedCollegeOptions() {
        const maps = await AssessmentCollegeMap.findAll({
            include: [{
                model: College,
                as: 'college',
                required: true,
                attributes: ['name']
            }],
            attributes: ['collage_map_id']
        });

        const names = maps
            .map(m => m.college?.name)
            .filter(name => name && name.trim() !== '');

        const uniqueNames = [...new Set(names)].sort();
        return uniqueNames.map(name => ({ label: name, value: name }));
    }

    async mapPaper(assessmentId, paperId) {
        const existing = await AssessmentPaper.findOne({
            where: { assessment_id: assessmentId, paper_id: paperId }
        });
        if (existing) {
            throw new ValidationError('Question paper is already mapped to this assessment.');
        }

        const urlKey = await this.generateUniquePaperUrlKey();

        const configService = require('./config');
        const defaultInstructions = await configService.getConfigByKey('instructions') || '';

        const paper = await AssessmentPaper.create({
            assessment_id: assessmentId,
            paper_id: paperId,
            url_key: urlKey,
            passing_percentage: 40,
            shuffle_questions: 1,
            shuffle_options: 1,
            negative_marking_enabled: 0,
            negative_mark_percentage: 0,
            auto_submit_on_violation: 0,
            instructions: defaultInstructions,
            is_active: 1
        });

        const qp = await QuestionPaper.findByPk(paperId, { attributes: ['title', 'duration_minutes', 'total_marks', 'is_archived'] });

        return {
            ...paper.toJSON(),
            title: qp ? qp.title : '',
            duration_minutes: qp ? qp.duration_minutes : 0,
            total_marks: qp && qp.total_marks != null ? parseFloat(qp.total_marks) : 0,
            is_archived: qp ? (qp.is_archived || 0) : 0
        };
    }

    async unmapPaper(assessmentId, paperId) {
        const deleted = await AssessmentPaper.destroy({
            where: { assessment_id: assessmentId, paper_id: paperId }
        });
        if (!deleted) {
            throw new ValidationError('Mapped paper not found.');
        }
        return true;
    }

    async updateStatus(id, statusId) {
        const assessment = await Assessment.findByPk(id);
        if (!assessment) {
            throw new ValidationError('Assessment not found');
        }
        await assessment.update({ assessment_status_id: statusId });
        return assessment;
    }

    async generateUniqueAssessmentCode() {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');
        const seconds = String(now.getSeconds()).padStart(2, '0');
        const rand = String(Math.floor(100 + Math.random() * 900));
        let code = `DRV${year}${month}${day}${hours}${minutes}${seconds}${rand}`;
        
        // Ensure uniqueness
        let exists = await Assessment.findOne({ where: { assessment_code: code } });
        let counter = 1;
        while (exists) {
            const newCode = `${code}-${counter}`;
            exists = await Assessment.findOne({ where: { assessment_code: newCode } });
            if (!exists) {
                code = newCode;
                break;
            }
            counter++;
        }
        return code;
    }


    async massUnarchive(ids) {
        if (!ids || !Array.isArray(ids) || ids.length === 0) {
            throw new ValidationError('ids array is required.');
        }
        const [affectedCount] = await Assessment.update(
            { is_archived: 0 },
            { where: { assessment_id: ids } }
        );
        return { restoredCount: affectedCount };
    }

    async massDelete(ids) {
        if (!ids || !Array.isArray(ids) || ids.length === 0) {
            throw new ValidationError('ids array is required.');
        }

        const assessments = await Assessment.findAll({
            where: { assessment_id: ids },
            include: [{
                model: AssessmentStatus,
                as: 'status'
            }]
        });

        const deletableIds = [];
        let skippedCount = 0;

        for (const assessment of assessments) {
            const status = assessment.status;
            if (status && status.is_deletable === 0) {
                skippedCount++;
            } else {
                deletableIds.push(assessment.assessment_id);
            }
        }

        let deletedCount = 0;
        if (deletableIds.length > 0) {
            const [affectedCount] = await Assessment.update(
                { is_archived: 1 },
                { where: { assessment_id: deletableIds } }
            );
            deletedCount = affectedCount;
        }

        return { deletedCount, skippedCount };
    }

    async getMappedCandidates(assessmentId) {
        const { AssessmentCandidate, Candidate, AssessmentCandidateStatus } = require('../models');
        const records = await AssessmentCandidate.findAll({
            where: { assessment_id: assessmentId },
            include: [
                {
                    model: Candidate,
                    as: 'candidate',
                    attributes: ['candidate_id', 'first_name', 'middle_name', 'surname', 'email', 'mobile_number']
                },
                {
                    model: AssessmentCandidateStatus,
                    as: 'status',
                    attributes: ['status_id', 'display_label', 'bgcolor', 'is_deletable']
                }
            ],
            order: [['created_at', 'DESC']]
        });

        return records.map(r => {
            const raw = r.toJSON();
            const fullName = `${raw.candidate?.first_name || ''} ${raw.candidate?.middle_name || ''} ${raw.candidate?.surname || ''}`.replace(/\s+/g, ' ').trim() || raw.candidate?.email || '—';
            return {
                assessment_candidate_id: raw.assessment_candidate_id,
                candidate_id: raw.candidate_id,
                name: fullName,
                email: raw.candidate?.email || '—',
                mobile_number: raw.candidate?.mobile_number || '—',
                registration_number: raw.registration_number,
                status_label: raw.status?.display_label || '—',
                status_bgcolor: raw.status?.bgcolor || null,
                is_deletable: raw.status ? raw.status.is_deletable : 1
            };
        });
    }

    async getSelectableCandidates(assessmentId) {
        const { AssessmentCandidate, Candidate, CandidateStatus } = require('../models');
        const { Op } = require('sequelize');

        const mapped = await AssessmentCandidate.findAll({
            where: { assessment_id: assessmentId },
            attributes: ['candidate_id'],
            raw: true
        });
        const mappedCandidateIds = mapped.map(m => m.candidate_id).filter(Boolean);

        const candidates = await Candidate.findAll({
            where: {
                status: 1,
                is_archived: 0,
                ...(mappedCandidateIds.length > 0 ? { candidate_id: { [Op.notIn]: mappedCandidateIds } } : {})
            },
            include: [{
                model: CandidateStatus,
                as: 'candidateStatus',
                where: { is_selectable: 1 },
                required: true
            }],
            order: [['first_name', 'ASC'], ['surname', 'ASC']]
        });

        return candidates.map(c => {
            const raw = c.toJSON();
            const fullName = `${raw.first_name || ''} ${raw.middle_name || ''} ${raw.surname || ''}`.replace(/\s+/g, ' ').trim() || raw.email;
            return {
                value: String(raw.candidate_id),
                label: `${fullName} (${raw.email})`,
                candidate_id: raw.candidate_id,
                name: fullName,
                email: raw.email
            };
        });
    }

    async searchCandidatesForMapping(assessmentId, { search = '', show_only_unmapped = 1 }) {
        const { AssessmentCandidate, AssessmentCandidatePaper, Candidate, CandidateStatus } = require('../models');
        const { Op } = require('sequelize');

        const mappedRecords = await AssessmentCandidate.findAll({
            where: { assessment_id: assessmentId },
            attributes: ['assessment_candidate_id', 'candidate_id'],
            raw: true
        });
        const mappedCandidateMap = new Map(mappedRecords.map(m => [m.candidate_id, m.assessment_candidate_id]));

        const paperCounts = await AssessmentCandidatePaper.findAll({
            where: { assessment_id: assessmentId },
            attributes: [
                'candidate_id',
                [sequelize.fn('COUNT', sequelize.col('candidate_paper_id')), 'paper_count']
            ],
            group: ['candidate_id'],
            raw: true
        });
        const candidatePaperCountMap = new Map(paperCounts.map(p => [p.candidate_id, parseInt(p.paper_count) || 0]));

        const isUnmappedOnly = Number(show_only_unmapped) === 1;
        const isMappedOnly = Number(show_only_unmapped) === 2;

        const baseSearchClause = {
            status: 1
        };

        if (search && search.trim() !== '') {
            const term = search.trim();
            baseSearchClause[Op.or] = [
                { first_name: { [Op.like]: `%${term}%` } },
                { middle_name: { [Op.like]: `%${term}%` } },
                { surname: { [Op.like]: `%${term}%` } },
                { email: { [Op.like]: `%${term}%` } },
                { mobile_number: { [Op.like]: `%${term}%` } }
            ];
        }

        let candidates = [];

        if (isUnmappedOnly) {
            const unmappedClause = {
                ...baseSearchClause,
                is_archived: 0
            };
            if (mappedCandidateMap.size > 0) {
                unmappedClause.candidate_id = { [Op.notIn]: Array.from(mappedCandidateMap.keys()) };
            }
            candidates = await Candidate.findAll({
                where: unmappedClause,
                include: [{
                    model: CandidateStatus,
                    as: 'candidateStatus',
                    where: { is_selectable: 1 },
                    required: true
                }],
                order: [['first_name', 'ASC'], ['surname', 'ASC']],
                limit: 50
            });
        } else if (isMappedOnly) {
            if (mappedCandidateMap.size > 0) {
                const mappedClause = {
                    ...baseSearchClause,
                    candidate_id: { [Op.in]: Array.from(mappedCandidateMap.keys()) }
                };
                candidates = await Candidate.findAll({
                    where: mappedClause,
                    include: [{
                        model: CandidateStatus,
                        as: 'candidateStatus',
                        where: { is_selectable: 1 },
                        required: true
                    }],
                    order: [['first_name', 'ASC'], ['surname', 'ASC']],
                    limit: 50
                });
            } else {
                candidates = [];
            }
        } else {
            // BOTH (Unchecked search): mapped candidates first, then unmapped candidates.
            // 1. Fetch mapped candidates matching search criteria
            if (mappedCandidateMap.size > 0) {
                const mappedClause = {
                    ...baseSearchClause,
                    candidate_id: { [Op.in]: Array.from(mappedCandidateMap.keys()) }
                };
                const mappedCandidates = await Candidate.findAll({
                    where: mappedClause,
                    include: [{
                        model: CandidateStatus,
                        as: 'candidateStatus',
                        where: { is_selectable: 1 },
                        required: true
                    }],
                    order: [['first_name', 'ASC'], ['surname', 'ASC']],
                    limit: 50
                });
                candidates = [...mappedCandidates];
            }

            // 2. Fetch unmapped candidates to fill up to 50
            if (candidates.length < 50) {
                const unmappedClause = {
                    ...baseSearchClause,
                    is_archived: 0
                };
                if (mappedCandidateMap.size > 0) {
                    unmappedClause.candidate_id = { [Op.notIn]: Array.from(mappedCandidateMap.keys()) };
                }
                const unmappedCandidates = await Candidate.findAll({
                    where: unmappedClause,
                    include: [{
                        model: CandidateStatus,
                        as: 'candidateStatus',
                        where: { is_selectable: 1 },
                        required: true
                    }],
                    order: [['first_name', 'ASC'], ['surname', 'ASC']],
                    limit: 50 - candidates.length
                });
                candidates = [...candidates, ...unmappedCandidates];
            }
        }

        return candidates.map(c => {
            const raw = c.toJSON();
            const fullName = `${raw.first_name || ''} ${raw.middle_name || ''} ${raw.surname || ''}`.replace(/\s+/g, ' ').trim() || raw.email;
            const isMapped = mappedCandidateMap.has(raw.candidate_id);
            const assessmentCandidateId = mappedCandidateMap.get(raw.candidate_id) || null;
            const assignedPapers = candidatePaperCountMap.get(raw.candidate_id) || 0;
            return {
                candidate_id: raw.candidate_id,
                assessment_candidate_id: assessmentCandidateId,
                name: fullName,
                email: raw.email || '—',
                mobile_number: raw.mobile_number || '—',
                is_mapped: isMapped,
                assigned_papers: assignedPapers,
                is_archived: raw.is_archived || 0
            };
        });
    }

    async mapCandidate(assessmentId, candidateIds, adminId = 1) {
        const { AssessmentCandidate, AssessmentCandidateStatus, Candidate } = require('../models');
        const ids = Array.isArray(candidateIds) ? candidateIds.map(Number).filter(Boolean) : [Number(candidateIds)].filter(Boolean);
        
        if (ids.length === 0) {
            throw new ValidationError('At least one candidate_id is required.');
        }

        const validCandidates = await Candidate.findAll({
            where: { candidate_id: ids }
        });
        if (validCandidates.length === 0) {
            throw new ValidationError('No valid candidates found.');
        }

        const existing = await AssessmentCandidate.findAll({
            where: { assessment_id: assessmentId, candidate_id: ids },
            attributes: ['candidate_id'],
            raw: true
        });
        const existingCandidateIds = new Set(existing.map(e => e.candidate_id));

        const toMapIds = ids.filter(cid => !existingCandidateIds.has(cid));
        if (toMapIds.length === 0) {
            throw new ValidationError('All selected candidate(s) are already mapped to this assessment.');
        }

        let defaultStatus = await AssessmentCandidateStatus.findOne({ where: { status_code: 'ELIGIBLE' } });
        if (!defaultStatus) {
            defaultStatus = await AssessmentCandidateStatus.findOne({ where: { status_code: 'REGISTERED' } });
        }
        if (!defaultStatus) {
            defaultStatus = await AssessmentCandidateStatus.findOne({ order: [['position', 'ASC']] });
        }
        const statusId = defaultStatus ? defaultStatus.status_id : 3;

        const createdRecords = [];
        for (const candidateId of toMapIds) {
            const now = new Date();
            const year = now.getFullYear();
            const month = String(now.getMonth() + 1).padStart(2, '0');
            const day = String(now.getDate()).padStart(2, '0');
            const hours = String(now.getHours()).padStart(2, '0');
            const minutes = String(now.getMinutes()).padStart(2, '0');
            const seconds = String(now.getSeconds()).padStart(2, '0');
            const rand = String(Math.floor(100 + Math.random() * 900));
            const registration_number = `REG${year}${month}${day}${hours}${minutes}${seconds}${rand}`;

            const mapping = await AssessmentCandidate.create({
                assessment_id: assessmentId,
                candidate_id: candidateId,
                registration_number,
                registration_source: 'ADMIN',
                status_id: statusId,
                created_by_id: adminId || 1
            });
            createdRecords.push(mapping);
        }

        return { mapped_count: createdRecords.length, createdRecords };
    }

    async unmapCandidate(assessmentId, assessmentCandidateId) {
        const assessmentCandidateService = require('./assessmentCandidate');
        const { AssessmentCandidate } = require('../models');
        const mapping = await AssessmentCandidate.findOne({
            where: { assessment_candidate_id: assessmentCandidateId, assessment_id: assessmentId }
        });
        if (!mapping) {
            throw new ValidationError('Mapped candidate record not found.');
        }

        await assessmentCandidateService.delete(assessmentCandidateId);
        return true;
    }
}

module.exports = new AssessmentService();
