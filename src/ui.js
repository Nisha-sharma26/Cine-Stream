
// all the UI rendering - cards, skeletons, toasts, modal etc

import { getPosterUrl, fetchMovieDetails, fetchMovieVideos } from './api.js';
import { isFavorite, toggleFavorite } from './favorites.js';

// builds a single movie card
export function createMovieCard(movie, idx = 0) {
  let card = document.createElement('div');
  card.className = 'movie-card';
  card.dataset.movieId = movie.id;
  card.style.animationDelay = Math.min(idx * 0.05, 0.5) + 's';

  let poster = getPosterUrl(movie.poster_path, 'large');
  let year = movie.release_date ? movie.release_date.split('-')[0] : 'N/A';
  let rating = movie.vote_average ? movie.vote_average.toFixed(1) : 'N/A';
  let ratingCls = getRatingColor(movie.vote_average);
  let isFav = isFavorite(movie.id);

  // yeah this is a big template literal but it works fine
  card.innerHTML = `
    <div class="movie-card__poster-wrap">
      ${poster
        ? '<img class="movie-card__poster" src="' + poster + '" alt="' + esc(movie.title) + '" loading="lazy" />'
        : '<div class="movie-card__poster-fallback"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18"></rect><line x1="7" y1="2" x2="7" y2="22"></line><line x1="17" y1="2" x2="17" y2="22"></line><line x1="2" y1="12" x2="22" y2="12"></line><line x1="2" y1="7" x2="7" y2="7"></line><line x1="2" y1="17" x2="7" y2="17"></line><line x1="17" y1="7" x2="22" y2="7"></line><line x1="17" y1="17" x2="22" y2="17"></line></svg><span>No Poster</span></div>'
      }
      <div class="movie-card__overlay">
        <p class="movie-card__overview">${esc(movie.overview || 'No overview available.')}</p>
      </div>
      <div class="movie-card__rating ${ratingCls}">
        <span class="movie-card__rating-star">★</span>
        <span>${rating}</span>
      </div>
      <button class="movie-card__fav ${isFav ? 'active' : ''}" aria-label="Toggle favorite" data-movie-id="${movie.id}">
        <svg viewBox="0 0 24 24" fill="${isFav ? 'white' : 'none'}" stroke="currentColor" stroke-width="2">
          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
        </svg>
      </button>
    </div>
    <div class="movie-card__info">
      <h3 class="movie-card__title">${esc(movie.title)}</h3>
      <div class="movie-card__meta">
        <span class="movie-card__year">${year}</span>
        <span class="movie-card__rating-small">
          <span class="star">★</span> ${rating}
        </span>
      </div>
    </div>
  `;

  // fav button click
  let favBtn = card.querySelector('.movie-card__fav');
  favBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    onFavClick(favBtn, movie);
  });

  // click card -> open modal
  card.addEventListener('click', () => openMovieModal(movie));

  return card;
}

function onFavClick(btn, movie) {
  let nowFav = toggleFavorite(movie);

  btn.classList.toggle('active', nowFav);
  btn.querySelector('svg').setAttribute('fill', nowFav ? 'white' : 'none');

  // lil pop animation
  btn.classList.remove('pop');
  void btn.offsetWidth; // reflow trick
  btn.classList.add('pop');

  updateFavoritesBadge();
  showToast(nowFav
    ? '❤️ Added "' + movie.title + '" to favorites'
    : '💔 Removed "' + movie.title + '" from favorites'
  );
}

// put movie cards in the grid
export function renderMovies(movies, append = false) {
  let grid = document.getElementById('movie-grid');
  let emptyEl = document.getElementById('empty-state');
  let favEmpty = document.getElementById('favorites-empty');

  if (!append) grid.innerHTML = '';

  emptyEl.style.display = 'none';
  favEmpty.style.display = 'none';

  if (movies.length === 0 && !append) {
    emptyEl.style.display = 'flex';
    return;
  }

  let start = append ? grid.children.length : 0;
  movies.forEach((m, i) => {
    grid.appendChild(createMovieCard(m, start + i));
  });
}

// placeholder loading cards
export function renderSkeletons(count = 20) {
  let grid = document.getElementById('movie-grid');
  grid.innerHTML = '';

  for (let i = 0; i < count; i++) {
    let skel = document.createElement('div');
    skel.className = 'skeleton-card';
    skel.style.animationDelay = (i * 0.05) + 's';
    skel.innerHTML = `
      <div class="skeleton-card__poster"></div>
      <div class="skeleton-card__info">
        <div class="skeleton-card__line"></div>
        <div class="skeleton-card__line skeleton-card__line--short"></div>
      </div>
    `;
    grid.appendChild(skel);
  }
}

export function showSpinner(show) {
  document.getElementById('loading-spinner').style.display = show ? 'flex' : 'none';
}

// toast notification - shows briefly then fades out
export function showToast(msg, duration = 3000) {
  let container = document.getElementById('toast-container');
  let toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = msg;
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('removing');
    toast.addEventListener('animationend', () => toast.remove());
  }, duration);
}

// update the little red badge on favorites link
export function updateFavoritesBadge() {
  let badge = document.getElementById('favorites-badge');
  let favs = JSON.parse(localStorage.getItem('cinestream_favorites') || '[]');

  if (favs.length > 0) {
    badge.style.display = 'inline-block';
    badge.textContent = favs.length;
  } else {
    badge.style.display = 'none';
  }
}

function getRatingColor(rating) {
  if (!rating) return '';
  if (rating >= 7) return 'movie-card__rating--high';
  if (rating >= 5) return 'movie-card__rating--mid';
  return 'movie-card__rating--low';
}

