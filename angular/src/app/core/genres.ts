import type { Genre } from './models';

export const GENRES: readonly Genre[] = [
  { id: 28, name: 'Ação' },
  { id: 12, name: 'Aventura' },
  { id: 16, name: 'Animação' },
  { id: 35, name: 'Comédia' },
  { id: 80, name: 'Crime' },
  { id: 18, name: 'Drama' },
  { id: 36, name: 'História' },
  { id: 10751, name: 'Família' },
  { id: 14, name: 'Fantasia' },
  { id: 27, name: 'Terror' },
  { id: 9648, name: 'Mistério' },
  { id: 10749, name: 'Romance' },
  { id: 878, name: 'Ficção científica' },
  { id: 53, name: 'Suspense' },
  { id: 10759, name: 'Ação e aventura' },
  { id: 10765, name: 'Ficção e fantasia' },
];

export function genreName(id: number): string {
  return GENRES.find((genre) => genre.id === id)?.name ?? 'Outros';
}
