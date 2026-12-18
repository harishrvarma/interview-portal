'use strict';

module.exports = {
    up: async (queryInterface, Sequelize) => {
        await queryInterface.bulkInsert('category_type', [
        {
            category_type_id: 1,
            category_type: "Technology",
            position: 1,
            is_active: 1,
            created_at: "2026-06-02 08:55:02",
            update_at: "2026-06-16 13:40:54"
        },
        {
            category_type_id: 2,
            category_type: "QA",
            position: 1,
            is_active: 1,
            created_at: "2026-06-02 08:55:02",
            update_at: "2026-06-23 09:04:22"
        }
    ]);

        await queryInterface.bulkInsert('category', [
        {
            category_id: 1,
            category_type_id: 1,
            parent_category_id: null,
            category_name: "Java",
            description: "Java Programming",
            level_depth: 0,
            position: 1,
            is_active: 1,
            created_at: "2026-06-02 08:55:24",
            update_at: "2026-07-01 07:08:45",
            path_ids: 1
        },
        {
            category_id: 2,
            category_type_id: 1,
            parent_category_id: null,
            category_name: "Python",
            description: "Python Programming",
            level_depth: 0,
            position: 2,
            is_active: 1,
            created_at: "2026-06-02 08:55:24",
            update_at: "2026-06-15 08:17:29",
            path_ids: 2
        },
        {
            category_id: 3,
            category_type_id: 1,
            parent_category_id: null,
            category_name: "JavaScript",
            description: "JavaScript & Frontend",
            level_depth: 0,
            position: 3,
            is_active: 1,
            created_at: "2026-06-02 08:55:24",
            update_at: "2026-06-15 08:17:29",
            path_ids: 3
        },
        {
            category_id: 4,
            category_type_id: 1,
            parent_category_id: null,
            category_name: "React",
            description: "React JS Framework",
            level_depth: 0,
            position: 4,
            is_active: 1,
            created_at: "2026-06-02 08:55:24",
            update_at: "2026-06-15 08:17:29",
            path_ids: 4
        },
        {
            category_id: 5,
            category_type_id: 1,
            parent_category_id: null,
            category_name: "Node.js",
            description: "Node JS Backend",
            level_depth: 0,
            position: 5,
            is_active: 1,
            created_at: "2026-06-02 08:55:24",
            update_at: "2026-06-15 08:17:29",
            path_ids: 5
        },
        {
            category_id: 6,
            category_type_id: 1,
            parent_category_id: null,
            category_name: "PHP",
            description: "PHP Development",
            level_depth: 0,
            position: 6,
            is_active: 1,
            created_at: "2026-06-02 08:55:24",
            update_at: "2026-06-15 13:34:44",
            path_ids: 6
        },
        {
            category_id: 7,
            category_type_id: 1,
            parent_category_id: null,
            category_name: "SQL",
            description: "Database & SQL",
            level_depth: 0,
            position: 7,
            is_active: 1,
            created_at: "2026-06-02 08:55:24",
            update_at: "2026-06-15 13:33:33",
            path_ids: 7
        },
        {
            category_id: 8,
            category_type_id: 1,
            parent_category_id: null,
            category_name: "DevOps",
            description: "DevOps & Cloud",
            level_depth: 0,
            position: 8,
            is_active: 1,
            created_at: "2026-06-02 08:55:24",
            update_at: "2026-06-15 08:17:29",
            path_ids: 8
        },
        {
            category_id: 9,
            category_type_id: 2,
            parent_category_id: null,
            category_name: "Data Structures",
            description: "DSA Topics",
            level_depth: 0,
            position: 9,
            is_active: 1,
            created_at: "2026-06-02 08:55:24",
            update_at: "2026-06-15 08:17:29",
            path_ids: 9
        },
        {
            category_id: 10,
            category_type_id: 2,
            parent_category_id: null,
            category_name: "Aptitude",
            description: "Quantitative Aptitude",
            level_depth: 0,
            position: 10,
            is_active: 1,
            created_at: "2026-06-02 08:55:24",
            update_at: "2026-06-15 08:17:29",
            path_ids: 10
        },
        {
            category_id: 13,
            category_type_id: 1,
            parent_category_id: null,
            category_name: "HTML",
            description: null,
            level_depth: null,
            position: 0,
            is_active: 1,
            created_at: "2026-06-17 08:18:21",
            update_at: "2026-07-01 07:07:42",
            path_ids: null
        },
        {
            category_id: 11,
            category_type_id: 1,
            parent_category_id: 6,
            category_name: "session",
            description: null,
            level_depth: 1,
            position: 0,
            is_active: 1,
            created_at: "2026-06-15 08:35:48",
            update_at: "2026-06-15 13:34:44",
            path_ids: "6/11"
        }
    ]);

        await queryInterface.bulkInsert('category_tag', [
        {
            tag_id: 7,
            category_id: 2,
            name: "Basics",
            position: 10,
            is_active: 1,
            created_at: "2026-06-17 06:28:16",
            update_at: "2026-06-17 06:28:16"
        },
        {
            tag_id: 8,
            category_id: 2,
            name: "OOP",
            position: 20,
            is_active: 1,
            created_at: "2026-06-17 06:28:16",
            update_at: "2026-06-17 06:28:16"
        },
        {
            tag_id: 9,
            category_id: 2,
            name: "Collections",
            position: 30,
            is_active: 1,
            created_at: "2026-06-17 06:28:16",
            update_at: "2026-06-17 06:28:16"
        },
        {
            tag_id: 10,
            category_id: 2,
            name: "Exceptions",
            position: 40,
            is_active: 1,
            created_at: "2026-06-17 06:28:16",
            update_at: "2026-06-17 06:28:16"
        },
        {
            tag_id: 11,
            category_id: 2,
            name: "DataStructures",
            position: 50,
            is_active: 1,
            created_at: "2026-06-17 06:28:16",
            update_at: "2026-06-17 06:28:16"
        },
        {
            tag_id: 12,
            category_id: 2,
            name: "Decorators",
            position: 60,
            is_active: 1,
            created_at: "2026-06-17 06:28:16",
            update_at: "2026-06-17 06:28:16"
        },
        {
            tag_id: 13,
            category_id: 2,
            name: "FileIO",
            position: 70,
            is_active: 1,
            created_at: "2026-06-17 06:28:16",
            update_at: "2026-06-17 06:28:16"
        },
        {
            tag_id: 14,
            category_id: 3,
            name: "Basics",
            position: 10,
            is_active: 1,
            created_at: "2026-06-17 06:28:16",
            update_at: "2026-06-17 06:28:16"
        },
        {
            tag_id: 15,
            category_id: 3,
            name: "OOP",
            position: 20,
            is_active: 1,
            created_at: "2026-06-17 06:28:16",
            update_at: "2026-06-17 06:28:16"
        },
        {
            tag_id: 16,
            category_id: 3,
            name: "Collections",
            position: 30,
            is_active: 1,
            created_at: "2026-06-17 06:28:16",
            update_at: "2026-06-17 06:28:16"
        },
        {
            tag_id: 17,
            category_id: 3,
            name: "Exceptions",
            position: 40,
            is_active: 1,
            created_at: "2026-06-17 06:28:16",
            update_at: "2026-06-17 06:28:16"
        },
        {
            tag_id: 18,
            category_id: 3,
            name: "DOM",
            position: 50,
            is_active: 1,
            created_at: "2026-06-17 06:28:16",
            update_at: "2026-06-17 06:28:16"
        },
        {
            tag_id: 19,
            category_id: 3,
            name: "ES6",
            position: 60,
            is_active: 1,
            created_at: "2026-06-17 06:28:16",
            update_at: "2026-06-17 06:28:16"
        },
        {
            tag_id: 20,
            category_id: 3,
            name: "Promises",
            position: 70,
            is_active: 1,
            created_at: "2026-06-17 06:28:16",
            update_at: "2026-06-17 06:28:16"
        },
        {
            tag_id: 21,
            category_id: 7,
            name: "Basics",
            position: 10,
            is_active: 1,
            created_at: "2026-06-17 06:28:16",
            update_at: "2026-06-17 06:28:16"
        },
        {
            tag_id: 22,
            category_id: 7,
            name: "Joins",
            position: 20,
            is_active: 1,
            created_at: "2026-06-17 06:28:16",
            update_at: "2026-06-17 06:28:16"
        },
        {
            tag_id: 23,
            category_id: 7,
            name: "Subqueries",
            position: 30,
            is_active: 1,
            created_at: "2026-06-17 06:28:16",
            update_at: "2026-06-17 06:28:16"
        },
        {
            tag_id: 24,
            category_id: 7,
            name: "Indexing",
            position: 40,
            is_active: 1,
            created_at: "2026-06-17 06:28:16",
            update_at: "2026-06-17 06:28:16"
        },
        {
            tag_id: 37,
            category_id: 13,
            name: "HTML",
            position: null,
            is_active: 1,
            created_at: "2026-07-01 07:07:42",
            update_at: "2026-07-01 07:07:42"
        },
        {
            tag_id: 38,
            category_id: 13,
            name: "Frontend",
            position: null,
            is_active: 1,
            created_at: "2026-07-01 07:07:42",
            update_at: "2026-07-01 07:07:42"
        },
        {
            tag_id: 39,
            category_id: 13,
            name: "Css",
            position: null,
            is_active: 1,
            created_at: "2026-07-01 07:07:42",
            update_at: "2026-07-01 07:07:42"
        },
        {
            tag_id: 40,
            category_id: 1,
            name: "OOP",
            position: null,
            is_active: 1,
            created_at: "2026-07-01 07:08:45",
            update_at: "2026-07-01 07:08:45"
        },
        {
            tag_id: 41,
            category_id: 1,
            name: "Session",
            position: null,
            is_active: 1,
            created_at: "2026-07-01 07:08:45",
            update_at: "2026-07-01 07:08:45"
        },
        {
            tag_id: 42,
            category_id: 1,
            name: "Cookie",
            position: null,
            is_active: 1,
            created_at: "2026-07-01 07:08:45",
            update_at: "2026-07-01 07:08:45"
        },
        {
            tag_id: 43,
            category_id: 1,
            name: "Function",
            position: null,
            is_active: 1,
            created_at: "2026-07-01 07:08:45",
            update_at: "2026-07-01 07:08:45"
        },
        {
            tag_id: 44,
            category_id: 1,
            name: "Class",
            position: null,
            is_active: 1,
            created_at: "2026-07-01 07:08:45",
            update_at: "2026-07-01 07:08:45"
        }
    ]);

        await queryInterface.bulkInsert('assessment_status_rule', [
        {
            status_id: 1,
            assessment_status_id: 1,
            assessment_timeframe: null,
            paper_timeframe: null,
            display_label: "Draft",
            configured_type: "Proper",
            description: "Drive is in draft mode and awaiting registration and examination schedule configuration.",
            bgcolor: "#6b7280",
            created_at: "2026-07-17 13:01:44",
            updated_at: "2026-07-20 06:53:38"
        },
        {
            status_id: 2,
            assessment_status_id: 1,
            assessment_timeframe: "FUTURE",
            paper_timeframe: null,
            display_label: "Draft",
            configured_type: "Proper",
            description: "Drive is in draft mode with registration scheduled to open in the future.",
            bgcolor: "#6b7280",
            created_at: "2026-07-17 13:01:44",
            updated_at: "2026-07-20 06:51:16"
        },
        {
            status_id: 3,
            assessment_status_id: 3,
            assessment_timeframe: null,
            paper_timeframe: null,
            display_label: "Pending",
            configured_type: "Proper",
            description: "Drive is active but pending schedule configuration.",
            bgcolor: "#6b7280",
            created_at: "2026-07-17 13:01:44",
            updated_at: "2026-07-20 06:18:23"
        },
        {
            status_id: 4,
            assessment_status_id: 3,
            assessment_timeframe: "FUTURE",
            paper_timeframe: null,
            display_label: "Registration Upcoming",
            configured_type: "Proper",
            description: "Registration is scheduled to open as per the configured timeline.",
            bgcolor: "#d97706",
            created_at: "2026-07-17 13:01:44",
            updated_at: "2026-07-20 06:53:38"
        },
        {
            status_id: 5,
            assessment_status_id: 3,
            assessment_timeframe: "PRESENT",
            paper_timeframe: null,
            display_label: "Registration Ongoing",
            configured_type: "Proper",
            description: "Active drive with registration currently in progress.",
            bgcolor: "#3b82f6",
            created_at: "2026-07-17 13:01:44",
            updated_at: "2026-07-20 06:18:23"
        },
        {
            status_id: 6,
            assessment_status_id: 3,
            assessment_timeframe: "PAST",
            paper_timeframe: null,
            display_label: "Registration Completed",
            configured_type: "Proper",
            description: "Registration has been completed successfully.",
            bgcolor: "#059669",
            created_at: "2026-07-17 13:01:44",
            updated_at: "2026-07-20 06:53:38"
        },
        {
            status_id: 7,
            assessment_status_id: 3,
            assessment_timeframe: "FUTURE",
            paper_timeframe: "FUTURE",
            display_label: "Registration Upcoming",
            configured_type: "Proper",
            description: "Registration and examination are scheduled for future dates.",
            bgcolor: "#d97706",
            created_at: "2026-07-17 13:01:44",
            updated_at: "2026-07-20 06:53:38"
        },
        {
            status_id: 8,
            assessment_status_id: 3,
            assessment_timeframe: "PRESENT",
            paper_timeframe: "FUTURE",
            display_label: "Registration Ongoing",
            configured_type: "Proper",
            description: "Registration is currently open and applications are being accepted.",
            bgcolor: "#2563eb",
            created_at: "2026-07-17 13:01:44",
            updated_at: "2026-07-20 06:53:38"
        },
        {
            status_id: 9,
            assessment_status_id: 3,
            assessment_timeframe: "PAST",
            paper_timeframe: "FUTURE",
            display_label: "Exam Upcoming",
            configured_type: "Proper",
            description: "Registration has closed and the examination is scheduled to begin.",
            bgcolor: "#d97706",
            created_at: "2026-07-17 13:01:44",
            updated_at: "2026-07-20 06:53:38"
        },
        {
            status_id: 10,
            assessment_status_id: 3,
            assessment_timeframe: "PAST",
            paper_timeframe: "PRESENT",
            display_label: "Exam Ongoing",
            configured_type: "Proper",
            description: "Registration has closed and the examination is currently in progress.",
            bgcolor: "#2563eb",
            created_at: "2026-07-17 13:01:44",
            updated_at: "2026-07-20 06:53:38"
        },
        {
            status_id: 11,
            assessment_status_id: 3,
            assessment_timeframe: "PAST",
            paper_timeframe: "PAST",
            display_label: "Exam Completed",
            configured_type: "Proper",
            description: "Registration and examination have been completed successfully.",
            bgcolor: "#059669",
            created_at: "2026-07-17 13:01:44",
            updated_at: "2026-07-20 06:53:38"
        },
        {
            status_id: 12,
            assessment_status_id: 4,
            assessment_timeframe: "PRESENT",
            paper_timeframe: "FUTURE",
            display_label: "Registration Paused",
            configured_type: "Proper",
            description: "Registration is in progress but temporarily paused.",
            bgcolor: "#fba35b",
            created_at: "2026-07-17 13:01:44",
            updated_at: "2026-07-20 06:18:23"
        },
        {
            status_id: 13,
            assessment_status_id: 4,
            assessment_timeframe: "PAST",
            paper_timeframe: "PRESENT",
            display_label: "Exam Paused",
            configured_type: "Proper",
            description: "Exam is ongoing but temporarily paused.",
            bgcolor: "#fba35b",
            created_at: "2026-07-17 13:01:44",
            updated_at: "2026-07-20 06:18:23"
        },
        {
            status_id: 14,
            assessment_status_id: 4,
            assessment_timeframe: "FUTURE",
            paper_timeframe: "FUTURE",
            display_label: "Registration Paused",
            configured_type: "Proper",
            description: "Upcoming registration temporarily paused.",
            bgcolor: "#fba35b",
            created_at: "2026-07-17 13:01:44",
            updated_at: "2026-07-20 06:18:23"
        },
        {
            status_id: 15,
            assessment_status_id: 4,
            assessment_timeframe: null,
            paper_timeframe: null,
            display_label: "Drive Paused",
            configured_type: "Proper",
            description: "Active drive temporarily paused.",
            bgcolor: "#fba35b",
            created_at: "2026-07-17 13:01:44",
            updated_at: "2026-07-20 06:18:23"
        },
        {
            status_id: 16,
            assessment_status_id: 5,
            assessment_timeframe: "PAST",
            paper_timeframe: "PAST",
            display_label: "Completed",
            configured_type: "Proper",
            description: "Drive has been marked as Completed.",
            bgcolor: "#10b981",
            created_at: "2026-07-17 13:01:44",
            updated_at: "2026-07-20 06:18:23"
        },
        {
            status_id: 17,
            assessment_status_id: 5,
            assessment_timeframe: "PRESENT",
            paper_timeframe: "FUTURE",
            display_label: "Completed",
            configured_type: "Proper",
            description: "Drive completed despite active dates.",
            bgcolor: "#10b981",
            created_at: "2026-07-17 13:01:44",
            updated_at: "2026-07-20 06:18:23"
        },
        {
            status_id: 18,
            assessment_status_id: 5,
            assessment_timeframe: "FUTURE",
            paper_timeframe: "FUTURE",
            display_label: "Completed",
            configured_type: "Proper",
            description: "Drive completed before starting.",
            bgcolor: "#10b981",
            created_at: "2026-07-17 13:01:44",
            updated_at: "2026-07-20 06:18:23"
        },
        {
            status_id: 19,
            assessment_status_id: 3,
            assessment_timeframe: null,
            paper_timeframe: "FUTURE",
            display_label: "Registration Required",
            configured_type: "Misconfigured",
            description: "Invalid configuration. Registration schedule is required before configuring the examination.",
            bgcolor: "#dc2626",
            created_at: "2026-07-17 13:01:44",
            updated_at: "2026-07-20 06:53:38"
        },
        {
            status_id: 20,
            assessment_status_id: 3,
            assessment_timeframe: null,
            paper_timeframe: "PRESENT",
            display_label: "Registration Required",
            configured_type: "Misconfigured",
            description: "Invalid configuration. Registration schedule is required before configuring the examination.",
            bgcolor: "#dc2626",
            created_at: "2026-07-17 13:01:44",
            updated_at: "2026-07-20 06:53:38"
        },
        {
            status_id: 21,
            assessment_status_id: 3,
            assessment_timeframe: null,
            paper_timeframe: "PAST",
            display_label: "Registration Required",
            configured_type: "Misconfigured",
            description: "Invalid configuration. Registration schedule is required before configuring the examination.",
            bgcolor: "#dc2626",
            created_at: "2026-07-17 13:01:44",
            updated_at: "2026-07-20 06:53:38"
        },
        {
            status_id: 22,
            assessment_status_id: 3,
            assessment_timeframe: "FUTURE",
            paper_timeframe: "PRESENT",
            display_label: "Exam Before Registration",
            configured_type: "Misconfigured",
            description: "Invalid configuration. Examination begins before registration opens.",
            bgcolor: "#dc2626",
            created_at: "2026-07-17 13:01:44",
            updated_at: "2026-07-20 06:53:38"
        },
        {
            status_id: 23,
            assessment_status_id: 3,
            assessment_timeframe: "FUTURE",
            paper_timeframe: "PAST",
            display_label: "Exam Completed Before Registration",
            configured_type: "Misconfigured",
            description: "Invalid configuration. Examination is completed before registration begins.",
            bgcolor: "#dc2626",
            created_at: "2026-07-17 13:01:44",
            updated_at: "2026-07-20 06:53:38"
        },
        {
            status_id: 24,
            assessment_status_id: 3,
            assessment_timeframe: "PRESENT",
            paper_timeframe: "FUTURE",
            display_label: "Registration & Exam Overlap",
            configured_type: "Misconfigured",
            description: "Invalid configuration. Registration and examination periods overlap.",
            bgcolor: "#dc2626",
            created_at: "2026-07-17 13:01:44",
            updated_at: "2026-07-20 06:53:38"
        },
        {
            status_id: 25,
            assessment_status_id: 3,
            assessment_timeframe: "PRESENT",
            paper_timeframe: "PRESENT",
            display_label: "Registration & Exam Overlap",
            configured_type: "Misconfigured",
            description: "Invalid configuration. Registration and examination periods overlap.",
            bgcolor: "#dc2626",
            created_at: "2026-07-17 13:01:44",
            updated_at: "2026-07-20 06:53:38"
        },
        {
            status_id: 26,
            assessment_status_id: 3,
            assessment_timeframe: "PRESENT",
            paper_timeframe: "PAST",
            display_label: "Exam Completed During Registration",
            configured_type: "Misconfigured",
            description: "Invalid configuration. Examination is completed while registration is still in progress.",
            bgcolor: "#dc2626",
            created_at: "2026-07-17 13:01:44",
            updated_at: "2026-07-20 06:53:38"
        },
        {
            status_id: 28,
            assessment_status_id: 3,
            assessment_timeframe: "FUTURE",
            paper_timeframe: null,
            display_label: "Registration Upcoming",
            configured_type: "Proper",
            description: "Registration is scheduled to begin as per the configured timeline.",
            bgcolor: "#d97706",
            created_at: "2026-07-17 13:01:44",
            updated_at: "2026-07-20 06:53:38"
        },
        {
            status_id: 29,
            assessment_status_id: 3,
            assessment_timeframe: null,
            paper_timeframe: null,
            display_label: "Pending",
            configured_type: "Proper",
            description: "Drive is published and awaiting complete schedule configuration.",
            bgcolor: "#6b7280",
            created_at: "2026-07-17 13:01:44",
            updated_at: "2026-07-20 06:53:38"
        },
        {
            status_id: 30,
            assessment_status_id: 4,
            assessment_timeframe: null,
            paper_timeframe: "FUTURE",
            display_label: "Registration Paused",
            configured_type: "Misconfigured",
            description: "Paused drive with upcoming exam.",
            bgcolor: "#fba35b",
            created_at: "2026-07-17 13:01:44",
            updated_at: "2026-07-20 06:18:23"
        },
        {
            status_id: 31,
            assessment_status_id: 1,
            assessment_timeframe: "FUTURE",
            paper_timeframe: "FUTURE",
            display_label: "Draft",
            configured_type: "Proper",
            description: "Drive is in draft mode with registration and examination schedules configured for future dates.",
            bgcolor: "#6b7280",
            created_at: "2026-07-17 13:01:44",
            updated_at: "2026-07-20 06:53:38"
        }
    ]);

        await queryInterface.bulkInsert('assessment_service', [
        {
            service_id: 1,
            service_code: "FULLSCREEN_TRACKING",
            service_name: "Fullscreen Perimeter Monitoring Engine",
            description: "Detects browser exits from full-screen view mode layers.",
            is_active: 1,
            created_at: "2026-06-25 13:30:52",
            updated_at: "2026-06-25 13:30:52"
        },
        {
            service_id: 2,
            service_code: "TAB_SWITCH_TRACKING",
            service_name: "Tab Index Alteration Capture Hook",
            description: "Intercepts and flags when a candidate opens or switches to secondary browser tabs.",
            is_active: 1,
            created_at: "2026-06-25 13:30:52",
            updated_at: "2026-06-25 13:30:52"
        },
        {
            service_id: 4,
            service_code: "COPY_PASTE_TRACKING",
            service_name: "System Clipboard Control Restrictor Services",
            description: "Blocks or logs copy, cut, and paste interactions within workspace text inputs.",
            is_active: 1,
            created_at: "2026-06-25 13:30:52",
            updated_at: "2026-06-25 13:30:52"
        },
        {
            service_id: 5,
            service_code: "RIGHT_CLICK_TRACKING",
            service_name: "Context Menu Intercept Disabler Rules",
            description: "Blocks the standard browser right-click menu to shield source markup assets.",
            is_active: 1,
            created_at: "2026-06-25 13:30:52",
            updated_at: "2026-06-25 13:30:52"
        },
        {
            service_id: 6,
            service_code: "KEYBOARD_SHORTCUT_TRACKING",
            service_name: "System Command Shortcut Function Interceptor",
            description: "Blocks function keys (F1-F12) and system shortcuts (Cmd/Ctrl + C, V, S, P).",
            is_active: 1,
            created_at: "2026-06-25 13:30:52",
            updated_at: "2026-06-25 13:30:52"
        },
        {
            service_id: 7,
            service_code: "WEBCAM_MONITORING",
            service_name: "WebRTC Video Stream Feed Connection Pipeline",
            description: "Maintains video streams to verify identity and detect cheating.",
            is_active: 1,
            created_at: "2026-06-25 13:30:52",
            updated_at: "2026-06-25 13:30:52"
        },
        {
            service_id: 8,
            service_code: "MICROPHONE_MONITORING",
            service_name: "WebRTC Audio Intercept Feed Connection Pipeline",
            description: "Processes microphone inputs to flag suspicious background room noise.",
            is_active: 1,
            created_at: "2026-06-25 13:30:52",
            updated_at: "2026-06-25 13:30:52"
        },
        {
            service_id: 9,
            service_code: "SCREEN_SHARING",
            service_name: "Full Screen Source Cast Capture Services",
            description: "Maintains real-time video captures of the user's entire monitor layout.",
            is_active: 1,
            created_at: "2026-06-25 13:30:52",
            updated_at: "2026-06-25 13:30:52"
        },
        {
            service_id: 25,
            service_code: "PHOTO_CAPTURE",
            service_name: "Candidate Photo Capture Service",
            description: "Captures candidate webcam snapshots at random intervals during active assessments and stores them.",
            is_active: 1,
            created_at: "2026-07-01 11:06:42",
            updated_at: "2026-07-01 11:06:42"
        }
    ]);

        await queryInterface.bulkInsert('assessment_service_violation_map', [
        {
            service_id: 1,
            violation_type_id: 3,
            created_at: "2026-06-25 13:30:52"
        },
        {
            service_id: 2,
            violation_type_id: 1,
            created_at: "2026-06-25 13:30:52"
        },
        {
            service_id: 2,
            violation_type_id: 2,
            created_at: "2026-06-25 13:30:52"
        },
        {
            service_id: 4,
            violation_type_id: 4,
            created_at: "2026-06-25 13:30:52"
        },
        {
            service_id: 4,
            violation_type_id: 5,
            created_at: "2026-06-25 13:30:52"
        },
        {
            service_id: 4,
            violation_type_id: 6,
            created_at: "2026-06-25 13:30:52"
        },
        {
            service_id: 5,
            violation_type_id: 7,
            created_at: "2026-06-25 13:30:52"
        },
        {
            service_id: 6,
            violation_type_id: 8,
            created_at: "2026-06-25 13:30:52"
        },
        {
            service_id: 6,
            violation_type_id: 9,
            created_at: "2026-06-25 13:30:52"
        },
        {
            service_id: 7,
            violation_type_id: 10,
            created_at: "2026-06-25 13:30:52"
        },
        {
            service_id: 7,
            violation_type_id: 11,
            created_at: "2026-06-25 13:30:52"
        },
        {
            service_id: 7,
            violation_type_id: 17,
            created_at: "2026-06-25 13:30:52"
        },
        {
            service_id: 7,
            violation_type_id: 18,
            created_at: "2026-06-25 13:30:52"
        },
        {
            service_id: 8,
            violation_type_id: 12,
            created_at: "2026-06-25 13:30:52"
        },
        {
            service_id: 8,
            violation_type_id: 13,
            created_at: "2026-06-25 13:30:52"
        },
        {
            service_id: 9,
            violation_type_id: 14,
            created_at: "2026-06-25 13:30:52"
        },
        {
            service_id: 9,
            violation_type_id: 15,
            created_at: "2026-06-25 13:30:52"
        },
        {
            service_id: 9,
            violation_type_id: 19,
            created_at: "2026-06-25 13:30:52"
        }
    ]);

        await queryInterface.bulkInsert('assessment_violation_rule', [
        {
            violation_rule_id: 32,
            assessment_id: null,
            violation_type_id: 10,
            warning_threshold: 3,
            lock_threshold: 4,
            auto_submit_threshold: 5,
            created_at: "2026-06-26 07:35:06",
            updated_at: "2026-06-26 10:17:25"
        },
        {
            violation_rule_id: 33,
            assessment_id: null,
            violation_type_id: 11,
            warning_threshold: 3,
            lock_threshold: 4,
            auto_submit_threshold: 5,
            created_at: "2026-06-26 07:35:06",
            updated_at: "2026-06-26 10:17:25"
        },
        {
            violation_rule_id: 34,
            assessment_id: null,
            violation_type_id: 4,
            warning_threshold: 3,
            lock_threshold: 4,
            auto_submit_threshold: 5,
            created_at: "2026-06-26 07:35:06",
            updated_at: "2026-06-26 10:17:25"
        },
        {
            violation_rule_id: 35,
            assessment_id: null,
            violation_type_id: 6,
            warning_threshold: 3,
            lock_threshold: 4,
            auto_submit_threshold: 5,
            created_at: "2026-06-26 07:35:06",
            updated_at: "2026-06-26 10:17:25"
        },
        {
            violation_rule_id: 36,
            assessment_id: null,
            violation_type_id: 9,
            warning_threshold: 3,
            lock_threshold: 4,
            auto_submit_threshold: 5,
            created_at: "2026-06-26 07:35:06",
            updated_at: "2026-06-26 10:17:25"
        },
        {
            violation_rule_id: 37,
            assessment_id: null,
            violation_type_id: 3,
            warning_threshold: 3,
            lock_threshold: 4,
            auto_submit_threshold: 5,
            created_at: "2026-06-26 07:35:06",
            updated_at: "2026-06-26 10:17:25"
        },
        {
            violation_rule_id: 38,
            assessment_id: null,
            violation_type_id: 12,
            warning_threshold: 3,
            lock_threshold: 4,
            auto_submit_threshold: 5,
            created_at: "2026-06-26 07:35:06",
            updated_at: "2026-06-26 10:17:25"
        },
        {
            violation_rule_id: 39,
            assessment_id: null,
            violation_type_id: 13,
            warning_threshold: 3,
            lock_threshold: 4,
            auto_submit_threshold: 5,
            created_at: "2026-06-26 07:35:06",
            updated_at: "2026-06-26 10:17:25"
        },
        {
            violation_rule_id: 40,
            assessment_id: null,
            violation_type_id: 17,
            warning_threshold: 3,
            lock_threshold: 4,
            auto_submit_threshold: 5,
            created_at: "2026-06-26 07:35:06",
            updated_at: "2026-06-26 10:17:25"
        },
        {
            violation_rule_id: 41,
            assessment_id: null,
            violation_type_id: 19,
            warning_threshold: 3,
            lock_threshold: 4,
            auto_submit_threshold: 5,
            created_at: "2026-06-26 07:35:06",
            updated_at: "2026-06-26 10:17:25"
        },
        {
            violation_rule_id: 42,
            assessment_id: null,
            violation_type_id: 16,
            warning_threshold: 3,
            lock_threshold: 4,
            auto_submit_threshold: 5,
            created_at: "2026-06-26 07:35:06",
            updated_at: "2026-06-26 10:17:25"
        },
        {
            violation_rule_id: 43,
            assessment_id: null,
            violation_type_id: 18,
            warning_threshold: 3,
            lock_threshold: 4,
            auto_submit_threshold: 5,
            created_at: "2026-06-26 07:35:06",
            updated_at: "2026-06-26 10:17:25"
        },
        {
            violation_rule_id: 44,
            assessment_id: null,
            violation_type_id: 5,
            warning_threshold: 3,
            lock_threshold: 4,
            auto_submit_threshold: 5,
            created_at: "2026-06-26 07:35:06",
            updated_at: "2026-06-26 10:17:25"
        },
        {
            violation_rule_id: 45,
            assessment_id: null,
            violation_type_id: 8,
            warning_threshold: 3,
            lock_threshold: 4,
            auto_submit_threshold: 5,
            created_at: "2026-06-26 07:35:06",
            updated_at: "2026-06-26 10:17:25"
        },
        {
            violation_rule_id: 46,
            assessment_id: null,
            violation_type_id: 7,
            warning_threshold: 3,
            lock_threshold: 4,
            auto_submit_threshold: 5,
            created_at: "2026-06-26 07:35:06",
            updated_at: "2026-06-26 10:17:25"
        },
        {
            violation_rule_id: 47,
            assessment_id: null,
            violation_type_id: 14,
            warning_threshold: 3,
            lock_threshold: 4,
            auto_submit_threshold: 5,
            created_at: "2026-06-26 07:35:06",
            updated_at: "2026-06-26 10:17:25"
        },
        {
            violation_rule_id: 48,
            assessment_id: null,
            violation_type_id: 15,
            warning_threshold: 3,
            lock_threshold: 4,
            auto_submit_threshold: 5,
            created_at: "2026-06-26 07:35:06",
            updated_at: "2026-06-26 10:17:25"
        },
        {
            violation_rule_id: 50,
            assessment_id: null,
            violation_type_id: 1,
            warning_threshold: 3,
            lock_threshold: 4,
            auto_submit_threshold: 5,
            created_at: "2026-06-26 07:35:06",
            updated_at: "2026-06-26 10:17:25"
        },
        {
            violation_rule_id: 51,
            assessment_id: null,
            violation_type_id: 2,
            warning_threshold: 3,
            lock_threshold: 4,
            auto_submit_threshold: 5,
            created_at: "2026-06-26 07:35:06",
            updated_at: "2026-06-26 10:17:25"
        }
    ]);

        await queryInterface.bulkInsert('assessment_candidate_paper_rule', [
        {
            rule_id: 1,
            paper_timeframe_code: "FUTURE",
            candidate_paper_status_id: 1,
            allow_entry: 0,
            ui_severity_code: "info",
            display_title: "This Assessment is Not Yet Open",
            display_sub_message: "Access will be granted automatically on [start_at]. Please keep this page open until then.",
            is_active: 1,
            created_at: "2026-06-19 10:09:42",
            updated_at: "2026-06-24 13:30:36",
            assessment_status_id: 3,
            can_modify_answers: 0
        },
        {
            rule_id: 2,
            paper_timeframe_code: "CURRENT",
            candidate_paper_status_id: 1,
            allow_entry: 1,
            ui_severity_code: "success",
            display_title: "Welcome to Your Assessment",
            display_sub_message: "The paper duration is [X] minutes. Ensure a stable connection before starting.",
            is_active: 1,
            created_at: "2026-06-19 10:09:42",
            updated_at: "2026-06-29 13:07:26",
            assessment_status_id: 3,
            can_modify_answers: 0
        },
        {
            rule_id: 3,
            paper_timeframe_code: "CURRENT",
            candidate_paper_status_id: 2,
            allow_entry: 1,
            ui_severity_code: "warning",
            display_title: "Active Session Found",
            display_sub_message: "We found an in-progress attempt for this test — likely from a connection interruption. Click on \"Continue with your paper\" to resume from where you left off; your remaining time will continue from where it paused.",
            is_active: 1,
            created_at: "2026-06-19 10:09:42",
            updated_at: "2026-07-17 06:10:49",
            assessment_status_id: 3,
            can_modify_answers: 1
        },
        {
            rule_id: 4,
            paper_timeframe_code: "CURRENT",
            candidate_paper_status_id: 3,
            allow_entry: 0,
            ui_severity_code: "success",
            display_title: "Assessment Successfully Completed",
            display_sub_message: "Your answers have been safely received and submitted. You cannot re-enter this examination environment.",
            is_active: 1,
            created_at: "2026-06-19 10:09:42",
            updated_at: "2026-06-23 11:42:55",
            assessment_status_id: 3,
            can_modify_answers: 0
        },
        {
            rule_id: 5,
            paper_timeframe_code: "CURRENT",
            candidate_paper_status_id: 6,
            allow_entry: 0,
            ui_severity_code: "error",
            display_title: "Access Revoked (Disqualified)",
            display_sub_message: "This test attempt has been terminated due to a proctoring or security violation threshold trigger. No further access is allowed.",
            is_active: 1,
            created_at: "2026-06-19 10:09:42",
            updated_at: "2026-06-23 11:42:55",
            assessment_status_id: 3,
            can_modify_answers: 0
        },
        {
            rule_id: 6,
            paper_timeframe_code: "PAST",
            candidate_paper_status_id: 1,
            allow_entry: 0,
            ui_severity_code: "warning",
            display_title: "Assessment Window Closed",
            display_sub_message: "This examination has concluded. You did not log in or initialize your session before the deadline, and access is no longer permitted.",
            is_active: 1,
            created_at: "2026-06-19 10:09:42",
            updated_at: "2026-06-23 11:42:55",
            assessment_status_id: 3,
            can_modify_answers: 0
        },
        {
            rule_id: 7,
            paper_timeframe_code: "PAST",
            candidate_paper_status_id: 2,
            allow_entry: 0,
            ui_severity_code: "warning",
            display_title: "Time Has Expired",
            display_sub_message: "Your test duration has ended, and your answers have been automatically submitted. You'll receive confirmation of your submission shortly. If you believe this is an error, please contact the admin team.",
            is_active: 1,
            created_at: "2026-06-19 10:09:42",
            updated_at: "2026-06-24 13:54:49",
            assessment_status_id: 3,
            can_modify_answers: 0
        },
        {
            rule_id: 8,
            paper_timeframe_code: "PAST",
            candidate_paper_status_id: 3,
            allow_entry: 0,
            ui_severity_code: "info",
            display_title: "Assessment Concluded",
            display_sub_message: "This assessment session has ended. Your attempt status has been locked and archived for evaluation grading.",
            is_active: 1,
            created_at: "2026-06-19 10:09:42",
            updated_at: "2026-06-23 11:42:55",
            assessment_status_id: 3,
            can_modify_answers: 0
        },
        {
            rule_id: 9,
            paper_timeframe_code: "PAST",
            candidate_paper_status_id: 6,
            allow_entry: 0,
            ui_severity_code: "error",
            display_title: "Assessment Concluded",
            display_sub_message: "This assessment session has ended. Your attempt status has been locked and archived for evaluation grading.",
            is_active: 1,
            created_at: "2026-06-19 10:09:42",
            updated_at: "2026-06-23 11:42:55",
            assessment_status_id: 3,
            can_modify_answers: 0
        }
    ]);

    },

    down: async (queryInterface, Sequelize) => {
        await queryInterface.bulkDelete('assessment_candidate_paper_rule', null, {});
        await queryInterface.bulkDelete('assessment_violation_rule', null, {});
        await queryInterface.bulkDelete('assessment_service_violation_map', null, {});
        await queryInterface.bulkDelete('assessment_service', null, {});
        await queryInterface.bulkDelete('assessment_status_rule', null, {});
        await queryInterface.bulkDelete('category_tag', null, {});
        await queryInterface.bulkDelete('category', null, {});
        await queryInterface.bulkDelete('category_type', null, {});
    }
};
