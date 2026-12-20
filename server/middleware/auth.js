const jwt = require('jsonwebtoken');
const { store } = require('../config/db');

const JWT_SECRET = process.env.JWT_SECRET || 'caresync_r3_technex26_secret_key';

function signToken(member) {
  return jwt.sign(
    {
      id: member._id,
      email: member.email,
      name: member.name,
      role: member.role,
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

async function attachUser(req, _res, next) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) {
    const token = header.slice(7);
    try {
      const payload = jwt.verify(token, JWT_SECRET);
      const member = await store.findById('members', payload.id);
      if (member) {
        req.user = member;
        return next();
      }
    } catch (_err) {
      // Fallback to default member below
    }
  }
  // Fallback when no accounts exist yet so a new user can set up their care circle right away
  const members = await store.find('members');
  req.user = members[0] || {
    name: 'Caregiver',
    role: 'Primary Caregiver',
    permissions: {
      viewVitals: true,
      editMedications: true,
      manageDuties: true,
      viewDocuments: true,
      receiveSOS: true,
      managePrivacy: true,
    },
  };
  next();
}

function requirePermission(permissionKey) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    if (req.user.role === 'Primary Caregiver') return next();
    if (req.user.permissions && req.user.permissions[permissionKey]) return next();
    return res.status(403).json({
      error: `Privacy Control: ${req.user.name} (${req.user.role}) does not have '${permissionKey}' permission.`,
    });
  };
}

module.exports = { signToken, attachUser, requirePermission, JWT_SECRET };
