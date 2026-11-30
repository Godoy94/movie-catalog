import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { AppFooter } from './components/AppFooter';
import { AppHeader } from './components/AppHeader';
import { DetailsPage } from './pages/DetailsPage';
import { FavoritesPage } from './pages/FavoritesPage';
import { HomePage } from './pages/HomePage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <div className="flex min-h-screen flex-col">
      <ScrollToTop />
      <AppHeader />
      <main id="conteudo" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 md:px-6">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/titulo/:tipo/:id" element={<DetailsPage />} />
          <Route path="/favoritos" element={<FavoritesPage />} />
          <Route path="*" element={<HomePage />} />
        </Routes>
      </main>
      <AppFooter />
    </div>
  );
}
