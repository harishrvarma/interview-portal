'use strict';

const fs = require('fs');
const path = require('path');

const {
    AssessmentCandidate,
    Assessment,
    Candidate,
    CandidateCampus,
    Designation,
    College,
    CollegeCourse,
    CollegeCourseBranch,
    CandidateCategoryMap,
    Category,
    AssessmentCandidateStatus,
    AssessmentCollegeMap,
    FileStore,
    AssessmentPaper,
    QuestionPaper,
    AssessmentCandidatePaper,
    AssessmentCandidatePaperCapture,
    DifficultyStatus,
    sequelize
} = require('../models');
const coreService = require('./core');
const { ValidationError } = require('../utils/errors');
const { Op } = require('sequelize');

class AssessmentCandidateService {
    async getOptions() {
        const Helper = require('../helpers/data');
        const [
            assessmentOptions,
            collegeOptions,
            courseOptions,
            branchOptions,
            designationOptions,
            technologyOptions,
            statusOptions
        ] = await Promise.all([
            Helper.getColumnOptions('assessment_id'),
            Helper.getColumnOptions('mapped_college_id'),
            Helper.getColumnOptions('course_id'),
            Helper.getColumnOptions('branch_id'),
            Helper.getColumnOptions('designation_id'),
            Helper.getColumnOptions('category_id'),
            Helper.getColumnOptions('candidate_status_id')
        ]);

        return {
            assessmentOptions,
            collegeOptions,
            courseOptions,
            branchOptions,
            designationOptions,
            technologyOptions,
            statusOptions
        };
    }

    async getById(id) {
        const record = await AssessmentCandidate.findByPk(id, {
            include: [
                {
                    model: Assessment,
                    as: 'assessment',
                    attributes: ['assessment_id', 'title']
                },
                {
                    model: Candidate,
                    as: 'candidate',
                    include: [
                        {
                            model: CandidateCampus,
                            as: 'campusProfile',
                            include: [
                                { model: College, as: 'college', attributes: ['name'] },
                                { model: CollegeCourse, as: 'course', attributes: ['display_label'] },
                                { model: CollegeCourseBranch, as: 'branch', attributes: ['display_label'] },
                                { model: Designation, as: 'interestedDesignation', attributes: ['name'] }
                            ]
                        },
                        {
                            model: CandidateCategoryMap,
                            as: 'categoryMaps',
                            include: [
                                { model: Category, as: 'category', attributes: ['category_name'] }
                            ]
                        },
                        { model: FileStore, as: 'resume' },
                        { model: FileStore, as: 'profilePhoto' }
                    ]
                },
                {
                    model: AssessmentCandidateStatus,
                    as: 'status',
                    attributes: ['status_id', 'display_label']
                }
            ]
        });

        if (!record) return null;

        const raw = record.toJSON();
        return {
            assessment_candidate_id: raw.assessment_candidate_id,
            assessment_id: raw.assessment_id,
            assessment_title: raw.assessment?.title || '—',
            registration_number: raw.registration_number,
            status_id: raw.status_id,
            status_label: raw.status?.display_label || '—',
            // candidate details
            first_name: raw.candidate?.first_name || '',
            middle_name: raw.candidate?.middle_name || '',
            surname: raw.candidate?.surname || '',
            email: raw.candidate?.email || '',
            mobile_number: raw.candidate?.mobile_number || '',
            alternate_mobile_number: raw.candidate?.alternate_mobile_number || '',
            gender: raw.candidate?.gender || '',
            dob: raw.candidate?.dob || '',
            linkedin_url: raw.candidate?.linkedin_url || '',
            github_url: raw.candidate?.github_url || '',
            portfolio_url: raw.candidate?.portfolio_url || '',
            // files
            resume_path: raw.candidate?.resume?.file_path || null,
            resume_name: raw.candidate?.resume?.file_name || null,
            photo_path: raw.candidate?.profilePhoto?.file_path || null,
            photo_name: raw.candidate?.profilePhoto?.file_name || null,
            // campus profile details
            college_id: raw.candidate?.campusProfile?.college_id || '',
            college_name: raw.candidate?.campusProfile?.college?.name || '—',
            course_id: raw.candidate?.campusProfile?.course_id || '',
            course_name: raw.candidate?.campusProfile?.course?.display_label || '—',
            branch_id: raw.candidate?.campusProfile?.branch_id || '',
            branch_name: raw.candidate?.campusProfile?.branch?.display_label || '—',
            interested_designation_id: raw.candidate?.campusProfile?.interested_designation_id || '',
            designation_name: raw.candidate?.campusProfile?.interestedDesignation?.name || '—',

            graduation_year: raw.candidate?.campusProfile?.graduation_year || '',
            current_semester: raw.candidate?.campusProfile?.current_semester || '',
            current_backlog_count: raw.candidate?.campusProfile?.current_backlog_count ?? 0,
            cgpa_score: raw.candidate?.campusProfile?.cgpa_score || '',
            education_board: raw.candidate?.campusProfile?.education_board || '',
            ssc_percentage_percentile: raw.candidate?.campusProfile?.ssc_percentage_percentile || '',
            hsc_percentile: raw.candidate?.campusProfile?.hsc_percentile || '',
            hsc_percentage: raw.candidate?.campusProfile?.hsc_percentage || '',
            hsc_stream: raw.candidate?.campusProfile?.hsc_stream || '',
            physics_marks: raw.candidate?.campusProfile?.physics_marks || '',
            chemistry_marks: raw.candidate?.campusProfile?.chemistry_marks || '',
            maths_marks: raw.candidate?.campusProfile?.maths_marks || '',
            diploma_percentage: raw.candidate?.campusProfile?.diploma_percentage || '',
            jee_percentile: raw.candidate?.campusProfile?.jee_percentile || '',
            gujcet_percentile: raw.candidate?.campusProfile?.gujcet_percentile || '',

            // category maps
            category_ids: raw.candidate?.categoryMaps?.map(cm => cm.category_id) || [],
            technology_names: raw.candidate?.categoryMaps?.map(cm => cm.category?.category_name).filter(Boolean).join(', ') || '—'
        };
    }


