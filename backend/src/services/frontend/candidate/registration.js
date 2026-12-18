'use strict';

const { 
    Assessment, 
    AssessmentCollegeMap, 
    College, 
    CandidateType, 
    AssessmentDesignationMap,
    Designation,
    CollegeCourse,
    CollegeCourseBranch,
    CollegeCourseBranchMap,
    AssessmentCourseMap,
    AssessmentBranchMap,
    AssessmentCategoryMap,
    Category,
    CandidateCampus,
    FileStore,
    CandidateCategoryMap,
    AssessmentStatus
} = require('../../../models');
const fs = require('fs');
const path = require('path');
const candidateStatusService = require('./status');
const acCandidateService = require('../assessment/candidate');
const candidateService = require('../candidate');
const candidateCampusService = require('./campus');
const candidateCategoryMapService = require('./category/candidateCategoryMap');
const fileStoreService = require('../file/store');


class RegistrationService {
    async getAssessmentByUrlKey(urlKey) {
        return await Assessment.findOne({
            where: { registration_url_key: urlKey },
            include: [
                {
                    model: AssessmentCollegeMap,
                    as: 'collegeMaps',
                    include: [{ model: College, as: 'college' }]
                },
                {
                    model: AssessmentStatus,
                    as: 'status',
                    attributes: ['status_code', 'display_label']
                }
            ]
        });
    }

    async getCollegesByAssessment(urlKey) {
        const assessment = await this.getAssessmentByUrlKey(urlKey);
        if (!assessment) return [];

        const maps = await AssessmentCollegeMap.findAll({
            where: { assessment_id: assessment.assessment_id },
            include: [{
                model: College,
                as: 'college',
                where: { is_active: 1 }
            }]
        });

        return maps.map(m => m.college);
    }

