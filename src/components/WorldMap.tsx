import React, { useEffect, useState, useRef, useMemo } from 'react';
import * as d3 from 'd3';
import { WineBottle, WINE_TYPE_CONFIG } from '../types';
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  ChevronRight,
  ArrowLeft,
  Wine,
  X,
} from 'lucide-react';
import { MiniBodyScale } from './TasteProfileMeters';

interface WorldMapProps {
  bottles: WineBottle[];
  onSelectBottle?: (bottle: WineBottle) => void;
}

const normalizeCountryName = (c?: string | null): string => {
  if (!c) return '';
  const s = c.trim().toLowerCase();
  if (s === 'usa' || s === 'us' || s === 'united states of america') return 'united states';
  if (s === 'uk' || s === 'great britain' || s === 'england') return 'united kingdom';
  if (s === 'korea' || s === 'south korea') return 'south korea';
  if (s === 'viet nam' || s === 'vietnam') return 'vietnam';
  if (s === 'russian federation' || s === 'russia') return 'russia';
  return s;
};

const isCountryMatch = (c1?: string | null, c2?: string | null): boolean => {
  if (!c1 || !c2) return false;
  const n1 = normalizeCountryName(c1);
  const n2 = normalizeCountryName(c2);
  return n1 === n2 || n1.includes(n2) || n2.includes(n1);
};

const COUNTRY_FLAGS: Record<string, string> = {
  'france': '🇫🇷',
  'italy': '🇮🇹',
  'spain': '🇪🇸',
  'united states': '🇺🇸',
  'usa': '🇺🇸',
  'us': '🇺🇸',
  'australia': '🇦🇺',
  'germany': '🇩🇪',
  'austria': '🇦🇹',
  'new zealand': '🇳🇿',
  'portugal': '🇵🇹',
  'argentina': '🇦🇷',
  'chile': '🇨🇱',
  'south africa': '🇿🇦',
  'greece': '🇬🇷',
  'thailand': '🇹🇭',
  'japan': '🇯🇵',
  'united kingdom': '🇬🇧',
  'uk': '🇬🇧',
  'great britain': '🇬🇧',
  'england': '🇬🇧',
  'canada': '🇨🇦',
  'switzerland': '🇨🇭',
  'hungary': '🇭🇺',
  'lebanon': '🇱🇧',
  'israel': '🇮🇱',
  'georgia': '🇬🇪',
  'armenia': '🇦🇲',
  'china': '🇨🇳',
  'uruguay': '🇺🇾',
  'mexico': '🇲🇽',
  'slovenia': '🇸🇮',
  'croatia': '🇭🇷',
  'romania': '🇷🇴',
  'bulgaria': '🇧🇬',
  'brazil': '🇧🇷',
  'turkey': '🇹🇷',
  'india': '🇮🇳',
};

export const getCountryFlag = (country?: string | null): string => {
  if (!country) return '·';
  const clean = country.trim().toLowerCase();
  if (COUNTRY_FLAGS[clean]) return COUNTRY_FLAGS[clean];
  for (const [key, flag] of Object.entries(COUNTRY_FLAGS)) {
    if (clean.includes(key) || key.includes(clean)) {
      return flag;
    }
  }
  return '·';
};

