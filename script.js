import {
  buildWhatsAppMessage,
  calculateConstructionEstimate,
  calculateRenovationEstimate,
  formatMoney,
} from './calculator-core.mjs';

const WHATSAPP_NUMBER = '995568100801';

const TEXT = {
  en: {
    alerts: {
      missingLead: 'Please enter your name and phone number.',
      missingConstruction: 'Please complete the required construction fields before sending.',
      missingTopography: 'Please complete the selected topography fields before sending.',
      missingGeology: 'Please complete the selected geology fields before sending.',
      missingRenovation: 'Please complete the required renovation fields before sending.',
      missingLaborItems: 'Please add at least one labor item before sending.',
    },
    notes: {
      customEstimate: 'Some selections require an individual estimate.',
    },
    customEstimateLabel: 'Individual Estimate',
    summaryEmpty: 'No selections yet.',
    serviceLabels: {
      construction: 'Construction',
      renovation: 'Renovation',
    },
    modeLabels: {
      materials: {
        our: 'Our Materials',
        labor: 'Labor Only',
      },
      frames: {
        black: 'Black Frame',
        white: 'White Frame',
      },
      renovation: {
        full: 'With Our Project',
        labor: 'With Your Project',
      },
      renovationLevels: {
        economy: 'Economy',
        standard: 'Standard',
        premium: 'Premium',
      },
      topography: {
        'full-survey': 'Full Topographic Survey',
        'point-staking': 'Point Staking',
      },
      terrainComplexity: {
        simple: 'Simple',
        medium: 'Medium',
        complex: 'Complex',
      },
      geologySoil: {
        'clay-sand': 'Clay / Sand',
        'semi-rocky': 'Semi-rocky',
        rocky: 'Rocky',
      },
      geologyReport: {
        simple: 'Simple',
        full: 'Full',
      },
    },
    lineLabels: {
      'construction-base': 'Construction Base',
      'construction-architectural-project': 'Architectural / Structural Project',
      'construction-pool': 'Pool',
      'topography-full-survey': 'Full Topographic Survey',
      'topography-point-staking': 'Point Staking',
      'geology-drilling': 'Geology Drilling',
      'geology-report': 'Geology Report',
      'renovation-full-package': 'Full Renovation Package',
      'renovation-interior-design': 'Interior Design',
      'renovation-labor-tile': 'Tile',
      'renovation-labor-gypsum-board': 'Gypsum Board',
      'renovation-labor-wall-finish': 'Wall Finish / Paint',
      'renovation-labor-laminate': 'Laminate',
      'renovation-labor-screed': 'Floor Screed',
      'renovation-labor-electrical': 'Electrical',
      'renovation-labor-plumbing': 'Plumbing',
      'renovation-labor-built-in-plumbing': 'Built-in Plumbing',
    },
    selections: {
      houseArea: 'House area',
      frameType: 'Frame type',
      materials: 'Materials',
      plotArea: 'Plot area',
      terrainComplexity: 'Terrain complexity',
      topography: 'Topography',
      pointCount: 'Point count',
      architecturalProject: 'Architectural / Structural Project',
      pool: 'Pool',
      geologyPoints: 'Geology points',
      geologyDepth: 'Depth per point',
      geologySoil: 'Soil type',
      geologyReport: 'Report type',
      area: 'Area',
      renovationMode: 'Renovation mode',
      renovationLevel: 'Finish level',
      interiorDesign: 'Interior design',
      yes: 'Yes',
      laborItems: {
        tileArea: 'Tile',
        gypsumBoardArea: 'Gypsum Board',
        wallFinishArea: 'Wall Finish / Paint',
        laminateArea: 'Laminate',
        screedArea: 'Floor Screed',
        electricalPoints: 'Electrical points',
        plumbingPoints: 'Plumbing points',
        builtInPlumbingPoints: 'Built-in plumbing points',
      },
    },
  },
  ka: {
    alerts: {
      missingLead: 'გთხოვთ შეიყვანოთ სახელი და ტელეფონის ნომერი.',
      missingConstruction: 'გთხოვთ შეავსოთ მშენებლობის სავალდებულო ველები.',
      missingTopography: 'გთხოვთ შეავსოთ ტოპოგრაფიის სავალდებულო ველები.',
      missingGeology: 'გთხოვთ შეავსოთ გეოლოგიის სავალდებულო ველები.',
      missingRenovation: 'გთხოვთ შეავსოთ რემონტის სავალდებულო ველები.',
      missingLaborItems: 'გთხოვთ შეავსოთ მინიმუმ ერთი სამუშაო პოზიცია.',
    },
    notes: {
      customEstimate: 'ზოგი არჩევანი ინდივიდუალურ გაანგარიშებას საჭიროებს.',
    },
    customEstimateLabel: 'ინდივიდუალური გაანგარიშება',
    summaryEmpty: 'არჩევანი ჯერ არ არის გაკეთებული.',
    serviceLabels: {
      construction: 'მშენებლობა',
      renovation: 'რემონტი',
    },
    modeLabels: {
      materials: {
        our: 'ჩვენი მასალებით',
        labor: 'მხოლოდ ხელობა',
      },
      frames: {
        black: 'შავი კარკასი',
        white: 'თეთრი კარკასი',
      },
      renovation: {
        full: 'ჩვენი პროექტით',
        labor: 'თქვენი პროექტით',
      },
      renovationLevels: {
        economy: 'ეკონომი',
        standard: 'სტანდარტი',
        premium: 'პრემიუმი',
      },
      topography: {
        'full-survey': 'სრული ტოპოგადაღება',
        'point-staking': 'წერტილების დაკვალვა',
      },
      terrainComplexity: {
        simple: 'მარტივი',
        medium: 'საშუალო',
        complex: 'რთული',
      },
      geologySoil: {
        'clay-sand': 'თიხა / ქვიშა',
        'semi-rocky': 'ნახევრადკლდოვანი',
        rocky: 'კლდოვანი',
      },
      geologyReport: {
        simple: 'მარტივი',
        full: 'სრული',
      },
    },
    lineLabels: {
      'construction-base': 'მშენებლობა',
      'construction-architectural-project': 'არქიტექტურული / კონსტრუქციული პროექტი',
      'construction-pool': 'აუზი',
      'topography-full-survey': 'სრული ტოპოგადაღება',
      'topography-point-staking': 'წერტილების დაკვალვა',
      'geology-drilling': 'გეოლოგიური ბურღვა',
      'geology-report': 'გეოლოგიური ანგარიში',
      'renovation-full-package': 'რემონტი',
      'renovation-interior-design': 'ინტერიერის დიზაინი',
      'renovation-labor-tile': 'კერამოგრანიტის ფილები',
      'renovation-labor-gypsum-board': 'თაბაშირ მუყაო',
      'renovation-labor-wall-finish': 'კედლების საფარი / შეღებვა',
      'renovation-labor-laminate': 'ლამინატი',
      'renovation-labor-screed': 'მოჭიმული იატაკი',
      'renovation-labor-electrical': 'ელექტროობა',
      'renovation-labor-plumbing': 'სანტექნიკა',
      'renovation-labor-built-in-plumbing': 'ჩასაშენებელი სანტექნიკა',
    },
    selections: {
      houseArea: 'სახლის ფართობი',
      frameType: 'კარკასის ტიპი',
      materials: 'მასალები',
      plotArea: 'ნაკვეთის ფართობი',
      terrainComplexity: 'რელიეფის სირთულე',
      topography: 'ტოპოგრაფია',
      pointCount: 'წერტილების რაოდენობა',
      architecturalProject: 'არქიტექტურული / კონსტრუქციული პროექტი',
      pool: 'აუზი',
      geologyPoints: 'გეოლოგიის წერტილები',
      geologyDepth: 'სიღრმე თითო წერტილზე',
      geologySoil: 'გრუნტის ტიპი',
      geologyReport: 'ანგარიშის ტიპი',
      area: 'ფართობი',
      renovationMode: 'რემონტის რეჟიმი',
      renovationLevel: 'რემონტის დონე',
      interiorDesign: 'ინტერიერის დიზაინი',
      yes: 'კი',
      laborItems: {
        tileArea: 'კერამოგრანიტის ფილები',
        gypsumBoardArea: 'თაბაშირ მუყაო',
        wallFinishArea: 'კედლების საფარი / შეღებვა',
        laminateArea: 'ლამინატი',
        screedArea: 'მოჭიმული იატაკი',
        electricalPoints: 'ელექტროობის წერტილები',
        plumbingPoints: 'სანტექნიკის წერტილები',
        builtInPlumbingPoints: 'ჩასაშენებელი სანტექნიკის წერტილები',
      },
    },
  },
};

