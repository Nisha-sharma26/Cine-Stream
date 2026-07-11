
// infinite scrolling with IntersectionObserver
// watches a sentinel div at the bottom and loads more when you scroll near it

import { renderMovies, showSpinner } from './ui.js';

let observer = null;
let loading = false;
let curPage = 1;
let maxPages = 1;
let fetchFn = null;

export function initInfiniteScroll(fn, startPage, totalPgs) {
  destroyInfiniteScroll(); // cleanup old one first

  fetchFn = fn;
  curPage = startPage;
  maxPages = totalPgs;
  loading = false;

  let sentinel = document.getElementById('scroll-sentinel');
  if (!sentinel) return;

  observer = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting && !loading && curPage < maxPages) {
      loadMore();
    }
  }, {
    root: null,
    rootMargin: '300px', // start early so it feels seamless
    threshold: 0,
  });

  observer.observe(sentinel);
}

async function loadMore() {
  if (loading || curPage >= maxPages || !fetchFn) return;

  loading = true;
  showSpinner(true);

  try {
    let next = curPage + 1;
    let data = await fetchFn(next);

    if (data.results && data.results.length > 0) {
      renderMovies(data.results, true); // append mode
      curPage = data.page;
      maxPages = data.total_pages;
    }
  } catch (err) {
    console.error('failed to load next page:', err);
  }

  loading = false;
  showSpinner(false);
}

export function destroyInfiniteScroll() {
  if (observer) {
    observer.disconnect();
    observer = null;
  }
  loading = false;
  curPage = 1;
  maxPages = 1;
  fetchFn = null;
  showSpinner(false);
}

export function updateScrollState(page, total) {
  curPage = page;
  maxPages = total;
}
