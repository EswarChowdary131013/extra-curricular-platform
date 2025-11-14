const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
  activityId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Activity',
    required: true
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  date: {
    type: Date,
    required: true
  },
  time: {
    type: String,
    required: true
  },
  location: {
    type: String,
    required: true
  },
  capacity: {
    type: Number,
    default: 50
  },
  attendees: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  attendance: [{
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    presentDate: {
      type: Date,
      default: Date.now
    },
    pointsAwarded: {
      type: Number,
      default: 0
    }
  }],
  pointsPerEvent: {
    type: Number,
    default: 10
  },
  qrCode: {
    type: String,
    unique: true
  },
  qrCodeUrl: {
    type: String
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  imageUrl: {
    type: String,
    default: ''
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Generate QR code before saving
eventSchema.pre('save', async function(next) {
  if (!this.qrCode) {
    const crypto = require('crypto');
    this.qrCode = crypto.randomBytes(16).toString('hex');
  }
  next();
});

// Index for better query performance
eventSchema.index({ activityId: 1 });
eventSchema.index({ date: 1 });
eventSchema.index({ qrCode: 1 });
eventSchema.index({ isActive: 1 });

module.exports = mongoose.model('Event', eventSchema);
