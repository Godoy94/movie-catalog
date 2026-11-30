import { useEffect, useRef, useState } from 'react';
import { NavLink, useNavigate, useSearchParams } from 'react-router-dom';
import { SEARCH_DEBOUNCE_MS } from '../catalog/catalog';
import { useFavorites } from '../catalog/favorites';

function linkClass(active: boolean): string {
  return active
    ? 'rounded-full bg-white/10 px-3 py-1.5 text-sm text-[#e7c27a] transition'
    : 'rounded-full px-3 py-1.5 text-sm text-[#d9d3c5] transition hover:bg-white/5 hover:text-white';
}

export function AppHeader() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const favorites = useFavorites();
  const q = params.get('q') ?? '';
  const [draft, setDraft] = useState(q);
  const focused = useRef(false);
  const paramsRef = useRef(params);
  paramsRef.current = params;

  useEffect(() => {
    if (!focused.current) setDraft(q);
  }, [q]);

  useEffect(() => {
    const handle = window.setTimeout(() => {
      if (draft.trim() === q.trim()) return;
      commit(draft);
    }, SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(handle);
  }, [draft, q]);

  function commit(value: string): void {
    const next = new URLSearchParams(paramsRef.current);
    const trimmed = value.trim();
    if (trimmed) next.set('q', trimmed);
    else next.delete('q');
    const search = next.toString();
    void navigate({ pathname: '/', search: search ? `?${search}` : '' });
  }

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#09080c]/80 backdrop-blur-xl">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-3 md:flex-row md:items-center md:gap-6 md:px-6">
        <div className="flex items-center justify-between gap-4">
          <NavLink to="/" className="flex items-center gap-2 font-display text-2xl tracking-tight text-[#f6f1e7] italic">
            <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden="true">
              <rect x="4" y="6" width="24" height="20" rx="3" fill="none" stroke="#e7c27a" strokeWidth="1.6" />
              <path d="M4 12.5h24M4 19.5h24" stroke="#e7c27a" strokeWidth="1.4" />
              <path d="M11 6v20M21 6v20" stroke="#e7c27a" strokeWidth="1.2" opacity="0.7" />
            </svg>
            Cartaz
          </NavLink>
          <nav className="flex items-center gap-1 text-sm" aria-label="Principal">
            <NavLink to="/" end className={({ isActive }) => linkClass(isActive)}>
              Início
            </NavLink>
            <NavLink to="/favoritos" className={({ isActive }) => `${linkClass(isActive)} inline-flex items-center gap-1.5`}>
              Favoritos
              {favorites.length > 0 ? (
                <span className="rounded-full bg-[#e7c27a] px-1.5 text-[10px] font-semibold text-[#1a1408]">{favorites.length}</span>
              ) : null}
            </NavLink>
          </nav>
        </div>
        <form
          className="relative w-full md:ml-auto md:max-w-sm"
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            commit(draft);
          }}
        >
          <label className="sr-only" htmlFor="busca">
            Buscar filmes e séries
          </label>
          <svg viewBox="0 0 24 24" className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#9b968c]" aria-hidden="true">
            <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
            <path d="M16 16l5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
          <input
            id="busca"
            type="search"
            value={draft}
            placeholder="Buscar filmes e séries"
            autoComplete="off"
            className="w-full rounded-full border border-white/10 bg-white/5 py-2.5 pr-10 pl-11 text-sm text-[#f6f1e7] outline-none placeholder:text-[#9b968c] focus:border-[#e7c27a]/70"
            onChange={(event) => setDraft(event.target.value)}
            onFocus={() => {
              focused.current = true;
            }}
            onBlur={() => {
              focused.current = false;
            }}
          />
          {draft ? (
            <button
              type="button"
              className="absolute top-1/2 right-3 -translate-y-1/2 text-xs text-[#9b968c] hover:text-white"
              aria-label="Limpar busca"
              onClick={() => {
                setDraft('');
                commit('');
              }}
            >
              ✕
            </button>
          ) : null}
        </form>
      </div>
    </header>
  );
}
