# Privacy Policy

**Last updated: January 2026**

## Overview

Salary Transparency Overlay ("the Extension") is committed to protecting your privacy. This policy explains what data we collect (or don't collect) and how we handle it.

## Data Collection

### What We DON'T Collect
- ❌ Your browsing history
- ❌ Job listings you view
- ❌ Personal information
- ❌ Search queries
- ❌ Any data sent to external servers

### What We DO Store (Locally Only)
- ✅ Your extension settings (enabled/disabled, display preferences)
- ✅ Temporary salary data cache (cleared when you close Chrome)

All data is stored locally on your device using Chrome's built-in storage APIs (`chrome.storage.sync` for settings, `chrome.storage.session` for temporary cache).

## Permissions Explained

| Permission | Why We Need It |
|------------|----------------|
| `storage` | Save your settings locally |
| `activeTab` | Access the current job listing page to display salary overlays |
| `host_permissions` (linkedin.com, indeed.com) | Inject content scripts to read job data and display overlays |

## Third-Party Services

This extension does **NOT**:
- Send any data to third-party servers
- Use analytics or tracking services
- Connect to external APIs for salary data

All salary estimates are calculated locally using built-in data tables.

## Data Security

- All processing happens locally in your browser
- No data leaves your device
- Settings sync via your Google account (if Chrome sync is enabled)

## Children's Privacy

This extension is not directed at children under 13 and does not knowingly collect personal information from children.

## Changes to This Policy

We may update this privacy policy from time to time. Changes will be posted in this file with an updated "Last updated" date.

## Contact

If you have questions about this privacy policy, please open an issue on our GitHub repository.

---

**Summary:** We don't collect your data. Period. Everything happens locally on your device.
