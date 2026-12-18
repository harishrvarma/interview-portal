const Helper = require('../helpers/data');
const { ValidationError } = require('../utils/errors');

const decryptId = async (req, res, next) => {
  try {
    const rawParam = String(req.params.id || '').trim();
    if (/^\d+$/.test(rawParam)) {
      req.params.id = parseInt(rawParam, 10);
      return next();
    }
    const decrypted = await Helper.decryptValue(rawParam);
    const numericId = parseInt(decrypted, 10);
    if (isNaN(numericId)) throw new Error('Invalid id');
    req.params.id = numericId;
    next();
  } catch {
    next(new ValidationError('Invalid or tampered id.'));
  }
};

module.exports = decryptId;
