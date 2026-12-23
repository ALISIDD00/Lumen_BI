const mongoose = require('mongoose');

const ReportSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  datasetId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Dataset',
  },
  predictionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Prediction',
  },
  title: {
    type: String,
    default: 'AI Business Intelligence & Predictive Analytics Report',
  },
  executiveSummary: {
    type: String,
    default: '',
  },
  geminiExecutiveSummary: {
    type: String,
    default: '',
  },
  anomalyAlerts: {
    type: [String],
    default: [],
  },
  groqAnomalyAlerts: {
    type: String,
    default: '',
  },
  recommendations: {
    type: [String],
    default: [],
  },
  keyMetrics: {
    type: mongoose.Schema.Types.Mixed,
    default: {},
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

ReportSchema.pre('save', function (next) {
  if (this.executiveSummary && !this.geminiExecutiveSummary) {
    this.geminiExecutiveSummary = this.executiveSummary;
  } else if (this.geminiExecutiveSummary && !this.executiveSummary) {
    this.executiveSummary = this.geminiExecutiveSummary;
  }

  if (this.groqAnomalyAlerts && (!this.anomalyAlerts || this.anomalyAlerts.length === 0)) {
    this.anomalyAlerts = this.groqAnomalyAlerts
      .split('\n')
      .map((s) => s.trim().replace(/^[-*•]\s*/, ''))
      .filter((s) => s.length > 5 && !s.startsWith('#'));
  }

  if ((!this.recommendations || this.recommendations.length === 0) && this.executiveSummary) {
    this.recommendations = [
      'Scale high-performing product allocations to capitalize on forecast demand spikes.',
      'Calibrate safety buffer stock according to RMSE baseline variance metrics.',
      'Schedule automated client re-engagement campaigns prior to forecast trough intervals.',
    ];
  }
  next();
});

module.exports = mongoose.model('Report', ReportSchema);
