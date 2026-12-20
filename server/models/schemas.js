const mongoose = require('mongoose');

const elderProfileSchema = new mongoose.Schema({
  familyId: { type: String, required: true, index: true },
  name: { type: String, default: '' },
  age: Number,
  bloodGroup: String,
  address: String,
  conditions: [String],
  allergies: [String],
  primaryDoctor: {
    name: String,
    specialty: String,
    phone: String,
    hospital: String,
  },
  insurance: {
    provider: String,
    policyNumber: String,
    groupId: String,
    validUntil: String,
    tpaHelpline: String,
    cashlessHospitals: [String],
    coverageAmount: String,
  },
}, { timestamps: true });

const memberSchema = new mongoose.Schema({
  familyId: { type: String, required: true, index: true },
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  passwordHash: String,
  relation: String,
  role: { type: String, enum: ['Primary Caregiver', 'Family Caregiver', 'Doctor / Viewer', 'Elder'], default: 'Family Caregiver' },
  phone: String,
  avatar: String,
  shiftPreference: String,
  permissions: {
    viewVitals: { type: Boolean, default: true },
    editMedications: { type: Boolean, default: true },
    manageDuties: { type: Boolean, default: true },
    viewDocuments: { type: Boolean, default: true },
    receiveSOS: { type: Boolean, default: true },
    managePrivacy: { type: Boolean, default: false },
  },
}, { timestamps: true });

const medicationSchema = new mongoose.Schema({
  familyId: { type: String, required: true, index: true },
  name: { type: String, required: true },
  dosage: { type: String, required: true },
  schedule: { type: String, required: true },
  timeSlot: { type: String, enum: ['Morning', 'Afternoon', 'Evening', 'Night'], default: 'Morning' },
  status: { type: String, enum: ['taken', 'pending', 'missed'], default: 'pending' },
  stockCount: { type: Number, default: 15 },
  refillThreshold: { type: Number, default: 5 },
  instructions: String,
  activeIngredient: String,
  prescribedBy: String,
  lastTakenAt: String,
  lastUpdatedBy: String,
}, { timestamps: true });

const dutySchema = new mongoose.Schema({
  familyId: { type: String, required: true, index: true },
  title: { type: String, required: true },
  category: { type: String, default: 'Daily Care' },
  assignedTo: { type: String, required: true },
  backupCaregiver: { type: String, default: 'Priya Deshmukh' },
  deadline: { type: String, required: true },
  status: { type: String, enum: ['pending', 'completed', 'escalated', 'reassigned'], default: 'pending' },
  priority: { type: String, enum: ['high', 'medium', 'low'], default: 'medium' },
  handoverNote: { type: String, default: '' },
  escalationReason: { type: String, default: '' },
  escalationMinutes: { type: Number, default: 30 },
  completedAt: String,
  completedBy: String,
}, { timestamps: true });

const appointmentSchema = new mongoose.Schema({
  familyId: { type: String, required: true, index: true },
  title: { type: String, required: true },
  type: { type: String, enum: ['appointment', 'routine'], default: 'appointment' },
  date: String,
  time: { type: String, required: true },
  location: String,
  doctorOrPerson: String,
  assignedCaregiver: String,
  notes: String,
  status: { type: String, enum: ['upcoming', 'completed', 'missed'], default: 'upcoming' },
}, { timestamps: true });

const vitalSchema = new mongoose.Schema({
  familyId: { type: String, required: true, index: true },
  recordedAt: { type: String, required: true },
  systolic: Number,
  diastolic: Number,
  bloodSugar: Number,
  weight: Number,
  heartRate: Number,
  spo2: Number,
  source: { type: String, default: 'Manual' },
  recordedBy: String,
  notes: String,
}, { timestamps: true });

const vaccinationSchema = new mongoose.Schema({
  familyId: { type: String, required: true, index: true },
  name: { type: String, required: true },
  dateGiven: String,
  nextDueDate: String,
  provider: String,
  status: { type: String, enum: ['completed', 'due-soon', 'scheduled'], default: 'completed' },
  notes: String,
}, { timestamps: true });

const dietExerciseSchema = new mongoose.Schema({
  familyId: { type: String, required: true, index: true },
  kind: { type: String, enum: ['diet', 'exercise'], required: true },
  title: { type: String, required: true },
  time: String,
  details: String,
  caloriesOrDuration: String,
  completed: { type: Boolean, default: false },
}, { timestamps: true });

const documentSchema = new mongoose.Schema({
  familyId: { type: String, required: true, index: true },
  title: { type: String, required: true },
  category: { type: String, enum: ['Prescription', 'Lab Report', 'Insurance', 'Discharge Summary', 'ID / Legal'], default: 'Prescription' },
  fileName: String,
  originalName: String,
  mimeType: String,
  fileSize: Number,
  uploadedBy: String,
  notes: String,
  uploadedAt: { type: String, default: () => new Date().toISOString() },
}, { timestamps: true });

const emergencyContactSchema = new mongoose.Schema({
  familyId: { type: String, required: true, index: true },
  name: { type: String, required: true },
  relation: String,
  phone: { type: String, required: true },
  priority: { type: String, enum: ['critical', 'high', 'normal'], default: 'high' },
}, { timestamps: true });

const emergencyAlertSchema = new mongoose.Schema({
  familyId: { type: String, required: true, index: true },
  triggeredBy: String,
  message: String,
  latitude: Number,
  longitude: Number,
  locationLabel: String,
  notifiedMembers: [String],
  status: { type: String, enum: ['active', 'resolved'], default: 'active' },
  triggeredAt: { type: String, default: () => new Date().toISOString() },
  resolvedAt: String,
}, { timestamps: true });

const activityLogSchema = new mongoose.Schema({
  familyId: { type: String, required: true, index: true },
  action: { type: String, required: true },
  category: { type: String, default: 'general' },
  actor: { type: String, default: 'Family Caregiver' },
  details: String,
  timestamp: { type: String, default: () => new Date().toISOString() },
}, { timestamps: true });

const consentLogSchema = new mongoose.Schema({
  familyId: { type: String, required: true, index: true },
  subject: String,
  updatedBy: String,
  change: String,
  timestamp: { type: String, default: () => new Date().toISOString() },
}, { timestamps: true });

module.exports = {
  ElderProfile: mongoose.model('ElderProfile', elderProfileSchema),
  Member: mongoose.model('Member', memberSchema),
  Medication: mongoose.model('Medication', medicationSchema),
  Duty: mongoose.model('Duty', dutySchema),
  Appointment: mongoose.model('Appointment', appointmentSchema),
  Vital: mongoose.model('Vital', vitalSchema),
  Vaccination: mongoose.model('Vaccination', vaccinationSchema),
  DietExercise: mongoose.model('DietExercise', dietExerciseSchema),
  Document: mongoose.model('Document', documentSchema),
  EmergencyContact: mongoose.model('EmergencyContact', emergencyContactSchema),
  EmergencyAlert: mongoose.model('EmergencyAlert', emergencyAlertSchema),
  ActivityLog: mongoose.model('ActivityLog', activityLogSchema),
  ConsentLog: mongoose.model('ConsentLog', consentLogSchema),
};
