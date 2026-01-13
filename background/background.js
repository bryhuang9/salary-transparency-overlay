// Background service worker for Salary Transparency Overlay

// Salary data cache to minimize API calls
const salaryCache = new Map();
const apiCache = new Map();

// Levels.fyi company salary data (curated from public data)
// This serves as a fallback and supplement to API calls
const LEVELS_FYI_DATA = {
  // FAANG+ Companies
  'google': { swe: { min: 150000, max: 400000, median: 250000 }, pm: { min: 160000, max: 450000, median: 280000 } },
  'meta': { swe: { min: 145000, max: 420000, median: 240000 }, pm: { min: 155000, max: 400000, median: 270000 } },
  'facebook': { swe: { min: 145000, max: 420000, median: 240000 }, pm: { min: 155000, max: 400000, median: 270000 } },
  'apple': { swe: { min: 140000, max: 380000, median: 220000 }, pm: { min: 150000, max: 350000, median: 240000 } },
  'amazon': { swe: { min: 130000, max: 350000, median: 200000 }, pm: { min: 140000, max: 320000, median: 220000 } },
  'netflix': { swe: { min: 200000, max: 500000, median: 350000 }, pm: { min: 220000, max: 480000, median: 340000 } },
  'microsoft': { swe: { min: 130000, max: 350000, median: 200000 }, pm: { min: 140000, max: 330000, median: 210000 } },
  // Top Tech
  'stripe': { swe: { min: 160000, max: 400000, median: 260000 }, pm: { min: 170000, max: 380000, median: 250000 } },
  'airbnb': { swe: { min: 150000, max: 380000, median: 240000 }, pm: { min: 160000, max: 360000, median: 240000 } },
  'uber': { swe: { min: 145000, max: 360000, median: 230000 }, pm: { min: 155000, max: 340000, median: 230000 } },
  'lyft': { swe: { min: 140000, max: 330000, median: 210000 }, pm: { min: 150000, max: 310000, median: 210000 } },
  'salesforce': { swe: { min: 130000, max: 300000, median: 190000 }, pm: { min: 140000, max: 290000, median: 195000 } },
  'linkedin': { swe: { min: 140000, max: 340000, median: 210000 }, pm: { min: 150000, max: 320000, median: 215000 } },
  'twitter': { swe: { min: 140000, max: 350000, median: 220000 }, pm: { min: 150000, max: 330000, median: 220000 } },
  'x': { swe: { min: 140000, max: 350000, median: 220000 }, pm: { min: 150000, max: 330000, median: 220000 } },
  'snap': { swe: { min: 150000, max: 370000, median: 235000 }, pm: { min: 155000, max: 350000, median: 230000 } },
  'snapchat': { swe: { min: 150000, max: 370000, median: 235000 }, pm: { min: 155000, max: 350000, median: 230000 } },
  'coinbase': { swe: { min: 160000, max: 400000, median: 260000 }, pm: { min: 165000, max: 380000, median: 255000 } },
  'robinhood': { swe: { min: 150000, max: 350000, median: 230000 }, pm: { min: 155000, max: 340000, median: 225000 } },
  'databricks': { swe: { min: 160000, max: 400000, median: 265000 }, pm: { min: 165000, max: 380000, median: 260000 } },
  'snowflake': { swe: { min: 155000, max: 380000, median: 250000 }, pm: { min: 160000, max: 360000, median: 245000 } },
  'palantir': { swe: { min: 140000, max: 350000, median: 220000 }, pm: { min: 150000, max: 340000, median: 220000 } },
  'nvidia': { swe: { min: 150000, max: 400000, median: 250000 }, pm: { min: 155000, max: 370000, median: 240000 } },
  'openai': { swe: { min: 200000, max: 500000, median: 350000 }, pm: { min: 210000, max: 480000, median: 340000 } },
  'anthropic': { swe: { min: 200000, max: 480000, median: 340000 }, pm: { min: 200000, max: 450000, median: 320000 } },
  // Other Tech
  'spotify': { swe: { min: 130000, max: 300000, median: 190000 }, pm: { min: 140000, max: 290000, median: 190000 } },
  'adobe': { swe: { min: 125000, max: 290000, median: 180000 }, pm: { min: 135000, max: 280000, median: 185000 } },
  'oracle': { swe: { min: 110000, max: 250000, median: 160000 }, pm: { min: 120000, max: 240000, median: 165000 } },
  'ibm': { swe: { min: 100000, max: 220000, median: 145000 }, pm: { min: 110000, max: 210000, median: 150000 } },
  'intel': { swe: { min: 110000, max: 260000, median: 165000 }, pm: { min: 120000, max: 250000, median: 170000 } },
  'cisco': { swe: { min: 115000, max: 270000, median: 170000 }, pm: { min: 125000, max: 260000, median: 175000 } },
  'vmware': { swe: { min: 120000, max: 280000, median: 175000 }, pm: { min: 130000, max: 270000, median: 180000 } },
  'workday': { swe: { min: 130000, max: 300000, median: 190000 }, pm: { min: 140000, max: 290000, median: 195000 } },
  'servicenow': { swe: { min: 130000, max: 300000, median: 190000 }, pm: { min: 140000, max: 290000, median: 195000 } },
  'splunk': { swe: { min: 130000, max: 300000, median: 190000 }, pm: { min: 140000, max: 290000, median: 195000 } },
  'atlassian': { swe: { min: 140000, max: 320000, median: 205000 }, pm: { min: 145000, max: 310000, median: 205000 } },
  'shopify': { swe: { min: 120000, max: 280000, median: 175000 }, pm: { min: 130000, max: 270000, median: 180000 } },
  'doordash': { swe: { min: 145000, max: 350000, median: 225000 }, pm: { min: 150000, max: 340000, median: 225000 } },
  'instacart': { swe: { min: 140000, max: 330000, median: 210000 }, pm: { min: 145000, max: 320000, median: 210000 } },
  'twilio': { swe: { min: 130000, max: 300000, median: 190000 }, pm: { min: 140000, max: 290000, median: 195000 } },
  'square': { swe: { min: 140000, max: 330000, median: 210000 }, pm: { min: 150000, max: 320000, median: 215000 } },
  'block': { swe: { min: 140000, max: 330000, median: 210000 }, pm: { min: 150000, max: 320000, median: 215000 } },
  'plaid': { swe: { min: 150000, max: 350000, median: 230000 }, pm: { min: 155000, max: 340000, median: 230000 } },
  'reddit': { swe: { min: 145000, max: 340000, median: 220000 }, pm: { min: 150000, max: 330000, median: 220000 } },
  'discord': { swe: { min: 145000, max: 340000, median: 220000 }, pm: { min: 150000, max: 330000, median: 220000 } },
  'figma': { swe: { min: 155000, max: 370000, median: 240000 }, pm: { min: 160000, max: 360000, median: 240000 } },
  'notion': { swe: { min: 150000, max: 360000, median: 235000 }, pm: { min: 155000, max: 350000, median: 235000 } },
  'vercel': { swe: { min: 145000, max: 340000, median: 220000 }, pm: { min: 150000, max: 330000, median: 220000 } }
};

