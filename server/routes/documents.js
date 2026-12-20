const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const { store } = require('../config/db');
const { requirePermission } = require('../middleware/auth');

const router = express.Router();

const uploadDir = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const safe = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}-${safe}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
});

router.get('/', requirePermission('viewDocuments'), async (req, res) => {
  const docs = await store.find('documents', { familyId: req.familyId });
  const sorted = [...docs].sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
  res.json(sorted);
});

router.post('/', requirePermission('viewDocuments'), upload.single('file'), async (req, res) => {
  const { title, category, notes } = req.body;
  if (!title && !req.file) {
    return res.status(400).json({ error: 'Provide a document title or upload a file.' });
  }
  const doc = await store.create('documents', {
    familyId: req.familyId,
    title: (title || req.file?.originalname || 'Medical Document').trim(),
    category: category || 'Prescription',
    fileName: req.file ? req.file.filename : '',
    originalName: req.file ? req.file.originalname : `${(title || 'record').replace(/\s+/g, '_')}.txt`,
    mimeType: req.file ? req.file.mimetype : 'text/plain',
    fileSize: req.file ? req.file.size : 1024,
    uploadedBy: req.user?.name || 'Family Caregiver',
    notes: notes || '',
    uploadedAt: new Date().toISOString(),
  });
  await store.logActivity(`Uploaded document: ${doc.title} (${doc.category})`, 'document', req.user?.name, '', req.familyId);
  res.status(201).json(doc);
});

router.get('/:id/download', requirePermission('viewDocuments'), async (req, res) => {
  const doc = await store.findById('documents', req.params.id);
  if (!doc || doc.familyId !== req.familyId) return res.status(404).json({ error: 'Document not found' });
  if (doc.fileName) {
    const fullPath = path.join(uploadDir, doc.fileName);
    if (fs.existsSync(fullPath)) {
      return res.download(fullPath, doc.originalName || doc.fileName);
    }
  }
  // Generate a clean downloadable summary for seeded sample records
  const summary = [
    'Care Pilot R3 — Medical Document Record',
    '====================================',
    `Title: ${doc.title}`,
    `Category: ${doc.category}`,
    `Uploaded By: ${doc.uploadedBy}`,
    `Uploaded At: ${doc.uploadedAt}`,
    `Notes: ${doc.notes || 'None'}`,
  ].join('\n');
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${(doc.originalName || 'document.txt').replace(/\.pdf$/i, '.txt')}"`);
  res.send(summary);
});

router.delete('/:id', requirePermission('viewDocuments'), async (req, res) => {
  const existing = await store.findById('documents', req.params.id);
  if (!existing || existing.familyId !== req.familyId) return res.status(404).json({ error: 'Document not found' });
  await store.deleteById('documents', req.params.id);
  if (existing.fileName) {
    const fullPath = path.join(uploadDir, existing.fileName);
    if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
  }
  await store.logActivity(`Deleted document: ${existing.title}`, 'document', req.user?.name, '', req.familyId);
  res.json({ deleted: true });
});

module.exports = router;
