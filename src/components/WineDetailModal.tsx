import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { WineBottle, WINE_TYPE_CONFIG } from '../types';
import { X, Edit2, Trash2, Wine, ZoomIn } from 'lucide-react';
import { TasteProfileMeters, deriveWineProfile } from './TasteProfileMeters';

interface WineDetailModalProps {
  bottle: WineBottle | null;
  isOpen: boolean;
  onClose: () => void;
  onEdit: (bottle: WineBottle) => void;
  onDelete: (id: string) => void;
}

export const WineDetailModal: React.FC<WineDetailModalProps> = ({
  bottle,
  isOpen,
  onClose,
  onEdit,
  onDelete,
}) => {
  const [isImageZoomed, setIsImageZoomed] = useState(false);

  if (!isOpen || !bottle) return null;

  const typeConfig = WINE_TYPE_CONFIG[bottle.type] || WINE_TYPE_CONFIG['Red'];
  const tasteMetrics = deriveWineProfile(bottle);
  const summaryText = bottle.tastingSummary || bottle.tastingNotes;
  const winemakingText = bottle.winemaking || bottle.winemakingPhilosophy;

  const facts: { label: string; value: string }[] = [
    { label: 'Producer', value: bottle.producer || '—' },
    { label: 'Vintage', value: bottle.year || 'NV' },
    { label: 'Style', value: bottle.type },
    { label: 'Region', value: bottle.region || '—' },
    { label: 'Country', value: bottle.country || '—' },
    {
      label: 'Grapes',
      value: Array.isArray(bottle.grape) && bottle.grape.length > 0
        ? bottle.grape.join(', ')
        : typeof bottle.grape === 'string' && bottle.grape
        ? bottle.grape
        : '—',
    },
    ...(bottle.abv ? [{ label: 'ABV', value: bottle.abv }] : []),
    ...(bottle.body ? [{ label: 'Body', value: bottle.body }] : []),
    ...(bottle.price ? [{ label: 'Price', value: `฿${bottle.price.toLocaleString()}` }] : []),
  ];

  const hasLegacySensory = !!(
    bottle.appearance ||
    bottle.nose ||
    bottle.palate ||
    bottle.finish ||
    (Array.isArray(bottle.foodPairing) && bottle.foodPairing.length > 0) ||
    bottle.additionalNote
  );

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onClick={onClose}
          className="fixed inset-0 bg-[#191919]/55 pointer-events-auto"
        />

        {/* Wine Folly Guide Spread Modal */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          className="relative bg-white border border-[#E5E2DC] max-w-4xl w-full max-h-[92vh] overflow-y-auto z-[70] text-[#191919] pointer-events-auto my-auto flex flex-col"
        >
          {/* Top Style Color Band */}
          <div className="h-[5px] w-full shrink-0" style={{ backgroundColor: typeConfig.hex }} />

          {/* Close Bar */}
          <div className="flex items-center justify-between px-5 sm:px-8 py-4 border-b border-[#E5E2DC]">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: typeConfig.hex }}>
              {bottle.type} Guide{bottle.year ? ` · ${bottle.year}` : ''}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 inline-flex items-center justify-center border border-[#E5E2DC] hover:border-[#191919] text-[#191919] rounded-[2px] transition-colors cursor-pointer"
              aria-label="Close details"
            >
              <X size={16} />
            </button>
          </div>

          {/* Two-Column Guide Spread */}
          <div className="grid grid-cols-1 md:grid-cols-12 flex-1">
            {/* Left Column: Studio Image + Hairline Quick Facts */}
            <aside className="md:col-span-5 bg-[#F8F6F2] md:border-r border-b md:border-b-0 border-[#E5E2DC] p-5 sm:p-7 flex flex-col gap-6">
              <div
                onClick={() => bottle.imageUrl && setIsImageZoomed(true)}
                className={`w-full aspect-[3/4] bg-white border border-[#E5E2DC] flex items-center justify-center p-5 relative overflow-hidden ${
                  bottle.imageUrl ? 'cursor-zoom-in group' : ''
                }`}
                title={bottle.imageUrl ? 'Click to enlarge' : undefined}
              >
                {bottle.imageUrl ? (
                  <>
                    <img
                      src={bottle.imageUrl}
                      alt={bottle.name}
                      className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-300"
                      referrerPolicy="no-referrer"
                    />
                    <span className="absolute bottom-3 right-3 w-7 h-7 bg-white border border-[#E5E2DC] flex items-center justify-center text-[#191919] opacity-0 group-hover:opacity-100 transition-opacity">
                      <ZoomIn size={13} />
                    </span>
                  </>
                ) : (
                  <Wine size={56} className="text-[#C8C2B8]" strokeWidth={1.1} />
                )}
              </div>

              {/* Hairline Key Facts Table */}
              <dl className="divide-y divide-[#E5E2DC] border-y border-[#E5E2DC]">
                {facts.map((fact) => (
                  <div key={fact.label} className="py-2.5 flex items-baseline justify-between gap-4 text-xs">
                    <dt className="font-bold uppercase tracking-[0.1em] text-[#6B6560] shrink-0">
                      {fact.label}
                    </dt>
                    <dd className="text-right font-semibold text-[#191919] tabular-nums break-words">
                      {fact.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </aside>

            {/* Right Column: Title, Taste Profile Meters, Editorial Notes */}
            <div className="md:col-span-7 p-6 sm:p-8 space-y-7">
              <header className="space-y-2 border-b border-[#191919] pb-5">
                <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#191919] leading-[1.1] tracking-tight">
                  {bottle.name}
                </h2>
                <p className="text-sm text-[#6B6560]">
                  {[bottle.producer, bottle.region, bottle.country].filter(Boolean).join(' · ') || 'Personal Cellar Entry'}
                </p>
              </header>

              {/* Signature Wine Folly Taste Profile Meters */}
              <TasteProfileMeters
                metrics={tasteMetrics}
                color={typeConfig.hex}
                title="Taste Profile"
              />

              {/* Tasting Summary */}
              {summaryText && (
                <section className="py-5 border-y border-[#E5E2DC] space-y-2">
                  <h4 className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#191919]">
                    Tasting Summary
                  </h4>
                  <p className="font-serif italic text-base sm:text-lg text-[#191919] leading-relaxed">
                    “{summaryText}”
                  </p>
                </section>
              )}

              {/* Winemaking & Viticulture */}
              {(winemakingText || bottle.viticulture) && (
                <div className="grid grid-cols-1 gap-5">
                  {winemakingText && (
                    <section className="space-y-1.5">
                      <h4 className="text-[11px] font-bold uppercase tracking-[0.12em]" style={{ color: typeConfig.hex }}>
                        Winemaking Philosophy
                      </h4>
                      <p className="text-sm text-[#191919] leading-relaxed">
                        {winemakingText}
                      </p>
                    </section>
                  )}

                  {bottle.viticulture && (
                    <section className="space-y-1.5 pt-4 border-t border-[#E5E2DC]">
                      <h4 className="text-[11px] font-bold uppercase tracking-[0.12em]" style={{ color: typeConfig.hex }}>
                        Viticulture &amp; Vineyard
                      </h4>
                      <p className="text-sm text-[#191919] leading-relaxed">
                        {bottle.viticulture}
                      </p>
                    </section>
                  )}
                </div>
              )}

              {/* Legacy sensory fields shown only when populated on older bottles */}
              {hasLegacySensory && (
                <section className="pt-4 border-t border-[#E5E2DC] space-y-3">
                  <h4 className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#6B6560]">
                    Additional Notes
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    {bottle.appearance && (
                      <div>
                        <p className="font-bold uppercase tracking-wider text-[#6B6560] mb-1">Appearance</p>
                        <p className="text-[#191919] leading-relaxed">{bottle.appearance}</p>
                      </div>
                    )}
                    {bottle.nose && (
                      <div>
                        <p className="font-bold uppercase tracking-wider text-[#6B6560] mb-1">Nose</p>
                        <p className="text-[#191919] leading-relaxed">{bottle.nose}</p>
                      </div>
                    )}
                    {bottle.palate && (
                      <div>
                        <p className="font-bold uppercase tracking-wider text-[#6B6560] mb-1">Palate</p>
                        <p className="text-[#191919] leading-relaxed">{bottle.palate}</p>
                      </div>
                    )}
                    {bottle.finish && (
                      <div>
                        <p className="font-bold uppercase tracking-wider text-[#6B6560] mb-1">Finish</p>
                        <p className="text-[#191919] leading-relaxed">{bottle.finish}</p>
                      </div>
                    )}
                  </div>
                  {Array.isArray(bottle.foodPairing) && bottle.foodPairing.length > 0 && (
                    <div className="pt-2">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B6560] mb-1">
                        Food Pairings
                      </p>
                      <p className="text-xs text-[#191919] font-medium">
                        {bottle.foodPairing.join(' · ')}
                      </p>
                    </div>
                  )}
                  {bottle.additionalNote && (
                    <div className="pt-2">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B6560] mb-1">
                        Cellar Note
                      </p>
                      <p className="text-xs text-[#191919] leading-relaxed">{bottle.additionalNote}</p>
                    </div>
                  )}
                </section>
              )}
            </div>
          </div>

          {/* Footer Actions */}
          <div className="px-5 sm:px-8 py-4 border-t border-[#E5E2DC] bg-[#F8F6F2] flex items-center justify-between gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                onClose();
                onDelete(bottle.id);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#E5E2DC] hover:border-[#C11D38] text-[#6B6560] hover:text-[#C11D38] bg-white rounded-[2px] text-xs font-bold uppercase tracking-[0.08em] transition-colors cursor-pointer"
            >
              <Trash2 size={13} />
              <span>Delete</span>
            </button>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-[#E5E2DC] hover:border-[#191919] bg-white text-[#191919] rounded-[2px] text-xs font-bold uppercase tracking-[0.08em] transition-colors cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(bottle);
                }}
                className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#C11D38] hover:bg-[#9E162D] text-white rounded-[2px] text-xs font-bold uppercase tracking-[0.08em] transition-colors cursor-pointer"
              >
                <Edit2 size={13} />
                <span>Edit Entry</span>
              </button>
            </div>
          </div>
        </motion.div>

        {/* Image Lightbox */}
        <AnimatePresence>
          {isImageZoomed && bottle.imageUrl && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsImageZoomed(false)}
              className="fixed inset-0 z-[80] bg-[#191919]/85 flex items-center justify-center p-4 cursor-zoom-out"
            >
              <div
                className="relative max-w-md w-full aspect-[2/3] bg-white p-5 flex items-center justify-center"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => setIsImageZoomed(false)}
                  className="absolute top-3 right-3 w-9 h-9 bg-[#F8F6F2] hover:bg-[#191919] hover:text-white text-[#191919] flex items-center justify-center cursor-pointer transition-colors"
                  aria-label="Close zoom"
                >
                  <X size={16} />
                </button>
                <img
                  src={bottle.imageUrl}
                  alt={bottle.name}
                  className="max-h-full max-w-full object-contain"
                  referrerPolicy="no-referrer"
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </AnimatePresence>
  );
};