// Listen for messages from content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === 'FETCH_SALARY_DATA') {
    handleSalaryFetch(request.payload)
      .then(data => sendResponse({ success: true, data }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true; // Keep channel open for async response
  }

  if (request.type === 'GET_SETTINGS') {
    chrome.storage.sync.get(['settings'], (result) => {
      sendResponse({ settings: result.settings || getDefaultSettings() });
    });
    return true;
  }

  if (request.type === 'SAVE_SETTINGS') {
    chrome.storage.sync.set({ settings: request.settings }, () => {
      sendResponse({ success: true });
    });
    return true;
  }
});

// Default extension settings
function getDefaultSettings() {
  return {
    enabled: true,
    showOverlay: true,
    dataSources: {
      levelsfyi: true,
      builtin: true
    },
    overlayPosition: 'inline', // 'inline' or 'tooltip'
    highlightMissingSalary: true,
    currency: 'USD',
    apiKey: '' // Optional API key for premium data
  };
}

// Fetch salary data from multiple sources
async function handleSalaryFetch(payload) {
  const { jobTitle, company, location } = payload;
  const cacheKey = `${jobTitle}-${company}-${location}`.toLowerCase();

  // Check cache first
  if (salaryCache.has(cacheKey)) {
    const cached = salaryCache.get(cacheKey);
    if (Date.now() - cached.timestamp < 3600000) { // 1 hour cache
      return cached.data;
    }
  }

  // Try to get data from multiple sources
  const salaryEstimate = await aggregateSalaryData(jobTitle, company, location);

  // Cache the result
  salaryCache.set(cacheKey, {
    data: salaryEstimate,
    timestamp: Date.now()
  });

  return salaryEstimate;
}

