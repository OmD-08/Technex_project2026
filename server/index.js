require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { connectDB, getDbMode } = require('./config/db');
const { attachUser } = require('./middleware/auth');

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

app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.get('/api/health-check', (_req, res) => {
  res.json({
    ok: true,
    app: 'Care Pilot — Home-Based Elder Care Coordination Platform',
    psId: 'R3',
    dbMode: getDbMode(),
    timestamp: new Date().toISOString(),
  });
});

app.use(attachUser);

app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/medications', medicationRoutes);
app.use('/api/duties', dutyRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/vitals', vitalRoutes);
app.use('/api/health', healthRoutes);
app.use('/api/emergency', emergencyRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/privacy', privacyRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/reports', reportRoutes);

// Serve built React frontend in production if present
const clientDist = path.join(__dirname, '..', 'client', 'dist');
const fs = require('fs');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.use((err, _req, res, _next) => {
  console.error('Server error:', err);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

async function start() {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`Care Pilot R3 MERN server running on http://localhost:${PORT} [${getDbMode()}]`);
  });
}

start();
