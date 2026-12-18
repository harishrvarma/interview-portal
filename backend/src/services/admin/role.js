const { AdminRole } = require("../../models");

class RoleService {
  async getRoleOptions() {
    const roles = await AdminRole.findAll({
      attributes: ["role_id", "name"],
      order: [["name", "ASC"]],
    });
    return roles.map((r) => ({ value: String(r.role_id), label: r.name }));
  }
}

module.exports = new RoleService();