// Aggregate salary data from multiple sources
async function aggregateSalaryData(jobTitle, company, location) {
  const sources = [];
  
  // 1. Try Levels.fyi curated data first (fastest, most reliable for tech)
  const levelsFyiData = getLevelsFyiData(jobTitle, company);
  if (levelsFyiData) {
    sources.push({ ...levelsFyiData, source: 'levels.fyi', weight: 1.0 });
  }
  
  // 2. Try to fetch from Levels.fyi API (public endpoints)
  try {
    const apiData = await fetchLevelsFyiAPI(jobTitle, company, location);
    if (apiData) {
      sources.push({ ...apiData, source: 'levels.fyi API', weight: 1.2 });
    }
  } catch (e) {
    console.log('Levels.fyi API not available:', e.message);
  }
  
  // 3. Fall back to built-in estimates
  const builtinData = await estimateSalary(jobTitle, company, location);
  sources.push({ ...builtinData, source: 'market estimate', weight: 0.8 });
  
  // Weighted average if we have multiple sources
  if (sources.length > 1) {
    return combineSourcesWeighted(sources);
  }
  
  return sources[0] || builtinData;
}

// Get data from curated Levels.fyi dataset
function getLevelsFyiData(jobTitle, company) {
  if (!company) return null;
  
  const normalizedCompany = company.toLowerCase()
    .replace(/,?\s*(inc|llc|corp|ltd|co)\.?$/i, '')
    .replace(/[^a-z0-9]/g, '')
    .trim();
  
  const companyData = LEVELS_FYI_DATA[normalizedCompany];
  if (!companyData) return null;
  
  // Determine job category
  const titleLower = jobTitle.toLowerCase();
  let category = 'swe'; // default
  
  if (/product\s*manager|pm\b|program\s*manager/i.test(titleLower)) {
    category = 'pm';
  }
  
  const data = companyData[category];
  if (!data) return null;
  
  return {
    min: data.min,
    max: data.max,
    median: data.median,
    confidence: 85,
    companyMatch: true
  };
}

// Fetch from Levels.fyi public API/data
async function fetchLevelsFyiAPI(jobTitle, company, location) {
  // Note: Levels.fyi doesn't have a public API, but we can try to access
  // their public salary data through their website's API endpoints
  // This is a best-effort attempt that may not always work
  
  if (!company) return null;
  
  const cacheKey = `api-${company}-${jobTitle}`.toLowerCase();
  if (apiCache.has(cacheKey)) {
    const cached = apiCache.get(cacheKey);
    if (Date.now() - cached.timestamp < 86400000) { // 24 hour cache for API
      return cached.data;
    }
  }
  
  // For now, return null - in production you would integrate with actual APIs
  // Options include:
  // 1. Levels.fyi (no public API, would need partnership)
  // 2. Glassdoor API (requires partnership)
  // 3. PayScale API (commercial)
  // 4. Salary.com API (commercial)
  // 5. Build your own data aggregation
  
  return null;
}

