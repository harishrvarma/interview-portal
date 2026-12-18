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
    sequelize
} = require('../models');
const coreService = require('./core');
const { Op } = require('sequelize');
const { ValidationError } = require('../utils/errors');

class AssessmentCandidateResultService {
    _isAttempted(ans, qType) {
        if (!ans) return false;
        const typeCode = qType?.type_code;

        if (typeCode === 'MCQ_SINGLE' || typeCode === 'MCQ_MULTI' || typeCode === 'ORDERING') {
            let candidateOptionIds = [];
            if (ans.answer_json !== null && ans.answer_json !== undefined) {
                if (Array.isArray(ans.answer_json)) {
                    candidateOptionIds = ans.answer_json;
                } else if (typeof ans.answer_json === 'string') {
                    try {
                        const parsed = JSON.parse(ans.answer_json);
                        if (Array.isArray(parsed)) candidateOptionIds = parsed;
                        else if (typeof parsed === 'number' || typeof parsed === 'string') candidateOptionIds = [parsed];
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
            return candidateOptionIds.length > 0;
        }

        if (typeCode === 'CODING' || typeCode === 'SQL_QUERY') {
            const solutionCode = ans.answer_text || '';
            return typeof solutionCode === 'string' && solutionCode.trim() !== '';
        }

        if (typeof ans.answer_text === 'string' && ans.answer_text.trim() !== '') return true;
        if (ans.answer_json !== null && ans.answer_json !== undefined && String(ans.answer_json).trim() !== '' && String(ans.answer_json).trim() !== '[]' && String(ans.answer_json).trim() !== 'null') return true;

        return false;
    }

    async get({ filters = {}, page = 1, limit = 10, sort_by = 'result_id', sort_dir = 'DESC' }) {
        const where = {};

        const paperWhere = {};
        if (filters.candidate_paper_id) {
            paperWhere.candidate_paper_id = filters.candidate_paper_id;
        }

        if (filters.final_result !== undefined && filters.final_result !== null && filters.final_result !== '') {
            const rawArr = Array.isArray(filters.final_result)
                ? filters.final_result
                : String(filters.final_result).split(',');
            const mappedVals = rawArr.map(v => {
                const s = String(v).trim().toUpperCase();
                if (s === '1' || s === 'PASS' || s === 'PASSED') return 1;
                if (s === '2' || s === 'FAIL' || s === 'FAILED') return 2;
                const num = Number(s);
                return !isNaN(num) ? num : null;
            }).filter(v => v !== null);

            if (mappedVals.length > 0) {
                where.final_result = { [Op.in]: mappedVals };
                paperWhere['$resultMetrics.final_result$'] = { [Op.in]: mappedVals };
            }
        }

        if (filters.status_id || filters.result_status_id) {
            const val = filters.status_id || filters.result_status_id;
            const rawArr = Array.isArray(val) ? val : String(val).split(',');
            const mappedVals = rawArr.map(Number).filter(v => !isNaN(v));
            if (mappedVals.length > 0) {
                where.status_id = { [Op.in]: mappedVals };
                paperWhere['$resultMetrics.status_id$'] = { [Op.in]: mappedVals };
            }
        }

        if (filters.evaluated_at) {
            const parts = String(filters.evaluated_at).split(',');
            const from = parts[0]?.trim();
            const to = parts[1]?.trim();
            if (from && to) {
                const range = {
                    [Op.between]: [
                        new Date(from),
                        new Date(to + 'T23:59:59')
                    ]
                };
                where.evaluated_at = range;
                paperWhere['$resultMetrics.evaluated_at$'] = range;
            }
        }
        coreService.applyFilters(paperWhere, [
            { type: 'multiselect', column: 'assessment_id', value: filters.assessment_id, cast: 'int' },
            { type: 'multiselect', column: 'paper_id', value: filters.paper_id, cast: 'int' },
            { type: 'multiselect', column: 'status_id', value: filters.candidate_paper_status_id, cast: 'int' }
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
            'percentage', 'percentile_rank', 'final_result', 'evaluated_at', 'status_id'
        ];
        const PAPER_SORT_FIELDS = [
            'candidate_paper_id'
        ];

        let order = [];
        const orderDir = ALLOWED_SORT_DIRS.includes(sort_dir.toUpperCase()) ? sort_dir.toUpperCase() : 'DESC';

        let orderBy = sort_by;
        if (orderBy === 'candidate_result_id') {
            orderBy = 'candidate_paper_id';
        }

        if (RESULT_SORT_FIELDS.includes(orderBy)) {
            order = [[{ model: AssessmentCandidateResult, as: 'resultMetrics' }, orderBy, orderDir]];
        } else if (orderBy === 'final_marks') {
            order = [[sequelize.literal('(COALESCE(`resultMetrics`.`obtained_marks`, 0) - COALESCE(`resultMetrics`.`negative_marks`, 0))'), orderDir]];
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

        const { rows, count } = await AssessmentCandidatePaper.findAndCountAll({
            where: paperWhere,
            distinct: true,
            include: [
                {
                    model: Assessment,
                    as: 'assessment',
                    attributes: ['assessment_id', 'title', 'is_archived']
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
                    required: isResultFilterApplied,
                    include: [
                        {
                            model: sequelize.models.AssessmentCandidateResultStatus,
                            as: 'status',
                            attributes: ['status_id', 'status_code', 'display_label', 'bgcolor', 'description']
                        }
                    ]
                }
            ],
            subQuery: false,
            limit,
            offset,
            order
        });

        const candidatePaperIds = rows.map(r => r.candidate_paper_id);

        const answers = candidatePaperIds.length > 0 ? await AssessmentCandidateAnswer.findAll({
            where: { candidate_paper_id: candidatePaperIds },
            include: [{
                model: sequelize.models.QuestionPaperQuestion,
                as: 'paperQuestion',
                include: [{
                    model: sequelize.models.Question,
                    as: 'question',
                    attributes: ['difficulty_status_id'],
                    include: [{
                        model: sequelize.models.QuestionType,
                        as: 'questionType',
                        attributes: ['type_code']
                    }]
                }]
            }]
        }) : [];

        const statsMap = {};
        for (const ans of answers) {
            const paperId = ans.candidate_paper_id;
            const sectionId = ans.paperQuestion?.section_id;
            if (!sectionId) continue;

            const key = `${paperId}_${sectionId}`;
            if (!statsMap[key]) {
                statsMap[key] = {
                    obtained_marks: 0,
                    negative_marks: 0,
                    correct_count: 0,
                    negative_count: 0,
                    easy_marks: 0,
                    easy_count: 0,
                    medium_marks: 0,
                    medium_count: 0,
                    hard_marks: 0,
                    hard_count: 0
                };
            }

            const stats = statsMap[key];
            const obtained = parseFloat(ans.obtained_marks || 0);
            const negative = parseFloat(ans.negative_marks || 0);
            const isCorrect = Number(ans.is_correct) === 1;
            const hasNegative = parseFloat(ans.negative_marks || 0) > 0;

            stats.obtained_marks += obtained;
            stats.negative_marks += negative;
            if (isCorrect) stats.correct_count += 1;
            if (hasNegative) stats.negative_count += 1;

            const qTypeObj = ans.paperQuestion?.question?.questionType;
            const isAttempted = this._isAttempted(ans, qTypeObj);

            if (isAttempted) {
                const diffId = ans.paperQuestion?.question?.difficulty_status_id;
                if (diffId === 1) { // Easy
                    stats.easy_marks += (obtained - negative);
                    stats.easy_count += 1;
                } else if (diffId === 2) { // Medium
                    stats.medium_marks += (obtained - negative);
                    stats.medium_count += 1;
                } else if (diffId === 3) { // Hard
                    stats.hard_marks += (obtained - negative);
                    stats.hard_count += 1;
                }
            }
        }

        const paperIds = rows.map(r => r.paper_id).filter(Boolean);
        const sectionMaxMarks = paperIds.length > 0 ? await sequelize.models.QuestionPaperQuestion.findAll({
            where: { paper_id: paperIds },
            attributes: [
                'paper_id',
                'section_id',
                [sequelize.fn('SUM', sequelize.col('assigned_marks')), 'assigned_marks']
            ],
            group: ['paper_id', 'section_id'],
            raw: true
        }) : [];

        const maxMarksMap = {};
        for (const m of sectionMaxMarks) {
            const key = `${m.paper_id}_${m.section_id}`;
            maxMarksMap[key] = parseFloat(m.assigned_marks || 0);
        }

        const paperSectionsList = paperIds.length > 0 ? await sequelize.models.QuestionPaperSection.findAll({
            where: { paper_id: paperIds },
            order: [['paper_id', 'ASC'], ['position', 'ASC']],
            raw: true
        }) : [];

        const sectionsByPaper = {};
        for (const row of rows) {
            const candPaperId = row.candidate_paper_id;
            const paperId = row.paper_id;
            sectionsByPaper[candPaperId] = [];

            const pSections = paperSectionsList.filter(s => s.paper_id === paperId);
            for (const sec of pSections) {
                const secId = sec.paper_section_id;
                const key = `${candPaperId}_${secId}`;
                const stats = statsMap[key] || {
                    obtained_marks: 0.00,
                    negative_marks: 0.00,
                    correct_count: 0,
                    negative_count: 0,
                    easy_marks: 0,
                    easy_count: 0,
                    medium_marks: 0,
                    medium_count: 0,
                    hard_marks: 0,
                    hard_count: 0
                };

                const maxMarksKey = `${paperId}_${secId}`;
                const maxMarks = maxMarksMap[maxMarksKey] || 0.00;

                sectionsByPaper[candPaperId].push({
                    section_name: sec.name || '—',
                    obtained_marks: stats.obtained_marks,
                    correct_count: stats.correct_count,
                    negative_marks: stats.negative_marks,
                    negative_count: stats.negative_count,
                    total_marks: stats.obtained_marks - stats.negative_marks,
                    max_marks: maxMarks,
                    easy_marks: stats.easy_marks,
                    easy_count: stats.easy_count,
                    medium_marks: stats.medium_marks,
                    medium_count: stats.medium_count,
                    hard_marks: stats.hard_marks,
                    hard_count: stats.hard_count
                });
            }
        }

        const resultStatuses = await sequelize.models.AssessmentCandidateResultStatus.findAll({ raw: true });
        const resultStatusMap = (resultStatuses || []).reduce((acc, curr) => {
            acc[curr.status_id] = curr;
            return acc;
        }, {});

        const formattedRows = [];
        for (const row of rows) {
            const raw = row.toJSON();
            const result = raw.resultMetrics || {};
            const cand = raw.candidate || {};
            const resStatusId = result.status_id || 1;
            const resStatusObj = result.status || resultStatusMap[resStatusId] || resultStatusMap[1] || {};

            const baseRow = {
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
                status_bgcolor: raw.paperStatus?.bgcolor || null,
                status_description: raw.paperStatus?.description || null,
                result_id: result.result_id || null,
                status_id: resStatusId,
                result_status_id: resStatusId,
                result_status_label: resStatusObj.display_label || '—',
                result_status_code: resStatusObj.status_code || '—',
                result_status_bgcolor: resStatusObj.bgcolor || null,
                result_status_description: resStatusObj.description || null,
                total_questions: result.total_questions !== undefined && result.total_questions !== null ? result.total_questions : '—',
                attempted_questions: result.attempted_questions !== undefined && result.attempted_questions !== null ? result.attempted_questions : '—',
                correct_answers: result.correct_answers !== undefined && result.correct_answers !== null ? result.correct_answers : '—',
                wrong_answers: result.wrong_answers !== undefined && result.wrong_answers !== null ? result.wrong_answers : '—',
                skipped_questions: result.skipped_questions !== undefined && result.skipped_questions !== null ? result.skipped_questions : '—',
                total_marks: result.total_marks !== undefined && result.total_marks !== null ? result.total_marks : '—',
                final_marks: (result.obtained_marks !== undefined && result.obtained_marks !== null)
                    ? parseFloat((parseFloat(result.obtained_marks || 0) - parseFloat(result.negative_marks || 0)).toFixed(2))
                    : '—',
                obtained_marks: result.obtained_marks !== undefined && result.obtained_marks !== null ? result.obtained_marks : '—',
                negative_marks: result.negative_marks !== undefined && result.negative_marks !== null ? result.negative_marks : '—',
                percentage: result.percentage !== undefined && result.percentage !== null ? result.percentage : '—',
                percentile_rank: result.percentile_rank !== undefined && result.percentile_rank !== null ? result.percentile_rank : '—',
                final_result: result.final_result !== undefined && result.final_result !== null ? result.final_result : '—',
                evaluated_at: result.evaluated_at || '—',
                candidate_active_status: cand.status !== undefined ? cand.status : null,
                candidate_status_code: cand.candidateStatus?.status_code || '—',
                candidate_status_label: cand.candidateStatus?.display_label || '—',
                drive_status_code: raw.assessmentCandidate?.status?.status_code || '—',
                drive_status_label: raw.assessmentCandidate?.status?.display_label || '—',
                drive_allow_exam_entry: raw.assessmentCandidate?.status?.allow_exam_entry !== undefined ? raw.assessmentCandidate?.status?.allow_exam_entry : null,
                candidate_paper_status_code: raw.paperStatus?.status_code || '—'
            };

            const paperSections = sectionsByPaper[raw.candidate_paper_id] || [];
            if (paperSections.length === 0) {
                formattedRows.push({
                    ...baseRow,
                    section_name: '—',
                    section_obtained_marks: '—',
                    section_negative_marks: '—',
                    section_total_marks: '—',
                    section_easy_marks: '—',
                    section_medium_marks: '—',
                    section_hard_marks: '—'
                });
            } else {
                const formatScore = (num) => parseFloat(Number(num).toFixed(2)).toString();
                const formatMarksAndCount = (marks, count) => {
                    const m = formatScore(marks);
                    if (m === '0' && count === 0) return '—';
                    return `${m} (${count})`;
                };
                for (const sec of paperSections) {
                    formattedRows.push({
                        ...baseRow,
                        section_name: sec.section_name,
                        section_obtained_marks: formatMarksAndCount(sec.obtained_marks, sec.correct_count),
                        section_negative_marks: formatMarksAndCount(sec.negative_marks, sec.negative_count),
                        section_total_marks: `${formatScore(sec.total_marks)} / ${formatScore(sec.max_marks)}`,
                        section_easy_marks: formatMarksAndCount(sec.easy_marks, sec.easy_count),
                        section_medium_marks: formatMarksAndCount(sec.medium_marks, sec.medium_count),
                        section_hard_marks: formatMarksAndCount(sec.hard_marks, sec.hard_count)
                    });
                }
            }
        }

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
                    as: 'resultMetrics',
                    include: [
                        {
                            model: sequelize.models.AssessmentCandidateResultStatus,
                            as: 'status',
                            attributes: ['status_id', 'status_code', 'display_label', 'bgcolor']
                        }
                    ]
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
            result_status_id: result.status_id || null,
            result_status_label: result.status?.display_label || '—',
            result_status_code: result.status?.status_code || '—',
            result_status_bgcolor: result.status?.bgcolor || null,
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
                const isAttempted = this._isAttempted(ans, qType);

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
            order: [['position', 'ASC']],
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

                    // Allow current status to remain enabled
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

    async getResultStatusOptions(ids) {
        const { AssessmentCandidateResultStatus } = require('../models');
        const statuses = await AssessmentCandidateResultStatus.findAll({
            attributes: ['status_id', 'display_label', 'next_status_ids', 'position'],
            order: [['position', 'ASC']],
            raw: true
        });

        let allowedStatusIds = null;

        if (ids) {
            const idList = (Array.isArray(ids) ? ids : String(ids).split(',')).map(Number).filter(Boolean);
            if (idList.length > 0) {
                const results = await AssessmentCandidateResult.findAll({
                    where: { candidate_paper_id: idList },
                    attributes: ['status_id'],
                    raw: true
                });

                for (const result of results) {
                    const currentStatusId = result.status_id;
                    const statusRecord = statuses.find(s => s.status_id === currentStatusId);
                    const nextIds = statusRecord && Array.isArray(statusRecord.next_status_ids)
                        ? statusRecord.next_status_ids.map(Number)
                        : [];

                    // Allow current status to remain enabled
                    const resultAllowed = new Set([...nextIds, currentStatusId]);

                    if (allowedStatusIds === null) {
                         allowedStatusIds = resultAllowed;
                    } else {
                         allowedStatusIds = new Set([...allowedStatusIds].filter(x => resultAllowed.has(x)));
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

    async updateResultStatus(ids, statusId) {
        const idList = (Array.isArray(ids) ? ids : [ids]).map(Number).filter(Boolean);
        const statusInt = parseInt(statusId);

        if (idList.length === 0 || isNaN(statusInt)) return;

        for (const candidatePaperId of idList) {
            const [resultRecord, created] = await AssessmentCandidateResult.findOrCreate({
                where: { candidate_paper_id: candidatePaperId },
                defaults: {
                    candidate_paper_id: candidatePaperId,
                    status_id: statusInt
                }
            });

            if (!created) {
                await resultRecord.update({ status_id: statusInt });
            }
        }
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

        // Determine the target date (in YYYY-MM-DD format):
        // Priority: explicitly supplied candidate_date > existing candidate_start_at date > assessmentPaper.exam_date > today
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

        // Cumulative: add extraMinutes to the current database value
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

module.exports = new AssessmentCandidateResultService();

