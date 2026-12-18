'use strict';

const path = require('path');
const crypto = require('crypto');
const fs = require('fs');
const Helper = require('../helpers/data');
const { 
    Question, 
    QuestionType, 
    QuestionOption, 
    QuestionMedia, 
    QuestionOptionMedia,
    DifficultyStatus, 
    QuestionSource,
    Category,
    QuestionCategoryMap,
    sequelize,
    Sequelize 
} = require('../models');
const { Op } = Sequelize;

class QuestionImportService {
    parseCSV(csvText) {
        const lines = [];
        let currentLine = [];
        let currentField = '';
        let insideQuotes = false;

        for (let i = 0; i < csvText.length; i++) {
            const char = csvText[i];
            const nextChar = csvText[i + 1];

            if (insideQuotes) {
                if (char === '"') {
                    if (nextChar === '"') {
                        currentField += '"';
                        i++; 
                    } else {
                        insideQuotes = false;
                    }
                } else {
                    currentField += char;
                }
            } else {
                if (char === '"') {
                    if (currentField.length === 0) {
                        insideQuotes = true;
                    } else {
                        currentField += char;
                    }
                } else if (char === ',') {
                    currentLine.push(currentField);
                    currentField = '';
                } else if (char === '\r' || char === '\n') {
                    currentLine.push(currentField);
                    currentField = '';
                    if (currentLine.some(cell => cell.trim() !== '')) {
                        lines.push(currentLine);
                    }
                    currentLine = [];
                    if (char === '\r' && nextChar === '\n') {
                        i++; 
                    }
                } else {
                    currentField += char;
                }
            }
        }
        if (currentField || currentLine.length > 0) {
            currentLine.push(currentField);
            if (currentLine.some(cell => cell.trim() !== '')) {
                lines.push(currentLine);
            }
        }
        return lines;
    }

