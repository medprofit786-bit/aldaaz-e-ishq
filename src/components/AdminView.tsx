import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, doc, addDoc, updateDoc, deleteDoc, writeBatch } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { db, storage, handleFirestoreError, OperationType } from '../firebase-config';
import { Novel, Playlist } from '../types';
import { Lock, Plus, Pencil, Trash, Save, Sparkles, Upload, Loader2, Database, AlertTriangle, Eye, ArrowRight } from 'lucide-react';

interface AdminViewProps {
  onNavigate: (view: string, targetId?: string) => void;
}

export default function AdminView({ onNavigate }: AdminViewProps) {
  // Authentication parameters
  const [password, setPassword] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authError, setAuthError] = useState('');

  // Novels List & form controls
  const [novels, setNovels] = useState<Novel[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [currentNovelId, setCurrentNovelId] = useState<string | null>(null);

  // Form Field parameters
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [summary, setSummary] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [pdfUrl, setPdfUrl] = useState('');
  const [genre, setGenre] = useState<string[]>([]);
  const [parts, setParts] = useState(1);
  const [chapters, setChapters] = useState(10);
  const [status, setStatus] = useState<'complete' | 'ongoing'>('complete');
  const [featured, setFeatured] = useState(false);
  const [headerFeatured, setHeaderFeatured] = useState(false);
  const [relatedNovels, setRelatedNovels] = useState<string[]>([]);
  const [order, setOrder] = useState(1);
  const [tagline, setTagline] = useState('');

  // Playlist states
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [isEditingPlaylist, setIsEditingPlaylist] = useState(false);
  const [currentPlaylistId, setCurrentPlaylistId] = useState<string | null>(null);
  const [playlistName, setPlaylistName] = useState('');
  const [playlistDescription, setPlaylistDescription] = useState('');
  const [playlistNovelIds, setPlaylistNovelIds] = useState<string[]>([]);
  const [isSavingPlaylist, setIsSavingPlaylist] = useState(false);

  // Header configuration states
  const [selectedHeaderNovelId, setSelectedHeaderNovelId] = useState('');
  const [isSettingHeader, setIsSettingHeader] = useState(false);

  // Upload and Multi-part Modes
  const [selectedPartNumber, setSelectedPartNumber] = useState(1);

  // File Upload indicators
  const [uploadProgressCover, setUploadProgressCover] = useState(0);
  const [uploadProgressPdf, setUploadProgressPdf] = useState(0);
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [isUploadingPdf, setIsUploadingPdf] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  
  const allGenres = ['Romance', 'Drama', 'Sad Ending', 'Happy Ending'];

  // Subscribe to all novels in real-time
  useEffect(() => {
    if (!isAuthenticated) return;
    const unsubscribe = onSnapshot(
      collection(db, 'novels'),
      (snapshot) => {
        const list = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        })) as Novel[];
        setNovels(list.sort((a, b) => a.order - b.order));
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'novels');
      }
    );
    return () => unsubscribe();
  }, [isAuthenticated]);

  // Subscribe to all playlists in real-time
  useEffect(() => {
    if (!isAuthenticated) return;
    const unsubscribe = onSnapshot(
      collection(db, 'playlists'),
      (snapshot) => {
        const list = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        })) as Playlist[];
        setPlaylists(list.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'playlists');
      }
    );
    return () => unsubscribe();
  }, [isAuthenticated]);

  // Retrieve auth state from sessionStorage to keep active across quick hot-reloads
  useEffect(() => {
    const saved = sessionStorage.getItem('admin_authenticated');
    if (saved === 'true') {
      setIsAuthenticated(true);
    }
  }, []);

  // Update selected dropdown element for Header configuration when list finishes loading
  useEffect(() => {
    if (novels.length > 0) {
      const activeHeader = novels.find((n) => n.headerFeatured);
      if (activeHeader) {
        setSelectedHeaderNovelId(activeHeader.id);
      } else {
        setSelectedHeaderNovelId(novels[0].id);
      }
    }
  }, [novels]);

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === '@Adminauthorize') {
      setIsAuthenticated(true);
      setAuthError('');
      sessionStorage.setItem('admin_authenticated', 'true');
    } else {
      setAuthError('سیکرٹ پاس ورڈ درست نہیں ہے۔ دوبارہ کوشش کریں۔');
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    sessionStorage.removeItem('admin_authenticated');
  };

  // Image compression and scaling helper to guarantee tiny Base64 Firestore size (under 30-50KB)
  const compressImageBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 300;
          const MAX_HEIGHT = 450;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }
          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);
          
          // Export as compressed lightweight JPEG with 0.75 quality for minimum footprints
          const dataUrl = canvas.toDataURL('image/jpeg', 0.75);
          resolve(dataUrl);
        };
        img.onerror = (err) => reject(err);
      };
      reader.onerror = (err) => reject(err);
    });
  };

  // Safe file reader converting documents to data URLs
  const readFileAsBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (error) => reject(error);
    });
  };

  // Cover image local file handler with progress bar tick-up simulation
  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingCover(true);
    setUploadProgressCover(15);
    try {
      let currentProgress = 15;
      const progressTimer = setInterval(() => {
        currentProgress += 15;
        if (currentProgress >= 90) {
          clearInterval(progressTimer);
          setUploadProgressCover(90);
        } else {
          setUploadProgressCover(currentProgress);
        }
      }, 40);

      const compressedBase64 = await compressImageBase64(file);
      clearInterval(progressTimer);
      setUploadProgressCover(100);
      setCoverImageUrl(compressedBase64);
      setIsUploadingCover(false);
      setSuccessMsg('Cover photo processed and converted successfully!');
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      console.error('Cover conversion failed: ', err);
      setErrorMsg('Cover photo conversion failed. Please try a different image.');
      setIsUploadingCover(false);
    }
  };

  // PDF / DOC / DOCX content file handler with progress bar simulation
  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const extension = file.name.split('.').pop()?.toLowerCase();
    const isWord = extension === 'docx' || extension === 'doc';
    const typeLabel = isWord ? 'DOCX' : 'PDF';

    // Guard to check size and avoid exceeding Firestore document 1MB limits
    if (file.size > 800000) {
      setErrorMsg('File size too large! Please upload a document smaller than 800KB to fit system databases.');
      return;
    }

    setIsUploadingPdf(true);
    setUploadProgressPdf(15);
    try {
      let currentProgress = 15;
      const progressTimer = setInterval(() => {
        currentProgress += 10;
        if (currentProgress >= 90) {
          clearInterval(progressTimer);
          setUploadProgressPdf(90);
        } else {
          setUploadProgressPdf(currentProgress);
        }
      }, 50);

      const base64DataUrl = await readFileAsBase64(file);
      clearInterval(progressTimer);
      setUploadProgressPdf(100);
      setPdfUrl(base64DataUrl);
      setIsUploadingPdf(false);
      setSuccessMsg(`Document (${typeLabel}) processed and synced successfully!`);
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      console.error('File load failed: ', err);
      setErrorMsg('Failed to process and read the chosen document file.');
      setIsUploadingPdf(false);
    }
  };

  // Dual Checkbox / Tag selection
  const handleGenreToggle = (value: string) => {
    if (genre.includes(value)) {
      setGenre(genre.filter((g) => g !== value));
    } else {
      setGenre([...genre, value]);
    }
  };

  const handleRelatedToggle = (novelId: string) => {
    if (relatedNovels.includes(novelId)) {
      setRelatedNovels(relatedNovels.filter((id) => id !== novelId));
    } else {
      setRelatedNovels([...relatedNovels, novelId]);
    }
  };

  // Direct seed dataset creator helper
  const seedDemoData = async () => {
    if (!confirm('Kya aap standard demographic data seed karna chahte hain? Is se library mein 3 authentic romantic novels automatically create ho jayengi.')) return;
    
    try {
      setErrorMsg('');
      setSuccessMsg('Seeding library assets...');
      const batch = writeBatch(db);

      const demoData = [
        {
          title: 'دردِ دل کا افسانہ',
          author: 'حمنہ وقاص',
          tagline: 'محبت کی ان کہی داستان جو روح کی تاروں کو چھیڑ دے۔',
          summary: 'ایک پرجوش دھیمی رومانوی محبت اور روایتی خاندانی پیچیدگیوں پر مبنی کلاسک بینو داستان جو دل کے زخموں کو عیاں کرتی ہے۔ کیا تقدیر کے لکھے کو جذبوں کی طاقت سے بدلا جا سکتا ہے؟ ہر موڑ پر جذبات کی خوبصورت کشمکش دیکھیں۔',
          coverImageUrl: '', // Proc CSS design triggers as fallback
          pdfUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', // Default verified pdf placeholder
          genre: ['Romance', 'Drama'],
          parts: 3,
          chapters: 15,
          status: 'ongoing',
          featured: true,
          relatedNovels: [],
          order: 1,
          createdAt: new Date().toISOString(),
          passcode: '@Adminauthorize', // Injected to satisfy firestore.rules
        },
        {
          title: 'عشق منزلِ مراد',
          author: 'عائشہ اکرام',
          tagline: 'سچی تڑپ کی آخری حد، منزلِ بقا۔',
          summary: 'یہ کہانی ہے مسلسل وفا اور رشتوں کے نبھانے کی جہاں قربانیوں کی آگ سے گزر کر محبت روح کا حصہ بن جاتی ہے۔ لاہور کی سرد شاموں اور جذباتی خوابوں کا انوکھا حسین امتزاج۔',
          coverImageUrl: '',
          pdfUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
          genre: ['Romance', 'Happy Ending'],
          parts: 1,
          chapters: 8,
          status: 'complete',
          featured: true,
          relatedNovels: [],
          order: 2,
          createdAt: new Date().toISOString(),
          passcode: '@Adminauthorize',
        },
        {
          title: 'تیرا میرا غمِ دوراں',
          author: 'ساہر صدیقی',
          tagline: 'کچھ فیصلے سچی محبت کے باوجود ادھورے رہ جاتے ہیں۔',
          summary: 'ایک روایتی فیملی ڈرامہ جس میں دو الگ خاندانوں کے رسم و رواج اور ادھوری محبت کی محرومیاں ایک گہرے المیے کو جنم دیتی ہیں۔ انتہائی خوبصورت نثر اور کلاسک قلم کا بہترین شاہکار۔',
          coverImageUrl: '',
          pdfUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
          genre: ['Drama', 'Sad Ending'],
          parts: 2,
          chapters: 12,
          status: 'complete',
          featured: false,
          relatedNovels: [],
          order: 3,
          createdAt: new Date().toISOString(),
          passcode: '@Adminauthorize',
        },
      ];

      for (const item of demoData) {
        const docRef = doc(collection(db, 'novels'));
        batch.set(docRef, item);
      }

      await batch.commit();
      setSuccessMsg('Urdu Novels successfully bootstrapped!');
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(`Seeding failed: ${err.message}`);
    }
  };

  const handleNovelEditLoad = (item: Novel) => {
    setIsEditing(true);
    setCurrentNovelId(item.id);
    
    // Fill state
    setTitle(item.title);
    setAuthor(item.author);
    setSummary(item.summary);
    setCoverImageUrl(item.coverImageUrl || '');
    setPdfUrl(item.pdfUrl || '');
    setGenre(item.genre || []);
    setParts(item.parts || 1);
    setChapters(item.chapters || 10);
    setStatus(item.status || 'complete');
    setFeatured(item.featured || false);
    setHeaderFeatured(item.headerFeatured || false);
    setRelatedNovels(item.relatedNovels || []);
    setOrder(item.order || 1);
    setTagline(item.tagline || '');

    window.scrollTo({ top: 120, behavior: 'smooth' });
  };

  // Add / Edit submission
  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      setErrorMsg('');
      setSuccessMsg('Changes are being saved...');

      // Standard New Novel or Edit Full Novel Mode
      if (!title || !author || !summary) {
        setErrorMsg('Title, Author Name and Summary entries are fully compulsory!');
        return;
      }

      // Precompile multi-part arrays for standard new novel creation
      const totalParts = Number(parts) || 1;
      const initialPartUrls = Array(totalParts).fill('');
      initialPartUrls[0] = pdfUrl;
      const initialPartCovers = Array(totalParts).fill('');
      initialPartCovers[0] = coverImageUrl;

      const dataPayload = {
        title,
        author,
        summary,
        coverImageUrl,
        pdfUrl,
        genre,
        parts: totalParts,
        chapters: 1, // Fixed to 1 as requested (chapters field is removed from UI input)
        status,
        featured,
        headerFeatured,
        relatedNovels,
        order: Number(order),
        tagline,
        partUrls: initialPartUrls,
        partCovers: initialPartCovers,
        createdAt: isEditing ? (novels.find((n) => n.id === currentNovelId)?.createdAt || new Date().toISOString()) : new Date().toISOString(),
        passcode: '@Adminauthorize', // Injected to satisfy firestore.rules
      };

      if (isEditing && currentNovelId) {
        const docRef = doc(db, 'novels', currentNovelId);
        await updateDoc(docRef, dataPayload);
        setSuccessMsg('Novel successfully updated!');
      } else {
        await addDoc(collection(db, 'novels'), dataPayload);
        setSuccessMsg('New premium Urdu Novel successfully added!');
      }

      // Reset Form fields
      formClearReset();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err: any) {
      handleFirestoreError(
        err, 
        isEditing ? OperationType.UPDATE : OperationType.CREATE, 
        isEditing ? `novels/${currentNovelId}` : 'novels'
      );
    }
  };

  const formClearReset = () => {
    setIsEditing(false);
    setCurrentNovelId(null);
    setTitle('');
    setAuthor('');
    setSummary('');
    setCoverImageUrl('');
    setPdfUrl('');
    setGenre([]);
    setParts(1);
    setChapters(1);
    setStatus('complete');
    setFeatured(false);
    setHeaderFeatured(false);
    setRelatedNovels([]);
    setOrder(novels.length + 1);
    setTagline('');
    setErrorMsg('');
    setSelectedPartNumber(1);
    setUploadProgressCover(0);
    setUploadProgressPdf(0);
  };

  const handleNovelDelete = async (id: string, name: string) => {
    if (!confirm(`Kya aap novel "${name}" ko mukammal tor par delete karna chahte hain? Yeh irreversible hai.`)) return;

    try {
      setSuccessMsg(`Deauthorizing ${name}...`);
      await deleteDoc(doc(db, 'novels', id));
      setSuccessMsg('Novel successfully deleted.');
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err: any) {
      handleFirestoreError(err, OperationType.DELETE, `novels/${id}`);
    }
  };

  // PLAYLIST OPERATION HANDLERS
  const handlePlaylistSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!playlistName.trim()) {
      setErrorMsg('براہ کرم پله لسٹ کا نام درج کریں۔ (Please enter a playlist name.)');
      return;
    }
    if (playlistNovelIds.length === 0) {
      setErrorMsg('براہ کرم کم از کم ایک ناول منتخب کریں۔ (Please select at least one novel.)');
      return;
    }

    setIsSavingPlaylist(true);
    setErrorMsg('');
    setSuccessMsg(isEditingPlaylist ? 'پلے لسٹ اپ ڈیٹ ہو رہی ہے...' : 'پلے لسٹ محفوظ کی جا رہی ہے...');

    try {
      const payload = {
        name: playlistName,
        description: playlistDescription,
        novelIds: playlistNovelIds,
        createdAt: isEditingPlaylist ? (playlists.find((p) => p.id === currentPlaylistId)?.createdAt || new Date().toISOString()) : new Date().toISOString(),
        passcode: '@Adminauthorize', // Passed to bypass firestore rules checks
      };

      if (isEditingPlaylist && currentPlaylistId) {
        await updateDoc(doc(db, 'playlists', currentPlaylistId), payload);
        setSuccessMsg('پلے لسٹ کامیابی سے اپ ڈیٹ ہو گئی! (Playlist updated!)');
      } else {
        await addDoc(collection(db, 'playlists'), payload);
        setSuccessMsg('پلے لسٹ کامیابی سے شامل ہو گئی! (Playlist created!)');
      }

      // Reset form
      setPlaylistName('');
      setPlaylistDescription('');
      setPlaylistNovelIds([]);
      setIsEditingPlaylist(false);
      setCurrentPlaylistId(null);
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err: any) {
      console.error('Error saving playlist:', err);
      setErrorMsg('پلے لسٹ محفوظ کرنے میں خرابی پیش آئی۔');
    } finally {
      setIsSavingPlaylist(false);
    }
  };

  const handlePlaylistDelete = async (id: string, name: string) => {
    if (!confirm(`کیا آپ واقعی "${name}" پلے لسٹ کو حذف کرنا چاہتے ہیں؟`)) return;
    try {
      await deleteDoc(doc(db, 'playlists', id));
      setSuccessMsg('پلے لسٹ کامیابی سے حذف ہو گئی! (Playlist deleted!)');
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err: any) {
      console.error('Error deleting playlist:', err);
      setErrorMsg('پلے لسٹ حذف کرنے میں خرابی پیش آئی۔');
    }
  };

  const handlePlaylistEditLoad = (playlist: Playlist) => {
    setIsEditingPlaylist(true);
    setCurrentPlaylistId(playlist.id);
    setPlaylistName(playlist.name);
    setPlaylistDescription(playlist.description || '');
    setPlaylistNovelIds(playlist.novelIds || []);
    // Scroll smoothly to playlist writer form
    const formElement = document.getElementById('playlist-form-anchor');
    if (formElement) {
      formElement.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleNovelCheckboxToggle = (novelId: string) => {
    setPlaylistNovelIds((prev) =>
      prev.includes(novelId) ? prev.filter((id) => id !== novelId) : [...prev, novelId]
    );
  };

  const handleSetHeaderNovel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedHeaderNovelId) return;

    setIsSettingHeader(true);
    setErrorMsg('');
    setSuccessMsg('ہیڈر ناول کو سیٹ کیا جا رہا ہے (Configuring website header)...');

    try {
      const batch = writeBatch(db);

      // 1. Remove headerFeatured from other novels
      novels.forEach((n) => {
        if (n.headerFeatured && n.id !== selectedHeaderNovelId) {
          const docRef = doc(db, 'novels', n.id);
          batch.update(docRef, { 
            headerFeatured: false,
            passcode: '@Adminauthorize'
          });
        }
      });

      // 2. Set headerFeatured to true on the selected novel
      const selectedRef = doc(db, 'novels', selectedHeaderNovelId);
      batch.update(selectedRef, {
        headerFeatured: true,
        passcode: '@Adminauthorize'
      });

      await batch.commit();
      setSuccessMsg('کامیابی! ہیڈر ناول کامیابی سے اپ ڈیٹ ہو گیا ہے۔ (Header novel successfully updated!)');
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err: any) {
      console.error('Error setting header novel:', err);
      handleFirestoreError(err, OperationType.UPDATE, 'novels');
      setErrorMsg('ہیڈر ناول تبدیل کرنے میں خرابی پیش آئی۔ (Error setting header novel.)');
    } finally {
      setIsSettingHeader(false);
    }
  };

  // ---------------------------------------------
  // RENDER SECURITY SCREEN IF NOT AUTHENTICATED
  // ---------------------------------------------
  if (!isAuthenticated) {
    return (
      <div id="admin-gate" className="max-w-md mx-auto py-24 px-4 sm:px-6">
        <div className="bg-[#1a1a2e] border border-[#c9a84c]/35 rounded-2xl p-8 shadow-2xl text-center space-y-6">
          <div className="p-4 bg-[#8b0000]/15 border border-[#c9a84c]/20 rounded-full w-20 h-20 flex items-center justify-center mx-auto text-[#c9a84c]">
            <Lock className="w-8 h-8 text-[#c9a84c] animate-pulse" />
          </div>
          <div className="space-y-1">
            <h1 className="text-2xl font-bold font-serif text-white">ایڈمن لاگ ان (Admin Login)</h1>
            <p className="text-xs text-gray-400">
              Enter password to edit library novels, set featured lists and control manual relationships.
            </p>
          </div>

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div className="space-y-1">
              <input
                id="admin-password-input"
                type="password"
                placeholder="پاس ورڈ درج کریں..."
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 bg-[#0a0a0f] border border-white/10 focus:border-[#c9a84c] rounded-xl text-center text-sm text-white outline-none font-mono"
              />
              <span className="text-[10px] text-gray-500 italic block pt-1">
                براہ کرم اپنا ایڈمن سیکرٹ پاس ورڈ درج کریں۔
              </span>
            </div>

            {authError && (
              <p className="text-xs text-red-400 bg-red-950/25 px-2 py-2 border border-red-900/40 rounded flex items-center gap-1.5 justify-center">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span>{authError}</span>
              </p>
            )}

            <button
              id="admin-login-btn"
              type="submit"
              className="w-full py-3 bg-[#8b0000] hover:bg-[#c9a84c] text-white hover:text-black hover:shadow-lg font-semibold rounded-xl text-xs transition-all tracking-wider border border-[#c9a84c]/20"
            >
              کمرہ کھولیں (Unlock Panel)
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ---------------------------------------------
  // MAIN ADMIN INTERFACES (SUCCESSFULLY ACCESS GRANTED)
  // ---------------------------------------------
  return (
    <div id="admin-dashboard" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      
      {/* Dashboard Top Header bar */}
      <div className="flex flex-col md:flex-row items-center justify-between border-b border-[#8b0000]/20 pb-6 gap-4">
        <div className="flex items-center gap-4">
          <button
            onClick={handleLogout}
            className="px-4 py-2 text-xs bg-white/5 border border-white/5 hover:border-red-950 text-gray-400 hover:text-red-400 rounded-lg transition-all"
          >
            لاگ آؤٹ (Sign Out)
          </button>
          <div className="text-left font-mono text-[10px] text-[#c9a84c]/65 bg-[#8b0000]/10 px-2.5 py-1.5 rounded-md border border-[#c9a84c]/10">
            <span>Admin Active Vault</span>
          </div>
        </div>
        
        <div className="text-right space-y-1">
          <h1 className="text-2xl sm:text-3.5xl font-bold font-urdu text-white tracking-wide">
            ناول کا انتظام (Admin Library Panel)
          </h1>
          <p className="text-xs text-gray-400">
            Create, update or delete novel indices instantly. Real-time updates synced across all active clients.
          </p>
        </div>
      </div>

      {/* Database Seeder Fast action and Global status displays */}
      <div className="bg-[#1a1a2e]/40 p-4 border border-[#c9a84c]/15 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs text-gray-400 text-center sm:text-left">
          <Database className="w-4 h-4 text-[#c9a84c]" />
          <span>If your Firestore collection is empty, load 3 premium pre-configured romantic novels immediately.</span>
        </div>
        <button
          onClick={seedDemoData}
          className="px-5 py-2.5 bg-white/5 hover:bg-[#c9a84c] border border-[#c9a84c]/20 text-[#c9a84c] hover:text-black text-xs font-semibold rounded-lg flex items-center gap-2 transition-all"
        >
          <Database className="w-4 h-4" />
          ڈیمو ڈیٹا لوڈ کریں (Seed Sample Data)
        </button>
      </div>

      {/* WEBSITE HEADER NOVEL SELECTOR SECTION */}
      <div className="bg-[#1a1a2e]/60 border border-[#c9a84c]/15 rounded-2xl p-6 space-y-4 text-right">
        <div className="flex flex-col md:flex-row items-center justify-between border-b border-[#8b0000]/20 pb-4 gap-2 text-right" style={{ flexDirection: 'row-reverse' }}>
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#c9a84c] animate-pulse" />
            <h3 className="font-serif font-bold text-lg text-[#c9a84c]">
              ہوم پیج ہیڈر کا مرکزی انتخاب (Homepage Header Featured Novel Settings)
            </h3>
          </div>
          <p className="text-xs text-gray-400">
            Select which novel displays as the cinematic focus book on the main homepage banner.
          </p>
        </div>

        {novels.length === 0 ? (
          <p className="text-xs text-gray-500 italic py-2">کوئی ناول ابھی موجود نہیں ہے، یہاں ہیڈر سیٹ کرنے کے لیے پہلے ڈیمو ڈیٹا لوڈ کے بٹن پر کلک کریں۔</p>
        ) : (
          <form onSubmit={handleSetHeaderNovel} className="flex flex-col md:flex-row items-stretch md:items-center gap-4 justify-end">
            {/* Current Active indicator */}
            <div className="flex-1 bg-black/40 border border-white/5 rounded-xl px-4 py-3 flex items-center justify-between gap-4 text-left">
              <span className="text-[10px] uppercase font-mono tracking-wider px-2 py-0.5 bg-[#c9a84c]/10 text-[#c9a84c] rounded border border-[#c9a84c]/20 flex-shrink-0">Active Header Novel</span>
              <span className="font-urdu font-bold text-white text-sm truncate max-w-xs block">
                {novels.find(n => n.headerFeatured)?.title || novels[0]?.title || 'None Selected'}
              </span>
            </div>

            {/* Selector Dropdown */}
            <div className="flex-grow md:max-w-xs relative">
              <select
                id="header-novel-select"
                value={selectedHeaderNovelId}
                onChange={(e) => setSelectedHeaderNovelId(e.target.value)}
                className="w-full px-4 py-3 bg-[#0a0a0f] border border-white/10 focus:border-[#c9a84c] rounded-xl text-sm text-white outline-none appearance-none font-urdu text-right select-rtl cursor-pointer"
                dir="rtl"
              >
                {novels.map((n) => (
                  <option key={n.id} value={n.id} className="bg-[#0a0a0f] text-white">
                    {n.title} (مصنف: {n.author})
                  </option>
                ))}
              </select>
            </div>

            {/* Set button */}
            <button
              id="set-header-novel-btn"
              type="submit"
              disabled={isSettingHeader}
              className="px-6 py-3 bg-[#8b0000] hover:bg-[#c9a84c] hover:text-black border border-[#c9a84c]/20 text-white rounded-xl text-xs font-bold font-serif uppercase tracking-wider transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer"
            >
              {isSettingHeader ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Updating...
                </>
              ) : (
                'ہیڈر ناول مقرر کریں (Update Header Novel)'
              )}
            </button>
          </form>
        )}
      </div>

      {/* PLAYLIST MANAGER SECTION */}
      <div id="playlist-form-anchor" className="bg-[#111827] border-2 border-[#dfbb5c] rounded-2xl p-6 md:p-8 space-y-6 text-right shadow-2xl">
        <div className="flex flex-col md:flex-row items-center justify-between border-b border-[#8b0000]/30 pb-4 gap-2 text-right" style={{ flexDirection: 'row-reverse' }}>
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#dfbb5c] animate-pulse" />
            <h3 className="font-serif font-bold text-xl text-[#dfbb5c]">
              پلے لسٹ مینیجر (Combine & Create Playlists)
            </h3>
          </div>
          <p className="text-xs text-slate-300 font-medium">
            Combine multiple novels/parts into designated playlists for the home page.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Playlist Form */}
          <form onSubmit={handlePlaylistSave} className="lg:col-span-7 bg-black/50 border border-white/10 rounded-xl p-5 md:p-6 space-y-4">
            <h4 className="font-urdu font-bold text-[#dfbb5c] text-base border-b border-white/10 pb-2">
              {isEditingPlaylist ? 'پلے لسٹ ایڈٹ کریں (Edit Playlist)' : 'نئی پلے لسٹ بنائیں (Create Playlist)'}
            </h4>

            {/* Title / Name */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-white uppercase font-sans">
                پلے لسٹ کا نام (Playlist Name) <span className="text-[#8b0000]">*</span>
              </label>
              <input
                id="playlist-name-input"
                type="text"
                placeholder="مثال: محبت کا سفر، رومانوی ناولز..."
                value={playlistName}
                onChange={(e) => setPlaylistName(e.target.value)}
                className="w-full px-4 py-3 bg-[#0a0a0f] border border-white/20 focus:border-[#dfbb5c] rounded-xl text-right text-sm text-white font-urdu outline-none"
                dir="rtl"
              />
            </div>

            {/* Description */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-white uppercase font-sans">
                تفصیل (Description)
              </label>
              <textarea
                id="playlist-desc-input"
                placeholder="پلے لسٹ کے بارے میں کچھ سطریں لکھیں..."
                value={playlistDescription}
                onChange={(e) => setPlaylistDescription(e.target.value)}
                rows={2}
                className="w-full px-4 py-3 bg-[#0a0a0f] border border-white/20 focus:border-[#dfbb5c] rounded-xl text-right text-sm text-white font-urdu outline-none resize-none"
                dir="rtl"
              />
            </div>

            {/* Novel Selection Checkboxes */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-white uppercase font-sans">
                ناولز منتخب کریں (Select Novels) <span className="text-[#8b0000]">*</span>
              </label>
              
              {novels.length === 0 ? (
                <p className="text-xs text-rose-300 italic">پہلے کم از کم ایک ناول شامل کریں!</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-48 overflow-y-auto bg-black/45 border border-white/10 rounded-xl p-3 scrollbar-thin">
                  {novels.map((n) => {
                    const isChecked = playlistNovelIds.includes(n.id);
                    return (
                      <div 
                        key={n.id} 
                        onClick={() => handleNovelCheckboxToggle(n.id)}
                        className={`p-2.5 rounded-lg border flex items-center justify-between gap-3 text-right cursor-pointer select-none transition-all ${
                          isChecked 
                            ? 'bg-[#8b0000]/30 border-[#dfbb5c] text-white' 
                            : 'bg-[#0a0a0f]/60 border-white/5 text-slate-300 hover:border-white/15'
                        }`}
                      >
                        <span className={`w-4 h-4 rounded flex items-center justify-center border transition-all ${
                          isChecked ? 'bg-[#dfbb5c] border-[#dfbb5c] text-black' : 'border-white/20'
                        }`}>
                          {isChecked && '✓'}
                        </span>
                        
                        <div className="text-right truncate flex-1 min-w-0">
                          <p className="font-urdu font-medium text-xs text-white leading-none truncate">{n.title}</p>
                          <p className="text-[10px] text-slate-400 font-sans mt-0.5 truncate">تحریر: {n.author}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Buttons */}
            <div className="flex gap-3 pt-2">
              {isEditingPlaylist && (
                <button
                  id="playlist-cancel-btn"
                  type="button"
                  onClick={() => {
                    setIsEditingPlaylist(false);
                    setCurrentPlaylistId(null);
                    setPlaylistName('');
                    setPlaylistDescription('');
                    setPlaylistNovelIds([]);
                  }}
                  className="px-4 py-2 bg-white/5 border border-white/10 text-white rounded-lg text-xs hover:bg-white/10 transition-colors"
                >
                  منسوخ کریں (Cancel)
                </button>
              )}
              
              <button
                id="playlist-submit-btn"
                type="submit"
                disabled={isSavingPlaylist}
                className="flex-1 py-3 bg-[#8b0000] hover:bg-[#dfbb5c] hover:text-black text-white hover:shadow-lg font-semibold rounded-xl text-xs transition-colors tracking-wider border border-[#dfbb5c]/20 flex items-center justify-center gap-2"
              >
                {isSavingPlaylist ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>محفوظ کیا جا رہا ہے...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>{isEditingPlaylist ? 'پلے لسٹ اپ ڈیٹ کریں (Save Updates)' : 'پلے لسٹ محفوظ کریں (Save Playlist)'}</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Playlists List / Display Panel */}
          <div className="lg:col-span-5 bg-black/40 border border-white/10 rounded-xl p-5 md:p-6 space-y-4">
            <h4 className="font-urdu font-bold text-[#dfbb5c] text-base border-b border-white/10 pb-2">
              مجموعہ پلے لسٹس ({playlists.length} Playlists)
            </h4>

            {playlists.length === 0 ? (
              <div className="text-center py-10 text-slate-500 font-sans italic text-xs">
                کوئی پلے لسٹ ابھی تک نہیں بنائی گئی۔
              </div>
            ) : (
              <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                {playlists.map((pl) => (
                  <div 
                    key={pl.id}
                    className="p-3 bg-black/60 border border-white/5 rounded-xl flex items-center justify-between gap-4 hover:border-[#dfbb5c]/40 transition-all group"
                  >
                    {/* Action buttons list */}
                    <div className="flex items-center gap-2">
                      <button
                        id={`btn-playlist-del-${pl.id}`}
                        type="button"
                        onClick={() => handlePlaylistDelete(pl.id, pl.name)}
                        className="p-1.5 bg-red-950/20 border border-red-900/30 text-red-400 hover:text-white hover:bg-red-900 rounded-lg transition-colors"
                        title="Delete Playlist"
                      >
                        <Trash className="w-3.5 h-3.5" />
                      </button>
                      <button
                        id={`btn-playlist-edit-load-${pl.id}`}
                        type="button"
                        onClick={() => handlePlaylistEditLoad(pl)}
                        className="p-1.5 bg-blue-950/20 border border-blue-900/30 text-blue-400 hover:text-white hover:bg-blue-900 rounded-lg transition-colors"
                        title="Edit Playlist Details"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="text-right truncate flex-1 min-w-0 font-urdu">
                      <h5 className="font-urdu text-sm font-bold text-white group-hover:text-[#dfbb5c] transition-colors leading-relaxed truncate">
                        {pl.name}
                      </h5>
                      {pl.description && (
                        <p className="text-[11px] text-slate-400 truncate leading-relaxed">
                          {pl.description}
                        </p>
                      )}
                      <p className="text-[10px] text-slate-400 font-sans mt-0.5">
                        {pl.novelIds?.length || 0} Novels combined
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Global Toast Success and Issue displays */}
      {(successMsg || errorMsg) && (
        <div className="space-y-2">
          {successMsg && (
            <div id="toast-success" className="bg-[#101f10] border border-green-500/30 text-green-400 text-xs px-4 py-3 rounded-lg flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-green-400 animate-bounce" />
              <span>{successMsg}</span>
            </div>
          )}
          {errorMsg && (
            <div id="toast-error" className="bg-red-950/20 border border-red-500/20 text-red-400 text-xs px-4 py-3 rounded-lg flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-500" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>
      )}

      {/* Main Two Column layout form vs. index table list */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        
        {/* EDIT/ADD NOVEL FORM BLOCK (lg:col-span-8) */}
        <form onSubmit={handleFormSubmit} className="lg:col-span-8 bg-[#1a1a2ebd] border border-[#8b0000]/25 rounded-2xl p-6 sm:p-8 space-y-6 text-right">
          <div className="flex items-center justify-between border-b border-[#8b0000]/20 pb-4">
            {isEditing ? (
              <button
                type="button"
                onClick={formClearReset}
                className="text-xs text-[#c9a84c]/70 hover:text-white underline font-medium"
              >
                تخلیقِ نو پر جائیں (Switch to Create Card)
              </button>
            ) : (
              <span className="text-[11px] font-mono text-gray-500 uppercase tracking-widest leading-none">Drafting Area</span>
            )}
            <h2 className="text-xl font-bold font-urdu text-white flex items-center gap-2">
              <Plus className="w-5 h-5 text-[#c9a84c]" />
              <span>{isEditing ? 'ناول میں ترمیم کریں (Edit Novel Entry)' : 'نیا ناول شامل کریں (Add Novel Entry)'}</span>
            </h2>
          </div>

          {/* Quick Informative co-editing workspace banner */}
          <div className="bg-[#c9a84c]/10 border border-[#c9a84c]/20 rounded-xl p-4 text-right flex items-start gap-4 flex-row-reverse">
            <div className="p-2 bg-[#8b0000]/20 rounded-lg text-[#c9a84c] shrink-0">
              <Sparkles className="w-4 h-4 animate-pulse" />
            </div>
            <div className="space-y-1">
              <span className="text-xs font-bold text-[#c9a84c] block">ہمہ وقت ترامیم اور حذف کا اختیار (Universal Editing Console)</span>
              <p className="text-[11px] text-gray-300 leading-relaxed block font-sans">
                Aap is form mein naya novel add kartay hue bhi (ya kisi novel par kaam kartay hue), right-side par dastyab kitabon ki list se kisi bhi doosray novel ko <strong className="text-white">Edit (Pencil icon)</strong> ya <strong className="text-white">Delete (Trash icon)</strong> kar saktay hain.
              </p>
            </div>
          </div>

          /* ===============================================================
             STANDARD FULL NOVEL DRAFTING MODE (NEW OR NORMAL METADATA EDIT)
             =============================================================== */
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-right">
              
              {/* Title */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-gray-300 block">ناول کا عنوان (Novel Title) *</label>
                <input
                  id="form-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 bg-[#0a0a0f] border border-white/5 focus:border-[#c9a84c] rounded-xl text-sm text-white placeholder-gray-600 outline-none transition-all text-right"
                  placeholder="دردِ دل کا افسانہ"
                  dir="rtl"
                />
              </div>

              {/* Author */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-gray-300 block">مصنف کا نام (Author Name) *</label>
                <input
                  id="form-author"
                  type="text"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 bg-[#0a0a0f] border border-white/5 focus:border-[#c9a84c] rounded-xl text-sm text-white placeholder-gray-600 outline-none transition-all text-right"
                  placeholder="حمنہ وقاص"
                  dir="rtl"
                />
              </div>

              {/* Tagline */}
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-semibold text-gray-300 block">مقبول سلوگن / ون لائنر (Short Tagline)</label>
                <input
                  id="form-tagline"
                  type="text"
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  className="w-full px-4 py-2.5 bg-[#0a0a0f] border border-white/5 focus:border-[#c9a84c] rounded-xl text-sm text-white placeholder-gray-600 outline-none transition-all text-right"
                  placeholder="محبت کی ان کہی رومانوی داستان جو جذبات کی انتہا کو چھو لے..."
                  dir="rtl"
                />
              </div>

              {/* Cover Image Upload vs. Paste */}
              <div className="space-y-2 text-right">
                <label className="text-xs font-semibold text-gray-300 block">کتاب کا سرورق (Cover Image Web Link / File)</label>
                <input
                  id="form-cover-url"
                  type="text"
                  value={coverImageUrl}
                  onChange={(e) => setCoverImageUrl(e.target.value)}
                  className="w-full px-4 py-2 bg-[#0a0a0f] border border-white/5 focus:border-[#c9a84c] rounded-xl text-xs text-white placeholder-gray-600 outline-none transition-all text-right"
                  placeholder="https://example.com/cover.jpg"
                />
                <div className="relative border border-dashed border-white/10 rounded-xl p-3 flex flex-col items-center justify-center bg-white/5 cursor-pointer hover:bg-white/10 transition-colors">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleCoverUpload}
                    disabled={isUploadingCover}
                    className="absolute inset-0 opacity-0 cursor-pointer text-[0px]"
                  />
                  <div className="flex items-center gap-2 text-xs text-[#c9a84c]">
                    {isUploadingCover ? <Loader2 className="w-4 h-4 animate-spin text-white" /> : <Upload className="w-4 h-4" />}
                    <span>سرورق فائل اپ لوڈ کریں (Upload File)</span>
                  </div>
                  {uploadProgressCover > 0 && uploadProgressCover < 100 && (
                    <div className="w-full bg-[#0a0a0f] h-1.5 rounded-full mt-2 overflow-hidden">
                      <div className="bg-[#c9a84c] h-full" style={{ width: `${uploadProgressCover}%` }} />
                    </div>
                  )}
                </div>
              </div>

              {/* PDF / Word File Upload vs. Paste */}
              <div className="space-y-2 text-right">
                <label className="text-xs font-semibold text-gray-300 block">ناول پی ڈی ایف / ورڈ دستاویزی سورس (Document PDF or DOCX URL / Storage File)</label>
                <input
                  id="form-pdf-url"
                  type="text"
                  value={pdfUrl}
                  onChange={(e) => setPdfUrl(e.target.value)}
                  className="w-full px-4 py-2 bg-[#0a0a0f] border border-white/5 focus:border-[#c9a84c] rounded-xl text-xs text-white placeholder-gray-600 outline-none transition-all text-right"
                  placeholder="https://example.com/document.pdf or .docx"
                />
                <div className="relative border border-dashed border-white/10 rounded-xl p-3 flex flex-col items-center justify-center bg-white/5 cursor-pointer hover:bg-white/10 transition-colors">
                  <input
                    type="file"
                    accept=".pdf,.docx,.doc"
                    onChange={handlePdfUpload}
                    disabled={isUploadingPdf}
                    className="absolute inset-0 opacity-0 cursor-pointer text-[0px]"
                  />
                  <div className="flex items-center gap-2 text-xs text-[#c9a84c]">
                    {isUploadingPdf ? <Loader2 className="w-4 h-4 animate-spin text-white" /> : <Upload className="w-4 h-4" />}
                    <span>دستاویز فائل اپ لوڈ کریں (Upload PDF / DOCX)</span>
                  </div>
                  {uploadProgressPdf > 0 && uploadProgressPdf < 100 && (
                    <div className="w-full bg-[#0a0a0f] h-1.5 rounded-full mt-2 overflow-hidden">
                      <div className="bg-[#8b0000] h-full" style={{ width: `${uploadProgressPdf}%` }} />
                    </div>
                  )}
                </div>
              </div>

              {/* Parts Count */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-gray-300 block">حصوں کی تعداد (Parts Count)</label>
                <input
                  id="form-parts"
                  type="number"
                  min={1}
                  value={parts}
                  onChange={(e) => setParts(Number(e.target.value))}
                  className="w-full px-4 py-2.5 bg-[#0a0a0f] border border-white/5 focus:border-[#c9a84c] rounded-xl text-sm text-white outline-none text-right"
                />
              </div>

              {/* Status selection */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-gray-300 block">سلسلہ کی حالت (Status Select)</label>
                <select
                  id="form-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as 'complete' | 'ongoing')}
                  className="w-full px-4 py-2.5 bg-[#0a0a0f] border border-white/5 focus:border-[#c9a84c] rounded-xl text-sm text-white outline-none text-right appearance-none"
                >
                  <option value="complete" className="bg-[#1a1a2e] text-white">مکمل (Complete)</option>
                  <option value="ongoing" className="bg-[#1a1a2e] text-white">جاری (Ongoing)</option>
                </select>
              </div>

              {/* Sorting order */}
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-semibold text-gray-300 block">کارڈ آرڈر (Sort Priority Order)</label>
                <input
                  id="form-order"
                  type="number"
                  min={1}
                  value={order}
                  onChange={(e) => setOrder(Number(e.target.value))}
                  className="w-full px-4 py-2.5 bg-[#0a0a0f] border border-white/5 focus:border-[#c9a84c] rounded-xl text-sm text-white outline-none text-right"
                />
              </div>

            </div>

            {/* Genre select (Checkbox blocks) */}
            <div className="space-y-2 text-right">
              <span className="text-xs font-semibold text-gray-300 block">اصناف مہیہ کریں (Select Genre Tags)</span>
              <div className="flex flex-wrap gap-2.5 justify-end pt-1">
                {allGenres.map((g) => {
                  const checked = genre.includes(g);
                  return (
                    <button
                      key={g}
                      type="button"
                      onClick={() => handleGenreToggle(g)}
                      className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-all ${
                        checked
                          ? 'bg-[#8b0000]/15 border-[#c9a84c] text-[#c9a84c]'
                          : 'bg-black/40 border-white/5 text-gray-400 hover:text-white'
                      }`}
                    >
                      {g}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Summary */}
            <div className="space-y-1 text-right">
              <label className="text-xs font-semibold text-gray-300 block">مکمل خلاصہ / کہانی کا مقصد (Detail Summary) *</label>
              <textarea
                id="form-summary"
                rows={5}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                required
                className="w-full px-4 py-3 bg-[#0a0a0f] border border-white/5 focus:border-[#c9a84c] rounded-xl text-sm text-white placeholder-gray-600 outline-none transition-all text-right"
                placeholder="ناول کا گہرا خلاصہ اور رومانوی اثرات تفصیلاً یہاں درج کیجیے..."
                dir="rtl"
              />
            </div>

            {/* Manual Related novels selection check list */}
            <div className="space-y-3 pt-2 text-right">
              <div>
                <span className="text-xs font-semibold text-gray-300 block">ملتے جلتے ناولز کا دستی انتخاب (Set Manual Related Novels)</span>
                <span className="text-[10px] text-gray-500 italic block pt-0.5">
                  Maximum 3 related suggestions. Check standard catalog boxes below.
                </span>
              </div>

              {novels.length === 0 ? (
                <p className="text-xs text-gray-500 italic">کوئی اور ناول ہنوز سیٹ نہیں کیا گیا</p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                  {novels
                    .filter((n) => n.id !== currentNovelId)
                    .map((n) => {
                      const checked = relatedNovels.includes(n.id);
                      return (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => handleRelatedToggle(n.id)}
                          className={`p-2.5 rounded-lg text-xs font-medium border text-right truncate transition-all flex items-center justify-between gap-2 ${
                            checked
                              ? 'bg-[#1a1a2e]/60 border-[#c9a84c] text-[#c9a84c]'
                              : 'bg-black/30 border-white/5 text-gray-400 hover:text-white'
                          }`}
                        >
                          <span className="w-2.5 h-2.5 rounded-full border border-current flex-shrink-0" style={{ backgroundColor: checked ? '#c9a84c' : 'transparent' }} />
                          <span className="truncate">{n.title}</span>
                        </button>
                      );
                    })}
                </div>
              )}
            </div>

            {/* Featured switches Toggle */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/5">
              <label htmlFor="form-featured" className="text-xs font-semibold text-gray-300 cursor-pointer select-none">
                ناول کو ہوم پیج پر کلاسک پسندیدہ کے طور پر دکھائیں (Feature on Homepage)
              </label>
              <input
                id="form-featured"
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="w-5 h-5 rounded border-white/10 accent-[#8b0000] bg-[#0a0a14] cursor-pointer"
              />
            </div>

          </div>

          {/* Double command actions row */}
          <div className="flex gap-4 pt-4">
            <button
              id="form-cancel"
              type="button"
              onClick={formClearReset}
              className="px-6 py-3.5 bg-white/5 border border-white/5 rounded-xl text-xs font-semibold text-gray-400 hover:text-white transition-all sm:flex-initial flex-1"
            >
              صاف کریں (Clear)
            </button>
            <button
              id="form-submit"
              type="submit"
              className="flex-1 py-3.5 bg-gradient-to-r from-[#8b0000] to-[#b30000] hover:from-[#c9a84c] hover:to-[#dfbb5c] text-white hover:text-black font-semibold rounded-xl text-xs tracking-wider transition-all duration-300 flex items-center justify-center gap-2 border border-[#c9a84c]/20"
            >
              <Save className="w-4 h-4" />
              <span>{isEditing ? 'ترمیم محفوظ کریں (Save Edits)' : 'نیا ناول محفوظ کریں (Save Novel)'}</span>
            </button>
          </div>

        </form>

        {/* INDEXED NOVELS CONTROLLER ROW (lg:col-span-4) */}
        <div id="catalog-sidebar" className="lg:col-span-4 bg-[#10101f] border border-white/5 rounded-2xl p-6 space-y-6 text-right">
          <div className="border-b border-[#8b0000]/15 pb-2">
            <h3 className="font-serif font-bold text-lg text-[#c9a84c]">
              کتابوں کی لسٹ ({novels.length} Books)
            </h3>
            <p className="text-[10px] text-gray-500">
              Click edit pencil to fetch values or trashcan to terminate indexes.
            </p>
          </div>

          {novels.length === 0 ? (
            <div className="text-center py-6 text-gray-500 font-sans italic text-xs">
              کوئی کتاب ابھی اپلوڈ نہیں کی گئی
            </div>
          ) : (
            <div className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
              {novels.map((item) => (
                <div
                  key={item.id}
                  id={`list-item-${item.id}`}
                  className={`p-3 bg-[#1a1a2e]/55 border rounded-xl flex items-center justify-between gap-4 group transition-all duration-300 ${
                    currentNovelId === item.id ? 'border-[#c9a84c] bg-[#8b0000]/10' : 'border-white/5 hover:border-white/10'
                  }`}
                >
                  {/* Action buttons */}
                  <div className="flex items-center gap-2">
                    <button
                      id={`btn-del-${item.id}`}
                      type="button"
                      onClick={() => handleNovelDelete(item.id, item.title)}
                      className="p-1.5 bg-red-950/20 border border-red-900/30 text-red-400 hover:text-white hover:bg-red-900 rounded-lg transition-colors"
                      title="Delete Novel"
                    >
                      <Trash className="w-3.5 h-3.5" />
                    </button>
                    <button
                      id={`btn-load-edit-${item.id}`}
                      type="button"
                      onClick={() => handleNovelEditLoad(item)}
                      className="p-1.5 bg-blue-950/20 border border-blue-900/30 text-blue-400 hover:text-white hover:bg-blue-900 rounded-lg transition-colors"
                      title="Edit Novel Fields"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      id={`btn-view-live-${item.id}`}
                      type="button"
                      onClick={() => onNavigate('novel', item.id)}
                      className="p-1.5 bg-white/5 border border-white/5 text-gray-400 hover:text-[#c9a84c] rounded-lg transition-colors"
                      title="View Live Reader Detail Page"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Descriptions text thumbnail */}
                  <div className="text-right truncate flex-1 min-w-0">
                    <h4 className="font-urdu text-sm font-bold text-white group-hover:text-[#c9a84c] transition-colors leading-relaxed truncate">
                      {item.title}
                    </h4>
                    <p className="text-[10px] text-gray-400 font-serif leading-none mt-1">
                      {item.author} • {item.parts} Parts {item.featured && '★'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

    </div>
  );
}
