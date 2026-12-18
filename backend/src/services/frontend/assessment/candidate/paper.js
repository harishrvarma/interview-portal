'use strict';

const {
    AssessmentPaper,
    Assessment,
    AssessmentCandidate,
    AssessmentCandidateStatus,
    AssessmentCandidatePaper,
    AssessmentCandidatePaperStatus,
    AssessmentCandidateAnswer,
    QuestionPaper,
    QuestionPaperSection,
    QuestionPaperQuestion,
    QuestionType,
    QuestionMedia,
    Question,
    QuestionOption,
    QuestionOptionMedia,
    DifficultyStatus,
    AssessmentCandidateResult,
    AssessmentCandidatePaperRule,
    AssessmentCandidateAnswerSection,
    QuestionTestCase,
    QuestionCodingMap,
    ExecutionEnvironment,
    Candidate
} = require('../../../../models');
const { ValidationError, AppError } = require('../../../../utils/errors');
const { Op } = require('sequelize');

class CandidatePaperService {
    _resolveBackendUrl(filePath) {
        if (!filePath) return '';
        const Helper = require('../../../../helpers/data');
        return Helper.cleanMediaUrls(filePath);
    }

    _formatHtmlContent(html) {
        if (!html) return '';
        const Helper = require('../../../../helpers/data');
        return Helper.cleanMediaUrls(html);
    }

    _timeStringToSeconds(timeStr) {
        if (!timeStr) return 0;
        const parts = timeStr.split(':');
        return (parseInt(parts[0]) || 0) * 3600 + (parseInt(parts[1]) || 0) * 60 + (parseInt(parts[2]) || 0);
    }

    _secondsToTimeString(totalSeconds) {
        const h = Math.floor(totalSeconds / 3600);
        const m = Math.floor((totalSeconds % 3600) / 60);
        const s = totalSeconds % 60;
        return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }

    async _validateCandidatePaperRule(assessmentPaper, candidatePaper) {
        if (candidatePaper) {
            const inProgressStatus = await AssessmentCandidatePaperStatus.findOne({ where: { status_code: 'IN_PROGRESS' } });
            const notStartedStatus = await AssessmentCandidatePaperStatus.findOne({ where: { status_code: 'NOT_STARTED' } });
            const inProgressStatusId = inProgressStatus ? inProgressStatus.status_id : 2;
            const notStartedStatusId = notStartedStatus ? notStartedStatus.status_id : 1;

            if (candidatePaper.status_id === inProgressStatusId || candidatePaper.status_id === notStartedStatusId) {
                const now = new Date();
                const totalAllowedMinutes = assessmentPaper.paper?.duration_minutes || 60;
                let isExpired = false;

                // 1. Check duration limit
                if (candidatePaper.started_at) {
                    const startMs = new Date(candidatePaper.started_at).getTime();
                    const durationMs = totalAllowedMinutes * 60 * 1000;
                    if (now.getTime() > startMs + durationMs) {
                        isExpired = true;
                    }
                }

                // 2. Check timeframe past limit
                const candidateEndAt = candidatePaper.candidate_end_at || ((assessmentPaper.exam_date && assessmentPaper.exam_end_time) ? new Date(`${assessmentPaper.exam_date}T${assessmentPaper.exam_end_time}`) : null);
                if (candidateEndAt && now.getTime() > new Date(candidateEndAt).getTime()) {
                    isExpired = true;
                }

                if (isExpired) {
                    const candidatePaperId = candidatePaper.candidate_paper_id;
                    const activeSection = await AssessmentCandidateAnswerSection.findOne({
                        where: {
                            candidate_paper_id: candidatePaperId,
                            current_time: { [Op.ne]: null }
                        }
                    });

                    if (activeSection) {
                        const startTime = new Date(activeSection.current_time);
                        const elapsed = Math.max(0, Math.floor((now - startTime) / 1000));
                        const existingSecs = activeSection.time_consumed_seconds || 0;
                        const newTimeConsumed = existingSecs + elapsed;

                        // Only block timed sections (fixed_time = 1); non-timed sections remain accessible
                        const sectionRecord = await QuestionPaperSection.findByPk(activeSection.section_id, {
                            attributes: ['fixed_time']
                        });
                        const isTimed = sectionRecord && sectionRecord.fixed_time === 1;

                        await activeSection.update({
                            time_consumed_seconds: newTimeConsumed,
                            current_time: null,
                            ...(isTimed ? { is_blocked: 1 } : {}),
                            answer_id: null
                        });
                    }

                    const submittedStatus = await AssessmentCandidatePaperStatus.findOne({ where: { status_code: 'SUBMITTED' } });
                    const submittedStatusId = submittedStatus ? submittedStatus.status_id : 3;

                    await candidatePaper.update({
                        status_id: submittedStatusId,
                        submitted_at: now,
                        last_activity_at: now
                    });

                    await candidatePaper.reload({
                        include: [{ model: AssessmentCandidatePaperStatus, as: 'paperStatus' }]
                    });
                }
            }
        }

        const getTimeframeCode = (candidateStartAt, candidateEndAt) => {
            if (!candidateStartAt || !candidateEndAt) {
                return 'FUTURE';
            }
            const now = new Date();
            const start = new Date(candidateStartAt);
            const end = new Date(candidateEndAt);
            if (now < start) {
                return 'FUTURE';
            } else if (now > end) {
                return 'PAST';
            } else {
                return 'CURRENT';
            }
        };

        const candidateStartAt = (candidatePaper && candidatePaper.candidate_start_at) ? candidatePaper.candidate_start_at : ((assessmentPaper.exam_date && assessmentPaper.exam_start_time) ? new Date(`${assessmentPaper.exam_date}T${assessmentPaper.exam_start_time}`) : null);
        const candidateEndAt = (candidatePaper && candidatePaper.candidate_end_at) ? candidatePaper.candidate_end_at : ((assessmentPaper.exam_date && assessmentPaper.exam_end_time) ? new Date(`${assessmentPaper.exam_date}T${assessmentPaper.exam_end_time}`) : null);

        const timeframeCode = getTimeframeCode(candidateStartAt, candidateEndAt);

        let rule = await AssessmentCandidatePaperRule.findOne({
            where: {
                paper_timeframe_code: timeframeCode,
                candidate_paper_status_id: candidatePaper.status_id,
                assessment_status_id: assessmentPaper.assessment.assessment_status_id,
                is_active: 1
            }
        });

        if (!rule) {
            rule = await AssessmentCandidatePaperRule.findOne({
                where: {
                    candidate_paper_status_id: candidatePaper.status_id,
                    assessment_status_id: assessmentPaper.assessment.assessment_status_id,
                    is_active: 1
                },
                order: [['rule_id', 'ASC']]
            });
        }

        if (!rule || rule.allow_entry !== 1) {
            const errTitle = rule ? rule.display_title : 'Access Denied';
            let errSubMessage = rule ? rule.display_sub_message : 'You are not eligible for taking this exam.';

            if (candidateStartAt) {
                errSubMessage = errSubMessage.replace('[start_at]', new Date(candidateStartAt).toLocaleString());
            }
            if (assessmentPaper.paper && assessmentPaper.paper.duration_minutes) {
                errSubMessage = errSubMessage.replace('[X]', assessmentPaper.paper.duration_minutes);
            }
            throw new AppError(`${errTitle}: ${errSubMessage}`, 403);
        }
        return rule;
    }

