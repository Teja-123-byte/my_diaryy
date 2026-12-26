const mongoose = require('mongoose');

const DailyEntrySchema = new mongoose.Schema({
  userId: { type: String, required: true },
  date: { type: String, required: true },
  mood: { type: String, enum: ['😴', '🥲', '😌', '😊', '🤩'] },
  completedTask: { type: Boolean, default: false },
});

DailyEntrySchema.index({ userId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('DailyEntry', DailyEntrySchema);
