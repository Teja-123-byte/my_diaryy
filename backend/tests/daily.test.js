const assert = require('node:assert/strict');
const test = require('node:test');
const { getStreak, isValidDate } = require('../utils/daily');

test('counts consecutive completed days through today', () => {
  assert.equal(getStreak(['2026-12-27', '2026-12-26', '2026-12-25'], '2026-12-27'), 3);
});

test('keeps yesterday streak active but resets after a missed day', () => {
  assert.equal(getStreak(['2026-12-26', '2026-12-25'], '2026-12-27'), 2);
  assert.equal(getStreak(['2026-12-24'], '2026-12-27'), 0);
});

test('returns zero before any activity and validates calendar dates', () => {
  assert.equal(getStreak([], '2026-12-27'), 0);
  assert.equal(isValidDate('2026-12-27'), true);
  assert.equal(isValidDate('2026-02-30'), false);
  assert.equal(isValidDate('2026/12/27'), false);
});