    // Seeded random number generator for consistent shuffling
    _seededRandom(seed) {
        const x = Math.sin(seed) * 10000;
        return x - Math.floor(x);
    }

    // Seeded shuffle to ensure consistent question order on page reloads
    _seededShuffle(array, seed) {
        const arr = [...array];
        let m = arr.length, t, i;
        let s = seed;
        while (m) {
            i = Math.floor(this._seededRandom(s) * m--);
            t = arr[m];
            arr[m] = arr[i];
            arr[i] = t;
            s++;
        }
        return arr;
    }

    async getExamDetails(candidateId, urlKey) {
        // 1. Verify URL key matches an active AssessmentPaper
        const assessmentPaper = await AssessmentPaper.findOne({
            where: { url_key: urlKey, is_active: 1 },
            include: [
                {
                    model: Assessment,
                    as: 'assessment',
                    attributes: ['assessment_id', 'title', 'description', 'assessment_status_id'],
                    required: true
                },
                {
                    model: QuestionPaper,
                    as: 'paper',
                    attributes: ['paper_id', 'title', 'duration_minutes', 'total_marks']
                }
            ]
        });

        if (!assessmentPaper) {
            throw new AppError('Invalid or expired exam URL key.', 404);
        }

        const assessmentId = assessmentPaper.assessment_id;
        const paperId = assessmentPaper.paper_id;

        // 2. Verify Candidate logged in is proper for that assessment
        const assessmentCandidate = await AssessmentCandidate.findOne({
            where: { candidate_id: candidateId, assessment_id: assessmentId },
            include: [
                {
                    model: AssessmentCandidateStatus,
                    as: 'status',
                    attributes: ['status_id', 'status_code', 'display_label', 'allow_exam_entry']
                }
            ]
        });

        if (!assessmentCandidate || !assessmentCandidate.status || assessmentCandidate.status.allow_exam_entry !== 1) {
            throw new AppError('You are not authorized to take this exam. Please contact center coordinator.', 403);
        }

        const candidate = await Candidate.findByPk(candidateId, {
            attributes: ['first_name', 'middle_name', 'surname', 'email']
        });
        const candidateName = candidate
            ? `${candidate.first_name || ''} ${candidate.middle_name || ''} ${candidate.surname || ''}`.replace(/\s+/g, ' ').trim()
            : '';
        const candidateEmail = candidate ? candidate.email : '';

        // 3. Fetch candidate paper status if exists
        let candidatePaper = await AssessmentCandidatePaper.findOne({
            where: {
                candidate_id: candidateId,
                assessment_id: assessmentId,
                paper_id: paperId
            },
            include: [
                {
                    model: AssessmentCandidatePaperStatus,
                    as: 'paperStatus'
                }
            ]
        });

        // 4. Determine timeframe and check rule table
        const candidateStartAt = candidatePaper ? candidatePaper.candidate_start_at : ((assessmentPaper.exam_date && assessmentPaper.exam_start_time) ? new Date(`${assessmentPaper.exam_date}T${assessmentPaper.exam_start_time}`) : null);
        const candidateEndAt = candidatePaper ? candidatePaper.candidate_end_at : ((assessmentPaper.exam_date && assessmentPaper.exam_end_time) ? new Date(`${assessmentPaper.exam_date}T${assessmentPaper.exam_end_time}`) : null);

        const getTimeframeCode = (startAt, endAt) => {
            if (!startAt || !endAt) {
                return 'FUTURE';
            }
            const now = new Date();
            const start = new Date(startAt);
            const end = new Date(endAt);
            if (now < start) {
                return 'FUTURE';
            } else if (now > end) {
                return 'PAST';
            } else {
                return 'CURRENT';
            }
        };

        const timeframeCode = getTimeframeCode(candidateStartAt, candidateEndAt);
        const statusLabel = timeframeCode === 'CURRENT' ? 'Live' : (timeframeCode === 'FUTURE' ? 'Scheduled' : 'Closed');

        let resolvedRule = await this._validateCandidatePaperRule(assessmentPaper, candidatePaper);

        // 5. Retrieve or initialize candidate attempt details (AssessmentCandidatePaper)
        const now = new Date();
        const notStartedStatus = await AssessmentCandidatePaperStatus.findOne({ where: { status_code: 'NOT_STARTED' } });
        const inProgressStatus = await AssessmentCandidatePaperStatus.findOne({ where: { status_code: 'IN_PROGRESS' } });

        const notStartedStatusId = notStartedStatus ? notStartedStatus.status_id : 1;
        const inProgressStatusId = inProgressStatus ? inProgressStatus.status_id : 2;

        let statusChanged = false;

        // Check if rule allows modifying answers (i.e. can_modify_answers === 1)
        const canModify = resolvedRule && (resolvedRule.can_modify_answers === 1 || resolvedRule.can_modify_answers === true);

        // Check if allow_entry = 1, can_modify_answers = 0 and started_at = null, in which case we must set status to IN_PROGRESS
        const needsStartTransition = resolvedRule &&
            resolvedRule.allow_entry === 1 &&
            (resolvedRule.can_modify_answers === 0 || resolvedRule.can_modify_answers === false) &&
            !candidatePaper.started_at;

        if (!candidatePaper) {
            // Initialize attempt
            candidatePaper = await AssessmentCandidatePaper.create({
                assessment_id: assessmentId,
                candidate_id: candidateId,
                paper_id: paperId,
                assessment_candidate_id: assessmentCandidate.assessment_candidate_id,
                assessment_paper_id: assessmentPaper.assessment_paper_id,
                attempt_number: 1,
                status_id: inProgressStatusId, // Automatically starts as In Progress
                started_at: now,
                last_activity_at: now,
                violation_count: 0,
                candidate_start_at: (assessmentPaper.exam_date && assessmentPaper.exam_start_time) ? new Date(`${assessmentPaper.exam_date}T${assessmentPaper.exam_start_time}`) : null,
                candidate_end_at: (assessmentPaper.exam_date && assessmentPaper.exam_end_time) ? new Date(`${assessmentPaper.exam_date}T${assessmentPaper.exam_end_time}`) : null
            });
            // Re-fetch with status model
            candidatePaper = await AssessmentCandidatePaper.findByPk(candidatePaper.candidate_paper_id, {
                include: [{ model: AssessmentCandidatePaperStatus, as: 'paperStatus' }]
            });
            statusChanged = true;
        } else if (canModify || needsStartTransition) {
            // Only update timestamps/status if rule allows modifying answers OR if starting for the first time
            const updatePayload = {
                last_activity_at: now
            };
            if (!candidatePaper.started_at) {
                updatePayload.started_at = now;
            } else {
                // Adjust started_at to account for actual time spent online
                const elapsedMs = new Date(candidatePaper.last_activity_at).getTime() - new Date(candidatePaper.started_at).getTime();
                updatePayload.started_at = new Date(now.getTime() - elapsedMs);
            }
            if (candidatePaper.status_id === notStartedStatusId || (candidatePaper.paperStatus && candidatePaper.paperStatus.status_code === 'NOT_STARTED')) {
                updatePayload.status_id = inProgressStatusId;
                statusChanged = true;
            }

            await candidatePaper.update(updatePayload);
            // Re-fetch
            await candidatePaper.reload({
                include: [{ model: AssessmentCandidatePaperStatus, as: 'paperStatus' }]
            });
        }
        // If isTerminalState: paper is submitted/disqualified — serve data read-only, no DB mutations

        if (statusChanged) {
            resolvedRule = await this._validateCandidatePaperRule(assessmentPaper, candidatePaper);
        }

        const candidatePaperId = candidatePaper.candidate_paper_id;

        // Populate all questions in AssessmentCandidateAnswer for this paper if they do not exist
        const allSectionsList = await QuestionPaperSection.findAll({
            where: { paper_id: paperId },
            order: [['position', 'ASC']]
        });

        for (let secIdx = 0; secIdx < allSectionsList.length; secIdx++) {
            const sec = allSectionsList[secIdx];
            const paperQuestions = await QuestionPaperQuestion.findAll({
                where: { paper_id: paperId, section_id: sec.paper_section_id },
                order: [['paper_question_id', 'ASC']]
            });

            if (paperQuestions.length > 0) {
                let shuffledQuestions = [...paperQuestions];
                if (assessmentPaper.shuffle_questions === 1) {
                    shuffledQuestions = this._seededShuffle(shuffledQuestions, candidatePaperId + secIdx);
                }

                for (let i = 0; i < shuffledQuestions.length; i++) {
                    const pq = shuffledQuestions[i];
                    const [ansRecord, created] = await AssessmentCandidateAnswer.findOrCreate({
                        where: {
                            candidate_paper_id: candidatePaperId,
                            paper_question_id: pq.paper_question_id
                        },
                        defaults: {
                            candidate_paper_id: candidatePaperId,
                            paper_question_id: pq.paper_question_id,
                            position: i + 1,
                            answer_json: null,
                            answer_text: null
                        }
                    });

                    if (!created) {
                        // Ensure position is correct
                        await ansRecord.update({ position: i + 1 });
                    }
                }
            }
        }

        // Retrieve candidate answers to obtain stored question positions and existing answers
        const candidateAnswers = await AssessmentCandidateAnswer.findAll({
            where: { candidate_paper_id: candidatePaperId }
        });

        const answersMap = {};
        const positionMap = {};
        candidateAnswers.forEach(ans => {
            answersMap[ans.paper_question_id] = {
                answer_json: ans.answer_json,
                answer_text: ans.answer_text,
                is_correct: ans.is_correct,
                visited: ans.visited || 0,
                mark_as_review: ans.mark_as_review || 0
            };
            if (ans.position !== null && ans.position !== undefined) {
                positionMap[ans.paper_question_id] = ans.position;
            }
        });

        // 5. Fetch section wise questions with options via associations
        const sections = await QuestionPaperSection.findAll({
            where: { paper_id: paperId },
            order: [
                ['position', 'ASC'],
                [{ model: QuestionPaperQuestion, as: 'paperQuestions' }, 'paper_question_id', 'ASC']
            ],
            include: [
                {
                    model: QuestionPaperQuestion,
                    as: 'paperQuestions',
                    include: [
                        {
                            model: Question,
                            as: 'question',
                            include: [
                                {
                                    model: QuestionOption,
                                    as: 'options',
                                    attributes: ['option_id', 'question_id', 'option_key', 'option_text', 'is_correct', 'correct_position', 'position'],
                                    include: [
                                        {
                                            model: QuestionOptionMedia,
                                            as: 'media'
                                        }
                                    ]
                                },
                                {
                                    model: QuestionTestCase,
                                    as: 'testCases',
                                    attributes: ['input_data', 'expected_output', 'is_hidden', 'position']
                                },
                                {
                                    model: DifficultyStatus,
                                    as: 'difficultyStatus'
                                },
                                {
                                    model: QuestionCodingMap,
                                    as: 'codingMaps',
                                    include: [
                                        {
                                            model: ExecutionEnvironment,
                                            as: 'executionEnvironment',
                                            attributes: ['id', 'runtime_code', 'runtime_name', 'execution_engine', 'execution_api_url', 'monaco_language_id', 'judge0_language_id']
                                        }
                                    ]
                                }
                            ]
                        }
                    ]
                }
            ]
        });

        // 6. Map question type details (we need type_code inside rendering)
        const allTypes = await QuestionType.findAll({
            attributes: ['question_type_id', 'type_code', 'type_name', 'input_component']
        });
        const typeMap = new Map(allTypes.map(t => [t.question_type_id, t.toJSON()]));

        // Consistency Seed
        const seedValue = candidatePaper.candidate_paper_id;

        const showCorrectAnswers = resolvedRule ? (resolvedRule.can_modify_answers === false || resolvedRule.can_modify_answers === 0) : true;

        const formattedSections = sections.map((sec, secIdx) => {
            const s = sec.toJSON();
            let paperQuestions = s.paperQuestions || [];

            // If we have stored positions in positionMap for these questions, sort by that position.
            // Otherwise, shuffle if shuffle_questions is enabled.
            const hasStoredPositions = paperQuestions.some(pq => positionMap[pq.paper_question_id] !== undefined);
            if (hasStoredPositions) {
                paperQuestions.sort((a, b) => {
                    const posA = positionMap[a.paper_question_id] !== undefined ? positionMap[a.paper_question_id] : 999999;
                    const posB = positionMap[b.paper_question_id] !== undefined ? positionMap[b.paper_question_id] : 999999;
                    return posA - posB;
                });
            } else if (assessmentPaper.shuffle_questions === 1 && paperQuestions.length > 0) {
                paperQuestions = this._seededShuffle(paperQuestions, seedValue + secIdx);
            }

            s.questions = paperQuestions.map((pq, qIdx) => {
                const q = pq.question || {};
                const questionOptions = q.options || [];

                // Resolve type code
                const typeObj = typeMap.get(q.question_type_id) || {};

                // Map option media and sort by position column
                let processedOptions = questionOptions.map(o => {
                    return {
                        option_id: o.option_id,
                        option_key: o.option_key,
                        option_text: this._formatHtmlContent(o.option_text),
                        position: Number(o.position) || 0,
                        media: o.media ? {
                            ...(o.media.toJSON ? o.media.toJSON() : o.media),
                            file_path: this._resolveBackendUrl(o.media.file_path)
                        } : null,
                        is_correct: showCorrectAnswers ? o.is_correct : undefined
                    };
                });
                processedOptions.sort((a, b) => {
                    if (a.position !== b.position) return a.position - b.position;
                    const keyA = (a.option_key || '').toUpperCase();
                    const keyB = (b.option_key || '').toUpperCase();
                    if (keyA && keyB) return keyA.localeCompare(keyB);
                    return (a.option_id || 0) - (b.option_id || 0);
                });

                if (assessmentPaper.shuffle_options === 1 && processedOptions.length > 0 && ['MCQ_SINGLE', 'MCQ_MULTI', 'ORDERING'].includes(typeObj.type_code)) {
                    // Seed uniquely based on seedValue + section + question
                    processedOptions = this._seededShuffle(processedOptions, seedValue + secIdx + qIdx);
                }

                return {
                    paper_question_id: pq.paper_question_id,
                    question_id: pq.question_id,
                    position: positionMap[pq.paper_question_id] !== undefined ? positionMap[pq.paper_question_id] : (qIdx + 1),
                    is_required: pq.is_required,
                    assigned_marks: Number(pq.assigned_marks) || 0.00,
                    question_text: this._formatHtmlContent(q.question_text || '—'),
                    instruction_text: q.instruction_text || '',
                    answer_explanation: showCorrectAnswers ? this._formatHtmlContent(q.answer_explanation || '') : '',
                    difficulty_level: q.difficultyStatus?.display_label || q.difficultyStatus?.status_name || '—',
                    question_type_id: q.question_type_id,
                    type_code: typeObj.type_code || 'MCQ_SINGLE',
                    input_component: typeObj.input_component || 'radio',
                    options: processedOptions,
                    config_json: q.config_json,
                    supported_languages: q.codingMaps ? q.codingMaps.map(cm => ({
                        id: cm.executionEnvironment?.id,
                        code: cm.executionEnvironment?.runtime_code,
                        label: cm.executionEnvironment?.runtime_name,
                        execution_engine: cm.executionEnvironment?.execution_engine,
                        execution_api_url: cm.executionEnvironment?.execution_api_url,
                        monaco_language_id: cm.executionEnvironment?.monaco_language_id,
                        judge0_language_id: cm.executionEnvironment?.judge0_language_id
                    })) : [],
                    sample_test_cases: q.testCases ? q.testCases.filter(tc => Number(tc.is_hidden) === 0).map(tc => ({
                        test_case_id: tc.test_case_id,
                        input_data: tc.input_data || '',
                        expected_output: tc.expected_output || ''
                    })) : []
                };
            });

            delete s.paperQuestions;
            return s;
        });

        const activeSections = formattedSections.filter(sec => sec.questions && sec.questions.length > 0);

        // 8. Fetch section tracking statuses
        const answerSections = await AssessmentCandidateAnswerSection.findAll({
            where: { candidate_paper_id: candidatePaper.candidate_paper_id }
        });

        const sectionStatusMap = {};
        answerSections.forEach(as => {
            const relatedAnswer = candidateAnswers.find(ans => ans.answer_id === as.answer_id);
            sectionStatusMap[as.section_id] = {
                is_blocked: as.is_blocked,
                current_time: as.current_time,
                time_consumed_seconds: as.time_consumed_seconds,
                answer_id: as.answer_id,
                last_paper_question_id: relatedAnswer ? relatedAnswer.paper_question_id : null,
                updated_at: as.updated_at
            };
        });

        const baseDuration = assessmentPaper.paper?.duration_minutes || 60;
        const extraTimeMinutes = candidatePaper.extra_time_minutes || 0;
        const totalDuration = baseDuration + extraTimeMinutes;

        let dynamicEndAt = null;
        const rawCandidateEndAt = candidatePaper.candidate_end_at || ((assessmentPaper.exam_date && assessmentPaper.exam_end_time) ? `${assessmentPaper.exam_date}T${assessmentPaper.exam_end_time}` : null);
        if (rawCandidateEndAt) {
            const originalEndMs = new Date(rawCandidateEndAt).getTime();
            if (candidatePaper.started_at) {
                const startMs = new Date(candidatePaper.started_at).getTime();
                const naturalEndMs = startMs + (baseDuration * 60 * 1000);
                const baseAllowedEndMs = Math.min(naturalEndMs, originalEndMs);
                dynamicEndAt = new Date(baseAllowedEndMs + (extraTimeMinutes * 60 * 1000)).toISOString();
            } else {
                dynamicEndAt = new Date(originalEndMs + (extraTimeMinutes * 60 * 1000)).toISOString();
            }
        }

        const configService = require('../../../../services/config');
        const compilerSettings = await configService.getSettingsBySectionKey('judge0_integration');

        let paperInstructions = assessmentPaper.instructions;
        if (!paperInstructions || paperInstructions.trim() === '') {
            paperInstructions = await configService.getConfigByKey('instructions');
        }

        return {
            assessment_paper: {
                url_key: assessmentPaper.url_key,
                assessment_title: assessmentPaper.assessment?.title || '',
                exam_start_at: candidatePaper.candidate_start_at ? candidatePaper.candidate_start_at : ((assessmentPaper.exam_date && assessmentPaper.exam_start_time) ? `${assessmentPaper.exam_date}T${assessmentPaper.exam_start_time}` : null),
                exam_end_at: dynamicEndAt,
                instructions: this._formatHtmlContent(paperInstructions || ''),
                status: {
                    status_id: statusLabel === 'Live' ? 2 : (statusLabel === 'Scheduled' ? 1 : 3),
                    status_code: statusLabel.toUpperCase().replace(' ', '_'),
                    allow_candidate_entry: statusLabel === 'Live' ? 1 : 0
                }
            },
            question_paper: {
                paper_id: assessmentPaper.paper.paper_id,
                title: assessmentPaper.paper.title,
                duration_minutes: totalDuration,
                total_marks: assessmentPaper.paper.total_marks
            },
            candidate_paper: {
                candidate_paper_id: candidatePaper.candidate_paper_id,
                started_at: candidatePaper.started_at,
                submitted_at: candidatePaper.submitted_at,
                status_code: candidatePaper.paperStatus?.status_code,
                can_modify_answers: resolvedRule ? resolvedRule.can_modify_answers : 0,
                candidate_name: candidateName,
                candidate_email: candidateEmail,
                extra_time_minutes: extraTimeMinutes
            },
            sections: activeSections,
            answers: answersMap,
            section_statuses: sectionStatusMap,
            compiler_settings: {
                api_url: compilerSettings.api_url || 'http://192.168.0.98:2358',
                api_key: compilerSettings.api_key || '',
                execution_timeout_sec: compilerSettings.execution_timeout_sec || '10',
                memory_limit_mb: compilerSettings.memory_limit_mb || '512'
            }
        };
    }

