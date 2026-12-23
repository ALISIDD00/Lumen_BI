const mongoose = require('mongoose');

const DatasetSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  filename: {
    type: String,
    required: true,
  },
  originalName: {
    type: String,
    default: '',
  },
  path: {
    type: String,
    required: true,
  },
  fileName: {
    type: String,
  },
  filePath: {
    type: String,
  },
  rowCount: {
    type: Number,
    default: 0,
  },
  columnCount: {
    type: Number,
    default: 0,
  },
  columns: {
    type: [String],
    default: [],
  },
  qualityScore: {
    type: Number,
    min: 0,
    max: 100,
    default: 100,
  },
  status: {
    type: String,
    enum: ['Uploaded', 'Processed', 'Error'],
    default: 'Uploaded',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

DatasetSchema.pre('save', function (next) {
  if (this.filename && !this.fileName) this.fileName = this.filename;
  if (this.fileName && !this.filename) this.filename = this.fileName;
  if (this.path && !this.filePath) this.filePath = this.path;
  if (this.filePath && !this.path) this.path = this.filePath;
  if (!this.originalName && this.filename) this.originalName = this.filename;
  next();
});

module.exports = mongoose.model('Dataset', DatasetSchema);
