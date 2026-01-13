# Contributing to Salary Transparency Overlay

Thank you for your interest in contributing! This document provides guidelines for contributing to this project.

## Getting Started

1. **Fork the repository** on GitHub
2. **Clone your fork** locally:
   ```bash
   git clone https://github.com/YOUR-USERNAME/salary-transparency-overlay.git
   cd salary-transparency-overlay
   ```
3. **Create a branch** for your changes:
   ```bash
   git checkout -b feature/your-feature-name
   ```

## Development Setup

1. Open Chrome and go to `chrome://extensions/`
2. Enable **Developer mode**
3. Click **Load unpacked** and select the project folder
4. Make changes and click the refresh icon to reload

## Code Style

- Use 2-space indentation
- Use camelCase for variables and functions
- Use meaningful variable names
- Add comments for complex logic
- Keep functions small and focused

## Submitting Changes

1. **Test your changes** thoroughly on LinkedIn and Indeed
2. **Commit with clear messages**:
   ```bash
   git commit -m "feat: add support for Glassdoor"
   git commit -m "fix: handle missing salary field on Indeed"
   ```
3. **Push to your fork**:
   ```bash
   git push origin feature/your-feature-name
   ```
4. **Open a Pull Request** with:
   - Clear description of changes
   - Screenshots if UI changes
   - Testing steps

## Commit Message Format

Use conventional commits:
- `feat:` New feature
- `fix:` Bug fix
- `docs:` Documentation changes
- `style:` Code style changes (formatting)
- `refactor:` Code refactoring
- `test:` Adding tests
- `chore:` Maintenance tasks

## Adding Support for New Job Sites

1. Add the site URL pattern to `manifest.json` host_permissions
2. Create a new scan function in `content/content.js`
3. Add selectors for job title, company, and location
4. Test thoroughly before submitting

## Reporting Issues

When reporting bugs, please include:
- Browser version
- Extension version
- Steps to reproduce
- Expected vs actual behavior
- Screenshots if applicable

## Feature Requests

Open an issue with:
- Clear description of the feature
- Use case / problem it solves
- Any implementation ideas

## Questions?

Open an issue with the `question` label.

---

Thank you for contributing! 🎉
