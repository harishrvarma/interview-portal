'use strict';

const { CandidateCategoryMap } = require('../../../../models');

class CandidateCategoryMapService {
    async destroyByCandidate(candidateId) {
        return await CandidateCategoryMap.destroy({
            where: { candidate_id: candidateId }
        });
    }

    async create(data) {
        return await CandidateCategoryMap.create(data);
    }

    async bulkCreate(records) {
        return await CandidateCategoryMap.bulkCreate(records);
    }
}

module.exports = new CandidateCategoryMapService();
