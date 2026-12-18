'use strict';

const {
    AssessmentCandidateViolationSummary,
    AssessmentCandidateViolation,
    AssessmentCandidatePaper,
    Assessment,
    Candidate,
    AssessmentViolationType,
    QuestionPaper,
    AssessmentService,
    AssessmentViolationRule
} = require('../models');
const coreService = require('./core');
const configService = require('./config');
const { ValidationError } = require('../utils/errors');
const { Op } = require('sequelize');

class AssessmentCandidateViolationSummaryService {
    async create(data) {
        const existing = await AssessmentCandidateViolationSummary.findOne({
            where: {
                candidate_paper_id: data.candidate_paper_id,
                violation_type_id: data.violation_type_id
            }
        });
        if (existing) throw new ValidationError('A summary record already exists for this Candidate Paper and Violation Type.');
        return await AssessmentCandidateViolationSummary.create(data);
    }

    async update(id, data) {
        if (data.candidate_paper_id !== undefined || data.violation_type_id !== undefined) {
            const current = await this.getById(id);
            if (current) {
                const checkPaperId = data.candidate_paper_id !== undefined ? data.candidate_paper_id : current.candidate_paper_id;
                const checkViolationTypeId = data.violation_type_id !== undefined ? data.violation_type_id : current.violation_type_id;

                const existing = await AssessmentCandidateViolationSummary.findOne({
                    where: {
                        candidate_paper_id: checkPaperId,
                        violation_type_id: checkViolationTypeId,
                        candidate_violation_summary_id: { [Op.ne]: id }
                    }
                });
                if (existing) throw new ValidationError('A summary record already exists for this Candidate Paper and Violation Type.');
            }
        }
        return await AssessmentCandidateViolationSummary.update(data, { where: { candidate_violation_summary_id: id } });
    }

    async getById(id) {
        return await AssessmentCandidateViolationSummary.findByPk(id, {
            include: [
                {
                    model: AssessmentCandidatePaper,
                    as: 'candidatePaper',
                    include: [
                        { model: Assessment, as: 'assessment', attributes: ['assessment_id', 'title'] },
                        { model: QuestionPaper, as: 'paper', attributes: ['paper_id', 'title'] },
                        { model: Candidate, as: 'candidate', attributes: ['candidate_id', 'first_name', 'middle_name', 'surname', 'email'] }
                    ]
                },
                {
                    model: AssessmentViolationType,
                    as: 'violationType',
                    attributes: ['violation_type_id', 'violation_name', 'violation_code']
                }
            ]
        });
    }

    async delete(id) {
        const summary = await AssessmentCandidateViolationSummary.findByPk(id);
        if (!summary) return 0;

        const { candidate_paper_id, violation_type_id, total_count } = summary;

        // 1. Delete detailed violations log
        await AssessmentCandidateViolation.destroy({
            where: { candidate_paper_id, violation_type_id }
        });

        // 2. Reduce total violation_count on candidate paper attempt
        const paper = await AssessmentCandidatePaper.findByPk(candidate_paper_id);
        if (paper) {
            const currentCount = paper.violation_count || 0;
            paper.violation_count = Math.max(0, currentCount - total_count);
            await paper.save();
        }

        // 3. Delete the violation summary count record
        return await summary.destroy();
    }

