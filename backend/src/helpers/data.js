const crypto = require('crypto');
const { ValidationError, DecryptionError } = require('../utils/errors');

class Helper {
    FIXED_IV = Buffer.from('1234567890abcdef');

    async encryptValue(value) {
        const keyBuffer = crypto.createHash('sha256').update(process.env.ENCRYPTION_KEY).digest();
        const cipher = crypto.createCipheriv(process.env.ALGORITHM, keyBuffer, this.FIXED_IV);
        let encrypted = cipher.update(value, 'utf8', 'base64');
        encrypted += cipher.final('base64');
        encrypted = encodeURIComponent(encrypted);
        return encrypted;
    }

    async decryptValue(value) {
        try {
            if (!value) return value;
            // Decode percent-encoding if still present
            if (value.includes('%')) value = decodeURIComponent(value);
            // Restore URL-safe base64 → standard base64
            value = value.replace(/-/g, '+').replace(/_/g, '/').replace(/ /g, '+');
            // Re-add stripped padding
            const pad = value.length % 4;
            if (pad === 2) value += '==';
            else if (pad === 3) value += '=';
            const keyBuffer = crypto.createHash('sha256').update(process.env.ENCRYPTION_KEY).digest();
            const decipher = crypto.createDecipheriv(process.env.ALGORITHM, keyBuffer, this.FIXED_IV);
            let decrypted = decipher.update(value, 'base64', 'utf8');
            decrypted += decipher.final('utf8');
            return decrypted;
        } catch (error) {
            throw new DecryptionError(error);
        }
    }

    async isBase64(value) {
        if (!value || typeof value !== 'string') return false;
        const base64Regex = /^[A-Za-z0-9+/]*={0,2}$/;
        return base64Regex.test(value) && value.length % 4 === 0 && value.length > 0;
    }

    /**
     * getColumnOptions — returns options array for a given column_code.
     * Add a case here for any column that needs filter options.
     *
     * @param {string} columnCode
     * @returns {Promise<Array<{value: string, label: string}>>}
     */
    getStatusOptions() {
        return [
            { value: '1', label: 'Active' },
            { value: '0', label: 'Inactive' },
        ];
    }

    getNumberRangeOptions() {
        return [
            { value: '1-10', label: '1 - 10' },
            { value: '11-50', label: '11 - 50' },
            { value: '51-100', label: '51 - 100' },
            { value: '101-500', label: '101 - 500' },
            { value: '501-1000', label: '501 - 1000' },
        ];
    }

    getAmountRangeOptions() {
        return [
            { value: '0-1000', label: '0 - 1,000' },
            { value: '1001-10000', label: '1,001 - 10,000' },
            { value: '10001-100000', label: '10,001 - 1,00,000' },
            { value: '100001-500000', label: '1,00,001 - 5,00,000' },
        ];
    }



