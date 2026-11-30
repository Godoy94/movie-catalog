import { environment } from '../../environments/environment';

export function getTmdbApiKey(): string {
  return environment.tmdbApiKey.trim();
}

export function isDemoMode(): boolean {
  return getTmdbApiKey().length === 0;
}