    async validate(csvText, adminId) {
        const parsedLines = this.parseCSV(csvText);
        if (parsedLines.length === 0) {
            return {
                isValid: false,
                fatalError: 'The CSV file is empty.',
                errors: [],
                summary: {},
                validCount: 0,
                invalidCount: 0,
                invalidCsvText: null,
                insertData: null
            };
        }

        const headers = parsedLines[0].map(h => h.trim().toLowerCase());
        
        const indexIdx = headers.indexOf('index');
        const textIdx = headers.indexOf('question_text');
        const correctIdx = headers.indexOf('correct_option');
        const diffIdx = headers.indexOf('difficulty');
        const instIdx = headers.indexOf('instruction_text');
        const expIdx = headers.indexOf('answer_explanation');
        const sourceIdx = headers.indexOf('source');
        const sourcePkIdx = headers.indexOf('source_primary_key');
        const categoryIdx = headers.indexOf('category');

        const missing = [];
        if (indexIdx === -1) missing.push('index');
        if (textIdx === -1) missing.push('question_text');
        if (correctIdx === -1) missing.push('correct_option');

        // Dynamic options and images
        const optionCols = [];
        const imageCols = [];
        
        headers.forEach((h, idx) => {
            const optMatch = h.match(/^option\s+(.+)$/i);
            if (optMatch) {
                optionCols.push({ index: idx, suffix: optMatch[1].trim() });
            }
            const imgMatch = h.match(/^image\s+(.+)$/i);
            if (imgMatch) {
                imageCols.push({ index: idx, suffix: imgMatch[1].trim() });
            }
        });

        if (optionCols.length < 2) {
            missing.push('At least 2 option columns (e.g. option A, option B)');
        }

        if (missing.length > 0) {
            return {
                isValid: false,
                fatalError: `Required columns missing or insufficient from CSV: ${missing.join(', ')}`,
                errors: [],
                summary: {},
                validCount: 0,
                invalidCount: 0,
                invalidCsvText: null,
                insertData: null
            };
        }

        // Fetch lookup values
        const qTypes = await QuestionType.findAll();
        const diffStatuses = await DifficultyStatus.findAll();
        const questionSources = await QuestionSource.findAll();
        const categories = await Category.findAll({ attributes: ['category_id', 'category_name'] });

        const typeMap = {};
        for (const t of qTypes) {
            typeMap[t.type_code.toUpperCase()] = t;
        }

        const diffMap = {};
        for (const d of diffStatuses) {
            diffMap[d.code.toUpperCase()] = d;
        }

        const sourceMap = {};
        for (const s of questionSources) {
            sourceMap[s.name.toLowerCase()] = s;
        }

        const categoryMap = {};
        for (const c of categories) {
            categoryMap[c.category_name.toLowerCase()] = c;
        }

        // Existing questions with source_id and source_primary_id for duplicate check
        const existingSourceQuestions = await Question.findAll({
            where: {
                source_id: { [Op.ne]: null },
                source_primary_id: { [Op.ne]: null }
            },
            attributes: ['source_id', 'source_primary_id'],
            raw: true
        });

        const existingDbSourceSet = new Set();
        for (const eq of existingSourceQuestions) {
            existingDbSourceSet.add(`${eq.source_id}_${eq.source_primary_id}`);
        }

        const seenCsvSourceSet = new Set();

        const errors = [];
        const summary = {};
        const invalidRows = [];
        let validCount = 0;
        let invalidCount = 0;

        const insertData = {
            question: [],
            question_option: [],
            question_media: [],
            question_option_media: [],
            question_category_map: []
        };

        const hasHtmlTags = (str) => /<[a-z][\s\S]*>/i.test(str);

        // Helper to locate and verify an image file on server disk under public/question/media/
        const resolveImagePath = (rawPath) => {
            if (!rawPath) return null;
            let cleanPath = rawPath.replace(/\\/g, '/');
            cleanPath = cleanPath.replace(/^\/?(public\/(question|question_option)\/media\/)?/, '');
            if (!cleanPath) return null;

            const targetRelativePath = `public/question/media/${cleanPath}`;
            const absolutePath = path.join(__dirname, '../../', targetRelativePath);

            if (fs.existsSync(absolutePath)) {
                return {
                    absolutePath,
                    filename: path.basename(cleanPath),
                    targetRelativePath
                };
            }
            return null;
        };

        for (let r = 1; r < parsedLines.length; r++) {
            const row = parsedLines[r];
            if (row.length === 0 || row.every(cell => cell.trim() === '')) continue;

            const getValue = (idx) => {
                if (idx === -1 || idx === undefined || idx >= row.length) return '';
                return row[idx] ? row[idx].trim() : '';
            };

            const indexVal = getValue(indexIdx);
            const textVal = getValue(textIdx);
            const correctVal = getValue(correctIdx);
            const diffVal = getValue(diffIdx) || 'EASY';
            const instVal = getValue(instIdx);
            const expVal = getValue(expIdx);
            const sourceVal = getValue(sourceIdx);
            const categoryVal = getValue(categoryIdx);

            const rowErrors = [];
            const rowIdx = indexVal || `Row ${r}`;

            if (!indexVal) rowErrors.push("Missing 'index'");
            if (!correctVal) rowErrors.push("Missing 'correct_option'");

            // 1. Determine difficulty status
            let difficultyStatusId = 1;
            if (diffVal) {
                const diffModel = diffMap[diffVal.toUpperCase()];
                if (diffModel) {
                    difficultyStatusId = diffModel.difficulty_status_id;
                } else {
                    rowErrors.push(`Invalid difficulty: ${diffVal}`);
                }
            }

            // 2. Validate Question Source & Dynamic Primary Key
            let rowSourceId = null;
            let rowSourcePrimaryId = null;
            let matchedSourceObj = null;

            const manualSourceObj = sourceMap['manual'];

            if (sourceVal && sourceVal.toLowerCase() !== 'manual') {
                matchedSourceObj = sourceMap[sourceVal.toLowerCase()];
                if (!matchedSourceObj) {
                    rowErrors.push(`Invalid question source: '${sourceVal}'`);
                } else {
                    rowSourceId = matchedSourceObj.source_id;
                    if (sourcePkIdx !== -1) {
                        const pkVal = getValue(sourcePkIdx);
                        if (pkVal) {
                            rowSourcePrimaryId = pkVal;
                        }
                    }
                    if (!rowSourcePrimaryId) {
                        const rawText = textVal || '';
                        const textWithoutHtml = rawText.replace(/<[^>]*>/g, '');
                        const normalizedText = textWithoutHtml.replace(/\s+/g, '');
                        rowSourcePrimaryId = crypto.createHash('md5').update(normalizedText).digest('hex');
                    }
                }
            } else {
                // Manual source (sourceVal is empty, missing, or 'manual')
                if (manualSourceObj) {
                    matchedSourceObj = manualSourceObj;
                    rowSourceId = manualSourceObj.source_id;
                    
                    // Dynamic 32-character hash derived from question_text after removing all spaces and HTML tags
                    const rawText = textVal || '';
                    const textWithoutHtml = rawText.replace(/<[^>]*>/g, '');
                    const normalizedText = textWithoutHtml.replace(/\s+/g, '');
                    rowSourcePrimaryId = crypto.createHash('md5').update(normalizedText).digest('hex');
                }
            }

            // Check Duplicate for ALL sources
            if (rowSourceId && rowSourcePrimaryId) {
                const pairKey = `${rowSourceId}_${rowSourcePrimaryId}`;
                const sourceName = matchedSourceObj ? matchedSourceObj.name : 'Manual';

                if (existingDbSourceSet.has(pairKey)) {
                    rowErrors.push(`Existing data: This question already exists with '${sourceName}' question source in database.`);
                } else if (seenCsvSourceSet.has(pairKey)) {
                    rowErrors.push(`Duplicate data: This question appears multiple times in CSV with '${sourceName}' question source.`);
                } else {
                    seenCsvSourceSet.add(pairKey);
                }
            }

            // 3. Validate Category (Optional, case-insensitive check against Category.category_name)
            let rowCategoryId = null;
            if (categoryVal) {
                const matchedCatObj = categoryMap[categoryVal.toLowerCase()];
                if (!matchedCatObj) {
                    rowErrors.push(`Invalid category: '${categoryVal}'`);
                } else {
                    rowCategoryId = matchedCatObj.category_id;
                }
            }

            // Standard QUE question_code format
            const now = new Date();
            const year = now.getFullYear();
            const month = String(now.getMonth() + 1).padStart(2, '0');
            const day = String(now.getDate()).padStart(2, '0');
            const hours = String(now.getHours()).padStart(2, '0');
            const minutes = String(now.getMinutes()).padStart(2, '0');
            const seconds = String(now.getSeconds()).padStart(2, '0');
            const rand = String(Math.floor(100 + Math.random() * 900));
            const questionCode = `QUE${year}${month}${day}${hours}${minutes}${seconds}${rand}${r}`;

            // 4. Validate question text HTML images & image columns
            const rowImages = [];
            for (const imgCol of imageCols) {
                const val = getValue(imgCol.index);
                if (val) {
                    const resolved = resolveImagePath(val);
                    if (!resolved) {
                        rowErrors.push(`Image file not found under public/question/media/: ${val}`);
                    } else {
                        rowImages.push({
                            filePath: resolved.targetRelativePath,
                            position: parseFloat(imgCol.suffix) || 1.0
                        });
                    }
                }
            }

            // Verify embedded <img> tags in question_text
            let processedTextVal = textVal || '';
            if (processedTextVal && hasHtmlTags(processedTextVal)) {
                const imgRegex = /<img\s+[^>]*src=["']([^"']+)["'][^>]*>/gi;
                let match;
                while ((match = imgRegex.exec(processedTextVal)) !== null) {
                    const rawSrc = match[1];
                    const resolved = resolveImagePath(rawSrc);
                    if (!resolved) {
                        rowErrors.push(`Question text image file not found under public/question/media/: ${rawSrc}`);
                    } else {
                        processedTextVal = processedTextVal.replace(rawSrc, resolved.targetRelativePath);
                    }
                }
            }

            if (!processedTextVal && rowImages.length === 0) {
                rowErrors.push("Missing 'question_text' or question image");
            }

            // 5. Validate options
            const correctKeys = correctVal ? correctVal.split(',').map(c => c.trim().toLowerCase()).filter(Boolean) : [];
            const rowOptions = [];
            for (const optCol of optionCols) {
                let val = getValue(optCol.index);
                const optSuffixLower = optCol.suffix.toLowerCase();

                if (!val && correctKeys.includes(optSuffixLower)) {
                    val = 'NULL';
                }

                if (val) {
                    const isPathVal = val.startsWith('public/') || /\.(jpg|jpeg|png|gif|webp)$/i.test(val);
                    let processedOptVal = val;
                    if (isPathVal) {
                        const resolved = resolveImagePath(val);
                        if (!resolved) {
                            rowErrors.push(`Option image file not found under public/question/media/: ${val}`);
                        } else {
                            processedOptVal = resolved.targetRelativePath;
                        }
                    } else if (hasHtmlTags(val)) {
                        const imgRegex = /<img\s+[^>]*src=["']([^"']+)["'][^>]*>/gi;
                        let match;
                        while ((match = imgRegex.exec(val)) !== null) {
                            const rawSrc = match[1];
                            const resolved = resolveImagePath(rawSrc);
                            if (!resolved) {
                                rowErrors.push(`Option image file not found under public/question/media/: ${rawSrc}`);
                            } else {
                                processedOptVal = processedOptVal.replace(rawSrc, resolved.targetRelativePath);
                            }
                        }
                    }

                    rowOptions.push({
                        optionText: processedOptVal,
                        rawVal: val,
                        suffix: optCol.suffix,
                        isPath: isPathVal
                    });
                }
            }

            if (rowOptions.length < 2) {
                rowErrors.push(`At least 2 option columns must be non-empty.`);
            }



            // 6. Validate correct_option mapping and determine MCQ_SINGLE vs MCQ_MULTI
            let isMulti = false;
            let typeModel = null;
            if (correctVal) {
                isMulti = correctVal.includes(',');
                const typeCode = isMulti ? 'MCQ_MULTI' : 'MCQ_SINGLE';
                typeModel = typeMap[typeCode];
                if (!typeModel) {
                    rowErrors.push(`Required question type ${typeCode} not found in database.`);
                }

                if (typeModel && typeModel.max_options_allowed !== null) {
                    if (rowOptions.length > typeModel.max_options_allowed) {
                        rowErrors.push(`Too many options. Maximum allowed is ${typeModel.max_options_allowed}.`);
                    }
                }

                const optionSuffixes = rowOptions.map(o => o.suffix.toLowerCase());
                const invalidKeys = correctKeys.filter(ck => !optionSuffixes.includes(ck));
                if (invalidKeys.length > 0) {
                    rowErrors.push(`Correct option '${invalidKeys.join(', ')}' does not match any non-empty option suffix.`);
                }
            }

            if (rowErrors.length > 0) {
                invalidCount++;
                errors.push({
                    index: rowIdx,
                    message: rowErrors.join(', ')
                });
                invalidRows.push([...row, rowErrors.join('; ')]);
            } else {
                validCount++;
                if (typeModel) {
                    const typeCode = isMulti ? 'MCQ_MULTI' : 'MCQ_SINGLE';
                    summary[typeCode] = (summary[typeCode] || 0) + 1;
                }

                // Formatted text: Check if processedTextVal already contains HTML tags before wrapping in <p>
                let formattedText = '';
                if (processedTextVal) {
                    if (hasHtmlTags(processedTextVal)) {
                        formattedText = processedTextVal;
                    } else {
                        formattedText = `<p>${processedTextVal}</p>`;
                    }
                }
                const sortedImages = rowImages.sort((a, b) => a.position - b.position);
                for (const img of sortedImages) {
                    formattedText += `<p><img src="${img.filePath}" alt="Question Image" class="rounded-lg shadow-sm border border-gray-250 cursor-pointer transition-all hover:shadow-md" style="display: inline-block; max-width: 100%; max-height: 320px; width: auto; height: auto; margin: 12px 0;"><br></p>`;
                }

                insertData.question.push({
                    question_code: questionCode,
                    question_text: Helper.cleanMediaUrls(formattedText),
                    instruction_text: Helper.cleanMediaUrls(instVal) || null,
                    answer_explanation: Helper.cleanMediaUrls(expVal) || null,
                    question_type_id: typeModel.question_type_id,
                    difficulty_status_id: difficultyStatusId,
                    status_id: 1, // DRAFT
                    is_active: 1,
                    created_by_id: adminId,
                    source_id: rowSourceId,
                    source_primary_id: rowSourcePrimaryId
                });

                if (rowCategoryId) {
                    insertData.question_category_map.push({
                        question_code: questionCode,
                        category_id: rowCategoryId,
                        position: 1.00,
                        is_primary: 1
                    });
                }

                for (const img of rowImages) {
                    const filename = path.basename(img.filePath);
                    const ext = path.extname(filename).toLowerCase();
                    const mimeTypes = {
                        '.png': 'image/png',
                        '.jpg': 'image/jpeg',
                        '.jpeg': 'image/jpeg',
                        '.gif': 'image/gif',
                        '.webp': 'image/webp'
                    };
                    insertData.question_media.push({
                        question_code: questionCode,
                        media_type: 'IMAGE',
                        file_title: filename,
                        file_path: Helper.cleanMediaUrls(img.filePath),
                        mime_type: mimeTypes[ext] || 'application/octet-stream',
                        position: img.position
                    });
                }

                const correctKeys = correctVal.split(',').map(c => c.trim().toLowerCase()).filter(Boolean);
                rowOptions.forEach((opt, idx) => {
                    const isCorrect = correctKeys.includes(opt.suffix.toLowerCase()) ? 1 : 0;
                    let formattedOptionText = '';
                    if (opt.isPath) {
                        formattedOptionText = `<p><img src="${opt.optionText}" alt="Option Image" class="rounded-lg shadow-sm border border-gray-250 cursor-pointer transition-all hover:shadow-md" style="display: inline-block; max-width: 100%; max-height: 120px; width: auto; height: auto; margin: 4px 0;"><br></p>`;
                    } else if (hasHtmlTags(opt.optionText)) {
                        formattedOptionText = opt.optionText;
                    } else {
                        formattedOptionText = `<p>${opt.optionText}</p>`;
                    }
                    insertData.question_option.push({
                        question_code: questionCode,
                        option_key: opt.suffix.toUpperCase(),
                        option_text: Helper.cleanMediaUrls(formattedOptionText),
                        is_correct: isCorrect,
                        position: idx + 1,
                        _filePath: opt.isPath ? Helper.cleanMediaUrls(opt.optionText) : null
                    });
                });
            }
        }

        const formatCsvCell = (val) => {
            const str = (val === null || val === undefined) ? '' : String(val);
            if (str.includes('"') || str.includes(',') || str.includes('\n') || str.includes('\r')) {
                return `"${str.replace(/"/g, '""')}"`;
            }
            return str;
        };

        let invalidCsvText = null;
        if (invalidRows.length > 0) {
            const invalidHeaderCells = [...parsedLines[0], 'Issues'];
            const headerRowStr = invalidHeaderCells.map(formatCsvCell).join(',');
            const dataRowsStr = invalidRows.map(rCells => rCells.map(formatCsvCell).join(','));
            invalidCsvText = [headerRowStr, ...dataRowsStr].join('\n');
        }

        const isValid = errors.length === 0;
        return {
            isValid,
            fatalError: null,
            errors,
            summary,
            validCount,
            invalidCount,
            invalidCsvText,
            insertData
        };
    }