    async resolveCandidatePaper(candidateId, urlKey) {
        const assessmentPaper = await AssessmentPaper.findOne({
            where: { url_key: urlKey, is_active: 1 }
        });
        if (!assessmentPaper) {
            throw new AppError('Invalid or expired exam URL key.', 404);
        }
        const candidatePaper = await AssessmentCandidatePaper.findOne({
            where: {
                candidate_id: candidateId,
                assessment_id: assessmentPaper.assessment_id,
                paper_id: assessmentPaper.paper_id
            }
        });
        if (!candidatePaper) {
            throw new AppError('Exam session not initialized.', 400);
        }
        return candidatePaper;
    }

    async submitExam(candidateId, urlKey, submitForcefully = false, reason = null) {
        const assessmentPaper = await AssessmentPaper.findOne({
            where: { url_key: urlKey, is_active: 1 },
            include: [
                {
                    model: Assessment,
                    as: 'assessment',
                    attributes: ['assessment_id', 'assessment_status_id'],
                    required: true
                }
            ]
        });
        if (!assessmentPaper) {
            throw new AppError('Exam paper not found.', 404);
        }

        const candidatePaper = await AssessmentCandidatePaper.findOne({
            where: {
                candidate_id: candidateId,
                assessment_id: assessmentPaper.assessment_id,
                paper_id: assessmentPaper.paper_id
            },
            include: [{ model: AssessmentCandidatePaperStatus, as: 'paperStatus' }]
        });

        if (!candidatePaper) {
            throw new AppError('Exam session not initialized.', 400);
        }

        // Rule-based check
        if (!submitForcefully) {
            await this._validateCandidatePaperRule(assessmentPaper, candidatePaper);
        }

        const submittedStatus = await AssessmentCandidatePaperStatus.findOne({ where: { status_code: 'SUBMITTED' } });
        const submittedStatusId = submittedStatus ? submittedStatus.status_id : 3;

        const disqualifiedStatus = await AssessmentCandidatePaperStatus.findOne({ where: { status_code: 'DISQUALIFIED' } });
        const disqualifiedStatusId = disqualifiedStatus ? disqualifiedStatus.status_id : 6;

        const targetStatusId = reason === 'disqualified' ? disqualifiedStatusId : submittedStatusId;

        if (candidatePaper.status_id === submittedStatusId || candidatePaper.status_id === disqualifiedStatusId) {
            return { success: true, message: 'Exam paper submitted successfully.' };
        }

        const now = new Date();
        const candidatePaperId = candidatePaper.candidate_paper_id;

        // Find currently active section tracking row to finalize its timing
        const activeSection = await AssessmentCandidateAnswerSection.findOne({
            where: {
                candidate_paper_id: candidatePaperId,
                current_time: { [Op.ne]: null }
            }
        });

        if (activeSection) {
            const startTime = new Date(activeSection.current_time);
            const elapsed = Math.max(0, Math.floor((now - startTime) / 1000));
            const existingSecs = activeSection.time_consumed_seconds || 0;
            const newTimeConsumed = existingSecs + elapsed;

            // Only block timed sections; non-timed sections remain accessible after exam submit
            const sectionRecord = await QuestionPaperSection.findByPk(activeSection.section_id, {
                attributes: ['fixed_time']
            });
            const isTimed = sectionRecord && sectionRecord.fixed_time === 1;

            await activeSection.update({
                time_consumed_seconds: newTimeConsumed,
                current_time: null,
                ...(isTimed ? { is_blocked: 1 } : {}),
                answer_id: null
            });
        }

        await candidatePaper.update({
            status_id: targetStatusId,
            submitted_at: now,
            last_activity_at: now
        });

        return { success: true, message: 'Exam paper submitted successfully.' };
    }

