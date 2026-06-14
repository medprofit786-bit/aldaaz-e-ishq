import { useState, useEffect } from 'react';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase-config';
import { Novel } from '../types';
import { Search, Sliders, BookOpen, AlertCircle } from 'lucide-react';

interface NovelsViewProps {
  onNavigate: (view: string, targetId?: string) => void;
}

export default function NovelsView({ onNavigate }: NovelsViewProps) {
  const [novels, setNovels] = useState<Novel[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6; // Set to 6 to make pagination beautifully prominent and testable!

  useEffect(() => {
    const q = query(collection(db, 'novels'), orderBy('order', 'asc'));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const novelsList = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        })) as Novel[];
        setNovels(novelsList);
        setLoading(false);
      },
      (error) => {
        setLoading(false);
        handleFirestoreError(error, OperationType.GET, 'novels');
      }
    );
    return () => unsubscribe();
  }, []);

  const genres = [
    { label: 'سب ناولز (All)', value: 'All' },
    { label: 'رومانوی (Romance)', value: 'Romance' },
    { label: 'سسپنس (Drama)', value: 'Drama' },
    { label: 'غمگین (Sad Ending)', value: 'Sad Ending' },
    { label: 'خوشگوار (Happy Ending)', value: 'Happy Ending' },
    { label: 'جاری (Ongoing)', value: 'Ongoing' },
    { label: 'مکمل (Complete)', value: 'Complete' },
  ];

  // Filtering Logic
  const filteredNovels = novels.filter((novel) => {
    // 1. Search term match (Title / Author / Tagline)
    const matchesSearch =
      novel.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      novel.author.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (novel.tagline && novel.tagline.toLowerCase().includes(searchTerm.toLowerCase()));

    // 2. Active category badge checks
    if (!matchesSearch) return false;
    if (activeFilter === 'All') return true;
    
    // Status filter
    if (activeFilter === 'Ongoing') return novel.status === 'ongoing';
    if (activeFilter === 'Complete') return novel.status === 'complete';
    
    // Genre array matching
    return novel.genre && novel.genre.some(g => g.toLowerCase() === activeFilter.toLowerCase());
  });

  // Pagination bounds calculation
  const totalPages = Math.ceil(filteredNovels.length / itemsPerPage);
  const pageIndexStart = (currentPage - 1) * itemsPerPage;
  const paginatedNovels = filteredNovels.slice(pageIndexStart, pageIndexStart + itemsPerPage);

  // Reset page index on filter/search change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, activeFilter]);

  const renderBookCover = (novel: Novel) => {
    if (novel.coverImageUrl && (novel.coverImageUrl.startsWith('http') || novel.coverImageUrl.startsWith('data:'))) {
      return (
        <img
          src={novel.coverImageUrl}
          alt={novel.title}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
          onError={(e) => {
            (e.target as HTMLElement).style.display = 'none';
            const fallback = (e.target as HTMLElement).nextElementSibling;
            if (fallback) fallback.classList.remove('hidden');
          }}
        />
      );
    }

    return (
      <div className="w-full h-full bg-gradient-to-br from-[#fcfaf6] to-[#eae5da] border-l-4 border-[#8b0000] flex flex-col justify-between p-4 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_120%,rgba(139,0,0,0.15),transparent)] pointer-events-none" />
        <div className="self-end border border-[#dfbb5c]/40 px-2 py-0.5 rounded text-[9px] font-mono tracking-widest text-[#8b0000] uppercase font-bold bg-white/50">
          {novel.status === 'complete' ? 'COMPLETE' : 'ONGOING'}
        </div>
        <div className="space-y-1">
          <p className="font-serif leading-relaxed text-right text-base font-bold text-[#8b0000]">
            {novel.title}
          </p>
          <p className="text-right text-[11px] text-slate-600 font-sans font-medium">
            {novel.author}
          </p>
        </div>
        <div className="flex justify-between items-center z-10">
          <span className="text-[10px] text-[#8b0000]/75 font-mono font-bold">
            {novel.parts} Parts
          </span>
          <BookOpen className="w-4 h-4 text-[#8b0000]/60" />
        </div>
      </div>
    );
  };

  return (
    <div id="novels-view" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      {/* Title block */}
      <div className="text-center space-y-2 mt-8">
        <h1 className="text-3xl sm:text-5xl font-bold font-urdu text-slate-800 tracking-wide py-2">
          ناولز کا خزانہ (Library)
        </h1>
        <p className="text-sm text-slate-600 max-w-lg mx-auto">
          محبت، معمہ اور رشتوں کے جذبات پر مشتمل مکمل اور جاری ناولز کی مکمل فہرست۔
        </p>
      </div>

      {/* Search and Filters Segment */}
      <div className="bg-white border border-black/5 rounded-2xl p-6 shadow-md space-y-6">
        <div className="flex flex-col md:flex-row gap-4 items-center">
          {/* Search Box Inputs */}
          <div className="relative w-full md:flex-1">
            <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              id="search-input"
              type="text"
              placeholder="ناول کا نام یا مصنف کا نام تلاش کریں... (Search by title or author)"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-6 pr-12 py-3 bg-[#fcfaf6] border border-[#dfbb5c]/40 focus:border-[#8b0000] focus:ring-1 focus:ring-[#8b0000] rounded-xl text-sm text-slate-800 placeholder-slate-400 outline-none transition-all text-right"
              dir="rtl"
            />
          </div>
          <div className="flex items-center gap-2 text-xs font-mono text-[#8b0000] bg-[#8b0000]/10 px-3 py-2 rounded-lg border border-[#dfbb5c]/30 self-stretch md:self-auto justify-center font-bold">
            <Sliders className="w-4 h-4" />
            <span>{filteredNovels.length} Items Found</span>
          </div>
        </div>

        {/* Filter Categories buttons list */}
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {genres.map((g) => {
            const isSelected = activeFilter === g.value;
            return (
              <button
                key={g.value}
                id={`filter-btn-${g.value}`}
                onClick={() => setActiveFilter(g.value)}
                className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm transition-all duration-300 font-medium cursor-pointer ${
                  isSelected
                    ? 'bg-[#8b0000] text-white border border-[#dfbb5c]/30 shadow-md'
                    : 'bg-[#fcfaf6] text-slate-600 border border-black/10 hover:border-[#8b0000]/30 hover:bg-[#8b0000]/5 hover:text-[#8b0000]'
                }`}
              >
                {g.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Novel Cards Grid lists */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="bg-white border border-black/5 rounded-2xl p-4 space-y-4 shadow-sm">
              <div className="w-full h-80 rounded-xl skeleton" />
              <div className="h-6 w-2/3 rounded skeleton" />
              <div className="h-4 w-1/2 rounded skeleton" />
              <div className="h-10 w-full rounded skeleton" />
            </div>
          ))}
        </div>
      ) : paginatedNovels.length === 0 ? (
        <div id="no-novels-match" className="text-center py-20 bg-white border border-black/5 rounded-2xl p-8 max-w-md mx-auto space-y-4 shadow-md">
          <AlertCircle className="w-12 h-12 text-[#8b0000] mx-auto" />
          <h3 className="font-serif text-lg text-slate-800 font-semibold">کوئی ناول نہیں ملا</h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Aapki search ya select kiye gaye filter ke mutabiq koi novel library mein daryaft nahi ho saka.
          </p>
          <button
            onClick={() => {
              setSearchTerm('');
              setActiveFilter('All');
            }}
            className="px-6 py-2.5 bg-[#8b0000] text-white hover:bg-[#a00000]/90 rounded-xl text-xs font-semibold cursor-pointer"
          >
            فلٹر ختم کریں (Clear Filters)
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {paginatedNovels.map((novel) => (
            <div
              key={novel.id}
              id={`novel-card-${novel.id}`}
              className="group bg-white border border-black/5 hover:border-[#8b0000]/30 rounded-2xl overflow-hidden shadow-md hover:shadow-xl transition-all duration-500 hover:-translate-y-1 flex flex-col justify-between"
            >
              <div>
                {/* Visual Cover Header */}
                <div className="relative aspect-[16/9] overflow-hidden bg-slate-100 m-4 rounded-xl book-shadow">
                  {renderBookCover(novel)}
                  {/* Status Tag Overlay */}
                  <span className={`absolute top-3 left-3 text-[10px] font-semibold tracking-wider px-2.5 py-1 rounded bg-white/90 shadow-md border ${
                    novel.status === 'complete' 
                      ? 'border-[#8b0000]/30 text-[#8b0000]' 
                      : 'border-[#dfbb5c]/50 text-amber-900'
                  }`}>
                    {novel.status === 'complete' ? 'Complete' : 'Ongoing'}
                  </span>
                </div>

                {/* Info Text layout descriptors */}
                <div className="p-6 pt-1 text-right space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs bg-[#8b0000]/10 text-[#8b0000] px-2.5 py-1 rounded-md border border-[#dfbb5c]/30 font-bold">
                      {novel.parts} Parts
                    </span>
                    <h3 className="font-urdu text-xl font-bold text-slate-800 group-hover:text-[#8b0000] transition-colors leading-relaxed truncate">
                      {novel.title}
                    </h3>
                  </div>
                  <p className="text-xs text-slate-500 font-serif">
                    مصنف: <span className="text-slate-800 font-semibold">{novel.author}</span>
                  </p>
                  
                  {/* Genre Badges list items */}
                  <div className="flex flex-wrap gap-1 justify-end pt-1">
                    {novel.genre && novel.genre.map((g) => (
                      <span key={g} className="text-[10px] bg-[#fcfaf6] hover:bg-[#8b0000]/5 text-slate-600 px-2 py-0.5 rounded border border-black/5 font-semibold">
                        {g}
                      </span>
                    ))}
                  </div>

                  {/* Tagline or summary section description */}
                  <p className="text-xs text-slate-600 text-right leading-relaxed h-10 overflow-hidden line-clamp-2">
                    {novel.tagline || novel.summary}
                  </p>
                </div>
              </div>

              {/* Action Button Bottom row anchor */}
              <div className="p-6 pt-0">
                <button
                  id={`read-btn-${novel.id}`}
                  onClick={() => onNavigate('novel', novel.id)}
                  className="w-full py-3 bg-[#8b0000] hover:bg-[#a00000]/90 text-white rounded-xl text-xs font-semibold tracking-wider transition-all duration-300 shadow-sm cursor-pointer"
                >
                  پڑھیں (Parho)
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination control overlay segment */}
      {totalPages > 1 && (
        <div id="pagination-controls" className="flex items-center justify-center gap-3 pt-6 border-t border-[#8b0000]/10">
          <button
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="px-4 py-2 bg-white border border-black/10 text-xs text-slate-600 rounded-lg hover:border-[#8b0000] hover:text-[#8b0000] transition-all disabled:opacity-35 disabled:pointer-events-none cursor-pointer shadow-sm"
          >
            « Previous Page
          </button>
          
          <div className="flex items-center gap-1.5 text-xs font-mono">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNumber) => (
              <button
                key={pageNumber}
                onClick={() => setCurrentPage(pageNumber)}
                className={`w-9 h-9 rounded-lg border font-medium transition-all cursor-pointer ${
                  currentPage === pageNumber
                    ? 'bg-[#8b0000] border-[#8b0000] text-white font-bold shadow-md'
                    : 'bg-white border-black/10 text-slate-650 hover:border-[#8b0000]/40 hover:text-[#8b0000]'
                }`}
              >
                {pageNumber}
              </button>
            ))}
          </div>

          <button
            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
            className="px-4 py-2 bg-white border border-black/10 text-xs text-slate-600 rounded-lg hover:border-[#8b0000] hover:text-[#8b0000] transition-all disabled:opacity-35 disabled:pointer-events-none cursor-pointer shadow-sm"
          >
            Next Page »
          </button>
        </div>
      )}
    </div>
  );
}
