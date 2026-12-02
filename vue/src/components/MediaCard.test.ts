import { fireEvent, render, screen } from '@testing-library/vue';
import { createPinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';
import { createMemoryHistory, createRouter } from 'vue-router';
import type { MediaSummary } from '../catalog/models';
import { routes } from '../router';
import MediaCard from './MediaCard.vue';

const item: MediaSummary = {
  id: 1001,
  mediaType: 'movie',
  title: 'Cidade de Deus',
  overview: 'Rio',
  releaseDate: '2002-01-01',
  voteAverage: 8.6,
  genreIds: [80, 18],
  posterPath: null,
  backdropPath: null,
};

describe('MediaCard', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('mostra título, nota e alterna o favorito', async () => {
    const router = createRouter({ history: createMemoryHistory(), routes });
    render(MediaCard, {
      props: { item },
      global: { plugins: [createPinia(), router] },
    });
    expect(screen.getByText('Cidade de Deus')).toBeTruthy();
    expect(screen.getByText('★ 8,6')).toBeTruthy();
    expect(screen.getByText('2002 · Filme')).toBeTruthy();
    const button = screen.getByRole('button', { name: 'Adicionar aos favoritos' });
    expect(button.getAttribute('aria-pressed')).toBe('false');
    await fireEvent.click(button);
    expect(screen.getByRole('button', { name: 'Remover dos favoritos' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('link', { name: 'Ver detalhes de Cidade de Deus' }).getAttribute('href')).toBe('/titulo/movie/1001');
  });
});
