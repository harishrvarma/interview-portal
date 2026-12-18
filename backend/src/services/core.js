'use strict';

const { Op } = require('sequelize');

class CoreService {
    /**
     * applyFilters — mutates and returns the `where` object.
     *
     * @param {object} where   - Sequelize where clause to mutate
     * @param {Array}  filters - [{ type, column, value, alias? }]
     *
     * Supported types:
     *   text          → LIKE %value%
     *   multiselect   → IN (val1, val2, …)  — value is comma-separated string or array
     *   number_range  → BETWEEN ranges      — value is comma-separated range strings e.g. "1-10,11-50"
     *   count/amount  → same as number_range
     *   date_range    → BETWEEN dates       — value is "YYYY-MM-DD,YYYY-MM-DD"
     *
     * alias: when set, produces `$alias.column$` for filtering on joined tables
     *        (only works with subQuery:false on findAndCountAll)
     */
    applyFilters(where, filters = []) {
        for (let { type, column, value, alias, cast } of filters) {
            if (value === undefined || value === null || value === '') continue;
            if (Array.isArray(value) && value.length === 0) continue;
            if (typeof value === 'object' && !Array.isArray(value)) {
                const hasValues = Object.values(value).some(v => v !== undefined && v !== null && v !== '');
                if (!hasValues) continue;
                if (value.min !== undefined || value.max !== undefined || value.from !== undefined || value.to !== undefined) {
                    const min = value.min ?? value.from;
                    const max = value.max ?? value.to;
                    if (min !== undefined && max !== undefined && min !== '' && max !== '') {
                        value = `${min}-${max}`;
                    } else if (min !== undefined && min !== '') {
                        value = `${min}`;
                    } else if (max !== undefined && max !== '') {
                        value = `${max}`;
                    } else {
                        continue;
                    }
                }
            }

            const col = alias ? `$${alias}.${column}$` : column;

            switch (type) {
                case 'text':
                    where[col] = { [Op.like]: `%${String(value).trim()}%` };
                    break;

                case 'multiselect': {
                    const raw = Array.isArray(value)
                        ? value.map(v => String(v).trim()).filter(Boolean)
                        : String(value).split(',').map(v => v.trim()).filter(Boolean);
                    const vals = cast === 'int' ? raw.map(Number).filter(v => !isNaN(v)) : raw;
                    if (vals.length) where[col] = { [Op.in]: vals };
                    break;
                }

                case 'number_range':
                case 'count':
                case 'amount': {
                    const conditions = this._parseRanges(value);
                    if (conditions.length === 1)      where[col] = conditions[0];
                    else if (conditions.length > 1)   where[col] = { [Op.or]: conditions };
                    break;
                }

                case 'date_range': {
                    const parts = String(value).split(',');
                    const from  = parts[0]?.trim();
                    const to    = parts[1]?.trim();
                    if (from && to) {
                        where[col] = {
                            [Op.between]: [
                                new Date(from),
                                new Date(to + 'T23:59:59'),
                            ],
                        };
                    }
                    break;
                }
            }
        }
        return where;
    }

    /**
     * parseRanges — converts a comma-separated range string into Sequelize BETWEEN conditions.
     * e.g. "1-10,11-50" → [ { [Op.between]: [1,10] }, { [Op.between]: [11,50] } ]
     */
    _parseRanges(value) {
        const raw = Array.isArray(value) ? value.join(',') : String(value);
        return raw
            .split(',')
            .map(r => r.trim())
            .filter(Boolean)
            .reduce((acc, range) => {
                if (!range.includes('-')) {
                    const num = Number(range);
                    if (!isNaN(num)) {
                        acc.push({ [Op.eq]: num });
                    }
                    return acc;
                }
                const parts = range.split('-').map(Number);
                if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
                    acc.push({ [Op.between]: [parts[0], parts[1]] });
                }
                return acc;
            }, []);
    }
}

module.exports = new CoreService();
