import React from 'react';
import { ArrowUpRight } from 'lucide-react';

interface DashboardGridProps {
  bottleCount: number;
  regionCount: number;
  grapeCount: number;
  favoriteCount: number;
  onSelectCategory: (category: 'cellar' | 'regions' | 'grapes' | 'favorites') => void;
  isLoading?: boolean;
}

export const DashboardGrid: React.FC<DashboardGridProps> = ({
  bottleCount,
  regionCount,
  grapeCount,
  favoriteCount,
  onSelectCategory,
  isLoading = false,
}) => {
  const cards = [
    {
      id: 'cellar' as const,
      label: 'My Wines',
      count: bottleCount,
      subtext: 'Cellar Index',
      accent: '#8F1D2C',
    },
    {
      id: 'regions' as const,
      label: 'Regions',
      count: regionCount,
      subtext: 'Appellations',
      accent: '#5FA8AC',
    },
    {
      id: 'grapes' as const,
      label: 'Grape Guides',
      count: grapeCount,
      subtext: 'Varieties',
      accent: '#C4A23E',
    },
    {
      id: 'favorites' as const,
      label: 'Top Reserve',
      count: favoriteCount,
      subtext: 'Highlights',
      accent: '#D97828',
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 border-y border-l border-[#E5E2DC] bg-white">
      {cards.map((card) => (
        <button
          key={card.id}
          type="button"
          onClick={() => onSelectCategory(card.id)}
          className="relative p-5 md:p-6 border-r border-[#E5E2DC] border-b lg:border-b-0 text-left hover:bg-[#F8F6F2] transition-colors cursor-pointer group flex flex-col justify-between"
        >
          <span
            className="absolute top-0 left-0 right-0 h-[3px]"
            style={{ backgroundColor: card.accent }}
            aria-hidden="true"
          />
          <div className="flex items-center justify-between gap-2 mb-4">
            <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#6B6560]">
              {card.subtext}
            </span>
            <ArrowUpRight
              size={15}
              className="text-[#6B6560] group-hover:text-[#191919] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all"
            />
          </div>
          <div>
            {isLoading && card.count === 0 ? (
              <div className="h-9 w-14 bg-[#EAE6DF] animate-pulse mb-1" />
            ) : (
              <p className="text-3xl md:text-4xl font-serif font-bold text-[#191919] tabular-nums leading-none">
                {card.count}
              </p>
            )}
            <p className="text-sm font-semibold text-[#191919] mt-2">
              {card.label}
            </p>
          </div>
        </button>
      ))}
    </div>
  );
};
