import { useInfiniteQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { isDemoMode } from '../catalog/api-key';
import { getPage } from '../catalog/api';
import { parseGenreId, parseMediaFilter } from '../catalog/catalog';
import { toggleFavorite, useIsFavorite } from '../catalog/favorites';
import { formatRating, formatYear, mediaLabel, titleCount } from '../catalog/format';
import { GENRES } from '../catalog/genres';
import type { MediaFilter, MediaSummary } from '../catalog/models';
import { MediaCard } from '../components/MediaCard';
import { Poster } from '../components/Poster';

const FILTERS: readonly { id: MediaFilter; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'movie', label: 'Filmes' },
  { id: 'tv', label: 'Séries' },
];

const SKELETONS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

function chip(active: boolean): string {
  return active
    ? 'shrink-0 rounded-full bg-[#f6f1e7] px-3 py-1.5 text-xs font-semibold text-[#1a1408]'
    : 'shrink-0 rounded-full bg-white/5 px-3 py-1.5 text-xs text-[#d9d3c5] ring-1 ring-white/10 hover:bg-white/10';
}

export function HomePage() {
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const mediaType = parseMediaFilter(params.get('tipo'));
  const genreId = parseGenreId(params.get('genero'));
  const demo = isDemoMode();

  const catalog = useInfiniteQuery({
    queryKey: ['catalog', query, mediaType, genreId],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => getPage({ query, mediaType, genreId, page: pageParam }),
    getNextPageParam: (last) => (last.page < last.totalPages ? last.page + 1 : undefined),
  });

  useEffect(() => {
    document.title = 'Cartaz — filmes e séries';
  }, []);

  const items = catalog.data?.pages.flatMap((page) => page.results) ?? [];
  const total = catalog.data?.pages.at(-1)?.totalResults ?? 0;
  const hero = items[0];
  const loading = catalog.isPending;
  const loadingMore = catalog.isFetchingNextPage;
  const failed = catalog.isError || catalog.isFetchNextPageError;

  function update(next: Record<string, string | null>): void {
    const updated = new URLSearchParams(params);
    for (const [key, value] of Object.entries(next)) {
      if (value) updated.set(key, value);
      else updated.delete(key);
    }
    setParams(updated);
  }

  return (
    <>
      {demo ? (
        <p className="mb-5 rounded-2xl border border-[#e7c27a]/25 bg-[#e7c27a]/10 px-4 py-3 text-sm leading-relaxed text-[#f3dfb0]">
          Modo demonstração: sem chave da TMDB, o Cartaz usa um catálogo local.
        </p>
      ) : null}

      {!query && loading && items.length === 0 && !failed ? (
        <div className="mb-6 h-[340px] animate-pulse rounded-[28px] bg-white/5 ring-1 ring-white/10 md:h-[460px]" />
      ) : null}
      {!query && hero ? <Hero item={hero} /> : null}

      <div className="mb-5 flex flex-col gap-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex w-fit rounded-full bg-black/40 p-1 ring-1 ring-white/10" role="group" aria-label="Tipo">
            {FILTERS.map((filter) => (
              <button
                key={filter.id}
                type="button"
                className={`rounded-full px-3 py-1.5 text-sm ${mediaType === filter.id ? 'bg-[#e7c27a] font-semibold text-[#1a1408]' : 'text-[#d9d3c5] hover:text-white'}`}
                aria-pressed={mediaType === filter.id}
                onClick={() => update({ tipo: filter.id === 'all' ? null : filter.id })}
              >
                {filter.label}
              </button>
            ))}
          </div>
          <p className="text-sm text-[#9b968c]" aria-live="polite">
            {titleCount(total)}
          </p>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="group" aria-label="Gêneros">
          <button type="button" className={chip(genreId === null)} aria-pressed={genreId === null} onClick={() => update({ genero: null })}>
            Todos os gêneros
          </button>
          {GENRES.map((genre) => (
            <button
              key={genre.id}
              type="button"
              className={chip(genreId === genre.id)}
              aria-pressed={genreId === genre.id}
              onClick={() => update({ genero: String(genre.id) })}
            >
              {genre.name}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-4">
        {query ? (
          <h1 className="font-display text-3xl text-[#f6f1e7] md:text-4xl">Resultados para “{query}”</h1>
        ) : (
          <h2 className="font-display text-3xl text-[#f6f1e7] md:text-4xl">Em cartaz</h2>
        )}
      </div>

      {failed ? (
        <div role="alert" className="mb-5 rounded-3xl border border-red-400/30 bg-red-950/40 px-6 py-8 text-center">
          <p className="font-display text-3xl text-[#f6f1e7]">Falha ao carregar</p>
          <p className="mt-2 text-sm text-red-100/80">Não foi possível carregar o catálogo.</p>
          <button
            type="button"
            className="mt-5 rounded-full bg-[#e7c27a] px-5 py-2.5 text-sm font-semibold text-[#1a1408]"
            onClick={() => {
              if (catalog.isFetchNextPageError) void catalog.fetchNextPage();
              else void catalog.refetch();
            }}
          >
            Tentar novamente
          </button>
        </div>
      ) : null}

      {loading && items.length === 0 ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-4 xl:grid-cols-6" aria-busy="true" aria-live="polite">
          <span className="sr-only">Carregando catálogo</span>
          {SKELETONS.map((item) => (
            <div key={item} className="aspect-[2/3] animate-pulse rounded-2xl bg-white/5 ring-1 ring-white/10" />
          ))}
        </div>
      ) : items.length > 0 ? (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-4 xl:grid-cols-6">
            {items.map((item) => (
              <MediaCard key={`${item.mediaType}-${item.id}`} item={item} />
            ))}
          </div>
          {catalog.hasNextPage || loadingMore ? (
            <div className="mt-8 flex justify-center">
              <button
                type="button"
                className="rounded-full border border-white/15 px-5 py-2.5 text-sm text-[#f6f1e7] transition hover:border-[#e7c27a] disabled:opacity-50"
                disabled={loadingMore}
                onClick={() => void catalog.fetchNextPage()}
              >
                {loadingMore ? 'Carregando…' : 'Carregar mais'}
              </button>
            </div>
          ) : null}
        </>
      ) : !failed ? (
        <div className="rounded-3xl border border-dashed border-white/15 px-6 py-16 text-center">
          <p className="font-display text-3xl text-[#f6f1e7]">Nenhum título encontrado</p>
          <p className="mt-2 text-sm text-[#9b968c]">Tente outro nome ou limpe os filtros.</p>
          <button
            type="button"
            className="mt-5 rounded-full border border-white/15 px-5 py-2.5 text-sm text-[#f6f1e7] hover:border-[#e7c27a]"
            onClick={() => setParams({})}
          >
            Limpar filtros
          </button>
        </div>
      ) : null}
    </>
  );
}

function Hero({ item }: { item: MediaSummary }) {
  const saved = useIsFavorite(item.id, item.mediaType);
  return (
    <section className="relative mb-6 min-h-[340px] overflow-hidden rounded-[28px] ring-1 ring-white/10 md:min-h-[460px]">
      <div className="absolute inset-0">
        <Poster title={item.title} posterPath={item.backdropPath || item.posterPath} toneId={item.id} mark={false} size="w1280" />
      </div>
      <div className="absolute inset-0 bg-gradient-to-r from-[#09080c] via-[#09080c]/75 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#09080c] via-transparent to-[#09080c]/20" />
      <div className="relative flex min-h-[340px] flex-col justify-end p-6 md:min-h-[460px] md:p-10">
        <p className="text-[11px] font-medium tracking-[0.28em] text-[#e7c27a] uppercase">Em alta</p>
        <h1 className="mt-3 max-w-3xl font-display text-4xl leading-[0.95] text-[#f6f1e7] md:text-6xl">{item.title}</h1>
        <p className="mt-4 line-clamp-3 max-w-xl text-sm leading-relaxed text-[#e7e2d6] md:text-base">{item.overview}</p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link
            className="inline-flex items-center justify-center rounded-full bg-[#e7c27a] px-5 py-2.5 text-sm font-semibold text-[#1a1408] transition hover:bg-[#f3dfb0]"
            to={`/titulo/${item.mediaType}/${item.id}`}
          >
            Ver detalhes
          </Link>
          <button
            type="button"
            className="inline-flex items-center justify-center rounded-full border border-white/20 bg-black/30 px-5 py-2.5 text-sm font-medium text-[#f6f1e7] backdrop-blur transition hover:border-[#e7c27a]/60"
            onClick={() => toggleFavorite(item)}
          >
            {saved ? 'Nos favoritos' : 'Favoritar'}
          </button>
          <span className="text-sm text-[#d9d3c5]">
            ★ {formatRating(item.voteAverage)} · {formatYear(item.releaseDate)} · {mediaLabel(item.mediaType)}
          </span>
        </div>
      </div>
    </section>
  );
}