    async startSection(candidateId, urlKey, sectionId) {
        const assessmentPaper = await AssessmentPaper.findOne({
            where: { url_key: urlKey, is_active: 1 },
            include: [
                {
                    model: Assessment,
                    as: 'assessment',
                    attributes: ['assessment_id', 'assessment_status_id'],
                    required: true
                }
            ]
        });
        if (!assessmentPaper) {
            throw new AppError('Exam paper not found.', 404);
        }

        const candidatePaper = await AssessmentCandidatePaper.findOne({
            where: {
                candidate_id: candidateId,
                assessment_id: assessmentPaper.assessment_id,
                paper_id: assessmentPaper.paper_id
            }
        });

        if (!candidatePaper) {
            throw new AppError('Exam session not initialized.', 400);
        }

        // Rule-based check
        await this._validateCandidatePaperRule(assessmentPaper, candidatePaper);

        const candidatePaperId = candidatePaper.candidate_paper_id;

        // Calculate time difference for any previously active section
        const activeSection = await AssessmentCandidateAnswerSection.findOne({
            where: {
                candidate_paper_id: candidatePaperId,
                current_time: { [Op.ne]: null }
            }
        });

        const now = new Date();

        if (activeSection && activeSection.section_id !== Number(sectionId)) {
            const startTime = new Date(activeSection.current_time);
            const elapsedSeconds = Math.max(0, Math.floor((now - startTime) / 1000));
            const existingSecs = activeSection.time_consumed_seconds || 0;
            const newTimeConsumed = existingSecs + elapsedSeconds;

            await activeSection.update({
                time_consumed_seconds: newTimeConsumed,
                current_time: null,
                answer_id: null
            });
        }

        // 1. Check or create AssessmentCandidateAnswerSection for current section
        let answerSection = await AssessmentCandidateAnswerSection.findOne({
            where: { candidate_paper_id: candidatePaperId, section_id: sectionId }
        });

        if (!answerSection) {
            // Brand new section entry — create tracking record and set current_time
            answerSection = await AssessmentCandidateAnswerSection.create({
                candidate_paper_id: candidatePaperId,
                section_id: sectionId,
                current_time: now,
                time_consumed_seconds: 0,
                is_blocked: 0
            });
            return { success: true, is_view_only: false, message: 'Section started successfully.' };
        }

        const section = await QuestionPaperSection.findByPk(sectionId, {
            attributes: ['fixed_time']
        });
        if (!section) {
            throw new AppError('Section not found.', 404);
        }

        // Section already exists
        if (answerSection.is_blocked === 1) {
            if (section.fixed_time !== 1) {
                // For non-timed sections, blocked sections are still fully editable until overall exam time ends
                await answerSection.update({
                    current_time: now,
                    time_consumed_seconds: answerSection.time_consumed_seconds || 0
                });
                return { success: true, is_view_only: false, message: 'Section resumed successfully.' };
            }
            // Timed section is completed/blocked — view-only re-entry
            return { success: true, is_view_only: true, message: 'Section is completed. Viewing in read-only mode.' };
        }

        // Section exists and is NOT blocked — resume it (update current_time)
        await answerSection.update({
            current_time: now,
            time_consumed_seconds: answerSection.time_consumed_seconds || 0
        });

        return { success: true, is_view_only: false, message: 'Section resumed successfully.' };
    }

