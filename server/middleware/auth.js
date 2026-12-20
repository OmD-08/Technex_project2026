const jwt = require('jsonwebtoken');
const { store } = require('../config/db');

const JWT_SECRET = process.env.JWT_SECRET || 'carepilot_r3_technex26_secret_key';

function signToken(member) {
  return jwt.sign(
    {
      id: member._id,
      familyId: member.familyId,
      email: member.email,
      name: member.name,
      role: member.role,
    },
    JWT_SECRET,
    { expiresIn: '30d' }
  );
}

async function attachUser(req, _res, next) {
  req.user = null;
  req.familyId = null;
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) {
    const token = header.slice(7);
    try {
      const payload = jwt.verify(token, JWT_SECRET);
      const member = await store.findById('members', payload.id);
      if (member) {
        req.user = member;
        req.familyId = member.familyId;
      }
    } catch (_err) {
      // Invalid or expired token -> stay unauthenticated
    }
  }
  next();
}

function requireAuth(req, res, next) {
  if (!req.user || !req.familyId) {
    return res.status(401).json({ error: 'Please sign in to access your family workspace.' });
  }
  next();
}

function requirePermission(permissionKey) {
  return (req, res, next) => {
    if (!req.user || !req.familyId) {
      return res.status(401).json({ error: 'Please sign in first.' });
    }
    if (req.user.role === 'Primary Caregiver') return next();
    if (req.user.permissions && req.user.permissions[permissionKey]) return next();
    return res.status(403).json({
      error: `Privacy Control: ${req.user.name} (${req.user.role}) does not have '${permissionKey}' permission.`,
    });
  };
}

module.exports = { signToken, attachUser, requireAuth, requirePermission, JWT_SECRET };
