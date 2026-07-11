# Prompts.md — AI Debugging Sessions

## Session 1: Project Architecture & Setup

**Prompt Used:**
"Architect a Netflix-lite media discovery SPA consuming the TMDB REST API with the following requirements: Popular movies grid, search with debouncing, infinite scroll via IntersectionObserver, favorites with localStorage persistence, and AI mood matcher via Gemini API."

**What I Learned:**
- Used Vite + Vanilla JS to focus on raw browser APIs without framework abstractions.
- Hash-based routing (`#/`, `#/favorites`, `#/mood`) avoids server-side config requirements for static hosting.
- The `IntersectionObserver` API with a sentinel `<div>` is more reliable than scroll position calculations for infinite scroll.

## Session 2: Debounce Implementation

**Prompt Used:**
"Explain how debouncing works for search inputs and how to implement it as a reusable utility function."

**What I Learned:**
- Debouncing wraps a function and delays its execution until after a specified timeout (500ms).
- Each new invocation clears the previous timeout, ensuring only the final call executes.
- This reduces unnecessary API calls from 6+ (per keystroke) to 1 (after user stops typing).

## Session 3: IntersectionObserver for Infinite Scroll

**Prompt Used:**
"How do I implement infinite scroll without heavy dependencies using the native IntersectionObserver API?"

**What I Learned:**
- Attach an invisible sentinel `<div>` at the bottom of the content grid.
- The `IntersectionObserver` fires a callback when the sentinel enters the viewport.
- Using `rootMargin: '300px'` pre-fetches content before the user reaches the absolute bottom.
- Must disconnect the observer when `page >= total_pages` to prevent unnecessary API calls.

## Session 4: localStorage Persistence for Favorites

**Prompt Used:**
"How do I persist favorite movies across page reloads using localStorage?"

**What I Learned:**
- Store only essential movie fields (id, title, poster_path, release_date, vote_average, overview) to minimize storage footprint.
- Use `JSON.parse()` / `JSON.stringify()` for serialization.
- Always wrap localStorage calls in try/catch for quota errors or privacy mode.

## Session 5: Gemini API Integration

**Prompt Used:**
"How do I send a prompt to the Google Gemini API and get a plaintext movie title response?"

**What I Learned:**
- The Gemini REST API accepts a POST request with `contents[].parts[].text` for the prompt.
- Set `maxOutputTokens: 50` and clear instructions to get just the movie title.
- Sanitize the response (remove quotes, periods) before passing to TMDB search.
- The handoff pattern: AI response → sanitize → TMDB search → render results.

## Session 6: CSS Design System

**Prompt Used:**
"Help me debug why glassmorphism cards don't render properly and suggest a Netflix-inspired dark color palette."

**What I Learned:**
- `backdrop-filter: blur()` requires a semi-transparent background and proper stacking context.
- CSS custom properties provide a centralized design token system.
- `auto-fill` with `minmax()` in CSS Grid creates responsive layouts without media queries.
- Staggered `animation-delay` on cards creates a waterfall entry effect.
