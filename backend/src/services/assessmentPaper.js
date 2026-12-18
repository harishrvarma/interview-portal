'use strict';

const fs = require('fs');
const path = require('path');

const {
    AssessmentPaper,
    Assessment,
    QuestionPaper,
    QuestionPaperSection,
    QuestionPaperQuestion,
    AssessmentCandidate,
    AssessmentCandidateStatus,
    Candidate,
    CandidateCampus,
    Designation,
    AssessmentCandidatePaper,
    AssessmentCandidatePaperCapture,
    AssessmentCandidateAnswerSection,
    AssessmentCandidateAnswer,
    AssessmentCandidateResult,
    AssessmentCandidatePaperStatus,
    FileStore,
    Question,
    QuestionOption,
    QuestionType,
    QuestionTestCase,
    QuestionCodingMap,
    ExecutionEnvironment,
    sequelize
} = require('../models');
const coreService = require('./core');
const { Op } = require('sequelize');
const { ValidationError } = require('../utils/errors');
const axios = require('axios');
const { wrapCode, compareOutputs } = require('../utils/codeRunner');
const { getIo } = require('../config/socket');

async function mapConcurrent(items, limit, fn) {
    const results = [];
    const executing = new Set();
    for (const item of items) {
        const p = Promise.resolve().then(() => fn(item));
        results.push(p);
        executing.add(p);
        const clean = () => executing.delete(p);
        p.then(clean, clean);
        if (executing.size >= limit) {
            await Promise.race(executing).catch(() => {});
        }
    }
    return Promise.all(results);
}

const PAPER_STATUS_CONFIG = {
    'Not scheduled': {
        display_label: 'Not scheduled',
        bgcolor: '#6b7280',
        description: 'Exam date or start/end time has not been set yet.'
    },
    'Scheduled': {
        display_label: 'Scheduled',
        bgcolor: '#2563eb',
        description: 'Exam is scheduled for a future date and time.'
    },
    'Live': {
        display_label: 'Live',
        bgcolor: '#16a34a',
        description: 'Exam is currently live and ongoing.'
    },
    'Closed': {
        display_label: 'Closed',
        bgcolor: '#dc2626',
        description: 'Exam time window has expired.'
    }
};

const getDynamicStatusInfo = (examDate, startTime, endTime) => {
    if (!examDate || !startTime || !endTime) {
        return { status_key: 'Not scheduled', ...PAPER_STATUS_CONFIG['Not scheduled'] };
    }
    const now = new Date();
    const start = new Date(`${examDate}T${startTime}`);
    const end = new Date(`${examDate}T${endTime}`);
    if (start > now) {
        return { status_key: 'scheduled', ...PAPER_STATUS_CONFIG['Scheduled'] };
    } else if (end < now) {
        return { status_key: 'closed', ...PAPER_STATUS_CONFIG['Closed'] };
    } else {
        return { status_key: 'live', ...PAPER_STATUS_CONFIG['Live'] };
    }
};

class AssessmentPaperService {
    getDynamicStatusInfo(examDate, startTime, endTime) {
        return getDynamicStatusInfo(examDate, startTime, endTime);
    }
    async get({ filters = {}, page = 1, limit = 10, sort_by = 'assessment_paper_id', sort_dir = 'DESC' }) {
        const where = {};

        coreService.applyFilters(where, [
            { type: 'number_range', column: 'assessment_paper_id', value: filters.assessment_paper_id || filters.id },
            { type: 'multiselect', column: 'assessment_id', value: filters.assessment_id, cast: 'int' },
            { type: 'multiselect', column: 'paper_id', value: filters.paper_id, cast: 'int' },
            { type: 'multiselect', column: 'is_active', value: filters.is_active, cast: 'int' },
            { type: 'date_range', column: 'evaluated_at', value: filters.evaluated_at }
        ]);

        if (filters.status_id || filters.status) {
            const statusFilters = Array.isArray(filters.status_id || filters.status) ? (filters.status_id || filters.status) : [filters.status_id || filters.status];
            const conditions = [];
            const now = new Date();
            const pad = (num) => String(num).padStart(2, '0');
            const nowStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;

            for (const stat of statusFilters) {
                const s = String(stat).trim();
                if (s === 'Not scheduled') {
                    conditions.push({
                        [Op.or]: [
                            { exam_date: null },
                            { exam_start_time: null },
                            { exam_end_time: null }
                        ]
                    });
                } else if (s === 'Scheduled') {
                    conditions.push({
                        [Op.and]: [
                            { exam_date: { [Op.ne]: null } },
                            { exam_start_time: { [Op.ne]: null } },
                            sequelize.literal(`CONCAT(exam_date, ' ', exam_start_time) > '${nowStr}'`)
                        ]
                    });
                } else if (s === 'Closed') {
                    conditions.push({
                        [Op.and]: [
                            { exam_date: { [Op.ne]: null } },
                            { exam_end_time: { [Op.ne]: null } },
                            sequelize.literal(`CONCAT(exam_date, ' ', exam_end_time) < '${nowStr}'`)
                        ]
                    });
                } else if (s === 'Live') {
                    conditions.push({
                        [Op.and]: [
                            { exam_date: { [Op.ne]: null } },
                            { exam_start_time: { [Op.ne]: null } },
                            { exam_end_time: { [Op.ne]: null } },
                            sequelize.literal(`CONCAT(exam_date, ' ', exam_start_time) <= '${nowStr}'`),
                            sequelize.literal(`CONCAT(exam_date, ' ', exam_end_time) >= '${nowStr}'`)
                        ]
                    });
                }
            }
            if (conditions.length > 0) {
                where[Op.or] = conditions;
            }
        }

        const configService = require('./config');
        const showArchived = await configService.getConfigByKey('show_archived_records');
        if (String(showArchived) === '0') {
            where['$assessment.is_archived$'] = 0;
        }

        const ALLOWED_SORT_FIELDS = ['assessment_paper_id', 'assessment_id', 'paper_id', 'evaluated_at', 'is_active'];
        const ALLOWED_SORT_DIRS = ['ASC', 'DESC'];

        const orderBy = ALLOWED_SORT_FIELDS.includes(sort_by) ? sort_by : 'assessment_paper_id';
        const orderDir = ALLOWED_SORT_DIRS.includes(sort_dir.toUpperCase()) ? sort_dir.toUpperCase() : 'DESC';

        const offset = (page - 1) * limit;

        const { rows, count } = await AssessmentPaper.findAndCountAll({
            where,
            distinct: true,
            attributes: {
                include: [
                    [
                        sequelize.literal(`(
                             SELECT COUNT(*)
                             FROM assessment_candidate_paper AS acp
                             WHERE acp.assessment_paper_id = AssessmentPaper.assessment_paper_id
                               AND acp.status_id = 1
                         )`),
                        'not_started_count'
                    ],
                    [
                        sequelize.literal(`(
                             SELECT COUNT(*)
                             FROM assessment_candidate_paper AS acp
                             WHERE acp.assessment_paper_id = AssessmentPaper.assessment_paper_id
                               AND acp.status_id = 2
                         )`),
                        'in_progress_count'
                    ],
                    [
                        sequelize.literal(`(
                             SELECT COUNT(*)
                             FROM assessment_candidate_paper AS acp
                             WHERE acp.assessment_paper_id = AssessmentPaper.assessment_paper_id
                               AND acp.status_id = 3
                         )`),
                        'submitted_count'
                    ],
                    [
                        sequelize.literal(`(
                             SELECT COUNT(*)
                             FROM assessment_candidate_paper AS acp
                             WHERE acp.assessment_paper_id = AssessmentPaper.assessment_paper_id
                               AND acp.status_id = 5
                         )`),
                        'absent_count'
                    ],
                    [
                        sequelize.literal(`(
                             SELECT COUNT(*)
                             FROM assessment_candidate_paper AS acp
                             WHERE acp.assessment_paper_id = AssessmentPaper.assessment_paper_id
                               AND acp.status_id = 6
                         )`),
                        'disqualified_count'
                    ],
                    [
                        sequelize.literal(`(
                             SELECT COUNT(*)
                             FROM assessment_candidate_paper AS acp
                             INNER JOIN assessment_candidate_result AS acr ON acr.candidate_paper_id = acp.candidate_paper_id
                             WHERE acp.assessment_paper_id = AssessmentPaper.assessment_paper_id
                               AND acr.final_result = 1
                         )`),
                        'passed_count'
                    ],
                    [
                        sequelize.literal(`(
                             SELECT COUNT(*)
                             FROM assessment_candidate_paper AS acp
                             INNER JOIN assessment_candidate_result AS acr ON acr.candidate_paper_id = acp.candidate_paper_id
                             WHERE acp.assessment_paper_id = AssessmentPaper.assessment_paper_id
                               AND acr.final_result = 2
                         )`),
                        'failed_count'
                    ],
                    [
                        sequelize.literal(`(
                             SELECT COUNT(*)
                             FROM assessment_candidate_paper AS acp
                             WHERE acp.assessment_paper_id = AssessmentPaper.assessment_paper_id
                         )`),
                        'total_count'
                    ]
                ]
            },
            include: [
                {
                    model: Assessment,
                    as: 'assessment',
                    attributes: ['assessment_id', 'title', 'assessment_status_id', 'assessment_code', 'is_archived'],
                    include: [
                        {
                            model: require('../models').AssessmentStatus,
                            as: 'status',
                            attributes: ['status_id', 'status_code', 'display_label']
                        }
                    ]
                },
                {
                    model: QuestionPaper,
                    as: 'paper',
                    attributes: ['paper_id', 'title', 'duration_minutes', 'total_marks', 'is_archived']
                }
            ],
            subQuery: false,
            limit,
            offset,
            order: [[orderBy, orderDir]]
        });

        const formattedRows = rows.map(row => {
            const raw = row.toJSON();
            const statusInfo = getDynamicStatusInfo(raw.exam_date, raw.exam_start_time, raw.exam_end_time);
            return {
                ...raw,
                id: raw.assessment_paper_id,
                assessment_detail: raw.assessment,
                assessment: raw.assessment?.title || '—',
                assessment_is_archived: raw.assessment?.is_archived || 0,
                paper: raw.paper?.title || '—',
                paper_is_archived: raw.paper?.is_archived || 0,
                paper_duration_minutes: raw.paper?.duration_minutes || 0,
                paper_total_marks: raw.paper?.total_marks != null ? raw.paper.total_marks : '—',
                status: statusInfo.display_label,
                status_bgcolor: statusInfo.bgcolor,
                status_description: statusInfo.description,
                total_count: parseInt(raw.total_count) || 0,
                not_started_count: parseInt(raw.not_started_count) || 0,
                in_progress_count: parseInt(raw.in_progress_count) || 0,
                submitted_count: parseInt(raw.submitted_count) || 0,
                absent_count: parseInt(raw.absent_count) || 0,
                disqualified_count: parseInt(raw.disqualified_count) || 0,
                passed_count: parseInt(raw.passed_count) || 0,
                failed_count: parseInt(raw.failed_count) || 0,
                evaluated_at: raw.evaluated_at || '—'
            };
        });

        return {
            grid_rows: formattedRows,
            show_archived_records: showArchived === '1' ? 1 : 0,
            pagination: {
                current_page: page,
                items_per_page: limit,
                total_items: count,
                total_pages: Math.ceil(count / limit)
            }
        };
    }

