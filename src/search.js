
// search functionality with debounce
// waits for user to stop typing before hitting the api

import { searchMovies } from './api.js';
import { renderMovies, renderSkeletons } from './ui.js';
import { initInfiniteScroll, destroyInfiniteScroll } from './scroll.js';

let currentQuery = '';

// basic debounce - nothing fancy
export function debounce(fn, delay) {
  let timer = null;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      fn.apply(this, args);
    }, delay);
  };
}

async function doSearch(query) {
  currentQuery = query.trim();

  let titleEl = document.getElementById('section-title');
  let subtitleEl = document.getElementById('section-subtitle');

  if (!currentQuery) {
    // they cleared the search, go back to home
    window.dispatchEvent(new CustomEvent('cinestream:clearsearch'));
    return;
  }

  titleEl.textContent = 'Search: "' + currentQuery + '"';
  subtitleEl.textContent = 'Searching TMDB...';

  renderSkeletons(12);

  try {
    let data = await searchMovies(currentQuery, 1);
    renderMovies(data.results, false);

    let count = data.total_results;
    subtitleEl.textContent = count + ' result' + (count !== 1 ? 's' : '') + ' found';

    if (data.total_pages > 1) {
      initInfiniteScroll(
        (pg) => searchMovies(currentQuery, pg),
        data.page,
        data.total_pages
      );
    } else {
      destroyInfiniteScroll();
    }
  } catch (err) {
    console.error('search failed:', err);
    renderMovies([], false);
    subtitleEl.textContent = 'Error searching. Please try again.';
  }
}

export function initSearch() {
  let input = document.getElementById('search-input');
  let clearBtn = document.getElementById('search-clear');
  if (!input) return;

  // 500ms delay feels right - not too fast, not too slow
  let debouncedSearch = debounce((q) => doSearch(q), 500);

  input.addEventListener('input', (e) => {
    let val = e.target.value;
    clearBtn.style.display = val.length > 0 ? 'flex' : 'none';
    debouncedSearch(val);
  });

  clearBtn.addEventListener('click', () => {
    input.value = '';
    clearBtn.style.display = 'none';
    currentQuery = '';
    window.dispatchEvent(new CustomEvent('cinestream:clearsearch'));
    input.focus();
  });
}

export function getCurrentQuery() {
  return currentQuery;
}

export function clearSearch() {
  let input = document.getElementById('search-input');
  let clearBtn = document.getElementById('search-clear');
  if (input) input.value = '';
  if (clearBtn) clearBtn.style.display = 'none';
  currentQuery = '';
}
