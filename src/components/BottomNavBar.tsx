import React from 'react';
import { Home as HomeIcon, Wine, Plus, Compass, User as UserIcon } from 'lucide-react';

export type MainNavTab = 'home' | 'cellar' | 'explore' | 'profile';

export interface BottomNavBarProps {
  currentTab: MainNavTab;
  onSelectTab: (tab: MainNavTab) => void;
  onAddNewWine?: () => void;
  onOpenAddModal?: () => void;
  wineCount?: number;
  totalBottles?: number;
}

export const BottomNavBar: React.FC<BottomNavBarProps> = ({
  currentTab,
  onSelectTab,
  onAddNewWine,
  onOpenAddModal,
  wineCount,
  totalBottles,
}) => {
  const handleAdd = () => {
    if (onAddNewWine) {
      onAddNewWine();
    } else if (onOpenAddModal) {
      onOpenAddModal();
    }
  };

  const count = wineCount ?? totalBottles ?? 0;

  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 backdrop-blur-md border-t border-[#E5E2DC] pointer-events-auto"
      aria-label="Mobile navigation"
    >
      <div className="h-full max-w-lg mx-auto px-2 grid grid-cols-5 items-center">
        {/* 1: Home */}
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className={`flex flex-col items-center justify-center h-full gap-1 transition-colors cursor-pointer ${
            currentTab === 'home' ? 'text-[#C11D38]' : 'text-[#6B6560] hover:text-[#191919]'
          }`}
        >
          <HomeIcon size={19} strokeWidth={currentTab === 'home' ? 2.4 : 1.7} />
          <span className="text-[10px] font-sans font-semibold tracking-wide">Home</span>
        </button>

        {/* 2: My Wines */}
        <button
          type="button"
          onClick={() => onSelectTab('cellar')}
          className={`flex flex-col items-center justify-center h-full gap-1 transition-colors cursor-pointer ${
            currentTab === 'cellar' ? 'text-[#C11D38]' : 'text-[#6B6560] hover:text-[#191919]'
          }`}
        >
          <div className="relative">
            <Wine size={19} strokeWidth={currentTab === 'cellar' ? 2.4 : 1.7} />
            {count > 0 && (
              <span className="absolute -top-1.5 -right-2.5 text-[9px] font-mono font-bold text-[#C11D38] tabular-nums bg-white px-0.5 leading-none">
                {count > 99 ? '99+' : count}
              </span>
            )}
          </div>
          <span className="text-[10px] font-sans font-semibold tracking-wide">Wines</span>
        </button>

        {/* 3: Compact centered Add button */}
        <div className="flex items-center justify-center h-full">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              handleAdd();
            }}
            className="w-11 h-11 bg-[#C11D38] hover:bg-[#9E162D] active:scale-95 text-white rounded-[2px] flex items-center justify-center transition-colors cursor-pointer"
            title="New Cellar Entry"
            aria-label="Add new wine bottle"
          >
            <Plus size={22} strokeWidth={2.4} />
          </button>
        </div>

        {/* 4: Explore */}
        <button
          type="button"
          onClick={() => onSelectTab('explore')}
          className={`flex flex-col items-center justify-center h-full gap-1 transition-colors cursor-pointer ${
            currentTab === 'explore' ? 'text-[#C11D38]' : 'text-[#6B6560] hover:text-[#191919]'
          }`}
        >
          <Compass size={19} strokeWidth={currentTab === 'explore' ? 2.4 : 1.7} />
          <span className="text-[10px] font-sans font-semibold tracking-wide">Explore</span>
        </button>

        {/* 5: Profile */}
        <button
          type="button"
          onClick={() => onSelectTab('profile')}
          className={`flex flex-col items-center justify-center h-full gap-1 transition-colors cursor-pointer ${
            currentTab === 'profile' ? 'text-[#C11D38]' : 'text-[#6B6560] hover:text-[#191919]'
          }`}
        >
          <UserIcon size={19} strokeWidth={currentTab === 'profile' ? 2.4 : 1.7} />
          <span className="text-[10px] font-sans font-semibold tracking-wide">Profile</span>
        </button>
      </div>
    </nav>
  );
};
