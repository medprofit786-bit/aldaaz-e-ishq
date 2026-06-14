import { useState, useEffect } from 'react';
import { doc, onSnapshot, collection, getDocs } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase-config';
import { Novel } from '../types';
import { BookOpen, X, ArrowLeft, Play, Bookmark, BookMarked, Download, FileText, Sparkles } from 'lucide-react';
// @ts-ignore
import mammoth from 'mammoth';

interface NovelDetailViewProps {
  novelId: string;
  onNavigate: (view: string, targetId?: string) => void;
}

export default function NovelDetailView({ novelId, onNavigate }: NovelDetailViewProps) {
  const [novel, setNovel] = useState<Novel | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Modals & Reading triggers
  const [showSummaryModal, setShowSummaryModal] = useState(true);
  const [isReadingPdf, setIsReadingPdf] = useState(false);
  const [selectedPart, setSelectedPart] = useState<number | null>(null);
  
  // Docx Conversion states
  const [docxHtml, setDocxHtml] = useState<string>('');
  const [docxLoading, setDocxLoading] = useState<boolean>(false);
  const [docxError, setDocxError] = useState<string>('');
  
  // Related novels lists resolved
  const [allNovels, setAllNovels] = useState<Novel[]>([]);
  const [relatedNovels, setRelatedNovels] = useState<Novel[]>([]);

  // 1. Fetch current novel doc
  useEffect(() => {
    setLoading(true);
    setIsReadingPdf(false);
    setSelectedPart(null);
    setShowSummaryModal(true); // show modal whenever user lands on a new novel details view!

    const novelRef = doc(db, 'novels', novelId);
    const unsubscribe = onSnapshot(
      novelRef,
      (docSnap) => {
        if (docSnap.exists()) {
          setNovel({ id: docSnap.id, ...docSnap.data() } as Novel);
        } else {
          setNovel(null);
        }
        setLoading(false);
      },
      (error) => {
        setLoading(false);
        handleFirestoreError(error, OperationType.GET, `novels/${novelId}`);
      }
    );

    return () => unsubscribe();
  }, [novelId]);

  // 2. Fetch all novels to resolve relation mappings
  useEffect(() => {
    const fetchAllList = async () => {
      try {
        const snap = await getDocs(collection(db, 'novels'));
        const list = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Novel));
        setAllNovels(list);
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, 'novels');
      }
    };
    fetchAllList();
  }, []);

  // 3. Resolve manual relationship settings
  useEffect(() => {
    if (novel && allNovels.length > 0) {
      const matchIds = novel.relatedNovels || [];
      const resolved = allNovels.filter(n => n.id !== novel.id && matchIds.includes(n.id));
      setRelatedNovels(resolved);
    } else {
      setRelatedNovels([]);
    }
  }, [novel, allNovels]);

  // 4. Online DOCX reader conversion effect
  useEffect(() => {
    if (isReadingPdf && novel?.pdfUrl && (novel.pdfUrl.endsWith('.docx') || novel.pdfUrl.endsWith('.doc') || novel.pdfUrl.toLowerCase().includes('.docx') || novel.pdfUrl.toLowerCase().includes('.doc') || novel.pdfUrl.startsWith('data:application/vnd.openxmlformats-officedocument'))) {
      setDocxLoading(true);
      setDocxHtml('');
      setDocxError('');
      
      const loadDocxFile = async () => {
        try {
          let arrayBuffer: ArrayBuffer;
          
          if (novel.pdfUrl.startsWith('data:')) {
            const base64Data = novel.pdfUrl.split(',')[1];
            if (!base64Data) {
              throw new Error('دستاویز کی بائنری فائل درست نہیں ہے۔ (Invalid Base64 Data)');
            }
            const binaryString = window.atob(base64Data);
            const len = binaryString.length;
            const bytes = new Uint8Array(len);
            for (let i = 0; i < len; i++) {
              bytes[i] = binaryString.charCodeAt(i);
            }
            arrayBuffer = bytes.buffer;
          } else {
            const response = await fetch(novel.pdfUrl);
            if (!response.ok) {
              throw new Error(`انٹرنیٹ کنکشن کا مسئلہ یا فائل دستیاب نہیں ہے۔ (Error loading: ${response.statusText})`);
            }
            arrayBuffer = await response.arrayBuffer();
          }
          
          const result = await mammoth.convertToHtml({ arrayBuffer });
          if (result && result.value) {
            setDocxHtml(result.value);
          } else {
            setDocxHtml('<p style="text-align: center; color: #9ca3af; font-style: italic;">یہ دستاویز خالی معلوم ہوتی ہے یا اسے پڑھا نہیں جا سکا۔ (Document is empty or cannot be parsed)</p>');
          }
        } catch (err: any) {
          console.error('Error rendering Docx Word document inline:', err);
          setDocxError(err.message || 'آن لائن فائل لوڈ یا پروسیس نہیں ہو سکی۔ (Error parsing document)');
        } finally {
          setDocxLoading(false);
        }
      };
      
      loadDocxFile();
    }
  }, [isReadingPdf, novel?.pdfUrl]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 space-y-12">
        <div className="flex flex-col md:flex-row gap-12 items-center">
          <div className="w-80 h-96 skeleton rounded-2xl" />
          <div className="flex-1 space-y-6">
            <div className="h-10 w-2/3 skeleton rounded" />
            <div className="h-6 w-1/3 skeleton rounded" />
            <div className="h-20 w-full skeleton rounded" />
            <div className="h-12 w-48 skeleton rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (!novel) {
    return (
      <div className="max-w-md mx-auto text-center py-24 space-y-6">
        <BookMarked className="w-16 h-16 text-[#8b0000] mx-auto opacity-75" />
        <h2 className="text-2xl font-serif text-slate-800 font-bold">ناول دستیاب نہیں ہے!</h2>
        <p className="text-sm text-slate-600">
          Hum maazrat khwah hain, yeh novel ya tou dastyab nahi hai ya hata diya gaya hai.
        </p>
        <button
          onClick={() => onNavigate('novels')}
          className="px-6 py-3 bg-[#8b0000] hover:bg-[#a00000]/90 text-white rounded-xl text-xs font-semibold cursor-pointer"
        >
          تمام ناولز پر واپس جائیں (Go back to Novels)
        </button>
      </div>
    );
  }

  // Dynamic Part and Document Resolvers
  const currentPartUrl = novel.pdfUrl;
  const currentPartCover = novel.coverImageUrl;

  const renderBookCover = (item: Novel, sizeClasses = 'w-full h-full', customCover?: string) => {
    const coverUrl = customCover || item.coverImageUrl;
    if (coverUrl && (coverUrl.startsWith('http') || coverUrl.startsWith('data:'))) {
      return (
        <img
          src={coverUrl}
          alt={item.title}
          referrerPolicy="no-referrer"
          className={`${sizeClasses} object-cover`}
          onError={(e) => {
            (e.target as HTMLElement).style.display = 'none';
            const fallback = (e.target as HTMLElement).nextElementSibling;
            if (fallback) fallback.classList.remove('hidden');
          }}
        />
      );
    }

    return (
      <div className={`${sizeClasses} bg-gradient-to-br from-[#fcfaf6] to-[#eae5da] border-l-4 border-[#8b0000] flex flex-col justify-between p-4 relative overflow-hidden select-none`}>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_120%,rgba(139,0,0,0.15),transparent)] pointer-events-none" />
        <div className="self-end border border-[#dfbb5c]/40 px-2 py-0.5 rounded text-[9px] font-mono text-[#8b0000] uppercase font-bold bg-white/50">
          {item.status === 'complete' ? 'COMPLETE' : 'ONGOING'}
        </div>
        <div className="space-y-1">
          <p className="font-serif leading-relaxed text-right text-base font-bold text-[#8b0000]">
            {item.title}
          </p>
          <p className="text-right text-[11px] text-slate-600 font-medium">
            {item.author}
          </p>
        </div>
        <div className="flex justify-between items-center z-10">
          <span className="text-[10px] text-[#8b0000]/75 font-mono font-bold">
            {item.parts} Parts
          </span>
          <BookOpen className="w-4 h-4 text-[#8b0000]/60" />
        </div>
      </div>
    );
  };

  const isWordDoc = (url: string) => {
    if (!url) return false;
    const cleanUrl = url.split('?')[0].toLowerCase();
    return cleanUrl.endsWith('.docx') || cleanUrl.endsWith('.doc') || url.toLowerCase().includes('.docx') || url.toLowerCase().includes('.doc');
  };

  return (
    <div id="novel-detail-view" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-16">
      
      {/* 2. MAIN EMBEDDED PDF/WORD READER (conditionally rendered) */}
      {isReadingPdf && currentPartUrl ? (
        <div id="pdf-reader-module" className="bg-white border border-[#8b0000]/15 rounded-2xl p-6 shadow-xl space-y-4 text-right">
          <div className="flex items-center justify-between border-b border-[#8b0000]/20 pb-4">
            <button
              id="wapas-jao-pdf"
              onClick={() => setIsReadingPdf(false)}
              className="flex items-center gap-2 px-4 py-2.5 bg-[#8b0000] hover:bg-[#a00000]/90 rounded-xl text-xs font-semibold text-white transition-colors cursor-pointer shadow-sm"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>واپس جائیں (Wapas Jao)</span>
            </button>
            <div className="text-right">
              <h2 className="font-urdu text-lg font-bold text-slate-800 leading-tight">
                {novel.title} {selectedPart !== null ? ` - حصہ ${selectedPart}` : ''}
              </h2>
              <p className="text-xs text-[#8b0000] font-sans font-medium">
                مصنف: {novel.author} | {isWordDoc(currentPartUrl) ? 'Word Document (.docx / .doc)' : 'PDF Document'}
              </p>
            </div>
          </div>

          {/* PDF vs DOCX Frame display area */}
          <div className="relative w-full bg-[#fcfaf6] rounded-xl overflow-hidden border border-black/5 flex flex-col items-center justify-center p-2">
            {isWordDoc(currentPartUrl) ? (
              docxLoading ? (
                <div className="w-full flex flex-col items-center justify-center py-24 text-center space-y-6 bg-white rounded-lg border border-black/5 shadow-sm">
                  <div className="relative">
                    <div className="w-16 h-16 rounded-full border-4 border-[#8b0000]/15 border-t-[#8b0000] animate-spin" />
                    <BookOpen className="w-6 h-6 text-[#8b0000] absolute inset-0 m-auto animate-pulse" />
                  </div>
                  <div className="space-y-2">
                    <p className="font-urdu text-xl text-slate-800">براہِ کرم انتظار کریں...</p>
                    <p className="font-urdu text-sm text-[#8b0000]">ہم آپ کے لیے ناول تیار کر رہے ہیں (Converting Document Online)</p>
                  </div>
                </div>
              ) : docxError ? (
                <div className="w-full flex flex-col items-center justify-center py-12 px-4 text-center space-y-4 bg-white rounded-lg border border-red-200">
                  <div className="p-4 bg-red-50 border border-red-200 rounded-full text-red-600">
                    <FileText className="w-10 h-10" />
                  </div>
                  <div className="space-y-1 text-center">
                    <h3 className="font-serif font-bold text-slate-800 text-base">آن لائن ویور کا مسئلہ (Viewer Error)</h3>
                    <p className="text-xs text-slate-500 max-w-sm mx-auto">
                      {docxError}
                    </p>
                    <p className="text-xs text-red-700 font-urdu pt-2">
                      آپ اس ناول کو ڈاؤن لوڈ کر کے بھی پڑھ سکتے ہیں۔ (Direct download available below)
                    </p>
                  </div>
                  <a
                    href={currentPartUrl}
                    download
                    className="px-6 py-2.5 bg-[#8b0000] hover:bg-[#a00000]/90 text-white font-semibold rounded-lg text-xs flex items-center gap-2 transition-all shadow-sm font-sans"
                  >
                    <Download className="w-4 h-4" />
                    <span>ناول ڈاؤن لوڈ کریں (Download Document)</span>
                  </a>
                </div>
              ) : (
                <div className="w-full bg-[#fcfaf6] border border-[#dfbb5c]/35 rounded-xl overflow-hidden flex flex-col p-4 sm:p-8 text-right relative shadow-inner">
                  <style>{`
                    .docx-reader-content p {
                      margin-bottom: 2rem;
                      line-height: 2.6;
                      text-align: right;
                      font-family: 'Jameel Noori Nastaliq', 'Noto Nastaliq Urdu', 'Urdu', serif;
                      font-size: 1.35rem;
                      color: #271e1e;
                    }
                    @media (min-width: 640px) {
                      .docx-reader-content p {
                        font-size: 1.65rem;
                        line-height: 2.8;
                      }
                    }
                    .docx-reader-content table {
                      width: 100%;
                      margin: 1.5rem 0;
                      border-collapse: collapse;
                    }
                    .docx-reader-content td, .docx-reader-content th {
                      border: 1px solid rgba(0, 0, 0, 0.1);
                      padding: 0.5rem;
                      text-align: right;
                      color: #271e1e;
                    }
                  `}</style>

                  <div className="flex justify-between items-center pb-3 border-b border-black/5 mb-6 text-xs text-slate-500 font-sans">
                    <span className="flex items-center gap-1.5 text-[#8b0000] font-bold">
                      <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                      آن لائن ریڈر ایکٹو ہے (Ambient Online Reader Active - No Download Required)
                    </span>
                    <span className="bg-[#8b0000]/10 px-2.5 py-0.5 rounded border border-[#dfbb5c]/30 uppercase tracking-widest text-[9px] text-[#8b0000] font-bold">
                      Word Document (.docx)
                    </span>
                  </div>

                  {/* Fully formatted rendered HTML layout */}
                  <div 
                    id="docx-render-area" 
                    className="docx-reader-content w-full max-h-[75vh] min-h-[50vh] overflow-y-auto pr-2 select-text text-right shadow-inner"
                    style={{ direction: 'rtl' }}
                    dangerouslySetInnerHTML={{ __html: docxHtml }}
                  />
                </div>
              )
            ) : (
              <iframe
                id="pdf-frame-viewer"
                src={`${currentPartUrl}#toolbar=0&navpanes=0`}
                title={`${novel.title} Pdf Reader`}
                className="w-full h-[70vh] sm:h-[80vh] border-0 rounded-lg"
                allowFullScreen
              />
            )}
          </div>

          <div className="flex sm:flex-row flex-col justify-between items-center gap-4 pt-3 text-xs text-slate-500">
            <a
              href={currentPartUrl}
              target="_blank"
              rel="noopener noreferrer"
              referrerPolicy="no-referrer"
              className="flex items-center gap-2 text-[#8b0000] hover:underline px-4 py-2 rounded bg-[#8b0000]/5 border border-[#dfbb5c]/30 font-sans font-bold"
            >
              <Download className="w-4 h-4" />
              <span>الگ ونڈو میں مکمل فائل کھولیں (Open in New Tab)</span>
            </a>
            <span className="font-sans">Online Viewers utilize ambient document tools.</span>
          </div>
        </div>
      ) : (
        /* STANDARD NOVEL DETAILS VIEW BODY */
        <div id="novel-details-top" className="grid grid-cols-1 md:grid-cols-12 gap-12 items-start mt-8">
          
          {/* Cover image (col-span-4) */}
          <div className="md:col-span-4 flex justify-center w-full">
            <div className="w-full max-w-sm aspect-[16/9] overflow-hidden bg-[#fbf9f4] rounded-2xl book-shadow border border-black/5">
              {renderBookCover(novel, 'w-full h-full', currentPartCover || novel.coverImageUrl)}
            </div>
          </div>

          {/* Details column (col-span-8) */}
          <div className="md:col-span-8 text-right space-y-6">
            <button
              id="detail-back-button"
              onClick={() => onNavigate('novels')}
              className="inline-flex items-center gap-2 text-xs text-slate-600 hover:text-[#8b0000] transition-colors bg-white border border-black/10 rounded-lg px-3 py-1.5 shadow-sm cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              ناولز کی فہرست (All Novels)
            </button>

            {/* Headers */}
            <div className="space-y-2">
              <h1 className="text-3xl sm:text-5xl font-bold font-urdu text-slate-800 tracking-wide leading-snug py-2">
                {novel.title}
              </h1>
              <p className="text-sm text-slate-600 font-serif">
                تحریر: <span className="text-[#8b0000] font-semibold text-base">{novel.author}</span>
              </p>
            </div>

            {/* Badges / metadata */}
            <div className="flex flex-wrap gap-2.5 justify-end">
              <span className={`text-xs px-3 py-1 rounded bg-[#8b0000]/10 border font-bold ${
                novel.status === 'complete' 
                  ? 'border-[#dfbb5c]/40 text-[#8b0000]' 
                  : 'border-[#dfbb5c]/40 text-amber-900'
              }`}>
                {novel.status === 'complete' ? 'سلسلہ: مکمل (Complete)' : 'سلسلہ: جاری (Ongoing)'}
              </span>
              <span className="text-xs bg-white text-slate-700 px-3 py-1 rounded border border-black/10 font-medium shadow-sm">
                حصے: {novel.parts} Parts
              </span>
              <span className="text-xs bg-white text-slate-700 px-3 py-1 rounded border border-black/10 font-medium shadow-sm">
                ابواب: {novel.chapters} Chapters
              </span>
            </div>

            {/* Genres Tag list */}
            <div className="flex flex-wrap gap-2 justify-end">
              {novel.genre && novel.genre.map((tag) => (
                <span
                  key={tag}
                  className="text-xs px-3 py-1 rounded-full bg-[#8b0000]/5 border border-[#dfbb5c]/30 text-[#8b0000] font-semibold"
                >
                  {tag}
                </span>
              ))}
            </div>

            {/* Summary synopsis container */}
            <div className="bg-white border border-black/5 rounded-2xl p-6 sm:p-8 space-y-4 shadow-md">
              <h3 className="text-lg font-serif font-bold text-[#8b0000] border-b border-[#8b0000]/20 pb-2">
                خلاصہ (Summary)
              </h3>
              <p className="urdu-text text-slate-750 text-right whitespace-pre-line text-base sm:text-lg font-medium leading-relaxed">
                {novel.summary}
              </p>
            </div>

            {/* Status updates banner */}
            <div className="space-y-3">
              {novel.status === 'complete' ? (
                <div className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-5 text-right flex flex-col items-end gap-1.5 shadow-sm">
                  <div className="flex items-center gap-2 text-amber-950 font-urdu font-bold text-lg">
                    <span>✨ یہ کہانی مکمل ہے!</span>
                  </div>
                  <p className="font-urdu text-sm text-slate-700 leading-relaxed">
                    یہ کہانی مکمل اپلوڈ ہو چکی ہے، آپ آرام سے اسے پورا آن لائن پڑھ سکتے ہیں۔
                  </p>
                </div>
              ) : (
                <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-5 text-right flex flex-col items-end gap-1.5 shadow-sm">
                  <div className="flex items-center gap-2 text-red-950 font-urdu font-bold text-lg">
                    <span>📢 سلسلہ وار (جاری کہانی)</span>
                  </div>
                  <p className="font-urdu text-base text-slate-700 leading-relaxed">
                    اگلی کہانیوں اور حصوں کے لیے ساتھ رہیے!
                  </p>
                  <p className="text-xs text-slate-500 font-sans">
                    Stay tuned with us for upcoming new releases and chapters!
                  </p>
                </div>
              )}
            </div>

            {/* Main Action buttons row */}
            <div className="pt-4 flex flex-col sm:flex-row gap-4 justify-end">
              {novel.pdfUrl ? (
                <>
                  <button
                    id="parho-embedded-btn"
                    onClick={() => {
                      setIsReadingPdf(true);
                      window.scrollTo({ top: 350, behavior: 'smooth' });
                    }}
                    className="px-8 py-4 bg-[#8b0000] hover:bg-[#a00000]/90 text-white font-bold rounded-xl tracking-wider transition-all shadow-md flex items-center justify-center gap-3 cursor-pointer"
                  >
                    <BookOpen className="w-5 h-5" />
                    <span className="font-urdu">ناول آن لائن پڑھیں (Read Online)</span>
                  </button>

                  <a
                    id="pdf-blank-tab-link"
                    href={novel.pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    referrerPolicy="no-referrer"
                    className="px-6 py-4 bg-white border border-black/10 text-[#8b0000] rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-transform cursor-pointer shadow-sm hover:bg-[#8b0000]/5"
                  >
                    <FileText className="w-4 h-4" />
                    <span>فائل ڈاؤن لوڈ کریں (Download Document)</span>
                  </a>
                </>
              ) : (
                <div className="text-sm font-sans italic text-red-800 bg-red-50 px-4 py-3 rounded-lg border border-red-200">
                  اس ناول کی دستاویز / پی ڈی ایف دستیاب نہیں ہے۔ ایڈمن پینل سے فائل اپ لوڈ کریں۔
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 3. RELATED NOVELS (Milti Julti Novels Segment) */}
      <section id="related-novels-gallery" className="border-t border-[#8b0000]/20 pt-12 text-right">
        <div className="flex items-center gap-3 justify-end mb-8">
          <span className="text-xl font-medium font-sans text-[#8b0000] tracking-wider uppercase">
            Milti Julti Novels
          </span>
          <h2 className="text-2xl font-bold font-urdu text-slate-800">
            ملتی جلتی کہانیاں (Related Novels)
          </h2>
        </div>

        {relatedNovels.length === 0 ? (
          <div className="text-center py-6 text-slate-500 font-sans italic text-xs">
            کوئی ملا جلا ناول سیٹ نہیں کیا گیا (Admin sets this manually)
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {relatedNovels.map((item) => (
              <div
                key={item.id}
                id={`related-card-${item.id}`}
                onClick={() => onNavigate('novel', item.id)}
                className="group cursor-pointer bg-white border border-black/5 hover:border-[#8b0000]/30 rounded-xl overflow-hidden p-3 transition-all duration-300 hover:-translate-y-1 shadow-sm hover:shadow-md"
              >
                <div className="relative aspect-[16/9] overflow-hidden bg-slate-100 rounded-lg shadow-md book-shadow">
                  {renderBookCover(item)}
                </div>
                <div className="pt-3 text-right">
                  <h4 className="font-urdu text-sm font-bold text-slate-800 group-hover:text-[#8b0000] transition-colors leading-relaxed truncate">
                    {item.title}
                  </h4>
                  <p className="text-[10px] text-slate-500 font-serif font-medium">مصنف: {item.author}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 1. COMPULSORY VISUAL INITIAL POPUP SUMMARY SHOWING AUTOMATICALLY */}
      {showSummaryModal && (
        <div
          id="summary-popup-backdrop"
          onClick={() => setShowSummaryModal(false)}
          className="fixed inset-0 z-50 bg-[#000]/70 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-300"
        >
          {/* Modal Container */}
          <div
            id="summary-popup-dialog"
            onClick={(e) => e.stopPropagation()}
            className="relative bg-gradient-to-br from-[#fcfaf6] to-white border border-[#dfbb5c]/45 rounded-2xl p-6 sm:p-8 max-w-2xl w-full max-h-[85vh] overflow-y-auto shadow-2xl animate-in zoom-in-95 duration-350 text-right space-y-6"
          >
            {/* Close Cross icon */}
            <button
              onClick={() => setShowSummaryModal(false)}
              className="absolute left-4 top-4 p-2 rounded-full hover:bg-[#8b0000]/5 text-slate-505 hover:text-slate-800 transition-colors cursor-pointer"
              aria-label="Close Modal"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Core details row split */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center pt-2">
              
              {/* Cover visual (left equivalent in grid) */}
              <div className="sm:col-span-4 flex justify-center">
                <div className="w-full max-w-[220px] aspect-[16/9] overflow-hidden bg-[#fbf9f4] border border-black/5 rounded-xl book-shadow">
                  {renderBookCover(novel)}
                </div>
              </div>

              {/* Title descriptions (right equivalent) */}
              <div className="sm:col-span-8 space-y-3">
                <div className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-[#8b0000]/10 text-[#8b0000] text-[10px] font-sans font-bold uppercase rounded tracking-wider border border-[#dfbb5c]/35">
                  <Sparkles className="w-3 h-3 text-[#8b0000]" />
                  <span>Exclusive Summary Preview</span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold font-urdu text-slate-800 tracking-wide">
                  {novel.title}
                </h2>
                <p className="text-xs text-[#8b0000] font-serif font-bold">مصنف: {novel.author}</p>
                <div className="flex gap-2 justify-end text-[11px] text-slate-600 font-medium">
                  <span>حصے: {novel.parts} Parts</span>
                  <span>•</span>
                  <span>باب: {novel.chapters} Chapters</span>
                </div>
              </div>

            </div>

            {/* Detailed summary textbox scrolling */}
            <div className="bg-white border border-black/5 p-5 rounded-xl max-h-[30vh] overflow-y-auto text-right">
              <p className="urdu-text text-slate-700 text-sm sm:text-base leading-relaxed text-right font-medium">
                {novel.summary}
              </p>
            </div>

            {/* Double buttons block */}
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                id="modal-baad-mein"
                onClick={() => setShowSummaryModal(false)}
                className="w-full sm:flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-black/10 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer shadow-sm"
              >
                بعد میں پڑھیں (Baad Mein)
              </button>
              
              <button
                id="modal-parho-abhi"
                onClick={() => {
                  setShowSummaryModal(false);
                  setIsReadingPdf(true);
                  setSelectedPart(1);
                  window.scrollTo({ top: 350, behavior: 'smooth' });
                }}
                className="w-full sm:flex-1 py-3 bg-gradient-to-r from-[#8b0000] to-[#a00000] text-white font-bold rounded-xl text-xs sm:text-sm tracking-wide transition-all duration-300 shadow-md hover:brightness-115 cursor-pointer"
              >
                ابھی پڑھیں (Parho Abhi)
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
