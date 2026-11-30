export function AppFooter() {
  return (
    <footer className="mt-16 border-t border-white/10">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-8 text-sm text-[#9b968c] md:flex-row md:items-center md:justify-between md:px-6">
        <p>Cartaz · catálogo de filmes e séries</p>
        <a
          className="text-[#d9d3c5] underline-offset-4 hover:text-[#e7c27a] hover:underline"
          href="https://www.linkedin.com/in/gustavogodoy1994/"
          target="_blank"
          rel="noreferrer"
        >
          Gustavo Godoy · desenvolvedor front-end
        </a>
      </div>
    </footer>
  );
}
