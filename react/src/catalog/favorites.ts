import { useSyncExternalStore } from 'react';
import { hasFavorite, readFavorites, toggleFavoriteList, writeFavorites } from './favorites-core';
import type { MediaSummary, MediaType } from './models';

const listeners = new Set<() => void>();
let snapshot = readFavorites();

function emit(): void {
  listeners.forEach((listener) => listener());
}

export function getFavoriteSnapshot(): readonly MediaSummary[] {
  return snapshot;
}

export function resetFavorites(): void {
  snapshot = readFavorites();
  emit();
}

export function toggleFavorite(item: MediaSummary): void {
  snapshot = toggleFavoriteList(snapshot, item);
  writeFavorites(snapshot);
  emit();
}

export function useFavorites(): readonly MediaSummary[] {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getFavoriteSnapshot,
    getFavoriteSnapshot,
  );
}

export function useIsFavorite(id: number, mediaType: MediaType): boolean {
  return hasFavorite(useFavorites(), id, mediaType);
}
