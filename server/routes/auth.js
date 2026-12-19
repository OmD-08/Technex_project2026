const express = require('express');
const bcrypt = require('bcryptjs');
const { store } = require('../config/db');
const { signToken } = require('../middleware/auth');

const router = express.Router();

function sanitizeMember(m) {
  if (!m) return null;
  const { passwordHash, ...safe } = m;
  return safe;
}

router.get('/members', async (_req, res) => {
  const members = await store.find('members');
  res.json(members.map(sanitizeMember));
});

router.get('/me', async (req, res) => {
  res.json({ user: sanitizeMember(req.user) });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }
  const member = await store.findOne('members', { email: email.trim().toLowerCase() });
  if (!member || !bcrypt.compareSync(password, member.passwordHash || '')) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }
  const token = signToken(member);
  await store.logActivity(`Signed in as ${member.name} (${member.role})`, 'auth', member.name);
  res.json({ token, user: sanitizeMember(member) });
});

router.post('/switch-member', async (req, res) => {
  const { memberId } = req.body;
  const member = await store.findById('members', memberId);
  if (!member) return res.status(404).json({ error: 'Family member not found.' });
  const token = signToken(member);
  await store.logActivity(`Switched active caregiver view to ${member.name}`, 'auth', member.name);
  res.json({ token, user: sanitizeMember(member) });
});

router.post('/register', async (req, res) => {
  const { name, email, password, relation, role, phone, shiftPreference } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required.' });
  }
  const normalizedEmail = email.trim().toLowerCase();
  const existing = await store.findOne('members', { email: normalizedEmail });
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }
  const initials = name
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const member = await store.create('members', {
    name: name.trim(),
    email: normalizedEmail,
    passwordHash: bcrypt.hashSync(password, 8),
    relation: relation || 'Family Member',
    role: role || 'Family Caregiver',
    phone: phone || '',
    avatar: initials || 'FC',
    shiftPreference: shiftPreference || 'Flexible',
    permissions: {
      viewVitals: true,
      editMedications: role !== 'Doctor / Viewer',
      manageDuties: role !== 'Doctor / Viewer',
      viewDocuments: true,
      receiveSOS: role !== 'Doctor / Viewer',
      managePrivacy: role === 'Primary Caregiver',
    },
  });
  const token = signToken(member);
  await store.logActivity(`Added family member: ${member.name} (${member.role})`, 'auth', req.user?.name || member.name);
  res.status(201).json({ token, user: sanitizeMember(member) });
});

router.delete('/members/:id', async (req, res) => {
  const members = await store.find('members');
  if (members.length <= 1) {
    return res.status(400).json({ error: 'Cannot delete the last remaining family account.' });
  }
  const target = members.find((m) => String(m._id) === String(req.params.id));
  if (!target) {
    return res.status(404).json({ error: 'Account not found.' });
  }

  await store.deleteById('members', req.params.id);
  await store.logActivity(`Deleted account: ${target.name} (${target.role})`, 'auth', req.user?.name || 'System');

  const remaining = members.filter((m) => String(m._id) !== String(req.params.id));
  const deletedSelf = req.user && String(req.user._id) === String(target._id);
  const nextUser = deletedSelf ? remaining[0] : req.user;

  res.json({
    deleted: true,
    deletedId: target._id,
    deletedSelf,
    user: sanitizeMember(nextUser),
    members: remaining.map(sanitizeMember),
    token: deletedSelf && nextUser ? signToken(nextUser) : undefined,
  });
});

module.exports = router;