    async get({ filters = {}, page = 1, limit = 10, sort_by = 'candidate_violation_summary_id', sort_dir = 'DESC' }) {
        const where = {};
        coreService.applyFilters(where, [
            { type: 'number_range', column: 'candidate_violation_summary_id', value: filters.candidate_violation_summary_id },
            { type: 'multiselect', column: 'violation_type_id', value: filters.violation_type_id, cast: 'int' },
            { type: 'number_range', column: 'total_count', value: filters.total_count },
            { type: 'date_range', column: 'first_violation_at', value: filters.first_violation_at },
            { type: 'date_range', column: 'last_violation_at', value: filters.last_violation_at }
        ]);

        const paperWhere = {};
        coreService.applyFilters(paperWhere, [
            { type: 'multiselect', column: 'assessment_id', value: filters.assessment_id, cast: 'int' },
            { type: 'multiselect', column: 'paper_id', value: filters.paper_id, cast: 'int' }
        ]);

        const showArchived = await configService.getConfigByKey('show_archived_records');
        if (String(showArchived) === '0') {
            paperWhere['$assessment.is_archived$'] = 0;
        }

        const candidateWhere = {};
        if (filters.candidate_name) {
            const cleanName = filters.candidate_name.trim();
            if (cleanName) {
                candidateWhere[Op.or] = [
                    { first_name: { [Op.like]: `%${cleanName}%` } },
                    { surname: { [Op.like]: `%${cleanName}%` } }
                ];
            }
        }

        if (filters.candidate_email) {
            const cleanEmail = filters.candidate_email.trim();
            if (cleanEmail) {
                candidateWhere.email = { [Op.like]: `%${cleanEmail}%` };
            }
        }

        let order;
        const orderDir = ['ASC', 'DESC'].includes(sort_dir.toUpperCase()) ? sort_dir.toUpperCase() : 'DESC';

        switch (sort_by) {
            case 'assessment_id':
                order = [[{ model: AssessmentCandidatePaper, as: 'candidatePaper' }, { model: Assessment, as: 'assessment' }, 'title', orderDir]];
                break;
            case 'paper_id':
                order = [[{ model: AssessmentCandidatePaper, as: 'candidatePaper' }, { model: QuestionPaper, as: 'paper' }, 'title', orderDir]];
                break;
            case 'candidate_name':
                order = [[{ model: AssessmentCandidatePaper, as: 'candidatePaper' }, { model: Candidate, as: 'candidate' }, 'first_name', orderDir]];
                break;
            case 'candidate_email':
                order = [[{ model: AssessmentCandidatePaper, as: 'candidatePaper' }, { model: Candidate, as: 'candidate' }, 'email', orderDir]];
                break;
            case 'violation_type_id':
            case 'violation_code':
                order = [[{ model: AssessmentViolationType, as: 'violationType' }, 'violation_code', orderDir]];
                break;
            default:
                const ALLOWED = ['candidate_violation_summary_id', 'total_count', 'first_violation_at', 'last_violation_at'];
                const orderBy = ALLOWED.includes(sort_by) ? sort_by : 'candidate_violation_summary_id';
                order = [[orderBy, orderDir]];
                break;
        }

        const offset = (page - 1) * limit;

        const { rows, count } = await AssessmentCandidateViolationSummary.findAndCountAll({
            where,
            include: [
                {
                    model: AssessmentCandidatePaper,
                    as: 'candidatePaper',
                    where: paperWhere,
                    required: true,
                    include: [
                        { model: Assessment, as: 'assessment', attributes: ['assessment_id', 'title', 'is_archived'] },
                        { model: QuestionPaper, as: 'paper', attributes: ['paper_id', 'title', 'is_archived'] },
                        { model: Candidate, as: 'candidate', where: candidateWhere, required: true, attributes: ['candidate_id', 'first_name', 'middle_name', 'surname', 'email', 'is_archived'] }
                    ]
                },
                {
                    model: AssessmentViolationType,
                    as: 'violationType',
                    attributes: ['violation_type_id', 'violation_name', 'violation_code']
                }
            ],
            limit,
            offset,
            order,
            subQuery: false,
            distinct: true
        });

        const grid_rows = rows.map(r => {
            const raw = r.toJSON();
            const cp = raw.candidatePaper || {};
            const cand = cp.candidate || {};
            return {
                ...raw,
                id: raw.candidate_violation_summary_id,
                assessment_id: cp.assessment_id,
                assessment: cp.assessment?.title || '—',
                assessment_is_archived: cp.assessment?.is_archived || 0,
                paper_id: cp.paper_id,
                paper: cp.paper?.title || '—',
                paper_is_archived: cp.paper?.is_archived || 0,
                candidate_name: `${cand.first_name || ''} ${cand.middle_name || ''} ${cand.surname || ''}`.replace(/\s+/g, ' ').trim() || '—',
                candidate_email: cand.email || '—',
                candidate_is_archived: cand.is_archived || 0,
                violation_code: raw.violationType?.violation_code || '—',
                violation_name: raw.violationType?.violation_name || '—'
            };
        });

        return {
            grid_rows,
            show_archived_records: showArchived === '1' ? 1 : 0,
            pagination: {
                current_page: page,
                items_per_page: limit,
                total_items: count,
                total_pages: Math.ceil(count / limit)
            }
        };
    }

