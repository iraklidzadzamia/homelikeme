export const INDIVIDUAL_ESTIMATE_LABEL = 'ინდივიდუალური გაანგარიშება';

export const CALCULATOR_RATES = {
  construction: {
    frameTypes: {
      black: {
        our: 200,
        labor: 115,
      },
      white: {
        our: 750,
        labor: 350,
      },
    },
    architecturalProject: 85,
    pool: 30000,
  },
  topography: {
    fullSurvey: [
      {
        maxArea: 500,
        prices: {
          simple: 600,
          medium: 750,
          complex: 900,
        },
      },
      {
        maxArea: 1000,
        prices: {
          simple: 800,
          medium: 1000,
          complex: 1200,
        },
      },
      {
        maxArea: 5000,
        prices: {
          simple: 1000,
          medium: 1250,
          complex: 1500,
        },
      },
    ],
    pointStaking: [
      { maxPoints: 4, price: 300 },
      { maxPoints: 10, price: 350 },
      { maxPoints: 15, price: 400 },
      { maxPoints: 20, price: 450 },
      { maxPoints: 30, price: 500 },
    ],
  },
  geology: {
    soilRates: {
      'clay-sand': 100,
      'semi-rocky': 160,
      rocky: 265,
    },
    reportRates: {
      simple: 2000,
      full: 5000,
    },
  },
  renovation: {
    fullPackage: {
      economy: 400,
      standard: 550,
      premium: 700,
      interiorDesign: 55,
    },
    laborOnly: {
      tileArea: 100,
      gypsumBoardArea: 20,
      wallFinishArea: 30,
      laminateArea: 15,
      screedArea: 20,
      electricalPoints: 30,
      plumbingPoints: 100,
      builtInPlumbingPoints: 200,
    },
  },
};

const SUMMARY_LABELS = {
  'construction-base': 'მშენებლობა',
  'construction-architectural-project': 'არქიტექტურული პროექტი',
  'construction-pool': 'ბასეინი',
  'topography-full-survey': 'სრული ტოპოგადაღება',
  'topography-point-staking': 'წერტილების დაკვალვა',
  'geology-drilling': 'გეოლოგიური ბურღვა',
  'geology-report': 'გეოლოგიური ანგარიში',
  'renovation-full-package': 'რემონტი',
  'renovation-interior-design': 'ინტერიერის დიზაინი',
  'renovation-labor-tile': 'კერამოგრანიტის ფილები',
  'renovation-labor-gypsum-board': 'თაბაშირ მუყაო',
  'renovation-labor-wall-finish': 'კედლების საფარი',
  'renovation-labor-laminate': 'ლამინატი',
  'renovation-labor-screed': 'მოჭიმული იატაკი',
  'renovation-labor-electrical': 'ელექტროობა',
  'renovation-labor-plumbing': 'სანტექნიკა',
  'renovation-labor-built-in-plumbing': 'ჩასაშენებელი სანტექნიკა',
};

function toPositiveNumber(value) {
  const numeric = Number(value);
  return Number.isFinite(numeric) && numeric > 0 ? numeric : 0;
}

function createLine(key, amount) {
  return {
    key,
    label: SUMMARY_LABELS[key] ?? key,
    amount,
  };
}

function incompleteEstimate() {
  return {
    status: 'incomplete',
    total: null,
    lines: [],
  };
}

function finalizeEstimate(lines) {
  if (!lines.length) {
    return {
      status: 'ok',
      total: 0,
      lines,
    };
  }

  const hasCustomLine = lines.some((line) => line.amount == null);
  if (hasCustomLine) {
    return {
      status: 'custom',
      total: null,
      lines,
    };
  }

  return {
    status: 'ok',
    total: lines.reduce((sum, line) => sum + line.amount, 0),
    lines,
  };
}

function estimateFromMaybeCustomLine(key, amount) {
  return finalizeEstimate([createLine(key, amount)]);
}

function mergeEstimates(...estimates) {
  const lines = [];

  for (const estimate of estimates) {
    if (!estimate || estimate.status === 'incomplete') {
      continue;
    }
    lines.push(...estimate.lines);
  }

  return finalizeEstimate(lines);
}

export function formatMoney(amount) {
  return `${new Intl.NumberFormat('en-US').format(Math.round(amount))} ₾`;
}

export function formatEstimateValue(amount) {
  return amount == null ? INDIVIDUAL_ESTIMATE_LABEL : formatMoney(amount);
}

