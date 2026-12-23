const mongoose = require('mongoose');

const MetricSubSchema = {
  r2Score: { type: Number, default: 0 },
  rmse: { type: Number, default: 0 },
  mae: { type: Number, default: 0 },
};

const PredictionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  datasetId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Dataset',
    required: true,
  },
  modelType: {
    type: String,
    enum: ['Linear Regression', 'Random Forest Regression'],
    required: true,
  },
  modelUsed: {
    type: String,
    enum: ['Linear Regression', 'Random Forest Regression'],
  },
  targetColumn: {
    type: String,
    required: true,
    default: 'sales',
  },
  metrics: MetricSubSchema,
  evaluationMetrics: MetricSubSchema,
  forecastData: [
    {
      date: { type: String },
      actual: { type: Number },
      predicted: { type: Number },
    },
  ],
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

PredictionSchema.pre('save', function (next) {
  if (this.modelType && !this.modelUsed) this.modelUsed = this.modelType;
  if (this.modelUsed && !this.modelType) this.modelType = this.modelUsed;
  if (this.metrics && !this.evaluationMetrics) this.evaluationMetrics = this.metrics;
  if (this.evaluationMetrics && !this.metrics) this.metrics = this.evaluationMetrics;
  next();
});

module.exports = mongoose.model('Prediction', PredictionSchema);
