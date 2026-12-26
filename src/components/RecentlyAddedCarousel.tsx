import React from 'react';
import { WineBottle, WINE_TYPE_CONFIG } from '../types';
import { Wine, ArrowRight } from 'lucide-react';
import { MiniBodyScale } from './TasteProfileMeters';

interface RecentlyAddedCarouselProps {
  bottles: WineBottle[];
  onSelectBottle: (bottle: WineBottle) => void;
  onViewAll: () => void;
  typeConfigMap?: Record<string, { text: string; bg: string; border: string; hex?: string }>;
  isLoading?: boolean;
}

export const RecentlyAddedCarousel: React.FC<RecentlyAddedCarouselProps> = ({
  bottles,
  onSelectBottle,
  onViewAll,
  isLoading = false,
}) => {
  const recentBottles = [...bottles]
    .sort((a, b) => (b.dateAdded || 0) - (a.dateAdded || 0))
    .slice(0, 8);

  return (
    <section className="space-y-5">
      <div className="flex items-end justify-between border-b border-[#191919] pb-3 gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#C11D38] mb-1">
            Recent Entries
          </p>
          <h3 className="text-2xl md:text-3xl font-serif font-bold text-[#191919] tracking-tight">
            Recently Added
          </h3>
        </div>
        <button
          type="button"
          onClick={onViewAll}
          className="text-xs font-bold uppercase tracking-[0.1em] text-[#191919] hover:text-[#C11D38] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap pb-1"
        >
          <span>View All</span>
          <ArrowRight size={14} />
        </button>
      </div>

      <div className="flex gap-5 overflow-x-auto pb-4 pt-1 scroll-smooth -mx-1 px-1 scroll-hide touch-pan-x">
        {recentBottles.map((bottle) => {
          const typeCfg = WINE_TYPE_CONFIG[bottle.type] || WINE_TYPE_CONFIG['Red'];

          return (
            <button
              key={bottle.id}
              type="button"
              onClick={() => onSelectBottle(bottle)}
              className="w-[216px] min-w-[216px] bg-white border border-[#E5E2DC] hover:border-[#191919] text-left transition-colors cursor-pointer flex flex-col justify-between shrink-0 group relative overflow-hidden"
            >
              {/* Top 3px Wine Folly Style Color Bar */}
              <div
                className="w-full h-[3px] shrink-0"
                style={{ backgroundColor: typeCfg.hex }}
                aria-hidden="true"
              />

              {/* Studio Bottle Frame */}
              <div className="w-full aspect-[4/3] bg-[#F8F6F2] flex items-center justify-center p-4 overflow-hidden">
                {bottle.imageUrl ? (
                  <img
                    src={bottle.imageUrl}
                    alt={bottle.name}
                    className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <Wine size={40} className="text-[#C8C2B8]" strokeWidth={1.2} />
                )}
              </div>

              {/* Card Body */}
              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em]" style={{ color: typeCfg.hex }}>
                    {bottle.type}
                    {bottle.year ? ` · ${bottle.year}` : ''}
                  </p>
                  <h4
                    className="font-serif font-bold text-[#191919] text-base leading-snug line-clamp-2 group-hover:text-[#C11D38] transition-colors"
                    title={bottle.name}
                  >
                    {bottle.name}
                  </h4>
                  <p className="text-xs text-[#6B6560] truncate">
                    {bottle.region || bottle.producer || bottle.country || 'Estate Release'}
                  </p>
                </div>

                <div className="space-y-2.5 pt-3 border-t border-[#E5E2DC]">
                  <MiniBodyScale body={bottle.body} type={bottle.type} />
                  <div className="flex items-center justify-between text-xs">
                    {bottle.price ? (
                      <span className="font-mono font-semibold text-[#191919] tabular-nums">
                        ฿{bottle.price.toLocaleString()}
                      </span>
                    ) : (
                      <span className="font-mono text-[#6B6560]">{bottle.abv || '—'}</span>
                    )}
                    <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#191919] group-hover:text-[#C11D38]">
                      Open →
                    </span>
                  </div>
                </div>
              </div>
            </button>
          );
        })}

        {isLoading && recentBottles.length === 0 ? (
          Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={`skeleton-${idx}`}
              className="w-[216px] min-w-[216px] bg-white border border-[#E5E2DC] shrink-0 flex flex-col animate-pulse"
            >
              <div className="w-full h-[3px] bg-[#E5E2DC]" />
              <div className="w-full aspect-[4/3] bg-[#F8F6F2]" />
              <div className="p-4 space-y-2.5">
                <div className="h-2.5 bg-[#EAE6DF] w-1/3" />
                <div className="h-4 bg-[#EAE6DF] w-4/5" />
                <div className="h-3 bg-[#F2EFE9] w-1/2" />
              </div>
            </div>
          ))
        ) : recentBottles.length === 0 ? (
          <div className="w-full py-12 text-center text-[#6B6560] text-sm bg-[#F8F6F2] border border-[#E5E2DC]">
            No bottles recorded yet. Add your first wine to build your personal tasting atlas.
          </div>
        ) : null}
      </div>
    </section>
  );
};
