import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useFavorites } from '../catalog/favorites';
import { titleCount } from '../catalog/format';
import { MediaCard } from '../components/MediaCard';

export function FavoritesPage() {
  const favorites = useFavorites();
  useEffect(() => {
    document.title = 'Favoritos · Cartaz';
  }, []);

  return (
    <>
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <p className="text-[11px] tracking-[0.22em] text-[#e7c27a] uppercase">Sua lista</p>
          <h1 className="mt-2 font-display text-4xl text-[#f6f1e7]">Favoritos</h1>
        </div>
        {favorites.length > 0 ? <p className="text-sm text-[#9b968c]">{titleCount(favorites.length)}</p> : null}
      </div>
      {favorites.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/15 px-6 py-16 text-center">
          <p className="font-display text-3xl text-[#f6f1e7]">Sua lista está vazia</p>
          <p className="mt-2 text-sm text-[#9b968c]">Salve filmes e séries para assistir depois.</p>
          <Link to="/" className="mt-5 inline-flex rounded-full bg-[#e7c27a] px-5 py-2.5 text-sm font-semibold text-[#1a1408]">
            Explorar o catálogo
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-4 xl:grid-cols-6">
          {favorites.map((item) => (
            <MediaCard key={`${item.mediaType}-${item.id}`} item={item} />
          ))}
        </div>
      )}
    </>
  );
}
