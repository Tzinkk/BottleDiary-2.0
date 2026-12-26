import React from 'react';
import { WineBottle, WINE_TYPE_CONFIG } from '../types';
import { Wine, Edit2 } from 'lucide-react';
import { MiniBodyScale } from './TasteProfileMeters';

interface WineGridCardProps {
  bottle: WineBottle;
  onSelect: (bottle: WineBottle) => void;
  onEdit: (bottle: WineBottle) => void;
  onDelete?: (id: string) => void;
}

export const WineGridCard: React.FC<WineGridCardProps> = ({
  bottle,
  onSelect,
  onEdit,
}) => {
  const typeConfig = WINE_TYPE_CONFIG[bottle.type] || WINE_TYPE_CONFIG['Red'];
  const origin = [bottle.region, bottle.country].filter(Boolean).join(', ');

  return (
    <article
      onClick={() => onSelect(bottle)}
      className="bg-white border border-[#E5E2DC] hover:border-[#191919] transition-colors cursor-pointer flex flex-col justify-between group overflow-hidden relative"
    >
      {/* Top 3px Wine Folly Style Color Bar */}
      <div
        className="w-full h-[3px] shrink-0"
        style={{ backgroundColor: typeConfig.hex }}
        aria-hidden="true"
      />

      {/* Studio Bottle Frame */}
      <div className="relative w-full aspect-[3/4] bg-[#F8F6F2] flex items-center justify-center p-5 overflow-hidden">
        {bottle.imageUrl ? (
          <img
            src={bottle.imageUrl}
            alt={bottle.name}
            className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
            referrerPolicy="no-referrer"
          />
        ) : (
          <Wine
            size={48}
            className="text-[#C8C2B8] group-hover:text-[#8F1D2C]/60 transition-colors"
            strokeWidth={1.15}
          />
        )}

        {/* Quick Edit Action */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onEdit(bottle);
          }}
          className="absolute top-3 right-3 w-8 h-8 bg-white/95 border border-[#E5E2DC] hover:border-[#191919] text-[#191919] rounded-[2px] flex items-center justify-center opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer"
          title="Edit Wine"
          aria-label="Edit Wine"
        >
          <Edit2 size={13} />
        </button>
      </div>

      {/* Card Body */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div className="space-y-1.5">
          {/* Unboxed inline metadata line */}
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] truncate">
            <span style={{ color: typeConfig.hex }}>{bottle.type}</span>
            {bottle.year ? (
              <span className="text-[#6B6560] font-mono tabular-nums"> · {bottle.year}</span>
            ) : null}
          </p>

          <h3
            className="font-serif font-bold text-base sm:text-[17px] text-[#191919] leading-snug line-clamp-2 group-hover:text-[#C11D38] transition-colors"
            title={bottle.name}
          >
            {bottle.name}
          </h3>

          <p className="text-xs text-[#6B6560] truncate" title={bottle.producer || origin}>
            {bottle.producer || origin || 'Reserve Producer'}
          </p>

          {origin && bottle.producer && (
            <p className="text-[11px] text-[#6B6560]/80 truncate">{origin}</p>
          )}
        </div>

        <div className="pt-3 border-t border-[#E5E2DC] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <MiniBodyScale body={bottle.body} type={bottle.type} />
            {bottle.abv && (
              <span className="text-[10px] font-mono text-[#6B6560] tabular-nums shrink-0">
                {bottle.abv}
              </span>
            )}
          </div>

          <div className="flex items-center justify-between text-xs">
            {bottle.price ? (
              <span className="font-mono font-semibold text-[#191919] tabular-nums">
                ฿{bottle.price.toLocaleString()}
              </span>
            ) : (
              <span className="text-[11px] text-[#6B6560]">Guide Entry</span>
            )}
            <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#191919] group-hover:text-[#C11D38]">
              Details →
            </span>
          </div>
        </div>
      </div>
    </article>
  );
};
