require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const { connectDB, getDbMode } = require('./config/db');
const { attachUser, requireAuth } = require('./middleware/auth');

const authRoutes = require('./routes/auth');
const dashboardRoutes = require('./routes/dashboard');
const medicationRoutes = require('./routes/medications');
const dutyRoutes = require('./routes/duties');
const appointmentRoutes = require('./routes/appointments');
const vitalRoutes = require('./routes/vitals');
const healthRoutes = require('./routes/health');
const emergencyRoutes = require('./routes/emergency');
const documentRoutes = require('./routes/documents');
const privacyRoutes = require('./routes/privacy');
const aiRoutes = require('./routes/ai');
const reportRoutes = require('./routes/reports');

const app = express();
const PORT = process.env.PORT || 5000;

app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.get('/api/health-check', (_req, res) => {
  res.json({
    ok: true,
    app: 'Care Pilot — Home-Based Elder Care Coordination Platform',
    psId: 'R3',
    dbMode: getDbMode(),
    env: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString(),
  });
});

app.use(attachUser);

app.use('/api/auth', authRoutes);
app.use('/api/dashboard', requireAuth, dashboardRoutes);
app.use('/api/medications', requireAuth, medicationRoutes);
app.use('/api/duties', requireAuth, dutyRoutes);
app.use('/api/appointments', requireAuth, appointmentRoutes);
app.use('/api/vitals', requireAuth, vitalRoutes);
app.use('/api/health', requireAuth, healthRoutes);
app.use('/api/emergency', requireAuth, emergencyRoutes);
app.use('/api/documents', requireAuth, documentRoutes);
app.use('/api/privacy', requireAuth, privacyRoutes);
app.use('/api/ai', requireAuth, aiRoutes);
app.use('/api/reports', requireAuth, reportRoutes);

app.use('/api/*', (_req, res) => {
  res.status(404).json({ error: 'API route not found' });
});

// Serve built React frontend in production if present
const clientDist = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(
    express.static(clientDist, {
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('index.html') || filePath.endsWith('sw.js')) {
          res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        }
      },
    })
  );
  app.get('*', (_req, res) => {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.use((err, _req, res, _next) => {
  console.error('Server error:', err);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

async function start() {
  await connectDB();
  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Care Pilot MERN server running on http://localhost:${PORT} [${getDbMode()}]`);
  });

  const shutdown = () => {
    server.close(() => process.exit(0));
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

start();
