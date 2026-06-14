import { ShieldAlert, Home, Library } from 'lucide-react';

interface NotFoundViewProps {
  onNavigate: (view: string, targetId?: string) => void;
}

export default function NotFoundView({ onNavigate }: NotFoundViewProps) {
  return (
    <div id="not-found-view" className="max-w-md mx-auto py-24 px-4 text-center space-y-6">
      <div className="p-4 bg-[#8b0000]/10 border border-[#8b0000]/35 rounded-full w-24 h-24 flex items-center justify-center mx-auto text-[#8b0000] shadow-[0_0_20px_rgba(139,0,0,0.3)]">
        <ShieldAlert className="w-10 h-10 animate-bounce" />
      </div>
      
      <div className="space-y-1.5">
        <h1 className="text-4xl font-serif font-black text-slate-800">404</h1>
        <h2 className="text-xl font-urdu text-[#8b0000] leading-relaxed">صفحہ غائب ہے! (Page Not Found)</h2>
        <p className="text-xs text-slate-600 leading-relaxed font-semibold">
          Hum maazrat khwah hain, jis safhe ki aap talash kar rahe hain woh is library mein mojood nahi hai ya remove kiya ja chuka hai.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 pt-2 justify-center">
        <button
          onClick={() => onNavigate('novels')}
          className="px-6 py-3 bg-white border border-black/10 text-slate-705 hover:bg-slate-50 hover:text-[#8b0000] rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm"
        >
          <Library className="w-4 h-4 text-[#8b0000]" />
          <span>ناولز کی فہرست (Library)</span>
        </button>

        <button
          onClick={() => onNavigate('home')}
          className="px-6 py-3 bg-[#8b0000] hover:bg-[#a00000]/90 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer"
        >
          <Home className="w-4 h-4" />
          <span>صفحہ اول (Home Page)</span>
        </button>
      </div>
    </div>
  );
}
