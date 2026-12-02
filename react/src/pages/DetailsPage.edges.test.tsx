import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { findDetails } from '../catalog/catalog';
import { resetFavorites } from '../catalog/favorites';
import { MOCK_CATALOG } from '../catalog/mock-catalog';
import type { MediaDetails, MediaType } from '../catalog/models';
import { renderApp } from '../test/render';

const api = vi.hoisted(() => ({
  getPage: vi.fn(),
  getDetails: vi.fn<(mediaType: MediaType, id: number) => Promise<MediaDetails>>(),
}));

vi.mock('../catalog/api', () => api);

const base = findDetails(MOCK_CATALOG, 'movie', 1001);

describe('ficha com resposta incompleta', () => {
  beforeEach(() => {
    localStorage.clear();
    resetFavorites();
    api.getPage.mockReset();
    api.getDetails.mockReset();
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('avisa sinopse e elenco indisponíveis e esconde o trailer', async () => {
    expect(base).toBeTruthy();
    if (!base) return;
    api.getDetails.mockResolvedValue({ ...base, overview: '', cast: [], trailerUrl: null, tagline: '' });
    renderApp('/titulo/movie/1001');
    expect(await screen.findByText('Sinopse indisponível em português.')).toBeInTheDocument();
    expect(screen.getByText('Elenco indisponível.')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Assistir trailer' })).not.toBeInTheDocument();
    expect(screen.queryByText(base.tagline)).not.toBeInTheDocument();
  });

  it('tenta carregar a ficha de novo depois da falha', async () => {
    const user = userEvent.setup();
    expect(base).toBeTruthy();
    if (!base) return;
    api.getDetails.mockRejectedValueOnce(new Error('TMDB 503'));
    api.getDetails.mockResolvedValueOnce(base);
    renderApp('/titulo/movie/1001');
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível carregar este título.');
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Cidade de Deus' })).toBeInTheDocument();
    expect(screen.getByText('Alexandre Rodrigues')).toBeInTheDocument();
  });
});
