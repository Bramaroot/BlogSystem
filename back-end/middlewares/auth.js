const jwt = require('jsonwebtoken');

function verifyBearer(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.split(' ')[1];
  return jwt.verify(token, process.env.JWT_SECRET);
}

function auth(req, res, next) {
  try {
    const decoded = verifyBearer(req);
    if (!decoded) {
      return res.status(401).json({ error: 'Accès refusé. Token manquant.' });
    }
    req.user = decoded;
    next();
  } catch (err) {
    res.status(401).json({ error: 'Token invalide ou expiré.' });
  }
}

function optionalAuth(req, _res, next) {
  try {
    req.user = verifyBearer(req);
  } catch {
    req.user = null;
  }
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Accès réservé aux administrateurs.' });
  }
  next();
}

auth.optionalAuth = optionalAuth;
auth.requireAdmin = requireAdmin;
module.exports = auth;