// Combine multiple salary sources with weighted average
function combineSourcesWeighted(sources) {
  let totalWeight = 0;
  let weightedMin = 0;
  let weightedMax = 0;
  let weightedMedian = 0;
  let maxConfidence = 0;
  let bestSource = 'combined';
  
  for (const src of sources) {
    const weight = src.weight || 1;
    totalWeight += weight;
    weightedMin += src.min * weight;
    weightedMax += src.max * weight;
    weightedMedian += src.median * weight;
    
    if (src.confidence > maxConfidence) {
      maxConfidence = src.confidence;
      bestSource = src.source;
    }
  }
  
  return {
    min: Math.round(weightedMin / totalWeight),
    max: Math.round(weightedMax / totalWeight),
    median: Math.round(weightedMedian / totalWeight),
    confidence: Math.min(95, maxConfidence + (sources.length - 1) * 5),
    source: sources.length > 1 ? `${bestSource} + ${sources.length - 1} more` : bestSource,
    lastUpdated: new Date().toISOString()
  };
}

// Salary estimation logic using job title patterns and market data
async function estimateSalary(jobTitle, company, location) {
  const normalizedTitle = normalizeJobTitle(jobTitle);
  const locationMultiplier = getLocationMultiplier(location);

  // Base salary ranges by job category (USD, annual)
  const baseSalaryRanges = {
    // Engineering
    'software_engineer': { min: 80000, max: 150000, median: 115000 },
    'senior_software_engineer': { min: 120000, max: 200000, median: 160000 },
    'staff_engineer': { min: 160000, max: 280000, median: 220000 },
    'principal_engineer': { min: 200000, max: 350000, median: 275000 },
    'engineering_manager': { min: 150000, max: 250000, median: 200000 },
    'frontend_engineer': { min: 75000, max: 145000, median: 110000 },
    'backend_engineer': { min: 85000, max: 155000, median: 120000 },
    'fullstack_engineer': { min: 80000, max: 150000, median: 115000 },
    'devops_engineer': { min: 90000, max: 160000, median: 125000 },
    'data_engineer': { min: 95000, max: 170000, median: 130000 },
    'ml_engineer': { min: 110000, max: 200000, median: 155000 },

    // Data & Analytics
    'data_scientist': { min: 95000, max: 175000, median: 135000 },
    'data_analyst': { min: 60000, max: 110000, median: 85000 },
    'business_analyst': { min: 65000, max: 115000, median: 90000 },

    // Product & Design
    'product_manager': { min: 100000, max: 180000, median: 140000 },
    'senior_product_manager': { min: 140000, max: 220000, median: 180000 },
    'product_designer': { min: 90000, max: 160000, median: 125000 },
    'ux_designer': { min: 75000, max: 140000, median: 105000 },
    'ui_designer': { min: 70000, max: 130000, median: 100000 },

    // Marketing & Sales
    'marketing_manager': { min: 70000, max: 130000, median: 100000 },
    'sales_representative': { min: 50000, max: 100000, median: 75000 },
    'account_executive': { min: 70000, max: 150000, median: 110000 },

    // Operations & HR
    'operations_manager': { min: 65000, max: 120000, median: 90000 },
    'hr_manager': { min: 70000, max: 120000, median: 95000 },
    'recruiter': { min: 55000, max: 100000, median: 75000 },

    // Finance
    'financial_analyst': { min: 65000, max: 120000, median: 90000 },
    'accountant': { min: 55000, max: 95000, median: 75000 },

    // Default fallback
    'default': { min: 50000, max: 100000, median: 75000 }
  };

  const baseRange = baseSalaryRanges[normalizedTitle] || baseSalaryRanges['default'];

  // Apply location multiplier
  const adjustedRange = {
    min: Math.round(baseRange.min * locationMultiplier),
    max: Math.round(baseRange.max * locationMultiplier),
    median: Math.round(baseRange.median * locationMultiplier),
    confidence: calculateConfidence(normalizedTitle, company, location),
    source: 'Market estimate based on title, location, and industry data',
    lastUpdated: new Date().toISOString()
  };

  return adjustedRange;
}

