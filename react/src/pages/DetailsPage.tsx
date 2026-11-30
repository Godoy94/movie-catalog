import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getDetails } from '../catalog/api';
import { toSummary } from '../catalog/catalog';
import { toggleFavorite, useIsFavorite } from '../catalog/favorites';
import { formatRating, formatRuntime, formatYear, imageUrl, initialOf, mediaLabel } from '../catalog/format';
import type { MediaType } from '../catalog/models';
import { Poster } from '../components/Poster';

export function DetailsPage() {
  const params = useParams();
  const mediaType: MediaType | null = params.tipo === 'movie' || params.tipo === 'tv' ? params.tipo : null;
  const id = Number(params.id);
  const enabled = mediaType !== null && Number.isFinite(id);
  const details = useQuery({
    queryKey: ['title', mediaType, id],
    enabled,
    queryFn: () => {
      if (!mediaType) throw new Error('missing');
      return getDetails(mediaType, id);
    },
  });
  const saved = useIsFavorite(details.data?.id ?? -1, details.data?.mediaType ?? 'movie');

  useEffect(() => {
    document.title = details.data ? `${details.data.title} · Cartaz` : 'Cartaz — filmes e séries';
  }, [details.data]);

  const item = details.data;
  const runtime = item ? formatRuntime(item) : null;

  return (
    <>
      <Link to="/" className="mb-4 inline-flex text-sm text-[#d9d3c5] transition hover:text-white">
        ← Voltar ao catálogo
      </Link>
      {enabled && details.isPending ? (
        <div className="mt-4 h-[46vh] min-h-[280px] animate-pulse rounded-[28px] bg-white/5" aria-busy="true">
          <span className="sr-only">Carregando título</span>
        </div>
      ) : null}
      {!item && (!enabled || details.isError) ? (
        <div role="alert" className="mt-6 rounded-3xl border border-red-400/30 bg-red-950/40 px-6 py-12 text-center">
          <p className="font-display text-3xl">Falha ao carregar</p>
          <p className="mt-2 text-sm text-red-100/80">Não foi possível carregar este título.</p>
          <button type="button" className="mt-5 rounded-full bg-[#e7c27a] px-5 py-2.5 text-sm font-semibold text-[#1a1408]" onClick={() => void details.refetch()}>
            Tentar novamente
          </button>
        </div>
      ) : null}
      {item ? (
        <article>
          <div className="relative left-1/2 w-screen -translate-x-1/2">
            <div className="relative h-[46vh] max-h-[520px] min-h-[280px] overflow-hidden">
              <Poster title={item.title} posterPath={item.backdropPath || item.posterPath} toneId={item.id} mark={false} size="w1280" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#09080c] via-[#09080c]/45 to-[#09080c]/15" />
            </div>
          </div>
          <div className="relative z-10 -mt-28 grid items-end gap-6 md:grid-cols-[220px_1fr] md:gap-8">
            <div className="relative mx-auto aspect-[2/3] w-40 overflow-hidden rounded-2xl shadow-2xl ring-1 ring-white/10 md:mx-0 md:w-full">
              <Poster title={item.title} posterPath={item.posterPath} toneId={item.id} alt={`Pôster de ${item.title}`} />
            </div>
            <div>
              <p className="text-[11px] tracking-[0.22em] text-[#e7c27a] uppercase">
                {mediaLabel(item.mediaType)} · {formatYear(item.releaseDate)}
              </p>
              <h1 className="mt-2 font-display text-4xl leading-none text-[#f6f1e7] md:text-5xl">{item.title}</h1>
              {item.tagline ? <p className="mt-3 font-display text-lg text-[#d9d3c5] italic">{item.tagline}</p> : null}
              <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-[#d9d3c5]">
                <span className="rounded-full bg-[#e7c27a]/15 px-3 py-1 text-[#e7c27a]">★ {formatRating(item.voteAverage)} · Avaliação</span>
                {runtime ? <span className="rounded-full bg-white/5 px-3 py-1 ring-1 ring-white/10">{runtime}</span> : null}
                {item.genres.map((genre) => (
                  <Link key={genre.id} className="rounded-full bg-white/5 px-3 py-1 ring-1 ring-white/10 hover:text-[#e7c27a]" to={`/?genero=${genre.id}`}>
                    {genre.name}
                  </Link>
                ))}
              </div>
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  className="rounded-full bg-[#e7c27a] px-5 py-2.5 text-sm font-semibold text-[#1a1408] transition hover:bg-[#f3dfb0]"
                  onClick={() => toggleFavorite(toSummary(item))}
                >
                  {saved ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
                </button>
                {item.trailerUrl ? (
                  <a className="inline-flex items-center rounded-full border border-white/20 px-5 py-2.5 text-sm text-[#f6f1e7] transition hover:border-[#e7c27a]" href={item.trailerUrl} target="_blank" rel="noreferrer">
                    Assistir trailer
                  </a>
                ) : null}
              </div>
            </div>
          </div>
          <section className="mt-10 max-w-3xl">
            <h2 className="font-display text-2xl">Sinopse</h2>
            <p className="mt-3 text-base leading-relaxed text-[#e7e2d6]">{item.overview || 'Sinopse indisponível em português.'}</p>
          </section>
          <section className="mt-10">
            <h2 className="font-display text-2xl">Elenco</h2>
            {item.cast.length === 0 ? (
              <p className="mt-3 text-sm text-[#9b968c]">Elenco indisponível.</p>
            ) : (
              <ul className="mt-4 flex gap-4 overflow-x-auto pb-2">
                {item.cast.map((person) => {
                  const photo = imageUrl(person.profilePath, 'w185');
                  return (
                    <li key={person.id} className="w-28 shrink-0">
                      <div className="relative aspect-square overflow-hidden rounded-full bg-white/5 ring-1 ring-white/10">
                        {photo ? (
                          <img src={photo} alt={person.name} className="h-full w-full object-cover" />
                        ) : (
                          <span className="grid h-full place-items-center font-display text-2xl text-white/50">{initialOf(person.name)}</span>
                        )}
                      </div>
                      <p className="mt-2 line-clamp-2 text-sm font-medium text-[#f6f1e7]">{person.name}</p>
                      <p className="line-clamp-2 text-xs text-[#9b968c]">{person.character}</p>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </article>
      ) : null}
    </>
  );
}