    async getAcademicOptions(urlKey) {
        const assessment = await this.getAssessmentByUrlKey(urlKey);
        if (!assessment) return null;

        // Fetch colleges
        const collegeMaps = await AssessmentCollegeMap.findAll({
            where: { assessment_id: assessment.assessment_id },
            include: [{
                model: College,
                as: 'college',
                where: { is_active: 1 }
            }]
        });
        const colleges = collegeMaps.map(m => m.college);

        // Fetch designations
        const designationMaps = await AssessmentDesignationMap.findAll({
            where: { assessment_id: assessment.assessment_id },
            include: [{
                model: Designation,
                as: 'designation'
            }]
        });
        const designations = designationMaps.map(m => m.designation);

        // Fetch active courses and branches mapped to the assessment's mapped college and allowed by assessment
        let courses = [];
        let branches = [];
        let courseBranchMaps = [];

        if (colleges.length > 0) {
            const collegeId = colleges[0].college_id;

            const allowedCourseMaps = await AssessmentCourseMap.findAll({
                where: { assessment_id: assessment.assessment_id }
            });
            const allowedBranchMaps = await AssessmentBranchMap.findAll({
                where: { assessment_id: assessment.assessment_id }
            });

            const allowedCourseIds = allowedCourseMaps.map(m => m.course_id);
            const allowedBranchIds = allowedBranchMaps.map(m => m.branch_id);

            const maps = await CollegeCourseBranchMap.findAll({
                where: { 
                    college_id: collegeId, 
                    is_active: 1,
                    course_id: allowedCourseIds,
                    branch_id: allowedBranchIds
                },
                include: [
                    {
                        model: CollegeCourse,
                        as: 'course',
                        where: { is_active: 1 }
                    },
                    {
                        model: CollegeCourseBranch,
                        as: 'branch',
                        where: { is_active: 1 }
                    }
                ]
            });

            const coursesMap = new Map();
            const branchesMap = new Map();

            maps.forEach(m => {
                if (m.course) {
                    coursesMap.set(m.course.course_id, m.course);
                }
                if (m.branch) {
                    branchesMap.set(m.branch.branch_id, m.branch);
                }
            });

            courses = Array.from(coursesMap.values()).sort((a, b) => a.display_label.localeCompare(b.display_label));
            branches = Array.from(branchesMap.values()).sort((a, b) => a.display_label.localeCompare(b.display_label));
            courseBranchMaps = maps.map(m => ({
                course_id: m.course_id,
                branch_id: m.branch_id
            }));
        }

        // Fetch active categories mapped to this assessment with 2-level hierarchical structure (optgroups)
        const allCategories = await Category.findAll({
            where: { is_active: 1 },
            raw: true
        });
        const catMap = new Map(allCategories.map(c => [c.category_id, c]));

        const categoryMaps = await AssessmentCategoryMap.findAll({
            where: { assessment_id: assessment.assessment_id },
            include: [{
                model: Category,
                as: 'category',
                where: { is_active: 1 }
            }]
        });

        const groupsMap = new Map();
        const standaloneCategories = [];
        const categories = [];

        for (const m of categoryMaps) {
            const c = m.category ? m.category.toJSON() : {};
            if (!c.category_id) continue;

            const pathIdList = c.path_ids ? c.path_ids.split('/').map(v => parseInt(v, 10)).filter(Boolean) : [c.category_id];

            if (pathIdList.length >= 2) {
                const parentId = pathIdList[pathIdList.length - 2];
                const parentCat = catMap.get(parentId);
                const parentName = parentCat ? parentCat.category_name : 'General';
                const leafName = c.category_name;

                if (!groupsMap.has(parentName)) {
                    groupsMap.set(parentName, []);
                }
                groupsMap.get(parentName).push({
                    value: String(c.category_id),
                    label: leafName
                });

                categories.push({
                    ...c,
                    parent_category_name: parentName,
                    leaf_category_name: leafName,
                    category_name: `${parentName} / ${leafName}`,
                    display_label: `${parentName} / ${leafName}`
                });
            } else {
                standaloneCategories.push({
                    value: String(c.category_id),
                    label: c.category_name
                });
                categories.push({
                    ...c,
                    parent_category_name: 'General',
                    leaf_category_name: c.category_name,
                    category_name: c.category_name,
                    display_label: c.category_name
                });
            }
        }

        const categoryGroups = [];
        for (const [groupLabel, options] of groupsMap.entries()) {
            categoryGroups.push({
                label: groupLabel,
                options
            });
        }
        if (standaloneCategories.length > 0) {
            categoryGroups.push({
                label: 'General',
                options: standaloneCategories
            });
        }

        return {
            colleges,
            designations,
            courses,
            branches,
            courseBranchMaps,
            categories,
            categoryGroups
        };
    }

    async getDesignationsByAssessment(urlKey) {
        const assessment = await this.getAssessmentByUrlKey(urlKey);
        if (!assessment) return [];

        const maps = await AssessmentDesignationMap.findAll({
            where: { assessment_id: assessment.assessment_id },
            include: [{
                model: Designation,
                as: 'designation'
            }]
        });

        return maps.map(m => m.designation);
    }

    async findCandidateByEmail(email) {
        return await candidateService.findByEmail(email);
    }