    async submitSection(candidateId, urlKey, sectionId) {
        const assessmentPaper = await AssessmentPaper.findOne({
            where: { url_key: urlKey, is_active: 1 },
            include: [
                {
                    model: Assessment,
                    as: 'assessment',
                    attributes: ['assessment_id', 'assessment_status_id'],
                    required: true
                }
            ]
        });
        if (!assessmentPaper) {
            throw new AppError('Exam paper not found.', 404);
        }

        const candidatePaper = await AssessmentCandidatePaper.findOne({
            where: {
                candidate_id: candidateId,
                assessment_id: assessmentPaper.assessment_id,
                paper_id: assessmentPaper.paper_id
            }
        });

        if (!candidatePaper) {
            throw new AppError('Exam session not initialized.', 400);
        }

        // Rule-based check
        await this._validateCandidatePaperRule(assessmentPaper, candidatePaper);

        const candidatePaperId = candidatePaper.candidate_paper_id;

        const answerSection = await AssessmentCandidateAnswerSection.findOne({
            where: { candidate_paper_id: candidatePaperId, section_id: sectionId }
        });

        if (!answerSection) {
            throw new AppError('Section tracking record not found.', 404);
        }

        const now = new Date();

        await candidatePaper.update({ last_activity_at: now });

        let timeConsumed = answerSection.time_consumed_seconds || 0;
        if (answerSection.current_time !== null && answerSection.current_time !== undefined) {
            const startTime = new Date(answerSection.current_time);
            const elapsed = Math.max(0, Math.floor((now - startTime) / 1000));
            timeConsumed = (answerSection.time_consumed_seconds || 0) + elapsed;
        }

        // Only block timed sections; non-timed sections stay accessible for editing
        const sectionRecord = await QuestionPaperSection.findByPk(sectionId, {
            attributes: ['fixed_time']
        });
        const isTimed = sectionRecord && sectionRecord.fixed_time === 1;

        await answerSection.update({
            ...(isTimed ? { is_blocked: 1 } : {}),
            time_consumed_seconds: timeConsumed,
            current_time: null,
            answer_id: null
        });

        return { success: true, message: 'Section submitted successfully.', time_consumed_seconds: timeConsumed };
    }

