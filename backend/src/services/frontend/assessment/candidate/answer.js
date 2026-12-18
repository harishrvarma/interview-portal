'use strict';

const {
    AssessmentPaper,
    Assessment,
    AssessmentCandidatePaper,
    AssessmentCandidatePaperStatus,
    AssessmentCandidateAnswer,
    QuestionPaperQuestion,
    Question,
    QuestionOption,
    QuestionType,
    AssessmentCandidatePaperRule,
    AssessmentCandidateAnswerSection
} = require('../../../../models');
const { ValidationError, AppError } = require('../../../../utils/errors');

class CandidateAnswerService {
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

    async saveAnswer(candidateId, urlKey, paperQuestionId, answerJson, answerText, submitForcefully = false, visited = null, markAsReview = null) {
        // 1. Fetch and verify AssessmentPaper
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
            throw new AppError('Exam paper not found or inactive.', 404);
        }

        // 2. Fetch AssessmentCandidatePaper
        const candidatePaper = await AssessmentCandidatePaper.findOne({
            where: {
                candidate_id: candidateId,
                assessment_id: assessmentPaper.assessment_id,
                paper_id: assessmentPaper.paper_id
            },
            include: [{ model: AssessmentCandidatePaperStatus, as: 'paperStatus' }]
        });

        if (!candidatePaper) {
            throw new AppError('Exam attempt has not been initialized.', 400);
        }

        // Rule-based check
        if (!submitForcefully) {
            const candidateStartAt = candidatePaper.candidate_start_at ? candidatePaper.candidate_start_at : ((assessmentPaper.exam_date && assessmentPaper.exam_start_time) ? new Date(`${assessmentPaper.exam_date}T${assessmentPaper.exam_start_time}`) : null);
            const candidateEndAt = candidatePaper.candidate_end_at ? candidatePaper.candidate_end_at : ((assessmentPaper.exam_date && assessmentPaper.exam_end_time) ? new Date(`${assessmentPaper.exam_date}T${assessmentPaper.exam_end_time}`) : null);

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


            let rule = await AssessmentCandidatePaperRule.findOne({
                where: {
                    paper_timeframe_code: timeframeCode,
                    candidate_paper_status_id: candidatePaper.status_id,
                    assessment_status_id: assessmentPaper.assessment.assessment_status_id,
                    is_active: 1
                }
            });

            if (!rule || rule.allow_entry !== 1) {
                throw new AppError('You are not eligible for giving this paper.', 403);
            }
        }

        const now = new Date();

        // 5. Verify the paperQuestionId belongs to this paper and fetch Question associations for marking evaluation
        const paperQuestion = await QuestionPaperQuestion.findOne({
            where: { paper_question_id: paperQuestionId, paper_id: assessmentPaper.paper_id },
            include: [
                {
                    model: Question,
                    as: 'question',
                    include: [
                        {
                            model: QuestionOption,
                            as: 'options',
                            attributes: ['option_id', 'question_id', 'option_key', 'option_text', 'is_correct', 'correct_position', 'position']
                        },
                        { model: QuestionType, as: 'questionType' }
                    ]
                }
            ]
        });
        if (!paperQuestion) {
            throw new AppError('Question mapping not found for this exam paper.', 400);
        }

        // 6. Delete answer if both answer_json and answer_text are empty/null (clear response)
        const isAnswerJsonEmpty = !answerJson ||
            (typeof answerJson === 'object' &&
                (Object.keys(answerJson).length === 0 ||
                    (Object.keys(answerJson).length === 1 &&
                        (answerJson.selected_option_id === null ||
                            (Array.isArray(answerJson.selected_option_ids) && answerJson.selected_option_ids.length === 0) ||
                            (Array.isArray(answerJson.ordered_option_ids) && answerJson.ordered_option_ids.length === 0)
                        )
                    )
                )
            );
        const isAnswerTextEmpty = !answerText || String(answerText).trim() === '';

        const isVisited = visited !== undefined && visited !== null ? (Number(visited) || 0) : 0;
        const isMarkAsReview = markAsReview !== undefined && markAsReview !== null ? (Number(markAsReview) || 0) : 0;

        if (isAnswerJsonEmpty && isAnswerTextEmpty && isVisited === 0 && isMarkAsReview === 0) {
            const answerToDelete = await AssessmentCandidateAnswer.findOne({
                where: {
                    candidate_paper_id: candidatePaper.candidate_paper_id,
                    paper_question_id: paperQuestionId
                }
            });

            if (answerToDelete) {
                if (paperQuestion.section_id) {
                    await AssessmentCandidateAnswerSection.update(
                        { answer_id: null },
                        {
                            where: {
                                candidate_paper_id: candidatePaper.candidate_paper_id,
                                section_id: paperQuestion.section_id,
                                answer_id: answerToDelete.answer_id
                            }
                        }
                    );
                }
                await answerToDelete.destroy();
            }
            await candidatePaper.update({ last_activity_at: now });
            return { success: true, message: 'Answer cleared successfully.' };
        }

        // 7. Simplify saved fields (no evaluation, only specified columns)
        const assignedMarks = Number(paperQuestion.assigned_marks) || 0;

        const [answer, created] = await AssessmentCandidateAnswer.findOrCreate({
            where: {
                candidate_paper_id: candidatePaper.candidate_paper_id,
                paper_question_id: paperQuestionId
            },
            defaults: {
                answer_json: answerJson || null,
                answer_text: answerText || null,
                assigned_marks: assignedMarks,
                answered_at: now,
                visited: isVisited,
                mark_as_review: isMarkAsReview
            }
        });

        if (!created) {
            const updateFields = {
                answer_json: answerJson || null,
                answer_text: answerText || null,
                assigned_marks: assignedMarks,
                answered_at: now
            };
            if (visited !== undefined && visited !== null) {
                updateFields.visited = isVisited;
            }
            if (markAsReview !== undefined && markAsReview !== null) {
                updateFields.mark_as_review = isMarkAsReview;
            }
            await answer.update(updateFields);
        }

        // Update tracking section with the last saved answer_id and current_time
        if (paperQuestion.section_id) {
            const [answerSection] = await AssessmentCandidateAnswerSection.findOrCreate({
                where: {
                    candidate_paper_id: candidatePaper.candidate_paper_id,
                    section_id: paperQuestion.section_id
                },
                defaults: {
                    candidate_paper_id: candidatePaper.candidate_paper_id,
                    section_id: paperQuestion.section_id,
                    current_time: now,
                    is_blocked: 0,
                    answer_id: answer.answer_id,
                    time_consumed_seconds: 0
                }
            });

            let timeConsumed = answerSection.time_consumed_seconds || 0;
            if (answerSection.current_time !== null && answerSection.current_time !== undefined) {
                const startTime = new Date(answerSection.current_time);
                const elapsed = Math.max(0, Math.floor((now - startTime) / 1000));
                timeConsumed = (answerSection.time_consumed_seconds || 0) + elapsed;
            }

            await answerSection.update({
                answer_id: answer.answer_id,
                current_time: now,
                time_consumed_seconds: timeConsumed
            });
        }

        await candidatePaper.update({ last_activity_at: now });

        return { success: true, message: 'Answer saved successfully.' };
    }
}

module.exports = new CandidateAnswerService();
