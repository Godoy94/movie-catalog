import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { FAVORITES_KEY } from '../catalog/favorites-core';
import { resetFavorites } from '../catalog/favorites';
import { MOCK_CATALOG } from '../catalog/mock-catalog';
import { renderApp } from '../test/render';

describe('favoritos', () => {
  beforeEach(() => {
    localStorage.clear();
    resetFavorites();
  });

  it('explica a lista vazia e leva de volta ao catálogo', async () => {
    const user = userEvent.setup();
    renderApp('/favoritos');
    expect(await screen.findByRole('heading', { level: 1, name: 'Favoritos' })).toBeInTheDocument();
    expect(document.title).toBe('Favoritos · Cartaz');
    expect(screen.getByText('Sua lista está vazia')).toBeInTheDocument();
    expect(screen.queryByText(/título/)).not.toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Explorar o catálogo' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Cidade de Deus' })).toBeInTheDocument();
  });

  it('reidrata o que estava no localStorage e remove da lista', async () => {
    const user = userEvent.setup();
    const cidade = MOCK_CATALOG[0];
    expect(cidade).toBeTruthy();
    if (!cidade) return;
    localStorage.setItem(
      FAVORITES_KEY,
      JSON.stringify([
        {
          id: cidade.id,
          mediaType: cidade.mediaType,
          title: cidade.title,
          overview: cidade.overview,
          releaseDate: cidade.releaseDate,
          voteAverage: cidade.voteAverage,
          genreIds: cidade.genreIds,
          posterPath: cidade.posterPath,
          backdropPath: cidade.backdropPath,
        },
      ]),
    );
    resetFavorites();
    renderApp('/favoritos');
    expect(await screen.findByRole('link', { name: `Ver detalhes de ${cidade.title}` })).toBeInTheDocument();
    expect(screen.getByText('1 título')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Remover dos favoritos' }));
    expect(await screen.findByText('Sua lista está vazia')).toBeInTheDocument();
    expect(localStorage.getItem(FAVORITES_KEY)).toBe('[]');
  });
});