    async heartbeat(candidateId, urlKey) {
        const assessmentPaper = await AssessmentPaper.findOne({
            where: { url_key: urlKey, is_active: 1 },
            include: [
                {
                    model: Assessment,
                    as: 'assessment',
                    attributes: ['assessment_id', 'assessment_status_id'],
                    required: true
                },
                {
                    model: QuestionPaper,
                    as: 'paper',
                    attributes: ['paper_id', 'title', 'duration_minutes', 'total_marks']
                }
            ]
        });
        if (!assessmentPaper) {
            throw new AppError('Exam paper not found.', 404);
        }

        const candidatePaper = await AssessmentCandidatePaper.findOne({
            where: {
                candidate_id: candidateId,
                assessment_id: assessmentPaper.assessment_id,
                paper_id: assessmentPaper.paper_id
            }
        });

        if (!candidatePaper) {
            throw new AppError('Exam session not initialized.', 400);
        }

        // Validate rule table conditions and validations
        await this._validateCandidatePaperRule(assessmentPaper, candidatePaper);

        const now = new Date();
        await candidatePaper.update({ last_activity_at: now });

        // Find active section
        const activeSection = await AssessmentCandidateAnswerSection.findOne({
            where: {
                candidate_paper_id: candidatePaper.candidate_paper_id,
                current_time: { [Op.ne]: null }
            }
        });

        let updatedSection = null;
        if (activeSection) {
            const startTime = new Date(activeSection.current_time);
            const elapsed = Math.max(0, Math.floor((now - startTime) / 1000));

            // Calculate difference
            const timeConsumed = (activeSection.time_consumed_seconds || 0) + elapsed;

            // Do any other processing required...
            // At last set current_time = now() and save it.
            await activeSection.update({
                time_consumed_seconds: timeConsumed,
                current_time: now
            });
            updatedSection = activeSection.toJSON();
        }

        // Calculate remaining seconds
        const baseDuration = assessmentPaper.paper?.duration_minutes || 60;
        const extraTimeMinutes = candidatePaper.extra_time_minutes || 0;
        const totalDuration = baseDuration + extraTimeMinutes;

        let endMs = null;
        const rawCandidateEndAt = candidatePaper.candidate_end_at || ((assessmentPaper.exam_date && assessmentPaper.exam_end_time) ? new Date(`${assessmentPaper.exam_date}T${assessmentPaper.exam_end_time}`) : null);

        if (rawCandidateEndAt) {
            const originalEndMs = new Date(rawCandidateEndAt).getTime();
            if (candidatePaper.started_at) {
                const startMs = new Date(candidatePaper.started_at).getTime();
                const naturalEndMs = startMs + (baseDuration * 60 * 1000);
                const baseAllowedEndMs = Math.min(naturalEndMs, originalEndMs);
                endMs = baseAllowedEndMs + (extraTimeMinutes * 60 * 1000);
            } else {
                endMs = originalEndMs + (extraTimeMinutes * 60 * 1000);
            }
        }

        let timeLeftSeconds = 0;
        if (endMs !== null) {
            timeLeftSeconds = Math.max(0, Math.floor((endMs - now.getTime()) / 1000));
        } else {
            timeLeftSeconds = totalDuration * 60;
        }

        return {
            success: true,
            last_activity_at: now,
            candidate_paper: {
                started_at: candidatePaper.started_at,
                last_activity_at: candidatePaper.last_activity_at,
                extra_time_minutes: extraTimeMinutes
            },
            active_section: updatedSection,
            time_left_seconds: timeLeftSeconds,
            duration_minutes: totalDuration,
            exam_end_at: endMs ? new Date(endMs) : null
        };
    }

