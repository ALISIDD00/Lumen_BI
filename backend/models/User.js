const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
  },
  password: {
    type: String,
    required: true,
  },
  role: {
    type: String,
    enum: ['User', 'Admin'],
    default: 'User',
  },
  company: {
    type: String,
    default: '',
  },
  companyName: {
    type: String,
    default: '',
  },
  subscriptionPlan: {
    type: String,
    enum: ['Free', 'Pro', 'Enterprise'],
    default: 'Free',
  },
  subscriptionStatus: {
    type: String,
    enum: ['Active', 'Pending', 'Cancelled'],
    default: 'Active',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Sync company and companyName
UserSchema.pre('save', function (next) {
  if (this.company && !this.companyName) {
    this.companyName = this.company;
  } else if (this.companyName && !this.company) {
    this.company = this.companyName;
  }
  next();
});

module.exports = mongoose.model('User', UserSchema);
