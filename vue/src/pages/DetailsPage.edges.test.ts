import { fireEvent, render, screen } from '@testing-library/vue';
import { createPinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createMemoryHistory, createRouter } from 'vue-router';
import App from '../App.vue';
import { findDetails } from '../catalog/catalog';
import { MOCK_CATALOG } from '../catalog/mock-catalog';
import type { MediaDetails, MediaType } from '../catalog/models';
import { routes } from '../router';

const api = vi.hoisted(() => ({
  getPage: vi.fn(),
  getDetails: vi.fn<(mediaType: MediaType, id: number) => Promise<MediaDetails>>(),
}));

vi.mock('../catalog/api', () => api);

const base = findDetails(MOCK_CATALOG, 'movie', 1001);

async function renderApp(path: string) {
  const router = createRouter({ history: createMemoryHistory(), routes });
  await router.push(path);
  await router.isReady();
  return render(App, { global: { plugins: [createPinia(), router] } });
}

describe('ficha incompleta', () => {
  beforeEach(() => {
    localStorage.clear();
    api.getPage.mockReset();
    api.getDetails.mockReset();
  });

  it('avisa sinopse e elenco indisponíveis', async () => {
    expect(base).toBeTruthy();
    if (!base) return;
    api.getDetails.mockResolvedValue({ ...base, overview: '', cast: [], trailerUrl: null, tagline: '' });
    await renderApp('/titulo/movie/1001');
    expect(await screen.findByText('Sinopse indisponível em português.')).toBeTruthy();
    expect(screen.getByText('Elenco indisponível.')).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Assistir trailer' })).toBeNull();
    expect(screen.queryByText(base.tagline)).toBeNull();
  });

  it('tenta carregar de novo depois da falha', async () => {
    expect(base).toBeTruthy();
    if (!base) return;
    api.getDetails.mockRejectedValueOnce(new Error('TMDB 503'));
    api.getDetails.mockResolvedValueOnce(base);
    await renderApp('/titulo/movie/1001');
    expect(await screen.findByRole('alert')).toBeTruthy();
    await fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Cidade de Deus' })).toBeTruthy();
    expect(screen.getByText('Alexandre Rodrigues')).toBeTruthy();
  });
});
