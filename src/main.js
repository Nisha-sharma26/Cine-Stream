
// entry point - routing, nav, init everything

import './style.css';
import { fetchPopularMovies } from './api.js';
import { renderMovies, renderSkeletons, showToast, updateFavoritesBadge, initModal } from './ui.js';
import { initInfiniteScroll, destroyInfiniteScroll } from './scroll.js';
import { initSearch, clearSearch } from './search.js';
import { getFavorites } from './favorites.js';
import { initMoodMatcher } from './mood.js';

let curRoute = '/';

function getRoute() {
  return window.location.hash.replace('#', '') || '/';
}

function navigate(route) {
  curRoute = route;
  updateNavLinks(route);

  // grab everything
  let hero = document.getElementById('hero-section');
  let header = document.getElementById('section-header');
  let grid = document.getElementById('movie-grid');
  let empty = document.getElementById('empty-state');
  let favEmpty = document.getElementById('favorites-empty');
  let mood = document.getElementById('mood-section');
  let sentinel = document.getElementById('scroll-sentinel');
  let search = document.getElementById('search-container');

  // hide all sections first, then show whats needed
  hero.style.display = 'none';
  header.style.display = 'none';
  grid.style.display = 'none';
  empty.style.display = 'none';
  favEmpty.style.display = 'none';
  mood.style.display = 'none';
  sentinel.style.display = 'none';
  search.style.display = 'none';

  destroyInfiniteScroll();

  if (route === '/') {
    hero.style.display = '';
    header.style.display = '';
    grid.style.display = '';
    sentinel.style.display = '';
    search.style.display = '';
    loadHome();
  } else if (route === '/favorites') {
    header.style.display = '';
    grid.style.display = '';
    loadFavorites();
  } else if (route === '/mood') {
    mood.style.display = '';
    grid.style.display = '';
    loadMood();
  } else {
    // unknown route, go home
    window.location.hash = '#/';
    return;
  }

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function loadHome() {
  let titleEl = document.getElementById('section-title');
  let subEl = document.getElementById('section-subtitle');

  titleEl.textContent = 'Popular Movies';
  subEl.textContent = 'Trending right now';

  clearSearch();
  renderSkeletons(20);

  try {
    let data = await fetchPopularMovies(1);
    renderMovies(data.results, false);

    initInfiniteScroll(
      (pg) => fetchPopularMovies(pg),
      data.page,
      data.total_pages
    );
  } catch (err) {
    console.error('couldnt load movies:', err);
    renderMovies([], false);
    showToast('⚠️ Error loading movies. Check your API key.');
  }
}

function loadFavorites() {
  let titleEl = document.getElementById('section-title');
  let subEl = document.getElementById('section-subtitle');
  let favEmpty = document.getElementById('favorites-empty');

  let favs = getFavorites();

  titleEl.textContent = 'My Favorites';
  subEl.textContent = favs.length + ' movie' + (favs.length !== 1 ? 's' : '') + ' saved';

  if (favs.length === 0) {
    document.getElementById('movie-grid').innerHTML = '';
    favEmpty.style.display = 'flex';
  } else {
    renderMovies(favs, false);
  }
}

function loadMood() {
  document.getElementById('movie-grid').innerHTML = '';
}

function updateNavLinks(route) {
  document.querySelectorAll('.navbar__link').forEach(link => {
    link.classList.toggle('active', link.dataset.route === route);
  });
  document.querySelectorAll('.mobile-nav__link').forEach(link => {
    link.classList.toggle('active', link.dataset.route === route);
  });
}

// navbar gets a shadow when you scroll down
function setupNavScroll() {
  let nav = document.getElementById('navbar');
  let topBtn = document.getElementById('back-to-top');

  window.addEventListener('scroll', () => {
    nav.classList.toggle('scrolled', window.scrollY > 50);
    if (topBtn) topBtn.classList.toggle('visible', window.scrollY > 600);
  });

  if (topBtn) {
    topBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
}

// mobile hamburger menu
function setupMobileNav() {
  let hamburger = document.getElementById('hamburger');
  let overlay = document.getElementById('mobile-nav-overlay');
  if (!hamburger || !overlay) return;

  hamburger.addEventListener('click', () => {
    hamburger.classList.toggle('open');
    overlay.classList.toggle('open');
    document.body.style.overflow = overlay.classList.contains('open') ? 'hidden' : '';
  });

  // close when they tap a link
  overlay.querySelectorAll('.mobile-nav__link').forEach(link => {
    link.addEventListener('click', () => {
      hamburger.classList.remove('open');
      overlay.classList.remove('open');
      document.body.style.overflow = '';
    });
  });
}

function init() {
  initSearch();
  initMoodMatcher();
  initModal();
  setupNavScroll();
  setupMobileNav();
  updateFavoritesBadge();

  // when search gets cleared, reload home
  window.addEventListener('cinestream:clearsearch', () => {
    if (curRoute === '/') loadHome();
  });

  window.addEventListener('hashchange', () => navigate(getRoute()));

  // initial load
  navigate(getRoute());
}

document.addEventListener('DOMContentLoaded', init);
