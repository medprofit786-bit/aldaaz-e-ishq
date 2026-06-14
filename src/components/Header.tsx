import { useState, useEffect } from 'react';
import { BookOpen, Menu, X, ShieldAlert } from 'lucide-react';

interface HeaderProps {
  currentView: string;
  onNavigate: (view: string) => void;
}

export default function Header({ currentView, onNavigate }: HeaderProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navItems = [
    { label: 'ہوم (Home)', view: 'home' },
    { label: 'ناولز (Novels)', view: 'novels' },
  ];

  const handleNavClick = (view: string) => {
    onNavigate(view);
    setIsOpen(false);
  };

  return (
    <header
      id="main-navigation"
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled
          ? 'bg-[#fcfaf6]/90 backdrop-blur-xl border-b border-[#dfbb5c]/40 shadow-sm'
          : 'bg-[#fcfaf6]/60 backdrop-blur-xl border-b border-black/5'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo */}
          <div
            id="logo-container"
            onClick={() => handleNavClick('home')}
            className="flex items-center gap-3 cursor-pointer group"
          >
            <div className="w-10 h-10 bg-gradient-to-tr from-[#8b0000] to-[#dfbb5c] rounded-lg flex items-center justify-center shadow-lg shadow-[#8b0000]/10 group-hover:scale-105 transition-transform duration-300">
              <span className="text-xl font-serif font-black text-white">AI</span>
            </div>
            <div className="flex flex-col text-left">
              <span className="font-serif font-bold text-xl tracking-tight text-[#8b0000] group-hover:text-[#dfbb5c] transition-colors leading-tight">
                Alfaaz-e-Ishq
              </span>
              <span className="font-mono text-[9px] text-[#8b0000]/70 tracking-[0.2em] uppercase font-bold">
                Urdu Novel Portal
              </span>
            </div>
          </div>

          <div className="flex items-center gap-6">
            {/* Desktop Navigation */}
            <nav id="desktop-nav" className="hidden md:flex items-center gap-8">
              {navItems.map((item) => {
                const isActive = currentView === item.view;
                return (
                  <button
                    key={item.view}
                    id={`nav-btn-${item.view}`}
                    onClick={() => handleNavClick(item.view)}
                    className={`relative text-sm tracking-wide font-medium py-2 px-1 transition-all duration-300 hover:text-[#8b0000] ${
                      isActive ? 'text-[#8b0000] font-bold' : 'text-slate-700'
                    }`}
                  >
                    {item.label}
                    {isActive && (
                      <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#8b0000] shadow-[0_0_8px_#8b0000] rounded-full" />
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Secret Red Dot Admin Portal */}
            <button
              id="secret-admin-trigger"
              onClick={() => handleNavClick('admin')}
              className="w-4.5 h-4.5 rounded-full bg-[#8b0000] hover:bg-red-600 transition-all duration-300 shadow-[0_0_12px_#8b0000] hover:shadow-[0_0_16px_#ef4444] border border-red-500/30 cursor-pointer relative group flex-shrink-0"
              title="Portal Online"
            >
              <span className="absolute inset-0 rounded-full animate-ping bg-red-600/40 opacity-75 pointer-events-none" />
            </button>

            {/* Mobile hamburger toggle */}
            <div className="flex md:hidden items-center">
              <button
                id="mobile-menu-toggle"
                onClick={() => setIsOpen(!isOpen)}
                className="p-2 rounded-lg text-slate-700 hover:text-[#8b0000] hover:bg-[#8b0000]/5 transition-colors"
                aria-label="Toggle Menu"
              >
                {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile nav drawer */}
      {isOpen && (
        <div
          id="mobile-nav-panel"
          className="md:hidden bg-[#fcfaf6]/95 backdrop-blur-lg border-b border-[#dfbb5c]/20"
        >
          <div className="px-2 pt-2 pb-4 space-y-1 sm:px-3 text-right">
            {navItems.map((item) => {
              const isActive = currentView === item.view;
              return (
                <button
                  key={item.view}
                  id={`mobile-nav-btn-${item.view}`}
                  onClick={() => handleNavClick(item.view)}
                  className={`w-full block text-right px-4 py-3 rounded-lg text-base font-medium transition-all ${
                    isActive
                      ? 'bg-[#8b0000]/10 text-[#8b0000] font-bold border-r-4 border-[#8b0000]'
                      : 'text-slate-700 hover:bg-slate-200/50'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}
