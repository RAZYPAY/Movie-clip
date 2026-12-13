import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-[#050507] mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-white/10">
          <div className="md:col-span-5">
            <Link
              to="/"
              className="font-display text-lg font-bold text-white tracking-tight"
            >
              Movie Clip Hub
            </Link>
            <p className="text-sm text-zinc-400 mt-3 max-w-sm leading-relaxed">
              A curated discovery archive for legally licensed, public-domain, and
              owner-uploaded cinema clips. Organized for fast scene search and clean playback.
            </p>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <h4 className="text-xs font-semibold text-zinc-300">Library</h4>
            <ul className="space-y-2 text-sm text-zinc-400">
              <li>
                <Link to="/clips" className="hover:text-white transition-colors">
                  All Clips
                </Link>
              </li>
              <li>
                <Link to="/categories" className="hover:text-white transition-colors">
                  Categories
                </Link>
              </li>
              <li>
                <Link to="/trending" className="hover:text-white transition-colors">
                  Trending
                </Link>
              </li>
              <li>
                <Link to="/favorites" className="hover:text-white transition-colors">
                  Favorites
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-2.5">
            <h4 className="text-xs font-semibold text-zinc-300">Rights & Policies</h4>
            <ul className="space-y-2 text-sm text-zinc-400">
              <li>
                <Link to="/legal/copyright" className="hover:text-white transition-colors">
                  Copyright & Takedown Policy
                </Link>
              </li>
              <li>
                <Link to="/legal/terms" className="hover:text-white transition-colors">
                  Terms & Conditions
                </Link>
              </li>
              <li>
                <Link to="/legal/privacy" className="hover:text-white transition-colors">
                  Privacy Policy
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-zinc-500">
          <p>© {new Date().getFullYear()} Movie Clip Hub. Authorized & Public-Domain Archive.</p>
          <p>Only licensed, public-domain, and owner-authorized clips are permitted.</p>
        </div>
      </div>
    </footer>
  );
}