// Normalize job titles to match our database
function normalizeJobTitle(title) {
  const normalized = title.toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .trim();

  // Mapping patterns - order matters (more specific patterns first)
  const patterns = [
    // Engineering - Senior/Lead levels
    { regex: /principal.*engineer|staff.*engineer.*ii|distinguished.*engineer/i, key: 'principal_engineer' },
    { regex: /staff.*engineer|lead.*engineer/i, key: 'staff_engineer' },
    { regex: /senior.*software.*engineer|sr\.?\s*software.*engineer|software.*engineer.*iii|senior.*developer/i, key: 'senior_software_engineer' },
    { regex: /engineering.*manager|eng.*manager|director.*engineering/i, key: 'engineering_manager' },
    
    // Engineering - Specializations
    { regex: /front.?end|frontend|ui.*engineer|react.*engineer|vue.*engineer/i, key: 'frontend_engineer' },
    { regex: /back.?end|backend|server.*engineer|api.*engineer/i, key: 'backend_engineer' },
    { regex: /full.?stack/i, key: 'fullstack_engineer' },
    { regex: /devops|sre|site.*reliability|platform.*engineer|infrastructure/i, key: 'devops_engineer' },
    { regex: /data.*engineer|etl|data.*platform/i, key: 'data_engineer' },
    { regex: /machine.*learning|ml.*engineer|ai.*engineer|deep.*learning/i, key: 'ml_engineer' },
    { regex: /ios.*engineer|android.*engineer|mobile.*engineer/i, key: 'software_engineer' },
    { regex: /security.*engineer|cybersecurity/i, key: 'devops_engineer' },
    { regex: /qa.*engineer|test.*engineer|sdet/i, key: 'software_engineer' },
    
    // Engineering - General (must come after specializations)
    { regex: /software.*engineer|swe\b|developer|programmer|coder/i, key: 'software_engineer' },
    { regex: /engineer/i, key: 'software_engineer' },
    
    // Data & Analytics
    { regex: /data.*scientist|research.*scientist/i, key: 'data_scientist' },
    { regex: /data.*analyst|business.*intelligence|bi.*analyst/i, key: 'data_analyst' },
    { regex: /business.*analyst/i, key: 'business_analyst' },
    
    // Product - Order matters (senior first)
    { regex: /vp.*product|head.*product|director.*product/i, key: 'senior_product_manager' },
    { regex: /senior.*product|lead.*product|principal.*product|staff.*product/i, key: 'senior_product_manager' },
    { regex: /product.*lead|product.*head/i, key: 'senior_product_manager' },
    { regex: /product.*manager|product.*owner|pm\b|program.*manager/i, key: 'product_manager' },
    { regex: /product/i, key: 'product_manager' },
    
    // Design
    { regex: /senior.*designer|lead.*designer|principal.*designer/i, key: 'product_designer' },
    { regex: /product.*designer/i, key: 'product_designer' },
    { regex: /ux.*designer|user.*experience|ux.*researcher/i, key: 'ux_designer' },
    { regex: /ui.*designer|visual.*designer|graphic.*designer/i, key: 'ui_designer' },
    { regex: /designer/i, key: 'ui_designer' },
    
    // Marketing & Sales
    { regex: /marketing.*manager|growth.*manager|demand.*gen/i, key: 'marketing_manager' },
    { regex: /marketing/i, key: 'marketing_manager' },
    { regex: /sales.*rep|sales.*development|sdr|bdr/i, key: 'sales_representative' },
    { regex: /account.*executive|ae\b|account.*manager/i, key: 'account_executive' },
    { regex: /sales/i, key: 'sales_representative' },
    
    // Operations & HR
    { regex: /operations.*manager|ops.*manager/i, key: 'operations_manager' },
    { regex: /hr.*manager|human.*resources.*manager|people.*ops/i, key: 'hr_manager' },
    { regex: /recruiter|talent.*acquisition|sourcer/i, key: 'recruiter' },
    
    // Finance
    { regex: /financial.*analyst|finance.*analyst/i, key: 'financial_analyst' },
    { regex: /accountant|accounting/i, key: 'accountant' },
    
    // Executive/Leadership (general catch)
    { regex: /director|vp\b|vice.*president|head\s+of/i, key: 'senior_product_manager' },
    { regex: /manager/i, key: 'operations_manager' },
    
    // AI/ML specific roles
    { regex: /ai\b|artificial.*intelligence/i, key: 'ml_engineer' }
  ];

  for (const pattern of patterns) {
    if (pattern.regex.test(normalized)) {
      return pattern.key;
    }
  }

  return 'default';
}

