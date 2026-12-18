'use strict';

const { Config, ConfigField, ConfigFieldOption } = require('../models');
const { ValidationError } = require('../utils/errors');
const { Op } = require('sequelize');

class ConfigService {
    async getHierarchy() {
        const configs = await Config.findAll({
            where: {
                config_type: { [Op.in]: ['FOLDER', 'LINK'] }
            },
            order: [['position', 'ASC'], ['config_id', 'ASC']]
        });

        const configMap = {};
        configs.forEach(c => {
            configMap[c.config_id] = {
                config_id: c.config_id,
                parent_id: c.parent_id,
                config_key: c.config_key,
                label: c.label,
                value: c.value,
                config_type: c.config_type,
                icon: c.icon,
                description: c.description,
                position: c.position,
                fields: [],
                children: []
            };
        });

        const tree = [];
        configs.forEach(c => {
            const mapped = configMap[c.config_id];
            if (c.parent_id === null) {
                tree.push(mapped);
            } else {
                const parent = configMap[c.parent_id];
                if (parent) {
                    parent.children.push(mapped);
                }
            }
        });

        const actionIconsField = await ConfigField.findOne({
            where: { config_key: 'show_config_action_icons' }
        });
        const showActionIconsVal = actionIconsField
            ? (actionIconsField.value !== null && actionIconsField.value !== undefined ? actionIconsField.value : actionIconsField.default_value)
            : '1';
        const showActionIcons = String(showActionIconsVal) === '1' || String(showActionIconsVal).toLowerCase() === 'yes';

        return {
            tree,
            showActionIcons
        };
    }

    async getLinkSections(linkId) {
        // Find all section configs under this link
        const sections = await Config.findAll({
            where: {
                parent_id: linkId,
                config_type: 'SECTION'
            },
            order: [['position', 'ASC'], ['config_id', 'ASC']]
        });

        const sectionIds = sections.map(s => s.config_id);
        if (sectionIds.length === 0) {
            return [];
        }

        // Fetch all fields for these sections
        const fields = await ConfigField.findAll({
            where: {
                config_id: { [Op.in]: sectionIds }
            },
            include: [{
                model: ConfigFieldOption,
                as: 'options',
                order: [['position', 'ASC']]
            }],
            order: [['position', 'ASC'], ['config_field_id', 'ASC']]
        });

        const fieldsMap = {};
        fields.forEach(f => {
            const rawField = f.toJSON();
            if (!fieldsMap[rawField.config_id]) {
                fieldsMap[rawField.config_id] = [];
            }
            fieldsMap[rawField.config_id].push(rawField);
        });

        return sections.map(s => ({
            config_id: s.config_id,
            parent_id: s.parent_id,
            config_key: s.config_key,
            label: s.label,
            value: s.value,
            config_type: s.config_type,
            icon: s.icon,
            description: s.description,
            position: s.position,
            fields: fieldsMap[s.config_id] || [],
            children: []
        }));
    }

    async getById(id) {
        return await Config.findByPk(id);
    }

    async create(data) {
        // Unique check
        const existing = await Config.findOne({ where: { config_key: data.config_key } });
        if (existing) {
            throw new ValidationError('Config key already exists.');
        }

        // Validate parent level logic
        if (data.parent_id) {
            const parent = await Config.findByPk(data.parent_id);
            if (!parent) {
                throw new ValidationError('Parent config not found.');
            }

            if (data.config_type === 'LINK' && parent.config_type !== 'FOLDER') {
                throw new ValidationError('A LINK config can only be placed under a FOLDER.');
            }
            if (data.config_type === 'SECTION' && parent.config_type !== 'LINK') {
                throw new ValidationError('A SECTION config can only be placed under a LINK.');
            }
            if (data.config_type === 'FOLDER') {
                throw new ValidationError('A FOLDER config cannot have a parent config.');
            }
        } else {
            if (data.config_type !== 'FOLDER') {
                throw new ValidationError('LINK and SECTION configs must have a parent selected.');
            }
        }

        return await Config.create(data);
    }

    async update(id, data) {
        const config = await Config.findByPk(id);
        if (!config) throw new ValidationError('Config not found.');

        if (data.config_key && data.config_key !== config.config_key) {
            const existing = await Config.findOne({
                where: { config_key: data.config_key, config_id: { [Op.ne]: id } }
            });
            if (existing) {
                throw new ValidationError('Config key already exists.');
            }
        }

        // Validate parent level logic on update
        const parentId = data.parent_id !== undefined ? data.parent_id : config.parent_id;
        const configType = data.config_type !== undefined ? data.config_type : config.config_type;

        if (parentId) {
            const parent = await Config.findByPk(parentId);
            if (!parent) {
                throw new ValidationError('Parent config not found.');
            }
            if (parentId === id) {
                throw new ValidationError('Config cannot be parent of itself.');
            }

            if (configType === 'LINK' && parent.config_type !== 'FOLDER') {
                throw new ValidationError('A LINK config can only be placed under a FOLDER.');
            }
            if (configType === 'SECTION' && parent.config_type !== 'LINK') {
                throw new ValidationError('A SECTION config can only be placed under a LINK.');
            }
            if (configType === 'FOLDER') {
                throw new ValidationError('A FOLDER config cannot have a parent config.');
            }
        } else {
            if (configType !== 'FOLDER') {
                throw new ValidationError('LINK and SECTION configs must have a parent selected.');
            }
        }

        return await config.update(data);
    }

    async delete(id) {
        return await Config.destroy({ where: { config_id: id } });
    }

