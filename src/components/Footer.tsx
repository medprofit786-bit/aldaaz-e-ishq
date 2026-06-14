import { BookOpen, Facebook, Youtube, Instagram, Heart } from 'lucide-react';

interface FooterProps {
  onNavigate: (view: string) => void;
}

export default function Footer({ onNavigate }: FooterProps) {
  return (
    <footer id="main-footer" className="bg-black border-t border-white/10 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12">
          {/* Brand & Tagline */}
          <div id="footer-branding" className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-3 cursor-pointer" onClick={() => onNavigate('home')}>
              <div className="p-2 bg-[#8b0000] border border-[#c9a84c]/20 rounded-lg">
                <BookOpen className="w-5 h-5 text-[#c9a84c]" />
              </div>
              <span className="font-serif font-bold text-lg text-white">
                الفاظِ عشق
              </span>
            </div>
            <p className="text-gray-400 text-sm leading-relaxed max-w-sm">
              محبت، جذبات اور لازوال رشتوں سے سجی اردو کی بہترین رومانوی کہانیاں اور ناولز کا حسین امتزاج۔ ہر سانس میں ایک نیاموڑ، ہر لفظ میں ایک نیا احساس۔
            </p>
            <p className="text-xs text-[#c9a84c] italic">
              Explore the premium collection of romantic Urdu novels.
            </p>
          </div>

          {/* Quick Navigation */}
          <div id="footer-navigation">
            <h3 className="font-serif font-semibold text-white tracking-wide text-sm uppercase mb-4 border-b border-[#c9a84c]/15 pb-2">
              تلاشِ کیجیے (Quick Links)
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button
                  onClick={() => onNavigate('home')}
                  className="text-gray-400 hover:text-[#c9a84c] transition-colors"
                >
                  صفحہ اول (Home)
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('novels')}
                  className="text-gray-400 hover:text-[#c9a84c] transition-colors"
                >
                  تمام ناولز (All Novels)
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('admin')}
                  className="text-gray-400 hover:text-[#c9a84c] transition-colors"
                >
                  ایڈمن پینل (Admin)
                </button>
              </li>
            </ul>
          </div>

          {/* Social Links & Support */}
          <div id="footer-social">
            <h3 className="font-serif font-semibold text-white tracking-wide text-sm uppercase mb-4 border-b border-[#c9a84c]/15 pb-2">
              ہمارے ساتھ جڑیں (Social Media)
            </h3>
            <div className="flex items-center gap-4 mb-4">
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noopener noreferrer"
                className="p-2.5 bg-[#1a1a2e] border border-[#c9a84c]/10 rounded-full text-gray-400 hover:text-[#c9a84c] hover:border-[#c9a84c] transition-all"
                aria-label="Facebook Link"
                referrerPolicy="no-referrer"
              >
                <Facebook className="w-4 h-4" />
              </a>
              <a
                href="https://youtube.com"
                target="_blank"
                rel="noopener noreferrer"
                className="p-2.5 bg-[#1a1a2e] border border-[#c9a84c]/10 rounded-full text-gray-400 hover:text-[#c9a84c] hover:border-[#c9a84c] transition-all"
                aria-label="YouTube Link"
                referrerPolicy="no-referrer"
              >
                <Youtube className="w-4 h-4" />
              </a>
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                className="p-2.5 bg-[#1a1a2e] border border-[#c9a84c]/10 rounded-full text-gray-400 hover:text-[#c9a84c] hover:border-[#c9a84c] transition-all"
                aria-label="Instagram Link"
                referrerPolicy="no-referrer"
              >
                <Instagram className="w-4 h-4" />
              </a>
            </div>
            <p className="text-xs text-gray-500">
              Stay updated on premium upcoming chapters and exclusive series.
            </p>
          </div>
        </div>

        {/* copyright metadata */}
        <div className="border-t border-[#8b0000]/10 mt-12 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-gray-500">
          <p>© {new Date().getFullYear()} Alfaaz-e-Ishq. All Rights Reserved.</p>
          <div className="flex items-center gap-1.5 font-sans">
            Developed with <Heart className="w-3.5 h-3.5 text-[#8b0000] fill-current animate-pulse" /> for Urdu Readers
          </div>
        </div>
      </div>
    </footer>
  );
}