    async savePersonalCandidate({ 
        candidate_id,
        draft_token,
        assessment_id, 
        first_name, 
        middle_name, 
        surname, 
        email, 
        mobile_number, 
        alternate_mobile_number,
        dob, 
        gender, 
        confirm_update 
    }) {
        const assessment = await Assessment.findByPk(assessment_id);
        if (!assessment) {
            throw new Error('Assessment not found');
        }

        const { Op } = require('sequelize');
        const emailClean = email.trim().toLowerCase();
        
        let candidate = null;
        if (candidate_id) {
            candidate = await candidateService.findByPk(candidate_id);
        }

        // If candidate not found by ID but draft_token is provided, find by draft_token
        if (!candidate && draft_token) {
            candidate = await candidateService.findOne({
                where: { draft_token: draft_token }
            });
        }

        // Check if email is already taken by a different candidate
        const otherQuery = { email: emailClean };
        if (candidate) {
            otherQuery.candidate_id = { [Op.ne]: candidate.candidate_id };
        }

        const otherCandidate = await candidateService.findOne({ where: otherQuery });
        if (otherCandidate) {
            return { success: false, code: 'EMAIL_EXISTS' };
        }

        // Get or create Campus candidate type
        let campusType = await CandidateType.findOne({ where: { candidate_type_code: 'CAMPUS' } });
        if (!campusType) {
            campusType = await CandidateType.create({
                candidate_type_code: 'CAMPUS',
                candidate_type_name: 'Campus Candidate',
                description: 'Recruited from campus drives',
                is_active: 1
            });
        }

        const crypto = require('crypto');
        let token = candidate ? candidate.draft_token : null;
        if (!token) {
            const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
            token = '';
            const bytes = crypto.randomBytes(32);
            for (let i = 0; i < 32; i++) {
                token += chars[bytes[i] % chars.length];
            }
        }

        const Helper = require('../../../helpers/data');
        const encryptedPassword = await Helper.encryptValue(token);

        const draftStatusId = await candidateStatusService.getStatusId('DRAFT') || 1;
        const newStatusId = candidate ? candidate.candidate_status_id : draftStatusId;

        if (candidate) {
            // Update existing candidate
            const updatePayload = {
                first_name: first_name.trim(),
                middle_name: middle_name ? middle_name.trim() : '',
                surname: surname.trim(),
                mobile_number: mobile_number.trim(),
                alternate_mobile_number: alternate_mobile_number ? alternate_mobile_number.trim() : null,
                dob: dob,
                gender: gender,
                status: 0,
                candidate_status_id: newStatusId
            };
            if (!candidate.draft_token) {
                updatePayload.draft_token = token;
            }
            if (!candidate.password) {
                updatePayload.password = encryptedPassword;
            }
            await candidateService.update(candidate.candidate_id, updatePayload);
        } else {
            // Create new candidate
            candidate = await candidateService.create({
                candidate_type_id: campusType.candidate_type_id,
                first_name: first_name.trim(),
                middle_name: middle_name ? middle_name.trim() : '',
                surname: surname.trim(),
                email: emailClean,
                mobile_number: mobile_number.trim(),
                alternate_mobile_number: alternate_mobile_number ? alternate_mobile_number.trim() : null,
                dob: dob,
                gender: gender,
                status: 0,
                registration_source: 'CAMPUS_DRIVE',
                candidate_status_id: draftStatusId,
                draft_token: token,
                password: encryptedPassword
            });
        }

        // Ensure AssessmentCandidate mapping exists (creates with DRAFT status if new)
        const mapping = await acCandidateService.ensureMapping({
            assessment_id: assessment_id,
            candidate_id: candidate.candidate_id,
            created_by_id: assessment.created_by_id || 1,
            registration_source: 'CAMPUS_DRIVE',
            status_code: 'DRAFT'
        });

        return {
            success: true,
            candidate_id: candidate.candidate_id,
            draft_token: token,
            registration_number: mapping ? mapping.registration_number : null
        };
    }

