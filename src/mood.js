
// mood matcher - uses gemini to suggest a movie based on how youre feeling
// then searches tmdb for it

import { searchMovies } from './api.js';
import { renderMovies, showToast } from './ui.js';
import { destroyInfiniteScroll } from './scroll.js';

export function initMoodMatcher() {
  let btn = document.getElementById('mood-submit');
  let input = document.getElementById('mood-input');
  if (!btn || !input) return;

  btn.addEventListener('click', () => {
    let val = input.value.trim();
    if (val) onMoodSubmit(val);
  });

  // ctrl+enter shortcut
  input.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      let val = input.value.trim();
      if (val) onMoodSubmit(val);
    }
  });
}

async function onMoodSubmit(mood) {
  let loadingEl = document.getElementById('mood-loading');
  let resultEl = document.getElementById('mood-result');
  let errorEl = document.getElementById('mood-error');
  let btn = document.getElementById('mood-submit');
  let grid = document.getElementById('movie-grid');

  loadingEl.style.display = 'flex';
  resultEl.style.display = 'none';
  errorEl.style.display = 'none';
  btn.disabled = true;
  grid.innerHTML = '';
  destroyInfiniteScroll();

  try {
    let title = await askGeminiForMovie(mood);

    if (!title) {
      throw new Error('AI could not suggest a movie. Try describing your mood differently.');
    }

    resultEl.innerHTML = '<p style="color: var(--text-secondary); font-size: var(--font-size-sm); margin-bottom: 0.5rem;">🤖 AI suggests: <strong style="color: var(--text-primary);">"' + esc(title) + '"</strong></p>';
    resultEl.style.display = 'block';

    // search tmdb for whatever the ai suggested
    let data = await searchMovies(title, 1);

    if (data.results && data.results.length > 0) {
      renderMovies(data.results, false);
      showToast('🎭 Found movies matching your mood!');
    } else {
      resultEl.innerHTML += '<p style="color: var(--text-muted); font-size: var(--font-size-sm);">No results for "' + esc(title) + '". Try different mood!</p>';
    }
  } catch (err) {
    console.error('mood error:', err);
    errorEl.textContent = '⚠️ ' + err.message;
    errorEl.style.display = 'block';
  }

  loadingEl.style.display = 'none';
  btn.disabled = false;
}