export const WorldMap: React.FC<WorldMapProps> = ({ bottles, onSelectBottle }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const breakdownRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 420 });
  const [geoData, setGeoData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tooltip, setTooltip] = useState<{ name: string; count: number; x: number; y: number } | null>(null);

  const [selectedCountry, setSelectedCountry] = useState<string | null>(null);
  const [selectedRegion, setSelectedRegion] = useState<string | null>(null);
  const [selectedGrapeFilter, setSelectedGrapeFilter] = useState<string | null>(null);

  const [zoomScale, setZoomScale] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (!containerRef.current) return;
    const updateDimensions = () => {
      if (!containerRef.current) return;
      const { width } = containerRef.current.getBoundingClientRect();
      const calculatedHeight = Math.max(300, Math.min(460, width * 0.48));
      setDimensions({ width, height: calculatedHeight });
    };
    updateDimensions();
    const resizeObserver = new ResizeObserver(updateDimensions);
    resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, []);

  useEffect(() => {
    let active = true;
    const geoJsonUrls = [
      'https://raw.githubusercontent.com/holtzy/D3-graph-gallery/master/DATA/world.geojson',
      'https://raw.githubusercontent.com/datasets/geo-countries/master/data/countries.geojson',
    ];

    const fetchGeoJson = async () => {
      for (const url of geoJsonUrls) {
        try {
          const response = await fetch(url);
          if (!response.ok) throw new Error(`HTTP error ${response.status}`);
          const data = await response.json();
          if (active) {
            setGeoData(data);
            setLoading(false);
            return;
          }
        } catch (e) {
          console.warn(`Failed to fetch from ${url}:`, e);
        }
      }
      if (active) {
        setError('Unable to load world map data. Please check your connection.');
        setLoading(false);
      }
    };

    fetchGeoJson();
    return () => {
      active = false;
    };
  }, []);

  const countryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    bottles.forEach(b => {
      if (b.country) {
        const normalized = b.country.trim().toLowerCase();
        counts[normalized] = (counts[normalized] || 0) + 1;
      }
    });
    return counts;
  }, [bottles]);

  const matchCountryCount = (geoName: string) => {
    const normGeo = geoName.trim().toLowerCase();
    if (countryCounts[normGeo] !== undefined) return countryCounts[normGeo];
    for (const [userCountry, count] of Object.entries(countryCounts)) {
      if (isCountryMatch(userCountry, geoName)) return count;
    }
    return 0;
  };

  const activeCountriesList = useMemo(() => {
    const map = new Map<string, { name: string; count: number }>();
    bottles.forEach(b => {
      const countryRaw = b.country?.trim() || 'Other / Unspecified';
      const norm = normalizeCountryName(countryRaw);
      let displayName =
        countryRaw === 'Other / Unspecified'
          ? 'Other / Unspecified'
          : countryRaw.replace(/\b\w/g, c => c.toUpperCase());
      if (norm === 'united states') displayName = 'United States';
      if (norm === 'united kingdom') displayName = 'United Kingdom';
      if (norm === 'south korea') displayName = 'South Korea';

      const existing = map.get(norm);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(norm, { name: displayName, count: 1 });
      }
    });
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [bottles]);

  const maxCount = useMemo(() => {
    const counts = Object.values(countryCounts) as number[];
    return counts.length > 0 ? Math.max(...counts) : 0;
  }, [countryCounts]);

  // Wine Folly Crimson Choropleth Scale
  const colorScale = useMemo(() => {
    return d3
      .scaleLinear<string>()
      .domain([1, Math.max(2, maxCount)])
      .range(['#E2B4BC', '#8F1D2C']);
  }, [maxCount]);

  const projection = useMemo(() => {
    return d3
      .geoNaturalEarth1()
      .scale((dimensions.width / 5.7) * zoomScale)
      .translate([dimensions.width / 2 + offsetX, dimensions.height / 1.75 + offsetY]);
  }, [dimensions, zoomScale, offsetX, offsetY]);

  const pathGenerator = useMemo(() => d3.geoPath().projection(projection), [projection]);

  const selectedCountryBottles = useMemo(() => {
    if (!selectedCountry) return [];
    return bottles.filter(b => {
      const countryRaw = b.country?.trim() || 'Other / Unspecified';
      if (selectedCountry === 'Other / Unspecified') {
        return !b.country || countryRaw === 'Other / Unspecified';
      }
      return isCountryMatch(countryRaw, selectedCountry);
    });
  }, [bottles, selectedCountry]);

  const regionsList = useMemo(() => {
    if (!selectedCountry || selectedCountryBottles.length === 0) return [];
    const regionMap = new Map<string, { name: string; bottles: WineBottle[]; grapes: string[] }>();

    selectedCountryBottles.forEach(b => {
      const regionName = b.region?.trim() ? b.region.trim() : 'Other / Unspecified';
      const existing = regionMap.get(regionName);
      if (existing) {
        existing.bottles.push(b);
        (b.grape || []).forEach(g => {
          if (g && !existing.grapes.includes(g.trim())) existing.grapes.push(g.trim());
        });
      } else {
        regionMap.set(regionName, {
          name: regionName,
          bottles: [b],
          grapes: (b.grape || []).map(g => g.trim()).filter(Boolean),
        });
      }
    });

    return Array.from(regionMap.values())
      .map(r => ({ ...r, count: r.bottles.length }))
      .sort((a, b) => b.count - a.count);
  }, [selectedCountry, selectedCountryBottles]);

  const selectedRegionBottles = useMemo(() => {
    if (!selectedRegion || selectedCountryBottles.length === 0) return [];
    return selectedCountryBottles.filter(b => {
      const regionName = b.region?.trim() ? b.region.trim() : 'Other / Unspecified';
      return regionName.toLowerCase() === selectedRegion.toLowerCase();
    });
  }, [selectedRegion, selectedCountryBottles]);

  const regionGrapesList = useMemo(() => {
    if (selectedRegionBottles.length === 0) return [];
    const counts: Record<string, number> = {};
    selectedRegionBottles.forEach(b => {
      if (b.grape && b.grape.length > 0) {
        b.grape.forEach(g => {
          const trimmed = g.trim();
          if (trimmed) counts[trimmed] = (counts[trimmed] || 0) + 1;
        });
      } else {
        counts['Other / Unspecified'] = (counts['Other / Unspecified'] || 0) + 1;
      }
    });
    return Object.entries(counts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, [selectedRegionBottles]);

  const displayedBottlesInRegion = useMemo(() => {
    if (!selectedGrapeFilter) return selectedRegionBottles;
    if (selectedGrapeFilter === 'Other / Unspecified') {
      return selectedRegionBottles.filter(b => !b.grape || b.grape.length === 0);
    }
    return selectedRegionBottles.filter(b =>
      (b.grape || []).some(g => g.trim().toLowerCase() === selectedGrapeFilter.toLowerCase())
    );
  }, [selectedRegionBottles, selectedGrapeFilter]);

  const handleCountrySelectFromMap = (geoName: string) => {
    const match = activeCountriesList.find(c => isCountryMatch(c.name, geoName));
    if (match) {
      setSelectedCountry(match.name);
      setSelectedRegion(null);
      setSelectedGrapeFilter(null);
      breakdownRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  const handleMouseEnter = (e: React.MouseEvent, geoName: string, count: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    setTooltip({ name: geoName, count, x: e.clientX - rect.left, y: e.clientY - rect.top - 10 });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (tooltip && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      setTooltip(prev => (prev ? { ...prev, x: e.clientX - rect.left, y: e.clientY - rect.top - 10 } : null));
    }
  };

  const handleMouseLeave = () => setTooltip(null);

  const handleZoomIn = () => setZoomScale(prev => Math.min(5, prev + 0.3));
  const handleZoomOut = () => setZoomScale(prev => Math.max(0.8, prev - 0.3));
  const handleResetZoom = () => {
    setZoomScale(1);
    setOffsetX(0);
    setOffsetY(0);
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handleDragMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setOffsetX(prev => prev + (e.clientX - dragStart.x));
    setOffsetY(prev => prev + (e.clientY - dragStart.y));
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handleMouseUp = () => setIsDragging(false);

  return (
    <div className="bg-white border border-[#E5E2DC] p-5 sm:p-8 flex flex-col space-y-6 text-[#191919]">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#191919] pb-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#C11D38] mb-1">
            Global Atlas
          </p>
          <h3 className="text-2xl sm:text-3xl font-serif font-bold text-[#191919]">
            Cellar Provenance Map
          </h3>
        </div>

        <div className="flex items-center gap-1.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={handleZoomIn}
            title="Zoom In"
            className="w-9 h-9 inline-flex items-center justify-center bg-white hover:bg-[#F8F6F2] border border-[#E5E2DC] hover:border-[#191919] text-[#191919] rounded-[2px] transition-colors cursor-pointer"
          >
            <ZoomIn size={15} />
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            title="Zoom Out"
            className="w-9 h-9 inline-flex items-center justify-center bg-white hover:bg-[#F8F6F2] border border-[#E5E2DC] hover:border-[#191919] text-[#191919] rounded-[2px] transition-colors cursor-pointer"
          >
            <ZoomOut size={15} />
          </button>
          <button
            type="button"
            onClick={handleResetZoom}
            title="Reset Map View"
            className="h-9 px-3 inline-flex items-center gap-1.5 bg-white hover:bg-[#F8F6F2] border border-[#E5E2DC] hover:border-[#191919] text-[#191919] rounded-[2px] text-[11px] font-bold uppercase tracking-[0.08em] transition-colors cursor-pointer"
          >
            <RotateCcw size={13} />
            <span className="hidden sm:inline">Reset</span>
          </button>
        </div>
      </div>

      {/* Map Canvas */}
      <div
        ref={containerRef}
        className="w-full relative bg-[#F8F6F2] border border-[#E5E2DC] flex items-center justify-center cursor-grab active:cursor-grabbing select-none h-[300px] sm:h-[420px] overflow-hidden"
        onMouseDown={handleMouseDown}
        onMouseMove={handleDragMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        {loading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center space-y-3 z-10 bg-[#F8F6F2]/90">
            <div className="w-8 h-8 border-2 border-[#E5E2DC] border-t-[#C11D38] rounded-full animate-spin" />
            <p className="text-[11px] uppercase tracking-[0.14em] font-bold text-[#6B6560]">
              Loading atlas...
            </p>
          </div>
        )}

        {error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center z-10 bg-[#F8F6F2]">
            <p className="text-[#C11D38] font-bold text-sm mb-1">Map Unavailable</p>
            <p className="text-xs text-[#6B6560] max-w-sm">{error}</p>
          </div>
        )}

        {!loading && !error && geoData && (
          <svg
            width="100%"
            height="100%"
            viewBox={`0 0 ${dimensions.width} ${dimensions.height}`}
            className="absolute inset-0"
          >
            <path
              d={pathGenerator(d3.geoGraticule()()) || ''}
              fill="none"
              stroke="rgba(25,25,25,0.05)"
              strokeWidth={0.5}
            />
            <g>
              {geoData.features.map((feature: any, i: number) => {
                const geoName = feature.properties?.name || 'Unknown';
                const count = matchCountryCount(geoName);
                const hasWine = count > 0;
                const isSelected = selectedCountry && isCountryMatch(selectedCountry, geoName);
                const fillColor = hasWine ? colorScale(count) : '#E9E5DC';
                const strokeColor = isSelected ? '#191919' : hasWine ? '#6D1B2A' : '#FFFFFF';
                const strokeWidth = isSelected ? 1.8 : hasWine ? 0.8 : 0.5;

                return (
                  <path
                    key={`${feature.id || geoName}-${i}`}
                    d={pathGenerator(feature) || ''}
                    fill={fillColor}
                    stroke={strokeColor}
                    strokeWidth={strokeWidth}
                    className={`transition-colors duration-150 ${hasWine ? 'cursor-pointer hover:fill-[#C11D38]' : ''}`}
                    onClick={() => hasWine && handleCountrySelectFromMap(geoName)}
                    onMouseEnter={(e) => handleMouseEnter(e, geoName, count)}
                    onMouseMove={handleMouseMove}
                    onMouseLeave={handleMouseLeave}
                  />
                );
              })}
            </g>
          </svg>
        )}

        {/* Legend */}
        <div className="absolute bottom-3 left-3 bg-white/95 border border-[#E5E2DC] px-3 py-1.5 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.1em] text-[#6B6560] pointer-events-none">
          <span>1</span>
          <span
            className="w-14 h-2"
            style={{ background: 'linear-gradient(90deg, #E2B4BC 0%, #8F1D2C 100%)' }}
          />
          <span className="font-mono tabular-nums">{Math.max(2, maxCount)}</span>
        </div>

        {/* Tooltip */}
        {tooltip && (
          <div
            className="absolute z-50 pointer-events-none bg-[#191919] text-white px-3 py-2 text-left"
            style={{
              left: `${tooltip.x}px`,
              top: `${tooltip.y - 44}px`,
              transform: 'translateX(-50%)',
            }}
          >
            <p className="text-[11px] font-bold uppercase tracking-[0.08em]">{tooltip.name}</p>
            <p className="text-[10px] font-mono text-[#E08C9D] tabular-nums">
              {tooltip.count} {tooltip.count === 1 ? 'bottle' : 'bottles'}
            </p>
          </div>
        )}
      </div>

      {/* Hierarchical Origins Breakdown */}
      {activeCountriesList.length > 0 && (
        <div ref={breakdownRef} id="cellar-origins-breakdown" className="pt-2 space-y-5">
          {/* Breadcrumbs */}
          {selectedCountry && (
            <div className="flex flex-wrap items-center justify-between gap-3 py-3 border-y border-[#E5E2DC] text-xs">
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCountry(null);
                    setSelectedRegion(null);
                    setSelectedGrapeFilter(null);
                  }}
                  className="text-[#6B6560] hover:text-[#191919] font-bold uppercase tracking-[0.08em] cursor-pointer"
                >
                  All Countries
                </button>
                <ChevronRight size={13} className="text-[#6B6560]" />
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRegion(null);
                    setSelectedGrapeFilter(null);
                  }}
                  className={`font-bold uppercase tracking-[0.08em] cursor-pointer ${
                    selectedRegion ? 'text-[#6B6560] hover:text-[#191919]' : 'text-[#C11D38]'
                  }`}
                >
                  {selectedCountry}
                </button>
                {selectedRegion && (
                  <>
                    <ChevronRight size={13} className="text-[#6B6560]" />
                    <span className="font-bold uppercase tracking-[0.08em] text-[#C11D38]">
                      {selectedRegion}
                    </span>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  if (selectedRegion) {
                    setSelectedRegion(null);
                    setSelectedGrapeFilter(null);
                  } else {
                    setSelectedCountry(null);
                  }
                }}
                className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#191919] hover:text-[#C11D38] cursor-pointer"
              >
                <ArrowLeft size={13} />
                <span>Back</span>
              </button>
            </div>
          )}

          {/* LEVEL 1: Countries */}
          {!selectedCountry && (
            <div className="space-y-4">
              <div className="flex items-baseline justify-between gap-2">
                <h4 className="text-lg font-serif font-bold text-[#191919]">
                  Origins Index
                </h4>
                <p className="text-[11px] font-mono text-[#6B6560] uppercase tracking-wider tabular-nums">
                  {activeCountriesList.length} countries · {bottles.length} bottles
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 border-t border-l border-[#E5E2DC]">
                {activeCountriesList.map((country) => (
                  <button
                    key={country.name}
                    type="button"
                    onClick={() => {
                      setSelectedCountry(country.name);
                      setSelectedRegion(null);
                      setSelectedGrapeFilter(null);
                    }}
                    className="flex items-center justify-between px-4 py-3.5 border-r border-b border-[#E5E2DC] bg-white hover:bg-[#F8F6F2] text-left transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-base leading-none shrink-0">
                        {getCountryFlag(country.name)}
                      </span>
                      <span className="text-sm font-serif font-bold text-[#191919] group-hover:text-[#C11D38] truncate transition-colors">
                        {country.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 pl-2">
                      <span className="font-mono text-xs font-semibold text-[#6B6560] tabular-nums">
                        {country.count}
                      </span>
                      <ChevronRight size={14} className="text-[#6B6560] group-hover:text-[#C11D38]" />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* LEVEL 2: Regions */}
          {selectedCountry && !selectedRegion && (
            <div className="space-y-4">
              <div className="flex items-baseline justify-between gap-2">
                <h4 className="text-xl font-serif font-bold text-[#191919]">
                  {getCountryFlag(selectedCountry)} {selectedCountry} Regions
                </h4>
                <span className="text-[11px] font-mono text-[#6B6560] tabular-nums">
                  {regionsList.length} regions · {selectedCountryBottles.length} bottles
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 border-t border-l border-[#E5E2DC]">
                {regionsList.map((region) => (
                  <button
                    key={region.name}
                    type="button"
                    onClick={() => {
                      setSelectedRegion(region.name);
                      setSelectedGrapeFilter(null);
                    }}
                    className="flex flex-col justify-between p-4 border-r border-b border-[#E5E2DC] bg-white hover:bg-[#F8F6F2] text-left transition-colors cursor-pointer group gap-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h5 className="font-serif font-bold text-base text-[#191919] group-hover:text-[#C11D38] leading-snug">
                        {region.name}
                      </h5>
                      <span className="font-mono text-sm font-bold text-[#C11D38] tabular-nums shrink-0">
                        {region.count}
                      </span>
                    </div>
                    <p className="text-xs text-[#6B6560] truncate">
                      {region.grapes.length > 0 ? region.grapes.slice(0, 3).join(' · ') : 'Regional varieties'}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* LEVEL 3: Bottles in Region */}
          {selectedCountry && selectedRegion && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                <h4 className="text-xl font-serif font-bold text-[#191919]">
                  {selectedRegion}, {selectedCountry}
                </h4>
                <p className="text-xs font-mono text-[#6B6560] tabular-nums">
                  {displayedBottlesInRegion.length} of {selectedRegionBottles.length} bottles
                </p>
              </div>

              {regionGrapesList.length > 0 && (
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-[#E5E2DC] pb-3">
                  {regionGrapesList.map(({ name, count }) => {
                    const isActive = selectedGrapeFilter?.toLowerCase() === name.toLowerCase();
                    return (
                      <button
                        key={name}
                        type="button"
                        onClick={() =>
                          setSelectedGrapeFilter(prev =>
                            prev?.toLowerCase() === name.toLowerCase() ? null : name
                          )
                        }
                        className={`text-xs font-bold uppercase tracking-[0.08em] py-1 border-b-2 transition-colors cursor-pointer ${
                          isActive
                            ? 'text-[#C11D38] border-[#C11D38]'
                            : 'text-[#6B6560] border-transparent hover:text-[#191919]'
                        }`}
                      >
                        {name} <span className="font-mono font-normal tabular-nums">{count}</span>
                      </button>
                    );
                  })}
                  {selectedGrapeFilter && (
                    <button
                      type="button"
                      onClick={() => setSelectedGrapeFilter(null)}
                      className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#191919] hover:text-[#C11D38] cursor-pointer"
                    >
                      <X size={12} /> Clear
                    </button>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {displayedBottlesInRegion.map((bottle) => {
                  const typeCfg = WINE_TYPE_CONFIG[bottle.type] || WINE_TYPE_CONFIG['Red'];
                  return (
                    <article
                      key={bottle.id}
                      onClick={() => onSelectBottle?.(bottle)}
                      className="bg-white border border-[#E5E2DC] hover:border-[#191919] transition-colors cursor-pointer flex flex-col justify-between group"
                    >
                      <div className="h-[3px] w-full" style={{ backgroundColor: typeCfg.hex }} />
                      <div className="aspect-[3/4] bg-[#F8F6F2] flex items-center justify-center p-4">
                        {bottle.imageUrl ? (
                          <img
                            src={bottle.imageUrl}
                            alt={bottle.name}
                            className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <Wine size={36} className="text-[#C8C2B8]" strokeWidth={1.2} />
                        )}
                      </div>
                      <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
                        <div className="space-y-1">
                          <p className="text-[10px] font-bold uppercase tracking-[0.12em]">
                            <span style={{ color: typeCfg.hex }}>{bottle.type}</span>
                            {bottle.year ? ` · ${bottle.year}` : ''}
                          </p>
                          <h5 className="font-serif font-bold text-sm text-[#191919] line-clamp-2 group-hover:text-[#C11D38]">
                            {bottle.name}
                          </h5>
                          <p className="text-[11px] text-[#6B6560] truncate">{bottle.producer}</p>
                        </div>
                        <MiniBodyScale body={bottle.body} type={bottle.type} />
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
