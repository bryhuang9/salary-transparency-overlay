// Content script for Salary Transparency Overlay
// Detects job listings and injects salary information

(function() {
  'use strict';

  let settings = null;
  let processedElements = new WeakSet();
  const DEBUG = true;

  function log(...args) {
    if (DEBUG) console.log('[SalaryOverlay]', ...args);
  }

  // Initialize
  async function init() {
    log('Initializing on', window.location.href);
    settings = await getSettings();
    log('Settings loaded:', settings);
    
    if (!settings.enabled) {
      log('Extension disabled');
      return;
    }

    // Wait for page to load more content
    setTimeout(() => {
      log('Running initial scan...');
      scanForJobListings();
    }, 1500);

    // Watch for dynamic content (SPA navigation)
    observeDOMChanges();

    // Re-scan on URL changes (LinkedIn uses client-side routing)
    let lastUrl = location.href;
    new MutationObserver(() => {
      if (location.href !== lastUrl) {
        lastUrl = location.href;
        log('URL changed, rescanning...');
        setTimeout(scanForJobListings, 1500);
      }
    }).observe(document, { subtree: true, childList: true });
  }

  // Get settings from background script
  function getSettings() {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage({ type: 'GET_SETTINGS' }, (response) => {
        resolve(response.settings);
      });
    });
  }

  // Debounced scan function (created once)
  let scanTimeout = null;
  function debouncedScan() {
    if (scanTimeout) return;
    scanTimeout = setTimeout(() => {
      scanForJobListings();
      scanTimeout = null;
    }, 500);
  }

  // Observe DOM for dynamically loaded content
  function observeDOMChanges() {
    const observer = new MutationObserver((mutations) => {
      let shouldScan = false;
      for (const mutation of mutations) {
        if (mutation.addedNodes.length > 0) {
          shouldScan = true;
          break;
        }
      }
      if (shouldScan) {
        debouncedScan();
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  // Debounce utility (kept for other uses)
  function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  }

  // Main scanning function - LinkedIn only
  function scanForJobListings() {
    if (window.location.hostname.includes('linkedin.com')) {
      scanLinkedIn();
    }
  }

  // LinkedIn-specific scanning
  function scanLinkedIn() {
    log('Scanning LinkedIn...');
    
    // Find the job details panel on the right side
    const detailSelectors = [
      '.jobs-search__job-details--wrapper',
      '.jobs-search__job-details',
      '.jobs-details',
      '.job-view-layout',
      '.scaffold-layout__detail',
      '[class*="job-details"]',
      '[class*="jobs-details"]'
    ];
    
    let panel = null;
    for (const selector of detailSelectors) {
      panel = document.querySelector(selector);
      if (panel) {
        log(`Found details panel with selector: ${selector}`);
        break;
      }
    }
    
    if (!panel) {
      log('No details panel found');
      return;
    }
    
    processLinkedInJobDetails(panel);
  }

  // Process LinkedIn job card in search results
  async function processLinkedInJobCard(card) {
    if (processedElements.has(card)) return;
    processedElements.add(card);

    // Skip if card is too small (probably not a real job card)
    if (card.offsetHeight < 50) return;

    // Multiple selector strategies for job title (LinkedIn 2024/2025)
    const titleSelectors = [
      'a[class*="job-card-list__title"]',
      'a[class*="job-card-container__link"]',
      '.artdeco-entity-lockup__title a',
      '.artdeco-entity-lockup__title strong',
      '.artdeco-entity-lockup__title',
      '[class*="job-card"] strong',
      'a[href*="/jobs/view/"]',
      '.job-card-list__title',
      'strong a',
      'a strong'
    ];
    
    // Multiple selector strategies for company
    const companySelectors = [
      '.artdeco-entity-lockup__subtitle span',
      '.artdeco-entity-lockup__subtitle',
      '[class*="job-card-container__primary-description"]',
      '[class*="company"]',
      '.job-card-container__company-name',
      'a[data-tracking-control-name*="company"]'
    ];
    
    // Multiple selector strategies for location
    const locationSelectors = [
      '.artdeco-entity-lockup__caption span',
      '.artdeco-entity-lockup__caption',
      '[class*="job-card-container__metadata"]',
      '.job-card-container__metadata-item',
      'li[class*="metadata"]'
    ];

    let titleEl = null, companyEl = null, locationEl = null;
    
    for (const sel of titleSelectors) {
      titleEl = card.querySelector(sel);
      if (titleEl && titleEl.textContent?.trim()) break;
    }
    
    for (const sel of companySelectors) {
      companyEl = card.querySelector(sel);
      if (companyEl && companyEl.textContent?.trim()) break;
    }
    
    for (const sel of locationSelectors) {
      locationEl = card.querySelector(sel);
      if (locationEl && locationEl.textContent?.trim()) break;
    }

    // Fallback: try to extract from any link with /jobs/view/ or first strong
    if (!titleEl) {
      const jobLink = card.querySelector('a[href*="/jobs/view/"]');
      if (jobLink) titleEl = jobLink;
    }
    if (!titleEl) {
      const firstStrong = card.querySelector('strong');
      if (firstStrong) titleEl = firstStrong;
    }

    const jobData = {
      title: titleEl?.textContent?.trim() || '',
      company: companyEl?.textContent?.trim() || '',
      location: locationEl?.textContent?.trim() || ''
    };
    
    // Only log if we found something
    if (jobData.title) {
      log('Extracted job data:', jobData);
    }

    if (!jobData.title) {
      // Don't spam logs for empty cards
      return;
    }

    // Check if salary already shown
    const salarySelectors = [
      '.job-card-container__salary-info',
      '.salary-snippet',
      '[class*="salary"]',
      '.compensation__salary'
    ];
    
    for (const sel of salarySelectors) {
      const existingSalary = card.querySelector(sel);
      if (existingSalary && existingSalary.textContent.includes('$')) {
        log('Card already has salary info');
        return;
      }
    }

    // Fetch and display salary estimate
    const salaryData = await fetchSalaryData(jobData);
    if (salaryData) {
      log('Injecting salary overlay:', salaryData);
      injectSalaryOverlay(card, salaryData, 'card');
    }
  }

  // Track current job to detect when user clicks a different job
  let currentJobId = null;

  // Process LinkedIn job details panel
  async function processLinkedInJobDetails(panel) {
    log('Processing job details panel...');
    
    // Get a unique identifier for this job (title + company)
    const idTitleEl = panel.querySelector('h1, .jobs-unified-top-card__job-title, .t-24');
    const idCompanyEl = panel.querySelector('.jobs-unified-top-card__company-name, [class*="company-name"]');
    const jobId = `${idTitleEl?.textContent?.trim() || ''}-${idCompanyEl?.textContent?.trim() || ''}`;
    
    // If same job, don't reprocess
    if (currentJobId === jobId) {
      return;
    }
    
    // New job - remove old overlay and process
    currentJobId = jobId;
    const existingOverlay = panel.querySelector('.sto-salary-overlay');
    if (existingOverlay) {
      existingOverlay.remove();
    }

    // Multiple selector strategies for title in details panel
    const titleSelectors = [
      '.jobs-unified-top-card__job-title',
      '.job-details-jobs-unified-top-card__job-title',
      'h1',
      'h1 a',
      '.t-24',
      '[class*="top-card"] h1',
      '.jobs-unified-top-card__job-title a'
    ];
    
    const companySelectors = [
      '.jobs-unified-top-card__company-name',
      '.job-details-jobs-unified-top-card__company-name',
      '.jobs-unified-top-card__company-name a',
      '[class*="company-name"]',
      '.artdeco-entity-lockup__subtitle a'
    ];
    
    const locationSelectors = [
      '.jobs-unified-top-card__bullet',
      '.job-details-jobs-unified-top-card__primary-description-container',
      '.jobs-unified-top-card__workplace-type',
      '[class*="location"]',
      '.t-black--light span'
    ];

    let titleEl = null, companyEl = null, locationEl = null;
    
    for (const sel of titleSelectors) {
      titleEl = panel.querySelector(sel);
      if (titleEl && titleEl.textContent?.trim()) break;
    }
    
    for (const sel of companySelectors) {
      companyEl = panel.querySelector(sel);
      if (companyEl && companyEl.textContent?.trim()) break;
    }
    
    for (const sel of locationSelectors) {
      locationEl = panel.querySelector(sel);
      if (locationEl && locationEl.textContent?.trim()) break;
    }

    const jobData = {
      title: titleEl?.textContent?.trim() || '',
      company: companyEl?.textContent?.trim() || '',
      location: locationEl?.textContent?.trim() || ''
    };
    
    log('Details panel job data:', jobData);

    if (!jobData.title) {
      log('No title in details panel');
      return;
    }

    // Check for existing salary displayed by LinkedIn
    // LinkedIn shows salary in pill buttons like "$69.4K/yr - $118K/yr"
    // Search all buttons and spans in the top card area
    const topCard = panel.querySelector('.jobs-unified-top-card, .job-details-jobs-unified-top-card__container, [class*="top-card"]') || panel;
    const allElements = topCard.querySelectorAll('button, span, li, a');
    
    let hasExistingSalary = false;
    for (const el of allElements) {
      const text = el.textContent || '';
      // Match salary patterns: $69.4K/yr, $118K/yr, $100,000/yr, etc.
      if (/\$[\d,.]+[kK]?(\/yr|\/hr|\/year|\/hour)/i.test(text)) {
        log('Found LinkedIn salary:', text.trim().substring(0, 50));
        hasExistingSalary = true;
        break;
      }
    }
    
    if (hasExistingSalary) {
      log('LinkedIn shows salary, skipping overlay');
      processedElements.add(panel);
      return;
    }

    processedElements.add(panel);

    const salaryData = await fetchSalaryData(jobData);
    if (salaryData) {
      log('Injecting details overlay:', salaryData);
      injectSalaryOverlay(panel, salaryData, 'details');
    }
  }

  // Fetch salary data from background script
  function fetchSalaryData(jobData) {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage({
        type: 'FETCH_SALARY_DATA',
        payload: {
          jobTitle: jobData.title,
          company: jobData.company,
          location: jobData.location
        }
      }, (response) => {
        if (response && response.success) {
          resolve(response.data);
        } else {
          resolve(null);
        }
      });
    });
  }

  // Inject salary overlay into the page
  function injectSalaryOverlay(container, salaryData, type) {
    log('Injecting overlay into container:', container.className || container.tagName);
    
    // Check if overlay display is enabled
    if (!settings?.showOverlay) {
      log('Show overlay is disabled, skipping');
      return;
    }
    
    // Remove existing overlay if present
    const existing = container.querySelector('.sto-salary-overlay');
    if (existing) existing.remove();

    // Create overlay element
    const overlay = document.createElement('div');
    overlay.className = `sto-salary-overlay sto-${type}`;

    const formattedMin = formatCurrency(salaryData.min);
    const formattedMax = formatCurrency(salaryData.max);
    const formattedMedian = formatCurrency(salaryData.median);

    overlay.innerHTML = `
      <div class="sto-salary-badge">
        <div class="sto-salary-icon">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"></circle>
            <path d="M12 6v12M8 10h8M8 14h8"></path>
          </svg>
        </div>
        <div class="sto-salary-content">
          <div class="sto-salary-range">${formattedMin} - ${formattedMax}</div>
          <div class="sto-salary-meta">
            <span class="sto-salary-median">Median: ${formattedMedian}</span>
            <span class="sto-confidence" title="Confidence based on job title match and location data">
              ${salaryData.confidence}% confidence
            </span>
          </div>
        </div>
        <div class="sto-info-icon" title="Estimated salary range based on job title, location, and market data. Not guaranteed to be accurate.">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"></circle>
            <path d="M12 16v-4M12 8h.01"></path>
          </svg>
        </div>
      </div>
    `;

    // Insert overlay - try multiple strategies
    let inserted = false;
    
    if (type === 'details') {
      // For job details panel
      const detailsTargets = [
        '.jobs-unified-top-card__content--two-pane',
        '.job-details-jobs-unified-top-card__container',
        '.jobs-unified-top-card',
        '.job-details-jobs-unified-top-card__primary-description-container',
        'h1'
      ];
      
      for (const sel of detailsTargets) {
        const target = container.querySelector(sel);
        if (target) {
          target.parentNode.insertBefore(overlay, target.nextSibling);
          log('Inserted details overlay after:', sel);
          inserted = true;
          break;
        }
      }
    } else {
      // For job cards - try inserting after the job info
      const cardTargets = [
        '.job-card-container__metadata-wrapper',
        '.job-card-list__footer-wrapper',
        '.artdeco-entity-lockup__content',
        '.job-card-container__primary-description',
        '.artdeco-entity-lockup__subtitle'
      ];
      
      for (const sel of cardTargets) {
        const target = container.querySelector(sel);
        if (target) {
          target.parentNode.insertBefore(overlay, target.nextSibling);
          log('Inserted card overlay after:', sel);
          inserted = true;
          break;
        }
      }
    }
    
    // Fallback: just append to container
    if (!inserted) {
      container.appendChild(overlay);
      log('Fallback: appended overlay to container');
    }
  }

  // Currency conversion rates (approximate, relative to USD)
  const currencyRates = {
    USD: { rate: 1, symbol: '$' },
    EUR: { rate: 0.92, symbol: '€' },
    GBP: { rate: 0.79, symbol: '£' },
    CAD: { rate: 1.36, symbol: 'C$' },
    AUD: { rate: 1.53, symbol: 'A$' }
  };

  // Format currency based on settings
  function formatCurrency(amount) {
    const currency = settings?.currency || 'USD';
    const { rate, symbol } = currencyRates[currency] || currencyRates.USD;
    const converted = Math.round(amount * rate);
    
    if (converted >= 1000) {
      return symbol + Math.round(converted / 1000) + 'K';
    }
    return symbol + converted.toLocaleString();
  }

  // Listen for settings changes from popup
  chrome.runtime.onMessage.addListener(async (message, sender, sendResponse) => {
    if (message.type === 'SETTINGS_CHANGED') {
      log('Settings changed, reloading settings');
      const oldSettings = { ...settings };
      settings = await getSettings();
      
      // If showOverlay was turned off, remove overlays immediately
      if (oldSettings?.showOverlay && !settings?.showOverlay) {
        document.querySelectorAll('.sto-salary-overlay').forEach(el => el.remove());
        log('Removed overlays - showOverlay disabled');
      }
      // Otherwise show refresh button for changes
      else {
        showRefreshButton();
      }
    } else if (message.type === 'TOGGLE_EXTENSION') {
      // Auto refresh the page when extension is toggled
      log('Extension toggled, refreshing page...');
      window.location.reload();
    }
  });

  // Show refresh button on all existing overlays
  function showRefreshButton() {
    const overlays = document.querySelectorAll('.sto-salary-overlay');
    overlays.forEach(overlay => {
      // Don't add if already has refresh button
      if (overlay.querySelector('.sto-refresh-btn')) return;
      
      const refreshBtn = document.createElement('button');
      refreshBtn.className = 'sto-refresh-btn';
      refreshBtn.innerHTML = `
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M23 4v6h-6M1 20v-6h6"/>
          <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/>
        </svg>
        Refresh
      `;
      refreshBtn.title = 'Refresh to apply new settings';
      refreshBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        e.preventDefault();
        // Reload settings and rescan
        settings = await getSettings();
        processedElements = new WeakSet();
        currentJobId = null;
        document.querySelectorAll('.sto-salary-overlay').forEach(el => el.remove());
        scanForJobListings();
      });
      
      const badge = overlay.querySelector('.sto-salary-badge');
      if (badge) {
        badge.appendChild(refreshBtn);
      }
    });
  }

  // Start the extension
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