// tries multiple gemini models in case one is down or rate limited
// if everything fails, falls back to a hardcoded list of suggestions
async function askGeminiForMovie(mood) {
  let apiKey = import.meta.env.VITE_GEMINI_KEY;

  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    throw new Error('Gemini API key not set. Add VITE_GEMINI_KEY to your .env file');
  }

  let prompt = 'Based on this mood or feeling, suggest ONE movie that would be a perfect match. The user says: "' + mood + '". Return ONLY the movie title, nothing else. No quotes, no explanation.';

  // try these in order, some might be rate limited
  let models = [
    'gemini-2.0-flash',
    'gemini-2.5-flash',
    'gemini-2.0-flash-lite',
    'gemini-1.5-flash',
  ];

  let lastErr = null;
  let attempts = 0;

  for (let i = 0; i < models.length; i++) {
    let model = models[i];

    // try each model up to 2 times
    for (let retry = 0; retry < 2; retry++) {
      attempts++;
      if (attempts > 1) await sleep(800); // dont spam the api

      try {
        console.log('trying ' + model + ' (attempt ' + attempts + ')...');

        let resp = await fetch(
          'https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent?key=' + apiKey,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: {
                temperature: 0.9,
                maxOutputTokens: 100,
                topP: 0.95,
              },
            }),
          }
        );

        if (resp.status === 429) {
          console.warn(model + ' is rate limited, trying next...');
          lastErr = new Error(model + ' rate limited');
          break; // no point retrying this model
        }

        if (!resp.ok) {
          let errBody = await resp.json().catch(() => ({}));
          let msg = errBody.error?.message || resp.statusText;

          // if its a quota thing, skip to next model
          if (msg.includes('quota') || msg.includes('rate')) {
            console.warn(model + ' quota issue: ' + msg);
            lastErr = new Error(msg);
            break;
          }
          throw new Error('Gemini error: ' + msg);
        }

        let data = await resp.json();
        let candidate = data.candidates && data.candidates[0];
        let reason = candidate ? candidate.finishReason : 'unknown';

        // safety filter blocked it
        if (reason === 'SAFETY' || reason === 'BLOCKED') {
          console.warn(model + ' blocked by safety filter, retrying...');
          lastErr = new Error('blocked by safety filter');
          continue;
        }

        // try to get the actual text
        let text = '';
        if (candidate && candidate.content && candidate.content.parts) {
          text = candidate.content.parts[0].text || '';
        }
        text = text.trim();

        if (!text) {
          console.warn(model + ' gave empty response, retrying...');
          lastErr = new Error('empty response');
          continue;
        }

        // clean up - remove quotes, periods etc
        let cleaned = text.replace(/["""''.]/g, '').trim();
        console.log('got suggestion: ' + cleaned);
        return cleaned;

      } catch (err) {
        lastErr = err;
        console.warn(model + ' failed:', err.message);
        // if its a config error dont bother trying other models
        if (err.message.includes('not set')) throw err;
      }
    }
  }

  // none of the api models worked, use our backup list
  console.warn('all models failed, using local fallback');
  let fallback = pickFallbackMovie(mood);
  if (fallback) return fallback;

  throw new Error('Couldnt get a suggestion right now. Try again in a bit.');
}

// backup movie suggestions when the api is being flaky
function pickFallbackMovie(mood) {
  let m = mood.toLowerCase();

  // i just picked popular movies for each vibe
  let vibes = [
    { words: ['happy', 'joy', 'fun', 'cheerful', 'upbeat', 'light'], picks: ['The Grand Budapest Hotel', 'Paddington 2', "Singin' in the Rain", "Ferris Bueller's Day Off"] },
    { words: ['sad', 'cry', 'emotional', 'heartbreak', 'lonely'], picks: ['Eternal Sunshine of the Spotless Mind', 'Up', 'The Pursuit of Happyness', 'A Star Is Born'] },
    { words: ['scared', 'horror', 'creepy', 'spooky', 'terrify'], picks: ['Get Out', 'The Conjuring', 'A Quiet Place', 'Hereditary'] },
    { words: ['adventure', 'exciting', 'thrill', 'action', 'adrenaline'], picks: ['Indiana Jones and the Raiders of the Lost Ark', 'Mad Max: Fury Road', 'The Dark Knight', 'Mission: Impossible - Fallout'] },
    { words: ['romantic', 'love', 'date', 'couple', 'sweet'], picks: ['La La Land', 'Pride and Prejudice', 'When Harry Met Sally', 'The Notebook'] },
    { words: ['think', 'mind', 'intellect', 'smart', 'philosophical'], picks: ['Inception', 'The Matrix', 'Interstellar', 'Arrival'] },
    { words: ['laugh', 'comedy', 'funny', 'hilarious', 'humor'], picks: ['Superbad', 'The Hangover', 'Bridesmaids', 'Monty Python and the Holy Grail'] },
    { words: ['relax', 'calm', 'peaceful', 'chill', 'cozy'], picks: ['My Neighbor Totoro', 'Amélie', 'The Secret Life of Walter Mitty', 'Chef'] },
    { words: ['inspire', 'motivat', 'uplift', 'empower'], picks: ['Rocky', 'The Shawshank Redemption', 'Hidden Figures', 'Whiplash'] },
    { words: ['mystery', 'suspense', 'detective', 'puzzle', 'twist'], picks: ['Knives Out', 'Gone Girl', 'Se7en', 'Prisoners'] },
    { words: ['fantasy', 'magic', 'wonder', 'fairy', 'enchant'], picks: ['The Lord of the Rings: The Fellowship of the Ring', "Harry Potter and the Sorcerer's Stone", "Pan's Labyrinth", 'Spirited Away'] },
    { words: ['sci-fi', 'space', 'future', 'robot', 'alien'], picks: ['Blade Runner 2049', 'Ex Machina', 'Alien', 'The Martian'] },
    { words: ['nostalgic', 'classic', 'old', 'retro', 'vintage'], picks: ['Casablanca', "Breakfast at Tiffany's", 'The Wizard of Oz', 'Roman Holiday'] },
    { words: ['dark', 'gritty', 'intense', 'brutal', 'raw'], picks: ['No Country for Old Men', 'Fight Club', 'Taxi Driver', 'There Will Be Blood'] },
    { words: ['family', 'kids', 'children', 'wholesome'], picks: ['Coco', 'Finding Nemo', 'The Incredibles', 'Inside Out'] },
  ];

  // see which vibes match
  let matched = vibes.filter(v => v.words.some(w => m.includes(w)));

  if (matched.length > 0) {
    let pick = matched[Math.floor(Math.random() * matched.length)];
    return pick.picks[Math.floor(Math.random() * pick.picks.length)];
  }

  // generic fallback
  let defaults = ['The Shawshank Redemption', 'Forrest Gump', 'The Princess Bride', 'Back to the Future', 'Spirited Away'];
  return defaults[Math.floor(Math.random() * defaults.length)];
}

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

function esc(str) {
  if (!str) return '';
  let d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}