function getLocale() {
  return document.documentElement.lang === 'ka' ? 'ka' : 'en';
}

function toPositiveNumber(value) {
  const numeric = Number(value);
  return Number.isFinite(numeric) && numeric > 0 ? numeric : 0;
}

function toggleHidden(element, hidden) {
  if (!element) {
    return;
  }
  element.classList.toggle('is-hidden', hidden);
}

function getCheckedValue(name) {
  return document.querySelector(`input[name="${name}"]:checked`)?.value ?? '';
}

document.addEventListener('DOMContentLoaded', () => {
  const locale = getLocale();
  const text = TEXT[locale];

  const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px',
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, observerOptions);

  document.querySelectorAll('.scroll-reveal').forEach((element) => {
    observer.observe(element);
  });

  window.addEventListener('scroll', () => {
    const scrolled = window.pageYOffset;
    const heroImage = document.getElementById('hero-img');
    if (heroImage) {
      heroImage.style.transform = `translateY(${scrolled * 0.4}px)`;
    }
  });

  const menuToggle = document.getElementById('mobile-menu');
  const navList = document.querySelector('.nav-list');

  if (menuToggle) {
    menuToggle.addEventListener('click', () => {
      navList.classList.toggle('active');
    });
  }

  document.querySelectorAll('.project-gallery').forEach((gallery) => {
    const container = gallery.querySelector('.gallery-container');
    const items = gallery.querySelectorAll('.gallery-item');

    if (items.length <= 1) {
      return;
    }

    const prevButton = document.createElement('button');
    prevButton.className = 'gallery-arrow prev-arrow';
    prevButton.innerHTML = '&#10094;';

    const nextButton = document.createElement('button');
    nextButton.className = 'gallery-arrow next-arrow';
    nextButton.innerHTML = '&#10095;';

    gallery.appendChild(prevButton);
    gallery.appendChild(nextButton);

    prevButton.addEventListener('click', (event) => {
      event.preventDefault();
      container.scrollBy({ left: -items[0].offsetWidth, behavior: 'smooth' });
    });

    nextButton.addEventListener('click', (event) => {
      event.preventDefault();
      container.scrollBy({ left: items[0].offsetWidth, behavior: 'smooth' });
    });
  });

  const modal = document.getElementById('calculator-modal');
  const openButton = document.getElementById('open-calc');
  const closeButton = document.querySelector('.close-modal');
  const tabs = [...document.querySelectorAll('.tab-btn')];
  const tabContents = [...document.querySelectorAll('.tab-content')];
  const totalCost = document.getElementById('total-cost');
  const estimateNote = document.getElementById('estimate-note');
  const estimateSummary = document.getElementById('estimate-summary');
  const submitButton = document.getElementById('submit-lead');

  const topographyToggle = document.getElementById('const-topo');
  const topographyFields = document.getElementById('topography-fields');
  const topographyMode = document.getElementById('topo-mode');
  const topographyFullFields = document.getElementById('topo-full-fields');
  const topographyPointFields = document.getElementById('topo-points-fields');
  const geologyToggle = document.getElementById('const-geo');
  const geologyFields = document.getElementById('geology-fields');
  const renovationMode = document.getElementById('reno-mode');
  const renovationFullFields = document.getElementById('reno-full-fields');
  const renovationLaborFields = document.getElementById('reno-labor-fields');
  const blackFrameNote = document.getElementById('const-black-note');

  function getActiveTab() {
    return document.querySelector('.tab-btn.active')?.dataset.tab ?? 'construction';
  }

  function getConstructionState() {
    return {
      area: document.getElementById('const-area').value,
      frameType: getCheckedValue('const-frame-type'),
      materialsMode: document.getElementById('const-materials').value,
      addOns: {
        architecturalProject: document.getElementById('const-arch').checked,
        pool: document.getElementById('const-pool').checked,
        topography: topographyToggle.checked
          ? {
              mode: topographyMode.value,
              fullSurvey: {
                plotArea: document.getElementById('topo-plot-area').value,
                complexity: document.getElementById('topo-complexity').value,
              },
              pointStaking: {
                pointCount: document.getElementById('topo-point-count').value,
              },
            }
          : null,
        geology: geologyToggle.checked
          ? {
              points: document.getElementById('geo-points').value,
              depthPerPoint: document.getElementById('geo-depth').value,
              soilType: document.getElementById('geo-soil').value,
              reportType: document.getElementById('geo-report').value,
            }
          : null,
      },
    };
  }

  function getRenovationState() {
    return {
      mode: renovationMode.value,
      fullPackage: {
        area: document.getElementById('reno-area').value,
        level: document.getElementById('reno-level').value,
        interiorDesign: document.getElementById('reno-design').checked,
      },
      laborOnly: {
        tileArea: document.getElementById('reno-tile-area').value,
        gypsumBoardArea: document.getElementById('reno-gypsum-board-area').value,
        wallFinishArea: document.getElementById('reno-wall-finish-area').value,
        laminateArea: document.getElementById('reno-laminate-area').value,
        screedArea: document.getElementById('reno-screed-area').value,
        electricalPoints: document.getElementById('reno-electrical-points').value,
        plumbingPoints: document.getElementById('reno-plumbing-points').value,
        builtInPlumbingPoints: document.getElementById('reno-built-in-plumbing-points').value,
      },
    };
  }

  function updateConditionalFields() {
    const constructionState = getConstructionState();
    const isBlackFrameWithOurMaterials =
      constructionState.frameType === 'black' && constructionState.materialsMode === 'our';

    toggleHidden(blackFrameNote, !isBlackFrameWithOurMaterials);
    toggleHidden(topographyFields, !topographyToggle.checked);
    toggleHidden(topographyFullFields, topographyMode.value !== 'full-survey');
    toggleHidden(topographyPointFields, topographyMode.value !== 'point-staking');
    toggleHidden(geologyFields, !geologyToggle.checked);
    toggleHidden(renovationFullFields, renovationMode.value !== 'full');
    toggleHidden(renovationLaborFields, renovationMode.value !== 'labor');
  }

  function getActiveEstimate() {
    return getActiveTab() === 'construction'
      ? calculateConstructionEstimate(getConstructionState())
      : calculateRenovationEstimate(getRenovationState());
  }

  function localizeLine(line) {
    return {
      ...line,
      label: text.lineLabels[line.key] ?? line.label,
    };
  }

  function renderSummary(estimate) {
    const localizedLines = estimate.lines.map(localizeLine);

    if (!localizedLines.length) {
      estimateSummary.innerHTML = `<li><span class="summary-empty">${text.summaryEmpty}</span></li>`;
      return localizedLines;
    }

    estimateSummary.innerHTML = localizedLines
      .map(
        (line) => `
          <li>
            <span class="summary-label">${line.label}</span>
            <span class="summary-value">${
              line.amount == null ? text.customEstimateLabel : formatMoney(line.amount)
            }</span>
          </li>
        `,
      )
      .join('');

    return localizedLines;
  }

  function renderEstimate() {
    updateConditionalFields();

    const estimate = getActiveEstimate();
    const localizedLines = renderSummary(estimate);

    if (estimate.status === 'custom') {
      totalCost.textContent = text.customEstimateLabel;
    } else if (estimate.total == null) {
      totalCost.textContent = formatMoney(0);
    } else {
      totalCost.textContent = formatMoney(estimate.total);
    }

    if (estimate.status === 'custom') {
      estimateNote.textContent = text.notes.customEstimate;
      toggleHidden(estimateNote, false);
    } else {
      toggleHidden(estimateNote, true);
    }

    return {
      estimate: {
        ...estimate,
        lines: localizedLines,
      },
    };
  }

  function getConstructionSelections(state) {
    const selections = [
      `${text.selections.houseArea}: ${state.area || 0} m²`,
      `${text.selections.frameType}: ${text.modeLabels.frames[state.frameType]}`,
      `${text.selections.materials}: ${text.modeLabels.materials[state.materialsMode]}`,
    ];

    if (state.addOns.architecturalProject) {
      selections.push(text.selections.architecturalProject);
    }

    if (state.addOns.pool) {
      selections.push(`${text.selections.pool}: ${text.selections.yes}`);
    }

    if (state.addOns.topography) {
      selections.push(
        `${text.selections.topography}: ${text.modeLabels.topography[state.addOns.topography.mode] ?? '-'}`,
      );

      if (state.addOns.topography.mode === 'full-survey') {
        selections.push(`${text.selections.plotArea}: ${state.addOns.topography.fullSurvey.plotArea || 0} m²`);
        selections.push(
          `${text.selections.terrainComplexity}: ${
            text.modeLabels.terrainComplexity[state.addOns.topography.fullSurvey.complexity] ?? '-'
          }`,
        );
      }

      if (state.addOns.topography.mode === 'point-staking') {
        selections.push(`${text.selections.pointCount}: ${state.addOns.topography.pointStaking.pointCount || 0}`);
      }
    }

    if (state.addOns.geology) {
      selections.push(`${text.selections.geologyPoints}: ${state.addOns.geology.points || 0}`);
      selections.push(`${text.selections.geologyDepth}: ${state.addOns.geology.depthPerPoint || 0} m`);
      selections.push(
        `${text.selections.geologySoil}: ${text.modeLabels.geologySoil[state.addOns.geology.soilType] ?? '-'}`,
      );
      selections.push(
        `${text.selections.geologyReport}: ${text.modeLabels.geologyReport[state.addOns.geology.reportType] ?? '-'}`,
      );
    }

    return selections;
  }

  function getRenovationSelections(state) {
    const selections = [`${text.selections.renovationMode}: ${text.modeLabels.renovation[state.mode]}`];

    if (state.mode === 'full') {
      selections.push(`${text.selections.area}: ${state.fullPackage.area || 0} m²`);
      selections.push(
        `${text.selections.renovationLevel}: ${text.modeLabels.renovationLevels[state.fullPackage.level]}`,
      );
      if (state.fullPackage.interiorDesign) {
        selections.push(`${text.selections.interiorDesign}: ${text.selections.yes}`);
      }
      return selections;
    }

    Object.entries(state.laborOnly).forEach(([key, value]) => {
      const quantity = toPositiveNumber(value);
      if (!quantity) {
        return;
      }
      const suffix = key.endsWith('Points') ? '' : ' m²';
      selections.push(`${text.selections.laborItems[key]}: ${quantity}${suffix}`);
    });

    return selections;
  }

  function getSubmissionPayload() {
    const activeTab = getActiveTab();
    const customer = {
      name: document.getElementById('lead-name').value.trim(),
      phone: document.getElementById('lead-phone').value.trim(),
    };
    const { estimate } = renderEstimate();

    if (activeTab === 'construction') {
      const state = getConstructionState();
      return {
        customer,
        serviceLabel: text.serviceLabels.construction,
        modeLabel: `${text.modeLabels.frames[state.frameType]} / ${text.modeLabels.materials[state.materialsMode]}`,
        selections: getConstructionSelections(state),
        estimate,
      };
    }

    const state = getRenovationState();
    return {
      customer,
      serviceLabel: text.serviceLabels.renovation,
      modeLabel: text.modeLabels.renovation[state.mode],
      selections: getRenovationSelections(state),
      estimate,
    };
  }

  function validateSubmission() {
    const name = document.getElementById('lead-name').value.trim();
    const phone = document.getElementById('lead-phone').value.trim();

    if (!name || !phone) {
      return text.alerts.missingLead;
    }

    if (getActiveTab() === 'construction') {
      const state = getConstructionState();

      if (!toPositiveNumber(state.area)) {
        return text.alerts.missingConstruction;
      }

      if (state.addOns.topography) {
        if (!state.addOns.topography.mode) {
          return text.alerts.missingTopography;
        }

        if (
          state.addOns.topography.mode === 'full-survey' &&
          (!toPositiveNumber(state.addOns.topography.fullSurvey.plotArea) ||
            !state.addOns.topography.fullSurvey.complexity)
        ) {
          return text.alerts.missingTopography;
        }

        if (
          state.addOns.topography.mode === 'point-staking' &&
          !toPositiveNumber(state.addOns.topography.pointStaking.pointCount)
        ) {
          return text.alerts.missingTopography;
        }
      }

      if (
        state.addOns.geology &&
        (!toPositiveNumber(state.addOns.geology.points) ||
          !toPositiveNumber(state.addOns.geology.depthPerPoint) ||
          !state.addOns.geology.soilType ||
          !state.addOns.geology.reportType)
      ) {
        return text.alerts.missingGeology;
      }

      return '';
    }

    const state = getRenovationState();
    if (state.mode === 'full' && !toPositiveNumber(state.fullPackage.area)) {
      return text.alerts.missingRenovation;
    }

    if (state.mode === 'labor') {
      const hasAnyLaborItem = Object.values(state.laborOnly).some((value) => toPositiveNumber(value));
      if (!hasAnyLaborItem) {
        return text.alerts.missingLaborItems;
      }
    }

    return '';
  }

  if (openButton) {
    openButton.addEventListener('click', (event) => {
      event.preventDefault();
      modal.style.display = 'block';
      navList.classList.remove('active');
      renderEstimate();
    });
  }

  if (closeButton) {
    closeButton.addEventListener('click', () => {
      modal.style.display = 'none';
    });
  }

  window.addEventListener('click', (event) => {
    if (event.target === modal) {
      modal.style.display = 'none';
    }
  });

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      tabs.forEach((candidate) => candidate.classList.remove('active'));
      tabContents.forEach((candidate) => candidate.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(tab.dataset.tab).classList.add('active');
      renderEstimate();
    });
  });

  document.querySelectorAll('input, select').forEach((element) => {
    element.addEventListener('input', renderEstimate);
    element.addEventListener('change', renderEstimate);
  });

  submitButton.addEventListener('click', () => {
    const validationMessage = validateSubmission();
    if (validationMessage) {
      window.alert(validationMessage);
      return;
    }

    const payload = getSubmissionPayload();
    const message = buildWhatsAppMessage(payload);
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`, '_blank');
    modal.style.display = 'none';
  });

  renderEstimate();
});