    async save(insertData) {
        const transaction = await sequelize.transaction();
        try {
            const chunkSize = 1000;
            const totalQuestions = insertData.question.length;

            for (let i = 0; i < totalQuestions; i += chunkSize) {
                const chunkQuestions = insertData.question.slice(i, i + chunkSize);
                const chunkQuestionCodes = chunkQuestions.map(q => q.question_code);

                // 1. Bulk insert Questions for this chunk
                await Question.bulkCreate(chunkQuestions, { transaction });

                // Fetch inserted Questions to map question_code to question_id
                const dbQuestions = await Question.findAll({
                    where: { question_code: { [Op.in]: chunkQuestionCodes } },
                    attributes: ['question_id', 'question_code'],
                    transaction,
                    raw: true
                });

                const codeToIdMap = {};
                for (const dq of dbQuestions) {
                    codeToIdMap[dq.question_code] = dq.question_id;
                }

                // 2. Prepare and bulk insert Question Media for this chunk
                const chunkMedia = insertData.question_media.filter(qm => 
                    chunkQuestionCodes.includes(qm.question_code)
                ).map(qm => {
                    return {
                        ...qm,
                        question_id: codeToIdMap[qm.question_code]
                    };
                });

                if (chunkMedia.length > 0) {
                    await QuestionMedia.bulkCreate(chunkMedia, { transaction });
                }

                // 3. Prepare and bulk insert Question Options for this chunk
                const chunkOptionsWithFilePath = [];
                const chunkOptions = insertData.question_option.filter(qo => 
                    chunkQuestionCodes.includes(qo.question_code)
                ).map(qo => {
                    const optionCopy = {
                        question_id: codeToIdMap[qo.question_code],
                        option_key: qo.option_key,
                        option_text: qo.option_text,
                        is_correct: qo.is_correct,
                        position: qo.position
                    };
                    if (qo._filePath) {
                        chunkOptionsWithFilePath.push({
                            question_code: qo.question_code,
                            option_key: qo.option_key,
                            filePath: qo._filePath
                        });
                    }
                    return optionCopy;
                });

                if (chunkOptions.length > 0) {
                    await QuestionOption.bulkCreate(chunkOptions, { transaction });

                    // If there are options with files, we need their option_id
                    if (chunkOptionsWithFilePath.length > 0) {
                        const dbOptions = await QuestionOption.findAll({
                            where: { question_id: { [Op.in]: Object.values(codeToIdMap) } },
                            attributes: ['option_id', 'question_id', 'option_key'],
                            transaction,
                            raw: true
                        });

                        const optionKeyMap = {};
                        for (const dbo of dbOptions) {
                            optionKeyMap[`${dbo.question_id}_${dbo.option_key.toUpperCase()}`] = dbo.option_id;
                        }

                        const chunkOptionMedia = chunkOptionsWithFilePath.map(optFile => {
                            const questionId = codeToIdMap[optFile.question_code];
                            const optionId = optionKeyMap[`${questionId}_${optFile.option_key.toUpperCase()}`];
                            if (!optionId) return null;

                            const optionFile = optFile.filePath;
                            const filename = path.basename(optionFile);
                            const ext = path.extname(filename).toLowerCase();
                            const mimeTypes = {
                                '.png': 'image/png',
                                '.jpg': 'image/jpeg',
                                '.jpeg': 'image/jpeg',
                                '.gif': 'image/gif',
                                '.webp': 'image/webp'
                            };
                            let fileSize = 0;
                            try {
                                const absolutePath = path.join(__dirname, '../../', optionFile);
                                fileSize = fs.statSync(absolutePath).size;
                            } catch (e) {}

                            return {
                                question_option_id: optionId,
                                media_type: 'IMAGE',
                                file_title: filename,
                                file_path: optionFile,
                                mime_type: mimeTypes[ext] || 'application/octet-stream',
                                file_size_bytes: fileSize,
                                position: 1.00
                            };
                        }).filter(Boolean);

                        if (chunkOptionMedia.length > 0) {
                            await QuestionOptionMedia.bulkCreate(chunkOptionMedia, { transaction });
                        }
                    }
                }

                // 4. Prepare and bulk insert Category Maps for this chunk
                const chunkCategoryMaps = (insertData.question_category_map || []).filter(qcm => 
                    chunkQuestionCodes.includes(qcm.question_code)
                ).map(qcm => {
                    return {
                        question_id: codeToIdMap[qcm.question_code],
                        category_id: qcm.category_id,
                        position: qcm.position,
                        is_primary: qcm.is_primary
                    };
                });

                if (chunkCategoryMaps.length > 0) {
                    await QuestionCategoryMap.bulkCreate(chunkCategoryMaps, { transaction });
                }
            }

            await transaction.commit();
            return { success: true };
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }
}

module.exports = new QuestionImportService();
