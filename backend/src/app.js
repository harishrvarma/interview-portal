// restart: 2026-06-30T06:56:40Z
const express = require("express");
const routes = require("./routes");
const errorHandler = require('./middlewares/errorHandler');
const path = require('path');
const cors = require('cors');
const app = express();

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use(express.static(path.join(__dirname, '../public')));
app.use('/public', express.static(path.join(__dirname, '../public')));
const getCorsOrigins = () => {
    if (!process.env.CORS_ORIGIN) return [];
    return process.env.CORS_ORIGIN
        .split(',')
        .map(o => o.trim().replace(/\$\{([^}]+)\}/g, (_, key) => process.env[key] || ''))
        .filter(Boolean);
};

const allowedOrigins = getCorsOrigins();

app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }
        callback(null, false);
    },
    credentials: true
}));

// Simple manual cookie parser middleware
app.use((req, res, next) => {
    const rawCookies = req.headers.cookie || '';
    req.cookies = {};
    rawCookies.split(';').forEach(cookie => {
        const index = cookie.indexOf('=');
        if (index !== -1) {
            const key = cookie.substring(0, index).trim();
            const val = cookie.substring(index + 1).trim();
            try {
                req.cookies[key] = decodeURIComponent(val);
            } catch (e) {
                req.cookies[key] = val;
            }
        }
    });
    next();
});


// temporary route to diagnose papers
app.get('/api/diagnose-papers', async (req, res) => {
    try {
        const questionPaperService = require('./services/questionPaper');
        const data = await questionPaperService.get({
            filters: {},
            page: 1,
            limit: 10
        });
        res.json({ success: true, data });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

//routes
app.use("/", routes);

// handle errors
app.use(errorHandler);

module.exports = app;
