'use strict';

const { FileStore } = require('../../../models');

class FileStoreService {
    async findByPk(id) {
        return await FileStore.findByPk(id);
    }

    async create(data) {
        return await FileStore.create(data);
    }

    async destroy(id) {
        return await FileStore.destroy({
            where: { file_id: id }
        });
    }
}

module.exports = new FileStoreService();