    async updateStatus(ids, status) {
        const [targetStatus, draftStatus] = await Promise.all([
            AssessmentCandidateStatus.findByPk(status),
            AssessmentCandidateStatus.findOne({ where: { status_code: 'DRAFT' } })
        ]);

        if (targetStatus && draftStatus && targetStatus.status_code === 'ELIGIBLE') {
            const candidates = await AssessmentCandidate.findAll({
                where: { assessment_candidate_id: ids }
            });

            const eligibleIds = [];
            let skippedCount = 0;

            for (const c of candidates) {
                if (c.status_id === draftStatus.status_id) {
                    skippedCount++;
                } else {
                    eligibleIds.push(c.assessment_candidate_id);
                }
            }

            if (eligibleIds.length > 0) {
                await AssessmentCandidate.update({ status_id: status }, {
                    where: { assessment_candidate_id: eligibleIds }
                });
            }

            return {
                updated_count: eligibleIds.length,
                skipped_count: skippedCount
            };
        }

        await AssessmentCandidate.update({ status_id: status }, { where: { assessment_candidate_id: ids } });
        return {
            updated_count: ids.length,
            skipped_count: 0
        };
    }
    async get({ filters = {}, page = 1, limit = 10, sort_by = 'assessment_candidate_id', sort_dir = 'DESC' }) {
        const where = {};

        coreService.applyFilters(where, [
            { type: 'multiselect', column: 'assessment_candidate_id', value: filters.assessment_candidate_id || filters.id, cast: 'int' },
            { type: 'multiselect', column: 'assessment_id', value: filters.assessment_id, cast: 'int' },
            { type: 'text', column: 'registration_number', value: filters.registration_number },
            { type: 'multiselect', column: 'status_id', value: filters.status_id || filters.status, cast: 'int' },
            { type: 'multiselect', column: 'name', alias: 'candidate.campusProfile.college', value: filters.college },
            { type: 'multiselect', column: 'name', alias: 'candidate.campusProfile.interestedDesignation', value: filters.designation },
            { type: 'multiselect', column: 'category_name', alias: 'candidate.categoryMaps.category', value: filters.technology },
            { type: 'text', column: 'title', alias: 'candidatePapers.paper', value: filters.paper_names }
        ]);

        const configService = require('./config');
        const showArchived = await configService.getConfigByKey('show_archived_records');
        if (String(showArchived) === '0') {
            where['$assessment.is_archived$'] = 0;
        }

        if (filters.candidate_name) {
            where[Op.or] = [
                { '$candidate.first_name$': { [Op.like]: `%${filters.candidate_name}%` } },
                { '$candidate.surname$': { [Op.like]: `%${filters.candidate_name}%` } }
            ];
        }

        if (filters.candidate_email) {
            where['$candidate.email$'] = { [Op.like]: `%${filters.candidate_email}%` };
        }

        if (filters.candidate_mobile) {
            where['$candidate.mobile_number$'] = { [Op.like]: `%${filters.candidate_mobile}%` };
        }

        // Direct columns on AssessmentCandidate table
        const DIRECT_SORT_FIELDS = ['assessment_candidate_id', 'assessment_id', 'registration_number', 'status_id', 'created_at'];
        // Columns on candidate_campus (joined via candidate → campusProfile)
        const CAMPUS_SORT_FIELDS = ['cgpa_score', 'current_backlog_count', 'graduation_year', 'current_semester', 'ssc_percentage', 'hsc_percentage', 'diploma_percentage', 'jee_percentile', 'gujcet_percentile'];
        const ALLOWED_SORT_DIRS = ['ASC', 'DESC'];

        const orderDir = ALLOWED_SORT_DIRS.includes(sort_dir.toUpperCase()) ? sort_dir.toUpperCase() : 'DESC';

        // Build the order clause — campus fields need nested association path
        let orderClause;
        if (CAMPUS_SORT_FIELDS.includes(sort_by)) {
            orderClause = [{ model: Candidate, as: 'candidate' }, { model: CandidateCampus, as: 'campusProfile' }, sort_by, orderDir];
        } else {
            const orderBy = DIRECT_SORT_FIELDS.includes(sort_by) ? sort_by : 'assessment_candidate_id';
            orderClause = [orderBy, orderDir];
        }

        const offset = (page - 1) * limit;

        const { rows, count } = await AssessmentCandidate.findAndCountAll({
            where,
            distinct: true,
            include: [
                {
                    model: Assessment,
                    as: 'assessment',
                    attributes: ['assessment_id', 'title', 'is_archived']
                },
                {
                    model: Candidate,
                    as: 'candidate',
                    attributes: ['candidate_id', 'first_name', 'middle_name', 'surname', 'email', 'mobile_number'],
                    include: [
                        {
                            model: CandidateCampus,
                            as: 'campusProfile',
                            attributes: [
                                'college_id', 'course_id', 'branch_id', 'interested_designation_id',
                                'cgpa_score', 'current_backlog_count', 'graduation_year', 'current_semester',
                                'ssc_percentage', 'hsc_percentage', 'diploma_percentage',
                                'hsc_stream', 'jee_percentile', 'gujcet_percentile',
                                'physics_marks', 'chemistry_marks', 'maths_marks'
                            ],
                            include: [
                                {
                                    model: Designation,
                                    as: 'interestedDesignation',
                                    attributes: ['designation_id', 'name']
                                },
                                {
                                    model: College,
                                    as: 'college',
                                    attributes: ['college_id', 'name']
                                },
                                {
                                    model: CollegeCourse,
                                    as: 'course',
                                    attributes: ['course_id', 'display_label']
                                },
                                {
                                    model: CollegeCourseBranch,
                                    as: 'branch',
                                    attributes: ['branch_id', 'display_label']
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
                                    attributes: ['category_id', 'category_name']
                                }
                            ]
                        }
                    ]
                },
                {
                    model: AssessmentCandidateStatus,
                    as: 'status',
                    attributes: ['status_id', 'display_label', 'is_editable', 'is_selectable', 'is_deletable', 'bgcolor', 'description']
                },
                {
                    model: AssessmentCandidatePaper,
                    as: 'candidatePapers',
                    attributes: ['candidate_paper_id', 'paper_id'],
                    include: [{
                        model: QuestionPaper,
                        as: 'paper',
                        attributes: ['paper_id', 'title']
                    }]
                }
            ],
            subQuery: false, // Required for nested join columns in filters
            limit,
            offset,
            order: [orderClause]
        });

        const formattedRows = rows.map(row => {
            const raw = row.toJSON();

            // Format columns to match custom grid configs
            raw.id = raw.assessment_candidate_id;
            raw.assessment_title = raw.assessment?.title || '—';
            raw.assessment_is_archived = raw.assessment?.is_archived || 0;
            raw.college_name = raw.candidate?.campusProfile?.college?.name || '—';
            raw.candidate_name = `${raw.candidate?.first_name || ''} ${raw.candidate?.middle_name || ''} ${raw.candidate?.surname || ''}`.replace(/\s+/g, ' ').trim() || '—';
            raw.candidate_email = raw.candidate?.email || '—';
            raw.candidate_mobile = raw.candidate?.mobile_number || '—';
            raw.designation_name = raw.candidate?.campusProfile?.interestedDesignation?.name || '—';
            raw.technology_names = raw.candidate?.categoryMaps?.map(cm => cm.category?.category_name).filter(Boolean).join(', ') || '—';
            raw.status_label = raw.status?.display_label || '—';
            raw.status_bgcolor = raw.status?.bgcolor || null;
            raw.status_description = raw.status?.description || null;
            raw.is_editable = raw.status ? raw.status.is_editable : 1;
            raw.is_deletable = raw.status ? raw.status.is_deletable : 1;
            raw.paper_names = raw.candidatePapers?.map(cp => cp.paper?.title).filter(Boolean).join(', ') || '—';
            raw.assigned_papers_list = raw.candidatePapers?.map(cp => ({
                paper_id: cp.paper_id || cp.paper?.paper_id,
                title: cp.paper?.title
            })).filter(p => p.title) || [];
            // Campus profile academic fields
            const campus = raw.candidate?.campusProfile;
            raw.course_name = campus?.course?.display_label || '—';
            raw.branch_name = campus?.branch?.display_label || '—';
            raw.graduation_year = campus?.graduation_year ?? '—';
            raw.current_semester = campus?.current_semester ?? '—';
            raw.cgpa_score = campus?.cgpa_score ?? '—';
            raw.current_backlog_count = campus?.current_backlog_count ?? 0;
            raw.ssc_percentage = campus?.ssc_percentage ?? '—';
            raw.hsc_percentage = campus?.hsc_percentage ?? '—';
            raw.diploma_percentage = campus?.diploma_percentage ?? '—';
            raw.hsc_stream = campus?.hsc_stream || '—';
            raw.jee_percentile = campus?.jee_percentile ?? '—';
            raw.gujcet_percentile = campus?.gujcet_percentile ?? '—';
            raw.physics_marks = campus?.physics_marks ?? '—';
            raw.chemistry_marks = campus?.chemistry_marks ?? '—';
            raw.maths_marks = campus?.maths_marks ?? '—';

            return raw;
        });

        const options = await this.getOptions();

        return {
            grid_rows: formattedRows,
            assessmentOptions: options.assessmentOptions,
            statusOptions: options.statusOptions,
            show_archived_records: showArchived === '1' ? 1 : 0,
            pagination: {
                current_page: page,
                items_per_page: limit,
                total_items: count,
                total_pages: Math.ceil(count / limit)
            }
        };
    }
    async getMappedCollegeOptions() {
        const records = await AssessmentCandidate.findAll({
            include: [{
                model: Candidate,
                as: 'candidate',
                required: true,
                attributes: ['candidate_id'],
                include: [{
                    model: CandidateCampus,
                    as: 'campusProfile',
                    required: true,
                    attributes: ['campus_profile_id'],
                    include: [{
                        model: College,
                        as: 'college',
                        required: true,
                        attributes: ['name']
                    }]
                }]
            }],
            attributes: ['assessment_candidate_id']
        });

        const names = records
            .map(r => r.candidate?.campusProfile?.college?.name)
            .filter(name => name && name.trim() !== '');

        const uniqueNames = [...new Set(names)].sort();
        return uniqueNames.map(name => ({ label: name, value: name }));
    }

