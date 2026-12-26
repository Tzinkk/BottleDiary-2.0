import React from 'react';
import { WineBottle, WineType, WINE_TYPE_CONFIG } from '../types';

export interface TasteMetric {
  label: string;
  score: number; // 1 to 5
  lowLabel: string;
  highLabel: string;
  valueText?: string;
}

export function mapLevelToScore(level?: string, fallback = 3): number {
  if (!level) return fallback;
  const s = level.toLowerCase().trim();
  if (s.includes('none') || s.includes('zero') || s.includes('dry')) return 1;
  if (s.includes('very light') || s.includes('bone')) return 1;
  if (s.includes('medium-minus') || s.includes('medium-') || s.includes('med-minus') || s.includes('med-') || s.includes('off-dry') || s.includes('low-med')) return 2;
  if (s.includes('medium-plus') || s.includes('medium+') || s.includes('med-plus') || s.includes('med+') || s.includes('med-high') || s.includes('medium-full') || s.includes('semi-sweet')) return 4;
  if (s.includes('light') || s.includes('low') || s.includes('soft') || s.includes('delicate')) return 1;
  if (s.includes('full') || s.includes('high') || s.includes('bold') || s.includes('sweet') || s.includes('intense') || s.includes('very')) return 5;
  if (s.includes('medium') || s.includes('med') || s.includes('moderate') || s.includes('balanced')) return 3;
  return fallback;
}

export function parseAbvValue(abv?: string): number | null {
  if (!abv) return null;
  const match = abv.replace(',', '.').match(/(\d+(?:\.\d+)?)/);
  if (!match) return null;
  const val = parseFloat(match[1]);
  return Number.isFinite(val) ? val : null;
}

function getAbvScore(abv?: string, type?: WineType): { score: number; text: string } {
  const num = parseAbvValue(abv);
  if (num !== null) {
    let score = 3;
    if (num < 10) score = 1;
    else if (num < 11.8) score = 2;
    else if (num < 13.3) score = 3;
    else if (num < 14.5) score = 4;
    else score = 5;
    return { score, text: `${num % 1 === 0 ? num.toFixed(0) : num.toFixed(1)}%` };
  }
  switch (type) {
    case 'Sparkling':
    case 'Pet Nat':
      return { score: 2, text: 'Est.' };
    case 'Sake':
      return { score: 4, text: 'Est.' };
    case 'Sato':
      return { score: 1, text: 'Est.' };
    case 'Natural White':
    case 'Rosé':
      return { score: 2, text: 'Est.' };
    default:
      return { score: 3, text: 'Est.' };
  }
}

export function deriveWineProfile(bottle: WineBottle): TasteMetric[] {
  const type = bottle.type;
  const bodyDefaults: Record<string, number> = {
    'Red': 4,
    'Natural Red': 3,
    'White': 2,
    'Natural White': 2,
    'Rosé': 2,
    'Sparkling': 2,
    'Pet Nat': 2,
    'Orange': 3,
    'Sato': 2,
    'Sake': 3,
  };
  const acidityDefaults: Record<string, number> = {
    'Red': 3,
    'Natural Red': 4,
    'White': 4,
    'Natural White': 4,
    'Rosé': 4,
    'Sparkling': 5,
    'Pet Nat': 4,
    'Orange': 4,
    'Sato': 2,
    'Sake': 2,
  };
  const tanninDefaults: Record<string, number> = {
    'Red': 4,
    'Natural Red': 3,
    'White': 1,
    'Natural White': 1,
    'Rosé': 1,
    'Sparkling': 1,
    'Pet Nat': 1,
    'Orange': 3,
    'Sato': 1,
    'Sake': 1,
  };
  const sweetnessDefaults: Record<string, number> = {
    'Red': 1,
    'Natural Red': 1,
    'White': 1,
    'Natural White': 1,
    'Rosé': 1,
    'Sparkling': 2,
    'Pet Nat': 2,
    'Orange': 1,
    'Sato': 3,
    'Sake': 2,
  };

  const bodyScore = bottle.body
    ? mapLevelToScore(bottle.body, bodyDefaults[type] ?? 3)
    : (bodyDefaults[type] ?? 3);

  const abvMeta = getAbvScore(bottle.abv, type);

  return [
    {
      label: 'Body',
      score: bodyScore,
      lowLabel: 'Light',
      highLabel: 'Full',
      valueText: bottle.body || (bodyScore <= 2 ? 'Light' : bodyScore === 3 ? 'Medium' : 'Full'),
    },
    {
      label: 'Acidity',
      score: acidityDefaults[type] ?? 3,
      lowLabel: 'Soft',
      highLabel: 'High',
    },
    {
      label: 'Tannin',
      score: tanninDefaults[type] ?? 1,
      lowLabel: 'None',
      highLabel: 'Bold',
    },
    {
      label: 'Sweetness',
      score: sweetnessDefaults[type] ?? 1,
      lowLabel: 'Dry',
      highLabel: 'Sweet',
    },
    {
      label: 'Alcohol',
      score: abvMeta.score,
      lowLabel: 'Low',
      highLabel: 'High',
      valueText: abvMeta.text,
    },
  ];
}

