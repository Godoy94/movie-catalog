import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetFavorites } from '../catalog/favorites';
import { renderApp } from '../test/render';

describe('ficha', () => {
  beforeEach(() => {
    localStorage.clear();
    resetFavorites();
  });

  it('mostra sinopse, elenco, duração e trailer', async () => {
    renderApp('/titulo/movie/1001');
    expect(await screen.findByRole('heading', { level: 1, name: 'Cidade de Deus' })).toBeInTheDocument();
    expect(document.title).toBe('Cidade de Deus · Cartaz');
    expect(screen.getByText(/Buscapé fotografa/)).toBeInTheDocument();
    expect(screen.getByText('Alexandre Rodrigues')).toBeInTheDocument();
    expect(screen.getAllByText('Buscapé').length).toBeGreaterThan(0);
    expect(screen.getByText('130 min')).toBeInTheDocument();
    expect(screen.getByText('Crime')).toBeInTheDocument();
    const trailer = screen.getByRole('link', { name: 'Assistir trailer' });
    expect(trailer).toHaveAttribute('href', expect.stringContaining('youtube.com'));
    expect(trailer).toHaveAttribute('target', '_blank');
  });

  it('esconde o trailer quando o título não tem', async () => {
    renderApp('/titulo/movie/1002');
    expect(await screen.findByRole('heading', { level: 1, name: 'Central do Brasil' })).toBeInTheDocument();
    expect(screen.getByText('Fernanda Montenegro')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Assistir trailer' })).not.toBeInTheDocument();
  });

  it('salva o título e volta para a lista de favoritos', async () => {
    const user = userEvent.setup();
    renderApp('/titulo/tv/2004');
    expect(await screen.findByRole('heading', { level: 1, name: 'Dark' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Adicionar aos favoritos' }));
    expect(screen.getByRole('button', { name: 'Remover dos favoritos' })).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: /Favoritos/ }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Favoritos' })).toBeInTheDocument();
    expect(screen.getByText('1 título')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver detalhes de Dark' })).toBeInTheDocument();
  });

  it('filtra a home pelo gênero da ficha', async () => {
    const user = userEvent.setup();
    renderApp('/titulo/movie/1001');
    await screen.findByRole('heading', { level: 1, name: 'Cidade de Deus' });
    await user.click(screen.getByRole('link', { name: 'Crime' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Cidade de Deus' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Crime' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByRole('link', { name: 'Ver detalhes de Central do Brasil' })).not.toBeInTheDocument();
  });

  it('avisa quando o tipo da rota é inválido e volta ao catálogo', async () => {
    const user = userEvent.setup();
    renderApp('/titulo/especial/10');
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível carregar este título.');
    expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: '← Voltar ao catálogo' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Cidade de Deus' })).toBeInTheDocument();
  });

  it('avisa quando o id não existe ou não é número', async () => {
    const { unmount } = renderApp('/titulo/movie/999999');
    expect(await screen.findByText('Não foi possível carregar este título.')).toBeInTheDocument();
    unmount();
    renderApp('/titulo/tv/nao-e-numero');
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível carregar este título.');
  });
});