    async getAssignedCandidates(assessmentId, { filters = {}, page, limit, sort_by, sort_dir = 'DESC' }) {
        const where = {
            assessment_id: assessmentId
        };

        const paperId = filters.paper_id ? parseInt(filters.paper_id, 10) : null;
        where[Op.and] = where[Op.and] || [];
        if (paperId) {
            where[Op.and].push({
                [Op.or]: [
                    { '$candidate.is_archived$': 0 },
                    {
                        [Op.and]: [
                            { '$candidate.is_archived$': 1 },
                            sequelize.literal(`EXISTS (
                                SELECT 1 FROM assessment_candidate_paper AS acp
                                WHERE acp.assessment_candidate_id = AssessmentCandidate.assessment_candidate_id
                                  AND acp.paper_id = ${paperId}
                            )`)
                        ]
                    }
                ]
            });
        } else {
            where[Op.and].push({
                '$candidate.is_archived$': 0
            });
        }

        if (filters.name) {
            const nameVal = (filters.name || '').trim();
            if (nameVal) {
                const escapedName = sequelize.escape(`%${nameVal}%`);
                where[Op.or] = [
                    { '$candidate.first_name$': { [Op.like]: `%${nameVal}%` } },
                    { '$candidate.surname$': { [Op.like]: `%${nameVal}%` } },
                    sequelize.literal(`CONCAT_WS(' ', NULLIF(TRIM(\`candidate\`.\`first_name\`), ''), NULLIF(TRIM(\`candidate\`.\`middle_name\`), ''), NULLIF(TRIM(\`candidate\`.\`surname\`), '')) LIKE ${escapedName}`)
                ];
            }
        }

        if (filters.email) {
            const emailVal = (filters.email || '').trim();
            if (emailVal) {
                where['$candidate.email$'] = { [Op.like]: `%${emailVal}%` };
            }
        }

        if (filters.designations && Array.isArray(filters.designations) && filters.designations.length > 0) {
            where['$candidate.campusProfile.interestedDesignation.name$'] = { [Op.in]: filters.designations };
        }

        if (filters.assigned === 'yes') {
            where.assessment_candidate_id = {
                [Op.in]: sequelize.literal(`(
                    SELECT assessment_candidate_id FROM assessment_candidate_paper
                    WHERE assessment_id = ${parseInt(assessmentId)}
                )`)
            };
        } else if (filters.assigned === 'no') {
            where.assessment_candidate_id = {
                [Op.notIn]: sequelize.literal(`(
                    SELECT assessment_candidate_id FROM assessment_candidate_paper
                    WHERE assessment_id = ${parseInt(assessmentId)}
                )`)
            };
        }

        const queryOptions = {
            where,
            distinct: true,
            include: [
                {
                    model: AssessmentCandidatePaper,
                    as: 'candidatePapers',
                    required: false,
                    where: { assessment_id: assessmentId },
                    include: [
                        {
                            model: QuestionPaper,
                            as: 'paper',
                            attributes: ['paper_id', 'title']
                        }
                    ]
                },
                {
                    model: AssessmentCandidateStatus,
                    as: 'status',
                    required: true,
                    where: { is_selectable: 1 },
                    attributes: ['status_id', 'display_label']
                },
                {
                    model: Candidate,
                    as: 'candidate',
                    required: true,
                    attributes: ['candidate_id', 'first_name', 'middle_name', 'surname', 'email', 'mobile_number', 'is_archived'],
                    include: [
                        {
                            model: CandidateCampus,
                            as: 'campusProfile',
                            attributes: ['interested_designation_id'],
                            include: [
                                {
                                    model: Designation,
                                    as: 'interestedDesignation',
                                    attributes: ['designation_id', 'name']
                                }
                            ]
                        }
                    ]
                }
            ],
            subQuery: false,
            order: (!sort_by)
                ? [
                    [sequelize.literal(`(
                        SELECT COUNT(*)
                        FROM assessment_candidate_paper AS acp
                        WHERE acp.assessment_candidate_id = AssessmentCandidate.assessment_candidate_id
                          AND acp.assessment_id = ${parseInt(assessmentId)}
                    )`), 'ASC'],
                    ['assessment_candidate_id', sort_dir || 'DESC']
                  ]
                : [[sort_by, sort_dir || 'DESC']]
        };

        if (limit !== undefined && page !== undefined) {
            queryOptions.limit = limit;
            queryOptions.offset = (page - 1) * limit;
        }

        const { rows, count } = await AssessmentCandidate.findAndCountAll(queryOptions);

        // Query all designations available for this assessment candidates with allow_exam_entry = 1
        const designationWhere = {
            assessment_id: assessmentId
        };
        designationWhere[Op.and] = designationWhere[Op.and] || [];
        if (paperId) {
            designationWhere[Op.and].push({
                [Op.or]: [
                    { '$candidate.is_archived$': 0 },
                    {
                        [Op.and]: [
                            { '$candidate.is_archived$': 1 },
                            sequelize.literal(`EXISTS (
                                SELECT 1 FROM assessment_candidate_paper AS acp
                                WHERE acp.assessment_candidate_id = AssessmentCandidate.assessment_candidate_id
                                  AND acp.paper_id = ${paperId}
                            )`)
                        ]
                    }
                ]
            });
        } else {
            designationWhere[Op.and].push({
                '$candidate.is_archived$': 0
            });
        }

        const allCandidatesForDesignation = await AssessmentCandidate.findAll({
            where: designationWhere,
            include: [
                {
                    model: AssessmentCandidateStatus,
                    as: 'status',
                    required: true,
                    where: { allow_exam_entry: 1 }
                },
                {
                    model: Candidate,
                    as: 'candidate',
                    required: true,
                    include: [
                        {
                            model: CandidateCampus,
                            as: 'campusProfile',
                            required: true,
                            include: [
                                {
                                    model: Designation,
                                    as: 'interestedDesignation',
                                    required: true
                                }
                            ]
                        }
                    ]
                }
            ]
        });
        const designationsList = [...new Set(
            allCandidatesForDesignation
                .map(c => c.candidate?.campusProfile?.interestedDesignation?.name)
                .filter(Boolean)
        )].sort();

        const formattedRows = rows.map(row => {
            const raw = row.toJSON();
            const candidatePapers = raw.candidatePapers || [];
            const isAssigned = candidatePapers.length > 0;
            const assignedPapersList = candidatePapers.map(cp => cp.paper?.title).filter(Boolean);
            const uniqueAssignedPapers = [...new Set(assignedPapersList)].sort();
            const assignedPaperIds = [...new Set(candidatePapers.map(cp => cp.paper?.paper_id).filter(Boolean))];
            return {
                id: raw.assessment_candidate_id,
                name: `${raw.candidate?.first_name || ''} ${raw.candidate?.middle_name || ''} ${raw.candidate?.surname || ''}`.replace(/\s+/g, ' ').trim() || '—',
                email: raw.candidate?.email || '—',
                designation: raw.candidate?.campusProfile?.interestedDesignation?.name || '—',
                is_assigned: isAssigned,
                assigned_papers: uniqueAssignedPapers.join(', ') || '—',
                assigned_paper_ids: assignedPaperIds
            };
        });

        const assignedPapers = await AssessmentCandidatePaper.findAll({
            where: { assessment_id: assessmentId },
            attributes: ['assessment_candidate_id']
        });
        const assignedIds = [...new Set(assignedPapers.map(ap => ap.assessment_candidate_id))];

        return {
            grid_rows: formattedRows,
            designations: designationsList,
            assigned_candidate_ids: assignedIds,
            pagination: {
                current_page: page,
                items_per_page: limit,
                total_items: count,
                total_pages: Math.ceil(count / limit)
            }
        };
    }

    async getPapersForAssessment(assessmentId) {
        const list = await AssessmentPaper.findAll({
            where: { assessment_id: assessmentId },
            include: [{
                model: QuestionPaper,
                as: 'paper',
                attributes: ['paper_id', 'title']
            }]
        });
        return list.map(item => ({
            paper_id: item.paper_id,
            title: item.paper?.title || `Paper ID: ${item.paper_id}`
        }));
    }

