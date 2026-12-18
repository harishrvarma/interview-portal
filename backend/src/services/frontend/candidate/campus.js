'use strict';

const { CandidateCampus } = require('../../../models');

class CandidateCampusService {
    async findByPk(candidateId) {
        return await CandidateCampus.findByPk(candidateId);
    }

    async create(data) {
        return await CandidateCampus.create(data);
    }

    async update(candidateId, data) {
        return await CandidateCampus.update(data, {
            where: { candidate_id: candidateId }
        });
    }
}

module.exports = new CandidateCampusService();
