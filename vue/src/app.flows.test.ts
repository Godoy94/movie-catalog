import { fireEvent, render, screen } from '@testing-library/vue';
import { createPinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';
import { createMemoryHistory, createRouter } from 'vue-router';
import App from './App.vue';
import { FAVORITES_KEY } from './catalog/favorites-core';
import { MOCK_CATALOG } from './catalog/mock-catalog';
import { routes } from './router';

async function renderApp(path = '/') {
  const router = createRouter({ history: createMemoryHistory(), routes });
  await router.push(path);
  await router.isReady();
  const view = render(App, { global: { plugins: [createPinia(), router] } });
  return { router, ...view };
}

describe('fluxos do Vue', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('mostra o destaque, a contagem e o modo demonstração', async () => {
    await renderApp();
    expect(await screen.findByRole('heading', { level: 1, name: 'Cidade de Deus' })).toBeTruthy();
    expect(screen.getByText(/Modo demonstração/)).toBeTruthy();
    expect(screen.getByText(`${MOCK_CATALOG.length} títulos`)).toBeTruthy();
    expect(screen.getAllByRole('link', { name: /Ver detalhes de / })).toHaveLength(12);
    expect(screen.getByRole('button', { name: 'Carregar mais' })).toBeTruthy();
  });

  it('carrega a próxima página', async () => {
    await renderApp();
    await screen.findByRole('heading', { level: 1, name: 'Cidade de Deus' });
    const extra = MOCK_CATALOG[12];
    expect(extra).toBeTruthy();
    if (!extra) return;
    await fireEvent.click(screen.getByRole('button', { name: 'Carregar mais' }));
    expect(await screen.findByRole('link', { name: `Ver detalhes de ${extra.title}` })).toBeTruthy();
    expect(screen.getAllByRole('link', { name: /Ver detalhes de / })).toHaveLength(24);
  });

  it('filtra série com terror até esvaziar e limpa tudo', async () => {
    await renderApp();
    await screen.findByRole('heading', { level: 1, name: 'Cidade de Deus' });
    await fireEvent.click(screen.getByRole('button', { name: 'Séries' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Round 6' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Ver detalhes de Cidade de Deus' })).toBeNull();

    await fireEvent.click(screen.getByRole('button', { name: 'Terror' }));
    expect(await screen.findByText('Nenhum título encontrado')).toBeTruthy();
    expect(screen.getByText('0 títulos')).toBeTruthy();

    await fireEvent.click(screen.getByRole('button', { name: 'Limpar filtros' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Cidade de Deus' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Todos' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('busca sem acento, ignora espaço e limpa o campo', async () => {
    await renderApp();
    const input = await screen.findByRole('searchbox', { name: 'Buscar filmes e séries' });
    await fireEvent.update(input, '   ');
    await new Promise((resolve) => setTimeout(resolve, 500));
    expect(screen.getByRole('heading', { level: 1, name: 'Cidade de Deus' })).toBeTruthy();

    await fireEvent.update(input, 'xogun');
    expect(await screen.findByRole('heading', { level: 1, name: 'Resultados para “xogun”' })).toBeTruthy();
    expect(await screen.findByRole('link', { name: 'Ver detalhes de Xógun' })).toBeTruthy();

    await fireEvent.click(screen.getByRole('button', { name: 'Limpar busca' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Cidade de Deus' })).toBeTruthy();
    expect((input as HTMLInputElement).value).toBe('');
  });

  it('trata tipo e gênero inválidos como todos e cai na home se a rota não existe', async () => {
    const { unmount } = await renderApp('/?tipo=documentario&genero=abc');
    expect(await screen.findByRole('heading', { level: 1, name: 'Cidade de Deus' })).toBeTruthy();
    expect(screen.getByText(`${MOCK_CATALOG.length} títulos`)).toBeTruthy();
    unmount();

    await renderApp('/caminho-que-nao-existe');
    expect(await screen.findByRole('heading', { level: 1, name: 'Cidade de Deus' })).toBeTruthy();
  });

  it('mostra a busca vazia', async () => {
    await renderApp('/?q=titulo-que-nao-existe');
    expect(await screen.findByRole('heading', { level: 1, name: 'Resultados para “titulo-que-nao-existe”' })).toBeTruthy();
    expect(await screen.findByText('Nenhum título encontrado')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Limpar filtros' })).toBeTruthy();
  });

  it('abre a ficha com elenco e trailer, e esconde o trailer quando não há', async () => {
    const first = await renderApp('/titulo/movie/1001');
    expect(await screen.findByRole('heading', { level: 1, name: 'Cidade de Deus' })).toBeTruthy();
    expect(document.title).toBe('Cidade de Deus · Cartaz');
    expect(screen.getByText(/Buscapé fotografa/)).toBeTruthy();
    expect(screen.getByText('Alexandre Rodrigues')).toBeTruthy();
    expect(screen.getByText('130 min')).toBeTruthy();
    const trailer = screen.getByRole('link', { name: 'Assistir trailer' });
    expect(trailer.getAttribute('href')).toContain('youtube.com');
    expect(trailer.getAttribute('target')).toBe('_blank');
    first.unmount();

    await renderApp('/titulo/movie/1002');
    expect(await screen.findByRole('heading', { level: 1, name: 'Central do Brasil' })).toBeTruthy();
    expect(screen.getByText('Fernanda Montenegro')).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Assistir trailer' })).toBeNull();
  });

  it('salva a partir da ficha e remove na lista de favoritos', async () => {
    await renderApp('/titulo/tv/2004');
    expect(await screen.findByRole('heading', { level: 1, name: 'Dark' })).toBeTruthy();
    await fireEvent.click(screen.getByRole('button', { name: 'Adicionar aos favoritos' }));
    expect(screen.getByRole('button', { name: 'Remover dos favoritos' })).toBeTruthy();
    expect(screen.getByRole('link', { name: /Favoritos/ }).textContent).toContain('1');

    await fireEvent.click(screen.getByRole('link', { name: /Favoritos/ }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Favoritos' })).toBeTruthy();
    expect(document.title).toBe('Favoritos · Cartaz');
    expect(screen.getByText('1 título')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Ver detalhes de Dark' })).toBeTruthy();

    await fireEvent.click(screen.getByRole('button', { name: 'Remover dos favoritos' }));
    expect(await screen.findByText('Sua lista está vazia')).toBeTruthy();
    expect(localStorage.getItem(FAVORITES_KEY)).toBe('[]');
  });

  it('explica a lista vazia', async () => {
    await renderApp('/favoritos');
    expect(await screen.findByText('Sua lista está vazia')).toBeTruthy();
    const explore = screen.getByRole('link', { name: 'Explorar o catálogo' });
    expect(explore.getAttribute('href')).toBe('/');
    await fireEvent.click(explore);
    expect(await screen.findByRole('heading', { level: 1, name: 'Cidade de Deus' })).toBeTruthy();
  });

  it('avisa quando o título não existe e volta ao catálogo', async () => {
    await renderApp('/titulo/especial/10');
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.getByText('Não foi possível carregar este título.')).toBeTruthy();
    await fireEvent.click(screen.getByRole('link', { name: '← Voltar ao catálogo' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Cidade de Deus' })).toBeTruthy();
  });

  it('avisa quando o id é desconhecido', async () => {
    await renderApp('/titulo/movie/999999');
    expect(await screen.findByText('Não foi possível carregar este título.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeTruthy();
  });
});

describe('gênero da ficha', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('volta para a home filtrada', async () => {
    await renderApp('/titulo/movie/1001');
    await screen.findByRole('heading', { level: 1, name: 'Cidade de Deus' });
    await fireEvent.click(screen.getByRole('link', { name: 'Crime' }));
    expect(await screen.findByRole('button', { name: 'Crime' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Crime' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.queryByRole('link', { name: 'Ver detalhes de Central do Brasil' })).toBeNull();
  });
});