interface TasteProfileMetersProps {
  metrics: TasteMetric[];
  color?: string;
  compact?: boolean;
  showAxisLabels?: boolean;
  title?: string;
}

export const TasteProfileMeters: React.FC<TasteProfileMetersProps> = ({
  metrics,
  color = '#8F1D2C',
  compact = false,
  showAxisLabels = true,
  title,
}) => {
  return (
    <div className={compact ? 'space-y-2.5' : 'space-y-4'}>
      {title && (
        <div className="flex items-center justify-between border-b border-[#E5E2DC] pb-2">
          <h4 className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#191919] font-sans">
            {title}
          </h4>
          <span className="text-[10px] font-mono uppercase tracking-wider text-[#6B6560]">
            Scale 1–5
          </span>
        </div>
      )}
      <div className={compact ? 'space-y-2.5' : 'space-y-3.5'}>
        {metrics.map((metric) => {
          const clamped = Math.max(0, Math.min(5, Math.round(metric.score)));
          return (
            <div key={metric.label} className="space-y-1">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#191919] font-sans">
                  {metric.label}
                </span>
                {metric.valueText && (
                  <span className="text-[11px] font-mono text-[#6B6560] tabular-nums">
                    {metric.valueText}
                  </span>
                )}
              </div>
              <div
                className="grid grid-cols-5 gap-1.5"
                role="meter"
                aria-label={`${metric.label} ${clamped} out of 5`}
                aria-valuenow={clamped}
                aria-valuemin={1}
                aria-valuemax={5}
              >
                {[1, 2, 3, 4, 5].map((segment) => (
                  <span
                    key={segment}
                    className={compact ? 'h-1.5 w-full rounded-[1px]' : 'h-2 w-full rounded-[1px]'}
                    style={{
                      backgroundColor: segment <= clamped ? color : '#EAE6DF',
                    }}
                  />
                ))}
              </div>
              {showAxisLabels && (
                <div className="flex justify-between text-[10px] text-[#6B6560] font-sans tracking-wide">
                  <span>{metric.lowLabel}</span>
                  <span>{metric.highLabel}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface MiniBodyScaleProps {
  body?: string;
  type: WineType;
  label?: boolean;
  className?: string;
}

export const MiniBodyScale: React.FC<MiniBodyScaleProps> = ({
  body,
  type,
  label = true,
  className = '',
}) => {
  const typeCfg = WINE_TYPE_CONFIG[type] || WINE_TYPE_CONFIG['Red'];
  const defaultScore = type === 'Red' ? 4 : type === 'Orange' || type === 'Natural Red' || type === 'Sake' ? 3 : 2;
  const score = body ? mapLevelToScore(body, defaultScore) : defaultScore;
  const clamped = Math.max(1, Math.min(5, Math.round(score)));

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {label && (
        <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#6B6560] shrink-0">
          Body
        </span>
      )}
      <div className="flex items-center gap-[3px]" aria-label={`Body ${clamped} of 5`}>
        {[1, 2, 3, 4, 5].map((seg) => (
          <span
            key={seg}
            className="h-[5px] w-[10px] rounded-[1px]"
            style={{ backgroundColor: seg <= clamped ? typeCfg.hex : '#E5E2DC' }}
          />
        ))}
      </div>
    </div>
  );
};

interface GrapeStructureBarsProps {
  body?: string;
  acidity?: string;
  tannin?: string;
  sweetness?: string;
  type: 'Red' | 'White';
  compact?: boolean;
}

export const GrapeStructureBars: React.FC<GrapeStructureBarsProps> = ({
  body,
  acidity,
  tannin,
  sweetness,
  type,
  compact = false,
}) => {
  const color = type === 'Red' ? '#8F1D2C' : '#C4A23E';
  const rows: TasteMetric[] = [
    { label: 'Body', score: mapLevelToScore(body, 3), lowLabel: 'Light', highLabel: 'Full', valueText: body || '—' },
    { label: 'Acidity', score: mapLevelToScore(acidity, 3), lowLabel: 'Soft', highLabel: 'High', valueText: acidity || '—' },
    { label: 'Tannin', score: mapLevelToScore(tannin, type === 'Red' ? 3 : 1), lowLabel: 'None', highLabel: 'Bold', valueText: tannin || '—' },
    { label: 'Sweetness', score: mapLevelToScore(sweetness, 1), lowLabel: 'Dry', highLabel: 'Sweet', valueText: sweetness || '—' },
  ];

  return (
    <TasteProfileMeters
      metrics={rows}
      color={color}
      compact={compact}
      showAxisLabels={!compact}
    />
  );
};