    async getColumnOptions(columnCode, filterComponent = null, queryParams = {}) {
        // Range components have their own fixed options — no code-based lookup needed
        if (filterComponent === 'number_range') return this.getNumberRangeOptions();
        if (filterComponent === 'amount_range') return this.getAmountRangeOptions();

        switch (columnCode) {
            case 'source_id': {
                const { QuestionSource } = require('../models');
                const sources = await QuestionSource.findAll({
                    attributes: ['source_id', 'name'],
                    order: [['name', 'ASC']],
                    raw: true
                });
                const options = sources.map(s => ({
                    value: String(s.source_id),
                    label: s.name
                }));
                options.push({ value: 'null', label: 'Undefined' });
                return options;
            }

            case 'name': {
                if (queryParams.entityCode === 'question_source') {
                    const { QuestionSource } = require('../models');
                    const sources = await QuestionSource.findAll({
                        attributes: ['name'],
                        order: [['name', 'ASC']],
                        raw: true
                    });
                    const uniqueNames = [...new Set(sources.map(s => s.name).filter(Boolean))];
                    return uniqueNames.map(name => ({ value: name, label: name }));
                }
                return [];
            }

            case 'assessment_timeframe':
            case 'paper_timeframe':
                return [
                    { value: 'FUTURE', label: 'FUTURE' },
                    { value: 'PRESENT', label: 'PRESENT' },
                    { value: 'PAST', label: 'PAST' }
                ];

            case 'is_technical':
                return [
                    { value: '1', label: 'Yes' },
                    { value: '0', label: 'No' }
                ];

            case 'services': {
                const { AssessmentService } = require('../models');
                const services = await AssessmentService.findAll({
                    attributes: ['service_id', 'service_name', 'service_code'],
                    order: [['service_name', 'ASC']],
                    raw: true
                });
                return services.map(s => ({
                    value: String(s.service_id),
                    label: s.service_name || s.service_code
                }));
            }

            case 'status': {
                if (queryParams.entityCode === 'assessment_paper') {
                    return [
                        { value: 'Not scheduled', label: 'Not scheduled' },
                        { value: 'Scheduled', label: 'Scheduled' },
                        { value: 'Closed', label: 'Closed' },
                        { value: 'Live', label: 'Live' }
                    ];
                }
                const tableFieldService = require('../services/table/field');
                const entity = queryParams.entityCode || 'candidate';
                return await tableFieldService.getFieldOptions(entity, 'status');
            }

            case 'drive_status_rule': {
                const ruleService = require('../services/assessment/status/rule');
                return await ruleService.getOptions();
            }

            case 'assessment_id': {
                const assessmentService = require('../services/assessment');
                return await assessmentService.getAssessmentOptions();
            }

            case 'violation_type_id': {
                const { AssessmentViolationType } = require('../models');
                const types = await AssessmentViolationType.findAll({
                    attributes: ['violation_type_id', 'violation_name', 'violation_code'],
                    where: { is_active: 1 },
                    order: [['violation_name', 'ASC']],
                    raw: true
                });
                return types.map(t => ({
                    value: String(t.violation_type_id),
                    label: t.violation_name || t.violation_code
                }));
            }

            case 'candidate_paper_id': {
                const { AssessmentCandidatePaper, Assessment, Candidate } = require('../models');
                const attempts = await AssessmentCandidatePaper.findAll({
                    attributes: ['candidate_paper_id', 'attempt_number'],
                    include: [
                        { model: Assessment, as: 'assessment', attributes: ['title'] },
                        { model: Candidate, as: 'candidate', attributes: ['first_name', 'surname'] }
                    ],
                    order: [['candidate_paper_id', 'DESC']]
                });
                return attempts.map(a => ({
                    value: String(a.candidate_paper_id),
                    label: `${a.candidate?.first_name || ''} ${a.candidate?.surname || ''} - ${a.assessment?.title || 'Assessment'} (Attempt ${a.attempt_number})`.trim()
                }));
            }

            case 'paper_id': {
                const { QuestionPaper } = require('../models');
                const papers = await QuestionPaper.findAll({
                    attributes: ['paper_id', 'title'],
                    order: [['title', 'ASC']],
                    raw: true
                });
                return papers.map(p => ({
                    value: String(p.paper_id),
                    label: p.title
                }));
            }

            case 'designation_id':
            case 'designation': {
                const { Designation } = require('../models');
                const designations = await Designation.findAll({
                    attributes: ['designation_id', 'name'],
                    order: [['name', 'ASC']],
                    raw: true
                });
                return designations.map(d => ({
                    value: String(d.designation_id),
                    label: d.name
                }));
            }

            case 'template_id': {
                const assessmentTemplateService = require('../services/assessment/template');
                return await assessmentTemplateService.getTemplateOptions();
            }

            case 'assessment_status_id': {
                const assessmentStatusService = require('../services/assessment/status');
                return await assessmentStatusService.getStatusOptions();
            }

            case 'status_id': {
                if (queryParams.entityCode === 'assessment_candidate') {
                    const { AssessmentCandidateStatus } = require('../models');
                    const statuses = await AssessmentCandidateStatus.findAll({
                        order: [['position', 'ASC']],
                        raw: true
                    });
                    return statuses.map(s => ({
                        value: String(s.status_id),
                        label: s.display_label
                    }));
                }
                if (queryParams.entityCode === 'candidate') {
                    const { CandidateStatus } = require('../models');
                    const statuses = await CandidateStatus.findAll({
                        order: [['status_id', 'ASC']],
                        raw: true
                    });
                    return statuses.map(s => ({
                        value: String(s.status_id),
                        label: s.display_label
                    }));
                }
                if (queryParams.entityCode === 'question_paper') {
                    const { QuestionPaperStatus } = require('../models');
                    const statuses = await QuestionPaperStatus.findAll({
                        order: [['status_id', 'ASC']],
                        raw: true
                    });
                    return statuses.map(s => ({
                        value: String(s.status_id),
                        label: s.display_label
                    }));
                }
                if (queryParams.entityCode === 'assessment_paper') {
                    const { AssessmentPaperStatus } = require('../models');
                    const statuses = await AssessmentPaperStatus.findAll({
                        order: [['status_id', 'ASC']],
                        raw: true
                    });
                    return statuses.map(s => ({
                        value: String(s.status_id),
                        label: s.display_label
                    }));
                }
                const questionService = require('../services/question');
                return await questionService.getQuestionStatusOptions();
            }

            case 'candidate_paper_status_id': {
                const { AssessmentCandidatePaperStatus } = require('../models');
                const statuses = await AssessmentCandidatePaperStatus.findAll({
                    order: [['status_id', 'ASC']],
                    raw: true
                });
                return statuses.map(s => ({
                    value: String(s.status_id),
                    label: s.display_label
                }));
            }

            case 'question_type_id': {
                const questionService = require('../services/question');
                return await questionService.getQuestionTypeOptions();
            }

            case 'difficulty_status_id':
            case 'difficulty_level': {
                const { DifficultyStatus } = require('../models');
                const statuses = await DifficultyStatus.findAll({
                    order: [['position', 'ASC']],
                    raw: true
                });
                return statuses.map(s => ({
                    value: String(s.difficulty_status_id),
                    label: s.display_label
                }));
            }



            case 'paper_timeframe_code':
                return [
                    { value: 'FUTURE', label: 'FUTURE' },
                    { value: 'CURRENT', label: 'CURRENT' },
                    { value: 'PAST', label: 'PAST' }
                ];



            case 'candidate_paper_status_id': {
                const { AssessmentCandidatePaperStatus } = require('../models');
                const statuses = await AssessmentCandidatePaperStatus.findAll({
                    order: [['status_id', 'ASC']],
                    raw: true
                });
                return statuses.map(s => ({
                    value: String(s.status_id),
                    label: s.display_label
                }));
            }

            case 'ui_severity_code':
                return [
                    { value: 'info', label: 'Info' },
                    { value: 'success', label: 'Success' },
                    { value: 'warning', label: 'Warning' },
                    { value: 'error', label: 'Error' }
                ];

            case 'allow_entry':
                return [
                    { value: '1', label: 'Yes' },
                    { value: '0', label: 'No' }
                ];

            case 'final_result':
                return [
                    { value: '1', label: 'PASS' },
                    { value: '2', label: 'FAIL' }
                ];

            case 'candidate_status_id': {
                const assessmentCandidateStatusService = require('../services/assessment/candidate/status');
                return await assessmentCandidateStatusService.getCandidateStatusOptions();
            }

            case 'created_by_id':
            case 'approved_by_id': {
                const adminService = require('../services/admin');
                return await adminService.getAdminOptions();
            }

            case 'assessment_type_id': {
                const assessmentTypeService = require('../services/assessment/type');
                return await assessmentTypeService.getOptions();
            }

            case 'category_type_id': {
                const { Category } = require('../models');
                const types = await Category.findAll({
                    where: { is_active: 1, level_depth: 1 },
                    order: [['position', 'ASC']],
                    raw: true
                });
                return types.map(t => ({
                    value: String(t.category_id),
                    label: t.category_name
                }));
            }

            case 'registration_required': {
                return [
                    { value: '1', label: 'Yes' },
                    { value: '0', label: 'No' },
                ];
            }

            case 'is_active': {
                return [
                    { value: '1', label: 'Yes' },
                    { value: '0', label: 'No' }
                ];
            }

            case 'candidate_college': {
                const { College } = require('../models');
                const colleges = await College.findAll({
                    attributes: [['college_id', 'value'], ['name', 'label']],
                    where: { is_active: 1 },
                    order: [['name', 'ASC']],
                    raw: true
                });
                return colleges.map(c => ({ value: String(c.value), label: c.label }));
            }

            case 'college': {
                const assessmentService = require('../services/assessment');
                return await assessmentService.getMappedCollegeOptions();
            }

            case 'designation': {
                if (queryParams.entityCode === 'candidate') {
                    const designationService = require('../services/designation');
                    return await designationService.getDesignationOptions();
                }
                const { Designation, CandidateCampus, Candidate, AssessmentCandidate } = require('../models');
                const { Op } = require('sequelize');
                return await Designation.findAll({
                    attributes: [['name', 'label'], ['name', 'value']],
                    include: [{
                        model: CandidateCampus,
                        as: 'interestedCampusCandidates',
                        attributes: [],
                        required: true,
                        include: [{
                            model: Candidate,
                            as: 'candidate',
                            attributes: [],
                            required: true,
                            include: [{
                                model: AssessmentCandidate,
                                as: 'assessmentCandidates',
                                attributes: [],
                                required: true
                            }]
                        }]
                    }],
                    where: {
                        name: {
                            [Op.and]: [
                                { [Op.ne]: null },
                                { [Op.ne]: '' }
                            ]
                        }
                    },
                    group: ['Designation.designation_id', 'Designation.name'],
                    order: [['name', 'ASC']],
                    raw: true
                });
            }

            case 'technology': {
                if (queryParams.entityCode === 'candidate') {
                    const categoryService = require('../services/category');
                    return await categoryService.getCategoryHierarchyOptions();
                }
                const { Category, CandidateCategoryMap, Candidate, AssessmentCandidate } = require('../models');
                const { Op } = require('sequelize');
                return await Category.findAll({
                    attributes: [['category_name', 'label'], ['category_name', 'value']],
                    include: [{
                        model: CandidateCategoryMap,
                        as: 'candidateMaps',
                        attributes: [],
                        required: true,
                        include: [{
                            model: Candidate,
                            as: 'candidate',
                            attributes: [],
                            required: true,
                            include: [{
                                model: AssessmentCandidate,
                                as: 'assessmentCandidates',
                                attributes: [],
                                required: true
                            }]
                        }]
                    }],
                    where: {
                        category_name: {
                            [Op.and]: [
                                { [Op.ne]: null },
                                { [Op.ne]: '' }
                            ]
                        }
                    },
                    group: ['Category.category_id', 'Category.category_name'],
                    order: [['category_name', 'ASC']],
                    raw: true
                });
            }

            case 'status':
                if (queryParams.entityCode === 'candidate') {
                    const { CandidateStatus } = require('../models');
                    const statuses = await CandidateStatus.findAll({
                        order: [['status_id', 'ASC']],
                        raw: true
                    });
                    return statuses.map(s => ({
                        value: String(s.status_id),
                        label: s.display_label
                    }));
                }
                return this.getStatusOptions();

            case 'college_id': {
                const collegeCourseBranchMapService = require('../services/college/course/branch/collegeCourseBranchMap');
                return await collegeCourseBranchMapService.getCollegeOptions();
            }

            case 'mapped_college_id': {
                const collegeCourseBranchMapService = require('../services/college/course/branch/collegeCourseBranchMap');
                return await collegeCourseBranchMapService.getMappedCollegeOptions();
            }

            case 'category_id': {
                const categoryService = require('../services/category');
                return await categoryService.getCategoryHierarchyOptions(false);
            }

            case 'designation_id': {
                const { Designation } = require('../models');
                const designations = await Designation.findAll({
                    order: [['name', 'ASC']],
                    raw: true
                });
                return designations.map(d => ({
                    value: String(d.designation_id),
                    label: d.name
                }));
            }

            case 'category_name': {
                const categoryService = require('../services/category');
                return await categoryService.getCategoryHierarchyOptions(false);
            }

            case 'tag_id': {
                const { Tag } = require('../models');
                const tags = await Tag.findAll({
                    where: { is_active: 1 },
                    order: [['position', 'ASC']],
                    raw: true
                });
                return tags.map(t => ({
                    value: String(t.tag_id),
                    label: t.name
                }));
            }

            case 'designation_id': {
                const designationService = require('../services/designation');
                return await designationService.getDesignationOptions();
            }

            case 'department_id': {
                const departmentService = require('../services/department');
                return await departmentService.getDepartmentOptions();
            }

            case 'course_id': {
                const collegeCourseBranchMapService = require('../services/college/course/branch/collegeCourseBranchMap');
                return await collegeCourseBranchMapService.getCourseOptions();
            }

            case 'branch_id': {
                const collegeCourseBranchMapService = require('../services/college/course/branch/collegeCourseBranchMap');
                return await collegeCourseBranchMapService.getBranchOptions();
            }

            case 'role_id': {
                const roleService = require('../services/admin/role');
                return await roleService.getRoleOptions();
            }

            case 'parent_id': {
                const menuService = require('../services/menu');
                return await menuService.getParentMenuOptions();
            }

            case 'parent_resource_id': {
                const adminResourceService = require('../services/adminResource');
                return await adminResourceService.getParentResourceOptions();
            }

            case 'menu_type':
                return [
                    { value: 'FOLDER', label: 'FOLDER' },
                    { value: 'LINK', label: 'LINK' },
                ];

            case 'college_name': {
                const { College } = require('../models');
                const colleges = await College.findAll({
                    attributes: ['name'],
                    order: [['name', 'ASC']],
                    raw: true
                });
                const uniqueNames = [...new Set(colleges.map(c => c.name).filter(Boolean))];
                return uniqueNames.map(name => ({ value: name, label: name }));
            }

            case 'university_name': {
                const { University } = require('../models');
                const rows = await University.findAll({
                    attributes: ['university_name'],
                    order: [['university_name', 'ASC']],
                    raw: true
                });
                const uniqueNames = [...new Set(rows.map(r => r.university_name).filter(Boolean))];
                return uniqueNames.map(name => ({ value: name, label: name }));
            }

            case 'district_name': {
                const { District } = require('../models');
                const rows = await District.findAll({
                    attributes: ['district_name'],
                    order: [['district_name', 'ASC']],
                    raw: true
                });
                const uniqueNames = [...new Set(rows.map(r => r.district_name).filter(Boolean))];
                return uniqueNames.map(name => ({ value: name, label: name }));
            }

            case 'type_name': {
                const { CollegeType } = require('../models');
                const rows = await CollegeType.findAll({
                    attributes: ['type_name'],
                    order: [['type_name', 'ASC']],
                    raw: true
                });
                const uniqueNames = [...new Set(rows.map(r => r.type_name).filter(Boolean))];
                return uniqueNames.map(name => ({ value: name, label: name }));
            }

            case 'branch_name': {
                const { CollegeCourseBranch } = require('../models');
                const rows = await CollegeCourseBranch.findAll({
                    attributes: ['display_label'],
                    order: [['display_label', 'ASC']],
                    raw: true
                });
                const uniqueNames = [...new Set(rows.map(r => r.display_label).filter(Boolean))];
                return uniqueNames.map(name => ({ value: name, label: name }));
            }

            case 'designation_name': {
                const { Designation } = require('../models');
                const designations = await Designation.findAll({
                    attributes: ['name'],
                    order: [['name', 'ASC']],
                    raw: true
                });
                const uniqueNames = [...new Set(designations.map(d => d.name).filter(Boolean))];
                return uniqueNames.map(name => ({ value: name, label: name }));
            }

            case 'department_name': {
                const { Department } = require('../models');
                const departments = await Department.findAll({
                    attributes: ['name'],
                    order: [['name', 'ASC']],
                    raw: true
                });
                const uniqueNames = [...new Set(departments.map(d => d.name).filter(Boolean))];
                return uniqueNames.map(name => ({ value: name, label: name }));
            }

            case 'course_code': {
                const { CollegeCourse } = require('../models');
                const courses = await CollegeCourse.findAll({
                    attributes: ['course_code'],
                    order: [['course_code', 'ASC']],
                    raw: true
                });
                const uniqueCodes = [...new Set(courses.map(c => c.course_code).filter(Boolean))];
                return uniqueCodes.map(code => ({ value: code, label: code }));
            }

            case 'course_name': {
                const { CollegeCourse } = require('../models');
                const courses = await CollegeCourse.findAll({
                    attributes: ['display_label'],
                    order: [['display_label', 'ASC']],
                    raw: true
                });
                const uniqueLabels = [...new Set(courses.map(c => c.display_label).filter(Boolean))];
                return uniqueLabels.map(label => ({ value: label, label: label }));
            }

            case 'is_postgraduate':
                return [
                    { value: '1', label: 'Yes' },
                    { value: '0', label: 'No' },
                ];

            case 'id':
                return this.getNumberRangeOptions();

            case 'entity_name':
            case 'entity_id':
            case 'entity_view_entity_name': {
                const entityService = require('../services/entity');
                return await entityService.getEntityOptions();
            }

            case 'default_sort_direction':
                return [
                    { value: 'ASC', label: 'ASC' },
                    { value: 'DESC', label: 'DESC' },
                ];

            case 'render_mode':
                return [
                    { value: 'page', label: 'Page' },
                    { value: 'modal', label: 'Modal' },
                ];

            case 'is_active':
            case 'status': {
                if (queryParams.entityCode === 'assessment_candidate_paper_rule' || queryParams.entityCode === 'college' || queryParams.entityCode === 'college_course_branch') {
                    return [
                        { value: '1', label: 'Active' },
                        { value: '0', label: 'Inactive' }
                    ];
                }
                const tableFieldService = require('../services/table/field');
                const entity = queryParams.entityCode || 'question';
                if (entity === 'question_type') {
                    return await tableFieldService.getFieldOptions(entity, 'status');
                }
                const options = await tableFieldService.getFieldOptions(entity, 'is_active');
                if (options && options.length > 0) {
                    return options;
                }
                return [
                    { value: '1', label: 'Active' },
                    { value: '0', label: 'Inactive' }
                ];
            }

            case 'tab_is_active':
                return [
                    { value: '1', label: 'Active' },
                    { value: '0', label: 'Inactive' },
                ];

            case 'group_name':
            case 'group_id': {
                const columnGroupService = require('../services/column/group');
                return await columnGroupService.getGroupOptions();
            }

            case 'is_visible':
            case 'is_default_checked':
            case 'is_default':
            case 'is_enabled':
            case 'is_static':
            case 'is_required':
            case 'is_configurable':
            case 'is_technical':
            case 'is_aicte_approved':
            case 'is_core_tech':
            case 'has_boys_hostel':
            case 'has_girls_hostel':
            case 'has_mess':
            case 'has_transportation':
                return [
                    { value: '1', label: 'Yes' },
                    { value: '0', label: 'No' },
                ];

            case 'alignment':
                return [
                    { value: 'Left', label: 'Left' },
                    { value: 'Right', label: 'Right' },
                    { value: 'Center', label: 'Center' },
                ];

            case 'method':
                return [
                    { value: 'POST', label: 'POST' },
                    { value: 'PUT', label: 'PUT' },
                    { value: 'PATCH', label: 'PATCH' },
                    { value: 'DELETE', label: 'DELETE' },
                ];

            case 'selection_type':
                return [
                    { value: 'multiple', label: 'Multiple' },
                    { value: 'single', label: 'Single' },
                    { value: 'none', label: 'None' },
                ];

            case 'on_success':
                return [
                    { value: 'refresh_grid', label: 'Refresh Grid' },
                    { value: 'redirect', label: 'Redirect' },
                    { value: 'modal', label: 'Modal' },
                    { value: 'none', label: 'None' },
                ];

            case 'field_type':
                return [
                    { value: 'text', label: 'Text' },
                    { value: 'select', label: 'Select' },
                    { value: 'multiselect', label: 'Multi-Select' },
                ];

            case 'source_type':
            case 'options_source':
            case 'option_source':
                return [
                    { value: 'static', label: 'Static' },
                    { value: 'api', label: 'API' },
                ];

            default:
                return [];
        }
    }

    cleanMediaUrls(text) {
        if (!text) return text;
        let cleaned = String(text);
        cleaned = cleaned.replace(/(src=["'])(?:https?:\/\/[^\/]+)?\/?(public\/question\/media\/[^"'\s]+|public\/question_option\/media\/[^"'\s]+)(["'])/gi, '$1$2$3');
        cleaned = cleaned.replace(/(\!\[.*?\]\()(?:https?:\/\/[^\/]+)?\/?(public\/question\/media\/[^)\s]+|public\/question_option\/media\/[^)\s]+)(\))/gi, '$1$2$3');
        cleaned = cleaned.replace(/(?:https?:\/\/[^\/]+)?\/?(public\/question\/media\/[^\s"'>)]+|public\/question_option\/media\/[^\s"'>)]+)/gi, '$1');
        return cleaned;
    }

    prependMediaUrlPrefix(text, baseUrl) {
        return this.cleanMediaUrls(text);
    }
}

module.exports = new Helper();