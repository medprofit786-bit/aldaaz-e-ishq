import { useState, useEffect } from 'react';
import { collection, onSnapshot, query, orderBy, limit } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase-config';
import { Novel } from '../types';
import { BookOpen, Sparkles, Flame, Clock, ChevronRight } from 'lucide-react';
import { motion } from 'motion/react';

interface HomeViewProps {
  onNavigate: (view: string, targetId?: string) => void;
}

export default function HomeView({ onNavigate }: HomeViewProps) {
  const [featuredNovels, setFeaturedNovels] = useState<Novel[]>([]);
  const [latestNovels, setLatestNovels] = useState<Novel[]>([]);
  const [headerNovel, setHeaderNovel] = useState<Novel | null>(null);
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

    // 3. Fetch header featured novel
    const allQuery = query(collection(db, 'novels'));
    const unsubscribeHeader = onSnapshot(
      allQuery,
      (snapshot) => {
        const novelsList = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        })) as Novel[];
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

    return () => {
      unsubscribeFeatured();
      unsubscribeLatest();
      unsubscribeHeader();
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
        className="relative w-full min-h-[580px] lg:h-[80vh] flex flex-col md:flex-row items-center justify-between px-6 md:px-16 overflow-hidden bg-[#0a0a0a] border-b border-white/5"
      >
        {/* Decorative Ambient Lighting */}
        <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-l from-[#8b0000]/25 to-transparent pointer-events-none" />
        <div className="absolute -bottom-20 -right-20 w-96 h-96 bg-[#c9a84c]/5 rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute top-[10%] left-[10%] w-[300px] h-[300px] bg-[#8b0000]/10 rounded-full blur-[100px] pointer-events-none" />

        {/* Left Side Content Box */}
        <div className="relative z-10 w-full md:w-2/3 text-left space-y-6 py-10 md:py-0">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1 }}
            className="space-y-4"
          >
            {/* Elegant Golden Tag line */}
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#8b0000]/15 border border-[#c9a84c]/20 rounded-full text-[#c9a84c] text-xs font-serif uppercase tracking-wider mb-2">
              <Sparkles className="w-3.5 h-3.5 animate-pulse text-[#c9a84c]" />
              رومانوی افسانوں کا مرکز • Urdu Novel Portal
            </div>

            {/* Cinematic Large Headline precisely matching the design */}
            <h1 className="text-5xl sm:text-7xl font-bold font-serif leading-none tracking-tight text-white">
              <span className="text-[#c9a84c]">Mohabbat</span> Ki <br/>Kahaniyan
            </h1>

            {/* Urdu Subtitle */}
            <h2 className="text-2xl sm:text-3.5xl font-bold font-urdu text-gray-300 leading-normal pt-1 flex items-center gap-2">
              محبت کی کہانیاں
              <span className="text-xs font-serif font-light text-gray-500 italic uppercase tracking-wider hidden sm:inline">&quot;Ishq, Ehsaas, aur Junoon se bhari nayi dunya&quot;</span>
            </h2>

            <p className="text-sm sm:text-base text-[#888888] italic max-w-lg leading-relaxed font-serif">
              Experience the depth of emotions through the finest Urdu literature. Professional, cinematic, and deeply romantic stories delivered to your screen.
            </p>
          </motion.div>

          {/* Action buttons */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6, duration: 0.8 }}
            className="flex flex-wrap gap-4 pt-4"
          >
            <button
              id="hero-read-novels"
              onClick={() => onNavigate('novels')}
              className="px-8 py-3.5 bg-[#8b0000] hover:bg-[#a00000] text-white rounded-sm font-bold tracking-widest text-xs transition-all shadow-xl shadow-[#8b0000]/30 transform hover:-translate-y-0.5 active:translate-y-0 uppercase"
            >
              ناولز پڑھیں (Novels Parho)
            </button>
            <button
              id="hero-admin-write"
              onClick={() => onNavigate('admin')}
              className="px-8 py-3.5 border border-[#c9a84c] text-[#c9a84c] hover:bg-[#c9a84c]/10 rounded-sm font-bold tracking-widest text-xs transition-all transform hover:-translate-y-0.5 active:translate-y-0 uppercase"
            >
              نیا ناول شامل کریں (Add Novel)
            </button>
          </motion.div>
        </div>

        {/* Right Side Book Cover Card (dynamically selected, shown on MD/LG screens) */}
        <div className="hidden md:flex w-full md:w-1/3 justify-center z-10 pr-4">
          {headerNovel ? (
            <div 
              className="w-68 h-[380px] bg-[#1a1a2e]/95 rounded-2xl border border-white/10 shadow-2xl overflow-hidden transform rotate-3 hover:rotate-1 hover:scale-105 transition-all duration-500 cursor-pointer flex flex-col justify-between group" 
              onClick={() => onNavigate('novel', headerNovel.id)}
            >
              {/* Cover representation */}
              <div className="h-[230px] relative overflow-hidden bg-black flex-shrink-0">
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
                <div className={`absolute inset-0 bg-gradient-to-br from-[#8b0000] to-[#1a1a2e] flex flex-col justify-end p-6 ${headerNovel.coverImageUrl ? 'hidden' : ''}`}>
                  <div className="absolute top-4 right-4 bg-black/60 backdrop-blur-md text-[9px] text-[#c9a84c] px-2 py-0.5 rounded uppercase border border-[#c9a84c]/30 font-mono">Special Edit</div>
                  <span className="text-[10px] uppercase tracking-widest text-[#c9a84c]/70 mb-1 font-mono">الفاظِ عشق</span>
                  <h3 className="text-2xl font-bold text-white font-urdu leading-tight">{headerNovel.title}</h3>
                </div>

                {/* Overlays */}
                <div className="absolute top-3 right-3 bg-black/75 backdrop-blur-md text-[9px] text-[#c9a84c] px-2.5 py-1 rounded-lg uppercase border border-[#c9a84c]/20 font-mono tracking-wider">
                  ہیڈر فیسٹیول (MAIN NOVEL)
                </div>
              </div>

              {/* Text content details */}
              <div className="p-4 flex-grow flex flex-col justify-between bg-black/40 text-right">
                <div className="space-y-1">
                  <h3 className="text-lg font-bold text-white font-urdu leading-none">{headerNovel.title}</h3>
                  <p className="text-xs text-[#c9a84c] font-urdu">تحریر: {headerNovel.author}</p>
                  <p className="text-[11px] text-gray-400 font-urdu line-clamp-2 leading-relaxed pt-1">
                    {headerNovel.tagline || headerNovel.summary}
                  </p>
                </div>
                
                <div className="flex justify-between items-center text-xs border-t border-white/5 pt-2 mt-2">
                  <span className="text-[10px] px-2 py-0.5 bg-[#c9a84c]/15 text-[#c9a84c] rounded border border-[#c9a84c]/10 font-mono text-left">
                    {headerNovel.status === 'complete' ? 'Complete' : 'Ongoing'}
                  </span>
                  <span className="font-mono text-gray-500 text-[10px]">{headerNovel.parts} Parts</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="w-68 h-88 bg-[#1a1a2e]/90 rounded-xl border border-white/10 shadow-2xl overflow-hidden transform rotate-3 hover:rotate-1 hover:scale-105 transition-all duration-500 cursor-pointer" onClick={() => onNavigate('novels')}>
              <div className="h-2/3 bg-gradient-to-b from-[#8b0000] to-[#1a1a2e] p-6 flex flex-col justify-end relative">
                <div className="absolute top-4 right-4 bg-black/60 backdrop-blur-md text-[9px] text-[#c9a84c] px-2 py-0.5 rounded uppercase border border-[#c9a84c]/30 font-mono">Featured Monthly</div>
                <span className="text-[10px] uppercase tracking-widest text-white/50 mb-1 font-mono">Romance Novel</span>
                <h3 className="text-2xl font-bold text-white font-serif leading-none">Junoon-e-Ishq</h3>
              </div>
              <div className="p-4 space-y-2">
                <p className="text-xs text-[#888888] line-clamp-2 leading-relaxed">
                  A timeless tale of obsession and sacrifice. Experience Pakistani and Urdu romantic library assets.
                </p>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-[10px] px-2 py-1 bg-[#c9a84c]/15 text-[#c9a84c] rounded border border-[#c9a84c]/10 font-mono">Complete</span>
                  <span className="font-mono text-gray-500 text-[10px]">Premium Script</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Ambient fade divider */}
        <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-[#0a0a0a] to-transparent pointer-events-none" />
      </section>

      {/* Featured Section (Pasandida Novels) */}
      <section id="featured-novels-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row items-center justify-between border-b border-[#8b0000]/20 pb-4 mb-10 text-right">
          <div className="flex items-center gap-2 mb-2 sm:mb-0">
            <Flame className="w-5 h-5 text-[#c9a84c]" />
            <h2 className="text-xl font-medium font-sans text-[#c9a84c] uppercase tracking-wider">
              Pasandida Novels
            </h2>
          </div>
          <h2 className="text-2xl sm:text-3.5xl font-bold font-urdu text-white tracking-wide">
            پسندیدہ ناولز (Featured Collection)
          </h2>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {[1, 2, 3].map((n) => (
              <div key={n} className="bg-[#1a1a2e] rounded-2xl p-4 border border-white/5 space-y-4">
                <div className="w-full h-80 rounded-xl skeleton" />
                <div className="h-6 w-2/3 rounded skeleton" />
                <div className="h-4 w-1/2 rounded skeleton" />
                <div className="h-10 w-full rounded skeleton" />
              </div>
            ))}
          </div>
        ) : featuredNovels.length === 0 ? (
          <div className="text-center py-16 bg-[#1a1a2e]/30 border border-[#8b0000]/10 rounded-2xl p-8 max-w-xl mx-auto space-y-4">
            <BookOpen className="w-12 h-12 text-[#c9a84c]/65 mx-auto" />
            <h3 className="font-serif text-lg text-white font-semibold">کوئی ناول ابھی موجود نہیں ہے</h3>
            <p className="text-sm text-gray-400 leading-relaxed">
              Admin panel par jaakar novel add karein ya seed data button par click karke default novels load karein.
            </p>
            <button
              onClick={() => onNavigate('admin')}
              className="px-6 py-2.5 bg-[#8b0000] border border-[#c9a84c]/20 text-[#c9a84c] rounded-lg text-xs hover:bg-[#8b0000]/80 transition-colors"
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
                className="group bg-[#1a1a2ebd] border border-white/5 hover:border-[#c9a84c]/30 rounded-2xl overflow-hidden shadow-lg hover:shadow-2xl hover:shadow-[#8b0000]/15 transition-all duration-500 hover:-translate-y-1"
              >
                {/* Book Cover Container with 3D shadows */}
                <div className="relative aspect-[16/9] overflow-hidden bg-[#0d0d1a] m-4 rounded-xl book-shadow">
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
                  <span className={`absolute top-3 left-3 text-[10px] font-semibold tracking-wider px-2.5 py-1 rounded bg-[#0a0a0af0] text-shadow border ${
                    novel.status === 'complete' 
                      ? 'border-[#c9a84c]/40 text-[#c9a84c]' 
                      : 'border-[#8b0000]/40 text-[#ff4d4d]'
                  }`}>
                    {novel.status === 'complete' ? 'Complete' : 'Ongoing'}
                  </span>
                </div>

                {/* Info Text */}
                <div className="p-6 pt-2 text-right space-y-3">
                  <h3 className="font-urdu text-xl font-bold text-white group-hover:text-[#c9a84c] transition-colors leading-relaxed">
                    {novel.title}
                  </h3>
                  <p className="text-xs text-gray-400 font-serif">
                    مصنف: <span className="text-gray-200 font-medium">{novel.author}</span>
                  </p>
                  
                  {/* Tagline or summary preview */}
                  <p className="text-xs text-gray-400 text-right leading-relaxed h-10 overflow-hidden line-clamp-2">
                    {novel.tagline || novel.summary}
                  </p>

                  <div className="pt-3 flex gap-2">
                    <button
                      id={`read-featured-${novel.id}`}
                      onClick={() => onNavigate('novel', novel.id)}
                      className="w-full py-3 bg-[#8b0000]/20 hover:bg-[#8b0000]/45 border border-[#8b0000]/30 hover:border-[#c9a84c] text-white hover:text-[#c9a84c] rounded-xl text-xs font-semibold tracking-wider transition-all duration-300"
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

      {/* Latest Novels Section with Touch/Horizontal view */}
      <section id="latest-novels-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row items-center justify-between border-b border-[#8b0000]/20 pb-4 mb-10 text-right">
          <div className="flex items-center gap-2 mb-2 sm:mb-0">
            <Clock className="w-5 h-5 text-[#c9a84c]" />
            <span className="text-xl font-medium font-sans text-[#c9a84c] uppercase tracking-wider">
              Latest Novels
            </span>
          </div>
          <h2 className="text-2xl sm:text-3.5xl font-bold font-urdu text-white tracking-wide">
            حالیہ ترین اپڈیٹس (Latest Additions)
          </h2>
        </div>

        {loading ? (
          <div className="flex gap-6 overflow-x-hidden">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="min-w-[280px] bg-[#1a1a2e] rounded-xl p-4 border border-white/5 space-y-4">
                <div className="w-full h-64 rounded skeleton" />
                <div className="h-4 w-1/2 rounded skeleton" />
              </div>
            ))}
          </div>
        ) : latestNovels.length === 0 ? (
          <div className="text-center py-6 text-gray-500 text-sm italic">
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
                className="min-w-[285px] max-w-[285px] bg-[#1a1a2ebd] border border-white/5 hover:border-[#c9a84c]/20 hover:shadow-xl rounded-xl overflow-hidden transition-all duration-300 snap-start flex flex-col justify-between"
              >
                <div>
                  <div className="relative aspect-[16/9] m-3 overflow-hidden bg-[#0a0a0d] rounded-lg shadow-md book-shadow">
                    {renderBookCover(novel)}
                    <span className="absolute bottom-2 right-2 text-[9px] bg-[#1a1a2ef0] text-gray-300 border border-white/10 px-2 py-0.5 rounded uppercase">
                      {novel.parts} Parts
                    </span>
                  </div>

                  <div className="p-4 pt-1 text-right">
                    <h3 className="font-urdu text-base font-bold text-white truncate hover:text-[#c9a84c] cursor-pointer" onClick={() => onNavigate('novel', novel.id)}>
                      {novel.title}
                    </h3>
                    <p className="text-[11px] text-gray-400 mt-1 font-serif">
                      مصنف: <span className="text-gray-300">{novel.author}</span>
                    </p>
                  </div>
                </div>

                <div className="p-4 pt-0">
                  <button
                    id={`parho-latest-${novel.id}`}
                    onClick={() => onNavigate('novel', novel.id)}
                    className="w-full py-2 bg-[#8b0000]/15 hover:bg-[#8b0000]/40 text-[#c9a84c] border border-[#8b0000]/20 hover:border-[#c9a84c] rounded-lg text-xs font-semibold tracking-wide transition-all duration-300"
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
      <section className="bg-gradient-to-r from-[#1a1a2e]/30 via-[#8b0000]/10 to-[#1a1a2e]/30 border-y border-[#8b0000]/10 py-12 text-center max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 rounded-2xl">
        <div className="max-w-2xl mx-auto space-y-4">
          <Sparkles className="w-6 h-6 text-[#c9a84c] mx-auto animate-pulse" />
          <p className="font-serif italic text-lg text-white">
            &quot;قلم سے دل تک کا ایک اچھوتا اور جذباتی سفر&quot;
          </p>
          <p className="text-xs text-gray-400 leading-relaxed max-w-lg mx-auto">
            Urdu novels are the representation of values, deep human desires, and spiritual alignment. We host exclusively verified scripts, premium page loaders, and customized responsive reading settings.
          </p>
        </div>
      </section>
    </div>
  );
}