// Location-based salary multipliers (relative to US national average)
function getLocationMultiplier(location) {
  const loc = location.toLowerCase();

  const multipliers = {
    // US Tech Hubs (High COL)
    'san francisco': 1.45,
    'sf': 1.45,
    'bay area': 1.45,
    'new york': 1.35,
    'nyc': 1.35,
    'manhattan': 1.35,
    'seattle': 1.25,
    'los angeles': 1.20,
    'la': 1.20,
    'boston': 1.20,
    'washington dc': 1.15,
    'dc': 1.15,
    'san diego': 1.15,
    'denver': 1.10,
    'austin': 1.10,
    'chicago': 1.05,

    // US (Medium COL)
    'atlanta': 1.00,
    'dallas': 1.00,
    'houston': 0.98,
    'phoenix': 0.95,
    'philadelphia': 1.05,
    'portland': 1.08,
    'miami': 1.02,
    'minneapolis': 1.00,
    'detroit': 0.92,
    'raleigh': 0.98,
    'charlotte': 0.95,
    'salt lake city': 0.95,

    // US (Lower COL)
    'remote': 1.00,
    'indianapolis': 0.90,
    'columbus': 0.90,
    'nashville': 0.95,
    'pittsburgh': 0.88,
    'cleveland': 0.85,
    'kansas city': 0.88,
    'st louis': 0.88,
    'tampa': 0.92,
    'orlando': 0.90,

    // International
    'london': 1.15,
    'uk': 0.95,
    'toronto': 0.90,
    'vancouver': 0.95,
    'canada': 0.85,
    'berlin': 0.80,
    'germany': 0.80,
    'amsterdam': 0.85,
    'dublin': 0.90,
    'singapore': 0.95,
    'sydney': 0.90,
    'australia': 0.85,
    'india': 0.30,
    'bangalore': 0.35,
    'poland': 0.45,
    'ukraine': 0.35,
    'brazil': 0.35
  };

  // Check for matches
  for (const [key, multiplier] of Object.entries(multipliers)) {
    if (loc.includes(key)) {
      return multiplier;
    }
  }

  // Default to US national average
  return 1.0;
}

// Calculate confidence score based on data quality
function calculateConfidence(normalizedTitle, company, location) {
  let confidence = 50; // Base confidence

  // Higher confidence for recognized job titles
  if (normalizedTitle !== 'default') {
    confidence += 25;
  }

  // Higher confidence for known locations
  const knownLocations = ['san francisco', 'new york', 'seattle', 'austin', 'boston', 'denver', 'remote'];
  if (knownLocations.some(loc => location.toLowerCase().includes(loc))) {
    confidence += 15;
  }

  // Cap at 90% since we're using estimates
  return Math.min(confidence, 90);
}

// Initialize extension on install
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    chrome.storage.sync.set({ settings: getDefaultSettings() });
    console.log('Salary Transparency Overlay installed successfully!');
  }
});