    async saveAcademicCandidate(data) {
        const {
            candidate_id,
            college_id,
            course_id,
            branch_id,
            graduation_year,
            current_semester,
            current_backlog_count,
            cgpa_score,
            education_board,
            ssc_percentage_percentile,
            education_track,
            diploma_percentage,
            hsc_stream,
            hsc_percentile,
            hsc_percentage,
            physics_marks,
            chemistry_marks,
            maths_marks,
            interested_designation_id,
            category_id,
            jee_percentile,
            gujcet_percentile
        } = data;

        // Apply track and board clean-ups
        let finalDiplomaPercent = null;
        let finalHscStream = null;
        let finalHscPercent = null;
        let finalHscPercentage = null;
        let finalPhysics = null;
        let finalChemistry = null;
        let finalMaths = null;
        let finalEducationBoard = null;

        if (education_track === 'Diploma') {
            finalDiplomaPercent = diploma_percentage;
        } else if (education_track === 'HSC') {
            finalEducationBoard = education_board;
            finalHscStream = hsc_stream;
            if (education_board === 'GSEB') {
                finalHscPercent = hsc_percentile;
            } else if (education_board === 'CBSE') {
                finalHscPercentage = hsc_percentage;
            }
            if (hsc_stream === 'Science') {
                finalPhysics = (physics_marks !== undefined && physics_marks !== null && physics_marks !== '') ? Math.round(Number(physics_marks)) : null;
                finalChemistry = (chemistry_marks !== undefined && chemistry_marks !== null && chemistry_marks !== '') ? Math.round(Number(chemistry_marks)) : null;
                finalMaths = (maths_marks !== undefined && maths_marks !== null && maths_marks !== '') ? Math.round(Number(maths_marks)) : null;
            }
        }

        let campusProfile = await candidateCampusService.findByPk(candidate_id);

        const profileData = {
            college_id,
            course_id,
            branch_id,
            graduation_year,
            current_semester: current_semester || null,
            current_backlog_count: current_backlog_count || 0,
            cgpa_score,
            education_board: finalEducationBoard,
            ssc_percentile: null,
            ssc_percentage: null,
            ssc_percentage_percentile: ssc_percentage_percentile || null,
            hsc_percentile: finalHscPercent,
            hsc_percentage: finalHscPercentage,
            hsc_stream: finalHscStream,
            physics_marks: finalPhysics,
            chemistry_marks: finalChemistry,
            maths_marks: finalMaths,
            diploma_percentage: finalDiplomaPercent,
            jee_percentile: (jee_percentile !== undefined && jee_percentile !== '') ? jee_percentile : null,
            gujcet_percentile: (gujcet_percentile !== undefined && gujcet_percentile !== '') ? gujcet_percentile : null,
            interested_designation_id: interested_designation_id || null
        };

        if (campusProfile) {
            await candidateCampusService.update(candidate_id, profileData);
        } else {
            await candidateCampusService.create({
                candidate_id,
                ...profileData
            });
        }

        // Save CandidateCategoryMap entries for all selected child category IDs
        let rawCategories = data.category_ids;
        if (typeof rawCategories === 'string' && rawCategories.trim().startsWith('[')) {
            try {
                rawCategories = JSON.parse(rawCategories);
            } catch (e) {}
        }

        if (rawCategories === undefined || rawCategories === null || (Array.isArray(rawCategories) && rawCategories.length === 0)) {
            rawCategories = data.category_id;
        }

        let categoryIdList = [];
        if (Array.isArray(rawCategories)) {
            categoryIdList = rawCategories.map(v => parseInt(v, 10)).filter(v => !isNaN(v));
        } else if (typeof rawCategories === 'string' && rawCategories.trim()) {
            categoryIdList = rawCategories.split(',').map(v => parseInt(v.trim(), 10)).filter(v => !isNaN(v));
        } else if (typeof rawCategories === 'number') {
            categoryIdList = [rawCategories];
        }

        categoryIdList = [...new Set(categoryIdList)];

        await candidateCategoryMapService.destroyByCandidate(candidate_id);

        if (categoryIdList.length > 0) {
            const recordsToInsert = categoryIdList.map((catId, index) => ({
                candidate_id: parseInt(candidate_id, 10),
                category_id: catId,
                is_primary: index === 0 ? 1 : 0
            }));
            await candidateCategoryMapService.bulkCreate(recordsToInsert);
        }

        // Update candidate status
        const candidate = await candidateService.findByPk(candidate_id);
        if (candidate) {
            const draftStatusId = await candidateStatusService.getStatusId('DRAFT') || 1;
            const newStatusId = candidate.candidate_status_id || draftStatusId;
            await candidateService.update(candidate_id, {
                candidate_status_id: newStatusId
            });
        }

        return { success: true };
    }