    async assignCandidates(assessmentId, paperId, candidateIds) {
        if (!candidateIds || !Array.isArray(candidateIds) || candidateIds.length === 0) {
            throw new ValidationError('No candidates selected.');
        }
        if (!paperId) {
            throw new ValidationError('No paper selected.');
        }

        const ap = await AssessmentPaper.findOne({
            where: {
                assessment_id: assessmentId,
                paper_id: paperId
            }
        });
        if (!ap) {
            throw new ValidationError('Selected paper is not associated with this assessment.');
        }

        const candidates = await AssessmentCandidate.findAll({
            where: {
                assessment_candidate_id: { [Op.in]: candidateIds },
                assessment_id: assessmentId
            },
            include: [{
                model: AssessmentCandidateStatus,
                as: 'status',
                required: true,
                where: { allow_exam_entry: 1 }
            }]
        });

        await sequelize.transaction(async (t) => {
            for (const candidate of candidates) {
                const cid = candidate.assessment_candidate_id;

                const existing = await AssessmentCandidatePaper.findOne({
                    where: {
                        assessment_candidate_id: cid,
                        assessment_paper_id: ap.assessment_paper_id
                    },
                    transaction: t
                });

                if (!existing) {
                    const candidate_start_at = (ap.exam_date && ap.exam_start_time) ? new Date(`${ap.exam_date}T${ap.exam_start_time}`) : null;
                    const candidate_end_at = (ap.exam_date && ap.exam_end_time) ? new Date(`${ap.exam_date}T${ap.exam_end_time}`) : null;

                    const newPaper = await AssessmentCandidatePaper.create({
                        assessment_id: ap.assessment_id,
                        candidate_id: candidate.candidate_id,
                        paper_id: ap.paper_id,
                        assessment_candidate_id: cid,
                        assessment_paper_id: ap.assessment_paper_id,
                        attempt_number: 1,
                        status_id: 1,
                        candidate_start_at,
                        candidate_end_at
                    }, { transaction: t });

                    const candidatePaperId = newPaper.candidate_paper_id;
                    const pId = ap.paper_id;

                    const sections = await QuestionPaperSection.findAll({
                        where: { paper_id: pId },
                        order: [['position', 'ASC']],
                        transaction: t
                    });

                    for (const sec of sections) {
                        await AssessmentCandidateAnswerSection.create({
                            candidate_paper_id: candidatePaperId,
                            section_id: sec.paper_section_id,
                            current_time: null,
                            time_consumed_seconds: 0,
                            is_blocked: 0,
                            answer_id: null
                        }, { transaction: t });

                        const paperQuestions = await QuestionPaperQuestion.findAll({
                            where: { paper_id: pId, section_id: sec.paper_section_id },
                            order: [['paper_question_id', 'ASC']],
                            transaction: t
                        });

                        let positions = Array.from({ length: paperQuestions.length }, (_, idx) => idx + 1);
                        if (ap.shuffle_questions === 1) {
                            for (let i = positions.length - 1; i > 0; i--) {
                                const j = Math.floor(Math.random() * (i + 1));
                                [positions[i], positions[j]] = [positions[j], positions[i]];
                            }
                        }

                        for (let i = 0; i < paperQuestions.length; i++) {
                            const pq = paperQuestions[i];
                            await AssessmentCandidateAnswer.create({
                                candidate_paper_id: candidatePaperId,
                                paper_question_id: pq.paper_question_id,
                                position: positions[i],
                                assigned_marks: pq.assigned_marks || 0.00,
                                answer_json: null,
                                answer_text: null,
                                is_correct: null
                            }, { transaction: t });
                        }
                    }
                }
            }
        });
    }

    async unassignCandidates(assessmentId, paperId, candidateIds) {
        if (!candidateIds || !Array.isArray(candidateIds) || candidateIds.length === 0) {
            throw new ValidationError('No candidates selected.');
        }
        if (!paperId) {
            throw new ValidationError('No paper selected.');
        }

        const ap = await AssessmentPaper.findOne({
            where: {
                assessment_id: assessmentId,
                paper_id: paperId
            }
        });
        if (!ap) {
            throw new ValidationError('Selected paper is not associated with this assessment.');
        }

        await sequelize.transaction(async (t) => {
            const existingLinks = await AssessmentCandidatePaper.findAll({
                where: {
                    assessment_candidate_id: { [Op.in]: candidateIds },
                    assessment_paper_id: ap.assessment_paper_id
                },
                transaction: t
            });

            for (const link of existingLinks) {
                const candidatePaperId = link.candidate_paper_id;

                // Delete all photo captures via the common function
                const violationSummaryService = require('./assessmentCandidateViolationSummary');
                await violationSummaryService.deleteCapturedImages(candidatePaperId, { transaction: t });

                await link.destroy({ transaction: t });
            }
        });
    }

