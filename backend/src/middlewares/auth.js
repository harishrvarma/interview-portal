const tokenService = require('../services/admin/token');
const adminService = require('../services/admin');

const authMiddleware = async (req, res, next) => {
  try {
    // Get token from header
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'No token provided'
      });
    }

    const token = authHeader && authHeader.split(" ")[1];

    // Verify token
    const decoded = tokenService.verifyAccessToken(token);

    // Check if token exists in DB and is active
    const tokenRecord = await tokenService.getAccessToken(token,decoded.id);

    if (!tokenRecord) {
      return res.status(401).json({
        success: false,
        message: 'Token is invalid or has been revoked'
      });
    }
    // check if admin exists
    const admin = await adminService.getAdminById(decoded.id);
    if (!admin) {
      return res.status(404).json({
        success: false,
        message: 'Admin not found'
      });
    }
    // Attach to request
    req.admin = admin;
    req.tokenId = tokenRecord.token_id;

    next();

  } catch (error) {
    return res.status(401).json({
      success: false,
      message: error.message
    });
  }
};

module.exports = authMiddleware;