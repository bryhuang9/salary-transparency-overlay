// Popup script for Salary Transparency Overlay

document.addEventListener('DOMContentLoaded', async () => {
  // DOM Elements
  const enableToggle = document.getElementById('enableToggle');
  const showOverlay = document.getElementById('showOverlay');
  const currency = document.getElementById('currency');
  const statusBar = document.getElementById('statusBar');
  const statusText = statusBar.querySelector('.status-text');
  const popupContainer = document.querySelector('.popup-container');

  // Load current settings
  const settings = await loadSettings();
  applySettingsToUI(settings);

  // Check current tab status
  await updatePageStatus();

  // Event Listeners
  enableToggle.addEventListener('change', async (e) => {
    const enabled = e.target.checked;
    await updateSetting('enabled', enabled);
    updateUIState(enabled);
    
    // Notify content script
    notifyContentScript({ type: 'TOGGLE_EXTENSION', enabled });
  });

  showOverlay.addEventListener('change', async (e) => {
    await updateSetting('showOverlay', e.target.checked);
    notifyContentScript({ type: 'SETTINGS_CHANGED' });
  });

  currency.addEventListener('change', async (e) => {
    await updateSetting('currency', e.target.value);
    notifyContentScript({ type: 'SETTINGS_CHANGED' });
  });

  // Footer links
  document.getElementById('feedbackLink').addEventListener('click', (e) => {
    e.preventDefault();
    chrome.tabs.create({ 
      url: 'https://github.com/user/salary-transparency-overlay/issues/new' 
    });
  });

  document.getElementById('aboutLink').addEventListener('click', (e) => {
    e.preventDefault();
    chrome.tabs.create({ 
      url: 'https://github.com/user/salary-transparency-overlay#readme' 
    });
  });

  // Functions
  async function loadSettings() {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage({ type: 'GET_SETTINGS' }, (response) => {
        resolve(response.settings);
      });
    });
  }

  function applySettingsToUI(settings) {
    enableToggle.checked = settings.enabled;
    showOverlay.checked = settings.showOverlay;
    currency.value = settings.currency;
    updateUIState(settings.enabled);
  }

  async function updateSetting(key, value) {
    const settings = await loadSettings();
    settings[key] = value;
    
    return new Promise((resolve) => {
      chrome.runtime.sendMessage({ 
        type: 'SAVE_SETTINGS', 
        settings 
      }, resolve);
    });
  }

  function updateUIState(enabled) {
    if (enabled) {
      popupContainer.classList.remove('disabled');
      statusBar.classList.remove('inactive');
      statusText.textContent = 'Active on this page';
    } else {
      popupContainer.classList.add('disabled');
      statusBar.classList.add('inactive');
      statusText.textContent = 'Extension disabled';
    }
  }

  async function updatePageStatus() {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      const url = tab?.url || '';
      
      const isSupported = url.includes('linkedin.com/jobs');
      
      if (!isSupported) {
        statusBar.classList.add('inactive');
        statusText.textContent = 'Not a supported job site';
      }
    } catch (e) {
      console.error('Error checking page status:', e);
    }
  }

  function notifyContentScript(message) {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, message).catch(() => {
          // Content script might not be loaded on this page
        });
      }
    });
  }
});
