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
        <h1 className="text-4xl font-serif font-black text-white">404</h1>
        <h2 className="text-xl font-urdu text-[#c9a84c] leading-relaxed">صفحہ غائب ہے! (Page Not Found)</h2>
        <p className="text-xs text-gray-400 leading-relaxed">
          Hum maazrat khwah hain, jis safhe ki aap talash kar rahe hain woh is library mein mojood nahi hai ya remove kiya ja chuka hai.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 pt-2 justify-center">
        <button
          onClick={() => onNavigate('novels')}
          className="px-6 py-3 bg-[#1a1a2e] border border-white/5 hover:border-[#c9a84c]/30 text-gray-300 hover:text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all"
        >
          <Library className="w-4 h-4 text-[#c9a84c]" />
          <span>ناولز کی فہرست (Library)</span>
        </button>

        <button
          onClick={() => onNavigate('home')}
          className="px-6 py-3 bg-gradient-to-r from-[#8b0000] to-[#b30000] border border-[#c9a84c]/20 text-white font-semibold rounded-xl text-xs flex items-center justify-center gap-2 transition-all shadow-[0_0_12px_rgba(139,0,0,0.35)]"
        >
          <Home className="w-4 h-4" />
          <span>صفحہ اول (Home Page)</span>
        </button>
      </div>
    </div>
  );
}
