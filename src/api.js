
// tmdb api stuff
// using v3 api key or v4 bearer token depending on what the user sets

import './style.css';

const API_BASE = 'https://api.themoviedb.org/3';
const IMG_BASE = 'https://image.tmdb.org/t/p';

export const IMG_SIZES = {
  small: IMG_BASE + '/w185',
  medium: IMG_BASE + '/w342',
  large: IMG_BASE + '/w500',
  original: IMG_BASE + '/original',
};

function getApiKey() {
  let key = import.meta.env.VITE_TMDB_KEY;
  if (!key || key === 'your_tmdb_read_access_token_here') {
    console.error('TMDB API key not set! Add it to your .env file as VITE_TMDB_KEY');
    return '';
  }
  return key;
}

// wrapper around fetch for tmdb calls
// handles both api_key (v3) and bearer token (v4) auth
async function tmdbFetch(endpoint, params = {}) {
  let apiKey = getApiKey();
  if (!apiKey) throw new Error('TMDB API key is not configured.');

  let url = new URL(API_BASE + endpoint);

  // tack on any extra params
  Object.keys(params).forEach(k => {
    url.searchParams.set(k, params[k]);
  });

  // v4 tokens start with eyJ (its a jwt), everything else is v3
  let isBearer = apiKey.startsWith('eyJ');
  let options = {
    method: 'GET',
    headers: { accept: 'application/json' },
  };

  if (isBearer) {
    options.headers.Authorization = 'Bearer ' + apiKey;
  } else {
    url.searchParams.set('api_key', apiKey);
  }

  let resp = await fetch(url.toString(), options);

  if (!resp.ok) {
    let body = await resp.json().catch(() => ({}));
    throw new Error(
      'TMDB API Error (' + resp.status + '): ' + (body.status_message || resp.statusText)
    );
  }

  return resp.json();
}

// popular movies - page 1, 2, etc
export async function fetchPopularMovies(page = 1) {
  return tmdbFetch('/movie/popular', {
    language: 'en-US',
    page: String(page),
  });
}

// search by title
export async function searchMovies(query, page = 1) {
  if (!query || query.trim() === '') {
    return { results: [], page: 1, total_pages: 0, total_results: 0 };
  }
  return tmdbFetch('/search/movie', {
    query: query.trim(),
    include_adult: 'false',
    language: 'en-US',
    page: String(page),
  });
}

export async function fetchMovieDetails(movieId) {
  return tmdbFetch('/movie/' + movieId, { language: 'en-US' });
}

// get videos (trailers etc)
export async function fetchMovieVideos(movieId) {
  return tmdbFetch('/movie/' + movieId + '/videos', { language: 'en-US' });
}

export function getPosterUrl(posterPath, size = 'large') {
  if (!posterPath) return null;
  return IMG_SIZES[size] + posterPath;
}
