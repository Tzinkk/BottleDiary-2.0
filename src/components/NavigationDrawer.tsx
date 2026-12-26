import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, LogIn, LogOut, Wine, FlaskConical, BarChart3, Sparkles, User as UserIcon, Home, Compass } from 'lucide-react';
import { User } from 'firebase/auth';

interface NavigationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  onLogin: () => void;
  onLogout: () => void;
  onNavigate: (view: 'home' | 'cellar' | 'explore' | 'profile' | 'wine-of-the-day' | 'grapes' | 'stats' | 'tutor') => void;
}

export const NavigationDrawer: React.FC<NavigationDrawerProps> = ({
  isOpen,
  onClose,
  user,
  onLogin,
  onLogout,
  onNavigate,
}) => {
  const navItems: {
    id: 'home' | 'cellar' | 'wine-of-the-day' | 'explore' | 'grapes' | 'stats' | 'tutor';
    label: string;
    subtitle: string;
    icon: React.ElementType;
  }[] = [
    { id: 'home', label: 'Overview', subtitle: 'Featured guide & highlights', icon: Home },
    { id: 'cellar', label: 'My Wines', subtitle: 'Complete bottle archive', icon: Wine },
    { id: 'wine-of-the-day', label: 'Wine of the Day', subtitle: 'Daily curated profile', icon: Sparkles },
    { id: 'explore', label: 'World Map', subtitle: 'Global wine regions', icon: Compass },
    { id: 'grapes', label: 'Grape Varieties', subtitle: 'Varietal structure guides', icon: FlaskConical },
    { id: 'stats', label: 'Cellar Analytics', subtitle: 'Collection breakdown', icon: BarChart3 },
    { id: 'tutor', label: 'AI Wine Tutor', subtitle: 'Tasting quiz & sommelier', icon: Sparkles },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#191919]/40 z-50"
          />
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 260 }}
            className="fixed inset-y-0 right-0 w-full max-w-xs sm:max-w-sm bg-white border-l border-[#E5E2DC] z-50 p-6 flex flex-col justify-between overflow-y-auto"
          >
            <div className="space-y-6">
              {/* Header */}
              <div className="flex items-center justify-between pb-5 border-b border-[#E5E2DC]">
                <div className="flex items-center gap-2.5">
                  <span className="w-2 h-6 bg-[#C11D38]" aria-hidden="true" />
                  <div>
                    <h3 className="font-serif font-bold text-xl text-[#191919] tracking-tight leading-none">
                      Bottle Diary
                    </h3>
                    <p className="text-[10px] uppercase font-bold text-[#6B6560] tracking-[0.14em] mt-1 font-sans">
                      Personal Wine Guide
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-9 h-9 inline-flex items-center justify-center border border-[#E5E2DC] hover:border-[#191919] text-[#191919] rounded-[2px] transition-colors cursor-pointer"
                  aria-label="Close menu"
                >
                  <X size={16} />
                </button>
              </div>

              {/* User Profile / Status */}
              <div className="p-4 bg-[#F8F6F2] border border-[#E5E2DC]">
                {user ? (
                  <div className="flex items-center gap-3">
                    {user.photoURL ? (
                      <img
                        src={user.photoURL}
                        alt={user.displayName || 'Collector'}
                        className="w-10 h-10 object-cover border border-[#E5E2DC]"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-10 h-10 bg-[#191919] text-white flex items-center justify-center font-serif font-bold">
                        <UserIcon size={18} />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-[#191919] truncate">
                        {user.displayName || 'Collector'}
                      </p>
                      <p className="text-[11px] text-[#6B6560] truncate font-mono">{user.email}</p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.08em] text-[#191919]">
                        Guest Mode
                      </p>
                      <p className="text-xs text-[#6B6560] mt-0.5">
                        Sign in with Google to sync your collection across devices.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onLogin();
                      }}
                      className="w-full flex items-center justify-center gap-2 py-2.5 px-3 bg-[#C11D38] hover:bg-[#9E162D] text-white text-xs font-bold uppercase tracking-[0.08em] rounded-[2px] transition-colors cursor-pointer"
                    >
                      <LogIn size={14} />
                      <span>Sign in with Google</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Navigation List */}
              <nav className="divide-y divide-[#E5E2DC] border-y border-[#E5E2DC]" aria-label="Menu links">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onNavigate(item.id);
                        onClose();
                      }}
                      className="w-full flex items-center gap-3.5 py-3.5 text-left hover:bg-[#F8F6F2] px-2 -mx-2 transition-colors cursor-pointer group"
                    >
                      <Icon size={16} strokeWidth={1.8} className="text-[#C11D38] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#191919] group-hover:text-[#C11D38] transition-colors">
                          {item.label}
                        </p>
                        <p className="text-[11px] text-[#6B6560] truncate">{item.subtitle}</p>
                      </div>
                    </button>
                  );
                })}
              </nav>

              {/* Editorial Quote */}
              <div className="pt-2 border-t border-[#191919]">
                <p className="text-[10px] uppercase tracking-[0.14em] font-bold text-[#C11D38] mb-2">
                  Editorial Note
                </p>
                <p className="text-base font-serif italic text-[#191919] leading-relaxed">
                  “Wine is bottled poetry.”
                </p>
                <p className="text-xs text-[#6B6560] mt-1.5">— Robert Louis Stevenson</p>
              </div>
            </div>

            {user && (
              <div className="pt-5 border-t border-[#E5E2DC] mt-6">
                <button
                  type="button"
                  onClick={() => {
                    onLogout();
                    onClose();
                  }}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-3 border border-[#E5E2DC] hover:border-[#C11D38] hover:text-[#C11D38] text-[#191919] text-xs font-bold uppercase tracking-[0.08em] rounded-[2px] transition-colors cursor-pointer"
                >
                  <LogOut size={14} />
                  <span>Sign Out</span>
                </button>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
