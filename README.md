# 🎬 Cine-Stream — Media Explorer

A premium Netflix-inspired media discovery Single Page Application (SPA) built with **Vanilla JavaScript** and **Vite**, consuming the **TMDB REST API**.

![Status](https://img.shields.io/badge/status-active-brightgreen)
![JS](https://img.shields.io/badge/JavaScript-ES6+-yellow)
![Vite](https://img.shields.io/badge/Vite-5+-purple)

---

## ✨ Features

### Phase 1 — Core
- 🎥 **Popular Movies Grid** — Browse trending movies in a responsive CSS Grid
- 🔍 **Search** — Find any movie using the TMDB Search API
- 🎨 **Premium UI** — Netflix-inspired dark theme with glassmorphism and micro-animations

### Phase 2 — Performance
- ♾️ **Infinite Scroll** — Automatic pagination using `IntersectionObserver`
- ⏱️ **Debounced Search** — 500ms delay prevents excessive API calls
- ❤️ **Favorites** — Save movies to favorites with `localStorage` persistence
- 🔀 **SPA Routing** — Hash-based routing (`#/`, `#/favorites`, `#/mood`)

### Phase 3 — AI & Optimization
- 🖼️ **Lazy Loading** — Images load only when they enter the viewport
- 🎭 **AI Mood Matcher** — Describe your mood, and Gemini AI suggests the perfect movie

---

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (v18+)
- A free [TMDB API Key](https://developer.themoviedb.org/)
- (Optional) A [Google Gemini API Key](https://makersuite.google.com/app/apikey) for the Mood Matcher

### Installation

```bash
# Clone the repository
git clone <your-repo-url>
cd cine-stream

# Install dependencies
npm install

# Configure environment variables
cp .env.example .env
# Edit .env and paste your API keys
```

### Environment Variables

| Variable | Description | Required |
|---|---|---|
| `VITE_TMDB_KEY` | TMDB v4 Read Access Token (Bearer token) | ✅ |
| `VITE_GEMINI_KEY` | Google Gemini API Key | Optional (for AI Mood Matcher) |

### Development

```bash
npm run dev
```

The app will open at `http://localhost:3000`.

### Production Build

```bash
npm run build
npm run preview
```

---

## 🏗️ Architecture

```
src/
├── main.js        # Entry point, SPA router, app initialization
├── api.js         # TMDB API service layer (fetch, search, image URLs)
├── ui.js          # DOM rendering engine (cards, skeletons, toasts)
├── search.js      # Debounced search module
├── scroll.js      # IntersectionObserver infinite scroll controller
├── favorites.js   # localStorage CRUD for favorites
├── mood.js        # Gemini AI mood matcher integration
└── style.css      # Complete design system
```

### Key Technical Decisions

| Decision | Rationale |
|---|---|
| Vanilla JS | Focus on raw browser APIs (IntersectionObserver, localStorage, DOM) |
| Hash Routing | No server config needed, works on static hosts |
| CSS Grid auto-fill | Responsive without media queries for the grid itself |
| Sentinel div pattern | Industry-standard IntersectionObserver approach |
| Debounce utility | Reusable, zero-dependency |

---

## 🌐 Deployment (Vercel)

1. Push your code to GitHub
2. Import the repo on [Vercel](https://vercel.com)
3. Add environment variables in **Settings → Environment Variables**:
   - `VITE_TMDB_KEY` = your TMDB token
   - `VITE_GEMINI_KEY` = your Gemini key (optional)
4. Deploy!

---

## 📝 License

MIT