    async calculateResult(assessmentPaperId, { candidateId = null, adminId = null } = {}) {
        const assessmentPaper = await AssessmentPaper.findByPk(assessmentPaperId);
        if (!assessmentPaper) {
            throw new ValidationError('Assessment paper not found.');
        }

        const paperWhere = { assessment_paper_id: assessmentPaperId };
        if (candidateId) {
            paperWhere.candidate_id = candidateId;
        }

        if (candidateId) {
            // Keep the original synchronous transaction block for single candidate
            await sequelize.transaction(async (t) => {
                const candidatePapers = await AssessmentCandidatePaper.findAll({
                    where: paperWhere,
                    include: [
                        {
                            model: AssessmentCandidatePaperStatus,
                            as: 'paperStatus',
                            required: true
                        }
                    ],
                    transaction: t
                });

                const absentStatus = await AssessmentCandidatePaperStatus.findOne({
                    where: { status_code: 'ABSENT' },
                    transaction: t
                });
                const absentStatusId = absentStatus ? absentStatus.status_id : 5;

                for (const cp of candidatePapers) {
                    // Step 1: Only check and set correctness for answers that don't have is_correct evaluated (i.e. is_correct IS NULL)
                    const uncalculatedAnswers = await AssessmentCandidateAnswer.findAll({
                        where: {
                            candidate_paper_id: cp.candidate_paper_id,
                            is_correct: null
                        },
                        include: [
                            {
                                model: QuestionPaperQuestion,
                                as: 'paperQuestion',
                                include: [
                                    {
                                        model: Question,
                                        as: 'question',
                                        include: [
                                            { model: QuestionType, as: 'questionType' },
                                            { model: QuestionOption, as: 'options' },
                                            {
                                                model: sequelize.models.QuestionCodingMap,
                                                as: 'codingMaps',
                                                include: [
                                                    {
                                                        model: sequelize.models.ExecutionEnvironment,
                                                        as: 'executionEnvironment'
                                                    }
                                                ]
                                            }
                                        ]
                                    }
                                ]
                            }
                        ],
                        transaction: t
                    });

                    for (const ans of uncalculatedAnswers) {
                        const pq = ans.paperQuestion;
                        if (!pq || !pq.question) continue;

                        const question = pq.question;
                        const qType = question.questionType;

                        if (qType && (qType.type_code === 'MCQ_SINGLE' || qType.type_code === 'MCQ_MULTI')) {
                            const correctOptionIds = (question.options || [])
                                .filter(opt => Number(opt.is_correct) === 1)
                                .map(opt => opt.option_id);

                            let candidateOptionIds = [];
                            if (ans.answer_json) {
                                if (Array.isArray(ans.answer_json)) {
                                    candidateOptionIds = ans.answer_json;
                                } else if (typeof ans.answer_json === 'string') {
                                    try {
                                        candidateOptionIds = JSON.parse(ans.answer_json);
                                    } catch (e) {
                                        candidateOptionIds = ans.answer_json.split(',')
                                            .map(x => parseInt(x.trim(), 10))
                                            .filter(Boolean);
                                    }
                                } else if (typeof ans.answer_json === 'number') {
                                    candidateOptionIds = [ans.answer_json];
                                }
                            }

                            candidateOptionIds = [...new Set(candidateOptionIds.map(Number).filter(x => !isNaN(x)))];
                            const isAttempted = candidateOptionIds.length > 0;
                            const isCorrect = isAttempted &&
                                candidateOptionIds.length === correctOptionIds.length &&
                                correctOptionIds.every(id => candidateOptionIds.includes(id));

                            await ans.update({
                                is_correct: isCorrect ? 1 : 0,
                                evaluator_type: qType?.evaluator_engine || null
                            }, { transaction: t });
                        } else if (qType && (qType.type_code === 'CODING' || qType.type_code === 'SQL_QUERY')) {
                            const isSqlQuery = qType.type_code === 'SQL_QUERY';
                            const solutionCode = ans.answer_text || '';
                            let lang = isSqlQuery ? 'sql' : 'python';
                            if (!isSqlQuery && ans.answer_json) {
                                if (Array.isArray(ans.answer_json)) {
                                    lang = ans.answer_json[0];
                                } else if (typeof ans.answer_json === 'string') {
                                    try {
                                        const parsed = JSON.parse(ans.answer_json);
                                        if (Array.isArray(parsed)) lang = parsed[0];
                                    } catch (e) {
                                        lang = ans.answer_json;
                                    }
                                }
                            }

                            const isAttempted = typeof solutionCode === 'string' && solutionCode.trim() !== '';

                             if (isAttempted) {
                                 const testCases = await QuestionTestCase.findAll({
                                     where: { question_id: question.question_id },
                                     order: [['position', 'ASC']],
                                     transaction: t
                                 });

                                 const matchedCodingMap = (question.codingMaps || []).find(cm => {
                                     const env = cm.executionEnvironment;
                                     if (!env) return false;
                                     const envCode = (env.runtime_code || '').toLowerCase();
                                     const envName = (env.runtime_name || '').toLowerCase();
                                     const langLower = lang.toLowerCase();
                                     return envCode === langLower
                                         || envCode.includes(langLower)
                                         || langLower.includes(envCode)
                                         || envName.includes(langLower)
                                         || langLower.includes(envName);
                                 }) || (question.codingMaps || []).find(cm => cm.executionEnvironment?.execution_engine === 'custom_api');
                                 const executionEngine = matchedCodingMap?.executionEnvironment?.execution_engine;

                                 let testCaseResults = [];

                                 if (executionEngine === 'custom_api') {
                                     try {
                                         const questionService = require('./question');
                                         const formattedCases = testCases.map(tc => ({
                                             input_data: tc.input_data || '',
                                             expected_output: tc.expected_output || ''
                                         }));
                                         const runResult = await questionService.runNodeCode(solutionCode, formattedCases, question.config_json);
                                         
                                         testCaseResults = runResult.cases.map((c, idx) => {
                                             const originalTc = testCases[idx] || {};
                                             return {
                                                 test_case_id: originalTc.test_case_id,
                                                 input_data: originalTc.input_data,
                                                 expected_output: originalTc.expected_output,
                                                 actual_output: c.stdout || '',
                                                 compile_output: '',
                                                 stderr: c.stderr || '',
                                                 message: '',
                                                 status: c.status,
                                                 is_hidden: originalTc.is_hidden,
                                                 passed: c.passed
                                             };
                                         });
                                     } catch (err) {
                                         console.error("Custom api calculateResult execution failed:", err);
                                         testCaseResults = testCases.map(tc => ({
                                             test_case_id: tc.test_case_id,
                                             input_data: tc.input_data,
                                             expected_output: tc.expected_output,
                                             actual_output: '',
                                             compile_output: '',
                                             stderr: err.message || 'Execution error',
                                             message: 'Failed to run on custom engine',
                                             status: 'Runtime Error',
                                             is_hidden: tc.is_hidden,
                                             passed: false
                                         }));
                                     }
                                 } else {
                                     const configService = require('./config');
                                     const judge0Settings = await configService.getSettingsBySectionKey('judge0_integration');
                                     const apiUrl = judge0Settings.api_url || 'http://192.168.0.98:2358';
                                     const apiKey = judge0Settings.api_key;
                                     const cpuTimeLimit = parseFloat(judge0Settings.execution_timeout_sec) || 10;
                                     const memoryLimit = parseFloat(judge0Settings.memory_limit_mb) ? parseFloat(judge0Settings.memory_limit_mb) * 1000 : 512 * 1000;

                                     const getLanguageId = (monacoLang) => {
                                         const mapping = {
                                             'python': 71, 'javascript': 63, 'cpp': 54, 'java': 62, 'c': 50,
                                             'csharp': 51, 'go': 60, 'rust': 73, 'php': 68, 'ruby': 72,
                                             'swift': 83, 'typescript': 74, 'shell': 46, 'kotlin': 78,
                                             'scala': 81, 'lua': 64, 'perl': 85, 'r': 80
                                         };
                                         return mapping[monacoLang?.toLowerCase()] || 71;
                                     };

                                     testCaseResults = await mapConcurrent(testCases, 4, async (tc) => {
                                         let actualOutput = '';
                                         let isPassed = false;
                                         let statusObj = { id: 13, description: 'Compilation Error' };
                                         let compileOutput = '';
                                         let stderr = '';
                                         let message = '';

                                         try {
                                              const monacoLang = matchedCodingMap?.executionEnvironment?.monaco_language_id || 'python';
                                              const judge0LangId = matchedCodingMap?.executionEnvironment?.judge0_language_id || getLanguageId(monacoLang);
                                              let wrappedSource;

                                              if (isSqlQuery) {
                                                  const parsedConfig = typeof question.config_json === 'string' ? JSON.parse(question.config_json) : question.config_json;
                                                  const schemaSql = parsedConfig?.schema_sql || '';
                                                  const seedSql = tc.input_data || '';
                                                  wrappedSource = `.headers on\n.mode list\n.separator "|"\n\n${schemaSql}\n\n${seedSql}\n\n${solutionCode}`;
                                              } else {
                                                  wrappedSource = wrapCode(solutionCode, monacoLang, question.config_json);
                                              }
                                              const headers = { 'Content-Type': 'application/json' };
                                              if (apiKey) {
                                                  headers['X-Auth-Token'] = apiKey;
                                              }
                                              const response = await axios.post(`${apiUrl}/submissions?base64_encoded=false&wait=true`, {
                                                  source_code: wrappedSource,
                                                  language_id: isSqlQuery ? 82 : judge0LangId,
                                                  stdin: isSqlQuery ? '' : (tc.input_data || ''),
                                                  cpu_time_limit: cpuTimeLimit,
                                                  memory_limit: memoryLimit,
                                                  compiler_options: (!isSqlQuery && monacoLang === 'java') ? "-J-Xms16m -J-Xmx32m -J-XX:+UseSerialGC -J-XX:MaxMetaspaceSize=32m -J-XX:CompressedClassSpaceSize=16m -J-XX:ReservedCodeCacheSize=16m" : ""
                                              }, { 
                                                  headers,
                                                  timeout: 10000 
                                              });

                                            if (response.status === 201 || response.status === 200) {
                                                const resData = response.data;
                                                statusObj = resData.status || statusObj;
                                                compileOutput = resData.compile_output || '';
                                                stderr = resData.stderr || '';
                                                message = resData.message || '';
                                                actualOutput = resData.stdout || '';
                                                const parsedConfig = typeof question.config_json === 'string' ? JSON.parse(question.config_json) : question.config_json;
                                                const returnType = isSqlQuery ? 'sql' : (parsedConfig?.return_type || 'integer');
                                                const configOptions = {
                                                    order_matters: Boolean(parsedConfig?.order_matters),
                                                    check_column_names: Boolean(parsedConfig?.check_column_names),
                                                    float_tolerance: typeof parsedConfig?.float_tolerance === 'number' ? parsedConfig.float_tolerance : 1e-6
                                                };
                                                isPassed = statusObj.id === 3 && compareOutputs(actualOutput, tc.expected_output, returnType, configOptions);
                                            }
                                        } catch (err) {
                                            console.error(`Judge0 execution failed for testcase ID ${tc.test_case_id}:`, err.message);
                                            stderr = err.message || 'Execution error';
                                        }

                                        return {
                                            test_case_id: tc.test_case_id,
                                            input_data: tc.input_data,
                                            expected_output: tc.expected_output,
                                            actual_output: actualOutput,
                                            compile_output: compileOutput,
                                            stderr: stderr,
                                            message: message,
                                            status: statusObj.description,
                                            is_hidden: tc.is_hidden,
                                            passed: isPassed
                                        };
                                     });
                                 }

                                 const passedCount = testCaseResults.filter(r => r.passed).length;
                                 const totalCount = testCases.length;
                                 const isCorrect = totalCount > 0 && passedCount === totalCount;

                                 await ans.update({
                                     is_correct: isCorrect ? 1 : 0,
                                     compiler_output: JSON.stringify(testCaseResults),
                                     evaluator_type: executionEngine === 'custom_api' ? 'custom_api' : (question.questionType?.evaluator_engine || 'sandbox')
                                 }, { transaction: t });
                             } else {
                                 await ans.update({
                                     is_correct: 0,
                                     compiler_output: null,
                                     evaluator_type: question.questionType?.evaluator_engine || 'sandbox'
                                 }, { transaction: t });
                             }
                        } else {
                            await ans.update({
                                is_correct: 0,
                                evaluator_type: qType?.evaluator_engine || null
                            }, { transaction: t });
                        }
                    }

                    // Step 2: Calculate marking/negative marking and final results for ALL questions (both newly evaluated and pre-existing)
                    let statusCode = cp.paperStatus?.status_code;

                    if (statusCode === 'NOT_STARTED') {
                        await cp.update({ status_id: absentStatusId }, { transaction: t });
                        statusCode = 'ABSENT';
                    }

                    const allAnswers = await AssessmentCandidateAnswer.findAll({
                        where: { candidate_paper_id: cp.candidate_paper_id },
                        include: [
                            {
                                model: QuestionPaperQuestion,
                                as: 'paperQuestion',
                                include: [
                                    {
                                        model: Question,
                                        as: 'question',
                                        include: [{ model: QuestionType, as: 'questionType' }]
                                    }
                                ]
                            }
                        ],
                        transaction: t
                    });

                    let totalQuestions = 0;
                    let attemptedQuestions = 0;
                    let correctAnswers = 0;
                    let wrongAnswers = 0;
                    let totalMarks = 0.0;
                    let totalNegativeMarks = 0.0;
                    let totalObtainedMarks = 0.0;

                    for (const ans of allAnswers) {
                        const pq = ans.paperQuestion;
                        if (!pq || !pq.question) continue;

                        const question = pq.question;
                        const qType = question.questionType;

                        totalQuestions++;
                        const assignedMarks = parseFloat(pq.assigned_marks || 0);
                        totalMarks += assignedMarks;

                        let isAttempted = false;
                        if (qType && (qType.type_code === 'MCQ_SINGLE' || qType.type_code === 'MCQ_MULTI')) {
                            let candidateOptionIds = [];
                            if (ans.answer_json) {
                                if (Array.isArray(ans.answer_json)) {
                                    candidateOptionIds = ans.answer_json;
                                } else if (typeof ans.answer_json === 'string') {
                                    try {
                                        candidateOptionIds = JSON.parse(ans.answer_json);
                                    } catch (e) {
                                        candidateOptionIds = ans.answer_json.split(',')
                                            .map(x => parseInt(x.trim(), 10))
                                            .filter(Boolean);
                                    }
                                } else if (typeof ans.answer_json === 'number') {
                                    candidateOptionIds = [ans.answer_json];
                                }
                            }
                            candidateOptionIds = [...new Set(candidateOptionIds.map(Number).filter(x => !isNaN(x)))];
                            isAttempted = candidateOptionIds.length > 0;
                        } else if (qType && (qType.type_code === 'CODING' || qType.type_code === 'SQL_QUERY')) {
                            const solutionCode = ans.answer_text || '';
                            isAttempted = typeof solutionCode === 'string' && solutionCode.trim() !== '';
                        } else {
                            isAttempted = typeof ans.answer_text === 'string' && ans.answer_text.trim() !== '';
                        }

                        if (isAttempted) {
                            attemptedQuestions++;
                        }

                        let obtainedMarks = 0.0;
                        let negativeMarks = 0.0;

                        if (Number(ans.is_correct) === 1) {
                            correctAnswers++;
                            obtainedMarks = assignedMarks;
                        } else {
                            if (isAttempted) {
                                wrongAnswers++;
                                if (Number(assessmentPaper.negative_marking_enabled) === 1) {
                                    const negPercentage = parseFloat(assessmentPaper.negative_mark_percentage || 0);
                                    negativeMarks = (negPercentage / 100.0) * assignedMarks;
                                }
                            }
                        }

                        totalObtainedMarks += obtainedMarks;
                        totalNegativeMarks += negativeMarks;

                        await ans.update({
                            assigned_marks: assignedMarks,
                            obtained_marks: obtainedMarks,
                            negative_marks: negativeMarks,
                            evaluated_at: new Date()
                        }, { transaction: t });
                    }

                    if (totalQuestions === 0) {
                        const paperQuestions = await QuestionPaperQuestion.findAll({
                            where: { paper_id: cp.paper_id },
                            transaction: t
                        });
                        totalQuestions = paperQuestions.length;
                        totalMarks = paperQuestions.reduce((sum, pq) => sum + parseFloat(pq.assigned_marks || 0), 0);
                    }

                    const skippedQuestions = totalQuestions - attemptedQuestions;
                    const netObtainedMarks = totalObtainedMarks - totalNegativeMarks;
                    const percentage = totalMarks > 0 ? (netObtainedMarks / totalMarks) * 100.0 : 0.0;

                    let finalResult = 2; // Default to FAIL
                    if (statusCode === 'ABSENT' || statusCode === 'DISQUALIFIED' || statusCode === 'NOT_STARTED') {
                        finalResult = 2; // FAIL
                    } else {
                        const passingPercentage = parseFloat(assessmentPaper.passing_percentage || 0);
                        finalResult = percentage >= passingPercentage ? 1 : 2;
                    }

                    let result = await AssessmentCandidateResult.findOne({
                        where: { candidate_paper_id: cp.candidate_paper_id },
                        transaction: t
                    });

                    const resultData = {
                        candidate_paper_id: cp.candidate_paper_id,
                        total_questions: totalQuestions,
                        attempted_questions: attemptedQuestions,
                        correct_answers: correctAnswers,
                        wrong_answers: wrongAnswers,
                        skipped_questions: skippedQuestions,
                        total_marks: totalMarks,
                        obtained_marks: totalObtainedMarks,
                        negative_marks: totalNegativeMarks,
                        percentage: parseFloat(percentage.toFixed(2)),
                        final_result: finalResult,
                        evaluated_at: new Date(),
                        evaluated_by_id: adminId
                    };

                    if (result) {
                        await result.update(resultData, { transaction: t });
                    } else {
                        await AssessmentCandidateResult.create(resultData, { transaction: t });
                    }

                    await cp.update({
                        evaluated_at: new Date()
                    }, { transaction: t });
                }

                // Update percentiles for all results of this paper
                const allResults = await AssessmentCandidateResult.findAll({
                    include: [{
                        model: AssessmentCandidatePaper,
                        as: 'candidatePaper',
                        where: { assessment_paper_id: assessmentPaperId },
                        required: true
                    }],
                    transaction: t
                });

                if (allResults.length > 0) {
                    const totalCandidates = allResults.length;
                    const scores = allResults.map(r => parseFloat(r.obtained_marks || 0) - parseFloat(r.negative_marks || 0));

                    for (const res of allResults) {
                        const score = parseFloat(res.obtained_marks || 0) - parseFloat(res.negative_marks || 0);
                        const countLessThan = scores.filter(s => s < score).length;
                        const countEqual = scores.filter(s => s === score).length;
                        const percentileRank = ((countLessThan + (0.5 * countEqual)) / totalCandidates) * 100.0;
                        await res.update({
                            percentile_rank: parseFloat(percentileRank.toFixed(2))
                        }, { transaction: t });
                    }
                }
            });
            return { async: false };
        }

        // Asynchronous/Bulk processing for all candidates
        const candidatePapers = await AssessmentCandidatePaper.findAll({
            where: paperWhere,
            include: [
                {
                    model: AssessmentCandidatePaperStatus,
                    as: 'paperStatus',
                    required: true
                },
                {
                    model: Candidate,
                    as: 'candidate',
                    attributes: ['candidate_id', 'first_name', 'middle_name', 'surname', 'email']
                }
            ]
        });

        // Determine all question types present in the paper
        const paperQuestions = await QuestionPaperQuestion.findAll({
            where: { paper_id: assessmentPaper.paper_id },
            include: [
                {
                    model: Question,
                    as: 'question',
                    required: true,
                    include: [
                        {
                            model: QuestionType,
                            as: 'questionType',
                            required: true
                        }
                    ]
                }
            ]
        });
        const questionTypesInPaper = [...new Set(paperQuestions.map(pq => pq.question?.questionType?.type_code).filter(Boolean))];

        const responseCandidates = candidatePapers.map(cp => {
            const name = cp.candidate
                ? `${cp.candidate.first_name || ''} ${cp.candidate.surname || ''}`.trim() || '—'
                : '—';
            return {
                candidate_paper_id: cp.candidate_paper_id,
                candidate_id: cp.candidate_id,
                name,
                email: cp.candidate?.email || '—',
                status_code: cp.paperStatus?.status_code || 'NOT_STARTED'
            };
        });

        return {
            async: true,
            candidates: responseCandidates,
            questionTypes: questionTypesInPaper
        };
    }