    async saveCandidatePhotoCapture(candidatePaperId, base64Image) {
        const fs = require('fs');
        const path = require('path');
        const { FileStore, AssessmentCandidatePaperCapture, sequelize } = require('../../../../models');

        // Extract base64 image data
        const matches = base64Image.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
        let imageBuffer;
        let mimeType = 'image/jpeg';
        if (matches && matches.length === 3) {
            mimeType = matches[1];
            imageBuffer = Buffer.from(matches[2], 'base64');
        } else {
            imageBuffer = Buffer.from(base64Image, 'base64');
        }

        // Target directory: public/candidate/paper/capture/{candidatePaperId}/
        const uploadDir = path.join(__dirname, '../../../../../public/candidate/paper/capture', String(candidatePaperId));
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }

        const fileName = `capture_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}.jpg`;
        const filePath = path.join(uploadDir, fileName);
        fs.writeFileSync(filePath, imageBuffer);

        const relativePath = `public/candidate/paper/capture/${candidatePaperId}/${fileName}`;
        const fileSize = imageBuffer.length;

        const transaction = await sequelize.transaction();
        try {
            const fileRecord = await FileStore.create({
                file_name: fileName,
                file_path: relativePath,
                mime_type: mimeType,
                file_size_bytes: fileSize
            }, { transaction });

            const captureRecord = await AssessmentCandidatePaperCapture.create({
                candidate_paper_id: candidatePaperId,
                file_id: fileRecord.file_id
            }, { transaction });

            await transaction.commit();

            return {
                capture_id: captureRecord.capture_id,
                file_id: fileRecord.file_id,
                file_path: relativePath
            };
        } catch (error) {
            await transaction.rollback();
            // Cleanup the file if DB save fails
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
            }
            throw error;
        }
    }
}

module.exports = new CandidatePaperService();
