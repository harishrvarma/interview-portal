'use strict';

const { AssessmentCandidate } = require('../../../models');
const acStatusService = require('./candidate/status');

class AssessmentCandidateService {
    /**
     * Ensure an AssessmentCandidate row exists for the given assessment + candidate pair.
     * If it doesn't exist, create it with the given status_code (default: 'DRAFT').
     * Returns the existing or newly created mapping.
     *
     * @param {object} params
     * @param {number} params.assessment_id
     * @param {number} params.candidate_id
     * @param {number} params.created_by_id
     * @param {string} [params.registration_source='CAMPUS_DRIVE']
     * @param {string} [params.status_code='DRAFT']
     * @returns {Promise<AssessmentCandidate>}
     */
    async ensureMapping({ assessment_id, candidate_id, created_by_id, registration_source = 'CAMPUS_DRIVE', status_code = 'DRAFT' }) {
        let mapping = await AssessmentCandidate.findOne({
            where: { assessment_id, candidate_id }
        });

        if (!mapping) {
            const statusId = await acStatusService.getStatusIdByCode(status_code);
            const now = new Date();
            const year = now.getFullYear();
            const month = String(now.getMonth() + 1).padStart(2, '0');
            const day = String(now.getDate()).padStart(2, '0');
            const hours = String(now.getHours()).padStart(2, '0');
            const minutes = String(now.getMinutes()).padStart(2, '0');
            const seconds = String(now.getSeconds()).padStart(2, '0');
            const rand = String(Math.floor(100 + Math.random() * 900));
            const regNumber = `REG${year}${month}${day}${hours}${minutes}${seconds}${rand}`;
            mapping = await AssessmentCandidate.create({
                assessment_id,
                candidate_id,
                registration_number: regNumber,
                registration_source,
                status_id: statusId || 0,
                created_by_id
            });
        }

        return mapping;
    }

    /**
     * Update the status of an existing AssessmentCandidate mapping.
     *
     * @param {number} assessment_candidate_id
     * @param {string} status_code - e.g. 'DRAFT', 'REGISTERED'
     * @returns {Promise<void>}
     */
    async updateStatus(assessment_candidate_id, status_code) {
        const statusId = await acStatusService.getStatusIdByCode(status_code);
        if (statusId === null) throw new Error(`Unknown assessment candidate status code: ${status_code}`);
        await AssessmentCandidate.update(
            { status_id: statusId },
            { where: { assessment_candidate_id } }
        );
    }

    /**
     * Find an AssessmentCandidate by assessment_id + candidate_id.
     *
     * @param {number} assessment_id
     * @param {number} candidate_id
     * @returns {Promise<AssessmentCandidate|null>}
     */
    async findByAssessmentAndCandidate(assessment_id, candidate_id) {
        return AssessmentCandidate.findOne({ where: { assessment_id, candidate_id } });
    }

    /**
     * Find all AssessmentCandidate mappings for a candidate.
     *
     * @param {number} candidate_id
     * @returns {Promise<AssessmentCandidate[]>}
     */
    async findAllByCandidate(candidate_id) {
        return await AssessmentCandidate.findAll({ where: { candidate_id } });
    }

    /**
     * Get the registration number for a candidate for a specific assessment.
     *
     * @param {number} candidate_id
     * @param {number} assessment_id
     * @returns {Promise<string|null>}
     */
    async getRegistrationNumber(candidate_id, assessment_id) {
        if (!assessment_id) return null;
        const acMapping = await AssessmentCandidate.findOne({
            where: { 
                candidate_id: Number(candidate_id), 
                assessment_id: Number(assessment_id) 
            }
        });
        return acMapping ? acMapping.registration_number : null;
    }

    /**
     * Update status for all AssessmentCandidate mappings for a candidate.
     *
     * @param {number} candidate_id
     * @param {string} status_code
     * @returns {Promise<void>}
     */
    async updateStatusForCandidate(candidate_id, status_code) {
        const mappings = await this.findAllByCandidate(candidate_id);
        for (const m of mappings) {
            await this.updateStatus(m.assessment_candidate_id, status_code);
        }
    }
}

module.exports = new AssessmentCandidateService();