    async getViolationLogs({ candidate_paper_id, violation_type_id }) {
        if (!candidate_paper_id) {
            throw new ValidationError('candidate_paper_id is a required parameter.');
        }
        const where = {
            candidate_paper_id: parseInt(candidate_paper_id, 10)
        };
        if (violation_type_id) {
            where.violation_type_id = parseInt(violation_type_id, 10);
        }
        return await AssessmentCandidateViolation.findAll({
            where,
            include: [
                {
                    model: AssessmentViolationType,
                    as: 'violationType',
                    attributes: ['violation_type_id', 'violation_name', 'violation_code']
                }
            ],
            order: [['created_at', 'DESC']]
        });
    }

    async getViolationConfig(candidatePaperId) {
        const paper = await AssessmentCandidatePaper.findByPk(candidatePaperId);
        if (!paper) {
            throw new ValidationError('Candidate paper not found.');
        }
        const assessmentId = paper.assessment_id;
        const { AssessmentServiceViolationMap, AssessmentService, AssessmentViolationRule, AssessmentViolationType, AssessmentPaper } = require('../models');
        const assessmentPaper = await AssessmentPaper.findByPk(paper.assessment_paper_id);
        const autoSubmitOnViolation = assessmentPaper?.auto_submit_on_violation === 1 ? 1 : 0;

        // 1. Find all active violation types whose mapped proctoring service is also active
        const activeViolationTypes = await AssessmentViolationType.findAll({
            where: { is_active: 1 },
            include: [{
                model: AssessmentService,
                as: 'services',
                where: { is_active: 1 },
                attributes: []
            }]
        });

        // 3. Find rules for these active violation types
        const rules = await AssessmentViolationRule.findAll({
            where: {
                [Op.or]: [
                    { assessment_id: assessmentId },
                    { assessment_id: null }
                ],
                violation_type_id: { [Op.in]: activeViolationTypes.map(vt => vt.violation_type_id) }
            },
            include: [
                { model: AssessmentViolationType, as: 'violationType', attributes: ['violation_code'] }
            ]
        });

        const enabledViolationTypeIds = [...new Set(rules.map(r => r.violation_type_id))];
        const maps = await AssessmentServiceViolationMap.findAll({
            where: { violation_type_id: { [Op.in]: enabledViolationTypeIds } },
            include: [{
                model: AssessmentService,
                as: 'service',
                where: { is_active: 1 },
                attributes: ['service_code']
            }]
        });
        const enabledServices = [...new Set(maps.map(m => m.service?.service_code).filter(Boolean))];

        // Enable PHOTO_CAPTURE if active in the database
        const photoCaptureService = await AssessmentService.findOne({
            where: { service_code: 'PHOTO_CAPTURE', is_active: 1 }
        });
        if (photoCaptureService) {
            enabledServices.push('PHOTO_CAPTURE');
        }

        if (activeViolationTypes.length === 0) {
            return {
                assessment_id: assessmentId,
                auto_submit_on_violation: autoSubmitOnViolation,
                max_violation_count: maxViolationCount,
                photo_capture_duration: photoCaptureDuration,
                total_violations: paper.violation_count || 0,
                enabled_services: enabledServices,
                rules: {},
                counts: {}
            };
        }

        const rulesByCode = {};
        // First populate global rules
        rules.filter(r => r.assessment_id === null).forEach(r => {
            const code = r.violationType?.violation_code;
            if (code) {
                rulesByCode[code] = {
                    warning_threshold: r.warning_threshold,
                    lock_threshold: r.lock_threshold,
                    auto_submit_threshold: r.auto_submit_threshold
                };
            }
        });
        // Override with assessment-specific rules
        rules.filter(r => r.assessment_id === assessmentId).forEach(r => {
            const code = r.violationType?.violation_code;
            if (code) {
                rulesByCode[code] = {
                    warning_threshold: r.warning_threshold,
                    lock_threshold: r.lock_threshold,
                    auto_submit_threshold: r.auto_submit_threshold
                };
            }
        });

        // 4. Find current violation counts
        const summaries = await AssessmentCandidateViolationSummary.findAll({
            where: { candidate_paper_id: candidatePaperId },
            include: [
                { model: AssessmentViolationType, as: 'violationType', attributes: ['violation_code'] }
            ]
        });

        const countsByCode = {};
        summaries.forEach(s => {
            const code = s.violationType?.violation_code;
            if (code) {
                countsByCode[code] = s.total_count;
            }
        });

        const rawMaxVal = await configService.getConfigByKey('max_violation_count');
        const maxViolationCount = rawMaxVal !== null ? parseInt(rawMaxVal, 10) : 5;

        const rawPhotoDuration = await configService.getConfigByKey('photo_capture_duration');
        const photoCaptureDuration = rawPhotoDuration !== null ? parseInt(rawPhotoDuration, 10) : 60;

        return {
            assessment_id: assessmentId,
            auto_submit_on_violation: autoSubmitOnViolation,
            max_violation_count: maxViolationCount,
            photo_capture_duration: photoCaptureDuration,
            total_violations: paper.violation_count || 0,
            enabled_services: enabledServices,
            rules: rulesByCode,
            counts: countsByCode
        };
    }

