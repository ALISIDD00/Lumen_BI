const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Dataset = require('../models/Dataset');
const Prediction = require('../models/Prediction');
const Report = require('../models/Report');
const { verifyToken, requireAdmin } = require('../middleware/auth');

/**
 * GET /api/admin/overview
 * Overview stats and management data for Admin Panel
 */
router.get('/overview', verifyToken, requireAdmin, async (req, res) => {
  try {
    const [users, datasets, predictions, reports] = await Promise.all([
      User.find().select('-password').sort({ createdAt: -1 }),
      Dataset.find().sort({ createdAt: -1 }).populate('userId', 'name email'),
      Prediction.find().sort({ createdAt: -1 }).populate('datasetId', 'fileName').populate('userId', 'name email'),
      Report.find().sort({ createdAt: -1 }).populate('userId', 'name email'),
    ]);

    const activeUsersCount = users.length;
    const avgR2 =
      predictions.length > 0
        ? predictions.reduce((acc, p) => acc + (p.evaluationMetrics?.r2Score || 0), 0) / predictions.length
        : 0;

    const stats = {
      totalUsers: users.length,
      activeUsers: activeUsersCount,
      datasets: datasets.length,
      predictions: predictions.length,
      reports: reports.length,
      avgModelR2: avgR2,
      systemStatus: 'healthy',
      database: 'MongoDB Atlas Connected',
    };

    const activity = [
      ...predictions.slice(0, 5).map((p) => ({
        id: `act-pred-${p._id}`,
        actor: p.userId?.name || 'System',
        action: `Executed ${p.modelUsed}`,
        target: p.datasetId?.fileName || 'Dataset',
        at: p.createdAt,
        level: 'info',
      })),
      ...reports.slice(0, 5).map((r) => ({
        id: `act-rep-${r._id}`,
        actor: r.userId?.name || 'System',
        action: 'Generated AI Strategic Report',
        target: r.title,
        at: r.createdAt,
        level: 'info',
      })),
    ].sort((a, b) => new Date(b.at) - new Date(a.at));

    res.json({
      stats,
      users: users.map((u) => ({
        id: u._id,
        fullName: u.name,
        email: u.email,
        businessName: u.companyName || 'SME Workspace',
        role: u.role === 'Admin' ? 'admin' : 'owner',
        createdAt: u.createdAt,
        status: 'active',
      })),
      datasets: datasets.map((d) => ({
        id: d._id,
        name: d.fileName,
        source: 'csv',
        uploadedAt: d.createdAt,
        records: d.rowCount,
        columns: d.columnCount,
        sizeKb: Math.round((d.rowCount * d.columnCount * 12) / 1024) || 24,
        status: d.status === 'Processed' ? 'ready' : d.status === 'Error' ? 'error' : 'processing',
        qualityScore: d.qualityScore,
        owner: d.userId?.name || 'User',
      })),
      predictions: predictions.map((p) => ({
        id: p._id,
        datasetId: p.datasetId?._id || '',
        datasetName: p.datasetId?.fileName || 'Unknown Dataset',
        model: p.modelUsed,
        horizonDays: 30,
        createdAt: p.createdAt,
        status: 'completed',
        projectedTotal: p.forecastData?.reduce((sum, item) => sum + (item.predicted || 0), 0) || 0,
        trend: 'up',
        sampleMetrics: {
          mae: p.evaluationMetrics?.mae || 0,
          rmse: p.evaluationMetrics?.rmse || 0,
          r2: p.evaluationMetrics?.r2Score || 0,
        },
      })),
      reports: reports.map((r) => ({
        id: r._id,
        name: r.title,
        type: 'Forecast report',
        createdAt: r.createdAt,
        range: 'Next 30 days',
        status: 'ready',
        includes: ['Gemini Strategic Summary', 'Groq Anomaly Alerts', 'Forecast Charts'],
        geminiExecutiveSummary: r.geminiExecutiveSummary,
        groqAnomalyAlerts: r.groqAnomalyAlerts,
      })),
      activity,
    });
  } catch (err) {
    res.status(500).json({ error: 'Error fetching admin overview', details: err.message });
  }
});

module.exports = router;

