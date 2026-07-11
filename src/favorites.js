
// favorites - uses localStorage to persist

const STORAGE_KEY = 'cinestream_favorites';

export function getFavorites() {
  try {
    let stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (e) {
    console.error('couldnt read favorites:', e);
    return [];
  }
}

export function saveFavorites(favs) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(favs));
  } catch (e) {
    console.error('couldnt save favorites:', e);
  }
}

export function isFavorite(movieId) {
  let favs = getFavorites();
  return favs.some(m => m.id === movieId);
}

// toggle: returns true if we added it, false if removed
export function toggleFavorite(movie) {
  let favs = getFavorites();
  let idx = favs.findIndex(f => f.id === movie.id);

  if (idx !== -1) {
    // remove it
    favs.splice(idx, 1);
    saveFavorites(favs);
    return false;
  }

  // only store what we need, dont bloat localStorage
  favs.push({
    id: movie.id,
    title: movie.title,
    poster_path: movie.poster_path,
    release_date: movie.release_date,
    vote_average: movie.vote_average,
    overview: movie.overview,
  });
  saveFavorites(favs);
  return true;
}
