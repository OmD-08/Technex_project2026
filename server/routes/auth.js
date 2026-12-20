const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { store } = require('../config/db');
const { signToken, requireAuth } = require('../middleware/auth');

const router = express.Router();

function sanitizeMember(m) {
  if (!m) return null;
  const { passwordHash, ...safe } = m;
  return safe;
}

function generateFamilyCode() {
  return `CP-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

async function ensureElderProfile(familyId, elderName = '') {
  const existing = await store.findOne('elderProfile', { familyId });
  if (existing) return existing;
  return store.create('elderProfile', {
    familyId,
    name: elderName,
    age: null,
    bloodGroup: '',
    address: '',
    conditions: [],
    allergies: [],
    primaryDoctor: { name: '', specialty: '', phone: '', hospital: '' },
    insurance: {
      provider: '',
      policyNumber: '',
      groupId: '',
      validUntil: '',
      tpaHelpline: '',
      coverageAmount: '',
      cashlessHospitals: [],
    },
  });
}

router.get('/members', requireAuth, async (req, res) => {
  const members = await store.find('members', { familyId: req.familyId });
  res.json(members.map(sanitizeMember));
});

router.get('/me', async (req, res) => {
  if (!req.user) return res.json({ user: null });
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
  await ensureElderProfile(member.familyId);
  const token = signToken(member);
  await store.logActivity(`Signed in as ${member.name} (${member.role})`, 'auth', member.name, '', member.familyId);
  res.json({ token, user: sanitizeMember(member) });
});

router.post('/switch-member', requireAuth, async (req, res) => {
  const { memberId } = req.body;
  const member = await store.findById('members', memberId);
  if (!member || member.familyId !== req.familyId) {
    return res.status(404).json({ error: 'Family member not found in your workspace.' });
  }
  const token = signToken(member);
  await store.logActivity(`Switched active caregiver view to ${member.name}`, 'auth', member.name, '', req.familyId);
  res.json({ token, user: sanitizeMember(member) });
});

router.post('/register', async (req, res) => {
  const { name, email, password, relation, role, phone, shiftPreference, familyCode, elderName } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required.' });
  }
  if (String(password).length < 4) {
    return res.status(400).json({ error: 'Password must be at least 4 characters.' });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await store.findOne('members', { email: normalizedEmail });
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  // Determine familyId:
  // 1) Explicit familyCode provided -> verify it exists
  // 2) Signed-in user adding a member inside their own family -> reuse req.familyId
  // 3) Brand-new public signup -> generate a brand-new private familyId
  let familyId = '';
  let isNewFamily = false;

  const trimmedCode = (familyCode || '').trim().toUpperCase();
  if (trimmedCode) {
    const existingFamilyMember = await store.findOne('members', { familyId: trimmedCode });
    if (!existingFamilyMember) {
      return res.status(404).json({ error: `Family Invite Code "${trimmedCode}" was not found.` });
    }
    familyId = trimmedCode;
  } else if (req.familyId) {
    familyId = req.familyId;
  } else {
    familyId = generateFamilyCode();
    isNewFamily = true;
  }

  const initials = name
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const assignedRole = isNewFamily ? 'Primary Caregiver' : (role || 'Family Caregiver');

  const member = await store.create('members', {
    familyId,
    name: name.trim(),
    email: normalizedEmail,
    passwordHash: bcrypt.hashSync(password, 8),
    relation: relation || (isNewFamily ? 'Family Coordinator' : 'Family Member'),
    role: assignedRole,
    phone: phone || '',
    avatar: initials || 'FC',
    shiftPreference: shiftPreference || 'Flexible',
    permissions: {
      viewVitals: true,
      editMedications: assignedRole !== 'Doctor / Viewer',
      manageDuties: assignedRole !== 'Doctor / Viewer',
      viewDocuments: true,
      receiveSOS: assignedRole !== 'Doctor / Viewer',
      managePrivacy: assignedRole === 'Primary Caregiver',
    },
  });

  await ensureElderProfile(familyId, elderName || '');

  const token = signToken(member);
  await store.logActivity(
    isNewFamily
      ? `Created private Care Pilot family workspace (${familyId})`
      : `Added family member: ${member.name} (${member.role})`,
    'auth',
    req.user?.name || member.name,
    '',
    familyId
  );

  res.status(201).json({ token, user: sanitizeMember(member), familyId });
});

router.delete('/members/:id', requireAuth, async (req, res) => {
  const members = await store.find('members', { familyId: req.familyId });
  const target = members.find((m) => String(m._id) === String(req.params.id));
  if (!target) {
    return res.status(404).json({ error: 'Account not found in your family workspace.' });
  }

  await store.deleteById('members', req.params.id);
  await store.logActivity(`Deleted account: ${target.name} (${target.role})`, 'auth', req.user?.name || 'System', '', req.familyId);

  const remaining = members.filter((m) => String(m._id) !== String(req.params.id));
  const deletedSelf = req.user && String(req.user._id) === String(target._id);
  const nextUser = deletedSelf ? (remaining[0] || null) : req.user;

  res.json({
    deleted: true,
    deletedId: target._id,
    deletedSelf,
    user: sanitizeMember(nextUser),
    members: remaining.map(sanitizeMember),
    token: deletedSelf ? (nextUser ? signToken(nextUser) : '') : undefined,
  });
});

module.exports = router;
