import React, { useRef, useState } from 'react';
import { User } from 'firebase/auth';
import { motion } from 'motion/react';
import { LogIn, LogOut, Wine, FileText, FileSpreadsheet, Upload, Check, AlertCircle } from 'lucide-react';
import { WineBottle, GrapeVariety, WINE_TYPE_CONFIG } from '../types';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  LineChart,
  Line,
  CartesianGrid,
} from 'recharts';

interface ProfileViewProps {
  user: User | null;
  bottles: WineBottle[];
  grapes: GrapeVariety[];
  typeData: { name: string; value: number }[];
  regionData: { name: string; value: number }[];
  cellarGrowthData: { name: string; count: number }[];
  topVarietals: { name: string; count: number }[];
  customTooltip: React.FC<any>;
  colors: string[];
  onLogin: () => void;
  onLogout: () => void;
  onImportBackup?: (importedData: { bottles?: WineBottle[]; grapes?: GrapeVariety[] }) => void;
}

const WF_CHART_COLORS = [
  '#8F1D2C',
  '#D4B44A',
  '#E08C9D',
  '#5FA8AC',
  '#D97828',
  '#4F8A64',
  '#5C5696',
  '#DF6B4E',
];

export const ProfileView: React.FC<ProfileViewProps> = ({
  user,
  bottles,
  grapes,
  typeData,
  regionData,
  cellarGrowthData,
  topVarietals,
  customTooltip: CustomTooltip,
  onLogin,
  onLogout,
  onImportBackup,
}) => {
  const distinctRegions = new Set(bottles.map(b => b.region?.trim()).filter(Boolean)).size;
  const distinctCountries = new Set(bottles.map(b => b.country?.trim()).filter(Boolean)).size;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importStatus, setImportStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const handleExportJSON = () => {
    try {
      const backupData = {
        exportDate: new Date().toISOString(),
        appName: 'Bottle Diary & Cellar Sommelier',
        totalBottles: bottles.length,
        totalGrapes: grapes.length,
        bottles,
        grapes,
      };
      const jsonStr = JSON.stringify(backupData, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cellar-reserve-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Export JSON error:', err);
    }
  };

  const handleExportCSV = () => {
    try {
      const headers = [
        'Name',
        'Producer',
        'Vintage',
        'Type',
        'Country',
        'Region',
        'Grapes',
        'ABV',
        'Body',
        'Price (THB)',
        'Tasting Notes',
        'Winemaking Philosophy',
        'Viticulture',
        'Date Added',
      ];
      const escapeCSV = (value: any): string => {
        if (value === null || value === undefined) return '""';
        const str = Array.isArray(value) ? value.join('; ') : String(value);
        return `"${str.replace(/"/g, '""')}"`;
      };
      const rows = bottles.map(b => [
        escapeCSV(b.name),
        escapeCSV(b.producer),
        escapeCSV(b.year || 'NV'),
        escapeCSV(b.type),
        escapeCSV(b.country || ''),
        escapeCSV(b.region || ''),
        escapeCSV(b.grape || []),
        escapeCSV(b.abv || ''),
        escapeCSV(b.body || ''),
        escapeCSV(b.price || 0),
        escapeCSV(b.tastingSummary || b.tastingNotes || ''),
        escapeCSV(b.winemaking || b.winemakingPhilosophy || ''),
        escapeCSV(b.viticulture || ''),
        escapeCSV(new Date(b.dateAdded).toISOString().slice(0, 10)),
      ]);
      const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cellar-wines-export-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Export CSV error:', err);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const parsed = JSON.parse(evt.target?.result as string);
        let importedBottles: WineBottle[] = [];
        let importedGrapes: GrapeVariety[] = [];
        if (Array.isArray(parsed)) {
          importedBottles = parsed;
        } else if (parsed && typeof parsed === 'object') {
          if (Array.isArray(parsed.bottles)) importedBottles = parsed.bottles;
          if (Array.isArray(parsed.grapes)) importedGrapes = parsed.grapes;
        }
        if (importedBottles.length === 0 && importedGrapes.length === 0) {
          setImportStatus({
            type: 'error',
            message: 'The uploaded file does not contain valid cellar bottles or grape varieties.',
          });
          setTimeout(() => setImportStatus(null), 5000);
          return;
        }
        onImportBackup?.({ bottles: importedBottles, grapes: importedGrapes });
        setImportStatus({
          type: 'success',
          message: `Restored ${importedBottles.length} bottles and ${importedGrapes.length} grape guides.`,
        });
        setTimeout(() => setImportStatus(null), 5000);
      } catch {
        setImportStatus({
          type: 'error',
          message: 'Invalid JSON backup file. Please verify file integrity.',
        });
        setTimeout(() => setImportStatus(null), 5000);
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15, ease: 'easeOut' }}
      className="space-y-10"
    >
      {/* Editorial Profile Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-[#191919]">
        <div className="flex items-center gap-5">
          <div className="w-16 h-16 bg-[#F8F6F2] border border-[#E5E2DC] flex items-center justify-center text-[#191919] overflow-hidden shrink-0">
            {user?.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName || 'Collector'}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <Wine size={26} strokeWidth={1.5} className="text-[#8F1D2C]" />
            )}
          </div>
          <div className="space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#C11D38]">
              Collector Profile · {user ? 'Cloud Synced' : 'Local Reserve'}
            </p>
            <h1 className="text-3xl sm:text-4xl font-serif font-bold text-[#191919] tracking-tight leading-none">
              {user?.displayName || 'Personal Cellar'}
            </h1>
            <p className="text-xs font-mono text-[#6B6560]">
              {user?.email || 'Sign in with Google to synchronize across devices'}
            </p>
          </div>
        </div>

        <div className="shrink-0">
          {user ? (
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-2 px-5 py-2.5 border border-[#E5E2DC] hover:border-[#191919] bg-white text-[#191919] text-xs font-bold uppercase tracking-[0.1em] rounded-[2px] transition-colors cursor-pointer"
            >
              <LogOut size={14} />
              <span>Sign Out</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onLogin}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#C11D38] hover:bg-[#9E162D] text-white text-xs font-bold uppercase tracking-[0.1em] rounded-[2px] transition-colors cursor-pointer"
            >
              <LogIn size={14} />
              <span>Sign in with Google</span>
            </button>
          )}
        </div>
      </section>

      {/* Hairline KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 border-y border-l border-[#E5E2DC] bg-white">
        {[
          { label: 'Total Bottles', value: bottles.length.toString(), color: '#8F1D2C' },
          { label: 'Grape Guides', value: grapes.length.toString(), color: '#C4A23E' },
          { label: 'Regions', value: distinctRegions.toString(), color: '#D97828' },
          { label: 'Countries', value: distinctCountries.toString(), color: '#5FA8AC' },
        ].map((stat) => (
          <div
            key={stat.label}
            className="relative p-5 md:p-6 border-r border-[#E5E2DC] border-b lg:border-b-0"
          >
            <span
              className="absolute top-0 left-0 right-0 h-[3px]"
              style={{ backgroundColor: stat.color }}
              aria-hidden="true"
            />
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#6B6560]">
              {stat.label}
            </p>
            <p className="text-2xl sm:text-3xl font-serif font-bold text-[#191919] mt-2 tabular-nums">
              {stat.value}
            </p>
          </div>
        ))}
      </section>

      {/* Cellar Analytics Charts */}
      {bottles.length > 0 && (
        <section className="space-y-6">
          <div className="border-b border-[#E5E2DC] pb-3">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#C11D38] mb-1">
              Visual Breakdown
            </p>
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#191919]">
              Cellar Analytics
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Style Composition */}
            <div className="bg-white border border-[#E5E2DC] p-6 space-y-4">
              <div className="border-b border-[#E5E2DC] pb-3">
                <h3 className="text-lg font-serif font-bold text-[#191919]">By Wine Style</h3>
                <p className="text-xs text-[#6B6560]">Share of your collection by classification</p>
              </div>
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={typeData}
                      cx="50%"
                      cy="50%"
                      innerRadius={62}
                      outerRadius={88}
                      paddingAngle={2}
                      dataKey="value"
                      stroke="#FFFFFF"
                      strokeWidth={2}
                    >
                      {typeData.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={WINE_TYPE_CONFIG[entry.name]?.hex || WF_CHART_COLORS[index % WF_CHART_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                    <Legend wrapperStyle={{ fontSize: '11px', fontWeight: '600', paddingTop: '10px', color: '#191919' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Top Regions */}
            <div className="bg-white border border-[#E5E2DC] p-6 space-y-4">
              <div className="border-b border-[#E5E2DC] pb-3">
                <h3 className="text-lg font-serif font-bold text-[#191919]">Top Regions</h3>
                <p className="text-xs text-[#6B6560]">Most represented appellations</p>
              </div>
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={regionData} layout="vertical" margin={{ left: 10, right: 24 }}>
                    <XAxis type="number" hide />
                    <YAxis
                      dataKey="name"
                      type="category"
                      stroke="#191919"
                      fontSize={11}
                      fontWeight={600}
                      tickLine={false}
                      axisLine={false}
                      width={100}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="value" name="Bottles" fill="#8F1D2C" radius={[0, 2, 2, 0]} barSize={16} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Top Varieties */}
            <div className="bg-white border border-[#E5E2DC] p-6 space-y-4">
              <div className="border-b border-[#E5E2DC] pb-3">
                <h3 className="text-lg font-serif font-bold text-[#191919]">Top Varieties</h3>
                <p className="text-xs text-[#6B6560]">Most frequent grapes</p>
              </div>
              <div className="divide-y divide-[#E5E2DC]">
                {topVarietals.slice(0, 6).map((v, i) => (
                  <div key={v.name} className="flex items-center justify-between py-3">
                    <div className="flex items-baseline gap-3 min-w-0">
                      <span className="font-mono text-xs font-bold text-[#C11D38] tabular-nums">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <span className="font-serif font-bold text-sm text-[#191919] truncate">
                        {v.name}
                      </span>
                    </div>
                    <span className="font-mono text-xs text-[#6B6560] tabular-nums shrink-0 pl-2">
                      {v.count}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Growth Chart */}
            <div className="bg-white border border-[#E5E2DC] p-6 space-y-4 lg:col-span-2">
              <div className="border-b border-[#E5E2DC] pb-3">
                <h3 className="text-lg font-serif font-bold text-[#191919]">Collection Growth</h3>
                <p className="text-xs text-[#6B6560]">Bottles added over time</p>
              </div>
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={cellarGrowthData} margin={{ top: 12, right: 20, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="2 4" stroke="#E5E2DC" vertical={false} />
                    <XAxis dataKey="name" stroke="#6B6560" fontSize={11} tickLine={false} axisLine={false} dy={5} />
                    <YAxis stroke="#6B6560" fontSize={11} tickLine={false} axisLine={false} dx={-5} />
                    <Tooltip content={<CustomTooltip />} />
                    <Line
                      type="monotone"
                      dataKey="count"
                      name="Bottles"
                      stroke="#C11D38"
                      strokeWidth={2.5}
                      dot={{ r: 3.5, fill: '#C11D38', stroke: '#FFFFFF', strokeWidth: 2 }}
                      activeDot={{ r: 6, fill: '#191919' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Backup & Export Section */}
      <section className="bg-[#F8F6F2] border border-[#E5E2DC] p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 border-b border-[#E5E2DC] pb-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#C11D38] mb-1">
              Data Portability
            </p>
            <h3 className="text-xl font-serif font-bold text-[#191919]">
              Cellar Backup &amp; Export
            </h3>
          </div>
          <p className="text-xs text-[#6B6560]">
            Download snapshots or restore a previous archive
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={handleExportJSON}
            className="flex items-center justify-center gap-2 py-3 px-4 bg-white hover:bg-[#191919] hover:text-white text-[#191919] border border-[#E5E2DC] hover:border-[#191919] rounded-[2px] text-xs font-bold uppercase tracking-[0.08em] transition-colors cursor-pointer"
          >
            <FileText size={15} />
            <span>Export JSON</span>
          </button>

          <button
            type="button"
            onClick={handleExportCSV}
            className="flex items-center justify-center gap-2 py-3 px-4 bg-white hover:bg-[#191919] hover:text-white text-[#191919] border border-[#E5E2DC] hover:border-[#191919] rounded-[2px] text-xs font-bold uppercase tracking-[0.08em] transition-colors cursor-pointer"
          >
            <FileSpreadsheet size={15} />
            <span>Export CSV</span>
          </button>

          <label className="flex items-center justify-center gap-2 py-3 px-4 bg-[#C11D38] hover:bg-[#9E162D] text-white rounded-[2px] text-xs font-bold uppercase tracking-[0.08em] transition-colors cursor-pointer">
            <Upload size={15} />
            <span>Import JSON</span>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        </div>

        {importStatus && (
          <div
            className={`p-3.5 text-xs font-medium flex items-center gap-2 border ${
              importStatus.type === 'success'
                ? 'bg-[#EFF5F1] border-[#C3DBCB] text-[#1E4A2F]'
                : 'bg-[#F8F1F2] border-[#E5CCD0] text-[#8F1D2C]'
            }`}
          >
            {importStatus.type === 'success' ? <Check size={15} /> : <AlertCircle size={15} />}
            <span>{importStatus.message}</span>
          </div>
        )}
      </section>

      {/* Editorial Quote */}
      <blockquote className="border-y border-[#191919] py-8 text-center space-y-2">
        <p className="font-serif italic text-2xl sm:text-3xl text-[#191919]">
          “Wine is bottled poetry.”
        </p>
        <footer className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#6B6560]">
          — Robert Louis Stevenson
        </footer>
      </blockquote>
    </motion.div>
  );
};
