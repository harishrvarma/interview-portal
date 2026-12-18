'use strict';

const {
    Assessment,
    AssessmentTemplate,
    AssessmentStatus,
    AssessmentPaper,
    AssessmentCandidate,
    AssessmentCandidateStatus,
    AssessmentCollegeMap,
    College,
    AssessmentStatusRule,
    Admin,
    QuestionPaper,
    Question
} = require('../models');
const { Op } = require('sequelize');
const assessmentPaperService = require('./assessmentPaper');

class DashboardService {
    async getDashboardStatsAndDrives() {
        // 1. Fetch all non-archived assessments
        const assessments = await Assessment.findAll({
            where: { is_archived: 0 },
            attributes: {
                include: [
                    [
                        Assessment.sequelize.literal(`(
                            SELECT COUNT(*)
                            FROM assessment_paper AS ap
                            WHERE ap.assessment_id = Assessment.assessment_id
                        )`),
                        'assigned_papers_count'
                    ],
                    [
                        Assessment.sequelize.literal(`(
                            SELECT COUNT(*)
                            FROM assessment_candidate AS ac
                            WHERE ac.assessment_id = Assessment.assessment_id AND ac.status_id = 2
                        )`),
                        'registered_candidates_count'
                    ],
                    [
                        Assessment.sequelize.literal(`(
                            SELECT COUNT(*)
                            FROM assessment_candidate AS ac
                            WHERE ac.assessment_id = Assessment.assessment_id AND ac.status_id = 1
                        )`),
                        'draft_candidates_count'
                    ]
                ]
            },
            include: [
                { model: AssessmentTemplate, as: 'template', attributes: ['template_id', 'title'] },
                { model: AssessmentStatus, as: 'status', attributes: ['status_id', 'display_label', 'is_editable'] },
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
            order: [['created_at', 'DESC']]
        });

        // 2. Fetch all status rules
        const rules = await AssessmentStatusRule.findAll({ raw: true });

        const matchRule = (assessmentStatusId, assessmentTf, paperTf) => {
            const matched = rules.find(r => 
                Number(r.assessment_status_id) === Number(assessmentStatusId) &&
                r.assessment_timeframe === assessmentTf && 
                r.paper_timeframe === paperTf
            );
            return matched || { display_label: '—', status_code: null, bgcolor: null, assessment_timeframe: null, description: null };
        };

        // 2a. Fetch candidate status-wise counts grouped by assessment_id
        const candidateStatusCounts = await AssessmentCandidate.findAll({
            attributes: [
                'assessment_id',
                'status_id',
                [AssessmentCandidate.sequelize.fn('COUNT', '*'), 'count']
            ],
            group: ['assessment_id', 'status_id'],
            raw: true
        });

        // 2b. Fetch candidate status display labels
        const candidateStatuses = await AssessmentCandidateStatus.findAll({
            attributes: ['status_id', 'display_label', 'status_code', 'bgcolor'],
            raw: true
        });

        // 2c. Fetch detailed assessment papers for each assessment
        const detailedPapers = await AssessmentPaper.findAll({
            where: {
                assessment_id: {
                    [Op.in]: assessments.map(a => a.assessment_id)
                }
            },
            include: [
                {
                    model: QuestionPaper,
                    as: 'paper',
                    attributes: ['title', 'duration_minutes']
                }
            ],
            attributes: [
                'assessment_paper_id',
                'assessment_id',
                'paper_id',
                'exam_date',
                'exam_start_time',
                'exam_end_time',
                'is_active',
                [
                    AssessmentPaper.sequelize.literal(`(
                        SELECT COUNT(*)
                        FROM assessment_candidate_paper AS acp
                        WHERE acp.assessment_paper_id = AssessmentPaper.assessment_paper_id
                    )`),
                    'assigned_candidates_count'
                ]
            ]
        });

        // 3. Process each assessment
        const formattedDrives = assessments.map(row => {
            const raw = row.toJSON();
            raw.id = raw.assessment_id;
            raw.template = raw.template?.title || '';
            raw.assessment_status = raw.status?.display_label || '';
            raw.is_editable = raw.status ? raw.status.is_editable : 1;
            raw.college = (raw.collegeMaps || [])
                .map(cm => cm.college?.name)
                .filter(Boolean)
                .join(', ') || '—';
            raw.assigned_papers = raw.assigned_papers_count != null ? Number(raw.assigned_papers_count) : 0;
            raw.registered_candidates = raw.registered_candidates_count != null ? Number(raw.registered_candidates_count) : 0;
            raw.draft_candidates = raw.draft_candidates_count != null ? Number(raw.draft_candidates_count) : 0;

            // Candidates Status Breakdown
            const driveCandidateCounts = candidateStatusCounts.filter(c => c.assessment_id === raw.assessment_id);
            const totalCandidatesCount = driveCandidateCounts.reduce((sum, item) => sum + Number(item.count), 0);
            
            const candidateStatusBreakdown = candidateStatuses.map(status => {
                const matched = driveCandidateCounts.find(c => Number(c.status_id) === Number(status.status_id));
                return {
                    status_id: status.status_id,
                    display_label: status.display_label,
                    status_code: status.status_code,
                    bgcolor: status.bgcolor,
                    count: matched ? Number(matched.count) : 0
                };
            });

            // Papers Details and Status Breakdown
            const drivePapers = detailedPapers.filter(p => p.assessment_id === raw.assessment_id);
            
            const formattedPapers = drivePapers.map(p => {
                const pJson = p.toJSON();
                const statusInfo = assessmentPaperService.getDynamicStatusInfo(pJson.exam_date, pJson.exam_start_time, pJson.exam_end_time);
                return {
                    assessment_paper_id: pJson.assessment_paper_id,
                    paper_id: pJson.paper_id,
                    title: pJson.paper?.title || '—',
                    exam_date: pJson.exam_date,
                    exam_start_time: pJson.exam_start_time,
                    exam_end_time: pJson.exam_end_time,
                    is_active: pJson.is_active,
                    status: statusInfo.display_label,
                    status_key: statusInfo.status_key,
                    status_bgcolor: statusInfo.bgcolor,
                    status_description: statusInfo.description,
                    assigned_candidates_count: Number(pJson.assigned_candidates_count) || 0
                };
            });

            // Sort papers:
            // 1. is_active (Yes / 1 first, No / 0 at last)
            // 2. Status order: [live, scheduled, Not scheduled, closed]
            // 3. Descending order on paper schedule/period
            const statusOrder = {
                'live': 1,
                'scheduled': 2,
                'Not scheduled': 3,
                'closed': 4
            };
            formattedPapers.sort((a, b) => {
                // Primary: Active papers first (is_active === 1 before 0)
                const activeA = a.is_active === 1 ? 1 : 0;
                const activeB = b.is_active === 1 ? 1 : 0;
                if (activeA !== activeB) {
                    return activeB - activeA;
                }

                // Secondary: Status precedence
                const sA = statusOrder[a.status_key || a.status] || 9;
                const sB = statusOrder[b.status_key || b.status] || 9;
                if (sA !== sB) {
                    return sA - sB;
                }

                // Tertiary: Descending order on paper schedule/period (exam_date & start time)
                const getScheduleTime = (p) => {
                    if (!p.exam_date) return 0;
                    const timeStr = p.exam_start_time ? `${p.exam_date}T${p.exam_start_time}` : `${p.exam_date}T00:00:00`;
                    const t = new Date(timeStr).getTime();
                    return isNaN(t) ? 0 : t;
                };

                const timeA = getScheduleTime(a);
                const timeB = getScheduleTime(b);
                return timeB - timeA;
            });

            // Count papers by status for tooltip
            const paperStatusCounts = {
                'live': 0,
                'scheduled': 0,
                'Not scheduled': 0,
                'closed': 0
            };
            formattedPapers.forEach(p => {
                const statusKey = p.status;
                if (paperStatusCounts[statusKey] !== undefined) {
                    paperStatusCounts[statusKey]++;
                }
            });

            raw.total_candidates_count = totalCandidatesCount;
            raw.candidate_status_breakdown = candidateStatusBreakdown;
            raw.detailed_papers = formattedPapers;
            raw.paper_status_counts = paperStatusCounts;

            // --- Compute Registration / Assessment Timeframe ---
            let assessmentTf = null;
            if (raw.registration_required === 1 && raw.registration_start_at && raw.registration_end_at) {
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
                const paperTimeframes = raw.papers.map(p => {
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
            // Capture timeframe from matched rule or fall back to assessmentTf / paperTf
            raw.assessment_timeframe = (matchedRule && matchedRule.assessment_timeframe) ? matchedRule.assessment_timeframe : assessmentTf;
            raw.paper_timeframe = (matchedRule && matchedRule.paper_timeframe) ? matchedRule.paper_timeframe : paperTf;

            return raw;
        });

        // Filter out drives with drive_status / status 'draft'
        const nonDraftDrives = formattedDrives.filter(d => {
            const statusCode = (d.status?.status_code || d.drive_status_rule_code || '').toLowerCase();
            const statusLabel = (d.status?.display_label || d.drive_status_rule || '').toLowerCase();
            if (d.assessment_status_id === 1 || statusCode === 'draft' || statusLabel === 'draft') {
                return false;
            }
            return true;
        });

        // 4. Sort drives based on:
        // 1) assessment_status_rule.assessment_timeframe [PRESENT, FUTURE, PAST, null]
        // 2) assessment_status_rule.paper_timeframe [PRESENT, FUTURE, PAST, null]
        // 3) Descending drive registration period
        const timeframeWeights = {
            'PRESENT': 1,
            'FUTURE': 2,
            'PAST': 3
        };

        const getTimeframeWeight = (tf) => {
            if (!tf) return 4;
            const key = String(tf).trim().toUpperCase();
            return timeframeWeights[key] || 4;
        };

        const getRegStartTime = (d) => {
            if (d.registration_start_at) {
                const t = new Date(d.registration_start_at).getTime();
                if (!isNaN(t)) return t;
            }
            return 0;
        };

        const getRegEndTime = (d) => {
            if (d.registration_end_at) {
                const t = new Date(d.registration_end_at).getTime();
                if (!isNaN(t)) return t;
            }
            return 0;
        };

        nonDraftDrives.sort((a, b) => {
            // Priority 1: assessment_timeframe [PRESENT, FUTURE, PAST, null]
            const wA_assess = getTimeframeWeight(a.assessment_timeframe);
            const wB_assess = getTimeframeWeight(b.assessment_timeframe);
            if (wA_assess !== wB_assess) {
                return wA_assess - wB_assess;
            }

            // Priority 2: paper_timeframe [PRESENT, FUTURE, PAST, null]
            const wA_paper = getTimeframeWeight(a.paper_timeframe);
            const wB_paper = getTimeframeWeight(b.paper_timeframe);
            if (wA_paper !== wB_paper) {
                return wA_paper - wB_paper;
            }

            // Priority 3: Descending drive registration period
            const regStartA = getRegStartTime(a);
            const regStartB = getRegStartTime(b);
            if (regStartA !== regStartB) {
                return regStartB - regStartA;
            }

            const regEndA = getRegEndTime(a);
            const regEndB = getRegEndTime(b);
            if (regEndA !== regEndB) {
                return regEndB - regEndA;
            }

            // Fallback: created_at desc (newest created first)
            const dateA = new Date(a.created_at || 0).getTime();
            const dateB = new Date(b.created_at || 0).getTime();
            return dateB - dateA;
        });

        // 5. Fetch system stats
        const [
            totalAdmins,
            totalColleges,
            totalPapers,
            totalQuestions
        ] = await Promise.all([
            Admin.count(),
            College.count(),
            QuestionPaper.count({ where: { is_archived: 0 } }),
            Question.count({ where: { is_archived: 0 } })
        ]);

        // 6. Compute timeframe specific counts
        let ongoingDrives = 0;
        let upcomingDrives = 0;
        let completedDrives = 0;
        let draftOrPausedDrives = 0;

        formattedDrives.forEach(d => {
            const tf = d.assessment_timeframe;
            if (tf === 'PRESENT') ongoingDrives++;
            else if (tf === 'FUTURE') upcomingDrives++;
            else if (tf === 'PAST') completedDrives++;
            else draftOrPausedDrives++;
        });

        return {
            stats: {
                totalDrives: formattedDrives.length,
                ongoingDrives,
                upcomingDrives,
                completedDrives,
                draftOrPausedDrives,
                totalAdmins,
                totalColleges,
                totalPapers,
                totalQuestions
            },
            drives: nonDraftDrives
        };
    }
}

module.exports = new DashboardService();
