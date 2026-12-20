const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const mongoose = require('mongoose');
const models = require('../models/schemas');
const { createSeedData } = require('../data/seedData');

const DATA_FILE = path.join(__dirname, '..', 'data', 'db.json');

const MODEL_MAP = {
  elderProfile: models.ElderProfile,
  members: models.Member,
  medications: models.Medication,
  duties: models.Duty,
  appointments: models.Appointment,
  vitals: models.Vital,
  vaccinations: models.Vaccination,
  dietExercise: models.DietExercise,
  documents: models.Document,
  emergencyContacts: models.EmergencyContact,
  emergencyAlerts: models.EmergencyAlert,
  activityLogs: models.ActivityLog,
  consentLogs: models.ConsentLog,
};

let useMongo = false;
let localStore = null;

function persistLocal() {
  try {
    fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify(localStore, null, 2), 'utf8');
  } catch (err) {
    console.error('Failed to persist local JSON store:', err.message);
  }
}

function loadLocalStore() {
  if (fs.existsSync(DATA_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
      const seed = createSeedData();
      // Ensure every collection key exists
      for (const key of Object.keys(seed)) {
        if (!Array.isArray(parsed[key])) parsed[key] = seed[key];
      }
      localStore = parsed;
      return;
    } catch (err) {
      console.warn('Corrupt local store detected, re-seeding:', err.message);
    }
  }
  localStore = createSeedData();
  persistLocal();
}

async function seedMongoIfEmpty() {
  const count = await models.ElderProfile.countDocuments();
  if (count > 0) return;
  const seed = createSeedData();
  for (const [key, items] of Object.entries(seed)) {
    const Model = MODEL_MAP[key];
    if (!Model || !items.length) continue;
    const cleaned = items.map(({ _id, ...rest }) => rest);
    await Model.insertMany(cleaned);
  }
  console.log('Seeded initial Care Pilot R3 data into MongoDB.');
}

async function connectDB() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/carepilot_r3';
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 2000 });
    useMongo = true;
    await seedMongoIfEmpty();
    console.log(`Connected to MongoDB (${uri})`);
  } catch (err) {
    useMongo = false;
    loadLocalStore();
    console.log('MongoDB not detected locally — running with persistent Mongoose-compatible JSON store (server/data/db.json).');
  }
}

function getDbMode() {
  return useMongo ? 'mongodb' : 'local-json-fallback';
}

function matchesQuery(doc, query = {}) {
  return Object.entries(query).every(([k, v]) => doc[k] === v);
}

const store = {
  async find(collection, query = {}) {
    if (useMongo) {
      return MODEL_MAP[collection].find(query).lean();
    }
    return (localStore[collection] || []).filter((item) => matchesQuery(item, query));
  },

  async findOne(collection, query = {}) {
    if (useMongo) {
      return MODEL_MAP[collection].findOne(query).lean();
    }
    return (localStore[collection] || []).find((item) => matchesQuery(item, query)) || null;
  },

  async findById(collection, id) {
    if (useMongo) {
      return MODEL_MAP[collection].findById(id).lean();
    }
    return (localStore[collection] || []).find((item) => String(item._id) === String(id)) || null;
  },

  async create(collection, data) {
    if (useMongo) {
      const created = await MODEL_MAP[collection].create(data);
      return created.toObject();
    }
    const item = {
      _id: `${collection.slice(0, 3)}-${crypto.randomBytes(5).toString('hex')}`,
      ...data,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    if (!localStore[collection]) localStore[collection] = [];
    localStore[collection].push(item);
    persistLocal();
    return item;
  },

  async updateById(collection, id, updates) {
    if (useMongo) {
      return MODEL_MAP[collection].findByIdAndUpdate(id, updates, { new: true }).lean();
    }
    const list = localStore[collection] || [];
    const idx = list.findIndex((item) => String(item._id) === String(id));
    if (idx === -1) return null;
    list[idx] = { ...list[idx], ...updates, updatedAt: new Date().toISOString() };
    persistLocal();
    return list[idx];
  },

  async deleteById(collection, id) {
    if (useMongo) {
      return MODEL_MAP[collection].findByIdAndDelete(id).lean();
    }
    const list = localStore[collection] || [];
    const idx = list.findIndex((item) => String(item._id) === String(id));
    if (idx === -1) return null;
    const [removed] = list.splice(idx, 1);
    persistLocal();
    return removed;
  },

  async logActivity(action, category = 'general', actor = 'Family Caregiver', details = '', familyId = '') {
    return this.create('activityLogs', {
      familyId,
      action,
      category,
      actor,
      details,
      timestamp: new Date().toISOString(),
    });
  },
};

module.exports = { connectDB, getDbMode, store };