    async startCalculate(assessmentPaperId, adminId) {
        const assessmentPaper = await AssessmentPaper.findByPk(assessmentPaperId);
        if (!assessmentPaper) {
            throw new ValidationError('Assessment paper not found.');
        }

        const paperWhere = { assessment_paper_id: assessmentPaperId };
        const candidatePapers = await AssessmentCandidatePaper.findAll({
            where: paperWhere,
            include: [
                {
                    model: AssessmentCandidatePaperStatus,
                    as: 'paperStatus',
                    required: true
                },
                {
                    model: Candidate,
                    as: 'candidate',
                    attributes: ['candidate_id', 'first_name', 'middle_name', 'surname', 'email']
                }
            ]
        });

        const paperQuestions = await QuestionPaperQuestion.findAll({
            where: { paper_id: assessmentPaper.paper_id },
            include: [
                {
                    model: Question,
                    as: 'question',
                    required: true,
                    include: [
                        {
                            model: QuestionType,
                            as: 'questionType',
                            required: true
                        }
                    ]
                }
            ]
        });
        const questionTypesInPaper = [...new Set(paperQuestions.map(pq => pq.question?.questionType?.type_code).filter(Boolean))];

        // Trigger asynchronous background calculation
        setImmediate(async () => {
            try {
                await this.runBackgroundCalculate(assessmentPaper, candidatePapers, questionTypesInPaper, adminId);
            } catch (err) {
                console.error("Background result calculation failed:", err);
            }
        });

        return { started: true };
    }

