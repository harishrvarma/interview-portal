'use strict';

const {
    AssessmentCandidateResult,
    AssessmentCandidatePaper,
    Assessment,
    QuestionPaper,
    Candidate,
    AssessmentCandidatePaperStatus,
    AssessmentCandidateAnswer,
    AssessmentCandidate,
    AssessmentCandidateStatus,
    CandidateStatus,
    ExecutionEnvironment,
    AssessmentCandidatePaperRule,
    sequelize
} = require('../models');
const coreService = require('./core');
const { Op } = require('sequelize');
const { ValidationError } = require('../utils/errors');

class AssessmentCandidatePaperService {
    async get({ filters = {}, page = 1, limit = 10, sort_by = 'candidate_paper_id', sort_dir = 'DESC' }) {
        const where = {};

        coreService.applyFilters(where, [
            { type: 'multiselect', column: 'final_result', value: filters.final_result, cast: 'int' },
            { type: 'date_range', column: 'evaluated_at', value: filters.evaluated_at }
        ]);

        const paperWhere = {};
        coreService.applyFilters(paperWhere, [
            { type: 'multiselect', column: 'assessment_id', value: filters.assessment_id, cast: 'int' },
            { type: 'multiselect', column: 'paper_id', value: filters.paper_id, cast: 'int' },
            { type: 'multiselect', column: 'status_id', value: filters.candidate_paper_status_id, cast: 'int' },
            { type: 'date_range', column: 'started_at', value: filters.started_at },
            { type: 'date_range', column: 'submitted_at', value: filters.submitted_at },
            { type: 'date_range', column: 'last_activity_at', value: filters.last_activity_at },
            { type: 'date_range', column: 'candidate_start_at', value: filters.candidate_start_at },
            { type: 'date_range', column: 'candidate_end_at', value: filters.candidate_end_at }
        ]);

        const configService = require('./config');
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

        const ALLOWED_SORT_DIRS = ['ASC', 'DESC'];
        const RESULT_SORT_FIELDS = [
            'result_id', 'total_questions', 'attempted_questions', 'correct_answers',
            'wrong_answers', 'total_marks', 'obtained_marks', 'negative_marks',
            'percentage', 'percentile_rank', 'final_result', 'evaluated_at'
        ];
        const PAPER_SORT_FIELDS = [
            'candidate_paper_id', 'started_at', 'submitted_at', 'violation_count',
            'last_activity_at', 'candidate_start_at', 'candidate_end_at'
        ];

        let order = [];
        const orderDir = ALLOWED_SORT_DIRS.includes(sort_dir.toUpperCase()) ? sort_dir.toUpperCase() : 'DESC';

        let orderBy = sort_by;
        if (orderBy === 'candidate_result_id') {
            orderBy = 'candidate_paper_id';
        }

        if (RESULT_SORT_FIELDS.includes(orderBy)) {
            order = [[{ model: AssessmentCandidateResult, as: 'resultMetrics' }, orderBy, orderDir]];
        } else if (PAPER_SORT_FIELDS.includes(orderBy)) {
            order = [[orderBy, orderDir]];
        } else if (orderBy === 'candidate_name') {
            order = [
                [{ model: Candidate, as: 'candidate' }, 'first_name', orderDir],
                [{ model: Candidate, as: 'candidate' }, 'middle_name', orderDir],
                [{ model: Candidate, as: 'candidate' }, 'surname', orderDir]
            ];
        } else if (orderBy === 'candidate_email') {
            order = [[{ model: Candidate, as: 'candidate' }, 'email', orderDir]];
        } else if (orderBy === 'assessment_id') {
            order = [[{ model: Assessment, as: 'assessment' }, 'title', orderDir]];
        } else if (orderBy === 'paper_id') {
            order = [[{ model: QuestionPaper, as: 'paper' }, 'title', orderDir]];
        } else if (orderBy === 'candidate_paper_status_id') {
            order = [[{ model: AssessmentCandidatePaperStatus, as: 'paperStatus' }, 'display_label', orderDir]];
        } else {
            order = [['candidate_paper_id', 'DESC']];
        }

        const offset = (page - 1) * limit;
        const isResultFilterApplied = Object.keys(where).length > 0;

        const activeRules = await AssessmentCandidatePaperRule.findAll({
            where: { is_active: 1 },
            raw: true
        });

        const { rows, count } = await AssessmentCandidatePaper.findAndCountAll({
            where: paperWhere,
            distinct: true,
            attributes: {
                include: [
                    [
                        sequelize.literal(`(
                            SELECT COUNT(*)
                            FROM assessment_candidate_paper_capture AS acpc
                            WHERE acpc.candidate_paper_id = AssessmentCandidatePaper.candidate_paper_id
                        )`),
                        'captured_images_count'
                    ]
                ]
            },
            include: [
                {
                    model: Assessment,
                    as: 'assessment',
                    attributes: ['assessment_id', 'title', 'is_archived', 'assessment_status_id']
                },
                {
                    model: QuestionPaper,
                    as: 'paper',
                    attributes: ['paper_id', 'title', 'duration_minutes', 'is_archived']
                },
                {
                    model: Candidate,
                    as: 'candidate',
                    where: candidateWhere,
                    required: true,
                    attributes: ['candidate_id', 'first_name', 'middle_name', 'surname', 'email', 'status', 'candidate_status_id', 'is_archived'],
                    include: [
                        {
                            model: CandidateStatus,
                            as: 'candidateStatus',
                            attributes: ['status_id', 'status_code', 'display_label']
                        }
                    ]
                },
                {
                    model: AssessmentCandidate,
                    as: 'assessmentCandidate',
                    attributes: ['assessment_candidate_id', 'status_id'],
                    include: [
                        {
                            model: AssessmentCandidateStatus,
                            as: 'status',
                            attributes: ['status_id', 'status_code', 'display_label', 'allow_exam_entry']
                        }
                    ]
                },
                {
                    model: AssessmentCandidatePaperStatus,
                    as: 'paperStatus',
                    attributes: ['status_id', 'display_label', 'status_code', 'bgcolor', 'description']
                },
                {
                    model: AssessmentCandidateResult,
                    as: 'resultMetrics',
                    where: isResultFilterApplied ? where : undefined,
                    required: isResultFilterApplied
                }
            ],
            subQuery: false,
            limit,
            offset,
            order
        });

        const getTimeframeCode = (startAt, endAt) => {
            if (!startAt || !endAt) return 'FUTURE';
            const now = new Date();
            const start = new Date(startAt);
            const end = new Date(endAt);
            if (isNaN(start.getTime()) || isNaN(end.getTime())) return 'FUTURE';
            if (now < start) return 'FUTURE';
            if (now > end) return 'PAST';
            return 'CURRENT';
        };

        const formattedRows = rows.map(row => {
            const raw = row.toJSON();
            const result = raw.resultMetrics || {};
            const cand = raw.candidate || {};

            const startAt = raw.candidate_start_at || raw.started_at;
            const endAt = raw.candidate_end_at || raw.submitted_at;
            const timeframe = getTimeframeCode(startAt, endAt);
            const assessmentStatusId = raw.assessment?.assessment_status_id;
            const paperStatusId = raw.status_id;

            const matchedRule = activeRules.find(r => 
                r.paper_timeframe_code === timeframe &&
                Number(r.candidate_paper_status_id) === Number(paperStatusId) &&
                Number(r.assessment_status_id) === Number(assessmentStatusId)
            ) || activeRules.find(r => 
                Number(r.candidate_paper_status_id) === Number(paperStatusId) &&
                Number(r.assessment_status_id) === Number(assessmentStatusId)
            );

            let ruleTooltip = null;
            if (matchedRule) {
                const parts = [];
                if (matchedRule.display_title) parts.push(matchedRule.display_title);
                if (matchedRule.description) parts.push(matchedRule.description);
                ruleTooltip = parts.join('\n');
            }

            return {
                id: raw.candidate_paper_id,
                candidate_paper_id: raw.candidate_paper_id,
                assessment_candidate_id: raw.assessment_candidate_id,
                assessment_id: raw.assessment_id,
                assessment_paper_id: raw.assessment_paper_id,
                candidate_id: cand.candidate_id,
                assessment: raw.assessment?.title || '—',
                assessment_is_archived: raw.assessment?.is_archived || 0,
                paper_id: raw.paper_id,
                paper: raw.paper?.title || '—',
                paper_is_archived: raw.paper?.is_archived || 0,
                paper_duration_minutes: raw.paper?.duration_minutes || 60,
                candidate_name: `${cand.first_name || ''} ${cand.middle_name || ''} ${cand.surname || ''}`.replace(/\s+/g, ' ').trim() || '—',
                candidate_email: cand.email || '—',
                candidate_is_archived: cand.is_archived || 0,
                candidate_paper_status_id: raw.status_id,
                status: raw.paperStatus?.display_label || '—',
                status_bgcolor: matchedRule?.bgcolor || raw.paperStatus?.bgcolor || null,
                status_description: ruleTooltip || raw.paperStatus?.description || null,
                rule_display_title: matchedRule?.display_title || '—',
                rule_bgcolor: matchedRule?.bgcolor || null,
                rule_description: matchedRule?.description || '—',
                result_id: result.result_id || null,
                total_questions: result.total_questions !== undefined && result.total_questions !== null ? result.total_questions : '—',
                attempted_questions: result.attempted_questions !== undefined && result.attempted_questions !== null ? result.attempted_questions : '—',
                correct_answers: result.correct_answers !== undefined && result.correct_answers !== null ? result.correct_answers : '—',
                wrong_answers: result.wrong_answers !== undefined && result.wrong_answers !== null ? result.wrong_answers : '—',
                total_marks: result.total_marks !== undefined && result.total_marks !== null ? result.total_marks : '—',
                obtained_marks: result.obtained_marks !== undefined && result.obtained_marks !== null ? result.obtained_marks : '—',
                negative_marks: result.negative_marks !== undefined && result.negative_marks !== null ? result.negative_marks : '—',
                percentage: result.percentage !== undefined && result.percentage !== null ? result.percentage : '—',
                percentile_rank: result.percentile_rank !== undefined && result.percentile_rank !== null ? result.percentile_rank : '—',
                final_result: result.final_result !== undefined && result.final_result !== null ? result.final_result : '—',
                evaluated_at: result.evaluated_at || '—',
                started_at: raw.started_at || '—',
                submitted_at: raw.submitted_at || '—',
                last_activity_at: raw.last_activity_at || '—',
                candidate_start_at: raw.candidate_start_at || '—',
                candidate_end_at: raw.candidate_end_at || '—',
                candidate_active_status: cand.status !== undefined ? cand.status : null,
                candidate_status_code: cand.candidateStatus?.status_code || '—',
                candidate_status_label: cand.candidateStatus?.display_label || '—',
                drive_status_code: raw.assessmentCandidate?.status?.status_code || '—',
                drive_status_label: raw.assessmentCandidate?.status?.display_label || '—',
                drive_allow_exam_entry: raw.assessmentCandidate?.status?.allow_exam_entry !== undefined ? raw.assessmentCandidate?.status?.allow_exam_entry : null,
                candidate_paper_status_code: raw.paperStatus?.status_code || '—',
                violation_count: raw.violation_count !== undefined && raw.violation_count !== null ? raw.violation_count : 0,
                captured_images: raw.captured_images_count !== undefined && raw.captured_images_count !== null ? raw.captured_images_count : 0,
                captured_images_count: raw.captured_images_count !== undefined && raw.captured_images_count !== null ? raw.captured_images_count : 0,
                extra_time_minutes: raw.extra_time_minutes !== undefined && raw.extra_time_minutes !== null ? raw.extra_time_minutes : 0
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

    async getDetailedResult(candidatePaperId) {
        const paperRaw = await AssessmentCandidatePaper.findByPk(candidatePaperId, {
            include: [
                {
                    model: Assessment,
                    as: 'assessment',
                    attributes: ['assessment_id', 'title']
                },
                {
                    model: QuestionPaper,
                    as: 'paper',
                    attributes: ['paper_id', 'title']
                },
                {
                    model: Candidate,
                    as: 'candidate',
                    attributes: ['candidate_id', 'first_name', 'middle_name', 'surname', 'email']
                },
                {
                    model: AssessmentCandidateResult,
                    as: 'resultMetrics'
                }
            ]
        });

        if (!paperRaw) {
            throw new Error('Candidate paper not found');
        }

        const cp = paperRaw.toJSON();
        const cand = cp.candidate || {};
        const result = cp.resultMetrics || {};

        const formattedResult = {
            result_id: result.result_id || null,
            candidate_paper_id: cp.candidate_paper_id,
            total_questions: result.total_questions !== undefined && result.total_questions !== null ? result.total_questions : 0,
            attempted_questions: result.attempted_questions !== undefined && result.attempted_questions !== null ? result.attempted_questions : 0,
            correct_answers: result.correct_answers !== undefined && result.correct_answers !== null ? result.correct_answers : 0,
            wrong_answers: result.wrong_answers !== undefined && result.wrong_answers !== null ? result.wrong_answers : 0,
            skipped_questions: result.skipped_questions !== undefined && result.skipped_questions !== null ? result.skipped_questions : 0,
            total_marks: result.total_marks !== undefined && result.total_marks !== null ? result.total_marks : 0.00,
            obtained_marks: result.obtained_marks !== undefined && result.obtained_marks !== null ? result.obtained_marks : 0.00,
            negative_marks: result.negative_marks !== undefined && result.negative_marks !== null ? result.negative_marks : 0.00,
            percentage: result.percentage !== undefined && result.percentage !== null ? result.percentage : 0.00,
            percentile_rank: result.percentile_rank !== undefined && result.percentile_rank !== null ? result.percentile_rank : 0.00,
            final_result: result.final_result !== undefined && result.final_result !== null ? result.final_result : null,
            evaluated_at: result.evaluated_at || null,
            candidate_name: `${cand.first_name || ''} ${cand.middle_name || ''} ${cand.surname || ''}`.replace(/\s+/g, ' ').trim() || '—',
            candidate_email: cand.email || '—',
            paper_title: cp.paper?.title || '—',
            assessment_title: cp.assessment?.title || '—'
        };

        const [sectionsRaw, executionEnvironments] = await Promise.all([
            sequelize.models.QuestionPaperSection.findAll({
                where: { paper_id: cp.paper_id },
                order: [['position', 'ASC']]
            }),
            ExecutionEnvironment.findAll({ raw: true })
        ]);

        const execEnvMap = {};
        for (const ee of executionEnvironments) {
            execEnvMap[ee.runtime_code] = ee.runtime_name;
        }

        const answersRaw = await AssessmentCandidateAnswer.findAll({
            where: { candidate_paper_id: cp.candidate_paper_id },
            include: [
                {
                    model: sequelize.models.QuestionPaperQuestion,
                    as: 'paperQuestion',
                    include: [
                        {
                            model: sequelize.models.Question,
                            as: 'question',
                            include: [
                                {
                                    model: sequelize.models.QuestionType,
                                    as: 'questionType'
                                },
                                {
                                    model: sequelize.models.QuestionOption,
                                    as: 'options',
                                    include: [
                                        {
                                            model: sequelize.models.QuestionOptionMedia,
                                            as: 'media'
                                        }
                                    ]
                                },
                                {
                                    model: sequelize.models.QuestionMedia,
                                    as: 'media'
                                }
                            ]
                        }
                    ]
                }
            ]
        });

        const answerSectionsRaw = await sequelize.models.AssessmentCandidateAnswerSection.findAll({
            where: { candidate_paper_id: cp.candidate_paper_id }
        });

        const timeSpentMap = {};
        for (const asRaw of answerSectionsRaw) {
            timeSpentMap[asRaw.section_id] = asRaw.time_consumed_seconds;
        }

        const answersBySection = {};
        for (const ansRaw of answersRaw) {
            const ans = ansRaw.toJSON();
            const pq = ans.paperQuestion || {};
            const sectionId = pq.section_id;
            if (sectionId) {
                if (!answersBySection[sectionId]) {
                    answersBySection[sectionId] = [];
                }
                answersBySection[sectionId].push(ans);
            }
        }

        const sections = [];
        for (const secRaw of sectionsRaw) {
            const sec = secRaw.toJSON();
            const secId = sec.paper_section_id;
            const secAnswers = answersBySection[secId] || [];

            let totalQ = secAnswers.length;
            let attemptedQ = 0;
            let correctQ = 0;
            let wrongQ = 0;
            let skippedQ = 0;
            let totalMarks = 0;
            let obtainedMarks = 0;

            const questions = [];

            secAnswers.sort((a, b) => (a.position || 0) - (b.position || 0));

            for (const ans of secAnswers) {
                const pq = ans.paperQuestion || {};
                const q = pq.question || {};
                const qType = q.questionType || {};

                let isAttempted = false;
                if (qType.type_code === 'MCQ_SINGLE' || qType.type_code === 'MCQ_MULTI') {
                    isAttempted = Array.isArray(ans.answer_json) && ans.answer_json.length > 0;
                } else if (qType.type_code === 'ORDERING') {
                    isAttempted = Array.isArray(ans.answer_json) && ans.answer_json.length > 0;
                } else {
                    isAttempted = typeof ans.answer_text === 'string' && ans.answer_text.trim() !== '';
                }

                let statusTag = 'skipped';
                if (isAttempted) {
                    attemptedQ++;
                    if (Number(ans.is_correct) === 1) {
                        correctQ++;
                        statusTag = 'correct';
                    } else {
                        wrongQ++;
                        statusTag = 'wrong';
                    }
                } else {
                    skippedQ++;
                }

                totalMarks += Number(pq.assigned_marks || 0);
                obtainedMarks += Number(ans.obtained_marks || 0);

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

                let candidateAnswerLanguageLabel = '';
                if (isAttempted && Array.isArray(ans.answer_json) && ans.answer_json.length > 0) {
                    const ansLangCode = ans.answer_json[0];
                    candidateAnswerLanguageLabel = execEnvMap[ansLangCode] || ansLangCode;
                }

                questions.push({
                    paper_question_id: ans.paper_question_id,
                    question_id: pq.question_id,
                    position: ans.position,
                    is_required: pq.is_required,
                    assigned_marks: pq.assigned_marks,
                    obtained_marks: ans.obtained_marks,
                    negative_marks: ans.negative_marks,
                    is_correct: ans.is_correct,
                    is_attempted: isAttempted,
                    status_tag: statusTag,
                    question_code: q.question_code,
                    question_text: q.question_text,
                    instruction_text: q.instruction_text,
                    answer_explanation: q.answer_explanation,
                    answer_text: q.answer_text,
                    config_json: q.config_json || null,
                    answer_language_label: answerLanguageLabel,
                    candidate_answer_language_label: candidateAnswerLanguageLabel,
                    question_type: {
                        type_code: qType.type_code,
                        type_name: qType.type_name
                    },
                    options: (q.options || []).map(opt => ({
                        option_id: opt.option_id,
                        option_key: opt.option_key,
                        option_text: opt.option_text,
                        is_correct: opt.is_correct,
                        correct_position: opt.correct_position,
                        position: opt.position,
                        media: opt.media
                    })),
                    media: q.media,
                    candidate_answer: {
                        answer_json: ans.answer_json,
                        answer_text: ans.answer_text,
                        compiler_output: ans.compiler_output
                    }
                });
            }

            sections.push({
                section_id: secId,
                name: sec.name,
                total_questions: totalQ,
                attempted_questions: attemptedQ,
                correct_answers: correctQ,
                wrong_answers: wrongQ,
                skipped_questions: skippedQ,
                total_marks: totalMarks,
                obtained_marks: obtainedMarks,
                time_consumed_seconds: timeSpentMap[secId] || 0,
                fixed_time: sec.fixed_time,
                max_allowed_minutes: sec.max_allowed_minutes,
                questions
            });
        }

        return {
            result: formattedResult,
            sections
        };
    }

    async getStatusOptions(ids = null) {
        const { AssessmentCandidatePaperStatus, AssessmentCandidatePaper } = require('../models');
        const statuses = await AssessmentCandidatePaperStatus.findAll({
            order: [['status_id', 'ASC']],
            raw: true
        });

        let allowedStatusIds = null;

        if (ids) {
            const idList = (Array.isArray(ids) ? ids : String(ids).split(',')).map(Number).filter(Boolean);
            if (idList.length > 0) {
                const papers = await AssessmentCandidatePaper.findAll({
                    where: { candidate_paper_id: idList },
                    attributes: ['status_id'],
                    raw: true
                });

                for (const paper of papers) {
                    const currentStatusId = paper.status_id;
                    const statusRecord = statuses.find(s => s.status_id === currentStatusId);
                    const nextIds = statusRecord && Array.isArray(statusRecord.next_status_ids)
                        ? statusRecord.next_status_ids.map(Number)
                        : [];

                    const paperAllowed = new Set([...nextIds, currentStatusId]);

                    if (allowedStatusIds === null) {
                        allowedStatusIds = paperAllowed;
                    } else {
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

    async updatePaperStatus(ids, statusId) {
        const updateData = { status_id: statusId };
        const statusInt = parseInt(statusId);
        if (statusInt === 1 || statusInt === 2) {
            updateData.started_at = null;
            updateData.submitted_at = null;
        }
        await AssessmentCandidatePaper.update(
            updateData,
            { where: { candidate_paper_id: ids } }
        );
    }

    async updateCandidatePaperSettings(id, { candidate_start_time, candidate_end_time, status_id, candidate_date }) {
        const paper = await AssessmentCandidatePaper.findByPk(id, {
            include: [
                {
                    model: sequelize.models.AssessmentPaper,
                    as: 'assessmentPaper'
                }
            ]
        });

        if (!paper) {
            throw new ValidationError('Candidate paper not found.');
        }

        const updateData = {};

        if (status_id !== undefined && status_id !== null) {
            const newStatusId = parseInt(status_id);
            if (newStatusId !== paper.status_id) {
                updateData.status_id = newStatusId;
                updateData.started_at = null;
                updateData.submitted_at = null;
                updateData.last_activity_at = null;
                updateData.extra_time_minutes = 0;
            }
        }

        let targetDateStr = null;
        if (candidate_date && /^\d{4}-\d{2}-\d{2}$/.test(candidate_date)) {
            targetDateStr = candidate_date;
        } else if (paper.candidate_start_at) {
            const d = new Date(paper.candidate_start_at);
            const pad = (n) => String(n).padStart(2, '0');
            targetDateStr = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
        } else if (paper.assessmentPaper?.exam_date) {
            targetDateStr = paper.assessmentPaper.exam_date;
        } else {
            const today = new Date();
            const pad = (n) => String(n).padStart(2, '0');
            targetDateStr = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
        }

        if (candidate_start_time) {
            updateData.candidate_start_at = `${targetDateStr} ${candidate_start_time}`;
        } else if (candidate_start_time === null) {
            updateData.candidate_start_at = null;
        }

        if (candidate_end_time) {
            updateData.candidate_end_at = `${targetDateStr} ${candidate_end_time}`;
        } else if (candidate_end_time === null) {
            updateData.candidate_end_at = null;
        }

        await paper.update(updateData);
    }

    async extendCandidateTime(candidatePaperId, extraMinutes) {
        const { QuestionPaper } = require('../models');
        const paper = await AssessmentCandidatePaper.findByPk(candidatePaperId, {
            include: [
                { model: QuestionPaper, as: 'paper', attributes: ['duration_minutes'] }
            ]
        });

        if (!paper) {
            throw new ValidationError('Candidate paper not found.');
        }

        const currentExtra = paper.extra_time_minutes || 0;
        const newExtraTotal = currentExtra + extraMinutes;

        await paper.update({
            extra_time_minutes: newExtraTotal
        });

        const baseDuration = paper.paper?.duration_minutes || 60;
        const totalDuration = baseDuration + newExtraTotal;

        let dynamicEndAt = null;
        if (paper.candidate_end_at) {
            const originalEndMs = new Date(paper.candidate_end_at).getTime();
            if (paper.started_at) {
                const startMs = new Date(paper.started_at).getTime();
                const naturalEndMs = startMs + (baseDuration * 60 * 1000);
                const baseAllowedEndMs = Math.min(naturalEndMs, originalEndMs);
                dynamicEndAt = new Date(baseAllowedEndMs + (newExtraTotal * 60 * 1000)).toISOString();
            } else {
                dynamicEndAt = new Date(originalEndMs + (newExtraTotal * 60 * 1000)).toISOString();
            }
        }

        return {
            extra_time_minutes: newExtraTotal,
            duration_minutes: totalDuration,
            exam_end_at: dynamicEndAt
        };
    }
}

module.exports = new AssessmentCandidatePaperService();