    async logViolation(candidatePaperId, violationCode, violationData) {
        const paper = await AssessmentCandidatePaper.findByPk(candidatePaperId);
        if (!paper) {
            throw new ValidationError('Candidate paper not found.');
        }

        const violationType = await AssessmentViolationType.findOne({
            where: { violation_code: violationCode, is_active: 1 }
        });
        if (!violationType) {
            throw new ValidationError(`Violation type code '${violationCode}' is not active or does not exist.`);
        }

        // Insert log record
        await AssessmentCandidateViolation.create({
            candidate_paper_id: candidatePaperId,
            violation_type_id: violationType.violation_type_id,
            violation_data: violationData || {}
        });

        // Upsert summary record
        const [summary, created] = await AssessmentCandidateViolationSummary.findOrCreate({
            where: {
                candidate_paper_id: candidatePaperId,
                violation_type_id: violationType.violation_type_id
            },
            defaults: {
                total_count: 0,
                first_violation_at: new Date()
            }
        });

        const now = new Date();
        summary.total_count += 1;
        summary.last_violation_at = now;
        if (!created && !summary.first_violation_at) {
            summary.first_violation_at = now;
        }
        await summary.save();

        // Increment violation count in assessment_candidate_paper
        paper.violation_count = (paper.violation_count || 0) + 1;
        await paper.save();

        return {
            total_count: summary.total_count,
            violation_code: violationCode,
            total_violations: paper.violation_count
        };
    }

    async clearViolations(candidatePaperId) {
        if (!candidatePaperId) {
            throw new ValidationError('candidate_paper_id is required.');
        }

        // 1. Delete detailed violations log
        await AssessmentCandidateViolation.destroy({
            where: { candidate_paper_id: candidatePaperId }
        });

        // 2. Delete violation summary counts
        await AssessmentCandidateViolationSummary.destroy({
            where: { candidate_paper_id: candidatePaperId }
        });

        // 3. Reset total violation count on candidate paper attempt
        await AssessmentCandidatePaper.update(
            { violation_count: 0 },
            { where: { candidate_paper_id: candidatePaperId } }
        );
    }

    async deleteCapturedImages(candidatePaperId, { transaction } = {}) {
        const { AssessmentCandidatePaperCapture, FileStore } = require('../models');
        const fs = require('fs');
        const path = require('path');

        const captures = await AssessmentCandidatePaperCapture.findAll({
            where: { candidate_paper_id: candidatePaperId },
            include: [{ model: FileStore, as: 'fileStore' }],
            transaction
        });

        for (const capture of captures) {
            const fileStore = capture.fileStore;

            // 1. Delete capture record first (releases the FK ref to file_store)
            await capture.destroy({ transaction });

            // 2. Now safe to delete the FileStore record and physical file
            if (fileStore && fileStore.file_path) {
                const absPath = path.resolve(__dirname, '../..', fileStore.file_path);
                try {
                    if (fs.existsSync(absPath)) {
                        fs.unlinkSync(absPath);
                    }
                } catch (err) {
                    console.error(`[deleteCapturedImages] Failed to delete capture file: ${absPath}`, err.message);
                }
                await fileStore.destroy({ transaction });
            }
        }

        // Delete parent folder if empty
        try {
            const captureDir = path.resolve(__dirname, '../..', 'public', 'candidate', 'paper', 'capture', String(candidatePaperId));
            if (fs.existsSync(captureDir)) {
                const remaining = fs.readdirSync(captureDir);
                if (remaining.length === 0) {
                    fs.rmdirSync(captureDir);
                }
            }
        } catch (err) {
            console.error(`[deleteCapturedImages] Could not remove capture dir: ${candidatePaperId}`, err.message);
        }
    }
}

module.exports = new AssessmentCandidateViolationSummaryService();
