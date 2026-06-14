import { useState, useEffect } from 'react';
import { collection, onSnapshot, query, orderBy, limit } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase-config';
import { Novel, Playlist } from '../types';
import { BookOpen, Sparkles, Flame, Clock, ChevronRight, List } from 'lucide-react';
import { motion } from 'motion/react';

interface HomeViewProps {
  onNavigate: (view: string, targetId?: string) => void;
}

export default function HomeView({ onNavigate }: HomeViewProps) {
  const [featuredNovels, setFeaturedNovels] = useState<Novel[]>([]);
  const [latestNovels, setLatestNovels] = useState<Novel[]>([]);
  const [headerNovel, setHeaderNovel] = useState<Novel | null>(null);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [allNovels, setAllNovels] = useState<Novel[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 1. Fetch featured novels
    const featuredQuery = query(
      collection(db, 'novels'),
      orderBy('order', 'asc'),
      limit(6)
    );

    const unsubscribeFeatured = onSnapshot(
      featuredQuery,
      (snapshot) => {
        const novelsList = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        })) as Novel[];
        
        // Filter featured client-side to ensure query matches perfectly even before indexing is completely built
        setFeaturedNovels(novelsList.filter((n) => n.featured));
        setLoading(false);
      },
      (error) => {
        setLoading(false);
        handleFirestoreError(error, OperationType.GET, 'novels');
      }
    );

    // 2. Fetch latest novels
    const latestQuery = query(
      collection(db, 'novels'),
      orderBy('createdAt', 'desc'),
      limit(6)
    );

    const unsubscribeLatest = onSnapshot(
      latestQuery,
      (snapshot) => {
        const novelsList = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        })) as Novel[];
        setLatestNovels(novelsList);
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'novels');
      }
    );

    // 3. Fetch header featured novel and populate allNovels
    const allQuery = query(collection(db, 'novels'));
    const unsubscribeHeader = onSnapshot(
      allQuery,
      (snapshot) => {
        const novelsList = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        })) as Novel[];
        setAllNovels(novelsList);
        const found = novelsList.find((n) => n.headerFeatured);
        if (found) {
          setHeaderNovel(found);
        } else if (novelsList.length > 0) {
          // Fallback to the first available novel
          setHeaderNovel(novelsList[0]);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'novels');
      }
    );

    // 4. Fetch playlists
    const unsubscribePlaylists = onSnapshot(
      collection(db, 'playlists'),
      (snapshot) => {
        const playlistsList = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        })) as Playlist[];
        setPlaylists(playlistsList);
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'playlists');
      }
    );

    return () => {
      unsubscribeFeatured();
      unsubscribeLatest();
      unsubscribeHeader();
      unsubscribePlaylists();
    };
  }, []);

  // Procedural CSS cover backup in case of image failure or empty string
  const renderBookCover = (novel: Novel) => {
    if (novel.coverImageUrl && (novel.coverImageUrl.startsWith('http') || novel.coverImageUrl.startsWith('data:'))) {
      return (
        <img
          src={novel.coverImageUrl}
          alt={novel.title}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
          onError={(e) => {
            // If image fails, fallback to styled CSS cover
            (e.target as HTMLElement).style.display = 'none';
            const fallback = (e.target as HTMLElement).nextElementSibling;
            if (fallback) fallback.classList.remove('hidden');
          }}
        />
      );
    }

    return (
      <div className="w-full h-full bg-gradient-to-br from-[#1a1a2e] to-[#0a0a0a] border-l-4 border-[#c9a84c] flex flex-col justify-between p-4 relative overflow-hidden">
        {/* Embossed atmospheric textures */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_120%,rgba(139,0,0,0.4),transparent)]pointer-events-none" />
        <div className="self-end border border-[#c9a84c]/20 px-2 py-0.5 rounded text-[9px] font-mono tracking-widest text-[#c9a84c] uppercase">
          {novel.status === 'complete' ? 'COMPLETE' : 'ONGOING'}
        </div>
        <div className="space-y-2 select-none">
          <p className="font-serif leading-relaxed text-right text-lg font-bold text-[#c9a84c] tracking-normal">
            {novel.title}
          </p>
          <p className="text-right text-xs text-gray-400 font-sans">
            {novel.author}
          </p>
        </div>
        <div className="flex justify-between items-center z-10">
          <span className="text-[10px] text-[#c9a84c]/60 font-mono">
            {novel.parts} Parts
          </span>
          <BookOpen className="w-4 h-4 text-[#c9a84c]/45" />
        </div>
      </div>
    );
  };

  return (
    <div id="home-view" className="space-y-24 pb-20">
      {/* Dynamic Cinematic Hero Section */}
      <section
        id="hero-banner"
        className="relative w-full min-h-[580px] lg:h-[80vh] flex flex-col md:flex-row items-center justify-between px-6 md:px-16 overflow-hidden bg-[#fbf9f4] border-b border-black/5"
      >
        {/* Decorative Ambient Lighting */}
        <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-l from-[#8b0000]/10 to-transparent pointer-events-none" />
        <div className="absolute -bottom-20 -right-20 w-96 h-96 bg-[#dfbb5c]/5 rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute top-[10%] left-[10%] w-[300px] h-[300px] bg-[#8b0000]/5 rounded-full blur-[100px] pointer-events-none" />

        {/* Left Side Content Box */}
        <div className="relative z-10 w-full md:w-2/3 text-left space-y-6 py-10 md:py-0">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1 }}
            className="space-y-4"
          >
            {/* Elegant Golden Tag line */}
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#8b0000]/10 border border-[#dfbb5c]/35 rounded-full text-[#8b0000] text-xs font-serif uppercase tracking-wider mb-2">
              <Sparkles className="w-3.5 h-3.5 animate-pulse text-[#dfbb5c]" />
              رومانوی افسانوں کا مرکز • Urdu Novel Portal
            </div>

            {/* Cinematic Large Headline precisely matching the design */}
            <h1 className="text-5xl sm:text-7xl font-bold font-serif leading-none tracking-tight text-[#1a1515]">
              <span className="text-[#8b0000]">Romantic</span> <br/>Novels
            </h1>

            {/* Urdu Subtitle */}
            <h2 className="text-2xl sm:text-4.5xl font-bold font-urdu text-[#2d1a1a] leading-normal pt-1 flex items-center gap-2">
              رومانوی ناولز
              <span className="text-xs font-serif font-light text-[#8b0000] italic uppercase tracking-wider hidden sm:inline">&quot;Ishq, Ehsaas, aur Junoon se bhari nayi dunya&quot;</span>
            </h2>

            <p className="text-sm sm:text-base text-slate-700 font-medium italic max-w-lg leading-relaxed font-serif">
              Experience the depth of emotions through the finest Urdu literature. Professional, cinematic, and deeply romantic stories delivered to your screen.
            </p>
          </motion.div>

          {/* Mobile compact header novel (visible only on mobile) */}
          {headerNovel && (
            <div 
              className="block md:hidden bg-gradient-to-br from-white to-[#fbf9f4] border-2 border-[#dfbb5c]/70 rounded-xl p-3.5 space-y-3 cursor-pointer max-w-md mx-auto shadow-xl"
              onClick={() => onNavigate('novel', headerNovel.id)}
            >
              <div className="flex items-center gap-2 border-b border-black/10 pb-1.5 justify-between">
                <span className="text-[10px] uppercase tracking-widest text-white font-bold bg-[#8b0000] px-2 py-0.5 rounded border border-[#dfbb5c]/20">
                  Special Feature Detail
                </span>
                <span className="text-[10px] text-slate-700 font-mono font-bold">الفاظِ عشق</span>
              </div>
              
              <div className="flex gap-4">
                {/* 16:9 Aspect Ratio cover photo (mandatory) */}
                <div className="w-[120px] aspect-[16/9] bg-slate-200 rounded-lg border border-[#dfbb5c]/30 overflow-hidden shrink-0 relative shadow-md">
                  {headerNovel.coverImageUrl ? (
                    <img
                      src={headerNovel.coverImageUrl}
                      alt={headerNovel.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = 'none';
                        const fallback = (e.target as HTMLElement).nextElementSibling;
                        if (fallback) fallback.classList.remove('hidden');
                      }}
                    />
                  ) : null}
                  <div className={`absolute inset-0 bg-gradient-to-br from-[#8b0000] to-[#dfbb5c] flex items-center justify-center p-2 text-center text-[8px] font-urdu text-white ${headerNovel.coverImageUrl ? 'hidden' : ''}`}>
                    {headerNovel.title}
                  </div>
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0 text-right flex flex-col justify-center">
                  <h4 className="font-urdu text-sm sm:text-base font-bold text-slate-900 truncate leading-tight">{headerNovel.title}</h4>
                  <p className="font-urdu text-xs text-[#8b0000] mt-0.5 font-bold">تحریر: {headerNovel.author}</p>
                  <p className="text-[10px] text-slate-600 font-urdu mt-1 line-clamp-1">{headerNovel.tagline || headerNovel.summary}</p>
                </div>
              </div>
            </div>
          )}

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6, duration: 0.8 }}
            className="flex flex-wrap gap-4 pt-4"
          >
            <button
              id="hero-read-novels"
              onClick={() => onNavigate('novels')}
              className="px-8 py-3.5 bg-[#8b0000] hover:bg-[#a00000] text-white rounded-sm font-bold tracking-widest text-xs transition-all shadow-xl shadow-[#8b0000]/10 transform hover:-translate-y-0.5 active:translate-y-0 uppercase cursor-pointer"
            >
              ناولز پڑھیں (Novels Parho)
            </button>
          </motion.div>
        </div>

        {/* Right Side Book Cover Card (dynamically selected, shown on MD/LG screens) */}
        <div className="hidden md:flex w-full md:w-1/3 justify-center z-10 pr-4">
          {headerNovel ? (
            <div 
              className="w-68 h-[320px] bg-white rounded-2xl border border-[#dfbb5c]/30 shadow-2xl overflow-hidden transform rotate-3 hover:rotate-1 hover:scale-105 transition-all duration-500 cursor-pointer flex flex-col justify-between group" 
              onClick={() => onNavigate('novel', headerNovel.id)}
            >
              {/* Cover representation */}
              <div className="w-full aspect-[16/9] relative overflow-hidden bg-slate-100 flex-shrink-0">
                {headerNovel.coverImageUrl ? (
                  <img
                    src={headerNovel.coverImageUrl}
                    alt={headerNovel.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = 'none';
                      const fallback = (e.target as HTMLElement).nextElementSibling;
                      if (fallback) fallback.classList.remove('hidden');
                    }}
                  />
                ) : null}
                
                {/* Fallback pattern */}
                <div className={`absolute inset-0 bg-gradient-to-br from-[#8b0000] to-[#dfbb5c] flex flex-col justify-end p-4 ${headerNovel.coverImageUrl ? 'hidden' : ''}`}>
                  <div className="absolute top-2 right-2 bg-black/60 backdrop-blur-md text-[8px] text-[#dfbb5c] px-2 py-0.5 rounded uppercase border border-[#dfbb5c]/30 font-mono">Special Edit</div>
                  <span className="text-[9px] uppercase tracking-widest text-white/70 mb-0.5 font-mono">الفاظِ عشق</span>
                  <h3 className="text-lg font-bold text-white font-urdu leading-tight">{headerNovel.title}</h3>
                </div>

                {/* Overlays */}
                <div className="absolute top-3 right-3 bg-black/75 backdrop-blur-md text-[9px] text-[#dfbb5c] px-2.5 py-1 rounded-lg uppercase border border-[#dfbb5c]/20 font-mono tracking-wider">
                  ہیڈر فیسٹیول (MAIN NOVEL)
                </div>
              </div>

              {/* Text content details */}
              <div className="p-4 flex-grow flex flex-col justify-between bg-[#fcfaf6]/80 text-right">
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-slate-800 font-urdu leading-none">{headerNovel.title}</h3>
                  <p className="text-xs text-[#8b0000] font-urdu font-bold">تحریر: {headerNovel.author}</p>
                  <p className="text-[11px] text-slate-600 font-urdu line-clamp-2 leading-relaxed pt-1">
                    {headerNovel.tagline || headerNovel.summary}
                  </p>
                </div>
                
                <div className="flex justify-between items-center text-xs border-t border-black/5 pt-2 mt-2">
                  <span className="text-[10px] px-2 py-0.5 bg-[#8b0000]/10 text-[#8b0000] rounded border border-[#8b0000]/10 font-mono text-left font-bold">
                    {headerNovel.status === 'complete' ? 'Complete' : 'Ongoing'}
                  </span>
                  <span className="font-mono text-slate-500 text-[10px]">{headerNovel.parts} Parts</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="w-68 h-[320px] bg-white rounded-xl border border-black/5 shadow-2xl overflow-hidden transform rotate-3 hover:rotate-1 hover:scale-105 transition-all duration-500 cursor-pointer flex flex-col justify-between" onClick={() => onNavigate('novels')}>
              <div className="w-full aspect-[16/9] bg-gradient-to-b from-[#8b0000] to-[#dfbb5c] p-4 flex flex-col justify-end relative flex-shrink-0">
                <div className="absolute top-2 right-2 bg-black/60 backdrop-blur-md text-[8px] text-[#dfbb5c] px-2 py-0.5 rounded uppercase border border-[#dfbb5c]/30 font-mono">Featured Monthly</div>
                <span className="text-[9px] uppercase tracking-widest text-white/50 mb-0.5 font-mono">Romance Novel</span>
                <h3 className="text-lg font-bold text-white font-serif leading-none">Junoon-e-Ishq</h3>
              </div>
              <div className="p-4 space-y-1 bg-[#fcfaf6]/80 flex-grow flex flex-col justify-between">
                <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed">
                  A timeless tale of obsession and sacrifice. Experience Pakistani and Urdu romantic library assets.
                </p>
                <div className="flex justify-between items-center text-xs border-t border-black/5 pt-2 mt-1">
                  <span className="text-[10px] px-2 py-0.5 bg-[#8b0000]/10 text-[#8b0000] rounded border border-[#8b0000]/10 font-mono font-bold">Complete</span>
                  <span className="font-mono text-slate-500 text-[10px]">Premium Script</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Ambient fade divider */}
        <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-[#fcfaf6] to-transparent pointer-events-none" />
      </section>

      {/* Featured Section (Pasandida Novels) */}
      <section id="featured-novels-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row items-center justify-between border-b border-[#8b0000]/20 pb-4 mb-10 text-right">
          <div className="flex items-center gap-2 mb-2 sm:mb-0">
            <Flame className="w-5 h-5 text-[#8b0000]" />
            <span className="text-xl font-medium font-sans text-[#8b0000] uppercase tracking-wider">
              Pasandida Novels
            </span>
          </div>
          <h2 className="text-2xl sm:text-3.5xl font-bold font-urdu text-slate-800 tracking-wide">
            پسندیدہ ناولز (Featured Collection)
          </h2>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {[1, 2, 3].map((n) => (
              <div key={n} className="bg-white rounded-2xl p-4 border border-black/5 space-y-4 shadow-sm">
                <div className="w-full h-80 rounded-xl skeleton" />
                <div className="h-6 w-2/3 rounded skeleton" />
                <div className="h-4 w-1/2 rounded skeleton" />
                <div className="h-10 w-full rounded skeleton" />
              </div>
            ))}
          </div>
        ) : featuredNovels.length === 0 ? (
          <div className="text-center py-16 bg-white border border-[#dfbb5c]/30 rounded-2xl p-8 max-w-xl mx-auto space-y-4 shadow-xl">
            <BookOpen className="w-12 h-12 text-[#dfbb5c]/65 mx-auto" />
            <h3 className="font-serif text-lg text-slate-800 font-semibold">کوئی ناول ابھی موجود نہیں ہے</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Admin panel par jaakar novel add karein ya seed data button par click karke default novels load karein.
            </p>
            <button
              onClick={() => onNavigate('admin')}
              className="px-6 py-2.5 bg-[#8b0000] hover:bg-[#a00000] border border-[#dfbb5c]/20 text-white rounded-lg text-xs hover:shadow-md transition-colors cursor-pointer"
            >
              ایڈمن پینل پر جائیں (Go to Admin)
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {featuredNovels.map((novel) => (
              <div
                key={novel.id}
                id={`featured-card-${novel.id}`}
                className="group bg-white border border-black/5 hover:border-[#8b0000]/30 rounded-2xl overflow-hidden shadow-md hover:shadow-xl transition-all duration-500 hover:-translate-y-1"
              >
                {/* Book Cover Container with 3D shadows */}
                <div className="relative aspect-[16/9] overflow-hidden bg-slate-100 m-4 rounded-xl book-shadow">
                  {renderBookCover(novel)}
                  <div className="hidden absolute inset-0 bg-gradient-to-br from-[#1a1a2e] to-[#0a0a0a] border-l-4 border-[#c9a84c] flex-col justify-between p-4 relative overflow-hidden">
                    <div className="self-end border border-[#c9a84c]/20 px-2 py-0.5 rounded text-[9px] font-mono tracking-widest text-[#c9a84c] uppercase">
                      {novel.status === 'complete' ? 'COMPLETE' : 'ONGOING'}
                    </div>
                    <div className="space-y-1">
                      <p className="font-serif leading-relaxed text-right text-lg font-bold text-[#c9a84c]">
                        {novel.title}
                      </p>
                      <p className="text-right text-xs text-gray-400 font-sans">
                        {novel.author}
                      </p>
                    </div>
                    <div className="flex justify-between items-center z-10">
                      <span className="text-[10px] text-[#c9a84c]/60 font-mono">
                        {novel.parts} Parts
                      </span>
                      <BookOpen className="w-5 h-5 text-[#c9a84c]/45" />
                    </div>
                  </div>

                  {/* Status Overlay Tag */}
                  <span className={`absolute top-3 left-3 text-[10px] font-semibold tracking-wider px-2.5 py-1 rounded bg-white/90 shadow-md border ${
                    novel.status === 'complete' 
                      ? 'border-[#8b0000]/30 text-[#8b0000]' 
                      : 'border-[#dfbb5c]/50 text-amber-900'
                  }`}>
                    {novel.status === 'complete' ? 'Complete' : 'Ongoing'}
                  </span>
                </div>

                {/* Info Text */}
                <div className="p-6 pt-2 text-right space-y-3">
                  <h3 className="font-urdu text-xl font-bold text-slate-800 group-hover:text-[#8b0000] transition-colors leading-relaxed">
                    {novel.title}
                  </h3>
                  <p className="text-xs text-slate-500 font-serif">
                    مصنف: <span className="text-slate-800 font-semibold">{novel.author}</span>
                  </p>
                  
                  {/* Tagline or summary preview */}
                  <p className="text-xs text-slate-600 text-right leading-relaxed h-10 overflow-hidden line-clamp-2">
                    {novel.tagline || novel.summary}
                  </p>

                  <div className="pt-3 flex gap-2">
                    <button
                      id={`read-featured-${novel.id}`}
                      onClick={() => onNavigate('novel', novel.id)}
                      className="w-full py-3 bg-[#8b0000] hover:bg-[#a00000]/90 text-white rounded-xl text-xs font-semibold tracking-wider transition-all duration-300 shadow-md cursor-pointer"
                    >
                      پڑھیں (Parho)
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* PLAYLISTS DISPLAY SECTION (Only shown when there are playlists) */}
      {playlists.length > 0 && (
        <section id="playlists-home-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 py-6">
          <div className="flex flex-col sm:flex-row items-center justify-between border-b border-[#8b0000]/20 pb-4 mb-4 text-right" style={{ flexDirection: 'row-reverse' }}>
            <div className="flex items-center gap-2 mb-2 sm:mb-0">
              <List className="w-5 h-5 text-[#8b0000]" />
              <span className="text-xl font-medium font-sans text-[#8b0000] uppercase tracking-wider">
                Romantic Playlists
              </span>
            </div>
            <h2 className="text-2xl sm:text-3.5xl font-bold font-urdu text-slate-800 tracking-wide">
              رومانوی پلے لسٹس (Special Novel Series)
            </h2>
          </div>

          <div className="space-y-12">
            {playlists.map((pl) => {
              const playlistNovels = (pl.novelIds || [])
                .map((id) => allNovels.find((n) => n.id === id))
                .filter((n): n is Novel => !!n);

              if (playlistNovels.length === 0) return null;

              return (
                <div 
                  key={pl.id}
                  id={`home-playlist-card-${pl.id}`}
                  className="bg-gradient-to-br from-white to-[#fbf9f4] border-l-4 border-[#8b0000] rounded-2xl p-6 shadow-md border border-black/5 relative overflow-hidden space-y-6"
                >
                  {/* Decorative background overlay */}
                  <div className="absolute top-0 right-0 w-32 h-32 bg-[#dfbb5c]/5 rounded-full blur-2xl pointer-events-none" />

                  {/* Playlist Heading */}
                  <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-right flex-row-reverse" style={{ flexDirection: 'row-reverse' }}>
                    <div className="space-y-1 text-right flex-1 min-w-0 font-urdu">
                      <h3 className="text-xl sm:text-2xl font-bold text-slate-800 tracking-wide">
                        {pl.name}
                      </h3>
                      {pl.description && (
                        <p className="text-xs text-slate-600 leading-relaxed max-w-2xl font-urdu">
                          {pl.description}
                        </p>
                      )}
                    </div>
                    <div className="px-3 py-1.5 bg-[#8b0000]/10 border border-[#dfbb5c]/45 rounded-md font-sans text-xs text-[#8b0000] shrink-0 font-bold">
                      {playlistNovels.length} Combined Parts
                    </div>
                  </div>

                  {/* Novels Horizontal Scroll / Grid inside this Playlist */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                    {playlistNovels.map((novel) => (
                      <div 
                        key={novel.id}
                        className="bg-[#fcfaf6] border border-black/5 hover:border-[#8b0000]/30 rounded-xl overflow-hidden hover:shadow-lg transition-all duration-300 group flex flex-col justify-between"
                      >
                        {/* 16:9 aspect-video cover photo */}
                        <div className="relative aspect-[16/9] bg-slate-100 overflow-hidden">
                          {renderBookCover(novel)}
                          
                          <span className="absolute top-2 left-2 text-[8px] font-sans font-semibold px-2 py-0.5 rounded bg-white/90 border border-[#8b0000]/10 text-[#8b0000] font-bold shadow">
                            {novel.status === 'complete' ? 'Complete' : 'Ongoing'}
                          </span>
                        </div>

                        {/* Title and stats summary */}
                        <div className="p-4 text-right space-y-3 flex-grow flex flex-col justify-between">
                          <div className="space-y-1 font-urdu">
                            <h4 className="text-sm font-bold text-slate-850 group-hover:text-[#8b0000] transition-colors leading-normal line-clamp-1">
                              {novel.title}
                            </h4>
                            <p className="text-[11px] text-slate-650 font-medium">تحریر: {novel.author}</p>
                          </div>

                          <button
                            id={`read-playlist-novel-${pl.id}-${novel.id}`}
                            onClick={() => onNavigate('novel', novel.id)}
                            className="w-full py-2 bg-[#8b0000] hover:bg-[#a00000]/90 text-white font-semibold rounded-lg text-xs transition-colors cursor-pointer"
                          >
                            ناول پڑھیں (Read Novel)
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Latest Novels Section with Touch/Horizontal view */}
      <section id="latest-novels-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row items-center justify-between border-b border-[#8b0000]/20 pb-4 mb-10 text-right">
          <div className="flex items-center gap-2 mb-2 sm:mb-0">
            <Clock className="w-5 h-5 text-[#8b0000]" />
            <span className="text-xl font-medium font-sans text-[#8b0000] uppercase tracking-wider">
              Latest Novels
            </span>
          </div>
          <h2 className="text-2xl sm:text-3.5xl font-bold font-urdu text-slate-800 tracking-wide">
            حالیہ ترین اپڈیٹس (Latest Additions)
          </h2>
        </div>

        {loading ? (
          <div className="flex gap-6 overflow-x-hidden">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="min-w-[280px] bg-white rounded-xl p-4 border border-black/5 space-y-4 shadow-sm">
                <div className="w-full h-64 rounded skeleton" />
                <div className="h-4 w-1/2 rounded skeleton" />
              </div>
            ))}
          </div>
        ) : latestNovels.length === 0 ? (
          <div className="text-center py-6 text-slate-500 text-sm italic">
            کوئی حالیہ ناول اپ لوڈ نہیں کیا گیا
          </div>
        ) : (
          <div
            id="latest-novels-scroll"
            className="flex gap-6 overflow-x-auto pb-6 scrollbar-thin scrollbar-track-transparent scrollbar-thumb-[#8b0000] snap-x"
          >
            {latestNovels.map((novel) => (
              <div
                key={novel.id}
                id={`latest-card-${novel.id}`}
                className="min-w-[285px] max-w-[285px] bg-white border border-black/5 hover:border-[#8b0000]/30 hover:shadow-xl rounded-xl overflow-hidden transition-all duration-300 snap-start flex flex-col justify-between"
              >
                <div>
                  <div className="relative aspect-[16/9] m-3 overflow-hidden bg-slate-100 rounded-lg shadow-md book-shadow">
                    {renderBookCover(novel)}
                    <span className="absolute bottom-2 right-2 text-[9px] bg-white/90 text-[#8b0000] border border-[#8b0000]/10 px-2 py-0.5 rounded font-mono font-bold shadow-sm">
                      {novel.parts} Parts
                    </span>
                  </div>

                  <div className="p-4 pt-1 text-right">
                    <h3 className="font-urdu text-base font-bold text-slate-800 truncate hover:text-[#8b0000] cursor-pointer" onClick={() => onNavigate('novel', novel.id)}>
                      {novel.title}
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-1 font-serif">
                      مصنف: <span className="text-slate-800 font-semibold">{novel.author}</span>
                    </p>
                  </div>
                </div>

                <div className="p-4 pt-0">
                  <button
                    id={`parho-latest-${novel.id}`}
                    onClick={() => onNavigate('novel', novel.id)}
                    className="w-full py-2 bg-[#8b0000] hover:bg-[#a00000]/90 text-white rounded-lg text-xs font-semibold tracking-wide transition-all duration-300 cursor-pointer shadow-sm"
                  >
                    پڑھیں (Parho)
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Decorative Brand Promise Banner */}
      <section className="bg-gradient-to-r from-white via-[#8b0000]/5 to-white border border-[#8b0000]/10 py-12 text-center max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 rounded-2xl shadow-sm">
        <div className="max-w-2xl mx-auto space-y-4">
          <Sparkles className="w-6 h-6 text-[#8b0000] mx-auto animate-pulse" />
          <p className="font-serif italic text-lg text-[#8b0000] font-bold">
            &quot;قلم سے دل تک کا ایک اچھوتا اور جذباتی سفر&quot;
          </p>
          <p className="text-xs text-slate-600 leading-relaxed max-w-lg mx-auto">
            Urdu novels are the representation of values, deep human desires, and spiritual alignment. We host exclusively verified scripts, premium page loaders, and customized responsive reading settings.
          </p>
        </div>
      </section>
    </div>
  );
}
