const { sendResponse } = require("../helpers/response");
const { admin } = require('../models');
const adminService = require("../services/admin");
const tokenService = require("../services/admin/token");
const Helper = require("../helpers/data");
const PasswordValidator = require("../utils/passwordValidator");
const { ValidationError,ForbiddenError,UnauthorizedError,AdminNotFoundError } = require('../utils/errors');

class AuthController {
    async login(req, res,next) {
        try {
            const { email, password } = req.body || {};
            
            if(!email) throw new ValidationError("Email is required.");
            if(!password) throw new ValidationError("Password is required.");
            const admin = await adminService.getAdminByEmail(email);
            if (!admin) {
                throw new AdminNotFoundError("Admin not found.");
            }

            // decrypt password and comapre with admin password
            const decryptedPassword = await Helper.decryptValue(password);
            const match = await PasswordValidator.comparePassword(decryptedPassword, admin.password);
            if (!match) throw new ValidationError("Invalid password provided.");

            if (!admin.status) throw new ForbiddenError("Your account is temporarily disabled.");

            // generate tokens
            const accessToken = await tokenService.generateAccessToken(admin);
            const refreshToken = await tokenService.generateRefreshToken(admin);
            console.log("admin.id",admin.id)
            const tokenRecord = await tokenService.saveTokens(
                admin.id,
                accessToken,
                refreshToken,
            );
            await admin.update({ last_login_date: new Date() });

            return sendResponse(res, { message: "Logged in successfully", data: { accessToken, refreshToken } });
        } catch (error) {
            next(error);
        }
    }

    async refresh(req, res,next) {
        try {
            const { token } = req.body;
            if (!token) throw new ValidationError("Refresh Token Required");
            
            const decoded = tokenService.verifyRefreshToken(token);
            
            const tokenRecord = await tokenService.getActiveRefreshToken(token, decoded.id);
            
            let isValid = false;
            let isRotatedRecently = false;
            
            if (tokenRecord) {
                if (tokenRecord.is_active && tokenRecord.refresh_expires_at >= new Date()) {
                    isValid = true;
                } else if (!tokenRecord.is_active) {
                    // Allow a 30-second grace period for concurrent requests/multi-tab refreshes
                    const gracePeriodMs = 30000;
                    const timeSinceUpdate = new Date() - new Date(tokenRecord.updated_at);
                    if (timeSinceUpdate < gracePeriodMs) {
                        isValid = true;
                        isRotatedRecently = true;
                    }
                }
            }

            if (!isValid) {
                if (tokenRecord && tokenRecord.refresh_expires_at < new Date()) {
                    await tokenService.delete(tokenRecord.token_id);
                }
                throw new UnauthorizedError("Refresh token is invalid or expired.");
            }

            const admin = await adminService.getAdminById(decoded.id);
            if (!admin) throw new AdminNotFoundError("Admin not found.");
            if (!admin.status) throw new ForbiddenError("Your account is temporarily disabled.");

            // Soft-invalidate the current token only if it was active
            if (!isRotatedRecently) {
                await tokenService.invalidateToken(tokenRecord.token_id);
            }

            const newAccessToken = tokenService.generateAccessToken(admin);
            const newRefreshToken = tokenService.generateRefreshToken(admin);
            
            await tokenService.saveTokens(admin.id, newAccessToken, newRefreshToken);
            await tokenService.cleanupTokens(admin.id);

            return sendResponse(res, { message: "Tokens refreshed successfully", data: { accessToken: newAccessToken, refreshToken: newRefreshToken } });
        } catch (error) {
            next(error);
        }
    }

    async logout(req, res,next) {
        try {
            if (!req.tokenId) throw new ValidationError("Token Required ."); 
            await tokenService.delete(req.tokenId);
            return sendResponse(res, { success: true, message: "Logged out successfully" });
        } catch (error) {
            next(error);
        }
    }
}
module.exports = new AuthController();