import { useState, useEffect } from 'react';
import Header from './components/Header';
import Footer from './components/Footer';
import HomeView from './components/HomeView';
import NovelsView from './components/NovelsView';
import NovelDetailView from './components/NovelDetailView';
import AdminView from './components/AdminView';
import NotFoundView from './components/NotFoundView';

export default function App() {
  const [currentView, setCurrentView] = useState('home');
  const [selectedNovelId, setSelectedNovelId] = useState<string | null>(null);

  // Hash Router to parse shared URL parameters dynamically
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash || '#home';
      
      if (hash === '#home' || hash === '#') {
        setCurrentView('home');
        setSelectedNovelId(null);
      } else if (hash === '#novels') {
        setCurrentView('novels');
        setSelectedNovelId(null);
      } else if (hash === '#admin') {
        setCurrentView('admin');
        setSelectedNovelId(null);
      } else if (hash.startsWith('#novel-')) {
        const id = hash.replace('#novel-', '');
        setCurrentView('novel');
        setSelectedNovelId(id);
      } else {
        // Unknown route goes to 404
        setCurrentView('404');
        setSelectedNovelId(null);
      }
    };

    // Run once on load
    handleHashChange();

    // Attach listener
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Standardized callback to redirect and update hash values synchronously
  const handleNavigation = (view: string, targetId?: string) => {
    if (view === 'home') {
      window.location.hash = '#home';
    } else if (view === 'novels') {
      window.location.hash = '#novels';
    } else if (view === 'admin') {
      window.location.hash = '#admin';
    } else if (view === 'novel' && targetId) {
      window.location.hash = `#novel-${targetId}`;
    } else {
      window.location.hash = '#404';
    }
  };

  const renderActiveView = () => {
    switch (currentView) {
      case 'home':
        return <HomeView onNavigate={handleNavigation} />;
      case 'novels':
        return <NovelsView onNavigate={handleNavigation} />;
      case 'novel':
        return selectedNovelId ? (
          <NovelDetailView novelId={selectedNovelId} onNavigate={handleNavigation} />
        ) : (
          <NotFoundView onNavigate={handleNavigation} />
        );
      case 'admin':
        return <AdminView onNavigate={handleNavigation} />;
      default:
        return <NotFoundView onNavigate={handleNavigation} />;
    }
  };

  return (
    <div className="min-h-screen bg-[#fcfaf6] flex flex-col justify-between selection:bg-[#8b0000] selection:text-[#c9a84c]">
      {/* Dynamic blurred header navigation */}
      <Header currentView={currentView} onNavigate={handleNavigation} />

      {/* Main Container stage with top offsets matching sticky header height */}
      <main className="flex-grow pt-24">
        {renderActiveView()}
      </main>

      {/* Elegant footer bottom-rows */}
      <Footer onNavigate={handleNavigation} />
    </div>
  );
}
