const jwt = require('jsonwebtoken');
const { AdminToken } = require('../../models');
const sequelize = require('sequelize');
const { UnauthorizedError } = require('../../utils/errors');

class TokenService {
  generateAccessToken(admin) {
    return jwt.sign(
      {
        id: admin.id,
        email: admin.email,
        first_name: admin.first_name,
        last_name: admin.last_name,
        type: 'access'
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "15m" }
    );
  }

  generateRefreshToken(admin) {
    return jwt.sign(
      {
        id: admin.id,
        email: admin.email,
        first_name: admin.first_name,
        last_name: admin.last_name,
        type: 'refresh'
      },
      process.env.JWT_REFRESH_SECRET,
      { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "7d" }
    );
  }

  verifyAccessToken(token) {
    try {
      return jwt.verify(token, process.env.JWT_SECRET || 'access-secret');
    } catch (error) {
      throw new UnauthorizedError("Access token is invalid or expired.");
    }
  }

  verifyRefreshToken(token) {
    try {
      return jwt.verify(token, process.env.JWT_REFRESH_SECRET || 'refresh-secret');
    } catch (error) {
      throw new UnauthorizedError("Refresh token is invalid or expired.");
    }
  }

  async saveTokens(adminId, accessToken, refreshToken) {

    const accessDuration = process.env.JWT_EXPIRES_IN || '15m';
    const refreshDuration = process.env.JWT_REFRESH_EXPIRES_IN || '7d';

    const now = new Date();

    const accessTokenExpiry = new Date(
      now.getTime() + await this.parseDuration(accessDuration)
    );

    const refreshTokenExpiry = new Date(
      now.getTime() + await this.parseDuration(refreshDuration)
    );


    const tokenRecord = await AdminToken.create({
      admin_id: adminId,
      access_token: accessToken,
      refresh_token: refreshToken,
      expires_at: accessTokenExpiry,
      refresh_expires_at: refreshTokenExpiry,
      is_active: true
    });

    return tokenRecord;
  }

  async parseDuration(duration) {
    if (!duration) throw new Error('Duration is required');

    const match = duration.match(/^(\d+)([smhd])$/);
    if (!match) {
      throw new Error(`Invalid duration format: ${duration}`);
    }
    const value = parseInt(match[1], 10);
    const unit = match[2];
    switch (unit) {
      case 'm':
        return value * 60 * 1000;
      case 'h':
        return value * 60 * 60 * 1000;
      case 'd':
        return value * 24 * 60 * 60 * 1000;
      default:
        throw new Error('Invalid duration format');
    }
  };

  async invalidateToken(tokenId) {
    await AdminToken.update(
      { is_active: false },
      { where: { token_id: tokenId } }
    );
  }

  async cleanupTokens(adminId) {
    try {
      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      return await AdminToken.destroy({
        where: {
          admin_id: adminId,
          [sequelize.Op.or]: [
            { is_active: false, updated_at: { [sequelize.Op.lt]: oneDayAgo } },
            { refresh_expires_at: { [sequelize.Op.lt]: new Date() } }
          ]
        }
      });
    } catch (error) {
      console.error("Failed to cleanup tokens:", error);
    }
  }

  async getActiveTokens(adminId) {
    const tokens = await AdminToken.findAll({
      where: {
        admin_id: adminId,
        is_active: true
      }
    });
    return tokens.filter(t => new Date(t.expires_at) > new Date());
  }
  async getAccessToken(token, adminId) {
    const tokenRecord = await AdminToken.findOne({
      where: {
        admin_id: adminId,
        access_token: token,
        is_active: true
      }
    });
    if (tokenRecord && new Date(tokenRecord.expires_at) >= new Date()) {
      return tokenRecord;
    }
    return null;
  }
  async getActiveRefreshToken(token, adminId = null) {
    const where = {refresh_token: token, admin_id: adminId};
    if(!adminId) delete where.admin_id;

    return AdminToken.findOne({
      // where: {
      //   refresh_token: token,
      //   admin_id: adminId,
      //   // is_active: true,
      //   // refresh_expires_at: { [sequelize.Op.gt]: new Date() }
      // }
      where
    });
  }

  async delete(tokenId) {
    try {
      return await AdminToken.destroy({ where: { token_id: tokenId } });
    } catch (error) {
      throw error;
    }
  }
}

module.exports = new TokenService();