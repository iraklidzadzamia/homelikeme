import test from 'node:test';
import assert from 'node:assert/strict';

import {
  calculateConstructionEstimate,
  calculateGeologyEstimate,
  calculateRenovationEstimate,
  calculateTopographyEstimate,
  formatEstimateValue,
  formatMoney,
  buildWhatsAppMessage,
} from '../calculator-core.mjs';

test('calculates black frame construction with our materials and architectural project', () => {
  const estimate = calculateConstructionEstimate({
    area: 120,
    frameType: 'black',
    materialsMode: 'our',
    addOns: {
      architecturalProject: true,
      pool: false,
      topography: null,
      geology: null,
    },
  });

  assert.equal(estimate.status, 'ok');
  assert.equal(estimate.total, 34200);
  assert.deepEqual(
    estimate.lines.map((line) => [line.key, line.amount]),
    [
      ['construction-base', 24000],
      ['construction-architectural-project', 10200],
    ],
  );
});

test('calculates white frame construction labor only with pool', () => {
  const estimate = calculateConstructionEstimate({
    area: 80,
    frameType: 'white',
    materialsMode: 'labor',
    addOns: {
      architecturalProject: false,
      pool: true,
      topography: null,
      geology: null,
    },
  });

  assert.equal(estimate.status, 'ok');
  assert.equal(estimate.total, 58000);
  assert.deepEqual(
    estimate.lines.map((line) => [line.key, line.amount]),
    [
      ['construction-base', 28000],
      ['construction-pool', 30000],
    ],
  );
});

test('calculates renovation full package with premium finish and design', () => {
  const estimate = calculateRenovationEstimate({
    mode: 'full',
    fullPackage: {
      area: 90,
      level: 'premium',
      interiorDesign: true,
    },
    laborOnly: null,
  });

  assert.equal(estimate.status, 'ok');
  assert.equal(estimate.total, 67950);
  assert.deepEqual(
    estimate.lines.map((line) => [line.key, line.amount]),
    [
      ['renovation-full-package', 63000],
      ['renovation-interior-design', 4950],
    ],
  );
});

test('calculates renovation labor only by summing filled areas and point counts', () => {
  const estimate = calculateRenovationEstimate({
    mode: 'labor',
    fullPackage: null,
    laborOnly: {
      tileArea: 20,
      gypsumBoardArea: 40,
      wallFinishArea: 60,
      laminateArea: 25,
      screedArea: 50,
      electricalPoints: 10,
      plumbingPoints: 2,
      builtInPlumbingPoints: 1,
    },
  });

  assert.equal(estimate.status, 'ok');
  assert.equal(estimate.total, 6675);
  assert.deepEqual(
    estimate.lines.map((line) => [line.key, line.amount]),
    [
      ['renovation-labor-tile', 2000],
      ['renovation-labor-gypsum-board', 800],
      ['renovation-labor-wall-finish', 1800],
      ['renovation-labor-laminate', 375],
      ['renovation-labor-screed', 1000],
      ['renovation-labor-electrical', 300],
      ['renovation-labor-plumbing', 200],
      ['renovation-labor-built-in-plumbing', 200],
    ],
  );
});

test('calculates full topography by area band and terrain complexity', () => {
  const estimate = calculateTopographyEstimate({
    mode: 'full-survey',
    fullSurvey: {
      plotArea: 840,
      complexity: 'medium',
    },
    pointStaking: null,
  });

  assert.equal(estimate.status, 'ok');
  assert.equal(estimate.total, 1000);
  assert.deepEqual(
    estimate.lines.map((line) => [line.key, line.amount]),
    [['topography-full-survey', 1000]],
  );
});

test('returns individual estimate for full topography over 5000 square meters', () => {
  const estimate = calculateTopographyEstimate({
    mode: 'full-survey',
    fullSurvey: {
      plotArea: 6000,
      complexity: 'simple',
    },
    pointStaking: null,
  });

  assert.equal(estimate.status, 'custom');
  assert.equal(estimate.total, null);
  assert.equal(estimate.lines[0].amount, null);
});

test('calculates point staking by point count bucket', () => {
  const estimate = calculateTopographyEstimate({
    mode: 'point-staking',
    fullSurvey: null,
    pointStaking: {
      pointCount: 12,
    },
  });

  assert.equal(estimate.status, 'ok');
  assert.equal(estimate.total, 400);
  assert.deepEqual(
    estimate.lines.map((line) => [line.key, line.amount]),
    [['topography-point-staking', 400]],
  );
});

test('returns individual estimate for point staking over 30 points', () => {
  const estimate = calculateTopographyEstimate({
    mode: 'point-staking',
    fullSurvey: null,
    pointStaking: {
      pointCount: 31,
    },
  });

  assert.equal(estimate.status, 'custom');
  assert.equal(estimate.total, null);
});

test('calculates geology using points depth soil and report type', () => {
  const estimate = calculateGeologyEstimate({
    points: 5,
    depthPerPoint: 6,
    soilType: 'semi-rocky',
    reportType: 'full',
  });

  assert.equal(estimate.status, 'ok');
  assert.equal(estimate.total, 9800);
  assert.deepEqual(
    estimate.lines.map((line) => [line.key, line.amount]),
    [
      ['geology-drilling', 4800],
      ['geology-report', 5000],
    ],
  );
});

test('formats money and custom estimate states', () => {
  assert.equal(formatMoney(12345), '12,345 ₾');
  assert.equal(formatEstimateValue(678), '678 ₾');
  assert.equal(formatEstimateValue(null), 'ინდივიდუალური გაანგარიშება');
});

test('builds structured whatsapp message with breakdown and total', () => {
  const message = buildWhatsAppMessage({
    customer: {
      name: 'Nino',
      phone: '+995555000111',
    },
    serviceLabel: 'მშენებლობა',
    modeLabel: 'შავი კარკასი / ჩვენი მასალებით',
    selections: [
      'ფართობი: 120 მ²',
      'არქიტექტურული პროექტი: კი',
    ],
    estimate: {
      status: 'ok',
      total: 34200,
      lines: [
        { label: 'შავი კარკასი', amount: 24000 },
        { label: 'არქიტექტურული პროექტი', amount: 10200 },
      ],
    },
  });

  assert.match(message, /კლიენტი: Nino/);
  assert.match(message, /ტელეფონი: \+995555000111/);
  assert.match(message, /მომსახურება: მშენებლობა/);
  assert.match(message, /შავი კარკასი: 24,000 ₾/);
  assert.match(message, /არქიტექტურული პროექტი: 10,200 ₾/);
  assert.match(message, /ჯამი: 34,200 ₾/);
});

test('builds whatsapp message for individual estimate cases', () => {
  const message = buildWhatsAppMessage({
    customer: {
      name: 'Giorgi',
      phone: '+995555999000',
    },
    serviceLabel: 'მშენებლობა',
    modeLabel: 'ტოპოგრაფია',
    selections: ['ტოპოგადაღება: 6000 მ²'],
    estimate: {
      status: 'custom',
      total: null,
      lines: [{ label: 'ტოპოგრაფია', amount: null }],
    },
  });

  assert.match(message, /ტოპოგრაფია: ინდივიდუალური გაანგარიშება/);
  assert.match(message, /ჯამი: ინდივიდუალური გაანგარიშება/);
});
