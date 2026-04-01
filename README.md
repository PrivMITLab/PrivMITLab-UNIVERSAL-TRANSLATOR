# 🌐 PrivMITLab Universal Translator

> **Build Open. Stay Private.**

A privacy-first, open-source translation platform that supports 28+ languages with zero tracking, analytics, or data collection.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new)
[![License: MIT](https://img.shields.io/badge/License-MIT-violet.svg)](https://opensource.org/licenses/MIT)
[![Privacy First](https://img.shields.io/badge/Privacy-First-green.svg)](#privacy-policy)

---

## ✨ Features

### 🔒 Privacy-First Architecture
- **No Tracking** - Zero analytics, telemetry, or tracking scripts
- **No Data Storage** - Your text is never logged or stored remotely
- **No Cookies** - No advertising networks or third-party cookies
- **Local Storage Only** - History & favorites stored in your browser

### 🌍 28+ Languages Supported
English, Hindi (हिन्दी), Spanish (Español), French (Français), German (Deutsch), Chinese (中文), Japanese (日本語), Russian (Русский), Arabic (العربية), Portuguese (Português), Italian (Italiano), Korean (한국어), Turkish (Türkçe), Bengali (বাংলা), Urdu (اردو), Dutch (Nederlands), Polish (Polski), Vietnamese (Tiếng Việt), Thai (ไทย), Indonesian (Bahasa), Tamil (தமிழ்), Telugu (తెలుగు), Marathi (मराठी), Gujarati (ગુજરાતી), Kannada (ಕನ್ನಡ), Malayalam (മലയാളം), Punjabi (ਪੰਜਾਬੀ)

### ⚡ Key Features
| Feature | Description |
|---------|-------------|
| 🎤 **Voice Input** | Speak to translate using your microphone |
| 📁 **File Upload** | Upload .txt and .md files (up to 500KB) |
| 🔄 **Auto-Detect** | Automatic source language detection |
| 📋 **One-Click Copy** | Copy translations instantly |
| 💾 **Download** | Export translations as .txt files |
| ❤️ **Favorites** | Save frequently used translations |
| 📜 **History** | Access your recent translations |
| 🌐 **Multi-Preview** | See translations in multiple languages at once |
| ⌨️ **Keyboard Shortcuts** | Power user shortcuts for efficiency |

---

## 🚀 API Information & Limits

### Translation Engines
We use multiple free, privacy-respecting APIs with automatic failover:

| Engine | Provider | Daily Limit | Notes |
|--------|----------|-------------|-------|
| **Primary** | MyMemory | 5,000 requests/day | Free, no API key |
| **Fallback** | Google Translate | Unlimited* | Free tier via gtx client |

*Subject to rate limiting

### Usage Limits
| Limit | Value |
|-------|-------|
| Characters per translation | 50,000 |
| File upload size | 500 KB |
| History items | 30 |
| Favorites | 20 |
| Daily API calls (tracked locally) | ~5,000 |

### Rate Limiting
- Translations are chunked (450 chars/chunk) for reliability
- 100ms delay between chunks to prevent rate limiting
- Automatic failover if primary API fails

---

## 🛠️ Tech Stack

- **Framework:** React 18 + TypeScript
- **Build Tool:** Vite 5
- **Styling:** Tailwind CSS 3
- **Deployment:** Vercel / Netlify / Any static host

---

## 📦 Installation

### Prerequisites
- Node.js 18+ 
- npm or yarn

### Quick Start

```bash
# Clone the repository
git clone https://github.com/PrivMITLab/universal-translator.git
cd universal-translator

# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

### Environment Variables
No environment variables required! The app works out of the box with free public APIs.

---

## 🌐 Deployment

### Vercel (Recommended)
1. Push your code to GitHub
2. Import project in [Vercel](https://vercel.com)
3. Click Deploy - that's it!

### Netlify
```bash
npm run build
# Deploy the `dist` folder
```

### Docker
```dockerfile
FROM node:18-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `⌘/Ctrl + Enter` | Translate text |
| `⌘/Ctrl + Shift + S` | Swap languages |
| `Escape` | Close panels |

---

## 🔒 Privacy Policy

### Our Commitment
**Your privacy is our priority.** This translator is designed with privacy as the core principle.

### What We DON'T Do
- ❌ Track your translations
- ❌ Store your text on servers
- ❌ Use analytics or telemetry
- ❌ Set tracking cookies
- ❌ Share data with third parties
- ❌ Log IP addresses

### What We DO
- ✅ Process translations via free, open APIs
- ✅ Store history locally in YOUR browser
- ✅ Respect your privacy completely
- ✅ Open source for transparency

### Third-Party APIs
We use MyMemory and Google Translate APIs. These services process your text to provide translations but we don't control their privacy policies. We recommend not translating sensitive personal information.

---

## 🤝 Contributing

We welcome contributions! Here's how you can help:

### Getting Started
1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

### Contribution Ideas
- 🌍 Add more languages
- 🎨 UI/UX improvements
- 🐛 Bug fixes
- 📝 Documentation
- ⚡ Performance optimizations
- 🔧 New features

### Code Style
- Use TypeScript
- Follow existing patterns
- Write meaningful commit messages
- Test your changes

---

## 📄 License

This project is licensed under the **MIT License** - see the [LICENSE](LICENSE) file for details.

```
MIT License

Copyright (c) 2024 PrivMITLab

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.
```

---

## 🙏 Acknowledgments

- [MyMemory API](https://mymemory.translated.net/) - Free translation API
- [Tailwind CSS](https://tailwindcss.com/) - Utility-first CSS framework
- [Vite](https://vitejs.dev/) - Next generation frontend tooling
- [React](https://react.dev/) - UI library

---

## 📞 Contact

- **GitHub:** [@PrivMITLab](https://github.com/PrivMITLab)
- **Issues:** [Report a bug](https://github.com/PrivMITLab/universal-translator/issues)

---

<p align="center">
  <strong>🔒 Build Open. Stay Private. 🔒</strong>
  <br>
  <sub>Made with ❤️ by PrivMITLab</sub>
</p>