export function calculateTopographyEstimate(input) {
  if (!input?.mode) {
    return incompleteEstimate();
  }

  if (input.mode === 'full-survey') {
    const plotArea = toPositiveNumber(input.fullSurvey?.plotArea);
    const complexity = input.fullSurvey?.complexity;

    if (!plotArea || !complexity) {
      return incompleteEstimate();
    }

    const band = CALCULATOR_RATES.topography.fullSurvey.find(
      (candidate) => plotArea <= candidate.maxArea,
    );

    if (!band) {
      return estimateFromMaybeCustomLine('topography-full-survey', null);
    }

    return estimateFromMaybeCustomLine(
      'topography-full-survey',
      band.prices[complexity] ?? null,
    );
  }

  if (input.mode === 'point-staking') {
    const pointCount = toPositiveNumber(input.pointStaking?.pointCount);

    if (!pointCount) {
      return incompleteEstimate();
    }

    const band = CALCULATOR_RATES.topography.pointStaking.find(
      (candidate) => pointCount <= candidate.maxPoints,
    );

    return estimateFromMaybeCustomLine(
      'topography-point-staking',
      band?.price ?? null,
    );
  }

  return incompleteEstimate();
}

export function calculateGeologyEstimate(input) {
  const points = toPositiveNumber(input?.points);
  const depthPerPoint = toPositiveNumber(input?.depthPerPoint);
  const soilRate = CALCULATOR_RATES.geology.soilRates[input?.soilType];
  const reportRate = CALCULATOR_RATES.geology.reportRates[input?.reportType];

  if (!points || !depthPerPoint || !soilRate || !reportRate) {
    return incompleteEstimate();
  }

  return finalizeEstimate([
    createLine('geology-drilling', points * depthPerPoint * soilRate),
    createLine('geology-report', reportRate),
  ]);
}

export function calculateConstructionEstimate(input) {
  const area = toPositiveNumber(input?.area);
  const frameType = input?.frameType;
  const materialsMode = input?.materialsMode;

  if (!area || !frameType || !materialsMode) {
    return incompleteEstimate();
  }

  const baseRate = CALCULATOR_RATES.construction.frameTypes[frameType]?.[materialsMode];
  if (!baseRate) {
    return incompleteEstimate();
  }

  const baseEstimate = finalizeEstimate([
    createLine('construction-base', area * baseRate),
  ]);

  const addOnLines = [];
  if (input.addOns?.architecturalProject) {
    addOnLines.push(
      createLine(
        'construction-architectural-project',
        area * CALCULATOR_RATES.construction.architecturalProject,
      ),
    );
  }

  if (input.addOns?.pool) {
    addOnLines.push(createLine('construction-pool', CALCULATOR_RATES.construction.pool));
  }

  const topographyEstimate = input.addOns?.topography
    ? calculateTopographyEstimate(input.addOns.topography)
    : null;
  const geologyEstimate = input.addOns?.geology
    ? calculateGeologyEstimate(input.addOns.geology)
    : null;

  return mergeEstimates(
    baseEstimate,
    finalizeEstimate(addOnLines),
    topographyEstimate,
    geologyEstimate,
  );
}

export function calculateRenovationEstimate(input) {
  if (input?.mode === 'full') {
    const area = toPositiveNumber(input.fullPackage?.area);
    const level = input.fullPackage?.level;
    const levelRate = CALCULATOR_RATES.renovation.fullPackage[level];

    if (!area || !levelRate) {
      return incompleteEstimate();
    }

    const lines = [
      createLine('renovation-full-package', area * levelRate),
    ];

    if (input.fullPackage?.interiorDesign) {
      lines.push(
        createLine(
          'renovation-interior-design',
          area * CALCULATOR_RATES.renovation.fullPackage.interiorDesign,
        ),
      );
    }

    return finalizeEstimate(lines);
  }

  if (input?.mode === 'labor') {
    const laborOnly = input.laborOnly ?? {};
    const lines = [];
    const laborRates = CALCULATOR_RATES.renovation.laborOnly;

    for (const [field, rate] of Object.entries(laborRates)) {
      const quantity = toPositiveNumber(laborOnly[field]);
      if (!quantity) {
        continue;
      }

      const key = `renovation-labor-${field
        .replace(/Area$/, '')
        .replace(/Points$/, '')
        .replace(/[A-Z]/g, (match) => `-${match.toLowerCase()}`)}`;
      lines.push(createLine(key, quantity * rate));
    }

    return finalizeEstimate(lines);
  }

  return incompleteEstimate();
}

export function buildWhatsAppMessage(payload) {
  const sections = [
    'ახალი კალკულატორის მოთხოვნა',
    '',
    'კონტაქტი',
    `კლიენტი: ${payload.customer.name}`,
    `ტელეფონი: ${payload.customer.phone}`,
    '',
    'მომსახურება',
    `მომსახურება: ${payload.serviceLabel}`,
  ];

  if (payload.modeLabel) {
    sections.push(`რეჟიმი: ${payload.modeLabel}`);
  }

  if (payload.selections?.length) {
    sections.push('', 'არჩევანი');
    payload.selections.forEach((selection) => sections.push(`- ${selection}`));
  }

  sections.push('', 'გაანგარიშება');
  payload.estimate.lines.forEach((line) => {
    sections.push(`${line.label}: ${formatEstimateValue(line.amount)}`);
  });
  sections.push(`ჯამი: ${formatEstimateValue(payload.estimate.total)}`);

  return sections.join('\n');
}
