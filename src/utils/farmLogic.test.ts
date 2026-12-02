import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateSprayingSuitability,
  evaluateIrrigationAdvice,
  calculateTotalAcres,
  classifyNdviLabel,
  classifyMoistureLabel,
  formatInr,
  formatRelativeSync,
  validatePlotInput,
  sanitizeAiEntryPayload,
  sanitizeProfilePayload,
  getDistrictMeta,
  BLUEPRINT_LIMITS,
} from './farmLogic';

test('spraying suitability flags thunderstorm / high wind conditions as Unfavorable', () => {
  assert.equal(evaluateSprayingSuitability(80, 18, 35), 'Unfavorable');
  assert.equal(evaluateSprayingSuitability(20, 17, 0), 'Unfavorable');
  assert.equal(evaluateSprayingSuitability(40, 10, 1), 'Caution');
  assert.equal(evaluateSprayingSuitability(15, 8, 0), 'Favorable');
});

test('irrigation advice recommends Hold Off when significant rain is forecast', () => {
  assert.equal(evaluateIrrigationAdvice(80, 20, 28), 'Hold Off');
  assert.equal(evaluateIrrigationAdvice(10, 0, 34), 'Recommended');
  assert.equal(evaluateIrrigationAdvice(30, 1, 27), 'Monitor');
});

test('total acreage calculation sums plots accurately to 1 decimal', () => {
  assert.equal(calculateTotalAcres([{ acres: 3.0 }, { acres: 1.5 }]), 4.5);
  assert.equal(calculateTotalAcres([{ acres: 1.25 }, { acres: 2.35 }]), 3.6);
  assert.equal(calculateTotalAcres([]), 0);
});

test('NDVI and moisture classifiers map thresholds cleanly', () => {
  assert.equal(classifyNdviLabel(0.72), 'Healthy');
  assert.equal(classifyNdviLabel(0.55), 'Moderate');
  assert.equal(classifyNdviLabel(0.32), 'Stressed');

  assert.equal(classifyMoistureLabel(48), 'Optimal');
  assert.equal(classifyMoistureLabel(75), 'Saturated');
  assert.equal(classifyMoistureLabel(25), 'Dry');
});

test('Indian currency formatter and relative sync formatter produce expected strings', () => {
  assert.equal(formatInr(3450), '₹3,450');
  assert.equal(formatInr(3150), '₹3,150');
  const now = Date.parse('2026-11-25T10:10:00Z');
  assert.equal(formatRelativeSync('2026-11-25T10:09:40Z', now), 'Just now');
  assert.equal(formatRelativeSync('2026-11-25T10:00:00Z', now), '10 mins ago');
});

test('validatePlotInput enforces blueprint boundaries and rejects invalid values', () => {
  assert.equal(
    validatePlotInput({
      name: 'Plot 1: Paddy',
      crop: 'Paddy',
      variety: 'MTU1010',
      acres: 3.0,
      stage: 'Vegetative stage',
      ndvi: 0.72,
      soilMoisture: 54,
    }).valid,
    true
  );

  assert.equal(
    validatePlotInput({
      name: '',
      crop: 'Paddy',
      variety: 'MTU1010',
      acres: 3.0,
      stage: 'Vegetative stage',
      ndvi: 0.72,
      soilMoisture: 54,
    }).valid,
    false
  );

  assert.equal(
    validatePlotInput({
      name: 'Plot 2',
      crop: 'Ragi',
      variety: 'GPU 28',
      acres: 1.5,
      stage: 'Tillering',
      ndvi: 1.4,
      soilMoisture: 48,
    }).valid,
    false
  );
});

test('sanitizeAiEntryPayload enforces max array length and string limits', () => {
  const sanitized = sanitizeAiEntryPayload({
    id: 'bad id!@#',
    ownerId: 'user_123',
    question: 'q'.repeat(700),
    answerSummary: 'a'.repeat(2000),
    actionSteps: Array.from({ length: 12 }, (_, i) => `Step ${i + 1}`),
    language: 'en',
    district: 'Davangere',
  });

  assert.equal(BLUEPRINT_LIMITS.idPattern.test(sanitized.id), true);
  assert.equal(sanitized.question.length, BLUEPRINT_LIMITS.questionMax);
  assert.equal(sanitized.answerSummary.length, BLUEPRINT_LIMITS.answerSummaryMax);
  assert.equal(sanitized.actionSteps.length, BLUEPRINT_LIMITS.maxActionSteps);
});

test('sanitizeProfilePayload preserves valid profile fields and falls back gracefully', () => {
  const clean = sanitizeProfilePayload({
    uid: 'farmer-01',
    displayName: 'Basavaraj Patil',
    email: 'farmer@example.com',
    district: 'Davangere',
    state: 'Karnataka',
    language: 'kn',
    farmCategory: 'Smallholder',
  });
  assert.equal(clean.language, 'kn');
  assert.equal(getDistrictMeta('Mandya').apmcName, 'Mandya Krishi Upaj Mandi');
});
