import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetFavorites } from '../catalog/favorites';
import type { MediaSummary } from '../catalog/models';
import { MediaCard } from './MediaCard';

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
    resetFavorites();
  });

  it('mostra título, nota e alterna o favorito', async () => {
    render(
      <MemoryRouter>
        <MediaCard item={item} />
      </MemoryRouter>,
    );
    expect(screen.getByText('Cidade de Deus')).toBeInTheDocument();
    expect(screen.getByText('★ 8,6')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Adicionar aos favoritos' }));
    expect(screen.getByRole('button', { name: 'Remover dos favoritos' })).toBeInTheDocument();
  });
});
