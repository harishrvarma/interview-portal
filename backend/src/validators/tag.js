'use strict';

const { ValidationError } = require('../utils/errors');

class TagValidator {
    validateTagData(data, isUpdate = false) {
        const errors = {};

        if (!isUpdate || data.name !== undefined) {
            if (!data.name || typeof data.name !== 'string' || !data.name.trim()) {
                errors.name = 'Tag name is required.';
            } else if (data.name.trim().length > 100) {
                errors.name = 'Tag name cannot exceed 100 characters.';
            }
        }

        if (data.position !== undefined && data.position !== null && data.position !== '') {
            const pos = Number(data.position);
            if (isNaN(pos) || pos < 0) {
                errors.position = 'Position must be a non-negative number.';
            }
        }

        if (data.is_active !== undefined && data.is_active !== null && data.is_active !== '') {
            const status = Number(data.is_active);
            if (status !== 0 && status !== 1) {
                errors.is_active = 'Status must be either Active (1) or Inactive (0).';
            }
        }

        if (Object.keys(errors).length > 0) {
            throw new ValidationError('Validation failed.', errors);
        }

        return true;
    }
}

module.exports = new TagValidator();
