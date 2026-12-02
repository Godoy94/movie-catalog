import { fireEvent, render, screen } from '@testing-library/vue';
import { createPinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createMemoryHistory, createRouter } from 'vue-router';
import App from '../App.vue';
import { queryCatalog } from '../catalog/catalog';
import { MOCK_CATALOG } from '../catalog/mock-catalog';
import type { BrowseQuery, MediaSummary, PageResult } from '../catalog/models';
import { routes } from '../router';

const api = vi.hoisted(() => ({
  getPage: vi.fn<(options: BrowseQuery) => Promise<PageResult<MediaSummary>>>(),
  getDetails: vi.fn(),
}));

vi.mock('../catalog/api', () => api);

async function renderApp(path = '/') {
  const router = createRouter({ history: createMemoryHistory(), routes });
  await router.push(path);
  await router.isReady();
  return render(App, { global: { plugins: [createPinia(), router] } });
}

describe('home com a rede simulada', () => {
  beforeEach(() => {
    localStorage.clear();
    api.getPage.mockReset();
    api.getDetails.mockReset();
  });

  it('mostra o esqueleto até a primeira página chegar', async () => {
    let resolvePage: (value: PageResult<MediaSummary>) => void = () => {};
    api.getPage.mockReturnValue(
      new Promise((resolve) => {
        resolvePage = resolve;
      }),
    );
    await renderApp();
    expect(await screen.findByText('Carregando catálogo')).toBeTruthy();
    expect(screen.queryByRole('heading', { level: 1, name: 'Cidade de Deus' })).toBeNull();
    resolvePage(queryCatalog(MOCK_CATALOG, { query: '', mediaType: 'all', genreId: null, page: 1 }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Cidade de Deus' })).toBeTruthy();
  });

  it('mostra o erro e, ao tentar de novo, troca a lista', async () => {
    let failSeries = true;
    api.getPage.mockImplementation(async (options) => {
      if (options.mediaType === 'tv' && failSeries) {
        failSeries = false;
        throw new Error('TMDB 500');
      }
      return queryCatalog(MOCK_CATALOG, options);
    });
    await renderApp();
    expect(await screen.findByRole('heading', { level: 1, name: 'Cidade de Deus' })).toBeTruthy();
    await fireEvent.click(screen.getByRole('button', { name: 'Séries' }));
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.getByText('Não foi possível carregar o catálogo.')).toBeTruthy();

    await fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Round 6' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Ver detalhes de Cidade de Deus' })).toBeNull();
    expect(api.getPage).toHaveBeenLastCalledWith(expect.objectContaining({ mediaType: 'tv', page: 1 }));
  });
});