// prevent xss - quick and dirty way
function esc(str) {
  if (!str) return '';
  let d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}


/* -------- Movie Detail Modal -------- */

async function openMovieModal(movie) {
  let modal = document.getElementById('movie-modal');
  let backdrop = document.getElementById('modal-backdrop');
  let posterWrap = document.getElementById('modal-poster-wrap');
  let titleEl = document.getElementById('modal-title');
  let metaEl = document.getElementById('modal-meta');
  let overviewEl = document.getElementById('modal-overview');
  let actionsEl = document.getElementById('modal-actions');
  let trailerSection = document.getElementById('modal-trailer');
  let trailerWrap = document.getElementById('modal-trailer-wrap');

  // blurred background image
  let bgUrl = movie.backdrop_path
    ? 'https://image.tmdb.org/t/p/original' + movie.backdrop_path
    : '';
  backdrop.style.backgroundImage = bgUrl ? 'url(' + bgUrl + ')' : 'none';

  // poster
  let posterUrl = getPosterUrl(movie.poster_path, 'large');
  if (posterUrl) {
    posterWrap.innerHTML = '<img src="' + posterUrl + '" alt="' + esc(movie.title) + '" class="modal__poster" />';
  } else {
    posterWrap.innerHTML = '<div class="movie-card__poster-fallback" style="width:100%;height:100%;border-radius:12px;"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18"></rect></svg><span>No Poster</span></div>';
  }

  let year = movie.release_date ? movie.release_date.split('-')[0] : 'N/A';
  let rating = movie.vote_average ? movie.vote_average.toFixed(1) : 'N/A';

  titleEl.textContent = movie.title;
  metaEl.innerHTML = '<span class="modal__meta-item">📅 ' + year + '</span>'
    + '<span class="modal__meta-item">⭐ ' + rating + '/10</span>'
    + (movie.runtime ? '<span class="modal__meta-item">⏱️ ' + movie.runtime + ' min</span>' : '');
  overviewEl.textContent = movie.overview || 'No overview available.';

  // buttons
  let favOn = isFavorite(movie.id);
  actionsEl.innerHTML = `
    <button class="modal__btn modal__btn--play" id="modal-play-btn">
      <svg viewBox="0 0 24 24" fill="white" stroke="none"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>
      <span>Play Trailer</span>
    </button>
    <button class="modal__btn modal__btn--fav ${favOn ? 'active' : ''}" id="modal-fav-btn">
      <svg viewBox="0 0 24 24" fill="${favOn ? 'white' : 'none'}" stroke="currentColor" stroke-width="2">
        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
      </svg>
      <span>${favOn ? 'In Favorites' : 'Add to Favorites'}</span>
    </button>
  `;

  trailerSection.style.display = 'none';
  trailerWrap.innerHTML = '';

  // show it
  modal.style.display = 'flex';
  document.body.style.overflow = 'hidden';
  requestAnimationFrame(() => modal.classList.add('open'));

  // wire up fav button in modal
  let modalFavBtn = document.getElementById('modal-fav-btn');
  modalFavBtn.addEventListener('click', () => {
    let isNow = toggleFavorite(movie);
    modalFavBtn.classList.toggle('active', isNow);
    modalFavBtn.querySelector('svg').setAttribute('fill', isNow ? 'white' : 'none');
    modalFavBtn.querySelector('span').textContent = isNow ? 'In Favorites' : 'Add to Favorites';
    updateFavoritesBadge();
    showToast(isNow
      ? '❤️ Added "' + movie.title + '" to favorites'
      : '💔 Removed "' + movie.title + '" from favorites'
    );

    // also update the card in the grid if its there
    let gridFav = document.querySelector('.movie-card[data-movie-id="' + movie.id + '"] .movie-card__fav');
    if (gridFav) {
      gridFav.classList.toggle('active', isNow);
      gridFav.querySelector('svg').setAttribute('fill', isNow ? 'white' : 'none');
    }
  });

  // trailer button
  let playBtn = document.getElementById('modal-play-btn');
  playBtn.addEventListener('click', async () => {
    playBtn.disabled = true;
    playBtn.querySelector('span').textContent = 'Loading...';

    try {
      let vids = await fetchMovieVideos(movie.id);

      // find a youtube trailer, or at least any youtube video
      let trailer = vids.results.find(v => v.site === 'YouTube' && (v.type === 'Trailer' || v.type === 'Teaser'));
      if (!trailer) trailer = vids.results.find(v => v.site === 'YouTube');

      if (trailer) {
        trailerWrap.innerHTML = '<iframe src="https://www.youtube.com/embed/' + trailer.key + '?autoplay=1&rel=0" title="' + esc(trailer.name) + '" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>';
        trailerSection.style.display = 'block';
        trailerSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else {
        showToast('😔 No trailer available for this movie.');
      }
    } catch (e) {
      console.error('trailer error:', e);
      showToast('⚠️ Could not load trailer.');
    }

    playBtn.disabled = false;
    playBtn.querySelector('span').textContent = 'Play Trailer';
  });
}

function closeModal() {
  let modal = document.getElementById('movie-modal');
  let trailerWrap = document.getElementById('modal-trailer-wrap');

  modal.classList.remove('open');
  document.body.style.overflow = '';
  trailerWrap.innerHTML = ''; // kills any playing video

  setTimeout(() => { modal.style.display = 'none'; }, 350);
}

// call once at startup to hook up close handlers
export function initModal() {
  let modal = document.getElementById('movie-modal');
  let closeBtn = document.getElementById('modal-close');

  closeBtn.addEventListener('click', closeModal);

  // click outside
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  // esc key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.style.display !== 'none') {
      closeModal();
    }
  });
}