    async saveDocumentsCandidate({
        candidate_id,
        assessment_id,
        linkedin_url,
        github_url,
        portfolio_url,
        resumeFile,
        photoFile,
        is_submit
    }) {
        if (photoFile && photoFile.size > 2 * 1024 * 1024) {
            throw new Error('Profile photo size must be less than 2 MB');
        }

        const candidate = await candidateService.findByPk(candidate_id);
        if (!candidate) {
            throw new Error('Candidate not found');
        }

        const draftStatusId = await candidateStatusService.getStatusId('DRAFT') || 1;
        const submittedStatusId = await candidateStatusService.getStatusId('SUBMITTED') || 2;

        const updateData = {
            linkedin_url: linkedin_url ? linkedin_url.trim() : null,
            github_url: github_url ? github_url.trim() : null,
            portfolio_url: portfolio_url ? portfolio_url.trim() : null,
        };
        if (is_submit) {
            updateData.candidate_status_id = submittedStatusId;
            updateData.status = 1;
        }
        await candidateService.update(candidate_id, updateData);

        // When submitting, also update assessment_candidate status to REGISTERED
        if (is_submit) {
            await acCandidateService.updateStatusForCandidate(candidate_id, 'REGISTERED');
        }

        let savedResumePath = null, savedResumeName = null;
        let savedPhotoPath = null, savedPhotoName = null;

        // 1. Handle Resume File Replacement
        if (resumeFile) {
            const oldResumeId = candidate.resume_file_id;
            if (oldResumeId) {
                const oldFile = await fileStoreService.findByPk(oldResumeId);
                if (oldFile) {
                    // Nullify the foreign key reference in candidate record first
                    await candidateService.update(candidate_id, { resume_file_id: null });
                    
                    try {
                        const oldPath = path.isAbsolute(oldFile.file_path)
                            ? oldFile.file_path
                            : path.join(__dirname, '../../../../', oldFile.file_path);
                        if (fs.existsSync(oldPath)) {
                            fs.unlinkSync(oldPath);
                        }
                    } catch (e) {
                        console.error('Failed to delete old resume file from disk:', e);
                    }
                    await fileStoreService.destroy(oldResumeId);
                }
            }

            const relativeResumePath = resumeFile.path.replace(/\\/g, '/');
            const resumeIndex = relativeResumePath.indexOf('public/');
            const finalResumePath = resumeIndex !== -1 ? relativeResumePath.substring(resumeIndex) : relativeResumePath;

            const newFile = await fileStoreService.create({
                file_name: resumeFile.originalname,
                file_path: finalResumePath,
                mime_type: resumeFile.mimetype,
                file_size_bytes: resumeFile.size
            });

            await candidateService.update(candidate_id, { resume_file_id: newFile.file_id });
            savedResumePath = finalResumePath;
            savedResumeName = resumeFile.originalname;
        }

        // 2. Handle Profile Photo File Replacement
        if (photoFile) {
            const oldPhotoId = candidate.profile_photo_file_id;
            if (oldPhotoId) {
                const oldFile = await fileStoreService.findByPk(oldPhotoId);
                if (oldFile) {
                    // Nullify the foreign key reference in candidate record first
                    await candidateService.update(candidate_id, { profile_photo_file_id: null });
                    
                    try {
                        const oldPath = path.isAbsolute(oldFile.file_path)
                            ? oldFile.file_path
                            : path.join(__dirname, '../../../../', oldFile.file_path);
                        if (fs.existsSync(oldPath)) {
                            fs.unlinkSync(oldPath);
                        }
                    } catch (e) {
                        console.error('Failed to delete old photo file from disk:', e);
                    }
                    await fileStoreService.destroy(oldPhotoId);
                }
            }

            const relativePhotoPath = photoFile.path.replace(/\\/g, '/');
            const photoIndex = relativePhotoPath.indexOf('public/');
            const finalPhotoPath = photoIndex !== -1 ? relativePhotoPath.substring(photoIndex) : relativePhotoPath;

            const newFile = await fileStoreService.create({
                file_name: photoFile.originalname,
                file_path: finalPhotoPath,
                mime_type: photoFile.mimetype,
                file_size_bytes: photoFile.size
            });

            await candidateService.update(candidate_id, { profile_photo_file_id: newFile.file_id });
            savedPhotoPath = finalPhotoPath;
            savedPhotoName = photoFile.originalname;
        }

        let registrationNumber = null;
        if (is_submit) {
            registrationNumber = await acCandidateService.getRegistrationNumber(candidate_id, assessment_id);
        }

        return {
            success: true,
            resume_path: savedResumePath,
            resume_name: savedResumeName,
            photo_path: savedPhotoPath,
            photo_name: savedPhotoName,
            registration_number: registrationNumber
        };
    }

