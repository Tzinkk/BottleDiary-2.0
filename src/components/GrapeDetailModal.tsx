import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Edit2 } from 'lucide-react';
import { GrapeVariety } from '../types';
import { GrapeStructureBars } from './TasteProfileMeters';

interface GrapeDetailModalProps {
  grape: GrapeVariety | null;
  isOpen: boolean;
  onClose: () => void;
  onEdit: (grape: GrapeVariety) => void;
}

export const GrapeDetailModal: React.FC<GrapeDetailModalProps> = ({
  grape,
  isOpen,
  onClose,
  onEdit,
}) => {
  if (!isOpen || !grape) return null;

  const isRed = grape.type === 'Red';
  const bandColor = isRed ? '#8F1D2C' : '#C4A23E';

  return (
    <AnimatePresence>
      <div
        onClick={onClose}
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#191919]/55"
      >
        <motion.div
          onClick={(e) => e.stopPropagation()}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          className="w-full max-w-2xl bg-white border border-[#E5E2DC] flex flex-col max-h-[90vh] overflow-hidden text-[#191919]"
        >
          {/* Solid Wine Folly Poster Header Band */}
          <div
            className="p-6 sm:p-8 text-white flex items-start justify-between gap-4 shrink-0"
            style={{ backgroundColor: bandColor }}
          >
            <div className="space-y-1.5 min-w-0 flex-1">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/85">
                {isRed ? 'Red Grape Variety' : 'White Grape Variety'} · {grape.skin || 'Classic Skin'}
              </p>
              <h2 className="text-3xl sm:text-4xl font-serif font-bold text-white leading-tight tracking-tight">
                {grape.name}
              </h2>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(grape);
                }}
                className="h-9 px-3 bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold uppercase tracking-[0.08em] rounded-[2px] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Edit Variety"
              >
                <Edit2 size={13} />
                <span className="hidden sm:inline">Edit</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 bg-white/15 hover:bg-white/25 text-white rounded-[2px] inline-flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Close guide"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="p-6 sm:p-8 overflow-y-auto space-y-7 custom-scrollbar">
            {/* Structural Infographic Meters */}
            <section className="space-y-4">
              <h4 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#191919] border-b border-[#E5E2DC] pb-2">
                Structural Profile
              </h4>
              <GrapeStructureBars
                type={grape.type}
                body={grape.body}
                acidity={grape.acidity}
                tannin={grape.tannin}
                sweetness={grape.sweetness}
              />
            </section>

            {/* Primary Regions */}
            {Array.isArray(grape.locations) && grape.locations.length > 0 && (
              <section className="pt-5 border-t border-[#E5E2DC] space-y-2">
                <h4 className="text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: bandColor }}>
                  Key Growing Regions
                </h4>
                <p className="text-sm font-semibold text-[#191919] leading-relaxed">
                  {grape.locations.join(' · ')}
                </p>
              </section>
            )}

            {/* Aroma & Flavor */}
            {grape.aromaFlavor && (
              <section className="py-5 border-y border-[#E5E2DC] space-y-2">
                <h4 className="text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: bandColor }}>
                  Aroma &amp; Flavor Notes
                </h4>
                <p className="font-serif italic text-base sm:text-lg text-[#191919] leading-relaxed">
                  “{grape.aromaFlavor}”
                </p>
              </section>
            )}

            {/* Viticulture & Aging */}
            {grape.otherNotes && (
              <section className="space-y-1.5">
                <h4 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#191919]">
                  Viticulture &amp; Aging
                </h4>
                <p className="text-sm text-[#191919] leading-relaxed">{grape.otherNotes}</p>
              </section>
            )}

            {/* History & Notes */}
            {grape.additionalNotes && (
              <section className="pt-4 border-t border-[#E5E2DC] space-y-1.5">
                <h4 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#6B6560]">
                  Origin &amp; Notes
                </h4>
                <p className="text-sm text-[#6B6560] leading-relaxed">{grape.additionalNotes}</p>
              </section>
            )}

            {/* Food Pairings */}
            {Array.isArray(grape.foodPairing) && grape.foodPairing.length > 0 && (
              <section className="pt-4 border-t border-[#E5E2DC] space-y-2">
                <h4 className="text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: bandColor }}>
                  Food Pairings
                </h4>
                <p className="text-sm font-medium text-[#191919] leading-relaxed">
                  {grape.foodPairing.join(' · ')}
                </p>
              </section>
            )}
          </div>

          {/* Footer */}
          <div className="px-6 sm:px-8 py-4 bg-[#F8F6F2] border-t border-[#E5E2DC] flex items-center justify-between shrink-0">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#6B6560]">
              Grape Variety Guide
            </span>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 bg-[#191919] hover:bg-[#C11D38] text-white rounded-[2px] text-xs font-bold uppercase tracking-[0.1em] transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