    async delete(id) {
        const candidate = await AssessmentCandidate.findByPk(id, {
            include: [{ model: AssessmentCandidateStatus, as: 'status' }]
        });
        if (!candidate) throw new ValidationError('Candidate not found.');

        if (candidate.status && candidate.status.is_deletable !== 1) {
            throw new ValidationError('Cannot delete participant because of their current status.');
        }

        await sequelize.transaction(async (t) => {
            // Get all candidate papers linked to this assessment candidate
            const candidatePapers = await AssessmentCandidatePaper.findAll({
                where: { assessment_candidate_id: id },
                transaction: t
            });

            for (const paper of candidatePapers) {
                const candidatePaperId = paper.candidate_paper_id;

                // 1. Delete all answers
                await sequelize.models.AssessmentCandidateAnswer.destroy({
                    where: { candidate_paper_id: candidatePaperId },
                    transaction: t
                });

                // 2. Delete all answer sections
                await sequelize.models.AssessmentCandidateAnswerSection.destroy({
                    where: { candidate_paper_id: candidatePaperId },
                    transaction: t
                });

                // 3. Delete all results
                await sequelize.models.AssessmentCandidateResult.destroy({
                    where: { candidate_paper_id: candidatePaperId },
                    transaction: t
                });

                // 4. Delete all violations & summaries
                await sequelize.models.AssessmentCandidateViolation.destroy({
                    where: { candidate_paper_id: candidatePaperId },
                    transaction: t
                });
                await sequelize.models.AssessmentCandidateViolationSummary.destroy({
                    where: { candidate_paper_id: candidatePaperId },
                    transaction: t
                });

                // Delete all photo captures via the common function
                const violationSummaryService = require('./assessmentCandidateViolationSummary');
                await violationSummaryService.deleteCapturedImages(candidatePaperId, { transaction: t });

                await paper.destroy({ transaction: t });
            }

            await candidate.destroy({ transaction: t });
        });
    }

