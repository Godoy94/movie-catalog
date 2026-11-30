import { Link } from 'react-router-dom';
import { toggleFavorite, useIsFavorite } from '../catalog/favorites';
import { formatRating, formatYear, mediaLabel } from '../catalog/format';
import type { MediaSummary } from '../catalog/models';
import { Poster } from './Poster';

export function MediaCard({ item }: { item: MediaSummary }) {
  const saved = useIsFavorite(item.id, item.mediaType);
  return (
    <article className="group relative aspect-[2/3] overflow-hidden rounded-2xl bg-[#14141b] ring-1 ring-white/10 transition duration-300 hover:-translate-y-1 hover:ring-[#e7c27a]/70">
      <Poster title={item.title} posterPath={item.posterPath} toneId={item.id} alt={`Pôster de ${item.title}`} />
      <Link
        to={`/titulo/${item.mediaType}/${item.id}`}
        aria-label={`Ver detalhes de ${item.title}`}
        className="absolute inset-0 z-10 rounded-2xl"
      />
      <button
        type="button"
        className="absolute top-2 left-2 z-20 grid h-9 w-9 place-items-center rounded-full bg-black/60 text-white backdrop-blur transition hover:bg-black/80"
        aria-pressed={saved}
        aria-label={saved ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          toggleFavorite(item);
        }}
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
          <path
            d="M12 20s-7-4.4-7-9a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 4.6-7 9-7 9z"
            fill={saved ? '#e7c27a' : 'none'}
            stroke="#e7c27a"
            strokeWidth="1.6"
          />
        </svg>
      </button>
      <span className="pointer-events-none absolute top-2 right-2 z-20 rounded-full bg-black/70 px-2 py-1 text-[11px] text-[#f6f1e7] backdrop-blur">
        ★ {formatRating(item.voteAverage)}
      </span>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black via-black/80 to-transparent p-3 pt-16">
        <h3 className="line-clamp-2 font-display text-lg leading-tight text-white">{item.title}</h3>
        <p className="mt-1 text-[11px] tracking-[0.14em] text-[#d9d3c5] uppercase">
          {formatYear(item.releaseDate)} · {mediaLabel(item.mediaType)}
        </p>
      </div>
    </article>
  );
}
