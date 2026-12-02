import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { queryCatalog } from '../catalog/catalog';
import { resetFavorites } from '../catalog/favorites';
import { MOCK_CATALOG } from '../catalog/mock-catalog';
import type { BrowseQuery, PageResult, MediaSummary } from '../catalog/models';
import { renderApp } from '../test/render';

const api = vi.hoisted(() => ({
  getPage: vi.fn<(options: BrowseQuery) => Promise<PageResult<MediaSummary>>>(),
  getDetails: vi.fn(),
}));

vi.mock('../catalog/api', () => api);

const all = { query: '', mediaType: 'all' as const, genreId: null, page: 1 };

describe('home com a rede simulada', () => {
  beforeEach(() => {
    localStorage.clear();
    resetFavorites();
    api.getPage.mockReset();
    api.getDetails.mockReset();
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('mostra o esqueleto enquanto a primeira página não chega', async () => {
    let resolvePage: (value: PageResult<MediaSummary>) => void = () => {};
    api.getPage.mockReturnValue(
      new Promise((resolve) => {
        resolvePage = resolve;
      }),
    );
    renderApp();
    expect(await screen.findByText('Carregando catálogo')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 1, name: 'Cidade de Deus' })).not.toBeInTheDocument();
    resolvePage(queryCatalog(MOCK_CATALOG, all));
    expect(await screen.findByRole('heading', { level: 1, name: 'Cidade de Deus' })).toBeInTheDocument();
  });

  it('mostra o erro, tenta de novo e troca o resultado', async () => {
    const user = userEvent.setup();
    let failSeries = true;
    api.getPage.mockImplementation(async (options) => {
      if (options.mediaType === 'tv' && failSeries) {
        failSeries = false;
        throw new Error('TMDB 500');
      }
      return queryCatalog(MOCK_CATALOG, options);
    });

    renderApp();
    expect(await screen.findByRole('heading', { level: 1, name: 'Cidade de Deus' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Séries' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Falha ao carregar');
    expect(screen.queryByRole('link', { name: 'Ver detalhes de Cidade de Deus' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Round 6' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ver detalhes de Cidade de Deus' })).not.toBeInTheDocument();
    expect(api.getPage).toHaveBeenCalledWith(expect.objectContaining({ mediaType: 'tv', page: 1 }));
  });
});
