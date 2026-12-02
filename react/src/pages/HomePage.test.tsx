import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetFavorites } from '../catalog/favorites';
import { MOCK_CATALOG } from '../catalog/mock-catalog';
import { renderApp } from '../test/render';

describe('home', () => {
  beforeEach(() => {
    localStorage.clear();
    resetFavorites();
  });

  it('mostra o destaque, a contagem e o aviso do modo demonstração', async () => {
    renderApp();
    expect(await screen.findByRole('heading', { level: 1, name: 'Cidade de Deus' })).toBeInTheDocument();
    expect(screen.getByText(/Modo demonstração/)).toBeInTheDocument();
    expect(screen.getByText(`${MOCK_CATALOG.length} títulos`)).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /Ver detalhes de / })).toHaveLength(12);
    expect(screen.getByRole('button', { name: 'Carregar mais' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Todos' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('carrega a próxima página sem perder o total', async () => {
    const user = userEvent.setup();
    renderApp();
    await screen.findByRole('heading', { level: 1, name: 'Cidade de Deus' });
    const extra = MOCK_CATALOG[12];
    expect(extra).toBeTruthy();
    if (!extra) return;
    expect(screen.queryByRole('link', { name: `Ver detalhes de ${extra.title}` })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Carregar mais' }));
    expect(await screen.findByRole('link', { name: `Ver detalhes de ${extra.title}` })).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /Ver detalhes de / })).toHaveLength(24);
    expect(screen.getByText(`${MOCK_CATALOG.length} títulos`)).toBeInTheDocument();
  });

  it('filtra por série e por gênero, e esvazia a combinação impossível', async () => {
    const user = userEvent.setup();
    renderApp();
    await screen.findByRole('heading', { level: 1, name: 'Cidade de Deus' });

    await user.click(screen.getByRole('button', { name: 'Séries' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Round 6' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ver detalhes de Cidade de Deus' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Séries' })).toHaveAttribute('aria-pressed', 'true');

    await user.click(screen.getByRole('button', { name: 'Terror' }));
    expect(await screen.findByText('Nenhum título encontrado')).toBeInTheDocument();
    expect(screen.getByText('0 títulos')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Limpar filtros' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Cidade de Deus' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Todos' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('busca sem acento, ignora espaço em branco e limpa o campo', async () => {
    const user = userEvent.setup();
    renderApp();
    const input = await screen.findByRole('searchbox', { name: 'Buscar filmes e séries' });

    await user.type(input, '   ');
    await new Promise((resolve) => setTimeout(resolve, 500));
    expect(screen.getByRole('heading', { level: 1, name: 'Cidade de Deus' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /Resultados para/ })).not.toBeInTheDocument();

    await user.clear(input);
    await user.type(input, 'xogun');
    expect(await screen.findByRole('heading', { level: 1, name: 'Resultados para “xogun”' })).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'Ver detalhes de Xógun' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 1, name: 'Cidade de Deus' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Limpar busca' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Cidade de Deus' })).toBeInTheDocument();
    expect(input).toHaveValue('');
  });

  it('trata query de tipo e gênero inválidas como “todos”', async () => {
    renderApp('/?tipo=documentario&genero=abc');
    expect(await screen.findByRole('heading', { level: 1, name: 'Cidade de Deus' })).toBeInTheDocument();
    expect(screen.getByText(`${MOCK_CATALOG.length} títulos`)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Todos os gêneros' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('mostra a home numa rota desconhecida', async () => {
    renderApp('/caminho-que-nao-existe');
    expect(await screen.findByRole('heading', { level: 1, name: 'Cidade de Deus' })).toBeInTheDocument();
  });

  it('favorita o destaque e atualiza o contador do cabeçalho', async () => {
    const user = userEvent.setup();
    renderApp();
    await screen.findByRole('heading', { level: 1, name: 'Cidade de Deus' });
    expect(screen.queryByText('1')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Favoritar' }));
    expect(screen.getByRole('button', { name: 'Nos favoritos' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Favoritos/ })).toHaveTextContent('1');
  });

  it('mostra o vazio quando a busca não acha nada', async () => {
    renderApp('/?q=titulo-que-nao-existe');
    expect(await screen.findByRole('heading', { level: 1, name: 'Resultados para “titulo-que-nao-existe”' })).toBeInTheDocument();
    expect(await screen.findByText('Nenhum título encontrado')).toBeInTheDocument();
    expect(screen.getByText('0 títulos')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Limpar filtros' })).toBeInTheDocument();
  });
});
