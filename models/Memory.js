const mongoose = require('mongoose');

const PatternSchema = new mongoose.Schema({
  pattern: String,
  frequency: {
    type: Number,
    default: 1
  },
  context: String,
  lastSeen: {
    type: Date,
    default: Date.now
  }
});

const MemorySchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  patterns: {
    emotional: [PatternSchema],
    behavioral: [PatternSchema],
    preferences: [PatternSchema],
    triggers: [PatternSchema]
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

MemorySchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('Memory', MemorySchema);