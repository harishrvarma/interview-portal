const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const candidateService = require("../services/frontend/candidate");
const candidateTokenService = require("../services/frontend/candidate/token");
const tokenService = require("../services/admin/token");
const adminService = require("../services/admin");
const candidatePaperService = require("../services/frontend/assessment/candidate/paper");
const violationService = require("../services/assessmentCandidateViolationSummary");
const { AssessmentPaper, AssessmentCandidatePaper } = require("../models");

let ioInstance = null;

const parseCookies = (cookieHeader) => {
    const cookies = {};
    if (!cookieHeader) return cookies;
    cookieHeader.split(';').forEach(cookie => {
        const index = cookie.indexOf('=');
        if (index !== -1) {
            const key = cookie.substring(0, index).trim();
            const val = cookie.substring(index + 1).trim();
            try {
                cookies[key] = decodeURIComponent(val);
            } catch (e) {
                cookies[key] = val;
            }
        }
    });
    return cookies;
};

const getCorsOrigins = () => {
    if (!process.env.CORS_ORIGIN) return [];
    return process.env.CORS_ORIGIN
        .split(',')
        .map(o => o.trim().replace(/\$\{([^}]+)\}/g, (_, key) => process.env[key] || ''))
        .filter(Boolean);
};

const initSocket = (server) => {
    const allowedOrigins = getCorsOrigins();

    const io = new Server(server, {
        cors: {
            origin: (origin, callback) => {
                if (!origin || allowedOrigins.includes(origin)) {
                    return callback(null, true);
                }
                callback(null, false);
            },
            credentials: true
        },
        pingTimeout: 30000,
        pingInterval: 15000
    });

    ioInstance = io;

    io.use(async (socket, next) => {
        try {
            let token = socket.handshake.auth?.token;
            let role = socket.handshake.auth?.role || 'candidate';

            const cookies = parseCookies(socket.handshake.headers.cookie);
            if (!token && role === 'candidate') {
                token = cookies.candidate_draft_token;
            }

            if (!token) {
                const authHeader = socket.handshake.headers.authorization;
                if (authHeader && authHeader.startsWith('Bearer ')) {
                    token = authHeader.split(' ')[1];
                }
            }

            if (!token) {
                return next(new Error("Authentication error: No token provided"));
            }

            if (role === 'admin') {
                let decoded;
                try {
                    decoded = tokenService.verifyAccessToken(token);
                } catch (e) {
                    return next(new Error("Authentication error: Admin session expired"));
                }
                const tokenRecord = await tokenService.getAccessToken(token, decoded.id);
                if (!tokenRecord) {
                    return next(new Error("Authentication error: Admin token invalid"));
                }
                const admin = await adminService.getAdminById(decoded.id);
                if (!admin) {
                    return next(new Error("Authentication error: Admin not found"));
                }
                socket.admin = admin;
                socket.role = 'admin';
                return next();
            } else {
                let decoded;
                try {
                    decoded = jwt.verify(token, process.env.JWT_SECRET || 'access-secret');
                } catch (e) {
                    return next(new Error("Authentication error: Candidate session expired"));
                }

                if (!decoded || !decoded.candidate_id) {
                    return next(new Error("Authentication error: Invalid candidate token"));
                }

                const tokenRecord = await candidateTokenService.getAccessToken(token, decoded.candidate_id);
                if (!tokenRecord) {
                    return next(new Error("Authentication error: Candidate token invalid"));
                }

                const candidate = await candidateService.findByPk(decoded.candidate_id);
                if (!candidate) {
                    return next(new Error("Authentication error: Candidate not found"));
                }

                if (candidate.status === 0) {
                    return next(new Error("Authentication error: Candidate account inactive"));
                }

                socket.candidate = candidate;
                socket.role = 'candidate';
                return next();
            }
        } catch (err) {
            return next(new Error("Authentication error: " + err.message));
        }
    });

    io.on("connection", (socket) => {
        console.log(`Socket connected: ${socket.id} (Role: ${socket.role})`);

        socket.on("join_exam", async ({ url_key }, callback) => {
            try {
                if (socket.role !== 'candidate' || !socket.candidate) {
                    return callback?.({ success: false, message: "Unauthorized role for join_exam" });
                }

                const assessmentPaper = await AssessmentPaper.findOne({
                    where: { url_key, is_active: 1 }
                });
                if (!assessmentPaper) {
                    return callback?.({ success: false, message: "Exam paper not found." });
                }

                const candidatePaper = await AssessmentCandidatePaper.findOne({
                    where: {
                        candidate_id: socket.candidate.candidate_id,
                        assessment_id: assessmentPaper.assessment_id,
                        paper_id: assessmentPaper.paper_id
                    }
                });
                if (!candidatePaper) {
                    return callback?.({ success: false, message: "Exam session not initialized." });
                }

                socket.candidate_paper_id = candidatePaper.candidate_paper_id;
                socket.url_key = url_key;

                const roomName = `candidate-paper-${candidatePaper.candidate_paper_id}`;
                socket.join(roomName);

                console.log(`Candidate ${socket.candidate.candidate_id} joined room: ${roomName}`);
                callback?.({ success: true, candidate_paper_id: candidatePaper.candidate_paper_id });
            } catch (err) {
                console.error("join_exam failed:", err);
                callback?.({ success: false, message: err.message });
            }
        });

        socket.on("heartbeat", async (data, callback) => {
            try {
                if (socket.role !== 'candidate' || !socket.candidate_paper_id) {
                    return callback?.({ success: false, message: "Session not initialized" });
                }

                const response = await candidatePaperService.heartbeat(socket.candidate.candidate_id, socket.url_key);
                callback?.(response);
            } catch (err) {
                console.error("heartbeat failed:", err);
                callback?.({ success: false, message: err.message });
            }
        });

        socket.on("log_violation", async ({ violation_code, violation_data }, callback) => {
            try {
                if (socket.role !== 'candidate' || !socket.candidate_paper_id) {
                    return callback?.({ success: false, message: "Session not initialized" });
                }

                const result = await violationService.logViolation(socket.candidate_paper_id, violation_code, violation_data);
                
                io.to("admin-results").emit("violation_logged", {
                    candidate_paper_id: socket.candidate_paper_id,
                    violation_code,
                    total_count: result.total_count
                });

                callback?.({ success: true, data: result });
            } catch (err) {
                console.error("log_violation failed:", err);
                callback?.({ success: false, message: err.message });
            }
        });

        socket.on("admin_join", (data, callback) => {
            try {
                if (socket.role !== 'admin') {
                    return callback?.({ success: false, message: "Unauthorized role for admin_join" });
                }

                socket.join("admin-results");
                console.log(`Admin ${socket.admin.admin_id} joined admin-results monitoring`);
                callback?.({ success: true });
            } catch (err) {
                console.error("admin_join failed:", err);
                callback?.({ success: false, message: err.message });
            }
        });

        socket.on("disconnect", () => {
            console.log(`Socket disconnected: ${socket.id}`);
        });
    });
};

const getIo = () => ioInstance;

module.exports = {
    initSocket,
    getIo
};
