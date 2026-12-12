import { BrowserRouter, Routes, Route, Navigate, useParams } from 'react-router-dom';
import { Header, BottomNav } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { Home } from './pages/Home';
import { Catalog } from './pages/Catalog';
import { Search } from './pages/Search';
import { AnimeDetail } from './pages/AnimeDetail';
import { Watch } from './pages/Watch';
import { Profile } from './pages/Profile';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import './index.css';

/** Old deep-links used /watch/:slug/ep/:ep — normalize to the canonical ?ep= form. */
function WatchEpRedirect() {
  const { slug, ep } = useParams<{ slug: string; ep: string }>();
  return <Navigate to={`/watch/${slug}?ep=${ep}`} replace />;
}

function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 pb-24 md:pb-0">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/catalog" element={<Catalog />} />
            <Route path="/search" element={<Search />} />
            <Route path="/anime/:slug" element={<AnimeDetail />} />
            <Route path="/watch/:slug" element={<Watch />} />
            <Route path="/watch/:slug/ep/:ep" element={<WatchEpRedirect />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            {/* Password recovery is not available (no email service). Old links
                land on the sign-in page instead of a fake success flow. */}
            <Route path="/forgot-password" element={<Navigate to="/login" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <Footer />
        <BottomNav />
      </div>
    </BrowserRouter>
  );
}

export default App;
