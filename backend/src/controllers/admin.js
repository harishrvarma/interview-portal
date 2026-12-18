const { sendResponse } = require("../helpers/response");
const Helper = require("../helpers/data");
const PasswordValidator = require("../utils/passwordValidator");
const { ValidationError } = require('../utils/errors');
const adminService = require("../services/admin");
const roleService = require("../services/admin/role");
class AdminController {
    // get form options (for create form)
    async getOptions(req, res, next) {
        try {
            const data = await adminService.getOptions();
            return sendResponse(res, { success: true, message: 'Options fetched successfully', data });
        } catch (error) {
            next(error);
        }
    }

    // create admin
    async createAdmin(req,res,next) {
        try {
            const bodyData = structuredClone(req.body);
            if ('role_id' in bodyData) bodyData.role_id = bodyData.role_id !== '' ? parseInt(bodyData.role_id) : null;

            if(await adminService.getAdminByEmail(bodyData.email)){
                throw new ValidationError("Admin with same email already exists");
            }

            const password = await Helper.decryptValue(bodyData.password);

            const {isValid, errors} = await PasswordValidator.validatePasswordStrength(password);
            if(!isValid){
                throw new ValidationError(errors.join(', '));
            }
            bodyData.password = await PasswordValidator.hashPassword(password);

            const admin = await adminService.create(bodyData);
            
            return sendResponse(res, { success: true, message: "Admin created successfully", statusCode: 201 });
        } catch (error) {
            next(error)
            
        }
    }

    // get admins
    async getAdmins(req, res, next) {
        try {
            const { page, limit, sort_by, sort_dir } = req.query;
            const { first_name, last_name, email, role_id, status, id, last_login_date } = req.body;

            const filters = {};
            if (first_name)      filters.first_name      = first_name;
            if (last_name)       filters.last_name       = last_name;
            if (email)           filters.email           = email;
            if (role_id)         filters.role_id         = role_id;
            if (status)          filters.status          = status;
            if (id)              filters.id              = id;
            if (last_login_date) filters.last_login_date = last_login_date;

            const data = await adminService.get({
                filters,
                page:     parseInt(page)  || 1,
                limit:    parseInt(limit) || 10,
                sort_by:  sort_by  || 'created_at',
                sort_dir: sort_dir || 'DESC',
            });

            return sendResponse(res, {
                success: true,
                message: "Admins fetched successfully",
                data: data
            });
        } catch (error) {
            next(error);
        }
    }

    // get single admin
    async getAdmin(req, res, next) {
        try {
            const { id } = req.params;
            const [admin, roleOptions] = await Promise.all([
                adminService.getAdminById(id),
                roleService.getRoleOptions(),
            ]);
            const statusOptions = Helper.getStatusOptions();
            if (!admin) throw new ValidationError("Admin not found.");
            return sendResponse(res, {
                success: true,
                message: "Admin fetched successfully",
                data: { admin, roleOptions, statusOptions }
            });
        } catch (error) {
            next(error);
        }
    }
    // update admin
    async updateAdmin(req, res, next) {
        try {
            const { id } = req.params;
            const bodyData = structuredClone(req.body);

            const admin = await adminService.getAdminById(id);
            if (!admin) throw new ValidationError("Admin not found.");

            if (bodyData.email && bodyData.email !== admin.email) {
                const existing = await adminService.getAdminByEmail(bodyData.email);
                if (existing) throw new ValidationError("Admin with same email already exists.");
            }

            if ('role_id' in bodyData) bodyData.role_id = bodyData.role_id !== '' ? parseInt(bodyData.role_id) : null;

            if (bodyData.password) {
                const password = await Helper.decryptValue(bodyData.password);
                const { isValid, errors } = await PasswordValidator.validatePasswordStrength(password);
                if (!isValid) throw new ValidationError(errors.join(', '));
                bodyData.password = await PasswordValidator.hashPassword(password);
            }

            await adminService.update(id, bodyData);
            return sendResponse(res, { success: true, message: "Admin updated successfully" });
        } catch (error) {
            next(error);
        }
    }

    // delete admin
    async deleteAdmin(req, res, next) {
        try {
            const { id } = req.params;

            const admin = await adminService.getAdminById(id);
            if (!admin) throw new ValidationError("Admin not found.");

            await adminService.delete(id);
            return sendResponse(res, { success: true, message: "Admin deleted successfully" });
        } catch (error) {
            next(error);
        }
    }
    // mass update status
    async massUpdateStatus(req, res, next) {
        try {
            const { ids, payload } = req.body;

            if (!Array.isArray(ids) || ids.length === 0)
                throw new ValidationError('ids must be a non-empty array.');

            const status = parseInt(payload?.status);
            if (isNaN(status) || ![0, 1].includes(status))
                throw new ValidationError('status must be 0 or 1.');

            await adminService.massUpdateStatus(ids, status);
            return sendResponse(res, { success: true, message: 'Status updated successfully.' });
        } catch (error) {
            next(error);
        }
    }
}
module.exports = new AdminController();