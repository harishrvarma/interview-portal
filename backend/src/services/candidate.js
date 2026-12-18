'use strict';

const {
    Candidate,
    CandidateCampus,
    CandidateCategoryMap,
    Category,
    College,
    CollegeCourse,
    CollegeCourseBranch,
    Designation,
    CandidateStatus,
    CandidateType,
    FileStore,
    sequelize
} = require('../models');
const coreService = require('./core');
const { ValidationError } = require('../utils/errors');
const { Op } = require('sequelize');
const fs = require('fs');
const path = require('path');
const fileStoreService = require('./frontend/file/store');

class CandidateService {
    async getById(id) {
        const candidate = await Candidate.findByPk(id, {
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
                    include: [{ model: Category, as: 'category', attributes: ['category_name'] }]
                },
                { model: FileStore, as: 'resume' },
                { model: FileStore, as: 'profilePhoto' },
                { model: CandidateStatus, as: 'candidateStatus' }
            ]
        });

        if (!candidate) return null;
        const raw = candidate.toJSON();

        const primaryCategoryMap = raw.categoryMaps?.[0] || null;
        const campus = raw.campusProfile || {};

        return {
            candidate_id: raw.candidate_id,
            first_name: raw.first_name || '',
            middle_name: raw.middle_name || '',
            surname: raw.surname || '',
            email: raw.email || '',
            mobile_number: raw.mobile_number || '',
            alternate_mobile_number: raw.alternate_mobile_number || '',
            is_whatsapp_number: raw.alternate_mobile_number ? 0 : 1,
            gender: raw.gender || '',
            dob: raw.dob || '',
            linkedin_url: raw.linkedin_url || '',
            github_url: raw.github_url || '',
            portfolio_url: raw.portfolio_url || '',
            status_id: raw.candidate_status_id,
            candidate_status_id: raw.candidate_status_id,
            status_label: raw.candidateStatus?.display_label || '—',
            technology_names: raw.categoryMaps?.map(cm => cm.category?.category_name).filter(Boolean).join(', ') || '—',
            draft_token: raw.draft_token || '',
            is_active: raw.status != null ? Number(raw.status) : 0,

            // campus Profile details
            college_id: campus.college_id || '',
            college_name: campus.college?.name || '—',
            course_id: campus.course_id || '',
            course_name: campus.course?.display_label || '—',
            branch_id: campus.branch_id || '',
            branch_name: campus.branch?.display_label || '—',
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
            appeared_jee: !!(campus.jee_percentile && Number(campus.jee_percentile) > 0),
            gujcet_percentile: campus.gujcet_percentile || '',
            appeared_gujcet: !!(campus.gujcet_percentile && Number(campus.gujcet_percentile) > 0),
            interested_designation_id: campus.interested_designation_id || '',
            designation_name: campus.interestedDesignation?.name || '—',
            category_id: primaryCategoryMap ? String(primaryCategoryMap.category_id) : '',
            category_ids: raw.categoryMaps?.map(cm => String(cm.category_id)).filter(Boolean) || [],

            existing_resume_name: raw.resume?.file_name || '',
            existing_resume_path: raw.resume?.file_path || '',
            existing_profile_photo_name: raw.profilePhoto?.file_name || '',
            existing_profile_photo_path: raw.profilePhoto?.file_path || '',

            resume_name: raw.resume?.file_name || '',
            resume_path: raw.resume?.file_path || '',
            photo_name: raw.profilePhoto?.file_name || '',
            photo_path: raw.profilePhoto?.file_path || ''
        };
    }

    async get({ filters = {}, page = 1, limit = 10, sort_by = 'candidate_id', sort_dir = 'DESC' }) {
        const where = {};

        if (filters.is_archived !== undefined) {
            where.is_archived = filters.is_archived;
        } else {
            const configService = require('./config');
            const showArchived = await configService.getConfigByKey('show_archived_records');
            if (showArchived !== '1') {
                where.is_archived = 0;
            }
        }

        coreService.applyFilters(where, [
            { type: 'number_range', column: 'candidate_id', value: filters.candidate_id || filters.id },
            { type: 'text', column: 'email', value: filters.email },
            { type: 'text', column: 'mobile_number', value: filters.mobile_number },
            { type: 'multiselect', column: 'college_id', alias: 'campusProfile', value: filters.candidate_college, cast: 'int' },
            { type: 'multiselect', column: 'interested_designation_id', alias: 'campusProfile', value: filters.designation, cast: 'int' },
            { type: 'multiselect', column: 'category_id', alias: 'categoryMaps', value: filters.technology, cast: 'int' },
            { type: 'multiselect', column: 'candidate_status_id', value: filters.status, cast: 'int' },
            { type: 'multiselect', column: 'status', value: filters.is_active, cast: 'int' }
        ]);

        if (filters.candidate_name) {
            where[Op.or] = [
                { first_name: { [Op.like]: `%${filters.candidate_name}%` } },
                { surname: { [Op.like]: `%${filters.candidate_name}%` } }
            ];
        }

        const ALLOWED_SORT_FIELDS = ['candidate_id', 'email', 'mobile_number', 'created_at', 'candidate_status_id'];
        const ALLOWED_SORT_DIRS = ['ASC', 'DESC'];

        const orderBy = ALLOWED_SORT_FIELDS.includes(sort_by) ? sort_by : 'candidate_id';
        const orderDir = ALLOWED_SORT_DIRS.includes(sort_dir.toUpperCase()) ? sort_dir.toUpperCase() : 'DESC';
        const offset = (page - 1) * limit;

        const { rows, count } = await Candidate.findAndCountAll({
            where,
            distinct: true,
            include: [
                {
                    model: CandidateCampus,
                    as: 'campusProfile',
                    include: [
                        { model: College, as: 'college', attributes: ['name'] },
                        { model: Designation, as: 'interestedDesignation', attributes: ['name'] }
                    ]
                },
                {
                    model: CandidateCategoryMap,
                    as: 'categoryMaps',
                    include: [{ model: Category, as: 'category', attributes: ['category_name'] }]
                },
                {
                    model: CandidateStatus,
                    as: 'candidateStatus',
                    attributes: ['status_id', 'display_label', 'is_editable', 'is_selectable', 'is_deletable', 'bgcolor', 'description']
                }
            ],
            subQuery: false,
            limit,
            offset,
            order: [[orderBy, orderDir]]
        });

        const formattedRows = rows.map(row => {
            const raw = row.toJSON();
            raw.id = raw.candidate_id;
            raw.candidate_name = `${raw.first_name || ''} ${raw.middle_name || ''} ${raw.surname || ''}`.replace(/\s+/g, ' ').trim() || '—';
            raw.candidate_college = raw.campusProfile?.college?.name || '—';
            raw.designation = raw.campusProfile?.interestedDesignation?.name || '—';
            raw.technology = raw.categoryMaps?.map(cm => cm.category?.category_name).filter(Boolean).join(', ') || '—';
            raw.is_active = raw.status === 1 ? 'Yes' : 'No';
            raw.status = raw.candidateStatus?.display_label || '—';
            raw.status_bgcolor = raw.candidateStatus?.bgcolor || null;
            raw.status_description = raw.candidateStatus?.description || null;
            raw.is_editable = raw.candidateStatus ? raw.candidateStatus.is_editable : 1;
            raw.is_deletable = raw.candidateStatus ? raw.candidateStatus.is_deletable : 1;
            return raw;
        });

        return {
            grid_rows: formattedRows,
            pagination: {
                current_page: page,
                items_per_page: limit,
                total_items: count,
                total_pages: Math.ceil(count / limit)
            }
        };
    }

    async savePersonal(data) {
        const {
            candidate_id,
            first_name,
            middle_name,
            surname,
            email,
            mobile_number,
            alternate_mobile_number,
            is_whatsapp_number,
            dob,
            gender,
            is_active
        } = data;

        const emailClean = email.trim().toLowerCase();

        // Check unique email across other candidates
        const otherQuery = { email: emailClean };
        if (candidate_id) {
            otherQuery.candidate_id = { [Op.ne]: candidate_id };
        }
        const existing = await Candidate.findOne({ where: otherQuery });
        if (existing) {
            throw new ValidationError('Candidate with this email already exists.');
        }

        // Get or create CAMPUS candidate type as default
        let campusType = await CandidateType.findOne({ where: { candidate_type_code: 'CAMPUS' } });
        if (!campusType) {
            campusType = await CandidateType.create({
                candidate_type_code: 'CAMPUS',
                candidate_type_name: 'Campus Candidate',
                description: 'Recruited from campus drives',
                is_active: 1
            });
        }

        let candidate = null;
        if (candidate_id) {
            candidate = await Candidate.findByPk(candidate_id);

            // Check if current status allows editing
            if (candidate && candidate.candidate_status_id) {
                const status = await CandidateStatus.findByPk(candidate.candidate_status_id, { attributes: ['is_editable'] });
                if (status && status.is_editable !== 1) {
                    throw new ValidationError('This candidate cannot be edited because their current status does not allow editing.');
                }
            }
        }

        // Generate draft token if new or empty
        let token = candidate ? candidate.draft_token : null;
        if (!token) {
            const crypto = require('crypto');
            const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
            token = '';
            const bytes = crypto.randomBytes(32);
            for (let i = 0; i < 32; i++) {
                token += chars[bytes[i] % chars.length];
            }
        }

        const Helper = require('../helpers/data');
        const encryptedPassword = await Helper.encryptValue(token);

        // Fetch DRAFT status
        const draftStatus = await CandidateStatus.findOne({ where: { status_code: 'DRAFT' } });
        const draftStatusId = draftStatus ? draftStatus.status_id : 1;
        const statusId = candidate ? candidate.candidate_status_id : draftStatusId;

        const payload = {
            first_name: first_name.trim(),
            middle_name: middle_name ? middle_name.trim() : '',
            surname: surname.trim(),
            email: emailClean,
            mobile_number: mobile_number.trim(),
            alternate_mobile_number: (is_whatsapp_number === 1 || is_whatsapp_number === true || is_whatsapp_number === '1') ? null : alternate_mobile_number.trim(),
            dob,
            gender,
            status: is_active !== undefined && is_active !== null ? Number(is_active) : (candidate ? candidate.status : 0),
            candidate_status_id: statusId,
            draft_token: token,
            password: encryptedPassword
        };

        if (candidate) {
            await candidate.update(payload);
        } else {
            payload.candidate_type_id = campusType.candidate_type_id;
            payload.registration_source = 'ADMIN_PORTAL';
            candidate = await Candidate.create(payload);
        }

        await this.checkIfCompletedAndUpdateStatus(candidate.candidate_id);

        return {
            success: true,
            candidate_id: candidate.candidate_id,
            draft_token: candidate.draft_token
        };
    }

    async saveAcademic(data) {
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
            jee_percentile,
            gujcet_percentile,
            interested_designation_id,
            category_id
        } = data;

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

        let campusProfile = await CandidateCampus.findByPk(candidate_id);

        const profileData = {
            college_id: college_id || null,
            course_id: course_id || null,
            branch_id: branch_id || null,
            graduation_year: graduation_year || null,
            current_semester: current_semester || null,
            current_backlog_count: current_backlog_count || 0,
            cgpa_score: cgpa_score || null,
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
            await campusProfile.update(profileData);
        } else {
            await CandidateCampus.create({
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

        await CandidateCategoryMap.destroy({ where: { candidate_id } });

        if (categoryIdList.length > 0) {
            const recordsToInsert = categoryIdList.map((catId, index) => ({
                candidate_id: parseInt(candidate_id, 10),
                category_id: catId,
                is_primary: index === 0 ? 1 : 0
            }));
            await CandidateCategoryMap.bulkCreate(recordsToInsert);
        }

        await this.checkIfCompletedAndUpdateStatus(candidate_id);

        return { success: true };
    }

    async saveDocuments({
        candidate_id,
        linkedin_url,
        github_url,
        portfolio_url,
        resumeFile,
        photoFile
    }) {
        const candidate = await Candidate.findByPk(candidate_id);
        if (!candidate) {
            throw new ValidationError('Candidate not found.');
        }

        const updateData = {
            linkedin_url: linkedin_url ? linkedin_url.trim() : null,
            github_url: github_url ? github_url.trim() : null,
            portfolio_url: portfolio_url ? portfolio_url.trim() : null,
        };
        await candidate.update(updateData);

        // 1. Resume File replacement
        if (resumeFile) {
            const oldResumeId = candidate.resume_file_id;
            if (oldResumeId) {
                const oldFile = await FileStore.findByPk(oldResumeId);
                if (oldFile) {
                    await candidate.update({ resume_file_id: null });
                    try {
                        const oldPath = path.isAbsolute(oldFile.file_path)
                            ? oldFile.file_path
                            : path.join(__dirname, '../../../', oldFile.file_path);
                        if (fs.existsSync(oldPath)) {
                            fs.unlinkSync(oldPath);
                        }
                    } catch (e) {
                        console.error('Failed to unlink old resume:', e);
                    }
                    await FileStore.destroy({ where: { file_id: oldResumeId } });
                }
            }

            const relativeResumePath = resumeFile.path.replace(/\\/g, '/');
            const resumeIndex = relativeResumePath.indexOf('public/');
            const finalResumePath = resumeIndex !== -1 ? relativeResumePath.substring(resumeIndex) : relativeResumePath;

            const newFile = await FileStore.create({
                file_name: resumeFile.originalname,
                file_path: finalResumePath,
                mime_type: resumeFile.mimetype,
                file_size_bytes: resumeFile.size
            });

            await candidate.update({ resume_file_id: newFile.file_id });
        }

        // 2. Photo File replacement
        if (photoFile) {
            const oldPhotoId = candidate.profile_photo_file_id;
            if (oldPhotoId) {
                const oldFile = await FileStore.findByPk(oldPhotoId);
                if (oldFile) {
                    await candidate.update({ profile_photo_file_id: null });
                    try {
                        const oldPath = path.isAbsolute(oldFile.file_path)
                            ? oldFile.file_path
                            : path.join(__dirname, '../../../', oldFile.file_path);
                        if (fs.existsSync(oldPath)) {
                            fs.unlinkSync(oldPath);
                        }
                    } catch (e) {
                        console.error('Failed to unlink old photo:', e);
                    }
                    await FileStore.destroy({ where: { file_id: oldPhotoId } });
                }
            }

            const relativePhotoPath = photoFile.path.replace(/\\/g, '/');
            const photoIndex = relativePhotoPath.indexOf('public/');
            const finalPhotoPath = photoIndex !== -1 ? relativePhotoPath.substring(photoIndex) : relativePhotoPath;

            const newFile = await FileStore.create({
                file_name: photoFile.originalname,
                file_path: finalPhotoPath,
                mime_type: photoFile.mimetype,
                file_size_bytes: photoFile.size
            });

            await candidate.update({ profile_photo_file_id: newFile.file_id });
        }

        await this.checkIfCompletedAndUpdateStatus(candidate_id);

        return { success: true };
    }

    async checkIfCompletedAndUpdateStatus(candidateId) {
        const candidate = await Candidate.findByPk(candidateId, {
            include: [
                {
                    model: CandidateCampus,
                    as: 'campusProfile',
                    include: [{ model: Designation, as: 'interestedDesignation' }]
                },
                { model: CandidateCategoryMap, as: 'categoryMaps' }
            ]
        });
        if (!candidate) return;

        // Verify Personal Info tab completeness
        const hasPersonal = !!(
            candidate.first_name &&
            candidate.surname &&
            candidate.email &&
            candidate.mobile_number &&
            candidate.gender &&
            candidate.dob
        );

        // Verify Academic completeness
        const campus = candidate.campusProfile;
        let hasAcademic = false;
        if (
            campus &&
            campus.college_id &&
            campus.course_id &&
            campus.branch_id &&
            campus.graduation_year &&
            campus.cgpa_score !== null &&
            campus.ssc_percentage_percentile !== null
        ) {
            // Check education track completeness
            let trackValid = false;
            if (campus.diploma_percentage !== null) {
                // Diploma track
                trackValid = true;
            } else if (campus.hsc_stream || campus.education_board) {
                // HSC track
                const boardValid =
                    campus.education_board === 'GSEB'
                        ? campus.hsc_percentile !== null
                        : campus.education_board === 'CBSE'
                            ? campus.hsc_percentage !== null
                            : false;
                const streamValid =
                    campus.hsc_stream === 'Science'
                        ? (campus.physics_marks !== null &&
                            campus.chemistry_marks !== null &&
                            campus.maths_marks !== null)
                        : !!campus.hsc_stream;
                if (boardValid && streamValid) {
                    trackValid = true;
                }
            }

            // Check interested designation and technology
            if (trackValid && campus.interested_designation_id) {
                const des = campus.interestedDesignation;
                if (des) {
                    if (des.is_technical === 1) {
                        // Must have mapped technology
                        if (candidate.categoryMaps && candidate.categoryMaps.length > 0) {
                            hasAcademic = true;
                        }
                    } else {
                        hasAcademic = true;
                    }
                }
            }
        }

        // Verify Documents completeness
        const hasDocuments = !!(candidate.resume_file_id && candidate.profile_photo_file_id);

        let finalStatus = 'DRAFT';
        const updatePayload = {};
        if (hasPersonal && hasAcademic && hasDocuments) {
            finalStatus = 'SUBMITTED';
            updatePayload.status = 1;
        }

        const candidateStatus = await CandidateStatus.findOne({ where: { status_code: finalStatus } });
        if (candidateStatus) {
            updatePayload.candidate_status_id = candidateStatus.status_id;
            await candidate.update(updatePayload);
        }
    }

    async massUpdateStatus(ids, statusId) {
        if (!ids || !Array.isArray(ids) || ids.length === 0) {
            throw new ValidationError('ids array is required.');
        }
        await Candidate.update({ candidate_status_id: statusId }, { where: { candidate_id: ids } });
    }

    async massUpdateActiveStatus(ids, isActive) {
        if (!ids || !Array.isArray(ids) || ids.length === 0) {
            throw new ValidationError('ids array is required.');
        }
        await Candidate.update({ status: isActive }, { where: { candidate_id: ids } });
    }

    async massUnarchive(ids) {
        if (!ids || !Array.isArray(ids) || ids.length === 0) {
            throw new ValidationError('ids array is required.');
        }
        await Candidate.update({ is_archived: 0 }, { where: { candidate_id: ids } });
    }

    async massDelete(ids) {
        if (!ids || !Array.isArray(ids) || ids.length === 0) {
            throw new ValidationError('ids array is required.');
        }

        const candidates = await Candidate.findAll({
            where: { candidate_id: ids },
            include: [{
                model: CandidateStatus,
                as: 'candidateStatus'
            }]
        });

        const deletableIds = [];
        let skippedCount = 0;

        for (const candidate of candidates) {
            const status = candidate.candidateStatus;
            if (status && status.is_deletable === 0) {
                skippedCount++;
            } else {
                deletableIds.push(candidate.candidate_id);
            }
        }

        let deletedCount = 0;
        if (deletableIds.length > 0) {
            const [affectedCount] = await Candidate.update(
                { is_archived: 1 },
                { where: { candidate_id: deletableIds } }
            );
            deletedCount = affectedCount;
        }

        return { deletedCount, skippedCount };
    }
}

module.exports = new CandidateService();