    async runBackgroundCalculate(assessmentPaper, candidatePapers, questionTypesInPaper, adminId) {
        const assessmentPaperId = assessmentPaper.assessment_paper_id;
        const emitProgress = (data) => {
            try {
                const io = getIo();
                if (io) {
                    io.to("admin-results").emit("calculate_progress", {
                        assessment_paper_id: Number(assessmentPaperId),
                        ...data
                    });
                }
            } catch (err) {
                console.error("Socket emit failed:", err);
            }
        };

        const absentStatus = await AssessmentCandidatePaperStatus.findOne({
            where: { status_code: 'ABSENT' }
        });
        const absentStatusId = absentStatus ? absentStatus.status_id : 5;

        // Check if there are any answers that are not yet evaluated (is_correct IS NULL)
        const uncalculatedCount = await AssessmentCandidateAnswer.count({
            where: {
                candidate_paper_id: candidatePapers.map(cp => cp.candidate_paper_id),
                is_correct: null
            }
        });

        if (uncalculatedCount > 0) {
            // Step 1: Process MCQ_SINGLE and MCQ_MULTI correctness (for uncalculated answers only)
            const mcqTypes = ['MCQ_SINGLE', 'MCQ_MULTI'];
            for (const typeCode of mcqTypes) {
                if (questionTypesInPaper.includes(typeCode)) {
                    emitProgress({ type: 'phase_start', phase: typeCode });

                    for (const cp of candidatePapers) {
                        emitProgress({ type: 'candidate_start', candidate_paper_id: cp.candidate_paper_id, phase: typeCode });

                        // Fetch MCQ answers for this typeCode which are NOT evaluated yet
                        const answers = await AssessmentCandidateAnswer.findAll({
                            where: {
                                candidate_paper_id: cp.candidate_paper_id,
                                is_correct: null
                            },
                            include: [
                                {
                                    model: QuestionPaperQuestion,
                                    as: 'paperQuestion',
                                    required: true,
                                    include: [
                                        {
                                            model: Question,
                                            as: 'question',
                                            required: true,
                                            include: [
                                                {
                                                    model: QuestionType,
                                                    as: 'questionType',
                                                    required: true,
                                                    where: { type_code: typeCode }
                                                },
                                                {
                                                    model: QuestionOption,
                                                    as: 'options'
                                                }
                                            ]
                                        }
                                    ]
                                }
                            ]
                        });

                        for (const ans of answers) {
                            const pq = ans.paperQuestion;
                            if (!pq || !pq.question) continue;

                            const question = pq.question;

                            const correctOptionIds = (question.options || [])
                                .filter(opt => Number(opt.is_correct) === 1)
                                .map(opt => opt.option_id);

                            let candidateOptionIds = [];
                            if (ans.answer_json) {
                                if (Array.isArray(ans.answer_json)) {
                                    candidateOptionIds = ans.answer_json;
                                } else if (typeof ans.answer_json === 'string') {
                                    try {
                                        candidateOptionIds = JSON.parse(ans.answer_json);
                                    } catch (e) {
                                        candidateOptionIds = ans.answer_json.split(',')
                                            .map(x => parseInt(x.trim(), 10))
                                            .filter(Boolean);
                                    }
                                } else if (typeof ans.answer_json === 'number') {
                                    candidateOptionIds = [ans.answer_json];
                                }
                            }

                            candidateOptionIds = [...new Set(candidateOptionIds.map(Number).filter(x => !isNaN(x)))];

                            const isAttempted = candidateOptionIds.length > 0;
                            const isCorrect = isAttempted &&
                                candidateOptionIds.length === correctOptionIds.length &&
                                correctOptionIds.every(id => candidateOptionIds.includes(id));

                            await ans.update({
                                is_correct: isCorrect ? 1 : 0,
                                evaluator_type: question.questionType?.evaluator_engine || null
                            });
                        }

                        emitProgress({ type: 'candidate_complete', candidate_paper_id: cp.candidate_paper_id, phase: typeCode, skipped: answers.length === 0 });
                    }
                }
            }

            // Step 1 (continued): Process CODING questions correctness (for uncalculated answers only)
            const codingTypeCode = 'CODING';
            if (questionTypesInPaper.includes(codingTypeCode)) {
                emitProgress({ type: 'phase_start', phase: codingTypeCode });

                for (const cp of candidatePapers) {
                    emitProgress({ type: 'candidate_start', candidate_paper_id: cp.candidate_paper_id, phase: codingTypeCode });

                    // Fetch Coding answers for this candidate which are NOT evaluated yet
                    const answers = await AssessmentCandidateAnswer.findAll({
                        where: {
                            candidate_paper_id: cp.candidate_paper_id,
                            is_correct: null
                        },
                        include: [
                            {
                                model: QuestionPaperQuestion,
                                as: 'paperQuestion',
                                required: true,
                                include: [
                                    {
                                        model: Question,
                                        as: 'question',
                                        required: true,
                                        include: [
                                            {
                                                model: QuestionType,
                                                as: 'questionType',
                                                required: true,
                                                where: { type_code: codingTypeCode }
                                            },
                                            {
                                                model: sequelize.models.QuestionCodingMap,
                                                as: 'codingMaps',
                                                include: [
                                                    {
                                                        model: sequelize.models.ExecutionEnvironment,
                                                        as: 'executionEnvironment'
                                                    }
                                                ]
                                            }
                                        ]
                                    }
                                ]
                            }
                        ]
                    });

                    for (const ans of answers) {
                        const pq = ans.paperQuestion;
                        if (!pq || !pq.question) continue;

                        const question = pq.question;

                        const solutionCode = ans.answer_text || '';
                        let lang = 'python';
                        if (ans.answer_json) {
                            if (Array.isArray(ans.answer_json)) {
                                lang = ans.answer_json[0];
                            } else if (typeof ans.answer_json === 'string') {
                                try {
                                    const parsed = JSON.parse(ans.answer_json);
                                    if (Array.isArray(parsed)) lang = parsed[0];
                                } catch (e) {
                                    lang = ans.answer_json;
                                }
                            }
                        }

                        const isAttempted = typeof solutionCode === 'string' && solutionCode.trim() !== '';

                        if (isAttempted) {
                            const testCases = await QuestionTestCase.findAll({
                                where: { question_id: question.question_id },
                                order: [['position', 'ASC']]
                            });

                            const matchedCodingMap = (question.codingMaps || []).find(cm => {
                                const env = cm.executionEnvironment;
                                if (!env) return false;
                                const envCode = (env.runtime_code || '').toLowerCase();
                                const envName = (env.runtime_name || '').toLowerCase();
                                const langLower = lang.toLowerCase();
                                return envCode === langLower
                                    || envCode.includes(langLower)
                                    || langLower.includes(envCode)
                                    || envName.includes(langLower)
                                    || langLower.includes(envName);
                            }) || (question.codingMaps || []).find(cm => cm.executionEnvironment?.execution_engine === 'custom_api');
                            const executionEngine = matchedCodingMap?.executionEnvironment?.execution_engine;

                            let testCaseResults = [];

                            if (executionEngine === 'custom_api') {
                                try {
                                    const questionService = require('./question');
                                    const formattedCases = testCases.map(tc => ({
                                        input_data: tc.input_data || '',
                                        expected_output: tc.expected_output || ''
                                    }));
                                    const runResult = await questionService.runNodeCode(solutionCode, formattedCases, question.config_json);
                                    
                                    testCaseResults = runResult.cases.map((c, idx) => {
                                        const originalTc = testCases[idx] || {};
                                        return {
                                            test_case_id: originalTc.test_case_id,
                                            input_data: originalTc.input_data,
                                            expected_output: originalTc.expected_output,
                                            actual_output: c.stdout || '',
                                            compile_output: '',
                                            stderr: c.stderr || '',
                                            message: '',
                                            status: c.status,
                                            is_hidden: originalTc.is_hidden,
                                            passed: c.passed
                                        };
                                    });
                                } catch (err) {
                                    console.error("Custom api runBackgroundCalculate execution failed:", err);
                                    testCaseResults = testCases.map(tc => ({
                                        test_case_id: tc.test_case_id,
                                        input_data: tc.input_data,
                                        expected_output: tc.expected_output,
                                        actual_output: '',
                                        compile_output: '',
                                        stderr: err.message || 'Execution error',
                                        message: 'Failed to run on custom engine',
                                        status: 'Runtime Error',
                                        is_hidden: tc.is_hidden,
                                        passed: false
                                    }));
                                }
                            } else {
                                const configService = require('./config');
                                const judge0Settings = await configService.getSettingsBySectionKey('judge0_integration');
                                const apiUrl = judge0Settings.api_url || 'http://192.168.0.98:2358';
                                const apiKey = judge0Settings.api_key;
                                const cpuTimeLimit = parseFloat(judge0Settings.execution_timeout_sec) || 10;
                                const memoryLimit = parseFloat(judge0Settings.memory_limit_mb) ? parseFloat(judge0Settings.memory_limit_mb) * 1000 : 512 * 1000;

                                const getLanguageId = (langName) => {
                                    const mapping = {
                                        'python': 71, 'javascript': 63, 'cpp': 54, 'java': 62, 'c': 50,
                                        'csharp': 51, 'go': 60, 'rust': 73, 'php': 68, 'ruby': 72,
                                        'swift': 83, 'typescript': 74, 'shell': 46, 'kotlin': 78,
                                        'scala': 81, 'lua': 64, 'perl': 67, 'r': 80
                                    };
                                    return mapping[langName?.toLowerCase()] || 71;
                                };

                                testCaseResults = await mapConcurrent(testCases, 4, async (tc) => {
                                    let actualOutput = '';
                                    let isPassed = false;
                                    let statusObj = { id: 13, description: 'Compilation Error' };
                                    let compileOutput = '';
                                    let stderr = '';
                                    let message = '';

                                    try {
                                        const monacoLang = matchedCodingMap?.executionEnvironment?.monaco_language_id || 'python';
                                        const judge0LangId = matchedCodingMap?.executionEnvironment?.judge0_language_id || getLanguageId(monacoLang);

                                        const wrappedSource = wrapCode(solutionCode, monacoLang, question.config_json);
                                        const headers = { 'Content-Type': 'application/json' };
                                        if (apiKey) {
                                            headers['X-Auth-Token'] = apiKey;
                                        }
                                        const response = await axios.post(`${apiUrl}/submissions?base64_encoded=false&wait=true`, {
                                            source_code: wrappedSource,
                                            language_id: judge0LangId,
                                            stdin: tc.input_data || '',
                                            cpu_time_limit: cpuTimeLimit,
                                            memory_limit: memoryLimit,
                                            compiler_options: monacoLang === 'java' ? "-J-Xms16m -J-Xmx32m -J-XX:+UseSerialGC -J-XX:MaxMetaspaceSize=32m -J-XX:CompressedClassSpaceSize=16m -J-XX:ReservedCodeCacheSize=16m" : ""
                                        }, { 
                                            headers,
                                            timeout: 10000 
                                        });

                                        if (response.status === 201 || response.status === 200) {
                                            const resData = response.data;
                                            statusObj = resData.status || statusObj;
                                            compileOutput = resData.compile_output || '';
                                            stderr = resData.stderr || '';
                                            message = resData.message || '';
                                            actualOutput = resData.stdout || '';
                                            const parsedConfig = typeof question.config_json === 'string' ? JSON.parse(question.config_json) : question.config_json;
                                            const returnType = parsedConfig?.return_type || 'integer';
                                            isPassed = statusObj.id === 3 && compareOutputs(actualOutput, tc.expected_output, returnType);
                                        }
                                    } catch (err) {
                                        console.error(`Judge0 execution failed for testcase ID ${tc.test_case_id}:`, err.message);
                                        stderr = err.message || 'Execution error';
                                    }

                                    return {
                                        test_case_id: tc.test_case_id,
                                        input_data: tc.input_data,
                                        expected_output: tc.expected_output,
                                        actual_output: actualOutput,
                                        compile_output: compileOutput,
                                        stderr: stderr,
                                        message: message,
                                        status: statusObj.description,
                                        is_hidden: tc.is_hidden,
                                        passed: isPassed
                                    };
                                });
                            }

                            const passedCount = testCaseResults.filter(r => r.passed).length;
                            const totalCount = testCases.length;
                            const isCorrect = totalCount > 0 && passedCount === totalCount;

                            await ans.update({
                                is_correct: isCorrect ? 1 : 0,
                                compiler_output: JSON.stringify(testCaseResults),
                                evaluator_type: executionEngine === 'custom_api' ? 'custom_api' : (question.questionType?.evaluator_engine || 'sandbox')
                            });
                        } else {
                            await ans.update({
                                is_correct: 0,
                                compiler_output: null,
                                evaluator_type: question.questionType?.evaluator_engine || 'sandbox'
                            });
                        }
                    }

                    emitProgress({ type: 'candidate_complete', candidate_paper_id: cp.candidate_paper_id, phase: codingTypeCode, skipped: answers.length === 0 });
                }
            }

            // Step 1 (continued): Process SQL_QUERY questions correctness (for uncalculated answers only)
            const sqlTypeCode = 'SQL_QUERY';
            if (questionTypesInPaper.includes(sqlTypeCode)) {
                emitProgress({ type: 'phase_start', phase: sqlTypeCode });

                for (const cp of candidatePapers) {
                    emitProgress({ type: 'candidate_start', candidate_paper_id: cp.candidate_paper_id, phase: sqlTypeCode });

                    // Fetch SQL answers for this candidate which are NOT evaluated yet
                    const answers = await AssessmentCandidateAnswer.findAll({
                        where: {
                            candidate_paper_id: cp.candidate_paper_id,
                            is_correct: null
                        },
                        include: [
                            {
                                model: QuestionPaperQuestion,
                                as: 'paperQuestion',
                                required: true,
                                include: [
                                    {
                                        model: Question,
                                        as: 'question',
                                        required: true,
                                        include: [
                                            {
                                                model: QuestionType,
                                                as: 'questionType',
                                                required: true,
                                                where: { type_code: sqlTypeCode }
                                            }
                                        ]
                                    }
                                ]
                            }
                        ]
                    });

                    for (const ans of answers) {
                        const pq = ans.paperQuestion;
                        if (!pq || !pq.question) continue;

                        const question = pq.question;
                        const solutionCode = ans.answer_text || '';
                        const isAttempted = typeof solutionCode === 'string' && solutionCode.trim() !== '';

                        if (isAttempted) {
                            const configService = require('./config');
                            const judge0Settings = await configService.getSettingsBySectionKey('judge0_integration');
                            const apiUrl = judge0Settings.api_url || 'http://192.168.0.98:2358';
                            const apiKey = judge0Settings.api_key;
                            const cpuTimeLimit = parseFloat(judge0Settings.execution_timeout_sec) || 10;
                            const memoryLimit = parseFloat(judge0Settings.memory_limit_mb) ? parseFloat(judge0Settings.memory_limit_mb) * 1000 : 512 * 1000;

                            const testCases = await QuestionTestCase.findAll({
                                where: { question_id: question.question_id },
                                order: [['position', 'ASC']]
                            });

                            const testCaseResults = await mapConcurrent(testCases, 4, async (tc) => {
                                let actualOutput = '';
                                let isPassed = false;
                                let statusObj = { id: 13, description: 'Compilation Error' };
                                let compileOutput = '';
                                let stderr = '';
                                let message = '';

                                try {
                                    const parsedConfig = typeof question.config_json === 'string' ? JSON.parse(question.config_json) : question.config_json;
                                    const schemaSql = parsedConfig?.schema_sql || '';
                                    const seedSql = tc.input_data || '';
                                    const wrappedSource = `.headers on\n.mode list\n.separator "|"\n\n${schemaSql}\n\n${seedSql}\n\n${solutionCode}`;

                                    const headers = { 'Content-Type': 'application/json' };
                                    if (apiKey) {
                                        headers['X-Auth-Token'] = apiKey;
                                    }
                                    const response = await axios.post(`${apiUrl}/submissions?base64_encoded=false&wait=true`, {
                                        source_code: wrappedSource,
                                        language_id: 82, // SQLite 3.27.2
                                        stdin: '',
                                        cpu_time_limit: cpuTimeLimit,
                                        memory_limit: memoryLimit
                                    }, { 
                                        headers,
                                        timeout: 10000 
                                    });

                                    if (response.status === 201 || response.status === 200) {
                                        const resData = response.data;
                                        statusObj = resData.status || statusObj;
                                        compileOutput = resData.compile_output || '';
                                        stderr = resData.stderr || '';
                                        message = resData.message || '';
                                        actualOutput = resData.stdout || '';
                                        const configOptions = {
                                            order_matters: Boolean(parsedConfig?.order_matters),
                                            check_column_names: Boolean(parsedConfig?.check_column_names),
                                            float_tolerance: typeof parsedConfig?.float_tolerance === 'number' ? parsedConfig.float_tolerance : 1e-6
                                        };
                                        isPassed = statusObj.id === 3 && compareOutputs(actualOutput, tc.expected_output, 'sql', configOptions);
                                    }
                                } catch (err) {
                                    console.error(`Judge0 SQL execution failed for testcase ID ${tc.test_case_id}:`, err.message);
                                    stderr = err.message || 'Execution error';
                                }

                                return {
                                    test_case_id: tc.test_case_id,
                                    input_data: tc.input_data,
                                    expected_output: tc.expected_output,
                                    actual_output: actualOutput,
                                    compile_output: compileOutput,
                                    stderr: stderr,
                                    message: message,
                                    status: statusObj.description,
                                    is_hidden: tc.is_hidden,
                                    passed: isPassed
                                };
                            });

                            const passedCount = testCaseResults.filter(r => r.passed).length;
                            const totalCount = testCases.length;
                            const isCorrect = totalCount > 0 && passedCount === totalCount;

                            await ans.update({
                                is_correct: isCorrect ? 1 : 0,
                                compiler_output: JSON.stringify(testCaseResults),
                                evaluator_type: question.questionType?.evaluator_engine || 'sandbox'
                            });
                        } else {
                            await ans.update({
                                is_correct: 0,
                                compiler_output: null,
                                evaluator_type: question.questionType?.evaluator_engine || 'sandbox'
                            });
                        }
                    }

                    emitProgress({ type: 'candidate_complete', candidate_paper_id: cp.candidate_paper_id, phase: sqlTypeCode, skipped: answers.length === 0 });
                }
            }

            // Step 1 (continued): Process other types of questions correctness (for uncalculated answers only)
            for (const cp of candidatePapers) {
                const otherAnswers = await AssessmentCandidateAnswer.findAll({
                    where: {
                        candidate_paper_id: cp.candidate_paper_id,
                        is_correct: null
                    },
                    include: [
                        {
                            model: QuestionPaperQuestion,
                            as: 'paperQuestion',
                            required: true,
                            include: [
                                {
                                    model: Question,
                                    as: 'question',
                                    required: true,
                                    include: [
                                        {
                                            model: QuestionType,
                                            as: 'questionType',
                                            required: true,
                                            where: { type_code: { [Op.notIn]: ['MCQ_SINGLE', 'MCQ_MULTI', 'CODING', 'SQL_QUERY'] } }
                                        }
                                    ]
                                }
                            ]
                        }
                    ]
                });

                for (const ans of otherAnswers) {
                    await ans.update({
                        is_correct: 0,
                        evaluator_type: ans.paperQuestion?.question?.questionType?.evaluator_engine || null
                    });
                }
            }
        } else {
            const correctnessTypes = ['MCQ_SINGLE', 'MCQ_MULTI', 'CODING', 'SQL_QUERY'];
            for (const typeCode of correctnessTypes) {
                if (questionTypesInPaper.includes(typeCode)) {
                    emitProgress({ type: 'phase_start', phase: typeCode });
                    for (const cp of candidatePapers) {
                        emitProgress({ type: 'candidate_start', candidate_paper_id: cp.candidate_paper_id, phase: typeCode });
                        emitProgress({ type: 'candidate_complete', candidate_paper_id: cp.candidate_paper_id, phase: typeCode, skipped: true });
                    }
                }
            }
        }

        // Step 2: Calculate marking/negative marking and final results for ALL questions & candidates
        emitProgress({ type: 'phase_start', phase: 'SUMMARY' });

        for (const cp of candidatePapers) {
            emitProgress({ type: 'candidate_start', candidate_paper_id: cp.candidate_paper_id, phase: 'SUMMARY' });

            let statusCode = cp.paperStatus?.status_code;
            if (statusCode === 'NOT_STARTED') {
                await cp.update({ status_id: absentStatusId });
                statusCode = 'ABSENT';
            }

            const answers = await AssessmentCandidateAnswer.findAll({
                where: { candidate_paper_id: cp.candidate_paper_id },
                include: [
                    {
                        model: QuestionPaperQuestion,
                        as: 'paperQuestion',
                        include: [
                            {
                                model: Question,
                                as: 'question',
                                include: [
                                    {
                                        model: QuestionType,
                                        as: 'questionType'
                                    }
                                ]
                            }
                        ]
                    }
                ]
            });

            let totalQuestions = 0;
            let attemptedQuestions = 0;
            let correctAnswers = 0;
            let wrongAnswers = 0;
            let totalMarks = 0.0;
            let totalNegativeMarks = 0.0;
            let totalObtainedMarks = 0.0;

            for (const ans of answers) {
                const pq = ans.paperQuestion;
                if (!pq || !pq.question) continue;

                totalQuestions++;
                const assignedMarks = parseFloat(pq.assigned_marks || 0);
                totalMarks += assignedMarks;

                const qType = pq.question.questionType;
                let isAttempted = false;
                if (qType && (qType.type_code === 'MCQ_SINGLE' || qType.type_code === 'MCQ_MULTI')) {
                    let candidateOptionIds = [];
                    if (ans.answer_json) {
                        if (Array.isArray(ans.answer_json)) {
                            candidateOptionIds = ans.answer_json;
                        } else if (typeof ans.answer_json === 'string') {
                            try {
                                candidateOptionIds = JSON.parse(ans.answer_json);
                            } catch (e) {
                                candidateOptionIds = ans.answer_json.split(',')
                                    .map(x => parseInt(x.trim(), 10))
                                    .filter(Boolean);
                            }
                        } else if (typeof ans.answer_json === 'number') {
                            candidateOptionIds = [ans.answer_json];
                        }
                    }
                    candidateOptionIds = [...new Set(candidateOptionIds.map(Number).filter(x => !isNaN(x)))];
                    isAttempted = candidateOptionIds.length > 0;
                } else if (qType && (qType.type_code === 'CODING' || qType.type_code === 'SQL_QUERY')) {
                    const solutionCode = ans.answer_text || '';
                    isAttempted = typeof solutionCode === 'string' && solutionCode.trim() !== '';
                } else {
                    isAttempted = typeof ans.answer_text === 'string' && ans.answer_text.trim() !== '';
                }

                if (isAttempted) {
                    attemptedQuestions++;
                }

                let obtainedMarks = 0.0;
                let negativeMarks = 0.0;

                if (Number(ans.is_correct) === 1) {
                    correctAnswers++;
                    obtainedMarks = assignedMarks;
                } else {
                    if (isAttempted) {
                        wrongAnswers++;
                        if (Number(assessmentPaper.negative_marking_enabled) === 1) {
                            const negPercentage = parseFloat(assessmentPaper.negative_mark_percentage || 0);
                            negativeMarks = (negPercentage / 100.0) * assignedMarks;
                        }
                    }
                }

                totalObtainedMarks += obtainedMarks;
                totalNegativeMarks += negativeMarks;

                await ans.update({
                    assigned_marks: assignedMarks,
                    obtained_marks: obtainedMarks,
                    negative_marks: negativeMarks,
                    evaluated_at: new Date()
                });
            }

            if (totalQuestions === 0) {
                const paperQuestions = await QuestionPaperQuestion.findAll({
                    where: { paper_id: cp.paper_id }
                });
                totalQuestions = paperQuestions.length;
                totalMarks = paperQuestions.reduce((sum, pq) => sum + parseFloat(pq.assigned_marks || 0), 0);
            }

            const skippedQuestions = totalQuestions - attemptedQuestions;
            const netObtainedMarks = totalObtainedMarks - totalNegativeMarks;
            const percentage = totalMarks > 0 ? (netObtainedMarks / totalMarks) * 100.0 : 0.0;

            let finalResult = 2; // Default to FAIL
            if (statusCode === 'ABSENT' || statusCode === 'DISQUALIFIED' || statusCode === 'NOT_STARTED') {
                finalResult = 2; // FAIL
            } else {
                const passingPercentage = parseFloat(assessmentPaper.passing_percentage || 0);
                finalResult = percentage >= passingPercentage ? 1 : 2;
            }

            let result = await AssessmentCandidateResult.findOne({
                where: { candidate_paper_id: cp.candidate_paper_id }
            });

            const resultData = {
                candidate_paper_id: cp.candidate_paper_id,
                total_questions: totalQuestions,
                attempted_questions: attemptedQuestions,
                correct_answers: correctAnswers,
                wrong_answers: wrongAnswers,
                skipped_questions: skippedQuestions,
                total_marks: totalMarks,
                obtained_marks: totalObtainedMarks,
                negative_marks: totalNegativeMarks,
                percentage: parseFloat(percentage.toFixed(2)),
                final_result: finalResult,
                evaluated_at: new Date(),
                evaluated_by_id: adminId
            };

            if (result) {
                await result.update(resultData);
            } else {
                await AssessmentCandidateResult.create(resultData);
            }

            await cp.update({
                evaluated_at: new Date()
            });

            emitProgress({ type: 'candidate_complete', candidate_paper_id: cp.candidate_paper_id, phase: 'SUMMARY' });
        }

        // Step 3: Percentiles
        const allResults = await AssessmentCandidateResult.findAll({
            include: [{
                model: AssessmentCandidatePaper,
                as: 'candidatePaper',
                where: { assessment_paper_id: assessmentPaperId },
                required: true
            }]
        });

        if (allResults.length > 0) {
            const totalCandidates = allResults.length;
            const scores = allResults.map(r => parseFloat(r.obtained_marks || 0) - parseFloat(r.negative_marks || 0));

            for (const res of allResults) {
                const score = parseFloat(res.obtained_marks || 0) - parseFloat(res.negative_marks || 0);
                const countLessThan = scores.filter(s => s < score).length;
                const countEqual = scores.filter(s => s === score).length;
                const percentileRank = ((countLessThan + (0.5 * countEqual)) / totalCandidates) * 100.0;
                await res.update({
                    percentile_rank: parseFloat(percentileRank.toFixed(2))
                });
            }
        }

        // Update overall assessment paper evaluated time
        await assessmentPaper.update({
            evaluated_at: new Date()
        });

        emitProgress({ type: 'phase_complete', phase: 'FINISHED' });
    }