    async getCandidatePapers(id) {
        const candidateRecord = await AssessmentCandidate.findByPk(id, {
            include: [
                { model: Assessment, as: 'assessment', attributes: ['assessment_id', 'title'] },
                { model: Candidate, as: 'candidate', attributes: ['first_name', 'surname'] }
            ]
        });
        if (!candidateRecord) throw new ValidationError('Candidate not found.');

        const assessmentId = candidateRecord.assessment_id;

        // Fetch all assessment papers for this drive
        const drivePapers = await AssessmentPaper.findAll({
            where: { assessment_id: assessmentId },
            include: [{
                model: QuestionPaper,
                as: 'paper',
                attributes: ['paper_id', 'title', 'total_marks', 'duration_minutes', 'difficulty_status_id'],
                include: [{
                    model: DifficultyStatus,
                    as: 'difficultyStatus',
                    attributes: ['difficulty_status_id', 'display_label', 'bgcolor']
                }]
            }]
        });

        // Fetch currently assigned candidate papers
        const assignedCandidatePapers = await AssessmentCandidatePaper.findAll({
            where: { assessment_candidate_id: id }
        });
        const assignedPaperMap = new Map(assignedCandidatePapers.map(cp => [cp.paper_id, cp.candidate_paper_id]));

        const papers = drivePapers.map(ap => {
            const paperObj = ap.paper ? ap.paper.toJSON() : {};
            const paperId = ap.paper_id;
            const isAssigned = assignedPaperMap.has(paperId);
            return {
                paper_id: paperId,
                assessment_paper_id: ap.assessment_paper_id,
                title: paperObj.title || 'Untitled Paper',
                total_marks: paperObj.total_marks || 0,
                duration_minutes: paperObj.duration_minutes || 0,
                difficulty_label: paperObj.difficultyStatus?.display_label || '—',
                difficulty_bgcolor: paperObj.difficultyStatus?.bgcolor || null,
                is_assigned: isAssigned,
                candidate_paper_id: assignedPaperMap.get(paperId) || null
            };
        });

        const candidateName = `${candidateRecord.candidate?.first_name || ''} ${candidateRecord.candidate?.surname || ''}`.trim() || 'Candidate';

        return {
            candidate: {
                id: candidateRecord.assessment_candidate_id,
                name: candidateName,
                assessment_id: assessmentId,
                assessment_title: candidateRecord.assessment?.title || 'Drive'
            },
            papers
        };
    }

    async manageCandidatePapers(id, { action, paper_ids = [] }) {
        if (!action || !['assign', 'unassign'].includes(action)) {
            throw new ValidationError('Action must be either "assign" or "unassign".');
        }
        if (!Array.isArray(paper_ids) || paper_ids.length === 0) {
            throw new ValidationError('Please select at least one paper.');
        }

        const candidateRecord = await AssessmentCandidate.findByPk(id);
        if (!candidateRecord) throw new ValidationError('Candidate not found.');

        const assessmentId = candidateRecord.assessment_id;
        const assessmentPaperService = require('./assessmentPaper');

        let successCount = 0;
        for (const paperId of paper_ids) {
            if (action === 'assign') {
                await assessmentPaperService.assignCandidates(assessmentId, paperId, [id]);
            } else if (action === 'unassign') {
                await assessmentPaperService.unassignCandidates(assessmentId, paperId, [id]);
            }
            successCount++;
        }

        const actionText = action === 'assign' ? 'assigned' : 'unassigned';
        return {
            success: true,
            message: `${successCount} paper(s) ${actionText} successfully.`
        };
    }
}

module.exports = new AssessmentCandidateService();
