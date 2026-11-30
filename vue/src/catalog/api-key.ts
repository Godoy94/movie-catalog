export function getTmdbApiKey(): string {
  const value = import.meta.env.VITE_TMDB_API_KEY;
  return typeof value === 'string' ? value.trim() : '';
}

export function isDemoMode(): boolean {
  return getTmdbApiKey().length === 0;
}