    async update(assessmentPaperId, data) {
        const ap = await AssessmentPaper.findByPk(assessmentPaperId, {
            include: [{
                model: QuestionPaper,
                as: 'paper',
                attributes: ['duration_minutes']
            }]
        });
        if (!ap) {
            throw new ValidationError('Assessment paper not found.');
        }

        const updateData = {};
        if (data.exam_date !== undefined) updateData.exam_date = data.exam_date || null;
        if (data.exam_start_time !== undefined) updateData.exam_start_time = data.exam_start_time || null;
        if (data.exam_end_time !== undefined) updateData.exam_end_time = data.exam_end_time || null;
        if (data.is_active !== undefined) updateData.is_active = data.is_active != null ? Number(data.is_active) : 1;
        if (data.extra_time_minutes !== undefined) updateData.extra_time_minutes = data.extra_time_minutes != null ? Math.max(0, parseInt(data.extra_time_minutes) || 0) : 0;

        const startTime = data.exam_start_time !== undefined ? data.exam_start_time : ap.exam_start_time;
        const endTime = data.exam_end_time !== undefined ? data.exam_end_time : ap.exam_end_time;

        if (startTime && endTime) {
            if (startTime >= endTime) {
                throw new ValidationError('End Time must be after Start Time.');
            }
            const [startH, startM] = startTime.split(':').map(Number);
            const [endH, endM] = endTime.split(':').map(Number);
            const duration = (endH * 60 + endM) - (startH * 60 + startM);
            const paperDuration = ap.paper?.duration_minutes || 0;
            if (duration < paperDuration) {
                throw new ValidationError(`Assessment paper timing duration (${duration} minutes) must be greater than or equal to the question paper total duration (${paperDuration} minutes).`);
            }
        }

        const formatVal = val => (val === undefined || val === null) ? '' : String(val).trim();
        let timeOrDateChanged = false;
        if ((data.exam_date !== undefined && formatVal(ap.exam_date) !== formatVal(data.exam_date)) ||
            (data.exam_start_time !== undefined && formatVal(ap.exam_start_time) !== formatVal(data.exam_start_time)) ||
            (data.exam_end_time !== undefined && formatVal(ap.exam_end_time) !== formatVal(data.exam_end_time))) {
            timeOrDateChanged = true;
        }

        await sequelize.transaction(async (t) => {
            await ap.update(updateData, { transaction: t });

            if (timeOrDateChanged) {
                const finalExamDate = updateData.exam_date;
                const finalStartTime = updateData.exam_start_time;
                const finalEndTime = updateData.exam_end_time;

                const newStartAt = (finalExamDate && finalStartTime) ? new Date(`${finalExamDate}T${finalStartTime}`) : null;
                const newEndAt = (finalExamDate && finalEndTime) ? new Date(`${finalExamDate}T${finalEndTime}`) : null;

                await AssessmentCandidatePaper.update({
                    candidate_start_at: newStartAt,
                    candidate_end_at: newEndAt
                }, {
                    where: { assessment_paper_id: assessmentPaperId },
                    transaction: t
                });
            }
        });

        return ap;
    }

