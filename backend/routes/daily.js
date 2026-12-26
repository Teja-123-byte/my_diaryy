const express = require('express');
const DailyEntry = require('../models/DailyEntry');
const { getStreak, isValidDate } = require('../utils/daily');

const router = express.Router();
const MOODS = ['😴', '🥲', '😌', '😊', '🤩'];

async function calculateStreak(userId, today) {
  const completedEntries = await DailyEntry.find(
    { userId, completedTask: true },
    { date: 1, _id: 0 },
  ).lean();
  return getStreak(completedEntries.map((entry) => entry.date), today);
}

router.get('/daily/:userId', async (req, res) => {
  const { userId } = req.params;
  const { date } = req.query;
  if (!userId || !isValidDate(date)) {
    return res.status(400).json({ error: 'A user ID and valid date are required' });
  }

  try {
    const [entry, streak] = await Promise.all([
      DailyEntry.findOne({ userId, date }).lean(),
      calculateStreak(userId, date),
    ]);
    return res.json({ mood: entry?.mood || null, streak });
  } catch (error) {
    console.error('get-daily-summary:', error);
    return res.status(500).json({ error: 'Unable to load daily summary' });
  }
});

router.put('/daily/:userId/mood', async (req, res) => {
  const { userId } = req.params;
  const { date, mood } = req.body;
  if (!userId || !isValidDate(date) || !MOODS.includes(mood)) {
    return res.status(400).json({ error: 'A valid date and mood are required' });
  }

  try {
    const entry = await DailyEntry.findOneAndUpdate(
      { userId, date },
      { $set: { mood }, $setOnInsert: { userId, date } },
      { new: true, upsert: true, runValidators: true },
    );
    return res.json({ mood: entry.mood });
  } catch (error) {
    console.error('save-daily-mood:', error);
    return res.status(500).json({ error: 'Unable to save mood' });
  }
});

router.post('/daily/:userId/activity', async (req, res) => {
  const { userId } = req.params;
  const { date } = req.body;
  if (!userId || !isValidDate(date)) {
    return res.status(400).json({ error: 'A valid date is required' });
  }

  try {
    await DailyEntry.findOneAndUpdate(
      { userId, date },
      { $set: { completedTask: true }, $setOnInsert: { userId, date } },
      { upsert: true, runValidators: true },
    );
    const streak = await calculateStreak(userId, date);
    return res.json({ streak });
  } catch (error) {
    console.error('record-daily-activity:', error);
    return res.status(500).json({ error: 'Unable to record daily activity' });
  }
});

module.exports = router;