    async getSettingsBySectionKey(sectionKey) {
        const configSection = await Config.findOne({
            where: {
                config_key: sectionKey,
                config_type: 'SECTION'
            }
        });
        if (!configSection) {
            return {};
        }
        const fields = await ConfigField.findAll({
            where: {
                config_id: configSection.config_id
            }
        });
        const settings = {};
        fields.forEach(f => {
            const val = f.value !== null && f.value !== undefined && String(f.value).trim() !== '' ? f.value : f.default_value;
            settings[f.config_key] = val;
        });
        return settings;
    }

    async saveSettings(fields) {
        const configSection = await Config.findOne({
            where: { config_key: 'judge0_integration', config_type: 'SECTION' }
        });
        if (configSection) {
            const allSectionFields = await ConfigField.findAll({
                where: { config_id: configSection.config_id }
            });
            const hasJudge0Fields = fields.some(f => 
                allSectionFields.some(sf => sf.config_field_id === f.config_field_id)
            );
            if (hasJudge0Fields) {
                const settings = {};
                allSectionFields.forEach(f => {
                    const updateField = fields.find(uf => uf.config_field_id === f.config_field_id);
                    const rawVal = updateField ? updateField.value : f.value;
                    const val = rawVal !== null && rawVal !== undefined && String(rawVal).trim() !== '' ? rawVal : f.default_value;
                    settings[f.config_key] = val;
                });

                if (settings.api_url) {
                    const axios = require('axios');
                    const cpuTimeLimit = parseFloat(settings.execution_timeout_sec) || 10;
                    const memoryLimit = parseFloat(settings.memory_limit_mb) ? parseFloat(settings.memory_limit_mb) * 1000 : 512 * 1000;
                    
                    const headers = { 'Content-Type': 'application/json' };
                    if (settings.api_key) {
                        headers['X-Auth-Token'] = settings.api_key;
                    }

                    try {
                        await axios.post(`${settings.api_url}/submissions?base64_encoded=false`, {
                            source_code: "print(1)",
                            language_id: 71,
                            cpu_time_limit: cpuTimeLimit,
                            memory_limit: memoryLimit
                        }, { headers, timeout: 5000 });
                    } catch (err) {
                        if (err.response && err.response.status === 422) {
                            const data = err.response.data;
                            const details = [];
                            const memoryLimitField = allSectionFields.find(sf => sf.config_key === 'memory_limit_mb');
                            const executionTimeoutField = allSectionFields.find(sf => sf.config_key === 'execution_timeout_sec');

                            let errorMsg = "Judge0 validation failed: ";
                            if (data.memory_limit) {
                                let msg = `Memory Limit: ${data.memory_limit.join(', ')}.`;
                                const match = msg.match(/\d+/);
                                if (match) {
                                    const kbValue = parseInt(match[0], 10);
                                    const mbValue = Math.round(kbValue / 1000);
                                    msg = msg.replace(match[0], `${kbValue} KB (${mbValue} MB)`);
                                }
                                errorMsg += msg + " ";
                                if (memoryLimitField) {
                                    details.push({
                                        field: String(memoryLimitField.config_field_id),
                                        message: msg
                                    });
                                }
                            }
                            if (data.cpu_time_limit) {
                                let msg = `Execution Timeout: ${data.cpu_time_limit.join(', ')}.`;
                                const match = msg.match(/\d+(\.\d+)?/);
                                if (match) {
                                    msg = msg.replace(match[0], `${match[0]} seconds`);
                                }
                                errorMsg += msg + " ";
                                if (executionTimeoutField) {
                                    details.push({
                                        field: String(executionTimeoutField.config_field_id),
                                        message: msg
                                    });
                                }
                            }
                            if (data.language_id) {
                                errorMsg += `Language ID: ${data.language_id.join(', ')}. `;
                            }
                            if (!data.memory_limit && !data.cpu_time_limit && !data.language_id) {
                                errorMsg += JSON.stringify(data);
                            }
                            throw new ValidationError(errorMsg, details.length > 0 ? details : null);
                        } else {
                            const apiUrlField = allSectionFields.find(sf => sf.config_key === 'api_url');
                            const details = apiUrlField ? [{
                                field: String(apiUrlField.config_field_id),
                                message: `Could not connect to Judge0 server. Error: ${err.message}`
                            }] : null;
                            throw new ValidationError(`Could not connect to Judge0 server at ${settings.api_url}.`, details);
                        }
                    }
                }
            }
        }

        const { sequelize } = require('../models');
        const transaction = await sequelize.transaction();
        try {
            for (const f of fields) {
                const fieldRecord = await ConfigField.findByPk(f.config_field_id, { transaction });
                if (fieldRecord) {
                    if (fieldRecord.is_required && (f.value === null || f.value === undefined || String(f.value).trim() === '')) {
                        throw new ValidationError(`Field "${fieldRecord.label}" is required.`);
                    }
                    await fieldRecord.update({ value: f.value }, { transaction });
                }
            }
            await transaction.commit();
            return true;
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async getConfigByKey(key) {
        const field = await ConfigField.findOne({ where: { config_key: key } });
        return field ? (field.value !== null && field.value !== undefined ? field.value : field.default_value) : null;
    }

    async getConfigFieldWithOptions(key) {
        const field = await ConfigField.findOne({
            where: { config_key: key },
            include: [{
                model: ConfigFieldOption,
                as: 'options'
            }]
        });
        if (!field) return null;
        
        const rawField = field.toJSON();
        const value = rawField.value !== null && rawField.value !== undefined ? rawField.value : rawField.default_value;
        
        // Sort options by position ASC
        const sortedOptions = (rawField.options || []).sort((a, b) => parseFloat(a.position || 0) - parseFloat(b.position || 0));
        const options = sortedOptions.map(o => ({ label: o.label, value: o.value }));
        
        return {
            value,
            options
        };
    }
}

module.exports = new ConfigService();
