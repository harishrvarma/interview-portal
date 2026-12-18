'use strict';

const multer = require('multer');
const path = require('path');
const fs = require('fs');

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        let dest = path.join(__dirname, '../../public/candidate');
        if (file.fieldname === 'resume') {
            dest = path.join(dest, 'resume');
        } else if (file.fieldname === 'profile_photo') {
            dest = path.join(dest, 'profile-photo');
        } else if (file.fieldname === 'image' || file.fieldname === 'question_option_image') {
            const questionCode = req.query?.question_code || req.body?.question_code || '';
            dest = questionCode
                ? path.join(__dirname, '../../public/question/media', questionCode)
                : path.join(__dirname, '../../public/question/media');
        }
        fs.mkdirSync(dest, { recursive: true });
        cb(null, dest);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024 // Max 5MB
    }
});

module.exports = upload;
