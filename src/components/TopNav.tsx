import { ArrowLeft, LogOut, Settings } from 'lucide-react';
import { APP_TITLE, type AppView } from '../types/family';

interface TopNavProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  isAdmin: boolean;
  onSignOut: () => void;
}

export function TopNav({
  activeView,
  onNavigate,
  isAdmin,
  onSignOut,
}: TopNavProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-white/14 bg-gradient-to-b from-[#120407]/92 to-[#070204]/84 backdrop-blur-xl shadow-[0_8px_32px_rgba(0,0,0,0.45)]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            aria-label="Back"
            onClick={() => onNavigate('landing')}
            className="btn-sb-icon w-10 h-10 shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="font-body text-xl sm:text-2xl text-white whitespace-nowrap truncate hover:text-[#ff4d5c] transition-colors drop-shadow-[0_2px_10px_rgba(200,25,39,0.35)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            {APP_TITLE}
          </button>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {isAdmin && activeView !== 'setup' && (
            <button
              type="button"
              aria-label="Setup"
              onClick={() => onNavigate('setup')}
              className="btn-sb-icon w-10 h-10"
            >
              <Settings className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            aria-label="Sign out"
            onClick={onSignOut}
            className="btn-sb-icon w-10 h-10"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
