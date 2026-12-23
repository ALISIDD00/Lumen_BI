const express = require('express');
const router = express.Router();
const Report = require('../models/Report');
const Prediction = require('../models/Prediction');
const Dataset = require('../models/Dataset');
const { verifyToken } = require('../middleware/auth');
const { generateGeminiSummary, generateGroqAnomalies } = require('../services/ai');

/**
 * POST /api/reports/generate
 */
router.post('/generate', verifyToken, async (req, res) => {
  try {
    const { predictionId, title } = req.body;

    if (!predictionId) {
      return res.status(400).json({ error: 'predictionId is required.' });
    }

    const prediction = await Prediction.findById(predictionId).populate('datasetId');
    if (!prediction) {
      return res.status(404).json({ error: 'Prediction record not found.' });
    }

    const datasetInfo = prediction.datasetId || {};

    // Execute Gemini & Groq generation concurrently
    const [geminiSummary, groqAlerts] = await Promise.all([
      generateGeminiSummary(prediction, datasetInfo),
      generateGroqAnomalies(prediction, datasetInfo),
    ]);

    const anomalyList = groqAlerts
      .split('\n')
      .map((s) => s.trim().replace(/^[-*•]\s*/, ''))
      .filter((s) => s.length > 5 && !s.startsWith('#'));

    const recommendationsList = [
      'Scale high-performing product allocations to capitalize on forecast demand spikes.',
      'Calibrate safety buffer stock according to RMSE baseline variance metrics.',
      'Schedule automated client re-engagement campaigns prior to forecast trough intervals.',
    ];

    const report = new Report({
      userId: req.user._id,
      datasetId: datasetInfo._id || prediction.datasetId,
      predictionId: prediction._id,
      title: title || `${datasetInfo.filename || datasetInfo.fileName || 'Sales'} AI Strategic Performance Report`,
      executiveSummary: geminiSummary,
      geminiExecutiveSummary: geminiSummary,
      anomalyAlerts: anomalyList,
      groqAnomalyAlerts: groqAlerts,
      recommendations: recommendationsList,
      keyMetrics: {
        modelType: prediction.modelType || prediction.modelUsed,
        modelUsed: prediction.modelUsed || prediction.modelType,
        r2Score: prediction.metrics?.r2Score ?? prediction.evaluationMetrics?.r2Score,
        rmse: prediction.metrics?.rmse ?? prediction.evaluationMetrics?.rmse,
        mae: prediction.metrics?.mae ?? prediction.evaluationMetrics?.mae,
        sampleCount: datasetInfo.rowCount || 0,
      },
    });

    await report.save();

    res.status(201).json({
      message: 'AI Report generated successfully',
      report,
    });
  } catch (err) {
    console.error('Report generation error:', err);
    res.status(500).json({ error: 'Server error generating AI report', details: err.message });
  }
});

/**
 * GET /api/reports
 */
router.get('/', verifyToken, async (req, res) => {
  try {
    const query = req.user.role === 'Admin' ? {} : { userId: req.user._id };
    const reports = await Report.find(query)
      .sort({ createdAt: -1 })
      .populate('predictionId')
      .populate('userId', 'name email companyName');

    res.json(reports);
  } catch (err) {
    res.status(500).json({ error: 'Error fetching reports', details: err.message });
  }
});

/**
 * GET /api/reports/:id
 */
router.get('/:id', verifyToken, async (req, res) => {
  try {
    const report = await Report.findById(req.params.id)
      .populate('predictionId')
      .populate('userId', 'name email companyName');

    if (!report) {
      return res.status(404).json({ error: 'Report not found' });
    }

    if (req.user.role !== 'Admin' && report.userId._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Access denied' });
    }

    res.json(report);
  } catch (err) {
    res.status(500).json({ error: 'Error fetching report', details: err.message });
  }
});

module.exports = router;

