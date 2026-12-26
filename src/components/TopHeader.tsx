import React from 'react';
import { Menu, Plus } from 'lucide-react';
import { User } from 'firebase/auth';

export type HeaderNavView = 'home' | 'cellar' | 'explore' | 'grapes' | 'profile';

interface TopHeaderProps {
  user?: User | null;
  currentView?: string;
  onNavigate?: (view: HeaderNavView) => void;
  onAddWine?: () => void;
  onOpenMenu: () => void;
  // Optional legacy props kept for backwards compatibility
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  isFilterExpanded?: boolean;
  onToggleFilter?: () => void;
}

const NAV_ITEMS: { id: HeaderNavView; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'cellar', label: 'My Wines' },
  { id: 'explore', label: 'Explore' },
  { id: 'grapes', label: 'Grapes' },
  { id: 'profile', label: 'Profile' },
];

export const TopHeader: React.FC<TopHeaderProps> = ({
  currentView = 'home',
  onNavigate,
  onAddWine,
  onOpenMenu,
}) => {
  return (
    <header className="w-full bg-white/95 backdrop-blur-md border-b border-[#E5E2DC] sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 md:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate?.('home')}
          className="flex items-center gap-2.5 shrink-0 whitespace-nowrap cursor-pointer group"
        >
          <span className="w-2.5 h-6 bg-[#C11D38] shrink-0" aria-hidden="true" />
          <span className="font-serif font-bold text-xl tracking-tight text-[#191919] group-hover:text-[#C11D38] transition-colors">
            Bottle Diary
          </span>
        </button>

        {/* Zone 2: Single-line Primary Navigation (desktop) */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary">
          {NAV_ITEMS.map((item) => {
            const isActive =
              currentView === item.id ||
              (item.id === 'home' && currentView === 'wine-of-the-day') ||
              (item.id === 'explore' && currentView === 'tutor') ||
              (item.id === 'profile' && currentView === 'stats');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate?.(item.id)}
                className={`relative h-16 inline-flex items-center text-[13px] font-sans tracking-wide whitespace-nowrap transition-colors cursor-pointer ${
                  isActive
                    ? 'font-bold text-[#191919]'
                    : 'font-medium text-[#6B6560] hover:text-[#191919]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#C11D38]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action + Mobile Menu Trigger */}
        <div className="flex items-center gap-3 shrink-0">
          {onAddWine && (
            <button
              type="button"
              onClick={onAddWine}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 bg-[#C11D38] hover:bg-[#9E162D] text-white text-xs font-bold uppercase tracking-[0.08em] rounded-[2px] whitespace-nowrap transition-colors cursor-pointer"
            >
              <Plus size={14} strokeWidth={2.5} />
              Add Wine
            </button>
          )}
          <button
            type="button"
            onClick={onOpenMenu}
            className="w-10 h-10 inline-flex items-center justify-center border border-[#E5E2DC] hover:border-[#191919] bg-white text-[#191919] rounded-[2px] transition-colors cursor-pointer"
            title="Open Navigation Menu"
            aria-label="Open Navigation Menu"
          >
            <Menu size={18} strokeWidth={1.8} />
          </button>
        </div>
      </div>
    </header>
  );
};
