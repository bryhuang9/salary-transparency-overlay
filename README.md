# 💰 Salary Transparency Overlay

A Chrome extension that reveals estimated salary ranges on job listings when companies don't disclose them. Works on LinkedIn and Indeed.

![Chrome Web Store](https://img.shields.io/badge/Chrome-Extension-green?logo=googlechrome)
![License](https://img.shields.io/badge/License-MIT-blue)
![Version](https://img.shields.io/badge/Version-1.0.0-orange)

## ✨ Features

- **Automatic Salary Estimation** - Displays estimated salary ranges based on job title, company, and location
- **Multi-Platform Support** - Works on LinkedIn Jobs and Indeed
- **Smart Detection** - Only shows estimates when salary isn't already disclosed
- **Location-Aware** - Adjusts estimates based on cost of living by location
- **Confidence Scoring** - Shows how confident the estimate is
- **Customizable** - Toggle overlays, change position, highlight jobs missing salary info

## 📸 Screenshots

*Screenshots coming soon*

## 🚀 Installation

### From Chrome Web Store (Coming Soon)
1. Visit the Chrome Web Store
2. Search for "Salary Transparency Overlay"
3. Click "Add to Chrome"

### Manual Installation (Developer Mode)
1. Download or clone this repository
   ```bash
   git clone https://github.com/yourusername/salary-transparency-overlay.git
   ```
2. Open Chrome and navigate to `chrome://extensions/`
3. Enable **Developer mode** (toggle in top right)
4. Click **Load unpacked**
5. Select the `salary-transparency-overlay` folder
6. The extension is now installed!

## 📁 Project Structure

```
salary-transparency-overlay/
├── manifest.json           # Extension configuration
├── background/
│   └── background.js       # Service worker for salary data fetching
├── content/
│   ├── content.js          # Content script for DOM manipulation
│   └── content.css         # Overlay styling
├── popup/
│   ├── popup.html          # Extension popup UI
│   ├── popup.css           # Popup styling
│   └── popup.js            # Popup functionality
├── icons/
│   ├── icon16.png          # 16x16 icon
│   ├── icon32.png          # 32x32 icon
│   ├── icon48.png          # 48x48 icon
│   └── icon128.png         # 128x128 icon
├── README.md
├── LICENSE
├── PRIVACY.md
└── .gitignore
```

## 🔧 How It Works

1. **Detection** - The content script scans job listing pages for job cards and details
2. **Extraction** - Extracts job title, company name, and location from the page
3. **Estimation** - Uses a combination of:
   - Job title pattern matching (100+ job categories)
   - Location-based salary multipliers (50+ cities)
   - Industry benchmarks
4. **Display** - Injects a clean, non-intrusive salary badge into the job listing

## 🎯 Supported Sites

| Site | Status | Features |
|------|--------|----------|
| LinkedIn Jobs | ✅ Supported | Job cards, job details panel |
| Indeed | ✅ Supported | Search results, job cards |
| Glassdoor | ✅ Supported | Job listings, job details |
| ZipRecruiter | ✅ Supported | Job cards, job details |
| Wellfound | ✅ Supported | Startup jobs, company pages |

## ⚙️ Configuration

Click the extension icon to access settings:

| Setting | Description |
|---------|-------------|
| **Enable/Disable** | Turn the extension on or off |
| **Show Overlay** | Toggle salary estimate display |
| **Highlight Missing** | Mark jobs that don't disclose salary |
| **Overlay Position** | Inline or tooltip |
| **Currency** | USD, EUR, GBP, CAD, AUD |

## 🔒 Privacy

- **No tracking** - We don't track your browsing activity
- **Local processing** - Salary estimates are calculated locally
- **No data collection** - Your job search history stays on your device
- **Minimal permissions** - Only requests access to job sites

See [PRIVACY.md](PRIVACY.md) for our full privacy policy.

## 🛠️ Development

### Prerequisites
- Google Chrome
- Node.js (optional, for tooling)

### Local Development
1. Clone the repo
2. Make changes to the source files
3. Go to `chrome://extensions/`
4. Click the refresh icon on the extension card
5. Test your changes

### Building Icons
```bash
# If you need to generate icons from an SVG
# Use any icon generator or create manually
```

## 📊 Salary Data Sources

Salary estimates are aggregated from multiple sources:

1. **Levels.fyi Data** - Curated salary data for 50+ top tech companies (Google, Meta, Apple, Amazon, Netflix, Microsoft, Stripe, Airbnb, etc.)
2. **Market Estimates** - Job title pattern matching with 100+ role categories
3. **Location Adjustments** - 50+ city/region cost-of-living multipliers

### Company-Specific Data
For major tech companies, we use real Levels.fyi salary ranges:
- **FAANG+**: Google, Meta, Apple, Amazon, Netflix, Microsoft
- **Top Startups**: Stripe, Airbnb, Uber, Coinbase, OpenAI, Anthropic
- **Enterprise**: Salesforce, Adobe, Oracle, Cisco, VMware
- **Growth**: Databricks, Snowflake, Figma, Notion, Discord

**Note:** Estimates are for informational purposes only and may not reflect actual compensation.

## 🤝 Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Inspired by the salary transparency movement
- Built with modern Chrome Extension Manifest V3

## 📬 Contact

- **Issues**: [GitHub Issues](https://github.com/yourusername/salary-transparency-overlay/issues)
- **Twitter**: [@yourusername](https://twitter.com/yourusername)

---

**Disclaimer:** Salary estimates provided by this extension are approximations based on publicly available market data and should not be considered accurate or guaranteed. Always negotiate based on your own research and qualifications.