    async extendPaperTime(assessmentPaperId, extraMinutes) {
        const paper = await AssessmentPaper.findByPk(assessmentPaperId, {
            include: [
                { model: QuestionPaper, as: 'paper', attributes: ['duration_minutes'] }
            ]
        });

        if (!paper) {
            throw new ValidationError('Drive Paper not found.');
        }

        const currentExtra = paper.extra_time_minutes || 0;
        const newPaperExtraTotal = currentExtra + extraMinutes;

        await paper.update({
            extra_time_minutes: newPaperExtraTotal
        });

        const candidatePapers = await AssessmentCandidatePaper.findAll({
            where: { assessment_paper_id: assessmentPaperId }
        });

        const baseDuration = paper.paper?.duration_minutes || 60;

        for (const cp of candidatePapers) {
            const currentCpExtra = cp.extra_time_minutes || 0;
            const newCpExtra = currentCpExtra + extraMinutes;
            const updateData = { extra_time_minutes: newCpExtra };

            if (cp.candidate_end_at) {
                const originalEndMs = new Date(cp.candidate_end_at).getTime();
                if (cp.started_at) {
                    const startMs = new Date(cp.started_at).getTime();
                    const naturalEndMs = startMs + (baseDuration * 60 * 1000);
                    const baseAllowedEndMs = Math.min(naturalEndMs, originalEndMs);
                    updateData.candidate_end_at = new Date(baseAllowedEndMs + (newCpExtra * 60 * 1000)).toISOString();
                } else {
                    updateData.candidate_end_at = new Date(originalEndMs + (newCpExtra * 60 * 1000)).toISOString();
                }
            }

            await cp.update(updateData);
        }

        const io = getIo();
        if (io) {
            const roomName = `paper_${assessmentPaperId}`;
            io.to(roomName).emit('time_extended', {
                extra_minutes_added: extraMinutes,
                paper_extra_time_minutes: newPaperExtraTotal
            });
        }

        return {
            extra_time_minutes: newPaperExtraTotal,
            updated_candidate_count: candidatePapers.length
        };
    }
}

module.exports = new AssessmentPaperService();
