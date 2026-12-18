'use strict';

module.exports = {
    up: async (queryInterface, Sequelize) => {
        await queryInterface.bulkInsert('district', [
        {
            district_id: 13,
            district_name: "Ahmedabad"
        },
        {
            district_id: 15,
            district_name: "Anand"
        },
        {
            district_id: 7,
            district_name: "Aravalli"
        },
        {
            district_id: 8,
            district_name: "Banaskantha"
        },
        {
            district_id: 2,
            district_name: "Bharuch"
        },
        {
            district_id: 3,
            district_name: "Bhavnagar"
        },
        {
            district_id: 25,
            district_name: "Botad"
        },
        {
            district_id: 5,
            district_name: "Dahod"
        },
        {
            district_id: 11,
            district_name: "Gandhinagar"
        },
        {
            district_id: 20,
            district_name: "Jamnagar"
        },
        {
            district_id: 18,
            district_name: "Junagadh"
        },
        {
            district_id: 17,
            district_name: "Kheda"
        },
        {
            district_id: 4,
            district_name: "Kutch"
        },
        {
            district_id: 23,
            district_name: "Mehsana"
        },
        {
            district_id: 14,
            district_name: "Morbi"
        },
        {
            district_id: 24,
            district_name: "Navsari"
        },
        {
            district_id: 6,
            district_name: "Panchmahal"
        },
        {
            district_id: 9,
            district_name: "Patan"
        },
        {
            district_id: 22,
            district_name: "Porbandar"
        },
        {
            district_id: 10,
            district_name: "Rajkot"
        },
        {
            district_id: 19,
            district_name: "Sabarkantha"
        },
        {
            district_id: 1,
            district_name: "Surat"
        },
        {
            district_id: 21,
            district_name: "Surendranagar"
        },
        {
            district_id: 16,
            district_name: "Vadodara"
        },
        {
            district_id: 12,
            district_name: "Valsad"
        }
    ]);

        await queryInterface.bulkInsert('university', [
        {
            university_id: 6,
            university_name: "Adani University"
        },
        {
            university_id: 8,
            university_name: "Ahmedabad University NAAC A"
        },
        {
            university_id: 9,
            university_name: "Anant National University"
        },
        {
            university_id: 11,
            university_name: "Atmiya University NAAC A"
        },
        {
            university_id: 12,
            university_name: "Bhagwan Mahavir University"
        },
        {
            university_id: 13,
            university_name: "C. U. Shah University, Wadhwan City"
        },
        {
            university_id: 20,
            university_name: "CEPT University"
        },
        {
            university_id: 14,
            university_name: "Charotar University of Science & Technology NAAC A+"
        },
        {
            university_id: 15,
            university_name: "Darshan University"
        },
        {
            university_id: 19,
            university_name: "Dharmsinh Desai University NAAC A"
        },
        {
            university_id: 3,
            university_name: "Dharmsinh Desai University NAAC A+"
        },
        {
            university_id: 16,
            university_name: "Dhirubhai Ambani University NAAC A+"
        },
        {
            university_id: 34,
            university_name: "Dr. Kiran & Pallavi Golbal University"
        },
        {
            university_id: 17,
            university_name: "Dr. Subhash University"
        },
        {
            university_id: 21,
            university_name: "Gandhinagar University"
        },
        {
            university_id: 22,
            university_name: "Ganpat University NAAC A"
        },
        {
            university_id: 23,
            university_name: "GLS University NAAC A+"
        },
        {
            university_id: 25,
            university_name: "Gokul Global University NAAC A"
        },
        {
            university_id: 51,
            university_name: "GSFC University"
        },
        {
            university_id: 1,
            university_name: "Gujarat Technological University NAAC A+"
        },
        {
            university_id: 24,
            university_name: "Gyanmanjari Innovative University"
        },
        {
            university_id: 4,
            university_name: "IITRAM"
        },
        {
            university_id: 48,
            university_name: "Indrashil University"
        },
        {
            university_id: 27,
            university_name: "Indus University NAAC B++"
        },
        {
            university_id: 28,
            university_name: "Institute of Advanced Research, Gandhinagar"
        },
        {
            university_id: 30,
            university_name: "ITM (SLS) Baroda University"
        },
        {
            university_id: 31,
            university_name: "ITM Vocational University NAAC B+"
        },
        {
            university_id: 32,
            university_name: "JG University"
        },
        {
            university_id: 35,
            university_name: "Kadi Sarva Vishwavidyalaya"
        },
        {
            university_id: 57,
            university_name: "Karnavati University NAAC A+"
        },
        {
            university_id: 33,
            university_name: "KN University"
        },
        {
            university_id: 36,
            university_name: "L J University"
        },
        {
            university_id: 37,
            university_name: "Marwadi University NAAC A+"
        },
        {
            university_id: 26,
            university_name: "Monark University"
        },
        {
            university_id: 49,
            university_name: "Navrachana University NAAC A"
        },
        {
            university_id: 29,
            university_name: "Nirma University NAAC A+"
        },
        {
            university_id: 38,
            university_name: "Noble University"
        },
        {
            university_id: 39,
            university_name: "P P Savani University NAAC A+"
        },
        {
            university_id: 40,
            university_name: "Pandit Deendayal Energy University NAAC A++"
        },
        {
            university_id: 41,
            university_name: "Parul University NAAC A++"
        },
        {
            university_id: 50,
            university_name: "Plastindia International University"
        },
        {
            university_id: 42,
            university_name: "R K University NAAC B++"
        },
        {
            university_id: 43,
            university_name: "Rai University NAAC B"
        },
        {
            university_id: 44,
            university_name: "Sankalchand Patel University NAAC A"
        },
        {
            university_id: 45,
            university_name: "SARDAR VALLABHBHAI GLOBAL University"
        },
        {
            university_id: 46,
            university_name: "Sarvajanik University"
        },
        {
            university_id: 18,
            university_name: "Sigma University"
        },
        {
            university_id: 7,
            university_name: "Silver Oak University NAAC A"
        },
        {
            university_id: 54,
            university_name: "Silveroak University NAAC A"
        },
        {
            university_id: 47,
            university_name: "SKIPS University"
        },
        {
            university_id: 52,
            university_name: "Surendranagar University"
        },
        {
            university_id: 55,
            university_name: "Swaminarayan University"
        },
        {
            university_id: 56,
            university_name: "Swarrnim Startup University"
        },
        {
            university_id: 5,
            university_name: "The Charutar Vidya Mandal (CVM) University"
        },
        {
            university_id: 2,
            university_name: "The Maharaja Sayajirao University of Baroda NAAC A+"
        },
        {
            university_id: 10,
            university_name: "Uka Tarsadia University"
        },
        {
            university_id: 53,
            university_name: "UPL University NAAC B++"
        },
        {
            university_id: 58,
            university_name: "Vidhyadeep University"
        }
    ]);

        await queryInterface.bulkInsert('department', [
        {
            department_id: 1,
            name: "Engineering",
            created_at: "2026-06-02 08:56:00",
            update_at: "2026-06-02 08:56:00"
        },
        {
            department_id: 2,
            name: "IT & Softwares",
            created_at: "2026-06-02 08:56:00",
            update_at: "2026-06-15 10:04:01"
        },
        {
            department_id: 3,
            name: "Human Resources",
            created_at: "2026-06-02 08:56:00",
            update_at: "2026-06-02 08:56:00"
        },
        {
            department_id: 4,
            name: "Finance & Accounts",
            created_at: "2026-06-02 08:56:00",
            update_at: "2026-06-15 08:00:53"
        },
        {
            department_id: 5,
            name: "Marketing",
            created_at: "2026-06-02 08:56:00",
            update_at: "2026-06-02 08:56:00"
        },
        {
            department_id: 6,
            name: "Operation",
            created_at: "2026-06-02 08:56:00",
            update_at: "2026-06-15 10:49:34"
        }
    ]);

        await queryInterface.bulkInsert('designation', [
        {
            designation_id: 1,
            name: "Software Engineer",
            is_technical: 1,
            created_at: "2026-06-02 08:56:14",
            update_at: "2026-06-02 08:56:14"
        },
        {
            designation_id: 2,
            name: "Senior Software Engineer",
            is_technical: 1,
            created_at: "2026-06-02 08:56:14",
            update_at: "2026-06-02 08:56:14"
        },
        {
            designation_id: 3,
            name: "Tech Lead",
            is_technical: 1,
            created_at: "2026-06-02 08:56:14",
            update_at: "2026-06-02 08:56:14"
        },
        {
            designation_id: 4,
            name: "QA Engineer",
            is_technical: 0,
            created_at: "2026-06-02 08:56:14",
            update_at: "2026-06-09 01:05:40"
        },
        {
            designation_id: 5,
            name: "DevOps Engineer",
            is_technical: 0,
            created_at: "2026-06-02 08:56:14",
            update_at: "2026-06-09 01:06:01"
        },
        {
            designation_id: 6,
            name: "Data Analyst",
            is_technical: 0,
            created_at: "2026-06-02 08:56:14",
            update_at: "2026-06-09 01:05:46"
        },
        {
            designation_id: 7,
            name: "HR Manager",
            is_technical: 0,
            created_at: "2026-06-02 08:56:14",
            update_at: "2026-06-09 01:05:50"
        },
        {
            designation_id: 8,
            name: "Project Manager",
            is_technical: 0,
            created_at: "2026-06-02 08:56:14",
            update_at: "2026-06-15 07:55:54"
        }
    ]);

        await queryInterface.bulkInsert('difficulty_status', [
        {
            difficulty_status_id: 1,
            code: "EASY",
            display_label: "Easy",
            position: 1,
            created_at: "2026-06-16 09:48:09",
            updated_at: "2026-07-08 12:50:23",
            default_marks: 1,
            bgcolor: "#e8f5e9",
            default_time: 45
        },
        {
            difficulty_status_id: 2,
            code: "MEDIUM",
            display_label: "Medium",
            position: 2,
            created_at: "2026-06-16 09:48:09",
            updated_at: "2026-07-08 12:50:30",
            default_marks: 2,
            bgcolor: "#fff3e0",
            default_time: 75
        },
        {
            difficulty_status_id: 3,
            code: "HARD",
            display_label: "Hard",
            position: 3,
            created_at: "2026-06-16 09:48:09",
            updated_at: "2026-07-08 12:51:35",
            default_marks: 3,
            bgcolor: "#ffebee",
            default_time: 120
        }
    ]);

        await queryInterface.bulkInsert('question_status', [
        {
            status_id: 1,
            status_code: "DRAFT",
            display_label: "Draft Mode",
            is_editable: 1,
            is_selectable: 0,
            created_at: "2026-06-03 07:25:35",
            position: 1,
            next_status_ids: "[3, 5, 1, 4, 2]",
            bgcolor: null,
            is_deletable: 1
        },
        {
            status_id: 2,
            status_code: "UNDER_REVIEW",
            display_label: "Under Review",
            is_editable: 1,
            is_selectable: 0,
            created_at: "2026-06-03 07:25:35",
            position: 2,
            next_status_ids: "[3, 5, 1, 4, 2]",
            bgcolor: null,
            is_deletable: 1
        },
        {
            status_id: 3,
            status_code: "APPROVED",
            display_label: "Approved",
            is_editable: 0,
            is_selectable: 1,
            created_at: "2026-06-03 07:25:35",
            position: 3,
            next_status_ids: "[3, 5, 1, 4, 2]",
            bgcolor: "#ffffff",
            is_deletable: 1
        },
        {
            status_id: 4,
            status_code: "REJECTED",
            display_label: "Rejected",
            is_editable: 1,
            is_selectable: 0,
            created_at: "2026-06-03 07:25:35",
            position: 4,
            next_status_ids: "[3, 5, 1, 4, 2]",
            bgcolor: null,
            is_deletable: 1
        },
        {
            status_id: 5,
            status_code: "ARCHIVED",
            display_label: "Archived",
            is_editable: 0,
            is_selectable: 0,
            created_at: "2026-06-03 07:25:35",
            position: 5,
            next_status_ids: "[3, 5, 1, 4, 2]",
            bgcolor: null,
            is_deletable: 1
        }
    ]);

        await queryInterface.bulkInsert('question_type', [
        {
            question_type_id: 1,
            type_code: "MCQ_SINGLE",
            type_name: "Single Choice",
            input_component: "radio",
            evaluator_engine: "system",
            max_options_allowed: 6,
            config_schema_json: null,
            position: 1,
            status: 1,
            created_at: "2026-06-02 08:56:28",
            update_at: "2026-06-16 13:16:56"
        },
        {
            question_type_id: 2,
            type_code: "MCQ_MULTI",
            type_name: "Multiple Choice",
            input_component: "checkbox",
            evaluator_engine: "system",
            max_options_allowed: 6,
            config_schema_json: null,
            position: 2,
            status: 1,
            created_at: "2026-06-02 08:56:28",
            update_at: "2026-06-16 12:17:58"
        },
        {
            question_type_id: 3,
            type_code: "LONG_TEXT",
            type_name: "Descriptive",
            input_component: "textarea",
            evaluator_engine: "manual",
            max_options_allowed: 0,
            config_schema_json: null,
            position: 3,
            status: 2,
            created_at: "2026-06-02 08:56:28",
            update_at: "2026-06-16 13:17:48"
        },
        {
            question_type_id: 4,
            type_code: "CODING",
            type_name: "Coding Problem",
            input_component: "editor",
            evaluator_engine: "compiler",
            max_options_allowed: 0,
            config_schema_json: null,
            position: 4,
            status: 1,
            created_at: "2026-06-02 08:56:28",
            update_at: "2026-07-01 10:15:16"
        },
        {
            question_type_id: 5,
            type_code: "SQL_QUERY",
            type_name: "SQL Query",
            input_component: "editor",
            evaluator_engine: "sql",
            max_options_allowed: 0,
            config_schema_json: null,
            position: 5,
            status: 1,
            created_at: "2026-06-02 08:56:28",
            update_at: "2026-07-08 13:32:30"
        },
        {
            question_type_id: 6,
            type_code: "ORDERING",
            type_name: "Ordering",
            input_component: "dragdrop",
            evaluator_engine: "system",
            max_options_allowed: 4,
            config_schema_json: null,
            position: 6,
            status: 2,
            created_at: "2026-06-02 08:56:28",
            update_at: "2026-06-17 10:36:24"
        }
    ]);

        await queryInterface.bulkInsert('question_paper_status', [
        {
            status_id: 1,
            status_code: "DRAFT",
            display_label: "Draft",
            created_at: "2026-06-03 07:25:35",
            next_status_ids: "[1, 2, 4]",
            bgcolor: "#eceff1",
            is_editable: 1,
            is_selectable: 1,
            is_deletable: 1
        },
        {
            status_id: 2,
            status_code: "PUBLISHED",
            display_label: "Published & Ready",
            created_at: "2026-06-03 07:25:35",
            next_status_ids: "[3, 1, 2]",
            bgcolor: null,
            is_editable: 1,
            is_selectable: 1,
            is_deletable: 1
        },
        {
            status_id: 3,
            status_code: "ARCHIVED",
            display_label: "Archived",
            created_at: "2026-06-03 07:25:35",
            next_status_ids: "[5]",
            bgcolor: "#b0bec5",
            is_editable: 1,
            is_selectable: 1,
            is_deletable: 1
        }
    ]);

        await queryInterface.bulkInsert('assessment_status', [
        {
            status_id: 1,
            status_code: "DRAFT",
            display_label: "Draft",
            created_at: "2026-06-03 05:14:33",
            updated_at: "2026-07-17 12:58:57",
            position: 1,
            next_status_ids: "[1, 3, 4, 5]",
            bgcolor: "#ffffff",
            is_editable: 1,
            is_selectable: 1,
            is_deletable: 1
        },
        {
            status_id: 3,
            status_code: "PUBLISHED",
            display_label: "Published",
            created_at: "2026-06-03 05:14:33",
            updated_at: "2026-07-17 12:58:57",
            position: 3,
            next_status_ids: "[1, 3, 4, 5]",
            bgcolor: "#2196f3",
            is_editable: 1,
            is_selectable: 1,
            is_deletable: 1
        },
        {
            status_id: 4,
            status_code: "PAUSED",
            display_label: "Temporarily Paused",
            created_at: "2026-06-03 05:14:33",
            updated_at: "2026-07-17 12:58:57",
            position: 5,
            next_status_ids: "[1, 3, 4, 5]",
            bgcolor: "#fba35b",
            is_editable: 1,
            is_selectable: 1,
            is_deletable: 1
        },
        {
            status_id: 5,
            status_code: "COMPLETED",
            display_label: "Completed",
            created_at: "2026-06-03 05:14:33",
            updated_at: "2026-07-17 12:58:57",
            position: 6,
            next_status_ids: "[1, 3, 4, 5]",
            bgcolor: "#aae9d6",
            is_editable: 1,
            is_selectable: 1,
            is_deletable: 1
        }
    ]);

        await queryInterface.bulkInsert('assessment_type', [
        {
            id: 1,
            type_code: "INTERNAL",
            display_label: "Internal Evaluation",
            description: "For corporate, intra-organizational evaluations of existing employees.",
            is_active: 1,
            created_at: "2026-06-11 06:12:58",
            updated_at: "2026-06-11 06:12:58"
        },
        {
            id: 2,
            type_code: "HIRING",
            display_label: "Direct Hiring",
            description: "For general lateral or direct professional recruitment pipelines.",
            is_active: 1,
            created_at: "2026-06-11 06:12:58",
            updated_at: "2026-06-11 06:12:58"
        },
        {
            id: 3,
            type_code: "CAMPUS",
            display_label: "Campus Recruitment",
            description: "For university placement drives targeting academic streams.",
            is_active: 1,
            created_at: "2026-06-11 06:12:58",
            updated_at: "2026-06-11 06:12:58"
        },
        {
            id: 4,
            type_code: "CERTIFICATION",
            display_label: "Formal Certification",
            description: "For formal technical validations or structural benchmarking tracks.",
            is_active: 1,
            created_at: "2026-06-11 06:12:58",
            updated_at: "2026-06-11 06:12:58"
        },
        {
            id: 5,
            type_code: "PRACTICE",
            display_label: "Practice / Mock Exam",
            description: "For non-graded, preparatory mock exam environments.",
            is_active: 1,
            created_at: "2026-06-11 06:12:58",
            updated_at: "2026-06-11 06:12:58"
        }
    ]);

        await queryInterface.bulkInsert('assessment_candidate_status', [
        {
            status_id: 1,
            status_code: "DRAFT",
            display_label: "Registration In Process",
            allow_exam_entry: 0,
            created_at: "2026-06-10 02:00:55",
            position: 1,
            next_status_ids: "[1, 2, 4]",
            bgcolor: "#eceff1",
            is_editable: 1,
            is_selectable: 1,
            is_deletable: 1
        },
        {
            status_id: 2,
            status_code: "REGISTERED",
            display_label: "Registered",
            allow_exam_entry: 0,
            created_at: "2026-06-10 02:00:55",
            position: 2,
            next_status_ids: "[2, 3, 4]",
            bgcolor: "#e3f2fd",
            is_editable: 1,
            is_selectable: 1,
            is_deletable: 1
        },
        {
            status_id: 3,
            status_code: "ELIGIBLE",
            display_label: "Approved For Test",
            allow_exam_entry: 1,
            created_at: "2026-06-10 02:00:55",
            position: 3,
            next_status_ids: "[3, 5, 6]",
            bgcolor: "#bbdefb",
            is_editable: 1,
            is_selectable: 1,
            is_deletable: 1
        },
        {
            status_id: 4,
            status_code: "NOT_ELIGIBLE",
            display_label: "Rejected / Ineligible",
            allow_exam_entry: 0,
            created_at: "2026-06-10 02:00:55",
            position: 4,
            next_status_ids: "[4]",
            bgcolor: "#f89696",
            is_editable: 1,
            is_selectable: 1,
            is_deletable: 1
        },
        {
            status_id: 5,
            status_code: "DISQUALIFIED",
            display_label: "Disqualified / Terminated",
            allow_exam_entry: 0,
            created_at: "2026-06-10 02:00:55",
            position: 5,
            next_status_ids: "[5]",
            bgcolor: "#cfd8dc",
            is_editable: 1,
            is_selectable: 1,
            is_deletable: 1
        }
    ]);

        await queryInterface.bulkInsert('assessment_candidate_paper_status', [
        {
            status_id: 1,
            status_code: "NOT_STARTED",
            display_label: "Not Started Edit Test",
            created_at: "2026-06-03 05:47:15",
            updated_at: "2026-07-03 13:47:16",
            next_status_ids: "[1, 2, 3, 5, 6]",
            bgcolor: "#ffffff",
            is_editable: 1,
            is_selectable: 1,
            is_deletable: 1
        },
        {
            status_id: 2,
            status_code: "IN_PROGRESS",
            display_label: "In Progress",
            created_at: "2026-06-03 05:47:15",
            updated_at: "2026-07-03 13:47:16",
            next_status_ids: "[2, 3, 6]",
            bgcolor: "#fba35b",
            is_editable: 1,
            is_selectable: 1,
            is_deletable: 1
        },
        {
            status_id: 3,
            status_code: "SUBMITTED",
            display_label: "Submitted",
            created_at: "2026-06-03 05:47:15",
            updated_at: "2026-07-03 13:47:16",
            next_status_ids: "[3]",
            bgcolor: "#aae9d6",
            is_editable: 1,
            is_selectable: 1,
            is_deletable: 1
        },
        {
            status_id: 5,
            status_code: "ABSENT",
            display_label: "Absent",
            created_at: "2026-06-03 05:47:15",
            updated_at: "2026-07-03 13:47:16",
            next_status_ids: "[1, 5]",
            bgcolor: "#f0e894",
            is_editable: 1,
            is_selectable: 1,
            is_deletable: 1
        },
        {
            status_id: 6,
            status_code: "DISQUALIFIED",
            display_label: "Disqualified",
            created_at: "2026-06-03 05:47:15",
            updated_at: "2026-07-03 13:47:16",
            next_status_ids: "[6]",
            bgcolor: "#f89696",
            is_editable: 1,
            is_selectable: 1,
            is_deletable: 1
        }
    ]);

        await queryInterface.bulkInsert('assessment_candidate_result_status', [
        {
            status_id: 1,
            status_code: "PENDING",
            display_label: "Pending Review",
            next_status_ids: "[2, 3]",
            bgcolor: "#eff6ff",
            created_at: "2026-07-14 05:59:59"
        },
        {
            status_id: 2,
            status_code: "DISQUALIFIED",
            display_label: "Disqualified",
            next_status_ids: "[]",
            bgcolor: "#fef2f2",
            created_at: "2026-07-14 05:59:59"
        },
        {
            status_id: 3,
            status_code: "SHORTLISTED",
            display_label: "Shortlisted",
            next_status_ids: "[]",
            bgcolor: "#f0fdf4",
            created_at: "2026-07-14 05:59:59"
        }
    ]);

        await queryInterface.bulkInsert('assessment_violation_type', [
        {
            violation_type_id: 1,
            violation_code: "TAB_SWITCH",
            violation_name: "Browser Tab Switch Action Encountered",
            description: "Candidate switched to another browser tab or window.",
            is_active: 1,
            created_at: "2026-06-25 13:30:52",
            updated_at: "2026-06-25 13:30:52"
        },
        {
            violation_type_id: 2,
            violation_code: "WINDOW_BLUR",
            violation_name: "Desktop Operating System Application Focus Interruption",
            description: "Candidate interacted with an external app like Discord or ChatGPT.",
            is_active: 1,
            created_at: "2026-06-25 13:30:52",
            updated_at: "2026-06-25 13:30:52"
        },
        {
            violation_type_id: 3,
            violation_code: "FULLSCREEN_EXIT",
            violation_name: "Workspace Primary Fullscreen Layer Exit Escape Event",
            description: "Candidate escaped or minimized full-screen view mode.",
            is_active: 1,
            created_at: "2026-06-25 13:30:52",
            updated_at: "2026-06-25 13:30:52"
        },
        {
            violation_type_id: 4,
            violation_code: "COPY",
            violation_name: "Clipboard Copy Command Intercept Event",
            description: "Candidate attempted to copy structural exam question text.",
            is_active: 1,
            created_at: "2026-06-25 13:30:52",
            updated_at: "2026-06-25 13:30:52"
        },
        {
            violation_type_id: 5,
            violation_code: "PASTE",
            violation_name: "Clipboard Paste Command Intercept Event",
            description: "Candidate tried to paste external content into a response field.",
            is_active: 1,
            created_at: "2026-06-25 13:30:52",
            updated_at: "2026-06-25 13:30:52"
        },
        {
            violation_type_id: 6,
            violation_code: "CUT",
            violation_name: "Clipboard Cut Command Intercept Event",
            description: "Candidate attempted to cut text content out of the input models.",
            is_active: 1,
            created_at: "2026-06-25 13:30:52",
            updated_at: "2026-06-25 13:30:52"
        },
        {
            violation_type_id: 7,
            violation_code: "RIGHT_CLICK",
            violation_name: "Context Menu Request Intercept Event",
            description: "Candidate attempted to open the browser inspect tool using right-click.",
            is_active: 1,
            created_at: "2026-06-25 13:30:52",
            updated_at: "2026-06-25 13:30:52"
        },
        {
            violation_type_id: 8,
            violation_code: "PRINT_SCREEN",
            violation_name: "System Screen Capture Key Intercept Trigger",
            description: "Candidate attempted to snapshot screen contents via PrintScreen or snippet bindings.",
            is_active: 1,
            created_at: "2026-06-25 13:30:52",
            updated_at: "2026-06-25 13:30:52"
        },
        {
            violation_type_id: 9,
            violation_code: "DEVTOOLS_OPEN",
            violation_name: "Browser Developer Panel Workspace Open Intercept Event",
            description: "Candidate opened F12 Inspect Element panels to inspect source objects.",
            is_active: 1,
            created_at: "2026-06-25 13:30:52",
            updated_at: "2026-06-25 13:30:52"
        },
        {
            violation_type_id: 10,
            violation_code: "CAMERA_DENIED",
            violation_name: "WebRTC Camera Stream Driver Permission Block Event",
            description: "Candidate revoked or denied permissions to their webcam connection stream.",
            is_active: 1,
            created_at: "2026-06-25 13:30:52",
            updated_at: "2026-06-30 06:21:10"
        },
        {
            violation_type_id: 11,
            violation_code: "CAMERA_DISCONNECTED",
            violation_name: "WebRTC Camera Device Interface Disconnect Interruption",
            description: "The active webcam hardware was unplugged or stopped streaming video inputs.",
            is_active: 1,
            created_at: "2026-06-25 13:30:52",
            updated_at: "2026-06-30 06:21:10"
        },
        {
            violation_type_id: 12,
            violation_code: "MICROPHONE_DENIED",
            violation_name: "WebRTC Audio Stream Driver Permission Block Event",
            description: "Candidate blocked microphone access permissions.",
            is_active: 1,
            created_at: "2026-06-25 13:30:52",
            updated_at: "2026-06-25 13:30:52"
        },
        {
            violation_type_id: 13,
            violation_code: "MICROPHONE_DISCONNECTED",
            violation_name: "WebRTC Audio Device Interface Disconnect Interruption",
            description: "The audio interface dropped offline or disconnected during testing.",
            is_active: 1,
            created_at: "2026-06-25 13:30:52",
            updated_at: "2026-06-25 13:30:52"
        },
        {
            violation_type_id: 14,
            violation_code: "SCREEN_SHARE_DENIED",
            violation_name: "WebRTC Monitor Cast Stream Permission Block Event",
            description: "Candidate refused permission to share their monitor view display.",
            is_active: 1,
            created_at: "2026-06-25 13:30:52",
            updated_at: "2026-06-25 13:30:52"
        },
        {
            violation_type_id: 15,
            violation_code: "SCREEN_SHARE_STOPPED",
            violation_name: "WebRTC Monitor Cast Stream Source Close Interruption",
            description: "Candidate manually clicked \"Stop Sharing\" on the browser display banner.",
            is_active: 1,
            created_at: "2026-06-25 13:30:52",
            updated_at: "2026-06-25 13:30:52"
        },
        {
            violation_type_id: 16,
            violation_code: "NETWORK_DISCONNECTED",
            violation_name: "Database Communication Pipeline Transport Connection Drop",
            description: "Candidate lost internet connectivity, causing the client socket connection to drop.",
            is_active: 1,
            created_at: "2026-06-25 13:30:52",
            updated_at: "2026-06-25 13:30:52"
        },
        {
            violation_type_id: 17,
            violation_code: "MULTIPLE_FACE_DETECTED",
            violation_name: "AI Computer Vision Multi-Face Detection Alarm Frame",
            description: "Webcam analysis flagged an extra person sitting next to the candidate.",
            is_active: 1,
            created_at: "2026-06-25 13:30:52",
            updated_at: "2026-06-30 06:21:10"
        },
        {
            violation_type_id: 18,
            violation_code: "NO_FACE_DETECTED",
            violation_name: "AI Computer Vision Empty Horizon Frame Alarm Frame",
            description: "Webcam analysis flagged that the candidate stepped away or blocked the lens.",
            is_active: 1,
            created_at: "2026-06-25 13:30:52",
            updated_at: "2026-06-30 06:21:10"
        },
        {
            violation_type_id: 19,
            violation_code: "MULTIPLE_MONITOR_DETECTED",
            violation_name: "Extended Desktop Display Interface Detection Interruption",
            description: "System identified secondary monitor connections via system hardware checks.",
            is_active: 1,
            created_at: "2026-06-25 13:30:52",
            updated_at: "2026-06-25 13:30:52"
        }
    ]);

        await queryInterface.bulkInsert('candidate_status', [
        {
            status_id: 1,
            status_code: "DRAFT",
            display_label: "Registration In-Progress",
            created_at: "2026-06-04 00:10:45",
            next_status_ids: "[1, 2]",
            bgcolor: "#ffffff",
            is_editable: 1,
            is_selectable: 1,
            is_deletable: 1
        },
        {
            status_id: 2,
            status_code: "SUBMITTED",
            display_label: "Registration Done",
            created_at: "2026-06-04 00:10:45",
            next_status_ids: "[2]",
            bgcolor: "#aae9d6",
            is_editable: 1,
            is_selectable: 1,
            is_deletable: 1
        }
    ]);

        await queryInterface.bulkInsert('candidate_type', [
        {
            candidate_type_id: 1,
            candidate_type_code: "CAMPUS",
            candidate_type_name: "Campus",
            description: "College/University Students",
            is_active: 1,
            created_at: "2026-06-02 08:54:29",
            update_at: "2026-06-02 08:54:29"
        },
        {
            candidate_type_id: 2,
            candidate_type_code: "INTERNAL",
            candidate_type_name: "Internal",
            description: "Existing Company Employees",
            is_active: 1,
            created_at: "2026-06-02 08:54:29",
            update_at: "2026-06-02 08:54:29"
        },
        {
            candidate_type_id: 3,
            candidate_type_code: "EXTERNAL",
            candidate_type_name: "External",
            description: "Experienced Candidates from Outside",
            is_active: 1,
            created_at: "2026-06-02 08:54:29",
            update_at: "2026-06-02 08:54:29"
        }
    ]);

        await queryInterface.bulkInsert('execution_environments', [
        {
            id: 1,
            runtime_name: "Assembly (NASM 2.14.02)",
            runtime_code: "assembly_nasm",
            runtime_type: "programming_language",
            judge0_language_id: 45,
            judge0_language_name: "Assembly (NASM 2.14.02)",
            monaco_language_id: "assembly",
            file_extension: ".asm",
            version: "2.14.02",
            supports_stdin: 1,
            supports_function_mode: 0,
            is_supported_in_judge0: 1,
            is_supported_in_monaco: 0,
            is_working: 1,
            is_active: 0,
            created_at: "2026-07-01 10:18:05",
            updated_at: "2026-07-16 13:46:56",
            execution_engine: "judge0",
            execution_api_url: null,
            data_type: null
        },
        {
            id: 2,
            runtime_name: "Bash (5.0.0)",
            runtime_code: "bash",
            runtime_type: "shell",
            judge0_language_id: 46,
            judge0_language_name: "Bash (5.0.0)",
            monaco_language_id: "shell",
            file_extension: ".sh",
            version: "5.0.0",
            supports_stdin: 1,
            supports_function_mode: 1,
            is_supported_in_judge0: 1,
            is_supported_in_monaco: 1,
            is_working: 1,
            is_active: 0,
            created_at: "2026-07-01 10:18:05",
            updated_at: "2026-07-16 13:46:56",
            execution_engine: "judge0",
            execution_api_url: null,
            data_type: "{\"float\": \"float\", \"string\": \"string\", \"boolean\": \"bool\", \"integer\": \"integer\"}"
        },
        {
            id: 3,
            runtime_name: "Basic (FBC 1.07.1)",
            runtime_code: "basic",
            runtime_type: "programming_language",
            judge0_language_id: 47,
            judge0_language_name: "Basic (FBC 1.07.1)",
            monaco_language_id: "vb",
            file_extension: ".bas",
            version: "1.07.1",
            supports_stdin: 1,
            supports_function_mode: 0,
            is_supported_in_judge0: 1,
            is_supported_in_monaco: 1,
            is_working: 1,
            is_active: 0,
            created_at: "2026-07-01 10:18:05",
            updated_at: "2026-07-16 13:46:56",
            execution_engine: "judge0",
            execution_api_url: null,
            data_type: "{\"float\": \"Double\", \"string\": \"String\", \"boolean\": \"Boolean\", \"integer\": \"Integer\"}"
        },
        {
            id: 4,
            runtime_name: "C (GCC 7.4.0)",
            runtime_code: "c_gcc7",
            runtime_type: "programming_language",
            judge0_language_id: 48,
            judge0_language_name: "C (GCC 7.4.0)",
            monaco_language_id: "c",
            file_extension: ".c",
            version: "7.4.0",
            supports_stdin: 1,
            supports_function_mode: 1,
            is_supported_in_judge0: 1,
            is_supported_in_monaco: 1,
            is_working: 0,
            is_active: 0,
            created_at: "2026-07-01 10:18:05",
            updated_at: "2026-07-16 13:46:56",
            execution_engine: "judge0",
            execution_api_url: null,
            data_type: "{\"float\": \"double\", \"string\": \"char*\", \"boolean\": \"bool\", \"integer\": \"int\"}"
        },
        {
            id: 5,
            runtime_name: "C (GCC 8.3.0)",
            runtime_code: "c_gcc8",
            runtime_type: "programming_language",
            judge0_language_id: 49,
            judge0_language_name: "C (GCC 8.3.0)",
            monaco_language_id: "c",
            file_extension: ".c",
            version: "8.3.0",
            supports_stdin: 1,
            supports_function_mode: 1,
            is_supported_in_judge0: 1,
            is_supported_in_monaco: 1,
            is_working: 0,
            is_active: 0,
            created_at: "2026-07-01 10:18:05",
            updated_at: "2026-07-16 13:46:56",
            execution_engine: "judge0",
            execution_api_url: null,
            data_type: "{\"float\": \"double\", \"string\": \"char*\", \"boolean\": \"bool\", \"integer\": \"int\"}"
        },
        {
            id: 6,
            runtime_name: "C (GCC 9.2.0)",
            runtime_code: "c_gcc9",
            runtime_type: "programming_language",
            judge0_language_id: 50,
            judge0_language_name: "C (GCC 9.2.0)",
            monaco_language_id: "c",
            file_extension: ".c",
            version: "9.2.0",
            supports_stdin: 1,
            supports_function_mode: 1,
            is_supported_in_judge0: 1,
            is_supported_in_monaco: 1,
            is_working: 1,
            is_active: 1,
            created_at: "2026-07-01 10:18:05",
            updated_at: "2026-07-16 13:46:56",
            execution_engine: "judge0",
            execution_api_url: null,
            data_type: "{\"float\": \"double\", \"string\": \"char*\", \"boolean\": \"bool\", \"integer\": \"int\"}"
        },
        {
            id: 7,
            runtime_name: "C (Clang 7.0.1)",
            runtime_code: "c_clang",
            runtime_type: "programming_language",
            judge0_language_id: 75,
            judge0_language_name: "C (Clang 7.0.1)",
            monaco_language_id: "c",
            file_extension: ".c",
            version: "7.0.1",
            supports_stdin: 1,
            supports_function_mode: 1,
            is_supported_in_judge0: 1,
            is_supported_in_monaco: 1,
            is_working: 0,
            is_active: 0,
            created_at: "2026-07-01 10:18:05",
            updated_at: "2026-07-16 13:46:56",
            execution_engine: "judge0",
            execution_api_url: null,
            data_type: "{\"float\": \"double\", \"string\": \"char*\", \"boolean\": \"bool\", \"integer\": \"int\"}"
        },
        {
            id: 8,
            runtime_name: "C++ (GCC 7.4.0)",
            runtime_code: "cpp_gcc7",
            runtime_type: "programming_language",
            judge0_language_id: 52,
            judge0_language_name: "C++ (GCC 7.4.0)",
            monaco_language_id: "cpp",
            file_extension: ".cpp",
            version: "7.4.0",
            supports_stdin: 1,
            supports_function_mode: 1,
            is_supported_in_judge0: 1,
            is_supported_in_monaco: 1,
            is_working: 0,
            is_active: 0,
            created_at: "2026-07-01 10:18:05",
            updated_at: "2026-07-16 13:46:56",
            execution_engine: "judge0",
            execution_api_url: null,
            data_type: "{\"float\": \"double\", \"string\": \"string\", \"boolean\": \"bool\", \"integer\": \"int\"}"
        },
        {
            id: 9,
            runtime_name: "C++ (GCC 8.3.0)",
            runtime_code: "cpp_gcc8",
            runtime_type: "programming_language",
            judge0_language_id: 53,
            judge0_language_name: "C++ (GCC 8.3.0)",
            monaco_language_id: "cpp",
            file_extension: ".cpp",
            version: "8.3.0",
            supports_stdin: 1,
            supports_function_mode: 1,
            is_supported_in_judge0: 1,
            is_supported_in_monaco: 1,
            is_working: 0,
            is_active: 0,
            created_at: "2026-07-01 10:18:05",
            updated_at: "2026-07-16 13:46:56",
            execution_engine: "judge0",
            execution_api_url: null,
            data_type: "{\"float\": \"double\", \"string\": \"string\", \"boolean\": \"bool\", \"integer\": \"int\"}"
        },
        {
            id: 10,
            runtime_name: "C++ (GCC 9.2.0)",
            runtime_code: "cpp_gcc9",
            runtime_type: "programming_language",
            judge0_language_id: 54,
            judge0_language_name: "C++ (GCC 9.2.0)",
            monaco_language_id: "cpp",
            file_extension: ".cpp",
            version: "9.2.0",
            supports_stdin: 1,
            supports_function_mode: 1,
            is_supported_in_judge0: 1,
            is_supported_in_monaco: 1,
            is_working: 1,
            is_active: 1,
            created_at: "2026-07-01 10:18:05",
            updated_at: "2026-07-16 13:46:56",
            execution_engine: "judge0",
            execution_api_url: null,
            data_type: "{\"float\": \"double\", \"string\": \"string\", \"boolean\": \"bool\", \"integer\": \"int\"}"
        },
        {
            id: 11,
            runtime_name: "C++ (Clang 7.0.1)",
            runtime_code: "cpp_clang",
            runtime_type: "programming_language",
            judge0_language_id: 76,
            judge0_language_name: "C++ (Clang 7.0.1)",
            monaco_language_id: "cpp",
            file_extension: ".cpp",
            version: "7.0.1",
            supports_stdin: 1,
            supports_function_mode: 1,
            is_supported_in_judge0: 1,
            is_supported_in_monaco: 1,
            is_working: 0,
            is_active: 0,
            created_at: "2026-07-01 10:18:05",
            updated_at: "2026-07-16 13:46:56",
            execution_engine: "judge0",
            execution_api_url: null,
            data_type: "{\"float\": \"double\", \"string\": \"string\", \"boolean\": \"bool\", \"integer\": \"int\"}"
        },
        {
            id: 12,
            runtime_name: "C# (Mono 6.6.0.161)",
            runtime_code: "csharp_mono",
            runtime_type: "programming_language",
            judge0_language_id: 51,
            judge0_language_name: "C# (Mono 6.6.0.161)",
            monaco_language_id: "csharp",
            file_extension: ".cs",
            version: "6.6.0.161",
            supports_stdin: 1,
            supports_function_mode: 1,
            is_supported_in_judge0: 1,
            is_supported_in_monaco: 1,
            is_working: 1,
            is_active: 0,
            created_at: "2026-07-01 10:18:05",
            updated_at: "2026-07-16 13:46:56",
            execution_engine: "judge0",
            execution_api_url: null,
            data_type: "{\"float\": \"double\", \"string\": \"string\", \"boolean\": \"bool\", \"integer\": \"int\"}"
        },
        {
            id: 13,
            runtime_name: "Clojure (1.10.1)",
            runtime_code: "clojure",
            runtime_type: "programming_language",
            judge0_language_id: 86,
            judge0_language_name: "Clojure (1.10.1)",
            monaco_language_id: "clojure",
            file_extension: ".clj",
            version: "1.10.1",
            supports_stdin: 1,
            supports_function_mode: 0,
            is_supported_in_judge0: 1,
            is_supported_in_monaco: 1,
            is_working: 1,
            is_active: 0,
            created_at: "2026-07-01 10:18:05",
            updated_at: "2026-07-16 13:46:56",
            execution_engine: "judge0",
            execution_api_url: null,
            data_type: "{\"float\": \"double\", \"string\": \"String\", \"boolean\": \"boolean\", \"integer\": \"long\"}"
        },
        {
            id: 14,
            runtime_name: "COBOL (GnuCOBOL 2.2)",
            runtime_code: "cobol",
            runtime_type: "programming_language",
            judge0_language_id: 77,
            judge0_language_name: "COBOL (GnuCOBOL 2.2)",
            monaco_language_id: "cobol",
            file_extension: ".cbl",
            version: 2.2,
            supports_stdin: 1,
            supports_function_mode: 0,
            is_supported_in_judge0: 1,
            is_supported_in_monaco: 0,
            is_working: 1,
            is_active: 0,
            created_at: "2026-07-01 10:18:05",
            updated_at: "2026-07-16 13:46:56",
            execution_engine: "judge0",
            execution_api_url: null,
            data_type: "{\"float\": \"COMP-1\", \"string\": \"PIC X\", \"boolean\": \"BOOLEAN\", \"integer\": \"PIC 9\"}"
        },
        {
            id: 15,
            runtime_name: "Common Lisp (SBCL 2.0.0)",
            runtime_code: "common_lisp",
            runtime_type: "programming_language",
            judge0_language_id: 55,
            judge0_language_name: "Common Lisp (SBCL 2.0.0)",
            monaco_language_id: "lisp",
            file_extension: ".lisp",
            version: "2.0.0",
            supports_stdin: 1,
            supports_function_mode: 0,
            is_supported_in_judge0: 1,
            is_supported_in_monaco: 0,
            is_working: 1,
            is_active: 0,
            created_at: "2026-07-01 10:18:05",
            updated_at: "2026-07-16 13:46:56",
            execution_engine: "judge0",
            execution_api_url: null,
            data_type: "{\"float\": \"float\", \"string\": \"string\", \"boolean\": \"t/nil\", \"integer\": \"integer\"}"
        },
        {
            id: 16,
            runtime_name: "D (DMD 2.089.1)",
            runtime_code: "d",
            runtime_type: "programming_language",
            judge0_language_id: 56,
            judge0_language_name: "D (DMD 2.089.1)",
            monaco_language_id: "d",
            file_extension: ".d",
            version: "2.089.1",
            supports_stdin: 1,
            supports_function_mode: 0,
            is_supported_in_judge0: 1,
            is_supported_in_monaco: 0,
            is_working: 1,
            is_active: 0,
            created_at: "2026-07-01 10:18:05",
            updated_at: "2026-07-16 13:46:56",
            execution_engine: "judge0",
            execution_api_url: null,
            data_type: "{\"float\": \"double\", \"string\": \"string\", \"boolean\": \"bool\", \"integer\": \"int\"}"
        },
        {
            id: 17,
            runtime_name: "Elixir (1.9.4)",
            runtime_code: "elixir",
            runtime_type: "programming_language",
            judge0_language_id: 57,
            judge0_language_name: "Elixir (1.9.4)",
            monaco_language_id: "elixir",
            file_extension: ".ex",
            version: "1.9.4",
            supports_stdin: 1,
            supports_function_mode: 0,
            is_supported_in_judge0: 1,
            is_supported_in_monaco: 1,
            is_working: 1,
            is_active: 0,
            created_at: "2026-07-01 10:18:05",
            updated_at: "2026-07-16 13:46:56",
            execution_engine: "judge0",
            execution_api_url: null,
            data_type: "{\"float\": \"float\", \"string\": \"String\", \"boolean\": \"boolean\", \"integer\": \"integer\"}"
        },
        {
            id: 18,
            runtime_name: "Erlang (OTP 22.2)",
            runtime_code: "erlang",
            runtime_type: "programming_language",
            judge0_language_id: 58,
            judge0_language_name: "Erlang (OTP 22.2)",
            monaco_language_id: "erlang",
            file_extension: ".erl",
            version: "OTP 22.2",
            supports_stdin: 1,
            supports_function_mode: 0,
            is_supported_in_judge0: 1,
            is_supported_in_monaco: 0,
            is_working: 1,
            is_active: 0,
            created_at: "2026-07-01 10:18:05",
            updated_at: "2026-07-16 13:46:56",
            execution_engine: "judge0",
            execution_api_url: null,
            data_type: "{\"float\": \"float\", \"string\": \"binary\", \"boolean\": \"atom\", \"integer\": \"integer\"}"
        },
        {
            id: 19,
            runtime_name: "Executable",
            runtime_code: "executable",
            runtime_type: "other",
            judge0_language_id: 44,
            judge0_language_name: "Executable",
            monaco_language_id: "plaintext",
            file_extension: 0,
            version: 0,
            supports_stdin: 1,
            supports_function_mode: 0,
            is_supported_in_judge0: 1,
            is_supported_in_monaco: 1,
            is_working: 1,
            is_active: 0,
            created_at: "2026-07-01 10:18:05",
            updated_at: "2026-07-16 13:46:56",
            execution_engine: "judge0",
            execution_api_url: null,
            data_type: null
        },
        {
            id: 20,
            runtime_name: "F# (.NET Core SDK 3.1.202)",
            runtime_code: "fsharp",
            runtime_type: "programming_language",
            judge0_language_id: 87,
            judge0_language_name: "F# (.NET Core SDK 3.1.202)",
            monaco_language_id: "fsharp",
            file_extension: ".fs",
            version: "3.1.202",
            supports_stdin: 1,
            supports_function_mode: 0,
            is_supported_in_judge0: 1,
            is_supported_in_monaco: 1,
            is_working: 1,
            is_active: 0,
            created_at: "2026-07-01 10:18:05",
            updated_at: "2026-07-16 13:46:56",
            execution_engine: "judge0",
            execution_api_url: null,
            data_type: "{\"float\": \"double\", \"string\": \"string\", \"boolean\": \"bool\", \"integer\": \"int\"}"
        },
        {
            id: 21,
            runtime_name: "Fortran (GFortran 9.2.0)",
            runtime_code: "fortran",
            runtime_type: "programming_language",
            judge0_language_id: 59,
            judge0_language_name: "Fortran (GFortran 9.2.0)",
            monaco_language_id: "fortran",
            file_extension: ".f90",
            version: "9.2.0",
            supports_stdin: 1,
            supports_function_mode: 0,
            is_supported_in_judge0: 1,
            is_supported_in_monaco: 0,
            is_working: 1,
            is_active: 0,
            created_at: "2026-07-01 10:18:05",
            updated_at: "2026-07-16 13:46:56",
            execution_engine: "judge0",
            execution_api_url: null,
            data_type: "{\"float\": \"real\", \"string\": \"character\", \"boolean\": \"logical\", \"integer\": \"integer\"}"
        },
        {
            id: 22,
            runtime_name: "Go (1.13.5)",
            runtime_code: "go",
            runtime_type: "programming_language",
            judge0_language_id: 60,
            judge0_language_name: "Go (1.13.5)",
            monaco_language_id: "go",
            file_extension: ".go",
            version: "1.13.5",
            supports_stdin: 1,
            supports_function_mode: 1,
            is_supported_in_judge0: 1,
            is_supported_in_monaco: 1,
            is_working: 1,
            is_active: 0,
            created_at: "2026-07-01 10:18:05",
            updated_at: "2026-07-16 13:46:56",
            execution_engine: "judge0",
            execution_api_url: null,
            data_type: "{\"float\": \"float64\", \"string\": \"string\", \"boolean\": \"bool\", \"integer\": \"int\"}"
        },
        {
            id: 23,
            runtime_name: "Groovy (3.0.3)",
            runtime_code: "groovy",
            runtime_type: "programming_language",
            judge0_language_id: 88,
            judge0_language_name: "Groovy (3.0.3)",
            monaco_language_id: "groovy",
            file_extension: ".groovy",
            version: "3.0.3",
            supports_stdin: 1,
            supports_function_mode: 0,
            is_supported_in_judge0: 1,
            is_supported_in_monaco: 1,
            is_working: 1,
            is_active: 0,
            created_at: "2026-07-01 10:18:05",
            updated_at: "2026-07-16 13:46:56",
            execution_engine: "judge0",
            execution_api_url: null,
            data_type: "{\"float\": \"double\", \"string\": \"String\", \"boolean\": \"boolean\", \"integer\": \"int\"}"
        },
        {
            id: 24,
            runtime_name: "Haskell (GHC 8.8.1)",
            runtime_code: "haskell",
            runtime_type: "programming_language",
            judge0_language_id: 61,
            judge0_language_name: "Haskell (GHC 8.8.1)",
            monaco_language_id: "haskell",
            file_extension: ".hs",
            version: "8.8.1",
            supports_stdin: 1,
            supports_function_mode: 0,
            is_supported_in_judge0: 1,
            is_supported_in_monaco: 0,
            is_working: 1,
            is_active: 0,
            created_at: "2026-07-01 10:18:05",
            updated_at: "2026-07-16 13:46:56",
            execution_engine: "judge0",
            execution_api_url: null,
            data_type: "{\"float\": \"Double\", \"string\": \"String\", \"boolean\": \"Bool\", \"integer\": \"Int\"}"
        },
        {
            id: 25,
            runtime_name: "Java (OpenJDK 13.0.1)",
            runtime_code: "java",
            runtime_type: "programming_language",
            judge0_language_id: 62,
            judge0_language_name: "Java (OpenJDK 13.0.1)",
            monaco_language_id: "java",
            file_extension: ".java",
            version: "13.0.1",
            supports_stdin: 1,
            supports_function_mode: 1,
            is_supported_in_judge0: 1,
            is_supported_in_monaco: 1,
            is_working: 1,
            is_active: 0,
            created_at: "2026-07-01 10:18:05",
            updated_at: "2026-07-16 13:46:56",
            execution_engine: "judge0",
            execution_api_url: null,
            data_type: "{\"float\": \"double\", \"string\": \"String\", \"boolean\": \"boolean\", \"integer\": \"int\"}"
        },
        {
            id: 26,
            runtime_name: "JavaScript (Node.js 12.14.0)",
            runtime_code: "javascript",
            runtime_type: "scripting",
            judge0_language_id: 63,
            judge0_language_name: "JavaScript (Node.js 12.14.0)",
            monaco_language_id: "javascript",
            file_extension: ".js",
            version: "12.14.0",
            supports_stdin: 1,
            supports_function_mode: 1,
            is_supported_in_judge0: 1,
            is_supported_in_monaco: 1,
            is_working: 1,
            is_active: 1,
            created_at: "2026-07-01 10:18:05",
            updated_at: "2026-07-16 13:46:56",
            execution_engine: "custom_api",
            execution_api_url: "/questions/run-node-code",
            data_type: "{\"float\": \"number\", \"string\": \"string\", \"boolean\": \"boolean\", \"integer\": \"number\"}"
        },
        {
            id: 27,
            runtime_name: "Kotlin (1.3.70)",
            runtime_code: "kotlin",
            runtime_type: "programming_language",
            judge0_language_id: 78,
            judge0_language_name: "Kotlin (1.3.70)",
            monaco_language_id: "kotlin",
            file_extension: ".kt",
            version: "1.3.70",
            supports_stdin: 1,
            supports_function_mode: 0,
            is_supported_in_judge0: 1,
            is_supported_in_monaco: 1,
            is_working: 1,
            is_active: 0,
            created_at: "2026-07-01 10:18:05",
            updated_at: "2026-07-16 13:46:56",
            execution_engine: "judge0",
            execution_api_url: null,
            data_type: "{\"float\": \"Double\", \"string\": \"String\", \"boolean\": \"Boolean\", \"integer\": \"Int\"}"
        },
        {
            id: 28,
            runtime_name: "Lua (5.3.5)",
            runtime_code: "lua",
            runtime_type: "scripting",
            judge0_language_id: 64,
            judge0_language_name: "Lua (5.3.5)",
            monaco_language_id: "lua",
            file_extension: ".lua",
            version: "5.3.5",
            supports_stdin: 1,
            supports_function_mode: 0,
            is_supported_in_judge0: 1,
            is_supported_in_monaco: 1,
            is_working: 1,
            is_active: 0,
            created_at: "2026-07-01 10:18:05",
            updated_at: "2026-07-16 13:46:56",
            execution_engine: "judge0",
            execution_api_url: null,
            data_type: "{\"float\": \"number\", \"string\": \"string\", \"boolean\": \"boolean\", \"integer\": \"integer\"}"
        },
        {
            id: 29,
            runtime_name: "Multi-file program",
            runtime_code: "multi_file",
            runtime_type: "other",
            judge0_language_id: 89,
            judge0_language_name: "Multi-file program",
            monaco_language_id: "plaintext",
            file_extension: 0,
            version: 0,
            supports_stdin: 1,
            supports_function_mode: 0,
            is_supported_in_judge0: 1,
            is_supported_in_monaco: 1,
            is_working: 0,
            is_active: 0,
            created_at: "2026-07-01 10:18:05",
            updated_at: "2026-07-01 10:18:05",
            execution_engine: "judge0",
            execution_api_url: null,
            data_type: null
        },
        {
            id: 30,
            runtime_name: "Objective-C (Clang 7.0.1)",
            runtime_code: "objective_c",
            runtime_type: "programming_language",
            judge0_language_id: 79,
            judge0_language_name: "Objective-C (Clang 7.0.1)",
            monaco_language_id: "objective-c",
            file_extension: ".m",
            version: "7.0.1",
            supports_stdin: 1,
            supports_function_mode: 0,
            is_supported_in_judge0: 1,
            is_supported_in_monaco: 1,
            is_working: 1,
            is_active: 0,
            created_at: "2026-07-01 10:18:05",
            updated_at: "2026-07-16 13:46:56",
            execution_engine: "judge0",
            execution_api_url: null,
            data_type: "{\"float\": \"double\", \"string\": \"NSString*\", \"boolean\": \"BOOL\", \"integer\": \"int\"}"
        },
        {
            id: 31,
            runtime_name: "OCaml (4.09.0)",
            runtime_code: "ocaml",
            runtime_type: "programming_language",
            judge0_language_id: 65,
            judge0_language_name: "OCaml (4.09.0)",
            monaco_language_id: "ocaml",
            file_extension: ".ml",
            version: "4.09.0",
            supports_stdin: 1,
            supports_function_mode: 0,
            is_supported_in_judge0: 1,
            is_supported_in_monaco: 0,
            is_working: 1,
            is_active: 0,
            created_at: "2026-07-01 10:18:05",
            updated_at: "2026-07-16 13:46:56",
            execution_engine: "judge0",
            execution_api_url: null,
            data_type: "{\"float\": \"float\", \"string\": \"string\", \"boolean\": \"bool\", \"integer\": \"int\"}"
        },
        {
            id: 32,
            runtime_name: "Octave (5.1.0)",
            runtime_code: "octave",
            runtime_type: "programming_language",
            judge0_language_id: 66,
            judge0_language_name: "Octave (5.1.0)",
            monaco_language_id: "matlab",
            file_extension: ".m",
            version: "5.1.0",
            supports_stdin: 1,
            supports_function_mode: 0,
            is_supported_in_judge0: 1,
            is_supported_in_monaco: 0,
            is_working: 1,
            is_active: 0,
            created_at: "2026-07-01 10:18:05",
            updated_at: "2026-07-16 13:46:56",
            execution_engine: "judge0",
            execution_api_url: null,
            data_type: "{\"float\": \"double\", \"string\": \"char\", \"boolean\": \"logical\", \"integer\": \"int32\"}"
        },
        {
            id: 33,
            runtime_name: "Pascal (FPC 3.0.4)",
            runtime_code: "pascal",
            runtime_type: "programming_language",
            judge0_language_id: 67,
            judge0_language_name: "Pascal (FPC 3.0.4)",
            monaco_language_id: "pascal",
            file_extension: ".pas",
            version: "3.0.4",
            supports_stdin: 1,
            supports_function_mode: 0,
            is_supported_in_judge0: 1,
            is_supported_in_monaco: 0,
            is_working: 1,
            is_active: 0,
            created_at: "2026-07-01 10:18:05",
            updated_at: "2026-07-16 13:46:56",
            execution_engine: "judge0",
            execution_api_url: null,
            data_type: "{\"float\": \"Double\", \"string\": \"String\", \"boolean\": \"Boolean\", \"integer\": \"Integer\"}"
        },
        {
            id: 34,
            runtime_name: "Perl (5.28.1)",
            runtime_code: "perl",
            runtime_type: "scripting",
            judge0_language_id: 85,
            judge0_language_name: "Perl (5.28.1)",
            monaco_language_id: "perl",
            file_extension: ".pl",
            version: "5.28.1",
            supports_stdin: 1,
            supports_function_mode: 0,
            is_supported_in_judge0: 1,
            is_supported_in_monaco: 1,
            is_working: 1,
            is_active: 0,
            created_at: "2026-07-01 10:18:05",
            updated_at: "2026-07-16 13:46:56",
            execution_engine: "judge0",
            execution_api_url: null,
            data_type: "{\"float\": \"float\", \"string\": \"string\", \"boolean\": \"bool\", \"integer\": \"int\"}"
        },
        {
            id: 35,
            runtime_name: "PHP (7.4.1)",
            runtime_code: "php",
            runtime_type: "scripting",
            judge0_language_id: 68,
            judge0_language_name: "PHP (7.4.1)",
            monaco_language_id: "php",
            file_extension: ".php",
            version: "7.4.1",
            supports_stdin: 1,
            supports_function_mode: 1,
            is_supported_in_judge0: 1,
            is_supported_in_monaco: 1,
            is_working: 1,
            is_active: 1,
            created_at: "2026-07-01 10:18:05",
            updated_at: "2026-07-16 13:46:56",
            execution_engine: "judge0",
            execution_api_url: null,
            data_type: "{\"float\": \"float\", \"string\": \"string\", \"boolean\": \"bool\", \"integer\": \"int\"}"
        },
        {
            id: 36,
            runtime_name: "Plain Text",
            runtime_code: "plain_text",
            runtime_type: "other",
            judge0_language_id: 43,
            judge0_language_name: "Plain Text",
            monaco_language_id: "plaintext",
            file_extension: ".txt",
            version: 0,
            supports_stdin: 1,
            supports_function_mode: 0,
            is_supported_in_judge0: 1,
            is_supported_in_monaco: 1,
            is_working: 0,
            is_active: 0,
            created_at: "2026-07-01 10:18:05",
            updated_at: "2026-07-01 10:18:05",
            execution_engine: "judge0",
            execution_api_url: null,
            data_type: null
        },
        {
            id: 37,
            runtime_name: "Prolog (GNU Prolog 1.4.5)",
            runtime_code: "prolog",
            runtime_type: "programming_language",
            judge0_language_id: 69,
            judge0_language_name: "Prolog (GNU Prolog 1.4.5)",
            monaco_language_id: "prolog",
            file_extension: ".pl",
            version: "1.4.5",
            supports_stdin: 1,
            supports_function_mode: 0,
            is_supported_in_judge0: 1,
            is_supported_in_monaco: 0,
            is_working: 1,
            is_active: 0,
            created_at: "2026-07-01 10:18:05",
            updated_at: "2026-07-16 13:46:56",
            execution_engine: "judge0",
            execution_api_url: null,
            data_type: null
        },
        {
            id: 38,
            runtime_name: "Python 2",
            runtime_code: "python2",
            runtime_type: "scripting",
            judge0_language_id: 70,
            judge0_language_name: "Python (2.7.17)",
            monaco_language_id: "python",
            file_extension: ".py",
            version: "2.7.17",
            supports_stdin: 1,
            supports_function_mode: 1,
            is_supported_in_judge0: 1,
            is_supported_in_monaco: 1,
            is_working: 0,
            is_active: 0,
            created_at: "2026-07-01 10:18:05",
            updated_at: "2026-07-16 13:46:56",
            execution_engine: "judge0",
            execution_api_url: null,
            data_type: "{\"float\": \"float\", \"string\": \"str\", \"boolean\": \"bool\", \"integer\": \"int\"}"
        },
        {
            id: 39,
            runtime_name: "Python 3",
            runtime_code: "python3",
            runtime_type: "scripting",
            judge0_language_id: 71,
            judge0_language_name: "Python (3.8.1)",
            monaco_language_id: "python",
            file_extension: ".py",
            version: "3.8.1",
            supports_stdin: 1,
            supports_function_mode: 1,
            is_supported_in_judge0: 1,
            is_supported_in_monaco: 1,
            is_working: 1,
            is_active: 1,
            created_at: "2026-07-01 10:18:05",
            updated_at: "2026-07-16 13:46:56",
            execution_engine: "judge0",
            execution_api_url: null,
            data_type: "{\"float\": \"float\", \"string\": \"str\", \"boolean\": \"bool\", \"integer\": \"int\"}"
        },
        {
            id: 40,
            runtime_name: "R (4.0.0)",
            runtime_code: "r",
            runtime_type: "programming_language",
            judge0_language_id: 80,
            judge0_language_name: "R (4.0.0)",
            monaco_language_id: "r",
            file_extension: ".r",
            version: "4.0.0",
            supports_stdin: 1,
            supports_function_mode: 0,
            is_supported_in_judge0: 1,
            is_supported_in_monaco: 1,
            is_working: 1,
            is_active: 0,
            created_at: "2026-07-01 10:18:05",
            updated_at: "2026-07-16 13:46:56",
            execution_engine: "judge0",
            execution_api_url: null,
            data_type: "{\"float\": \"numeric\", \"string\": \"character\", \"boolean\": \"logical\", \"integer\": \"integer\"}"
        },
        {
            id: 41,
            runtime_name: "Ruby (2.7.0)",
            runtime_code: "ruby",
            runtime_type: "scripting",
            judge0_language_id: 72,
            judge0_language_name: "Ruby (2.7.0)",
            monaco_language_id: "ruby",
            file_extension: ".rb",
            version: "2.7.0",
            supports_stdin: 1,
            supports_function_mode: 1,
            is_supported_in_judge0: 1,
            is_supported_in_monaco: 1,
            is_working: 1,
            is_active: 0,
            created_at: "2026-07-01 10:18:05",
            updated_at: "2026-07-16 13:46:56",
            execution_engine: "judge0",
            execution_api_url: null,
            data_type: "{\"float\": \"Float\", \"string\": \"String\", \"boolean\": \"Boolean\", \"integer\": \"Integer\"}"
        },
        {
            id: 42,
            runtime_name: "Rust (1.40.0)",
            runtime_code: "rust",
            runtime_type: "programming_language",
            judge0_language_id: 73,
            judge0_language_name: "Rust (1.40.0)",
            monaco_language_id: "rust",
            file_extension: ".rs",
            version: "1.40.0",
            supports_stdin: 1,
            supports_function_mode: 1,
            is_supported_in_judge0: 1,
            is_supported_in_monaco: 1,
            is_working: 1,
            is_active: 0,
            created_at: "2026-07-01 10:18:05",
            updated_at: "2026-07-16 13:46:56",
            execution_engine: "judge0",
            execution_api_url: null,
            data_type: "{\"float\": \"f64\", \"string\": \"String\", \"boolean\": \"bool\", \"integer\": \"i32\"}"
        },
        {
            id: 43,
            runtime_name: "Scala (2.13.2)",
            runtime_code: "scala",
            runtime_type: "programming_language",
            judge0_language_id: 81,
            judge0_language_name: "Scala (2.13.2)",
            monaco_language_id: "scala",
            file_extension: ".scala",
            version: "2.13.2",
            supports_stdin: 1,
            supports_function_mode: 0,
            is_supported_in_judge0: 1,
            is_supported_in_monaco: 1,
            is_working: 1,
            is_active: 0,
            created_at: "2026-07-01 10:18:05",
            updated_at: "2026-07-16 13:46:56",
            execution_engine: "judge0",
            execution_api_url: null,
            data_type: "{\"float\": \"Double\", \"string\": \"String\", \"boolean\": \"Boolean\", \"integer\": \"Int\"}"
        },
        {
            id: 44,
            runtime_name: "SQL (SQLite 3.27.2)",
            runtime_code: "sql",
            runtime_type: "database",
            judge0_language_id: 82,
            judge0_language_name: "SQL (SQLite 3.27.2)",
            monaco_language_id: "sql",
            file_extension: ".sql",
            version: "3.27.2",
            supports_stdin: 1,
            supports_function_mode: 0,
            is_supported_in_judge0: 1,
            is_supported_in_monaco: 1,
            is_working: 1,
            is_active: 1,
            created_at: "2026-07-01 10:18:05",
            updated_at: "2026-07-01 10:18:05",
            execution_engine: "judge0",
            execution_api_url: null,
            data_type: null
        },
        {
            id: 45,
            runtime_name: "Swift (5.2.3)",
            runtime_code: "swift",
            runtime_type: "programming_language",
            judge0_language_id: 83,
            judge0_language_name: "Swift (5.2.3)",
            monaco_language_id: "swift",
            file_extension: ".swift",
            version: "5.2.3",
            supports_stdin: 1,
            supports_function_mode: 1,
            is_supported_in_judge0: 1,
            is_supported_in_monaco: 1,
            is_working: 1,
            is_active: 0,
            created_at: "2026-07-01 10:18:05",
            updated_at: "2026-07-16 13:46:56",
            execution_engine: "judge0",
            execution_api_url: null,
            data_type: "{\"float\": \"Double\", \"string\": \"String\", \"boolean\": \"Bool\", \"integer\": \"Int\"}"
        },
        {
            id: 46,
            runtime_name: "TypeScript (3.7.4)",
            runtime_code: "typescript",
            runtime_type: "scripting",
            judge0_language_id: 74,
            judge0_language_name: "TypeScript (3.7.4)",
            monaco_language_id: "typescript",
            file_extension: ".ts",
            version: "3.7.4",
            supports_stdin: 1,
            supports_function_mode: 1,
            is_supported_in_judge0: 1,
            is_supported_in_monaco: 1,
            is_working: 0,
            is_active: 0,
            created_at: "2026-07-01 10:18:05",
            updated_at: "2026-07-16 13:46:56",
            execution_engine: "judge0",
            execution_api_url: null,
            data_type: "{\"float\": \"number\", \"string\": \"string\", \"boolean\": \"boolean\", \"integer\": \"number\"}"
        },
        {
            id: 47,
            runtime_name: "Visual Basic.Net (vbnc 0.0.0.5943)",
            runtime_code: "visual_basic",
            runtime_type: "programming_language",
            judge0_language_id: 84,
            judge0_language_name: "Visual Basic.Net (vbnc 0.0.0.5943)",
            monaco_language_id: "vb",
            file_extension: ".vb",
            version: "0.0.0.5943",
            supports_stdin: 1,
            supports_function_mode: 0,
            is_supported_in_judge0: 1,
            is_supported_in_monaco: 1,
            is_working: 1,
            is_active: 0,
            created_at: "2026-07-01 10:18:05",
            updated_at: "2026-07-16 13:46:56",
            execution_engine: "judge0",
            execution_api_url: null,
            data_type: "{\"float\": \"Double\", \"string\": \"String\", \"boolean\": \"Boolean\", \"integer\": \"Integer\"}"
        }
    ]);

    },

    down: async (queryInterface, Sequelize) => {
        await queryInterface.bulkDelete('execution_environments', null, {});
        await queryInterface.bulkDelete('candidate_type', null, {});
        await queryInterface.bulkDelete('candidate_status', null, {});
        await queryInterface.bulkDelete('assessment_violation_type', null, {});
        await queryInterface.bulkDelete('assessment_candidate_result_status', null, {});
        await queryInterface.bulkDelete('assessment_candidate_paper_status', null, {});
        await queryInterface.bulkDelete('assessment_candidate_status', null, {});
        await queryInterface.bulkDelete('assessment_type', null, {});
        await queryInterface.bulkDelete('assessment_status', null, {});
        await queryInterface.bulkDelete('question_paper_status', null, {});
        await queryInterface.bulkDelete('question_type', null, {});
        await queryInterface.bulkDelete('question_status', null, {});
        await queryInterface.bulkDelete('difficulty_status', null, {});
        await queryInterface.bulkDelete('designation', null, {});
        await queryInterface.bulkDelete('department', null, {});
        await queryInterface.bulkDelete('university', null, {});
        await queryInterface.bulkDelete('district', null, {});
    }
};
