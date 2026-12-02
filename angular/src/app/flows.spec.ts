import { provideHttpClient } from '@angular/common/http';
import { MOCK_PLATFORM_LOCATION_CONFIG, provideLocationMocks } from '@angular/common/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { environment } from '../environments/environment';
import { App } from './app';
import { routes } from './app.routes';
import { findDetails, queryCatalog } from './core/catalog';
import { FAVORITES_KEY } from './core/favorites-core';
import { MOCK_CATALOG } from './core/mock-catalog';
import type { PageResult, MediaSummary } from './core/models';
import { TmdbService } from './core/tmdb.service';

async function configure(): Promise<void> {
  localStorage.clear();
  environment.tmdbApiKey = '';
  await TestBed.configureTestingModule({
    imports: [App],
    providers: [
      provideZonelessChangeDetection(),
      provideRouter(routes),
      provideLocationMocks(),
      provideHttpClient(),
      { provide: MOCK_PLATFORM_LOCATION_CONFIG, useValue: { startUrl: '/' } },
    ],
  }).compileComponents();
}

describe('fluxos do Angular', () => {
  let fixture: ComponentFixture<App>;
  let router: Router;
  let service: TmdbService;

  beforeEach(async () => {
    await configure();
    service = TestBed.inject(TmdbService);
    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(App);
    await router.navigateByUrl('/');
    await fixture.whenStable();
  });

  afterEach(() => {
    environment.tmdbApiKey = '';
  });

  function root(): HTMLElement {
    return fixture.nativeElement as HTMLElement;
  }

  function button(name: string): HTMLButtonElement {
    const found = [...root().querySelectorAll('button')].find((element) => element.textContent?.trim() === name);
    if (!(found instanceof HTMLButtonElement)) throw new Error(`Botão não encontrado: ${name}`);
    return found;
  }

  async function click(name: string): Promise<void> {
    button(name).click();
    await fixture.whenStable();
  }

  async function go(url: string): Promise<void> {
    await router.navigateByUrl(url);
    await fixture.whenStable();
  }

  async function see(text: string): Promise<void> {
    await vi.waitFor(() => {
      expect(root().textContent).toContain(text);
    });
  }

  function search(): HTMLInputElement {
    const input = root().querySelector('#busca');
    if (!(input instanceof HTMLInputElement)) throw new Error('Campo de busca não encontrado');
    return input;
  }

  it('mostra o destaque local e a contagem', async () => {
    await see('Cidade de Deus');
    await see('Modo demonstração');
    await see(`${MOCK_CATALOG.length} títulos`);
    expect(root().textContent).toContain('Carregar mais');
    expect(button('Todos').getAttribute('aria-pressed')).toBe('true');
    expect(document.title).toBe('Cartaz — filmes e séries');
  });

  it('carrega a página seguinte', async () => {
    await see('Cidade de Deus');
    const extra = MOCK_CATALOG[12];
    expect(extra).toBeTruthy();
    if (!extra) return;
    expect(root().textContent).not.toContain(extra.title);
    await click('Carregar mais');
    await see(extra.title);
    expect(root().textContent).toContain(`${MOCK_CATALOG.length} títulos`);
  });

  it('filtra série e gênero até esvaziar, e limpa os filtros', async () => {
    await see('Cidade de Deus');
    await click('Séries');
    await see('Round 6');
    expect(root().textContent).not.toContain('Cidade de Deus');
    expect(button('Séries').getAttribute('aria-pressed')).toBe('true');

    await click('Terror');
    await see('Nenhum título encontrado');
    await see('0 títulos');

    await click('Limpar filtros');
    await see('Cidade de Deus');
    expect(button('Todos').getAttribute('aria-pressed')).toBe('true');
  });

  it('busca sem acento, ignora espaço em branco e limpa o campo', async () => {
    await see('Cidade de Deus');
    const input = search();
    input.value = '   ';
    input.dispatchEvent(new Event('input'));
    await new Promise((resolve) => setTimeout(resolve, 500));
    expect(root().textContent).toContain('Cidade de Deus');
    expect(root().textContent).not.toContain('Resultados para');

    input.value = 'xogun';
    input.dispatchEvent(new Event('input'));
    await see('Resultados para “xogun”');
    await see('Xógun');

    const clear = root().querySelector('button[aria-label="Limpar busca"]');
    if (!(clear instanceof HTMLButtonElement)) throw new Error('Limpar busca não apareceu');
    clear.click();
    await fixture.whenStable();
    await see('Cidade de Deus');
    expect(root().textContent).not.toContain('Resultados para');
  });

  it('mostra o vazio de uma busca que não existe', async () => {
    await router.navigateByUrl('/?q=titulo-que-nao-existe');
    await fixture.whenStable();
    await see('Resultados para “titulo-que-nao-existe”');
    await see('Nenhum título encontrado');
    await see('0 títulos');
    expect(button('Limpar filtros')).toBeTruthy();
  });

  it('abre a ficha, esconde trailer ausente e favorita', async () => {
    await go('/titulo/movie/1001');
    await see('Cidade de Deus');
    await see('Buscapé fotografa');
    await see('Alexandre Rodrigues');
    await see('130 min');
    expect(document.title).toBe('Cidade de Deus · Cartaz');
    const trailer = [...root().querySelectorAll('a')].find((link) => link.textContent?.trim() === 'Assistir trailer');
    expect(trailer?.getAttribute('href')).toContain('youtube.com');
    expect(trailer?.getAttribute('target')).toBe('_blank');

    await click('Adicionar aos favoritos');
    await see('Remover dos favoritos');
    const favorites = root().querySelector('a[href="/favoritos"]');
    expect(favorites?.textContent).toContain('1');

    await go('/titulo/movie/1002');
    await see('Central do Brasil');
    await see('Fernanda Montenegro');
    expect([...root().querySelectorAll('a')].some((link) => link.textContent?.trim() === 'Assistir trailer')).toBe(false);
  });

  it('lista o favorito salvo e remove até esvaziar', async () => {
    const cidade = MOCK_CATALOG[0];
    expect(cidade).toBeTruthy();
    if (!cidade) return;
    TestBed.resetTestingModule();
    await configure();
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
    service = TestBed.inject(TmdbService);
    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(App);
    await router.navigateByUrl('/favoritos');
    await fixture.whenStable();
    await see('1 título');
    await see(cidade.title);
    expect(document.title).toBe('Favoritos · Cartaz');
    const remove = root().querySelector('button[aria-label="Remover dos favoritos"]');
    if (!(remove instanceof HTMLButtonElement)) throw new Error('remover');
    remove.click();
    await fixture.whenStable();
    await see('Sua lista está vazia');
    expect(localStorage.getItem(FAVORITES_KEY)).toBe('[]');
  });

  it('explica a lista vazia', async () => {
    await go('/favoritos');
    await see('Sua lista está vazia');
    await see('Explorar o catálogo');
    expect(document.title).toBe('Favoritos · Cartaz');
  });

  it('avisa tipo inválido, id desconhecido e id que não é número', async () => {
    const spy = vi.spyOn(service, 'getDetails');
    await go('/titulo/especial/10');
    await see('Não foi possível carregar este título.');
    expect(spy).not.toHaveBeenCalled();

    await go('/titulo/tv/nao-e-numero');
    await see('Não foi possível carregar este título.');
    expect(spy).not.toHaveBeenCalled();

    await go('/titulo/movie/999999');
    await see('Não foi possível carregar este título.');
    expect(spy).toHaveBeenCalled();
  });

  it('mostra sinopse e elenco indisponíveis', async () => {
    const base = findDetails(MOCK_CATALOG, 'movie', 1001);
    expect(base).toBeTruthy();
    if (!base) return;
    vi.spyOn(service, 'getDetails').mockResolvedValue({
      ...base,
      overview: '',
      cast: [],
      trailerUrl: null,
      tagline: '',
    });
    await go('/titulo/movie/1001');
    await see('Sinopse indisponível em português.');
    await see('Elenco indisponível.');
    expect([...root().querySelectorAll('a')].some((link) => link.textContent?.includes('Assistir trailer'))).toBe(false);
    expect(root().textContent).not.toContain(base.tagline);
  });

  it('tenta a ficha de novo depois de uma falha', async () => {
    const spy = vi.spyOn(service, 'getDetails');
    spy.mockRejectedValueOnce(new Error('offline'));
    await go('/titulo/movie/1001');
    await see('Não foi possível carregar este título.');
    await click('Tentar novamente');
    await see('Alexandre Rodrigues');
  });

  it('repete a busca que falhou em vez de pedir a página seguinte', async () => {
    await see('Cidade de Deus');
    const spy = vi.spyOn(service, 'getPage');
    spy.mockRejectedValueOnce(new Error('offline'));
    await click('Séries');
    await see('Falha ao carregar');
    await click('Tentar novamente');
    await see('Round 6');
    expect(spy.mock.calls.at(-1)?.[0]).toMatchObject({ mediaType: 'tv', page: 1, query: '' });
    expect(root().textContent).not.toContain('Cidade de Deus');
  });

  it('repete só o carregar mais quando a página seguinte falha', async () => {
    await see('Cidade de Deus');
    const extra = MOCK_CATALOG[12];
    expect(extra).toBeTruthy();
    if (!extra) return;
    const spy = vi.spyOn(service, 'getPage');
    spy.mockRejectedValueOnce(new Error('offline'));
    await click('Carregar mais');
    await see('Falha ao carregar');
    await click('Tentar novamente');
    await see(extra.title);
    expect(spy.mock.calls.at(-1)?.[0]).toMatchObject({ mediaType: 'all', page: 2 });
  });
});

describe('esqueleto da home', () => {
  afterEach(() => {
    environment.tmdbApiKey = '';
  });

  it('mostra o carregamento antes da primeira página', async () => {
    await configure();
    const service = TestBed.inject(TmdbService);
    let resolvePage: (value: PageResult<MediaSummary>) => void = () => {};
    vi.spyOn(service, 'getPage').mockImplementation(
      () =>
        new Promise((resolve) => {
          resolvePage = resolve;
        }),
    );
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/');
    const root = fixture.nativeElement as HTMLElement;
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(root.textContent).toContain('Carregando catálogo');
    });
    resolvePage(queryCatalog(MOCK_CATALOG, { query: '', mediaType: 'all', genreId: null, page: 1 }));
    await vi.waitFor(() => {
      expect(root.textContent).toContain('Cidade de Deus');
    });
  });
});