    async getDraftDataByToken(draftToken, assessmentId) {
        const candidate = await candidateService.findCandidateWithAssociations(draftToken, [{
            model: CandidateCampus,
            as: 'campusProfile'
        }, {
            model: FileStore,
            as: 'resume'
        }, {
            model: FileStore,
            as: 'profilePhoto'
        }, {
            model: CandidateCategoryMap,
            as: 'categoryMaps',
            order: [['created_at', 'ASC']]
        }]);

        if (!candidate) return null;

        const campus = candidate.campusProfile || {};
        const primaryCategoryMap = (candidate.categoryMaps && candidate.categoryMaps[0]) || null;
        const categoryIds = (candidate.categoryMaps || []).map(m => String(m.category_id));
        const submittedStatusId = await candidateStatusService.getStatusId('SUBMITTED') || 2;
        const isSubmitted = candidate.candidate_status_id === submittedStatusId;

        // Fetch registration number from assessment_candidate table
        const registrationNumber = await acCandidateService.getRegistrationNumber(candidate.candidate_id, assessmentId);

        return {
            candidate_id: candidate.candidate_id,
            is_submitted: isSubmitted,
            registration_number: registrationNumber,
            first_name: candidate.first_name || '',
            middle_name: candidate.middle_name || '',
            surname: candidate.surname || '',
            email: candidate.email || '',
            mobile_number: candidate.mobile_number || '',
            alternate_mobile_number: candidate.alternate_mobile_number || '',
            gender: candidate.gender || '',
            dob: candidate.dob || '',
            
            college_id: campus.college_id || '',
            interested_designation_id: campus.interested_designation_id || '',
            course_id: campus.course_id || '',
            branch_id: campus.branch_id || '',
            graduation_year: campus.graduation_year || '',
            current_semester: campus.current_semester || '',
            current_backlog_count: campus.current_backlog_count !== null && campus.current_backlog_count !== undefined 
                ? String(campus.current_backlog_count) 
                : '0',
            cgpa_score: campus.cgpa_score || '',
            education_board: campus.education_board || '',
            ssc_percentage_percentile: campus.ssc_percentage_percentile || '',
            education_track: campus.diploma_percentage ? 'Diploma' : (campus.hsc_stream || campus.education_board || campus.hsc_percentile || campus.hsc_percentage) ? 'HSC' : '',
            diploma_percentage: campus.diploma_percentage || '',
            hsc_stream: campus.hsc_stream || '',
            hsc_percentile: campus.hsc_percentile || '',
            hsc_percentage: campus.hsc_percentage || '',
            physics_marks: campus.physics_marks ? Math.round(Number(campus.physics_marks)) : '',
            chemistry_marks: campus.chemistry_marks ? Math.round(Number(campus.chemistry_marks)) : '',
            maths_marks: campus.maths_marks ? Math.round(Number(campus.maths_marks)) : '',
            jee_percentile: campus.jee_percentile || '',
            gujcet_percentile: campus.gujcet_percentile || '',
            category_id: primaryCategoryMap ? String(primaryCategoryMap.category_id) : '',
            category_ids: categoryIds,
            
            linkedin_url: candidate.linkedin_url || '',
            github_url: candidate.github_url || '',
            portfolio_url: candidate.portfolio_url || '',
            existing_resume_name: candidate.resume ? candidate.resume.file_name : '',
            existing_resume_path: candidate.resume ? candidate.resume.file_path : '',
            existing_profile_photo_name: candidate.profilePhoto ? candidate.profilePhoto.file_name : '',
            existing_profile_photo_path: candidate.profilePhoto ? candidate.profilePhoto.file_path : ''
        };
    }

    async verifyDraftToken(token) {
        return await candidateService.findByDraftToken(token);
    }
}

module.exports = new RegistrationService();
