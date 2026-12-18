'use strict';

const { Candidate } = require('../../models');

class CandidateService {
    async findByPk(id) {
        return await Candidate.findByPk(id);
    }

    async findOne(options) {
        return await Candidate.findOne(options);
    }

    async findByEmail(email) {
        return await Candidate.findOne({
            where: { email: email.trim().toLowerCase() }
        });
    }

    async findByDraftToken(token) {
        return await Candidate.findOne({
            where: { draft_token: token }
        });
    }

    async create(data) {
        return await Candidate.create(data);
    }

    async update(id, data) {
        return await Candidate.update(data, {
            where: { candidate_id: id }
        });
    }

    async findCandidateWithAssociations(draftToken, includes) {
        return await Candidate.findOne({
            where: { draft_token: draftToken },
            include: includes
        });
    }

    async getCandidateDrives(candidateId) {
        const {
            AssessmentCandidate,
            Assessment,
            AssessmentStatus,
            AssessmentCandidateStatus,
            AssessmentCandidatePaper,
            AssessmentPaper,
            QuestionPaper,
            AssessmentCandidatePaperStatus,
            AssessmentCandidatePaperRule,
            AssessmentService,
            AssessmentViolationRule,
            AssessmentViolationType,
            Candidate,
            CandidateCampus,
            Designation,
            CandidateCategoryMap,
            Category
        } = require('../../models');
        const { Op } = require('sequelize');

        const activeStatuses = await AssessmentStatus.findAll({
            where: {
                status_code: ['PUBLISHED', 'PAUSED', 'COMPLETED']
            },
            attributes: ['status_id']
        });
        const activeStatusIds = activeStatuses.map(s => s.status_id);

        const rules = await AssessmentCandidatePaperRule.findAll({
            where: { is_active: 1 }
        });

        const drives = await AssessmentCandidate.findAll({
            where: { candidate_id: candidateId },
            include: [
                {
                    model: Assessment,
                    as: 'assessment',
                    attributes: ['assessment_id', 'title', 'description', 'registration_url_key', 'assessment_status_id'],
                    required: true,
                    where: {
                        assessment_status_id: activeStatusIds
                    }
                },
                {
                    model: AssessmentCandidateStatus,
                    as: 'status',
                    attributes: ['status_id', 'status_code', 'display_label', 'allow_exam_entry']
                },
                {
                    model: AssessmentCandidatePaper,
                    as: 'candidatePapers',
                    include: [
                        {
                            model: AssessmentPaper,
                            as: 'assessmentPaper',
                            attributes: ['assessment_paper_id', 'url_key', 'exam_date', 'exam_start_time', 'exam_end_time', 'instructions']
                        },
                        {
                            model: QuestionPaper,
                            as: 'paper',
                            attributes: ['paper_id', 'title', 'duration_minutes']
                        },
                        {
                            model: AssessmentCandidatePaperStatus,
                            as: 'paperStatus',
                            attributes: ['status_id', 'status_code', 'display_label']
                        }
                    ]
                },
                {
                    model: Candidate,
                    as: 'candidate',
                    attributes: ['candidate_id'],
                    include: [
                        {
                            model: CandidateCampus,
                            as: 'campusProfile',
                            attributes: ['interested_designation_id'],
                            include: [
                                {
                                    model: Designation,
                                    as: 'interestedDesignation',
                                    attributes: ['name']
                                }
                            ]
                        },
                        {
                            model: CandidateCategoryMap,
                            as: 'categoryMaps',
                            attributes: ['category_id'],
                            include: [
                                {
                                    model: Category,
                                    as: 'category',
                                    attributes: ['category_name']
                                }
                            ]
                        }
                    ]
                }
            ],
            order: [['registered_at', 'DESC']]
        });

        const getDynamicStatus = (candidateStartAt, candidateEndAt) => {
            if (!candidateStartAt || !candidateEndAt) {
                return "Not scheduled";
            }
            const now = new Date();
            const start = new Date(candidateStartAt);
            const end = new Date(candidateEndAt);
            if (start > now) {
                return "Scheduled";
            } else if (end < now) {
                return "Closed";
            } else {
                return "Live";
            }
        };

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

        const assessmentIds = drives.map(d => d.assessment_id).filter(Boolean);


        // Fetch active rules mapped to WEBCAM_MONITORING for the assessments or default/global
        const webcamRules = assessmentIds.length > 0 ? await AssessmentViolationRule.findAll({
            where: {
                [Op.or]: [
                    { assessment_id: { [Op.in]: assessmentIds } },
                    { assessment_id: null }
                ]
            },
            include: [{
                model: AssessmentViolationType,
                as: 'violationType',
                where: { is_active: 1 },
                required: true,
                include: [{
                    model: AssessmentService,
                    as: 'services',
                    where: { service_code: 'WEBCAM_MONITORING', is_active: 1 },
                    required: true
                }]
            }],
            raw: true
        }) : [];

        const configService = require('../config');
        const defaultInstructions = await configService.getConfigByKey('instructions') || '';

        const mappedDrives = [];
        for (const drive of drives) {
            const json = drive.toJSON();

            const designation = json.candidate?.campusProfile?.interestedDesignation?.name || null;
            const technologies = (json.candidate?.categoryMaps || [])
                .map(m => m.category?.category_name)
                .filter(Boolean);

            json.applied_designation = designation;
            json.applied_technologies = technologies;

            // Check if specific rules exist for this assessment
            const specificWebcamRules = webcamRules.filter(r => r.assessment_id === drive.assessment_id);
            const specificRulesCount = webcamRules.filter(r => r.assessment_id === drive.assessment_id).length;

            let camera_required = false;
            if (specificRulesCount > 0) {
                // If assessment-specific rules exist, camera is required if at least one webcam rule is defined
                camera_required = specificWebcamRules.length > 0;
            } else {
                // Otherwise check if default/global webcam rules are defined
                camera_required = webcamRules.some(r => r.assessment_id === null);
            }

            if (json.assessment) {
                json.assessment.camera_required = camera_required;
            }

            if (json.candidatePapers) {
                json.candidatePapers = json.candidatePapers.map(cp => {
                    const startAtVal = cp.candidate_start_at ? cp.candidate_start_at : ((cp.assessmentPaper?.exam_date && cp.assessmentPaper?.exam_start_time) ? new Date(`${cp.assessmentPaper.exam_date}T${cp.assessmentPaper.exam_start_time}`) : null);
                    const endAtVal = cp.candidate_end_at ? cp.candidate_end_at : ((cp.assessmentPaper?.exam_date && cp.assessmentPaper?.exam_end_time) ? new Date(`${cp.assessmentPaper.exam_date}T${cp.assessmentPaper.exam_end_time}`) : null);

                    const startStr = startAtVal ? new Date(startAtVal).toISOString() : null;
                    const endStr = endAtVal ? new Date(endAtVal).toISOString() : null;
                    const statusLabel = getDynamicStatus(startAtVal, endAtVal);

                    if (cp.assessmentPaper) {
                        const ap = cp.assessmentPaper;
                        ap.exam_start_at = startStr;
                        ap.exam_end_at = endStr;
                        if (!ap.instructions || ap.instructions.trim() === '') {
                            ap.instructions = defaultInstructions;
                        }
                        ap.status = {
                            status_id: statusLabel === 'Live' ? 2 : (statusLabel === 'Scheduled' ? 1 : 3),
                            status_code: statusLabel.toUpperCase().replace(' ', '_'),
                            display_label: statusLabel,
                            allow_candidate_entry: statusLabel === 'Live' ? 1 : 0
                        };
                    }

                    const timeframeCode = getTimeframeCode(startAtVal, endAtVal);
                    let matchedRule = rules.find(r =>
                        r.paper_timeframe_code === timeframeCode &&
                        r.candidate_paper_status_id === cp.status_id &&
                        r.assessment_status_id === drive.assessment.assessment_status_id
                    );
                    if (!matchedRule) {
                        matchedRule = rules.find(r =>
                            r.candidate_paper_status_id === cp.status_id &&
                            r.assessment_status_id === drive.assessment.assessment_status_id
                        );
                    }
                    if (matchedRule) {
                        let displaySubMessage = matchedRule.display_sub_message || '';
                        if (startStr) {
                            displaySubMessage = displaySubMessage.replace('[start_at]', new Date(startStr).toLocaleString());
                        }
                        if (cp.paper && cp.paper.duration_minutes) {
                            displaySubMessage = displaySubMessage.replace('[X]', cp.paper.duration_minutes);
                        }

                        const liveRule = rules.find(r =>
                            r.paper_timeframe_code === 'CURRENT' &&
                            r.candidate_paper_status_id === cp.status_id &&
                            r.assessment_status_id === drive.assessment.assessment_status_id
                        );
                        const canEnterWhenLive = liveRule ? (liveRule.allow_entry === 1) : false;

                        cp.rule = {
                            allow_entry: matchedRule.allow_entry,
                            can_modify_answers: matchedRule.can_modify_answers,
                            can_view_countdown: canEnterWhenLive,
                            ui_severity_code: matchedRule.ui_severity_code,
                            display_title: matchedRule.display_title,
                            display_sub_message: displaySubMessage,
                            paper_timeframe_code: timeframeCode
                        };
                    } else {
                        cp.rule = null;
                    }
                    return cp;
                });
            }
            mappedDrives.push(json);
        }

        return mappedDrives;
    }
}

module.exports = new CandidateService();

