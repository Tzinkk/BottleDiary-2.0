import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Plus, Search, Filter, Wine, Trash2, Edit2, Star, X, Info, Globe, Banknote, ChevronDown, ChevronUp, ChevronRight, ArrowRight, Upload, Camera, Loader2, Sparkles, Sparkle, BarChart3, LogIn, LogOut, User as UserIcon, Droplets, FlaskConical, Leaf, Utensils, Check, Home as HomeIcon, Compass, Bookmark, Grid2X2, List } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  LineChart, 
  Line, 
  CartesianGrid, 
  Legend, 
  ScatterChart, 
  Scatter, 
  ZAxis
} from 'recharts';
import { onAuthStateChanged, User } from 'firebase/auth';
import { collection, query, where, doc, setDoc, deleteDoc, updateDoc, limit, getDocs } from 'firebase/firestore';
import { auth, db, signInWithGoogle, logout, handleFirestoreError, OperationType } from './firebase';
import { WineBottle, WineType, SortOption, GrapeVariety, QuizQuestion, WINE_TYPES, WINE_TYPE_CONFIG } from './types';
import { analyzeWineLabel, generateQuizQuestion, refineTastingNotes, generateTastingNotesForBottle, fetchGrapeProfile, fetchWineProfileByName, parseWineType, compressImageForAI } from './services/aiService';
import { WorldMap } from './components/WorldMap';
import { TopHeader } from './components/TopHeader';
import { DashboardGrid } from './components/DashboardGrid';
import { RecentlyAddedCarousel } from './components/RecentlyAddedCarousel';
import { BottomNavBar, MainNavTab } from './components/BottomNavBar';
import { NavigationDrawer } from './components/NavigationDrawer';
import { ProfileView } from './components/ProfileView';
import { ExploreView } from './components/ExploreView';
import { WineGridCard } from './components/WineGridCard';
import { WineDetailModal } from './components/WineDetailModal';
import { GrapeDetailModal } from './components/GrapeDetailModal';
import { SommelierAssistantModal } from './components/SommelierAssistantModal';
import { TasteProfileMeters, MiniBodyScale, GrapeStructureBars, deriveWineProfile } from './components/TasteProfileMeters';

// --- Configuration ---

const FALLBACK_QUESTIONS: QuizQuestion[] = [
  {
    question: "Which Italian wine region is famous for producing Sangiovese-based wines such as Chianti Classico and Brunello di Montalcino?",
    options: [
      "Tuscany",
      "Piedmont",
      "Veneto",
      "Sicily"
    ],
    correctAnswer: "Tuscany",
    explanation: "Sangiovese is Tuscany's signature red grape variety. It forms the backbone of famous wines like Chianti, Brunello di Montalcino, and Vino Nobile di Montepulciano, prized for its high acidity, firm tannins, and savory cherry notes."
  },
  {
    question: "Nebbiolo, the grape behind Barolo and Barbaresco, is renowned for which specific structural characteristics?",
    options: [
      "Low acidity and low tannins",
      "High acidity and extremely high, gripping tannins",
      "Low acidity and high tannins",
      "High acidity and extremely low tannins"
    ],
    correctAnswer: "High acidity and extremely high, gripping tannins",
    explanation: "Despite its deceptively pale ruby-orange color, Nebbiolo has massive, gripping tannins and high acidity. This powerful structure gives wines like Barolo incredible longevity and aging potential."
  },
  {
    question: "Syrah (or Shiraz) wines from cool-climate regions are most classically distinguished by which of the following flavor notes?",
    options: [
      "Tropical pineapple and sweet vanilla",
      "Crushed black pepper, savory olive, and dark plum",
      "Fresh strawberry, bubblegum, and low tannin",
      "Grapefruit pith and freshly cut grass"
    ],
    correctAnswer: "Crushed black pepper, savory olive, and dark plum",
    explanation: "Cool-climate Syrah (such as Northern Rhône Hermitage or Côte-Rôtie) is highly prized for its peppery, savory, and gamey aromas, often combined with dark berry fruits, making it distinct from warm-climate versions."
  }
];

const DEMO_BOTTLES: WineBottle[] = [
  {
    id: 'demo-1',
    name: 'Barolo Bricco Rocche',
    producer: 'Ceretto',
    year: '2016',
    type: 'Red',
    region: 'Piedmont',
    country: 'Italy',
    grape: ['Nebbiolo'],
    price: 6500,
    imageUrl: 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=800&auto=format&fit=crop&q=80',
    tastingNotes: 'A majestic expression of Castiglione Falletto with ethereal dried rose petal, tar, crushed cranberry, and white truffle aromas. Gripping, velvety tannins with extraordinary persistence.',
    appearance: 'Luminous garnet with delicate orange rim reflexes',
    nose: 'Intense bouquet of violet, wild strawberry, tobacco leaf, and forest floor',
    palate: 'Silky yet powerful structural backbone, vibrant acidity, and notes of blood orange and spice',
    finish: 'Tremendously long, mineral-driven finish with lingering savory nuances',
    winemakingPhilosophy: 'Organic and biodynamic farming, aged in French oak tonneaux followed by traditional large casks',
    viticulture: 'Single-vineyard amphitheater at 370m altitude with calcareous marl soil',
    foodPairing: ['Truffle Tagliolini', 'Slow-braised Osso Buco', 'Aged Parmigiano-Reggiano'],
    dateAdded: Date.now() - 86400000 * 14,
    userId: 'demo'
  },
  {
    id: 'demo-2',
    name: 'Château Margaux Premier Grand Cru Classé',
    producer: 'Château Margaux',
    year: '2015',
    type: 'Red',
    region: 'Bordeaux',
    country: 'France',
    grape: ['Cabernet Sauvignon', 'Merlot', 'Petit Verdot', 'Cabernet Franc'],
    price: 32000,
    imageUrl: 'https://images.unsplash.com/photo-1553361371-9b22f78e8b1d?w=800&auto=format&fit=crop&q=80',
    tastingNotes: 'Aristocratic elegance with sublime balance. Explosive violets, pure cassis, cedar box, and graphite leading into a seamless, satin-textured palate.',
    appearance: 'Deep, brooding opaque ruby with violet highlights',
    nose: 'Fresh blackcurrant, lilac blossoms, cedarwood, and graphite mineral core',
    palate: 'Multi-dimensional depth, ultra-fine cashmere tannins, fresh acidity, and pure dark fruit',
    finish: 'Endless harmonic persistence with delicate savory and floral echoes',
    winemakingPhilosophy: 'Traditional vinification in oak vats followed by 24 months in 100% new French oak',
    viticulture: 'Deep gravel soils overlying clay and limestone in the Margaux commune',
    foodPairing: ['Roasted Squab with Cherry Jus', 'Wagyu Ribeye Steak', 'Duck Breast with Plum Reduction'],
    dateAdded: Date.now() - 86400000 * 25,
    userId: 'demo'
  },
  {
    id: 'demo-3',
    name: 'Montée de Tonnerre Chablis Premier Cru',
    producer: 'Domaine François Raveneau',
    year: '2020',
    type: 'White',
    region: 'Burgundy',
    country: 'France',
    grape: ['Chardonnay'],
    price: 11500,
    imageUrl: 'https://images.unsplash.com/photo-1569919659476-f0852f6834b7?w=800&auto=format&fit=crop&q=80',
    tastingNotes: 'Pristine saline precision with gunflint, lemon oil, crisp green pear, and wet limestone. Tension and crystalline purity in every drop.',
    appearance: 'Pale straw gold with brilliant crystalline green shimmers',
    nose: 'Crushed oyster shell, citrus blossom, lemon zest, and white peach',
    palate: 'Chiseled minerality, laser-focused acidity, with a dense, mouthwatering saline core',
    finish: 'Vibrant, electrifying finish that cleanses the palate with stony persistence',
    winemakingPhilosophy: 'Spontaneous fermentation, aged in neutral used feuillettes to respect terroir',
    viticulture: 'Kimmeridgian limestone rich in fossilized Exogyra virgula shells',
    foodPairing: ['Fresh Belon Oysters', 'Pan-seared Dover Sole Meunière', 'Raw Scallop Carpaccio'],
    dateAdded: Date.now() - 86400000 * 5,
    userId: 'demo'
  },
  {
    id: 'demo-4',
    name: 'Dom Pérignon Vintage',
    producer: 'Moët & Chandon',
    year: '2013',
    type: 'Sparkling',
    region: 'Champagne',
    country: 'France',
    grape: ['Chardonnay', 'Pinot Noir'],
    price: 9200,
    imageUrl: 'https://images.unsplash.com/photo-1594488518001-094191d830b4?w=800&auto=format&fit=crop&q=80',
    tastingNotes: 'Luminous effervescence with toasted brioche, candied citrus, smoky flint, and white flowers. Creamy yet vibrant on the palate with aristocratic poise.',
    appearance: 'Luminous pale gold with a fine, continuous bead of effervescent bubbles',
    nose: 'Eucalyptus, mint, mirabelle plum, toasted hazelnut, and cardamom spice',
    palate: 'Energetic and tactile, balancing ripe stone fruit with saline minerality and silky mousse',
    finish: 'Long, vibrating finish with smoky elegance and lingering saline tension',
    winemakingPhilosophy: 'Only produced in exceptional vintage years, aged on lees for almost a decade',
    viticulture: 'Premier and Grand Cru vineyard selections across the Montagne de Reims and Côte des Blancs',
    foodPairing: ['Caviar with Blinis', 'Butter-poached Maine Lobster', 'Langoustine Tartare'],
    dateAdded: Date.now() - 86400000 * 30,
    userId: 'demo'
  }
];

const DEMO_GRAPES: GrapeVariety[] = [
  {
    id: 'demo-grape-1',
    name: 'Nebbiolo',
    type: 'Red',
    skin: 'Thin, translucent garnet-red skin with high natural bloom and high anthocyanin sensitivity',
    locations: ['Piedmont / Italy', 'Lombardy (Valtellina) / Italy'],
    body: 'Medium-Full',
    acidity: 'High',
    tannin: 'Very High',
    sweetness: 'Dry',
    aromaFlavor: 'Tar, dried roses, sour cherry, leather, clay, anise, and white truffle',
    otherNotes: 'One of the most noble grape varieties on Earth. Requires long aging to soften its fierce tannin structure.',
    foodPairing: ['White Truffle Risotto', 'Braised Beef in Barolo', 'Aged Castelmagno Cheese'],
    additionalNotes: 'Derives its name from "nebbia", the Italian word for fog that blankets the Langhe hills during late autumn harvest.',
    userId: 'demo',
    dateAdded: Date.now() - 86400000 * 20
  },
  {
    id: 'demo-grape-2',
    name: 'Chardonnay',
    type: 'White',
    skin: 'Golden-green delicate skin with high terroir reflectivity and phenolic malleability',
    locations: ['Burgundy / France', 'Champagne / France', 'Napa Valley / United States', 'Margaret River / Australia'],
    body: 'Medium to Full',
    acidity: 'Medium to High',
    tannin: 'None',
    sweetness: 'Dry',
    aromaFlavor: 'Green apple, lemon curd, flint, chalk, butter, toasted hazelnut, and brioche',
    otherNotes: 'A stylistic chameleon capable of crystalline mineral expression in Chablis or opulent richness in Meursault.',
    foodPairing: ['Roasted Turbot', 'Roast Chicken with Morel Cream', 'Lobster Thermidor'],
    additionalNotes: 'Naturally neutral grape variety that serves as the ultimate transparent canvas for soil and winemaking choices.',
    userId: 'demo',
    dateAdded: Date.now() - 86400000 * 18
  },
  {
    id: 'demo-grape-3',
    name: 'Cabernet Sauvignon',
    type: 'Red',
    skin: 'Thick, dark-blue skin with high tannin and pigment density, exceptionally resilient',
    locations: ['Bordeaux (Left Bank) / France', 'Napa Valley / United States', 'Coonawarra / Australia', 'Tuscany / Italy'],
    body: 'Full',
    acidity: 'Medium-High',
    tannin: 'High',
    sweetness: 'Dry',
    aromaFlavor: 'Blackcurrant (cassis), cedar, graphite, black pepper, tobacco, and dark chocolate',
    otherNotes: 'The world’s most widely planted and revered fine wine grape, naturally resistant to rot and cold.',
    foodPairing: ['Dry-aged Prime Ribeye', 'Roasted Lamb with Rosemary', 'Venison with Blackberry Sauce'],
    additionalNotes: 'A natural genetic crossing between Cabernet Franc and Sauvignon Blanc discovered in 17th-century France.',
    userId: 'demo',
    dateAdded: Date.now() - 86400000 * 22
  }
];

// --- Animation Variants ---

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      duration: 0.15
    }
  }
};

const cardVariants = {
  hidden: { opacity: 0, scale: 0.98 },
  visible: { 
    opacity: 1, 
    scale: 1,
    transition: { 
      duration: 0.15,
      ease: [0.16, 1, 0.3, 1]
    }
  },
  exit: { 
    opacity: 0, 
    scale: 0.98, 
    transition: { duration: 0.1 } 
  }
};

// --- Components ---

interface ConfirmationModalProps {
  title: string;
  message: string;
  onConfirm: () => void;
  onClose: () => void;
  confirmText?: string;
  isDanger?: boolean;
}

const ConfirmationModal: React.FC<ConfirmationModalProps> = ({ title, message, onConfirm, onClose, confirmText = "Confirm", isDanger = true }) => {
  return (
    <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-[#191919]/55 z-40"
      />
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 12 }}
        className="bg-white p-7 max-w-sm w-full space-y-6 relative z-50 border border-[#E5E2DC] text-[#191919]"
      >
        <div className="space-y-3 text-center">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#C11D38]">
            Confirm Action
          </p>
          <h3 className="text-2xl font-serif font-bold text-[#191919] tracking-tight">{title}</h3>
          <p className="text-sm text-[#6B6560] leading-relaxed">{message}</p>
        </div>

        <div className="flex gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 border border-[#E5E2DC] hover:border-[#191919] bg-white text-[#191919] text-xs uppercase tracking-[0.1em] font-bold rounded-[2px] transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={`flex-1 py-2.5 rounded-[2px] ${isDanger ? 'bg-[#C11D38] hover:bg-[#9E162D]' : 'bg-[#191919] hover:bg-[#C11D38]'} text-white text-xs uppercase tracking-[0.1em] font-bold transition-colors cursor-pointer`}
          >
            {confirmText}
          </button>
        </div>
      </motion.div>
    </div>
  );
};

interface GrapeCardProps {
  grape: GrapeVariety;
  onSelect: (grape: GrapeVariety) => void;
  onEdit: (grape: GrapeVariety) => void;
  onDelete: (id: string) => void;
  isComparing: boolean;
  onToggleCompare: (id: string) => void;
}

const GrapeCard: React.FC<GrapeCardProps> = ({ grape, onSelect, onEdit, onDelete, isComparing, onToggleCompare }) => {
  const isRed = grape.type === 'Red';
  const bandColor = isRed ? '#8F1D2C' : '#C4A23E';
  const topLocations = (grape.locations || []).slice(0, 2);

  return (
    <motion.article
      variants={cardVariants}
      initial="hidden"
      animate="visible"
      exit="exit"
      onClick={() => onSelect(grape)}
      className="bg-white border border-[#E5E2DC] hover:border-[#191919] flex flex-col justify-between group transition-colors cursor-pointer overflow-hidden"
    >
      {/* Solid Wine Folly Grape Poster Header Band */}
      <div
        className="px-5 py-4 text-white flex items-start justify-between gap-2"
        style={{ backgroundColor: bandColor }}
      >
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/85">
            {grape.type} Grape
          </p>
          <h3 className="font-serif text-xl sm:text-2xl font-bold text-white tracking-tight leading-tight mt-0.5 truncate">
            {grape.name}
          </h3>
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleCompare(grape.id);
          }}
          className={`w-7 h-7 rounded-[2px] border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
            isComparing
              ? 'bg-white text-[#191919] border-white'
              : 'border-white/40 bg-white/10 hover:bg-white/25 text-white'
          }`}
          title={isComparing ? 'Remove from comparison' : 'Add to comparison'}
          aria-label={isComparing ? 'Remove from comparison' : 'Add to comparison'}
        >
          <Plus size={13} strokeWidth={2.5} className={isComparing ? 'rotate-45 transition-transform' : 'transition-transform'} />
        </button>
      </div>

      {/* Body with Inline Structural Bars */}
      <div className="p-5 flex-1 flex flex-col justify-between gap-5">
        <div className="space-y-4">
          <p className="text-xs text-[#6B6560] truncate">
            {topLocations.length > 0 ? topLocations.join(' · ') : 'Global wine regions'}
            {(grape.locations || []).length > 2 ? ` +${grape.locations!.length - 2}` : ''}
          </p>

          <GrapeStructureBars
            type={grape.type}
            body={grape.body}
            acidity={grape.acidity}
            tannin={grape.tannin}
            sweetness={grape.sweetness}
            compact
          />
        </div>

        <div className="pt-3 border-t border-[#E5E2DC] flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#191919] group-hover:text-[#C11D38] transition-colors">
            Open Guide →
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onEdit(grape);
              }}
              className="w-7 h-7 inline-flex items-center justify-center border border-[#E5E2DC] hover:border-[#191919] text-[#6B6560] hover:text-[#191919] rounded-[2px] transition-colors cursor-pointer"
              title="Edit Variety"
              aria-label="Edit Variety"
            >
              <Edit2 size={12} />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(grape.id);
              }}
              className="w-7 h-7 inline-flex items-center justify-center border border-[#E5E2DC] hover:border-[#C11D38] text-[#6B6560] hover:text-[#C11D38] rounded-[2px] transition-colors cursor-pointer"
              title="Delete Variety"
              aria-label="Delete Variety"
            >
              <Trash2 size={12} />
            </button>
          </div>
        </div>
      </div>
    </motion.article>
  );
};

interface GrapeFormProps {
  grape?: GrapeVariety;
  onSave: (grape: Omit<GrapeVariety, 'id' | 'dateAdded' | 'userId'>) => void;
  onClose: () => void;
}

const GrapeForm = ({ grape, onSave, onClose }: GrapeFormProps) => {
  const [formData, setFormData] = useState({
    name: grape?.name || '',
    type: (grape?.type || 'Red') as 'Red' | 'White',
    skin: grape?.skin || '',
    locations: Array.isArray(grape?.locations) ? grape.locations : [],
    body: grape?.body || '',
    acidity: grape?.acidity || '',
    tannin: grape?.tannin || '',
    sweetness: grape?.sweetness || '',
    aromaFlavor: grape?.aromaFlavor || '',
    otherNotes: grape?.otherNotes || '',
    foodPairing: Array.isArray(grape?.foodPairing) ? grape.foodPairing : [],
    additionalNotes: grape?.additionalNotes || '',
  });

  const [locationInput, setLocationInput] = useState('');
  const [pairingInput, setPairingInput] = useState('');
  const [isAutoFilling, setIsAutoFilling] = useState(false);
  const [autoFillWarning, setAutoFillWarning] = useState<string | null>(null);
  const [autoFillSuccess, setAutoFillSuccess] = useState(false);

  const handleAIAutoFill = async () => {
    if (!formData.name.trim()) {
      setAutoFillWarning("Please enter a grape variety name first");
      setTimeout(() => setAutoFillWarning(null), 4000);
      return;
    }

    setIsAutoFilling(true);
    setAutoFillWarning(null);
    setAutoFillSuccess(false);

    try {
      const profile = await fetchGrapeProfile(formData.name.trim());
      setFormData(prev => ({
        ...prev,
        type: profile.type || prev.type,
        skin: profile.skin || prev.skin,
        body: profile.body || prev.body,
        locations: profile.locations && profile.locations.length > 0 ? profile.locations : prev.locations,
        acidity: profile.acidity || prev.acidity,
        tannin: profile.tannin || prev.tannin,
        sweetness: profile.sweetness || prev.sweetness,
        aromaFlavor: profile.aromaFlavor || prev.aromaFlavor,
        otherNotes: profile.otherNotes || prev.otherNotes,
        foodPairing: profile.foodPairing && profile.foodPairing.length > 0 ? profile.foodPairing : prev.foodPairing,
        additionalNotes: profile.additionalNotes || prev.additionalNotes,
      }));
      setAutoFillSuccess(true);
      setTimeout(() => setAutoFillSuccess(false), 3500);
    } catch (err: any) {
      console.error("Auto-fill grape error:", err);
      setAutoFillWarning(err?.message || "Failed to auto-generate grape profile. Please try again.");
      setTimeout(() => setAutoFillWarning(null), 5000);
    } finally {
      setIsAutoFilling(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalLocations = locationInput.trim() ? [...formData.locations, locationInput.trim()] : formData.locations;
    const finalPairings = pairingInput.trim() ? [...formData.foodPairing, pairingInput.trim()] : formData.foodPairing;
    
    onSave({
      ...formData,
      locations: [...new Set(finalLocations)],
      foodPairing: [...new Set(finalPairings)]
    });
  };

  const addLocation = () => {
    if (locationInput.trim() && !formData.locations.includes(locationInput.trim())) {
      setFormData({ ...formData, locations: [...formData.locations, locationInput.trim()] });
      setLocationInput('');
    }
  };

  const removeLocation = (index: number) => {
    setFormData({
      ...formData,
      locations: formData.locations.filter((_, i) => i !== index)
    });
  };

  return (
    <motion.div
      initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
      transition={{ type: 'spring', damping: 28, stiffness: 240 }}
      className="fixed inset-y-0 right-0 w-full max-w-lg bg-white border-l border-[#E5E2DC] shadow-[-12px_0_40px_rgba(25,25,25,0.12)] z-[60] overflow-y-auto text-[#191919] pointer-events-auto"
    >
      <div className="p-6 sm:p-8 md:p-10">
        <div className="flex justify-between items-start mb-8 border-b border-[#E5E2DC] pb-5">
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-[#C11D38] mb-1">Grape Encyclopedia</p>
            <h2 className="font-serif text-2xl md:text-3xl text-[#191919] font-semibold tracking-tight leading-tight">{grape ? 'Edit Variety' : 'New Variety'}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 bg-white hover:bg-[#F8F6F2] border border-[#E5E2DC] text-[#6B6560] hover:text-[#191919] transition-colors cursor-pointer"
            aria-label="Close variety form"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6560]">Variety Name</label>
              <button
                type="button"
                disabled={isAutoFilling}
                onClick={handleAIAutoFill}
                className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] border border-[#191919] text-[#191919] hover:bg-[#191919] hover:text-white bg-white transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                title="Auto-fill grape profile with authentic sommelier & ampelography data"
              >
                {isAutoFilling ? (
                  <>
                    <Loader2 size={12} className="animate-spin" />
                    <span>Generating...</span>
                  </>
                ) : (
                  <>
                    <Sparkles size={12} />
                    <span>{autoFillSuccess ? 'Profile Filled' : 'Auto-Fill AI'}</span>
                  </>
                )}
              </button>
            </div>
            <input
              required value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
              className="w-full bg-[#F8F6F2] border border-[#E5E2DC] px-3.5 py-2.5 text-[#191919] font-serif text-lg focus:outline-none focus:border-[#191919] focus:bg-white transition-colors placeholder:text-[#9A938C]"
              placeholder="e.g. Pinot Noir, Nebbiolo, Riesling"
            />
            {autoFillWarning && (
              <div className="p-3 bg-[#F8F1F2] border border-[#E2B4BC] text-xs text-[#9E162D] font-medium flex items-center gap-2">
                <Info size={14} className="shrink-0" />
                <span>{autoFillWarning}</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            {['Red', 'White'].map(t => (
              <button
                key={t}
                type="button"
                onClick={() => setFormData({ ...formData, type: t as any })}
                className={`py-2.5 text-xs font-semibold uppercase tracking-[0.1em] border transition-colors cursor-pointer ${
                  formData.type === t
                    ? t === 'Red'
                      ? 'bg-[#8F1D2C] text-white border-[#8F1D2C]'
                      : 'bg-[#C4A23E] text-white border-[#C4A23E]'
                    : 'bg-white text-[#6B6560] border-[#E5E2DC] hover:border-[#191919] hover:text-[#191919]'
                }`}
              >
                {t} Grape
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6560]">Skin</label>
              <input value={formData.skin} onChange={e => setFormData({ ...formData, skin: e.target.value })} className="w-full bg-[#F8F6F2] border border-[#E5E2DC] px-3 py-2 text-[#191919] text-sm focus:outline-none focus:border-[#191919] focus:bg-white transition-colors" placeholder="Thick / Thin" />
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6560]">Body</label>
              <input value={formData.body} onChange={e => setFormData({ ...formData, body: e.target.value })} className="w-full bg-[#F8F6F2] border border-[#E5E2DC] px-3 py-2 text-[#191919] text-sm focus:outline-none focus:border-[#191919] focus:bg-white transition-colors" placeholder="Light / Medium / Full" />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6560]">Geography (Region / Country)</label>
            <div className="flex flex-wrap gap-2 mb-2 min-h-[24px]">
              {formData.locations.map((loc, i) => (
                <span key={i} className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#F8F6F2] border border-[#E5E2DC] text-xs font-medium text-[#191919]">
                  {loc}
                  <button type="button" onClick={() => removeLocation(i)} className="text-[#6B6560] hover:text-[#C11D38] cursor-pointer">
                    <X size={12} />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                value={locationInput}
                onChange={e => setLocationInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addLocation())}
                className="flex-1 bg-[#F8F6F2] border border-[#E5E2DC] px-3 py-2 text-[#191919] text-sm focus:outline-none focus:border-[#191919] focus:bg-white transition-colors"
                placeholder="e.g. Piedmont / Italy"
              />
              <button type="button" onClick={addLocation} className="px-3.5 border border-[#E5E2DC] bg-white hover:bg-[#191919] hover:text-white hover:border-[#191919] text-[#191919] transition-colors cursor-pointer">
                <Plus size={16} />
              </button>
            </div>
            <p className="text-[11px] text-[#6B6560]">Format: Region / Country (e.g., Bordeaux / France)</p>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6560]">Acidity</label>
              <input value={formData.acidity} onChange={e => setFormData({ ...formData, acidity: e.target.value })} className="w-full bg-[#F8F6F2] border border-[#E5E2DC] px-3 py-2 text-sm text-[#191919] focus:outline-none focus:border-[#191919] focus:bg-white transition-colors" />
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6560]">Tannin</label>
              <input value={formData.tannin} onChange={e => setFormData({ ...formData, tannin: e.target.value })} className="w-full bg-[#F8F6F2] border border-[#E5E2DC] px-3 py-2 text-sm text-[#191919] focus:outline-none focus:border-[#191919] focus:bg-white transition-colors" />
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6560]">Sweetness</label>
              <input value={formData.sweetness} onChange={e => setFormData({ ...formData, sweetness: e.target.value })} className="w-full bg-[#F8F6F2] border border-[#E5E2DC] px-3 py-2 text-sm text-[#191919] focus:outline-none focus:border-[#191919] focus:bg-white transition-colors" />
            </div>
          </div>

          <div className="space-y-4 border-t border-[#E5E2DC] pt-5">
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6560]">Aroma &amp; Flavor</label>
              <textarea rows={2} value={formData.aromaFlavor} onChange={e => setFormData({ ...formData, aromaFlavor: e.target.value })} className="w-full bg-[#F8F6F2] border border-[#E5E2DC] p-3 text-sm text-[#191919] focus:outline-none focus:border-[#191919] focus:bg-white transition-colors" placeholder="Red fruits, spice, earthy..." />
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6560]">Other Notes</label>
              <textarea rows={2} value={formData.otherNotes} onChange={e => setFormData({ ...formData, otherNotes: e.target.value })} className="w-full bg-[#F8F6F2] border border-[#E5E2DC] p-3 text-sm text-[#191919] focus:outline-none focus:border-[#191919] focus:bg-white transition-colors" />
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6560]">Additional Notes</label>
              <textarea rows={2} value={formData.additionalNotes} onChange={e => setFormData({ ...formData, additionalNotes: e.target.value })} className="w-full bg-[#F8F6F2] border border-[#E5E2DC] p-3 text-sm text-[#191919] focus:outline-none focus:border-[#191919] focus:bg-white transition-colors" />
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6560]">Food Pairing</label>
              <div className="flex flex-wrap gap-2 mb-2 min-h-[24px]">
                {formData.foodPairing.map((p, i) => (
                  <span key={i} className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#F8F1F2] border border-[#E2B4BC] text-xs font-medium text-[#8F1D2C]">
                    {p}
                    <button type="button" onClick={() => setFormData({ ...formData, foodPairing: formData.foodPairing.filter((_, idx) => idx !== i) })} className="hover:text-[#191919] cursor-pointer">
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  value={pairingInput}
                  onChange={e => setPairingInput(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' || e.key === ',') {
                      e.preventDefault();
                      if (pairingInput.trim() && !formData.foodPairing.includes(pairingInput.trim())) {
                        setFormData({ ...formData, foodPairing: [...formData.foodPairing, pairingInput.trim()] });
                        setPairingInput('');
                      }
                    }
                  }}
                  className="flex-1 bg-[#F8F6F2] border border-[#E5E2DC] px-3 py-2 text-[#191919] text-sm focus:outline-none focus:border-[#191919] focus:bg-white transition-colors"
                  placeholder="e.g. Grilled Salmon (Enter to add)"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (pairingInput.trim() && !formData.foodPairing.includes(pairingInput.trim())) {
                      setFormData({ ...formData, foodPairing: [...formData.foodPairing, pairingInput.trim()] });
                      setPairingInput('');
                    }
                  }}
                  className="px-3.5 border border-[#E5E2DC] bg-white hover:bg-[#191919] hover:text-white hover:border-[#191919] text-[#191919] transition-colors cursor-pointer"
                >
                  <Plus size={16} />
                </button>
              </div>
            </div>
          </div>

          <button type="submit" className="w-full bg-[#C11D38] hover:bg-[#9E162D] text-white py-3.5 font-semibold tracking-[0.1em] uppercase text-xs cursor-pointer transition-colors">
            {grape ? 'Save Variety Changes' : 'Register Variety'}
          </button>
        </form>
      </div>
    </motion.div>
  );
};

const GrapeComparisonView = ({ grapes, onClose }: { grapes: GrapeVariety[], onClose: () => void }) => {
  const attributes = [
    { key: 'skin', label: 'Skin' },
    { key: 'aromaFlavor', label: 'Aroma & Flavor' },
    { key: 'foodPairing', label: 'Food Pairing' },
    { key: 'locations', label: 'Major Regions' },
  ];

  const getWeightClass = (attr: string, value: string) => {
    const values = grapes.map(g => {
      const val = (g as any)[attr];
      return Array.isArray(val) ? val.join(', ') : val;
    });
    const occurrences = values.filter(v => v === value).length;
    return occurrences === 1 ? 'text-[#C11D38] font-bold bg-[#F8F1F2]' : 'text-[#191919]';
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[60] flex flex-col bg-white text-[#191919]"
    >
      <div className="flex flex-col h-full w-full overflow-hidden">
        {/* Header */}
        <div className="px-6 py-5 md:px-10 border-b border-[#191919] flex justify-between items-center bg-white shrink-0">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#C11D38]">
              Side-by-Side Comparison · {grapes.length} Varieties
            </p>
            <h2 className="text-2xl md:text-3xl font-serif font-bold text-[#191919] tracking-tight">
              Varietal Matrix
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 px-4 py-2 border border-[#E5E2DC] hover:border-[#191919] bg-white rounded-[2px] uppercase tracking-[0.1em] text-xs font-bold text-[#191919] transition-colors cursor-pointer"
          >
            <span>Close</span>
            <X size={15} />
          </button>
        </div>

        {/* Comparison Table */}
        <div className="flex-1 overflow-auto bg-[#F8F6F2] p-6 md:p-10 custom-scrollbar">
          <div className="min-w-max bg-white border border-[#E5E2DC]">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className="w-48 md:w-56 p-5 text-left border-b border-r border-[#E5E2DC] bg-[#F8F6F2] sticky top-0 left-0 z-50">
                    <span className="text-[11px] uppercase tracking-[0.12em] text-[#6B6560] font-bold">Dimension</span>
                  </th>
                  {grapes.map(grape => {
                    const color = grape.type === 'Red' ? '#8F1D2C' : '#C4A23E';
                    return (
                      <th
                        key={grape.id}
                        className="p-5 text-left border-b border-r border-[#E5E2DC] text-white sticky top-0 z-40 min-w-[260px]"
                        style={{ backgroundColor: color }}
                      >
                        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/85">
                          {grape.type} Grape
                        </p>
                        <h3 className="text-xl font-serif font-bold text-white mt-0.5">{grape.name}</h3>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="p-5 border-b border-r border-[#E5E2DC] bg-[#F8F6F2] font-bold text-[11px] uppercase tracking-[0.12em] text-[#191919] sticky left-0 z-30 align-top">
                    Structure
                  </td>
                  {grapes.map(grape => (
                    <td key={grape.id} className="p-5 border-b border-r border-[#E5E2DC] align-top">
                      <GrapeStructureBars
                        type={grape.type}
                        body={grape.body}
                        acidity={grape.acidity}
                        tannin={grape.tannin}
                        sweetness={grape.sweetness}
                        compact
                      />
                    </td>
                  ))}
                </tr>
                {attributes.map((attr, idx) => (
                  <tr key={attr.key} className={idx % 2 === 0 ? 'bg-white' : 'bg-[#F8F6F2]/50'}>
                    <td className="p-4 border-b border-r border-[#E5E2DC] bg-[#F8F6F2] font-bold text-[11px] uppercase tracking-[0.12em] text-[#191919] sticky left-0 z-30">
                      {attr.label}
                    </td>
                    {grapes.map(grape => {
                      const rawValue = (grape as any)[attr.key];
                      const displayValue = Array.isArray(rawValue) ? rawValue.join(' · ') : (rawValue || '—');
                      const uniqueClass = getWeightClass(attr.key, Array.isArray(rawValue) ? rawValue.join(', ') : (rawValue || '—'));
                      return (
                        <td
                          key={grape.id}
                          className={`p-4 border-b border-r border-[#E5E2DC] text-xs leading-relaxed ${uniqueClass}`}
                        >
                          {displayValue}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 md:px-10 py-3.5 border-t border-[#E5E2DC] bg-white flex items-center justify-between gap-4 shrink-0 text-xs text-[#6B6560]">
          <p>
            <strong className="text-[#C11D38]">Highlighted cells</strong> indicate traits distinct among selected varieties.
          </p>
        </div>
      </div>
    </motion.div>
  );
};

interface WineCardProps {
  bottle: WineBottle;
  onEdit: (bottle: WineBottle) => void;
  onDelete: (id: string) => void;
}

const WineCard: React.FC<WineCardProps> = ({ bottle, onEdit, onDelete }) => {
  const typeConfig = WINE_TYPE_CONFIG[bottle.type] || WINE_TYPE_CONFIG['Red'];
  const [isExpanded, setIsExpanded] = useState(false);
  const [isImageOpen, setIsImageOpen] = useState(false);
  const tasteMetrics = deriveWineProfile(bottle);
  const summaryText = bottle.tastingSummary || bottle.tastingNotes;
  const winemakingText = bottle.winemaking || bottle.winemakingPhilosophy;

  return (
    <>
      <AnimatePresence>
        {isImageOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={() => setIsImageOpen(false)}
            className="fixed inset-0 z-[100] bg-[#191919]/85 flex items-center justify-center p-4 md:p-12 cursor-zoom-out"
          >
            <motion.div
              className="relative w-full max-w-md aspect-[2/3] bg-white p-6 flex items-center justify-center"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setIsImageOpen(false)}
                className="absolute top-3 right-3 z-[110] bg-[#F8F6F2] hover:bg-[#191919] hover:text-white text-[#191919] w-9 h-9 inline-flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Close image preview"
              >
                <X size={16} />
              </button>
              {bottle.imageUrl ? (
                <img
                  src={bottle.imageUrl}
                  alt={bottle.name}
                  className="max-h-full max-w-full object-contain"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <Wine size={96} className="text-[#C8C2B8]" strokeWidth={1} />
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.article
        variants={cardVariants}
        initial="hidden"
        animate="visible"
        exit="exit"
        onClick={() => !isExpanded && setIsExpanded(true)}
        className={`bg-white border border-[#E5E2DC] hover:border-[#191919] transition-colors relative ${
          !isExpanded ? 'cursor-pointer' : ''
        }`}
      >
        <AnimatePresence mode="wait" initial={false}>
          {!isExpanded ? (
            <motion.div
              key="collapsed"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.12 }}
              className="p-4 md:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 w-full text-[#191919]"
            >
              <div className="flex items-center gap-4 min-w-0 flex-1">
                <div
                  onClick={(e) => {
                    e.stopPropagation();
                    if (bottle.imageUrl) setIsImageOpen(true);
                  }}
                  className="w-12 h-16 bg-[#F8F6F2] border border-[#E5E2DC] flex items-center justify-center shrink-0 overflow-hidden p-1"
                  title={bottle.imageUrl ? 'Enlarge photo' : undefined}
                >
                  {bottle.imageUrl ? (
                    <img
                      src={bottle.imageUrl}
                      alt={bottle.name}
                      className="w-full h-full object-contain"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <Wine size={20} className="text-[#C8C2B8]" strokeWidth={1.3} />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] flex items-center gap-2 truncate">
                    <span className="w-2 h-2 shrink-0" style={{ backgroundColor: typeConfig.hex }} />
                    <span style={{ color: typeConfig.hex }}>{bottle.type}</span>
                    {bottle.year && (
                      <span className="text-[#6B6560] font-mono tabular-nums">· {bottle.year}</span>
                    )}
                    {bottle.abv && (
                      <span className="text-[#6B6560] font-mono tabular-nums hidden sm:inline">· {bottle.abv}</span>
                    )}
                  </p>
                  <h3 className="font-serif text-lg md:text-xl font-bold text-[#191919] tracking-tight truncate mt-0.5">
                    {bottle.name}
                  </h3>
                  <p className="text-xs text-[#6B6560] truncate">
                    {[bottle.producer, bottle.region, bottle.country].filter(Boolean).join(' · ') || 'Estate entry'}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between md:justify-end gap-5 shrink-0 pt-3 md:pt-0 border-t md:border-t-0 border-[#E5E2DC]">
                <MiniBodyScale body={bottle.body} type={bottle.type} />
                <span className="font-mono text-sm font-semibold text-[#191919] tabular-nums min-w-[72px] text-right">
                  {bottle.price ? `฿${bottle.price.toLocaleString()}` : '—'}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onEdit(bottle);
                    }}
                    className="w-8 h-8 inline-flex items-center justify-center border border-[#E5E2DC] hover:border-[#191919] text-[#6B6560] hover:text-[#191919] rounded-[2px] transition-colors cursor-pointer"
                    title="Edit Entry"
                    aria-label="Edit Entry"
                  >
                    <Edit2 size={13} />
                  </button>
                  <span className="w-8 h-8 inline-flex items-center justify-center text-[#6B6560]">
                    <ChevronDown size={15} />
                  </span>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="expanded"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="flex flex-col"
            >
              <div className="h-[4px] w-full" style={{ backgroundColor: typeConfig.hex }} />
              <div className="p-5 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-7 relative">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsExpanded(false);
                  }}
                  className="absolute top-4 right-4 w-9 h-9 inline-flex items-center justify-center border border-[#E5E2DC] hover:border-[#191919] bg-white text-[#191919] rounded-[2px] cursor-pointer transition-colors"
                  title="Collapse"
                  aria-label="Collapse"
                >
                  <X size={15} />
                </button>

                <div className="md:col-span-4 space-y-4">
                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      if (bottle.imageUrl) setIsImageOpen(true);
                    }}
                    className="aspect-[3/4] bg-[#F8F6F2] border border-[#E5E2DC] flex items-center justify-center p-4 cursor-zoom-in"
                  >
                    {bottle.imageUrl ? (
                      <img src={bottle.imageUrl} alt={bottle.name} className="max-h-full max-w-full object-contain" referrerPolicy="no-referrer" />
                    ) : (
                      <Wine size={44} className="text-[#C8C2B8]" strokeWidth={1.2} />
                    )}
                  </div>
                  <dl className="divide-y divide-[#E5E2DC] border-y border-[#E5E2DC] text-xs">
                    <div className="py-2 flex justify-between gap-2">
                      <dt className="font-bold uppercase tracking-wider text-[#6B6560]">Grapes</dt>
                      <dd className="text-right font-semibold text-[#191919]">
                        {Array.isArray(bottle.grape) && bottle.grape.length > 0 ? bottle.grape.join(', ') : '—'}
                      </dd>
                    </div>
                    {bottle.abv && (
                      <div className="py-2 flex justify-between gap-2">
                        <dt className="font-bold uppercase tracking-wider text-[#6B6560]">ABV</dt>
                        <dd className="font-mono font-semibold text-[#191919] tabular-nums">{bottle.abv}</dd>
                      </div>
                    )}
                    {bottle.price ? (
                      <div className="py-2 flex justify-between gap-2">
                        <dt className="font-bold uppercase tracking-wider text-[#6B6560]">Price</dt>
                        <dd className="font-mono font-semibold text-[#191919] tabular-nums">฿{bottle.price.toLocaleString()}</dd>
                      </div>
                    ) : null}
                  </dl>
                </div>

                <div className="md:col-span-8 space-y-6 pr-8 md:pr-10">
                  <div className="border-b border-[#191919] pb-4 space-y-1">
                    <p className="text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: typeConfig.hex }}>
                      {bottle.type}{bottle.year ? ` · ${bottle.year}` : ''}
                    </p>
                    <h3 className="font-serif text-2xl sm:text-3xl font-bold text-[#191919] leading-tight">
                      {bottle.name}
                    </h3>
                    <p className="text-sm text-[#6B6560]">
                      {[bottle.producer, bottle.region, bottle.country].filter(Boolean).join(' · ')}
                    </p>
                  </div>

                  <TasteProfileMeters metrics={tasteMetrics} color={typeConfig.hex} compact title="Taste Profile" />

                  {summaryText && (
                    <p className="font-serif italic text-base text-[#191919] leading-relaxed border-y border-[#E5E2DC] py-4">
                      “{summaryText}”
                    </p>
                  )}

                  {(winemakingText || bottle.viticulture) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                      {winemakingText && (
                        <div>
                          <p className="font-bold uppercase tracking-[0.1em] text-[#6B6560] mb-1">Winemaking</p>
                          <p className="text-[#191919] leading-relaxed">{winemakingText}</p>
                        </div>
                      )}
                      {bottle.viticulture && (
                        <div>
                          <p className="font-bold uppercase tracking-[0.1em] text-[#6B6560] mb-1">Viticulture</p>
                          <p className="text-[#191919] leading-relaxed">{bottle.viticulture}</p>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-4 border-t border-[#E5E2DC]">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsExpanded(false);
                      }}
                      className="text-xs font-bold uppercase tracking-[0.1em] text-[#6B6560] hover:text-[#191919] cursor-pointer"
                    >
                      ↑ Collapse
                    </button>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEdit(bottle);
                        }}
                        className="px-3.5 py-2 border border-[#E5E2DC] hover:border-[#191919] text-[#191919] text-xs font-bold uppercase tracking-[0.08em] rounded-[2px] cursor-pointer inline-flex items-center gap-1.5"
                      >
                        <Edit2 size={12} /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDelete(bottle.id);
                        }}
                        className="px-3.5 py-2 border border-[#E5E2DC] hover:border-[#C11D38] text-[#6B6560] hover:text-[#C11D38] text-xs font-bold uppercase tracking-[0.08em] rounded-[2px] cursor-pointer inline-flex items-center gap-1.5"
                      >
                        <Trash2 size={12} /> Delete
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.article>
    </>
  );
};

interface WineFormProps {
  bottle?: WineBottle;
  grapes: GrapeVariety[];
  onSave: (bottle: Omit<WineBottle, 'id' | 'dateAdded'>) => void;
  onClose: () => void;
}

const WineForm = ({ bottle, grapes, onSave, onClose }: WineFormProps) => {
  const [formData, setFormData] = useState({
    name: bottle?.name || '',
    producer: bottle?.producer || '',
    year: bottle?.year || '',
    type: bottle?.type || 'Red' as WineType,
    region: bottle?.region || '',
    country: bottle?.country || '',
    grape: Array.isArray(bottle?.grape) ? bottle.grape : (typeof bottle?.grape === 'string' ? [bottle.grape] : []),
    abv: bottle?.abv || (bottle as any)?.alcohol || '',
    body: (bottle?.body as any) || 'Medium',
    price: bottle?.price || 0,
    imageUrl: bottle?.imageUrl || '',
    tastingNotes: bottle?.tastingSummary || bottle?.tastingNotes || '',
    winemakingPhilosophy: bottle?.winemaking || bottle?.winemakingPhilosophy || '',
    viticulture: bottle?.viticulture || '',
  });

  const [grapeInput, setGrapeInput] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadTaskRef = useRef<Promise<string> | null>(null);
  const lastSelectedFileRef = useRef<File | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisSuccess, setAnalysisSuccess] = useState(false);
  const [isRefiningNotes, setIsRefiningNotes] = useState(false);
  const [refineError, setRefineError] = useState<string | null>(null);
  const [isAutoFillingByName, setIsAutoFillingByName] = useState(false);
  const [autoFillByNameSuccess, setAutoFillByNameSuccess] = useState(false);
  const [autoFillByNameWarning, setAutoFillByNameWarning] = useState<string | null>(null);

  const handleAIAutoFillByName = async () => {
    if (!formData.name.trim()) {
      setAutoFillByNameWarning("Please enter a wine name first");
      setTimeout(() => setAutoFillByNameWarning(null), 4000);
      return;
    }

    setIsAutoFillingByName(true);
    setAutoFillByNameWarning(null);
    setAutoFillByNameSuccess(false);

    try {
      const profile = await fetchWineProfileByName(
        formData.name.trim(),
        formData.producer.trim(),
        formData.year.trim()
      );

      // Direct classification output mapping without heuristic keyword overrides
      const resolvedType: WineType = parseWineType(profile.classification) || formData.type;

      setFormData(prev => ({
        ...prev,
        producer: profile.producer || prev.producer,
        year: profile.vintage !== undefined && profile.vintage !== null ? profile.vintage : prev.year,
        type: resolvedType,
        region: profile.region || prev.region,
        country: profile.country || prev.country,
        grape: Array.isArray(profile.grapes) && profile.grapes.length > 0 ? profile.grapes : prev.grape,
        abv: profile.abv || prev.abv,
        body: (profile.body as any) || prev.body,
        viticulture: profile.viticulture || prev.viticulture,
        winemakingPhilosophy: profile.winemaking || prev.winemakingPhilosophy,
        tastingNotes: profile.tastingSummary || profile.mainSummary || prev.tastingNotes,
      }));

      setAutoFillByNameSuccess(true);
      setTimeout(() => setAutoFillByNameSuccess(false), 3500);
    } catch (err: any) {
      console.error("Auto-fill by name error:", err);
      const rawMsg = err?.message || "Auto-fill failed. Please try again or enter details manually.";
      setAutoFillByNameWarning(rawMsg);
      setTimeout(() => setAutoFillByNameWarning(null), 6000);
    } finally {
      setIsAutoFillingByName(false);
    }
  };

  const handleRefineNotes = async () => {
    if (!formData.tastingNotes.trim()) return;
    setIsRefiningNotes(true);
    setRefineError(null);
    try {
      const refined = await refineTastingNotes(formData.tastingNotes);
      setFormData(prev => ({ ...prev, tastingNotes: refined }));
    } catch (err: any) {
      console.error("Failed to refine notes:", err);
      setRefineError(err.message || "Failed to refine notes. Please try again.");
    } finally {
      setIsRefiningNotes(false);
    }
  };

  // Single-pass client-side image compression: max 1600px, JPEG quality 0.92
  const compressImage = async (file: File | Blob | string): Promise<string> => {
    try {
      const result = await compressImageForAI(file);
      return result.dataUrl;
    } catch (err) {
      console.warn("Canvas compression error, using FileReader fallback:", err);
      if (typeof file === 'string') return file;
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target?.result as string);
        reader.onerror = (e) => reject(new Error("File reading failed"));
        reader.readAsDataURL(file);
      });
    }
  };

  useEffect(() => {
    if (analysisSuccess) {
      const timer = setTimeout(() => setAnalysisSuccess(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [analysisSuccess]);

  const handleAIScan = async (imageUrl: string) => {
    if (!imageUrl) return;
    
    setIsAnalyzing(true);
    setUploadError(null);
    try {
      let targetUrl = imageUrl;
      
      // If we have the raw file and it is not yet compressed, prepare optimal 1600px OCR base64
      if (lastSelectedFileRef.current && !targetUrl.startsWith('data:')) {
        try {
          targetUrl = await compressImage(lastSelectedFileRef.current);
        } catch (compressErr) {
          console.warn("Optimal OCR image compression fallback:", compressErr);
        }
      }

      const analysis = await analyzeWineLabel(targetUrl);
      
      // Auto-populate streamlined form fields from structured OCR extraction
      setFormData(prev => ({
        ...prev,
        name: analysis.name || prev.name,
        producer: analysis.producer || prev.producer,
        year: analysis.year ? String(analysis.year) : prev.year,
        type: (analysis.type as WineType) || prev.type,
        region: analysis.region || prev.region,
        country: analysis.country || prev.country,
        grape: Array.isArray(analysis.grape) && analysis.grape.length > 0 ? analysis.grape : prev.grape,
        abv: analysis.abv || analysis.alcohol || prev.abv,
        body: (analysis.body as any) || prev.body,
        winemakingPhilosophy: analysis.winemaking || analysis.winemakingPhilosophy || prev.winemakingPhilosophy,
        viticulture: analysis.viticulture || prev.viticulture,
        tastingNotes: analysis.tastingSummary || analysis.mainTastingNotes || analysis.tastingNotes || prev.tastingNotes,
      }));
      setUploadError(null);
      setAnalysisSuccess(true);
    } catch (err: any) {
      console.error("AI Analysis failed:", err);
      const errMsg = err?.message || "AI label analysis failed";
      setUploadError(`${errMsg}. Your image is saved and you can review or complete details manually.`);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const uploadFile = async (file: File): Promise<string> => {
    // Compress and return the base64 URL directly for client-side storage
    return compressImage(file);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isHeic = file.name.toLowerCase().endsWith('.heic') || file.name.toLowerCase().endsWith('.heif') || file.type === 'image/heic' || file.type === 'image/heif';
    if (isHeic) {
      setUploadError('HEIC/HEIF images are not natively supported by browsers. Please select a JPEG, PNG, or WebP image.');
      return;
    }

    if (!file.type.startsWith('image/')) {
      setUploadError('Please select a valid image file');
      return;
    }

    lastSelectedFileRef.current = file;
    setIsUploading(true);
    setUploadError(null);
    
    const localUrl = URL.createObjectURL(file);
    setFormData(prev => ({ ...prev, imageUrl: localUrl }));
    
    const task = uploadFile(file);
    uploadTaskRef.current = task;
    
    task.then(remoteUrl => {
      setFormData(prev => ({ ...prev, imageUrl: remoteUrl }));
      URL.revokeObjectURL(localUrl);
      setIsUploading(false);
    }).catch(async (err) => {
      console.error('Auto-upload failed, preparing fallback:', err);
      try {
        const base64 = await compressImage(file);
        setFormData(prev => ({ ...prev, imageUrl: base64 }));
        setUploadError(null);
      } catch (fallbackErr) {
        setUploadError('Background upload failed. Will try to save again on commit.');
      }
      setIsUploading(false);
    });
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      // Simulate input change
      const mockEvent = { target: { files: [file] } } as unknown as React.ChangeEvent<HTMLInputElement>;
      handleFileUpload(mockEvent);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (isSaving) return;
    setIsSaving(true);
    setUploadError(null);

    try {
      let finalImageUrl = formData.imageUrl;

      // Ensure we have a permanent URL before saving
      if (finalImageUrl.startsWith('blob:')) {
        try {
          if (uploadTaskRef.current) {
            finalImageUrl = await uploadTaskRef.current;
          } else {
            throw new Error("No upload task");
          }
        } catch (err) {
          console.warn("Remote upload failed, using base64 fallback:", err);
          if (lastSelectedFileRef.current) {
            finalImageUrl = await compressImage(lastSelectedFileRef.current);
          } else {
             throw new Error("Cloud upload failed and original file reference lost. Please re-select the photo.");
          }
        }
      }

      const currentGrapes = Array.isArray(formData.grape) ? formData.grape : [];
      const finalGrapes = grapeInput.trim() ? [...currentGrapes, grapeInput.trim()] : currentGrapes;
      
      await onSave({ 
        ...formData, 
        imageUrl: finalImageUrl,
        grape: finalGrapes,
        region: formData.region || '',
        country: formData.country || '',
        producer: formData.producer || '',
        year: formData.year || 'NV',
        type: formData.type || 'Red',
        abv: formData.abv || '',
        body: formData.body || 'Medium',
        tastingSummary: formData.tastingNotes || '',
        tastingNotes: formData.tastingNotes || '',
        winemaking: formData.winemakingPhilosophy || '',
        winemakingPhilosophy: formData.winemakingPhilosophy || '',
        viticulture: formData.viticulture || '',
      });
    } catch (error: any) {
      console.error("Form submission failed:", error);
      setUploadError(error.message || "Failed to save record. Please check your connection.");
    } finally {
      setIsSaving(false);
    }
  };

  const addGrape = () => {
    const currentGrapes = Array.isArray(formData.grape) ? formData.grape : [];
    if (grapeInput.trim() && !currentGrapes.includes(grapeInput.trim())) {
      setFormData({ ...formData, grape: [...currentGrapes, grapeInput.trim()] });
      setGrapeInput('');
    }
  };

  const removeGrape = (index: number) => {
    const currentGrapes = Array.isArray(formData.grape) ? formData.grape : [];
    setFormData({
      ...formData,
      grape: currentGrapes.filter((_, i) => i !== index)
    });
  };

  const wineTypes: WineType[] = ['Red', 'White', 'Rosé', 'Sparkling', 'Natural Red', 'Natural White', 'Pet Nat', 'Orange', 'Sato', 'Sake'];

  return (
    <motion.div
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ type: 'spring', damping: 28, stiffness: 250 }}
      className="fixed inset-y-0 right-0 w-full max-w-lg bg-white z-[100] overflow-y-auto overscroll-contain border-l border-[#E5E2DC] text-[#191919] pointer-events-auto pb-[env(safe-area-inset-bottom)]"
    >
      <div className="h-[4px] w-full bg-[#C11D38] sticky top-0 z-10" />
      <div className="p-6 sm:p-8 md:p-9 pt-[max(1.5rem,env(safe-area-inset-top))]">
        <div className="flex justify-between items-start mb-7 border-b border-[#191919] pb-4 gap-4">
          <div className="flex-1">
            <p className="text-[10px] uppercase tracking-[0.14em] font-bold text-[#C11D38] mb-1">
              Cellar Entry Form
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#191919] tracking-tight">
              {bottle ? 'Update Wine Guide' : 'New Cellar Entry'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 inline-flex items-center justify-center bg-white hover:bg-[#F8F6F2] rounded-[2px] border border-[#E5E2DC] hover:border-[#191919] text-[#191919] transition-colors cursor-pointer shrink-0"
            aria-label="Close modal"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#191919]">
                Bottle / Estate Name
              </label>
              <button
                type="button"
                disabled={isAutoFillingByName}
                onClick={handleAIAutoFillByName}
                className="px-3 py-1.5 rounded-[2px] text-[11px] font-bold uppercase tracking-[0.08em] border border-[#C11D38] text-[#C11D38] hover:bg-[#C11D38] hover:text-white bg-white transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed group"
                title="Auto-fill wine profile, grapes, region, and tasting ledger with AI"
              >
                {isAutoFillingByName ? (
                  <>
                    <Loader2 size={12} className="animate-spin" />
                    <span>Searching...</span>
                  </>
                ) : (
                  <>
                    <Sparkles size={12} />
                    <span>{autoFillByNameSuccess ? 'Auto-Filled' : 'Auto-Fill by Name'}</span>
                  </>
                )}
              </button>
            </div>
            <input
              required
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
              className="w-full bg-white border border-[#E5E2DC] rounded-[2px] px-3.5 py-2.5 text-[#191919] font-serif font-bold text-lg focus:outline-none focus:border-[#191919] transition-colors placeholder:text-[#6B6560]/50 placeholder:font-sans placeholder:font-normal placeholder:text-sm"
              placeholder="e.g. Château Margaux, Tignanello, Trimbach"
            />
            {autoFillByNameWarning && (
              <div className="p-3 bg-[#F8F1F2] border border-[#E5CCD0] text-xs text-[#8F1D2C] font-medium flex items-center gap-2">
                <Info size={14} className="shrink-0" />
                <span>{autoFillByNameWarning}</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#191919]">Producer</label>
              <input
                required
                value={formData.producer}
                onChange={e => setFormData({ ...formData, producer: e.target.value })}
                className="w-full bg-white border border-[#E5E2DC] rounded-[2px] px-3.5 py-2.5 text-[#191919] text-sm focus:outline-none focus:border-[#191919] transition-colors"
                placeholder="Estate Name"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#191919]">Vintage (NV or Year)</label>
              <input
                required
                value={formData.year}
                onChange={e => setFormData({ ...formData, year: e.target.value })}
                className="w-full bg-white border border-[#E5E2DC] rounded-[2px] px-3.5 py-2.5 text-[#191919] font-mono text-sm tabular-nums focus:outline-none focus:border-[#191919] transition-colors"
                placeholder="2018 or NV"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#191919]">Classification</label>
            <div className="flex flex-wrap gap-1.5">
              {wineTypes.map(t => {
                const typeConfig = WINE_TYPE_CONFIG[t] || WINE_TYPE_CONFIG['Red'];
                const isSelected = formData.type === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setFormData({ ...formData, type: t })}
                    className={`px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.06em] rounded-[2px] border transition-colors cursor-pointer flex items-center gap-1.5 ${
                      isSelected
                        ? 'text-white border-transparent'
                        : 'bg-white text-[#191919] border-[#E5E2DC] hover:border-[#191919]'
                    }`}
                    style={isSelected ? { backgroundColor: typeConfig.hex } : undefined}
                  >
                    {!isSelected && (
                      <span className="w-2 h-2 shrink-0" style={{ backgroundColor: typeConfig.hex }} />
                    )}
                    <span>{t}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#191919]">Region</label>
              <input
                value={formData.region}
                onChange={e => setFormData({ ...formData, region: e.target.value })}
                className="w-full bg-white border border-[#E5E2DC] rounded-[2px] px-3.5 py-2.5 text-[#191919] text-sm focus:outline-none focus:border-[#191919] transition-colors"
                placeholder="e.g. Bordeaux"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#191919]">Country</label>
              <input
                value={formData.country}
                onChange={e => setFormData({ ...formData, country: e.target.value })}
                className="w-full bg-white border border-[#E5E2DC] rounded-[2px] px-3.5 py-2.5 text-[#191919] text-sm focus:outline-none focus:border-[#191919] transition-colors"
                placeholder="e.g. France"
              />
            </div>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#191919]">Grape Varieties</label>
              {Array.isArray(formData.grape) && formData.grape.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {formData.grape.map((g, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#F8F6F2] border border-[#E5E2DC] rounded-[2px] text-xs font-medium text-[#191919]"
                    >
                      {g}
                      <button
                        type="button"
                        onClick={() => removeGrape(i)}
                        className="text-[#6B6560] hover:text-[#C11D38] cursor-pointer"
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <div className="relative flex gap-2">
                <input
                  value={grapeInput}
                  onChange={e => setGrapeInput(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' || e.key === ',') {
                      e.preventDefault();
                      addGrape();
                    }
                  }}
                  className="flex-1 bg-white border border-[#E5E2DC] rounded-[2px] px-3.5 py-2.5 text-[#191919] text-sm focus:outline-none focus:border-[#191919] transition-colors"
                  placeholder="Type a variety and press Enter"
                />
                <button
                  type="button"
                  onClick={addGrape}
                  className="w-10 inline-flex items-center justify-center rounded-[2px] border border-[#E5E2DC] hover:border-[#191919] bg-[#F8F6F2] text-[#191919] cursor-pointer"
                  aria-label="Add grape variety"
                >
                  <Plus size={16} />
                </button>
                {grapeInput.trim() && (
                  <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-[#E5E2DC] z-50 max-h-36 overflow-y-auto scroll-hide">
                    {grapes
                      .filter(g => g.name.toLowerCase().includes(grapeInput.toLowerCase()) && !(formData.grape || []).includes(g.name))
                      .map(g => (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => {
                            setFormData({ ...formData, grape: [...(formData.grape || []), g.name] });
                            setGrapeInput('');
                          }}
                          className="w-full text-left px-3.5 py-2 text-xs font-medium text-[#191919] hover:bg-[#F8F6F2] hover:text-[#C11D38] transition-colors border-b border-[#E5E2DC] last:border-0 cursor-pointer"
                        >
                          {g.name} <span className="text-[#6B6560] text-[10px] ml-2">({(g.locations || [])[0] || 'Unknown'})</span>
                        </button>
                      ))}
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#191919]">Alcohol % (ABV)</label>
                <input
                  type="text"
                  value={formData.abv}
                  onChange={e => setFormData({ ...formData, abv: e.target.value })}
                  className="w-full bg-white border border-[#E5E2DC] rounded-[2px] px-3.5 py-2.5 text-[#191919] font-mono text-sm tabular-nums focus:outline-none focus:border-[#191919] transition-colors"
                  placeholder="e.g. 12.5%"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#191919]">Price (฿)</label>
                <input
                  type="number"
                  value={formData.price}
                  onChange={e => setFormData({ ...formData, price: parseInt(e.target.value) || 0 })}
                  className="w-full bg-white border border-[#E5E2DC] rounded-[2px] px-3.5 py-2.5 text-[#191919] font-mono text-sm tabular-nums focus:outline-none focus:border-[#191919] transition-colors"
                  placeholder="0"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#191919]">Body</label>
              <div className="grid grid-cols-5 border border-[#E5E2DC] divide-x divide-[#E5E2DC]">
                {(['Light', 'Medium-Minus', 'Medium', 'Medium-Plus', 'Full'] as const).map(b => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setFormData({ ...formData, body: b })}
                    className={`py-2.5 px-1 text-center text-[11px] font-bold transition-colors cursor-pointer ${
                      formData.body === b
                        ? 'bg-[#191919] text-white'
                        : 'bg-white text-[#6B6560] hover:bg-[#F8F6F2] hover:text-[#191919]'
                    }`}
                  >
                    {b === 'Medium-Minus' ? 'Med-' : b === 'Medium-Plus' ? 'Med+' : b}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#191919]">Bottle Photo</label>
              <div
                onDragOver={e => e.preventDefault()}
                onDrop={handleDrop}
                onClick={() => !isUploading && fileInputRef.current?.click()}
                className={`w-full group cursor-pointer h-44 border border-dashed border-[#D1CCC2] bg-[#F8F6F2] flex flex-col items-center justify-center overflow-hidden relative transition-colors hover:border-[#191919] ${
                  isUploading ? 'opacity-50 cursor-wait' : ''
                }`}
              >
                {isUploading ? (
                  <div className="flex flex-col items-center gap-2.5 text-[#191919]">
                    <Loader2 size={26} className="animate-spin text-[#C11D38]" />
                    <span className="text-[11px] uppercase tracking-[0.1em] font-bold">
                      Attaching photo...
                    </span>
                  </div>
                ) : formData.imageUrl ? (
                  <>
                    <img
                      src={formData.imageUrl}
                      alt="Preview"
                      className="w-full h-full object-contain p-3"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-[#191919]/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <span className="text-[11px] uppercase tracking-[0.1em] font-bold text-white border border-white/60 px-3 py-1.5">
                        Replace Photo
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col items-center gap-2 text-[#6B6560]">
                    <Upload size={22} className="text-[#191919]" strokeWidth={1.6} />
                    <p className="text-xs uppercase tracking-[0.1em] font-bold text-[#191919]">
                      Upload Bottle Photo
                    </p>
                    <p className="text-[11px] text-[#6B6560]">Click or drag and drop</p>
                  </div>
                )}
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  className="hidden"
                  accept="image/*"
                />
              </div>

              {uploadError && (
                <div className="mt-2 p-3 bg-[#F8F1F2] border border-[#E5CCD0] flex gap-2 items-start text-[#8F1D2C]">
                  <Info size={14} className="mt-0.5 shrink-0" />
                  <p className="text-xs leading-relaxed">{uploadError}</p>
                </div>
              )}

              <div className="pt-1 flex items-center justify-between gap-2">
                <span className="text-[11px] text-[#6B6560]">Portrait photo works best</span>
                <div className="flex gap-2">
                  {formData.imageUrl && !isUploading && (
                    <button
                      type="button"
                      onClick={() => handleAIScan(formData.imageUrl)}
                      disabled={isAnalyzing}
                      className="px-3 py-1.5 rounded-[2px] font-bold text-[11px] uppercase tracking-[0.08em] cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5 bg-[#C11D38] hover:bg-[#9E162D] text-white transition-colors"
                    >
                      {isAnalyzing ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
                      {analysisSuccess ? 'Scanned' : isAnalyzing ? 'Scanning...' : 'AI Scan Label'}
                    </button>
                  )}
                  {formData.imageUrl && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setFormData({ ...formData, imageUrl: '' });
                      }}
                      className="px-3 py-1.5 rounded-[2px] border border-[#E5E2DC] hover:border-[#191919] bg-white text-[#6B6560] hover:text-[#191919] font-bold text-[11px] uppercase tracking-[0.08em] transition-colors cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#191919]">Or Paste Image URL</label>
              <input
                type="text"
                value={(formData.imageUrl || '').startsWith('data:') ? '' : (formData.imageUrl || '')}
                onChange={e => setFormData({ ...formData, imageUrl: e.target.value })}
                className="w-full bg-white border border-[#E5E2DC] rounded-[2px] px-3.5 py-2.5 text-[#191919] text-xs font-mono focus:outline-none focus:border-[#191919]"
                placeholder={(formData.imageUrl || '').startsWith('data:') ? 'Uploaded photo attached — paste URL to replace' : 'https://...'}
              />
            </div>

            <div className="space-y-4 pt-5 border-t border-[#E5E2DC]">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] uppercase tracking-[0.1em] text-[#191919] font-bold">
                    Tasting Summary
                  </label>
                  <button
                    type="button"
                    disabled={isRefiningNotes || !formData.tastingNotes.trim()}
                    onClick={handleRefineNotes}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] font-bold text-[10px] uppercase tracking-[0.08em] cursor-pointer disabled:opacity-40 border border-[#E5E2DC] hover:border-[#C11D38] text-[#C11D38] bg-white transition-colors"
                    title="Polish raw thoughts or bullets into an editorial paragraph"
                  >
                    {isRefiningNotes ? (
                      <>
                        <Loader2 size={11} className="animate-spin" />
                        <span>Refining...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles size={11} />
                        <span>Refine Notes</span>
                      </>
                    )}
                  </button>
                </div>
                <textarea
                  rows={5}
                  value={formData.tastingNotes}
                  onChange={e => setFormData({ ...formData, tastingNotes: e.target.value })}
                  className="w-full bg-white border border-[#E5E2DC] rounded-[2px] p-3 text-sm leading-relaxed text-[#191919] focus:outline-none focus:border-[#191919] resize-y"
                  placeholder="Primary sensory, aromatic, and palate impressions..."
                />
                {refineError && (
                  <p className="text-xs text-[#C11D38] font-medium mt-1">{refineError}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] uppercase tracking-[0.1em] text-[#191919] font-bold">
                  Wine Making Philosophy
                </label>
                <textarea
                  rows={4}
                  value={formData.winemakingPhilosophy}
                  onChange={e => setFormData({ ...formData, winemakingPhilosophy: e.target.value })}
                  className="w-full bg-white border border-[#E5E2DC] rounded-[2px] p-3 text-sm leading-relaxed text-[#191919] focus:outline-none focus:border-[#191919] resize-y"
                  placeholder="Fermentation method, oak aging, minimal intervention, wild yeast, sulfur..."
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] uppercase tracking-[0.1em] text-[#191919] font-bold">
                  Viticulture &amp; Vineyard
                </label>
                <textarea
                  rows={3}
                  value={formData.viticulture}
                  onChange={e => setFormData({ ...formData, viticulture: e.target.value })}
                  className="w-full bg-white border border-[#E5E2DC] rounded-[2px] p-3 text-sm leading-relaxed text-[#191919] focus:outline-none focus:border-[#191919] resize-y"
                  placeholder="Farming practices, soil type, vine age, elevation, organic/biodynamic..."
                />
              </div>
            </div>
          </div>

          <div className="pt-3">
            <button
              type="submit"
              disabled={isUploading || isSaving}
              className={`w-full bg-[#C11D38] hover:bg-[#9E162D] text-white rounded-[2px] py-3.5 font-bold tracking-[0.1em] uppercase text-xs cursor-pointer flex items-center justify-center gap-2 transition-colors ${
                isUploading || isSaving ? 'opacity-50 cursor-wait' : ''
              }`}
            >
              {(isUploading || isSaving) && <Loader2 size={15} className="animate-spin" />}
              {isUploading ? 'Processing Photo...' : isSaving ? 'Saving to Diary...' : 'Commit to Diary'}
            </button>
          </div>
        </form>
      </div>
    </motion.div>
  );
};

// --- Cache Helpers for Stale-While-Revalidate Instant Loading ---
const BOTTLES_CACHE_KEY = 'bottle_diary_active_bottles_cache';
const GRAPES_CACHE_KEY = 'bottle_diary_active_grapes_cache';
const LAST_UID_KEY = 'bottle_diary_last_uid';
const USER_BOTTLES_KEY_PREFIX = 'bottle_diary_user_bottles_';
const USER_GRAPES_KEY_PREFIX = 'bottle_diary_user_grapes_';
const GUEST_BOTTLES_KEY = 'bottle_diary_guest_bottles';
const GUEST_GRAPES_KEY = 'bottle_diary_guest_grapes';

const loadCachedBottles = (uid?: string | null): WineBottle[] => {
  try {
    if (typeof window === 'undefined') return DEMO_BOTTLES;

    let bestCandidate: WineBottle[] = [];

    const testCandidate = (raw: string | null) => {
      if (!raw) return;
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const validBottles = parsed.filter(item => 
            item && typeof item === 'object' && ('name' in item || 'producer' in item || 'region' in item || 'type' in item)
          );
          if (validBottles.length > bestCandidate.length) {
            bestCandidate = validBottles as WineBottle[];
          }
        }
      } catch {}
    };

    // 1. Direct user UID keys
    if (uid) {
      testCandidate(localStorage.getItem(`${USER_BOTTLES_KEY_PREFIX}${uid}`));
    }
    const lastUid = localStorage.getItem(LAST_UID_KEY);
    if (lastUid) {
      testCandidate(localStorage.getItem(`${USER_BOTTLES_KEY_PREFIX}${lastUid}`));
    }

    // 2. Standard keys
    testCandidate(localStorage.getItem(BOTTLES_CACHE_KEY));
    testCandidate(localStorage.getItem(GUEST_BOTTLES_KEY));

    // 3. Known legacy and alternate keys across versions
    const knownKeys = [
      'bottles',
      'wines',
      'cellar_wines',
      'wine_collection',
      'bottle_diary_bottles',
      'sommelier_bottles',
      'wine_cellar',
      'my_wines',
      'wine_bottles',
      'saved_bottles',
      'user_bottles'
    ];
    for (const key of knownKeys) {
      testCandidate(localStorage.getItem(key));
    }

    // 4. Exhaustive scan across every key in localStorage to restore bottles if stored under another key
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key) {
        testCandidate(localStorage.getItem(key));
      }
    }

    if (bestCandidate.length > 0) {
      return bestCandidate;
    }
    return DEMO_BOTTLES;
  } catch {
    return DEMO_BOTTLES;
  }
};

const loadCachedGrapes = (uid?: string | null): GrapeVariety[] => {
  try {
    if (typeof window === 'undefined') return DEMO_GRAPES;

    let bestCandidate: GrapeVariety[] = [];

    const testCandidate = (raw: string | null) => {
      if (!raw) return;
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const validGrapes = parsed.filter(item => 
            item && typeof item === 'object' && ('name' in item || 'skin' in item || 'aromaFlavor' in item || 'locations' in item)
          );
          if (validGrapes.length > bestCandidate.length) {
            bestCandidate = validGrapes as GrapeVariety[];
          }
        }
      } catch {}
    };

    if (uid) {
      testCandidate(localStorage.getItem(`${USER_GRAPES_KEY_PREFIX}${uid}`));
    }
    const lastUid = localStorage.getItem(LAST_UID_KEY);
    if (lastUid) {
      testCandidate(localStorage.getItem(`${USER_GRAPES_KEY_PREFIX}${lastUid}`));
    }

    testCandidate(localStorage.getItem(GRAPES_CACHE_KEY));
    testCandidate(localStorage.getItem(GUEST_GRAPES_KEY));

    const knownKeys = [
      'grapes',
      'grape_varieties',
      'bottle_diary_grapes',
      'my_grapes',
      'saved_grapes',
      'user_grapes'
    ];
    for (const key of knownKeys) {
      testCandidate(localStorage.getItem(key));
    }

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key) {
        testCandidate(localStorage.getItem(key));
      }
    }

    if (bestCandidate.length > 0) {
      return bestCandidate;
    }
    return DEMO_GRAPES;
  } catch {
    return DEMO_GRAPES;
  }
};

// --- Main App ---

export default function App() {
  const [user, setUser] = useState<User | null>(() => auth.currentUser);
  const [authLoading, setAuthLoading] = useState(true);
  const [isCloudSyncLoading, setIsCloudSyncLoading] = useState(false);
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [isQuotaDismissed, setIsQuotaDismissed] = useState(false);
  const hasFetchedUserRef = useRef<string | null>(null);
  
  // Local guest reserve state so unauthenticated or cookie-blocked users can fully explore the app
  const [guestBottles, setGuestBottles] = useState<WineBottle[]>(() => {
    try {
      const saved = localStorage.getItem(GUEST_BOTTLES_KEY);
      return saved ? JSON.parse(saved) : DEMO_BOTTLES;
    } catch {
      return DEMO_BOTTLES;
    }
  });

  const [guestGrapes, setGuestGrapes] = useState<GrapeVariety[]>(() => {
    try {
      const saved = localStorage.getItem(GUEST_GRAPES_KEY);
      return saved ? JSON.parse(saved) : DEMO_GRAPES;
    } catch {
      return DEMO_GRAPES;
    }
  });

  // Pre-initialize firestoreBottles with cached data from localStorage so cards & numbers render with 0ms delay
  const [firestoreBottles, setFirestoreBottles] = useState<WineBottle[]>(() => {
    const lastUid = typeof window !== 'undefined' ? localStorage.getItem(LAST_UID_KEY) : null;
    return loadCachedBottles(lastUid);
  });
  const [firestoreGrapes, setFirestoreGrapes] = useState<GrapeVariety[]>(() => {
    const lastUid = typeof window !== 'undefined' ? localStorage.getItem(LAST_UID_KEY) : null;
    return loadCachedGrapes(lastUid);
  });

  // Seamlessly switch: if user is signed in, use their private Firestore collection. Otherwise, use guest bottles.
  // Robust fallback: if the active array is empty, always check and load from cached wines in localStorage
  const bottles = useMemo(() => {
    const primary = user ? firestoreBottles : guestBottles;
    if (primary && primary.length > 0) return primary;
    const fallback = loadCachedBottles(user?.uid);
    if (fallback && fallback.length > 0) return fallback;
    return primary || [];
  }, [user, firestoreBottles, guestBottles]);

  const grapes = useMemo(() => {
    const primary = user ? firestoreGrapes : guestGrapes;
    if (primary && primary.length > 0) return primary;
    const fallback = loadCachedGrapes(user?.uid);
    if (fallback && fallback.length > 0) return fallback;
    return primary || [];
  }, [user, firestoreGrapes, guestGrapes]);

  // Stale-While-Revalidate loading check: only true if data is still fetching AND cache is empty
  const isDataLoading = (authLoading || (!!user && isCloudSyncLoading)) && bottles.length === 0;

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthLoading(false);
      if (u) {
        try {
          localStorage.setItem(LAST_UID_KEY, u.uid);
          const cachedBottles = loadCachedBottles(u.uid);
          if (cachedBottles && cachedBottles.length > 0) {
            setFirestoreBottles(cachedBottles);
          }
          const cachedGrapes = loadCachedGrapes(u.uid);
          if (cachedGrapes && cachedGrapes.length > 0) {
            setFirestoreGrapes(cachedGrapes);
          }
        } catch {}
      } else {
        try {
          localStorage.removeItem(LAST_UID_KEY);
        } catch {}
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) {
      setIsCloudSyncLoading(false);
      hasFetchedUserRef.current = null;
      return;
    }

    // Only fetch once per user session to avoid continuous reads & hitting quota limits
    if (hasFetchedUserRef.current === user.uid) {
      return;
    }

    hasFetchedUserRef.current = user.uid;
    setIsCloudSyncLoading(true);

    const fetchCollectionsOnce = async () => {
      try {
        const qBottles = query(
          collection(db, 'bottles'),
          where('userId', '==', user.uid),
          limit(200)
        );

        const qGrapes = query(
          collection(db, 'grapes'),
          where('userId', '==', user.uid),
          limit(200)
        );

        const [bottlesSnap, grapesSnap] = await Promise.all([
          getDocs(qBottles),
          getDocs(qGrapes)
        ]);

        const freshBottles = bottlesSnap.docs.map(doc => ({ ...doc.data(), id: doc.id })) as WineBottle[];
        const freshGrapes = grapesSnap.docs.map(doc => ({ ...doc.data(), id: doc.id })) as GrapeVariety[];

        if (freshBottles.length > 0) {
          setFirestoreBottles(freshBottles);
          try {
            localStorage.setItem(`${USER_BOTTLES_KEY_PREFIX}${user.uid}`, JSON.stringify(freshBottles));
            localStorage.setItem(BOTTLES_CACHE_KEY, JSON.stringify(freshBottles));
          } catch {}
        } else {
          // If Firestore returns 0 items (e.g. fresh DB index or quota), preserve existing cached wines
          const existingCached = loadCachedBottles(user.uid);
          if (existingCached.length > 0) {
            setFirestoreBottles(existingCached);
          }
        }

        if (freshGrapes.length > 0) {
          setFirestoreGrapes(freshGrapes);
          try {
            localStorage.setItem(`${USER_GRAPES_KEY_PREFIX}${user.uid}`, JSON.stringify(freshGrapes));
            localStorage.setItem(GRAPES_CACHE_KEY, JSON.stringify(freshGrapes));
          } catch {}
        } else {
          const existingCachedGrapes = loadCachedGrapes(user.uid);
          if (existingCachedGrapes.length > 0) {
            setFirestoreGrapes(existingCachedGrapes);
          }
        }

        setIsCloudSyncLoading(false);
      } catch (error) {
        setIsCloudSyncLoading(false);
        const errMsg = error instanceof Error ? error.message : String(error);
        if (errMsg.toLowerCase().includes('quota') || errMsg.toLowerCase().includes('resource-exhausted')) {
          setQuotaExceeded(true);
        }
        // Always ensure local state is populated with cache on error
        const cachedB = loadCachedBottles(user.uid);
        if (cachedB.length > 0) {
          setFirestoreBottles(cachedB);
        }
        const cachedG = loadCachedGrapes(user.uid);
        if (cachedG.length > 0) {
          setFirestoreGrapes(cachedG);
        }
        console.warn('Initial Firestore query read notice (local cache active):', error);
      }
    };

    fetchCollectionsOnce();
  }, [user]);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isGrapeFormOpen, setIsGrapeFormOpen] = useState(false);
  const [editingBottle, setEditingBottle] = useState<WineBottle | undefined>();
  const [editingGrape, setEditingGrape] = useState<GrapeVariety | undefined>();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<WineType | 'All'>('All');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [sortByGrapes, setSortByGrapes] = useState<'name' | 'type' | 'newest'>('newest');
  const [selectedGrapesForComparison, setSelectedGrapesForComparison] = useState<string[]>([]);
  const [isComparingGrapes, setIsComparingGrapes] = useState(false);
  const [isFilterExpanded, setIsFilterExpanded] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [selectedBottleForDetail, setSelectedBottleForDetail] = useState<WineBottle | null>(null);
  const [selectedGrapeForDetail, setSelectedGrapeForDetail] = useState<GrapeVariety | null>(null);

  const [priceRange, setPriceRange] = useState<{ min: number; max: number }>({ min: 0, max: 100000 });
  const [dateRange, setDateRange] = useState<{ start: string; end: string }>({ start: '', end: '' });
  const [selectedGrapes, setSelectedGrapes] = useState<string[]>([]);
  const [selectedCountries, setSelectedCountries] = useState<string[]>([]);
  const [view, setView] = useState<'home' | 'cellar' | 'explore' | 'profile' | 'stats' | 'wine-of-the-day' | 'grapes' | 'tutor'>('home');
  const [exploreTab, setExploreTab] = useState<'map' | 'grapes' | 'tutor'>('map');
  const [isNavDrawerOpen, setIsNavDrawerOpen] = useState(false);
  const [statsSubTab, setStatsSubTab] = useState<'bottles' | 'grapes'>('bottles');
  const [selectedAnalysisCountry, setSelectedAnalysisCountry] = useState<string | null>(null);
  const [selectedAnalysisRegion, setSelectedAnalysisRegion] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [itemToDelete, setItemToDelete] = useState<{ id: string, type: 'bottle' | 'grape' } | null>(null);
  const [showSuccessToast, setShowSuccessToast] = useState(false);
  const [isSommelierOpen, setIsSommelierOpen] = useState(false);

  // Prevent background scrolling while modal or sheet is open
  useEffect(() => {
    if (isFormOpen || isGrapeFormOpen || itemToDelete || selectedBottleForDetail || selectedGrapeForDetail || isSommelierOpen) {
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prevOverflow;
      };
    }
  }, [isFormOpen, isGrapeFormOpen, itemToDelete, selectedBottleForDetail, selectedGrapeForDetail, isSommelierOpen]);

  // AI Wine Tutor States
  const [quizQuestion, setQuizQuestion] = useState<QuizQuestion | null>(null);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [isAnswerRevealed, setIsAnswerRevealed] = useState<boolean>(false);
  const [isQuizLoading, setIsQuizLoading] = useState<boolean>(false);
  const [quizError, setQuizError] = useState<string | null>(null);
  const [quizScore, setQuizScore] = useState<number>(0);
  const [totalQuizAnswered, setTotalQuizAnswered] = useState<number>(0);

  const fetchNewQuizQuestion = async () => {
    setIsQuizLoading(true);
    setQuizError(null);
    setSelectedAnswer(null);
    setIsAnswerRevealed(false);

    // 6-second timeout to seamlessly fall back if the request takes too long
    let timeoutId: any;
    const timeoutPromise = new Promise<never>((_, reject) => {
      timeoutId = setTimeout(() => {
        reject(new Error("Timeout"));
      }, 6000);
    });

    try {
      const fetchPromise = generateQuizQuestion();
      const question = await Promise.race([fetchPromise, timeoutPromise]);
      clearTimeout(timeoutId);
      setQuizQuestion(question);
    } catch (err: any) {
      console.warn("Failed to generate or load quiz question, using fallback:", err);
      clearTimeout(timeoutId);
      
      // Select a random premium fallback question different from the current one if possible
      const filtered = FALLBACK_QUESTIONS.filter(q => q.question !== quizQuestion?.question);
      const candidates = filtered.length > 0 ? filtered : FALLBACK_QUESTIONS;
      const randomQuestion = candidates[Math.floor(Math.random() * candidates.length)];
      setQuizQuestion(randomQuestion);
    } finally {
      setIsQuizLoading(false);
    }
  };

  const availableGrapes = useMemo(() => {
    const fromBottles = bottles.flatMap(b => b.grape || []);
    const fromGrapes = grapes.map(g => g.name);
    return Array.from(new Set([...fromBottles, ...fromGrapes])).filter(Boolean).sort();
  }, [bottles, grapes]);

  const availableCountries = useMemo(() => {
    return Array.from(new Set(bottles.map(b => b.country).filter(Boolean))).sort();
  }, [bottles]);

  const filteredGrapes = grapes.filter(g => {
    const term = searchQuery.toLowerCase();
    const matchesName = (g.name || '').toLowerCase().includes(term);
    const matchesGeography = (g.locations || []).some(loc => loc.toLowerCase().includes(term));
    const matchesFlavor = (g.aromaFlavor || '').toLowerCase().includes(term);

    return matchesName || matchesGeography || matchesFlavor;
  }).sort((a, b) => {
    switch (sortByGrapes) {
      case 'newest':
        return (b.dateAdded || 0) - (a.dateAdded || 0);
      case 'name':
        return (a.name || '').localeCompare(b.name || '');
      case 'type':
        return (a.type || '').localeCompare(b.type || '');
      default:
        return 0;
    }
  });

  const handleToggleCompare = (id: string) => {
    setSelectedGrapesForComparison(prev => 
      prev.includes(id) ? prev.filter(gid => gid !== id) : [...prev, id]
    );
  };

  const comparedGrapes = useMemo(() => {
    return selectedGrapesForComparison.map(id => grapes.find(g => g.id === id)).filter(Boolean) as GrapeVariety[];
  }, [selectedGrapesForComparison, grapes]);

  useEffect(() => {
    if (view !== 'grapes') {
      setSelectedGrapesForComparison([]);
    }
  }, [view]);

  useEffect(() => {
    if (view === 'tutor' && !quizQuestion) {
      fetchNewQuizQuestion();
    }
  }, [view, quizQuestion]);

  const handleLogin = async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (error: any) {
      console.error("Login failed:", error);
      const msg = error?.message || '';
      if (error.code === 'auth/unauthorized-domain' || msg.includes('unauthorized-domain')) {
        setAuthError(`Domain "${window.location.hostname}" is not authorized yet in Firebase. You can continue previewing all features in Guest Reserve mode.`);
      } else if (error.code === 'auth/popup-blocked') {
        setAuthError("Login popup was blocked by your browser. Please allow popups or open this app directly in a full browser tab.");
      } else if (error.code === 'auth/popup-closed-by-user') {
        setAuthError("The sign-in window was closed. Try opening the application in a new tab to bypass iframe pop-up limits.");
      } else if (error.code === 'auth/cancelled-popup-request') {
        setAuthError("A sign-in request is already pending. Please wait a moment.");
      } else if (msg.includes('401') || msg.includes('malformed') || error.code === 'auth/internal-error') {
        setAuthError("Google authentication in this preview frame encountered a cookie/origin restriction (401). Open the app in a new tab or continue exploring in Guest Reserve Mode.");
      } else {
        setAuthError(error.message || "An unexpected error occurred during login. You can continue exploring in Guest Reserve mode.");
      }
    }
  };

  const wineOfTheDay = useMemo(() => {
    if (bottles.length === 0) return null;
    
    // Use current date as seed for consistent daily selection
    const today = new Date();
    const seed = today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate();
    
    // Pseudo-random index based on seed
    const index = seed % bottles.length;
    return bottles[index];
  }, [bottles]);

  const topVarietals = useMemo(() => {
    const counts: Record<string, { count: number }> = {};
    bottles.forEach(b => {
      (b.grape || []).forEach(g => {
        if (!counts[g]) counts[g] = { count: 0 };
        counts[g].count += 1;
      });
    });
    return Object.entries(counts)
      .map(([name, data]) => ({
        name,
        count: data.count,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [bottles]);

  const distinctRegionsCount = useMemo(() => {
    const regions = bottles.map(b => b.region).filter(Boolean);
    return new Set(regions).size || availableCountries.length;
  }, [bottles, availableCountries]);

  const favoritesCount = useMemo(() => {
    return bottles.filter(b => (b.price || 0) >= 3000 || (b.tastingNotes && b.tastingNotes.length > 80)).length;
  }, [bottles]);

  const handleCreateOrUpdate = async (data: Omit<WineBottle, 'id' | 'dateAdded'>) => {
    if (!user) {
      // Guest mode local storage commit
      if (editingBottle) {
        setGuestBottles(prev => {
          const updated = prev.map(b => b.id === editingBottle.id ? { ...b, ...data } : b);
          try {
            localStorage.setItem('bottle_diary_guest_bottles', JSON.stringify(updated));
            localStorage.setItem(BOTTLES_CACHE_KEY, JSON.stringify(updated));
          } catch {}
          return updated;
        });
      } else {
        const newBottle: WineBottle = {
          ...data,
          id: 'guest-' + Math.random().toString(36).substr(2, 9),
          dateAdded: Date.now(),
          userId: 'guest'
        };
        setGuestBottles(prev => {
          const updated = [newBottle, ...prev];
          try {
            localStorage.setItem('bottle_diary_guest_bottles', JSON.stringify(updated));
            localStorage.setItem(BOTTLES_CACHE_KEY, JSON.stringify(updated));
          } catch {}
          return updated;
        });
      }
      setIsFormOpen(false);
      setEditingBottle(undefined);
      setShowSuccessToast(true);
      setTimeout(() => setShowSuccessToast(false), 4000);
      return;
    }

    try {
      console.log("Committing wine record:", { ...data, hasImage: !!data.imageUrl });
      if (editingBottle) {
        setFirestoreBottles(prev => {
          const updated = prev.map(b => b.id === editingBottle.id ? { ...b, ...data, lastUpdated: Date.now() } : b);
          try {
            localStorage.setItem(`${USER_BOTTLES_KEY_PREFIX}${user.uid}`, JSON.stringify(updated));
            localStorage.setItem(BOTTLES_CACHE_KEY, JSON.stringify(updated));
          } catch {}
          return updated;
        });

        setIsFormOpen(false);
        setEditingBottle(undefined);
        setShowSuccessToast(true);
        setTimeout(() => setShowSuccessToast(false), 4000);

        const bottleRef = doc(db, 'bottles', editingBottle.id);
        await updateDoc(bottleRef, {
          ...data,
          lastUpdated: Date.now(),
          userId: user.uid
        });
      } else {
        const bottleId = Math.random().toString(36).substr(2, 9);
        const newBottle: WineBottle = {
          ...data,
          id: bottleId,
          dateAdded: Date.now(),
          userId: user.uid
        };

        setFirestoreBottles(prev => {
          const updated = [newBottle, ...prev];
          try {
            localStorage.setItem(`${USER_BOTTLES_KEY_PREFIX}${user.uid}`, JSON.stringify(updated));
            localStorage.setItem(BOTTLES_CACHE_KEY, JSON.stringify(updated));
          } catch {}
          return updated;
        });

        setIsFormOpen(false);
        setEditingBottle(undefined);
        setShowSuccessToast(true);
        setTimeout(() => setShowSuccessToast(false), 4000);

        const bottleRef = doc(db, 'bottles', bottleId);
        await setDoc(bottleRef, newBottle);
      }
    } catch (error) {
      console.warn("Background wine persistence note (local state preserved):", error);
    }
  };

  const handleCreateOrUpdateGrape = async (data: Omit<GrapeVariety, 'id' | 'dateAdded' | 'userId'>) => {
    if (!user) {
      if (editingGrape) {
        setGuestGrapes(prev => {
          const updated = prev.map(g => g.id === editingGrape.id ? { ...g, ...data } : g);
          try { localStorage.setItem('bottle_diary_guest_grapes', JSON.stringify(updated)); } catch {}
          return updated;
        });
      } else {
        const newGrape: GrapeVariety = {
          ...data,
          id: 'guest-grape-' + Math.random().toString(36).substr(2, 9),
          dateAdded: Date.now(),
          userId: 'guest'
        };
        setGuestGrapes(prev => {
          const updated = [newGrape, ...prev];
          try { localStorage.setItem('bottle_diary_guest_grapes', JSON.stringify(updated)); } catch {}
          return updated;
        });
      }
      setIsGrapeFormOpen(false);
      setEditingGrape(undefined);
      return;
    }

    try {
      if (editingGrape) {
        setFirestoreGrapes(prev => {
          const updated = prev.map(g => g.id === editingGrape.id ? { ...g, ...data } : g);
          try {
            localStorage.setItem(`${USER_GRAPES_KEY_PREFIX}${user.uid}`, JSON.stringify(updated));
            localStorage.setItem(GRAPES_CACHE_KEY, JSON.stringify(updated));
          } catch {}
          return updated;
        });
        setIsGrapeFormOpen(false);
        setEditingGrape(undefined);

        const grapeRef = doc(db, 'grapes', editingGrape.id);
        await updateDoc(grapeRef, { ...data, userId: user.uid });
      } else {
        const grapeId = Math.random().toString(36).substr(2, 9);
        const newGrape: GrapeVariety = {
          ...data,
          id: grapeId,
          dateAdded: Date.now(),
          userId: user.uid
        };
        setFirestoreGrapes(prev => {
          const updated = [newGrape, ...prev];
          try {
            localStorage.setItem(`${USER_GRAPES_KEY_PREFIX}${user.uid}`, JSON.stringify(updated));
            localStorage.setItem(GRAPES_CACHE_KEY, JSON.stringify(updated));
          } catch {}
          return updated;
        });
        setIsGrapeFormOpen(false);
        setEditingGrape(undefined);

        const grapeRef = doc(db, 'grapes', grapeId);
        await setDoc(grapeRef, newGrape);
      }
    } catch (error) {
      console.warn("Background grape persistence note (local state preserved):", error);
    }
  };

  const handleDeleteBottle = (id: string) => {
    setItemToDelete({ id, type: 'bottle' });
  };

  const handleDeleteGrape = (id: string) => {
    setItemToDelete({ id, type: 'grape' });
  };

  const confirmDelete = async () => {
    if (!itemToDelete) return;
    const { id, type } = itemToDelete;
    
    if (!user) {
      if (type === 'bottle') {
        setGuestBottles(prev => {
          const updated = prev.filter(b => b.id !== id);
          try {
            localStorage.setItem('bottle_diary_guest_bottles', JSON.stringify(updated));
            localStorage.setItem(BOTTLES_CACHE_KEY, JSON.stringify(updated));
          } catch {}
          return updated;
        });
      } else {
        setGuestGrapes(prev => {
          const updated = prev.filter(g => g.id !== id);
          try {
            localStorage.setItem('bottle_diary_guest_grapes', JSON.stringify(updated));
            localStorage.setItem(GRAPES_CACHE_KEY, JSON.stringify(updated));
          } catch {}
          return updated;
        });
      }
      setItemToDelete(null);
      return;
    }

    if (type === 'bottle') {
      setFirestoreBottles(prev => {
        const updated = prev.filter(b => b.id !== id);
        try {
          localStorage.setItem(`${USER_BOTTLES_KEY_PREFIX}${user.uid}`, JSON.stringify(updated));
          localStorage.setItem(BOTTLES_CACHE_KEY, JSON.stringify(updated));
        } catch {}
        return updated;
      });
    } else {
      setFirestoreGrapes(prev => {
        const updated = prev.filter(g => g.id !== id);
        try {
          localStorage.setItem(`${USER_GRAPES_KEY_PREFIX}${user.uid}`, JSON.stringify(updated));
          localStorage.setItem(GRAPES_CACHE_KEY, JSON.stringify(updated));
        } catch {}
        return updated;
      });
    }
    setItemToDelete(null);
    
    try {
      await deleteDoc(doc(db, type === 'bottle' ? 'bottles' : 'grapes', id));
    } catch (error) {
      console.warn("Background deletion note (local state preserved):", error);
    }
  };

  const handleImportBackup = (importedData: { bottles?: WineBottle[]; grapes?: GrapeVariety[] }) => {
    if (importedData.bottles && importedData.bottles.length > 0) {
      if (!user) {
        setGuestBottles(prev => {
          const existingIds = new Set(prev.map(b => b.id));
          const newOnes = importedData.bottles!.filter(b => !existingIds.has(b.id));
          const updated = [...newOnes, ...prev];
          try {
            localStorage.setItem(GUEST_BOTTLES_KEY, JSON.stringify(updated));
            localStorage.setItem(BOTTLES_CACHE_KEY, JSON.stringify(updated));
          } catch {}
          return updated;
        });
      } else {
        setFirestoreBottles(prev => {
          const existingIds = new Set(prev.map(b => b.id));
          const newOnes = importedData.bottles!.filter(b => !existingIds.has(b.id));
          const updated = [...newOnes, ...prev];
          try {
            localStorage.setItem(`${USER_BOTTLES_KEY_PREFIX}${user.uid}`, JSON.stringify(updated));
            localStorage.setItem(BOTTLES_CACHE_KEY, JSON.stringify(updated));
          } catch {}
          return updated;
        });
      }
    }

    if (importedData.grapes && importedData.grapes.length > 0) {
      if (!user) {
        setGuestGrapes(prev => {
          const existingIds = new Set(prev.map(g => g.id));
          const newOnes = importedData.grapes!.filter(g => !existingIds.has(g.id));
          const updated = [...newOnes, ...prev];
          try {
            localStorage.setItem(GUEST_GRAPES_KEY, JSON.stringify(updated));
            localStorage.setItem(GRAPES_CACHE_KEY, JSON.stringify(updated));
          } catch {}
          return updated;
        });
      } else {
        setFirestoreGrapes(prev => {
          const existingIds = new Set(prev.map(g => g.id));
          const newOnes = importedData.grapes!.filter(g => !existingIds.has(g.id));
          const updated = [...newOnes, ...prev];
          try {
            localStorage.setItem(`${USER_GRAPES_KEY_PREFIX}${user.uid}`, JSON.stringify(updated));
            localStorage.setItem(GRAPES_CACHE_KEY, JSON.stringify(updated));
          } catch {}
          return updated;
        });
      }
    }
  };

  const wineTypes: WineType[] = ['Red', 'White', 'Rosé', 'Sparkling', 'Natural Red', 'Natural White', 'Pet Nat', 'Orange', 'Sato', 'Sake'];

  const filteredBottles = bottles
    .filter(b => {
      const matchesSearch = b.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            b.producer.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            (b.region || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                            (b.country || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                            (b.grape || []).some(g => g.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesType = activeFilter === 'All' || b.type === activeFilter;
      
      const price = b.price || 0;
      const matchesPrice = price >= priceRange.min && price <= priceRange.max;
      
      const dateAdded = b.dateAdded;
      const startDate = dateRange.start ? new Date(dateRange.start).getTime() : 0;
      const endDate = dateRange.end ? new Date(dateRange.end).getTime() + 86399999 : Infinity; // End of the day
      const matchesDate = dateAdded >= startDate && dateAdded <= endDate;

      const matchesGrapes = selectedGrapes.length === 0 || 
                            (b.grape || []).some(g => selectedGrapes.includes(g));

      const matchesCountries = selectedCountries.length === 0 || 
                               selectedCountries.includes(b.country);

      return matchesSearch && matchesType && matchesPrice && matchesDate && matchesGrapes && matchesCountries;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'newest': return b.dateAdded - a.dateAdded;
        case 'year': 
          if (a.year === 'NV' && b.year === 'NV') return 0;
          if (a.year === 'NV') return 1;
          if (b.year === 'NV') return -1;
          return parseInt(b.year) - parseInt(a.year);
        case 'name': return a.name.localeCompare(b.name);
        default: return 0;
      }
    });

  const stats = {
    total: bottles.length,
    topCountry: bottles.length > 0 ? Object.entries(
      bottles.reduce((acc: Record<string, number>, b) => {
        if (!b.country) return acc;
        acc[b.country] = (acc[b.country] || 0) + 1;
        return acc;
      }, {})
    ).sort((a: [string, number], b: [string, number]) => b[1] - a[1])[0]?.[0] || 'Unknown' : 'None'
  };

  const typeData = Object.entries(
    bottles.reduce((acc: Record<string, number>, b) => {
      acc[b.type] = (acc[b.type] || 0) + 1;
      return acc;
    }, {})
  ).map(([name, value]) => ({ name, value }));

  const regionData = Object.entries(
    bottles.reduce((acc: Record<string, number>, b) => {
      const region = b.region || 'Unknown';
      acc[region] = (acc[region] || 0) + 1;
      return acc;
    }, {})
  )
    .sort((a, b) => (b[1] as number) - (a[1] as number))
    .slice(0, 10)
    .map(([name, value]) => ({ name, value }));

  const cellarGrowthData = useMemo(() => {
    const sortedBottles = [...bottles].sort((a, b) => a.dateAdded - b.dateAdded);
    const growth: any[] = [];
    let cumulative = 0;

    sortedBottles.forEach(b => {
      const date = new Date(b.dateAdded);
      const monthYear = `${date.toLocaleString('default', { month: 'short' })} ${date.getFullYear()}`;
      cumulative += 1;
      
      const existing = growth.find(item => item.name === monthYear);
      if (existing) {
        existing.count = cumulative;
      } else {
        growth.push({ name: monthYear, count: cumulative });
      }
    });

    return growth;
  }, [bottles]);

  const priceDistributionData = useMemo(() => {
    const ranges = [
      { name: '< ฿500', min: 0, max: 499, value: 0 },
      { name: '฿500-1k', min: 500, max: 999, value: 0 },
      { name: '฿1k-2k', min: 1000, max: 1999, value: 0 },
      { name: '฿2k-5k', min: 2000, max: 4999, value: 0 },
      { name: '฿5k+', min: 5000, max: Infinity, value: 0 },
    ];

    bottles.forEach(b => {
      const price = b.price || 0;
      const range = ranges.find(r => price >= r.min && price <= r.max);
      if (range) range.value += 1;
    });

    return ranges;
  }, [bottles]);

  const grapeGeographyData = useMemo(() => {
    const countries: Record<string, { regionMap: Record<string, Set<string>>; grapes: Set<string> }> = {};
    
    grapes.forEach(g => {
      const locations = Array.isArray(g.locations) ? g.locations : [];
      
      locations.forEach(loc => {
        const parts = loc.split('/').map(p => p.trim());
        let country = 'Unknown';
        let region = '';

        if (parts.length >= 2) {
          country = parts[1];
          region = parts[0];
        } else if (parts.length === 1 && parts[0]) {
          country = parts[0];
          region = 'General';
        }

        if (country) {
          if (!countries[country]) {
            countries[country] = { regionMap: {}, grapes: new Set() };
          }
          
          if (region) {
            if (!countries[country].regionMap[region]) {
              countries[country].regionMap[region] = new Set();
            }
            countries[country].regionMap[region].add(g.name);
          }
          if (g.name) countries[country].grapes.add(g.name);
        }
      });
    });

    return Object.entries(countries).map(([name, data]) => ({
      name,
      total: Object.keys(data.regionMap).length,
      regionMap: Object.entries(data.regionMap).map(([regionName, grapeSet]) => ({
        name: regionName,
        grapes: Array.from(grapeSet)
      })).sort((a, b) => a.name.localeCompare(b.name)),
      grapes: Array.from(data.grapes).sort()
    })).sort((a, b) => b.total - a.total);
  }, [grapes]);

  const grapeTypeData = useMemo(() => {
    const counts: Record<string, number> = { Red: 0, White: 0 };
    (grapes || []).forEach(g => {
      const gType = g?.type === 'White' ? 'White' : 'Red';
      counts[gType] = (counts[gType] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([name, value]) => ({ name, value }))
      .filter(item => item.value > 0);
  }, [grapes]);

  const COLORS = ['#8F1D2C', '#D4B44A', '#E08C9D', '#5FA8AC', '#D97828', '#4F8A64', '#5C5696', '#DF6B4E'];

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-[#191919] text-white p-3 text-xs">
          <p className="text-[10px] uppercase tracking-[0.12em] text-[#E08C9D] font-bold mb-1">
            {label || payload[0].payload.name}
          </p>
          {payload.map((entry: any, index: number) => (
            <p key={index} className="flex items-center justify-between gap-4 font-mono tabular-nums">
              <span className="text-[#D1CCC2] font-sans">{entry.name}:</span>
              <span className="font-bold text-white">
                {entry.name === 'price' ? `฿${entry.value.toLocaleString()}` : entry.value}
              </span>
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="min-h-screen bg-white text-[#191919] font-sans flex flex-col relative">
      {/* Strict 3-Zone Wine Folly Top Header */}
      <TopHeader
        user={user}
        currentView={view === 'explore' && exploreTab === 'grapes' ? 'grapes' : view}
        onNavigate={(nextView) => {
          if (nextView === 'grapes') {
            setView('explore');
            setExploreTab('grapes');
          } else if (nextView === 'explore') {
            setView('explore');
            setExploreTab('map');
          } else {
            setView(nextView);
          }
        }}
        onAddWine={() => {
          setEditingBottle(undefined);
          setIsFormOpen(true);
        }}
        onOpenMenu={() => setIsNavDrawerOpen(true)}
      />

      {/* Slide-out Navigation Drawer */}
      <NavigationDrawer
        isOpen={isNavDrawerOpen}
        onClose={() => setIsNavDrawerOpen(false)}
        user={user}
        onLogin={handleLogin}
        onLogout={logout}
        onNavigate={(v) => {
          if (v === 'grapes') {
            setView('explore');
            setExploreTab('grapes');
          } else if (v === 'tutor') {
            setView('explore');
            setExploreTab('tutor');
          } else if (v === 'stats') {
            setView('profile');
          } else if (v === 'explore') {
            setView('explore');
            setExploreTab('map');
          } else {
            setView(v as any);
          }
        }}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 md:px-8 py-6 md:py-10 pb-24 md:pb-14 relative">
        {/* Firestore Quota Exceeded Notification Banner */}
        <AnimatePresence>
          {quotaExceeded && !isQuotaDismissed && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="mb-6 p-4 bg-[#FAF6E8] border border-[#E8DCAC] text-[#191919] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
            >
              <div>
                <h4 className="text-xs font-bold uppercase tracking-[0.1em] text-[#7F6618]">
                  Offline Local Cache Active
                </h4>
                <p className="text-xs text-[#6B6560] mt-0.5 leading-relaxed">
                  Daily cloud read quota reached. Your collection remains accessible from local storage until quota resets.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href="https://console.firebase.google.com/project/gen-lang-client-0599289351/firestore/databases/ai-studio-2da4c897-3845-4771-94e8-24391e141580/data?openUpgradeDialog=true"
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 bg-[#191919] hover:bg-[#C11D38] text-white text-[11px] font-bold uppercase tracking-[0.08em] rounded-[2px] transition-colors"
                >
                  Upgrade
                </a>
                <button
                  type="button"
                  onClick={() => setIsQuotaDismissed(true)}
                  className="px-2.5 py-1.5 text-[#6B6560] hover:text-[#191919] text-xs font-bold uppercase tracking-wider cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Quiet Guest Mode Notice */}
        {!user && (
          <div className="mb-8 px-5 py-4 bg-[#F8F6F2] border border-[#E5E2DC] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#C11D38]">
                Preview Mode
              </p>
              <p className="text-sm text-[#191919] mt-0.5">
                Browsing curated sample bottles. Sign in with Google to sync your private collection.
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogin}
              className="shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#191919] hover:bg-[#C11D38] text-white text-xs font-bold uppercase tracking-[0.08em] rounded-[2px] transition-colors cursor-pointer"
            >
              <LogIn size={14} />
              <span>Sign in with Google</span>
            </button>
          </div>
        )}

        <AnimatePresence mode="wait">
          {authLoading && bottles.length === 0 ? (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="min-h-[55vh] flex flex-col items-center justify-center gap-4"
            >
              <div className="w-10 h-10 border-2 border-[#E5E2DC] border-t-[#C11D38] rounded-full animate-spin" />
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#6B6560]">
                Loading collection...
              </p>
            </motion.div>
          ) : view === 'home' ? (
            <motion.div
              key="home"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="space-y-12"
            >
              {/* Wine Folly Editorial Hero Spread */}
              <section className="grid grid-cols-1 lg:grid-cols-12 border border-[#E5E2DC] bg-white overflow-hidden">
                <div className="lg:col-span-5 bg-[#F8F6F2] lg:border-r border-b lg:border-b-0 border-[#E5E2DC] relative min-h-[280px] sm:min-h-[360px] lg:min-h-[440px] flex items-center justify-center overflow-hidden">
                  {wineOfTheDay?.imageUrl ? (
                    <img
                      src={wineOfTheDay.imageUrl}
                      alt={wineOfTheDay.name}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <img
                      src="/src/assets/images/wine_editorial_hero_1798297499654.jpg"
                      alt="Minimalist wine bottle and glass on alabaster surface"
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  )}
                </div>

                <div className="lg:col-span-7 p-6 sm:p-10 md:p-12 flex flex-col justify-between gap-8">
                  <div className="space-y-4">
                    <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#C11D38]">
                      {wineOfTheDay
                        ? `Featured Guide · ${wineOfTheDay.type}${wineOfTheDay.year ? ` · ${wineOfTheDay.year}` : ''}`
                        : 'Personal Wine Guide'}
                    </p>
                    <h1 className="text-3xl sm:text-4xl md:text-5xl font-serif font-bold text-[#191919] leading-[1.08] tracking-tight">
                      {wineOfTheDay ? wineOfTheDay.name : 'Your Cellar, Visualized'}
                    </h1>
                    <p className="text-sm sm:text-base text-[#6B6560] leading-relaxed max-w-xl">
                      {wineOfTheDay
                        ? wineOfTheDay.tastingSummary ||
                          wineOfTheDay.tastingNotes ||
                          [wineOfTheDay.producer, wineOfTheDay.region, wineOfTheDay.country].filter(Boolean).join(' · ')
                        : 'Catalog bottles, explore grape structure, map global wine regions, and capture tasting impressions in a clean visual guide.'}
                    </p>
                  </div>

                  {wineOfTheDay && (
                    <div className="max-w-md pt-4 border-t border-[#E5E2DC]">
                      <TasteProfileMeters
                        metrics={deriveWineProfile(wineOfTheDay)}
                        color={WINE_TYPE_CONFIG[wineOfTheDay.type]?.hex || '#8F1D2C'}
                        compact
                        showAxisLabels={false}
                      />
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-4 pt-2">
                    <button
                      type="button"
                      onClick={() => (wineOfTheDay ? setView('wine-of-the-day') : setView('cellar'))}
                      className="px-6 py-3 bg-[#C11D38] hover:bg-[#9E162D] text-white text-xs font-bold uppercase tracking-[0.1em] rounded-[2px] inline-flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <span>{wineOfTheDay ? 'Open Full Guide' : 'Browse My Wines'}</span>
                      <ArrowRight size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingBottle(undefined);
                        setIsFormOpen(true);
                      }}
                      className="px-6 py-3 bg-white hover:bg-[#F8F6F2] text-[#191919] border border-[#E5E2DC] hover:border-[#191919] text-xs font-bold uppercase tracking-[0.1em] rounded-[2px] transition-colors cursor-pointer"
                    >
                      + Log New Bottle
                    </button>
                  </div>
                </div>
              </section>

              {/* 4-Column Hairline Stats Strip */}
              <DashboardGrid
                bottleCount={bottles.length}
                regionCount={distinctRegionsCount}
                grapeCount={availableGrapes.length}
                favoriteCount={favoritesCount}
                isLoading={isDataLoading}
                onSelectCategory={(category) => {
                  if (category === 'cellar' || (category as any) === 'bottles') {
                    setView('cellar');
                  } else if (category === 'regions') {
                    setView('explore');
                    setExploreTab('map');
                  } else if (category === 'grapes') {
                    setView('explore');
                    setExploreTab('grapes');
                  } else if (category === 'favorites') {
                    setView('cellar');
                    setPriceRange({ min: 2000, max: 100000 });
                  }
                }}
              />

              {/* Iconic Wine Folly "Explore by Style" Color Swatch Band */}
              <section className="space-y-5">
                <div className="flex items-end justify-between border-b border-[#191919] pb-3 gap-4">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#C11D38] mb-1">
                      Style Spectrum
                    </p>
                    <h2 className="text-2xl md:text-3xl font-serif font-bold text-[#191919]">
                      Browse by Wine Style
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveFilter('All');
                      setView('cellar');
                    }}
                    className="text-xs font-bold uppercase tracking-[0.1em] text-[#191919] hover:text-[#C11D38] transition-colors cursor-pointer whitespace-nowrap pb-1"
                  >
                    View All →
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-2.5">
                  {WINE_TYPES.map((type) => {
                    const cfg = WINE_TYPE_CONFIG[type] || WINE_TYPE_CONFIG['Red'];
                    const count = bottles.filter(b => b.type === type).length;
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => {
                          setActiveFilter(type);
                          setView('cellar');
                        }}
                        className="group border border-[#E5E2DC] hover:border-[#191919] bg-white text-left transition-colors cursor-pointer flex flex-col"
                      >
                        <div
                          className="h-12 w-full"
                          style={{ backgroundColor: cfg.hex }}
                          aria-hidden="true"
                        />
                        <div className="p-2.5 space-y-0.5">
                          <p className="text-[11px] font-bold text-[#191919] leading-tight truncate group-hover:text-[#C11D38] transition-colors">
                            {type}
                          </p>
                          <p className="text-[10px] font-mono text-[#6B6560] tabular-nums">
                            {count}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Recently Added Shelf */}
              <RecentlyAddedCarousel
                bottles={bottles}
                onSelectBottle={(bottle) => setSelectedBottleForDetail(bottle)}
                onViewAll={() => setView('cellar')}
                typeConfigMap={WINE_TYPE_CONFIG}
                isLoading={isDataLoading}
              />
            </motion.div>
          ) : view === 'wine-of-the-day' ? (
            <motion.div
              key="wine-of-the-day"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="space-y-8"
            >
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#191919] pb-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#C11D38] mb-1">
                    Daily Feature
                  </p>
                  <h2 className="text-3xl md:text-4xl font-serif font-bold text-[#191919] tracking-tight">
                    Wine of the Day
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setView('home')}
                  className="self-start sm:self-auto px-4 py-2 bg-white hover:bg-[#F8F6F2] text-[#191919] border border-[#E5E2DC] hover:border-[#191919] rounded-[2px] text-xs font-bold uppercase tracking-[0.1em] transition-colors cursor-pointer"
                >
                  ← Back Home
                </button>
              </div>

              {!wineOfTheDay && isDataLoading ? (
                <div className="h-96 bg-[#F8F6F2] border border-[#E5E2DC] animate-pulse" />
              ) : !wineOfTheDay ? (
                <div className="py-20 bg-[#F8F6F2] border border-[#E5E2DC] flex flex-col items-center justify-center text-center p-8 space-y-4">
                  <Wine size={40} className="text-[#C8C2B8]" strokeWidth={1.2} />
                  <h3 className="font-serif font-bold text-2xl text-[#191919]">No Bottles Yet</h3>
                  <p className="text-sm text-[#6B6560] max-w-md">
                    Add your first bottle to unlock daily featured tasting guides.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingBottle(undefined);
                      setIsFormOpen(true);
                    }}
                    className="px-6 py-3 bg-[#C11D38] hover:bg-[#9E162D] text-white text-xs font-bold uppercase tracking-[0.1em] rounded-[2px] cursor-pointer"
                  >
                    + Add Wine
                  </button>
                </div>
              ) : (
                <div className="border border-[#E5E2DC] bg-white overflow-hidden">
                  <div
                    className="h-[5px] w-full"
                    style={{ backgroundColor: WINE_TYPE_CONFIG[wineOfTheDay.type]?.hex || '#8F1D2C' }}
                  />
                  <div className="grid grid-cols-1 lg:grid-cols-12">
                    <div className="lg:col-span-5 bg-[#F8F6F2] lg:border-r border-b lg:border-b-0 border-[#E5E2DC] p-8 flex flex-col gap-6">
                      <div className="aspect-[3/4] bg-white border border-[#E5E2DC] flex items-center justify-center p-6">
                        {wineOfTheDay.imageUrl ? (
                          <img
                            src={wineOfTheDay.imageUrl}
                            alt={wineOfTheDay.name}
                            className="max-h-full max-w-full object-contain"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <Wine size={56} className="text-[#C8C2B8]" strokeWidth={1.1} />
                        )}
                      </div>

                      <dl className="divide-y divide-[#E5E2DC] border-y border-[#E5E2DC] text-xs">
                        {[
                          { label: 'Producer', value: wineOfTheDay.producer || '—' },
                          { label: 'Vintage', value: wineOfTheDay.year || 'NV' },
                          { label: 'Region', value: wineOfTheDay.region || '—' },
                          { label: 'Country', value: wineOfTheDay.country || '—' },
                          { label: 'Grapes', value: wineOfTheDay.grape?.join(', ') || '—' },
                          ...(wineOfTheDay.abv ? [{ label: 'ABV', value: wineOfTheDay.abv }] : []),
                          ...(wineOfTheDay.price ? [{ label: 'Price', value: `฿${wineOfTheDay.price.toLocaleString()}` }] : []),
                        ].map((row) => (
                          <div key={row.label} className="py-2.5 flex items-baseline justify-between gap-4">
                            <dt className="font-bold uppercase tracking-[0.1em] text-[#6B6560]">{row.label}</dt>
                            <dd className="text-right font-semibold text-[#191919] tabular-nums">{row.value}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>

                    <div className="lg:col-span-7 p-6 sm:p-10 space-y-7">
                      <div className="border-b border-[#191919] pb-5 space-y-2">
                        <p
                          className="text-[11px] font-bold uppercase tracking-[0.14em]"
                          style={{ color: WINE_TYPE_CONFIG[wineOfTheDay.type]?.hex || '#8F1D2C' }}
                        >
                          {wineOfTheDay.type}{wineOfTheDay.year ? ` · ${wineOfTheDay.year}` : ''}
                        </p>
                        <h3 className="text-3xl sm:text-4xl font-serif font-bold text-[#191919] leading-tight">
                          {wineOfTheDay.name}
                        </h3>
                        <p className="text-sm text-[#6B6560]">
                          {[wineOfTheDay.producer, wineOfTheDay.region, wineOfTheDay.country].filter(Boolean).join(' · ')}
                        </p>
                      </div>

                      <TasteProfileMeters
                        metrics={deriveWineProfile(wineOfTheDay)}
                        color={WINE_TYPE_CONFIG[wineOfTheDay.type]?.hex || '#8F1D2C'}
                        title="Taste Profile"
                      />

                      {(wineOfTheDay.tastingSummary || wineOfTheDay.tastingNotes) && (
                        <div className="py-5 border-y border-[#E5E2DC] space-y-2">
                          <h4 className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#191919]">
                            Tasting Summary
                          </h4>
                          <p className="font-serif italic text-lg text-[#191919] leading-relaxed">
                            “{wineOfTheDay.tastingSummary || wineOfTheDay.tastingNotes}”
                          </p>
                        </div>
                      )}

                      {(wineOfTheDay.winemaking || wineOfTheDay.winemakingPhilosophy) && (
                        <div className="space-y-1.5">
                          <h4 className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#6B6560]">
                            Winemaking Philosophy
                          </h4>
                          <p className="text-sm text-[#191919] leading-relaxed">
                            {wineOfTheDay.winemaking || wineOfTheDay.winemakingPhilosophy}
                          </p>
                        </div>
                      )}

                      {wineOfTheDay.viticulture && (
                        <div className="space-y-1.5 pt-4 border-t border-[#E5E2DC]">
                          <h4 className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#6B6560]">
                            Viticulture &amp; Vineyard
                          </h4>
                          <p className="text-sm text-[#191919] leading-relaxed">{wineOfTheDay.viticulture}</p>
                        </div>
                      )}

                      {Array.isArray(wineOfTheDay.foodPairing) && wineOfTheDay.foodPairing.length > 0 && (
                        <div className="pt-4 border-t border-[#E5E2DC] space-y-1.5">
                          <h4 className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#6B6560]">
                            Food Pairings
                          </h4>
                          <p className="text-sm font-medium text-[#191919]">
                            {wineOfTheDay.foodPairing.join(' · ')}
                          </p>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setEditingBottle(wineOfTheDay);
                          setIsFormOpen(true);
                        }}
                        className="px-6 py-3 bg-[#C11D38] hover:bg-[#9E162D] text-white text-xs font-bold uppercase tracking-[0.1em] rounded-[2px] transition-colors cursor-pointer"
                      >
                        Edit Entry
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          ) : view === 'cellar' ? (
            <motion.div
              key="cellar"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="space-y-6"
            >
              {/* Page Title & Toolbar */}
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-5 border-b border-[#191919]">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#C11D38] mb-1 tabular-nums">
                    Cellar Index · {filteredBottles.length} of {bottles.length} Bottles
                  </p>
                  <h1 className="text-3xl md:text-4xl font-serif font-bold text-[#191919] tracking-tight">
                    My Wines
                  </h1>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1 max-w-2xl">
                  <div className="relative flex-1">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B6560]" size={15} />
                    <input
                      type="text"
                      placeholder="Search wine name, producer, region, grape..."
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      className="w-full bg-white border border-[#E5E2DC] pl-10 pr-8 py-2.5 text-sm outline-none rounded-[2px] text-[#191919] placeholder:text-[#6B6560]/70 focus:border-[#191919] transition-colors"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B6560] hover:text-[#191919] cursor-pointer"
                        aria-label="Clear search"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setIsFilterExpanded(!isFilterExpanded)}
                      className={`h-10 px-3.5 border rounded-[2px] text-[11px] font-bold uppercase tracking-[0.08em] inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                        isFilterExpanded
                          ? 'bg-[#191919] text-white border-[#191919]'
                          : 'bg-white text-[#191919] border-[#E5E2DC] hover:border-[#191919]'
                      }`}
                    >
                      <Filter size={14} />
                      <span className="hidden sm:inline">Filters</span>
                    </button>

                    <div className="flex items-center border border-[#E5E2DC] divide-x divide-[#E5E2DC] bg-white">
                      <button
                        type="button"
                        onClick={() => setViewMode('grid')}
                        title="Grid View"
                        aria-label="Grid View"
                        className={`h-10 px-3 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] transition-colors cursor-pointer ${
                          viewMode === 'grid' ? 'bg-[#191919] text-white' : 'text-[#6B6560] hover:text-[#191919]'
                        }`}
                      >
                        <Grid2X2 size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode('list')}
                        title="List View"
                        aria-label="List View"
                        className={`h-10 px-3 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] transition-colors cursor-pointer ${
                          viewMode === 'list' ? 'bg-[#191919] text-white' : 'text-[#6B6560] hover:text-[#191919]'
                        }`}
                      >
                        <List size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Expandable Detailed Filters */}
              <AnimatePresence>
                {isFilterExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="p-5 bg-[#F8F6F2] border border-[#E5E2DC] space-y-4 overflow-hidden"
                  >
                    <div className="flex items-center justify-between border-b border-[#E5E2DC] pb-2">
                      <h4 className="text-[11px] font-bold text-[#191919] uppercase tracking-[0.12em]">
                        Refine Cellar
                      </h4>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveFilter('All');
                          setPriceRange({ min: 0, max: 100000 });
                          setDateRange({ start: '', end: '' });
                          setSelectedGrapes([]);
                          setSelectedCountries([]);
                          setSearchQuery('');
                        }}
                        className="text-[11px] text-[#C11D38] font-bold uppercase tracking-[0.08em] hover:underline cursor-pointer"
                      >
                        Reset All
                      </button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                      <div className="space-y-1.5">
                        <label className="text-[10px] uppercase font-bold tracking-[0.1em] text-[#6B6560]">Price Range (฿)</label>
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="number"
                            placeholder="Min"
                            value={priceRange.min}
                            onChange={(e) => setPriceRange({ ...priceRange, min: parseInt(e.target.value) || 0 })}
                            className="w-full bg-white border border-[#E5E2DC] rounded-[2px] p-2 text-xs font-mono text-[#191919]"
                          />
                          <input
                            type="number"
                            placeholder="Max"
                            value={priceRange.max}
                            onChange={(e) => setPriceRange({ ...priceRange, max: parseInt(e.target.value) || 100000 })}
                            className="w-full bg-white border border-[#E5E2DC] rounded-[2px] p-2 text-xs font-mono text-[#191919]"
                          />
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] uppercase font-bold tracking-[0.1em] text-[#6B6560]">Date Added</label>
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="date"
                            value={dateRange.start}
                            onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
                            className="w-full bg-white border border-[#E5E2DC] rounded-[2px] p-2 text-[11px] text-[#191919]"
                          />
                          <input
                            type="date"
                            value={dateRange.end}
                            onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
                            className="w-full bg-white border border-[#E5E2DC] rounded-[2px] p-2 text-[11px] text-[#191919]"
                          />
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] uppercase font-bold tracking-[0.1em] text-[#6B6560]">Varieties</label>
                        <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto custom-scrollbar">
                          {availableGrapes.slice(0, 10).map((g) => (
                            <button
                              key={g}
                              type="button"
                              onClick={() =>
                                setSelectedGrapes(
                                  selectedGrapes.includes(g) ? selectedGrapes.filter(x => x !== g) : [...selectedGrapes, g]
                                )
                              }
                              className={`text-[10px] uppercase px-2 py-1 rounded-[2px] border font-bold cursor-pointer ${
                                selectedGrapes.includes(g)
                                  ? 'bg-[#191919] text-white border-[#191919]'
                                  : 'bg-white text-[#191919] border-[#E5E2DC]'
                              }`}
                            >
                              {g}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] uppercase font-bold tracking-[0.1em] text-[#6B6560]">Country</label>
                        <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto custom-scrollbar">
                          {availableCountries.map((c) => (
                            <button
                              key={c}
                              type="button"
                              onClick={() =>
                                setSelectedCountries(
                                  selectedCountries.includes(c)
                                    ? selectedCountries.filter(x => x !== c)
                                    : [...selectedCountries, c]
                                )
                              }
                              className={`text-[10px] uppercase px-2 py-1 rounded-[2px] border font-bold cursor-pointer ${
                                selectedCountries.includes(c)
                                  ? 'bg-[#191919] text-white border-[#191919]'
                                  : 'bg-white text-[#191919] border-[#E5E2DC]'
                              }`}
                            >
                              {c}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Wine Style Underline Filter Tabs */}
              <div className="flex items-center gap-5 overflow-x-auto border-b border-[#E5E2DC] scroll-hide">
                <button
                  type="button"
                  onClick={() => setActiveFilter('All')}
                  className={`py-2.5 text-xs font-bold uppercase tracking-[0.08em] whitespace-nowrap border-b-2 transition-colors cursor-pointer shrink-0 ${
                    activeFilter === 'All'
                      ? 'text-[#191919] border-[#C11D38]'
                      : 'text-[#6B6560] border-transparent hover:text-[#191919]'
                  }`}
                >
                  All <span className="font-mono font-normal tabular-nums ml-1">{bottles.length}</span>
                </button>

                {WINE_TYPES.map(type => {
                  const count = bottles.filter(b => b.type === type).length;
                  const cfg = WINE_TYPE_CONFIG[type] || WINE_TYPE_CONFIG['Red'];
                  const isSelected = activeFilter === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setActiveFilter(type)}
                      className={`py-2.5 text-xs font-bold uppercase tracking-[0.08em] whitespace-nowrap border-b-2 transition-colors cursor-pointer shrink-0 inline-flex items-center gap-1.5 ${
                        isSelected
                          ? 'text-[#191919]'
                          : 'text-[#6B6560] border-transparent hover:text-[#191919]'
                      }`}
                      style={isSelected ? { borderBottomColor: cfg.hex } : undefined}
                    >
                      <span className="w-2 h-2 shrink-0" style={{ backgroundColor: cfg.hex }} />
                      <span>{type}</span>
                      <span className="font-mono font-normal tabular-nums">{count}</span>
                    </button>
                  );
                })}
              </div>

              {/* Grid or List View */}
              {viewMode === 'grid' ? (
                isDataLoading && filteredBottles.length === 0 ? (
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
                    {Array.from({ length: 8 }).map((_, idx) => (
                      <div key={`sk-g-${idx}`} className="bg-white border border-[#E5E2DC] animate-pulse">
                        <div className="h-[3px] bg-[#E5E2DC]" />
                        <div className="aspect-[3/4] bg-[#F8F6F2]" />
                        <div className="p-4 space-y-2.5">
                          <div className="h-2.5 bg-[#EAE6DF] w-1/3" />
                          <div className="h-4 bg-[#EAE6DF] w-4/5" />
                          <div className="h-3 bg-[#F2EFE9] w-1/2" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
                      {filteredBottles.map(bottle => (
                        <WineGridCard
                          key={bottle.id}
                          bottle={bottle}
                          onSelect={(b) => setSelectedBottleForDetail(b)}
                          onEdit={(b) => {
                            setEditingBottle(b);
                            setIsFormOpen(true);
                          }}
                          onDelete={handleDeleteBottle}
                        />
                      ))}
                    </div>

                    {filteredBottles.length === 0 && (
                      <div className="py-20 bg-[#F8F6F2] border border-[#E5E2DC] flex flex-col items-center text-center space-y-3 p-8">
                        <Search size={28} className="text-[#C8C2B8]" />
                        <p className="font-serif text-2xl text-[#191919] font-bold">No bottles match</p>
                        <p className="text-sm text-[#6B6560]">Try adjusting your search or style filter.</p>
                      </div>
                    )}
                  </>
                )
              ) : (
                <motion.div
                  variants={containerVariants}
                  initial="hidden"
                  animate="visible"
                  className="flex flex-col gap-3"
                >
                  {isDataLoading && filteredBottles.length === 0 ? (
                    Array.from({ length: 4 }).map((_, idx) => (
                      <div key={`sk-l-${idx}`} className="h-24 bg-[#F8F6F2] border border-[#E5E2DC] animate-pulse" />
                    ))
                  ) : (
                    <>
                      <AnimatePresence mode="popLayout">
                        {filteredBottles.map(bottle => (
                          <WineCard
                            key={bottle.id}
                            bottle={bottle}
                            onEdit={(b) => {
                              setEditingBottle(b);
                              setIsFormOpen(true);
                            }}
                            onDelete={handleDeleteBottle}
                          />
                        ))}
                      </AnimatePresence>

                      {filteredBottles.length === 0 && (
                        <div className="py-20 bg-[#F8F6F2] border border-[#E5E2DC] flex flex-col items-center text-center space-y-3 p-8">
                          <Search size={28} className="text-[#C8C2B8]" />
                          <p className="font-serif text-2xl text-[#191919] font-bold">No bottles match</p>
                          <p className="text-sm text-[#6B6560]">Try adjusting your search or style filter.</p>
                        </div>
                      )}
                    </>
                  )}
                </motion.div>
              )}
            </motion.div>
          ) : (view === 'explore' || view === 'grapes' || view === 'tutor') ? (
            <ExploreView
              activeSubTab={exploreTab}
              onSubTabChange={(tab) => setExploreTab(tab)}
              bottles={bottles}
              grapes={grapes}
              filteredGrapes={filteredGrapes}
              grapeSearchQuery={searchQuery}
              onGrapeSearchChange={setSearchQuery}
              sortByGrapes={sortByGrapes}
              onSortByGrapesChange={setSortByGrapes}
              selectedGrapesForComparison={selectedGrapesForComparison}
              onToggleCompareGrape={handleToggleCompare}
              onSelectBottle={(b) => setSelectedBottleForDetail(b)}
              onOpenSommelierChat={() => setIsSommelierOpen(true)}
              onOpenAddGrape={() => {
                setEditingGrape(undefined);
                setIsGrapeFormOpen(true);
              }}
              onEditGrape={(g) => {
                setEditingGrape(g);
                setIsGrapeFormOpen(true);
              }}
              onDeleteGrape={(id) => handleDeleteGrape(id)}
              renderGrapeCard={(grape) => (
                <GrapeCard
                  key={grape.id}
                  grape={grape}
                  onSelect={(g) => setSelectedGrapeForDetail(g)}
                  onEdit={(g) => {
                    setEditingGrape(g);
                    setIsGrapeFormOpen(true);
                  }}
                  onDelete={handleDeleteGrape}
                  isComparing={selectedGrapesForComparison.includes(grape.id)}
                  onToggleCompare={handleToggleCompare}
                />
              )}
              quizQuestion={quizQuestion}
              isQuizLoading={isQuizLoading}
              quizError={quizError}
              quizScore={quizScore}
              totalQuizAnswered={totalQuizAnswered}
              selectedAnswer={selectedAnswer}
              isAnswerRevealed={isAnswerRevealed}
              onSelectAnswer={(option) => {
                setSelectedAnswer(option);
                setIsAnswerRevealed(true);
                setTotalQuizAnswered(prev => prev + 1);
                if (quizQuestion && option === quizQuestion.correctAnswer) {
                  setQuizScore(prev => prev + 1);
                }
              }}
              onFetchNewQuiz={fetchNewQuizQuestion}
            />
          ) : (
            <ProfileView
              user={user}
              bottles={bottles}
              grapes={grapes}
              typeData={typeData}
              regionData={regionData}
              cellarGrowthData={cellarGrowthData}
              topVarietals={topVarietals}
              customTooltip={CustomTooltip}
              colors={COLORS}
              onLogin={handleLogin}
              onLogout={logout}
              onImportBackup={handleImportBackup}
            />
          )}
        </AnimatePresence>
      </main>

      {/* Comparison Bar */}
      <AnimatePresence>
        {selectedGrapesForComparison.length > 0 && (view === 'grapes' || view === 'explore') && (
          <motion.div
            initial={{ y: 100 }}
            animate={{ y: 0 }}
            exit={{ y: 100 }}
            className="fixed bottom-20 md:bottom-8 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-2xl"
          >
            <div className="p-4 bg-[#191919] text-white flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-[0.12em] font-bold text-[#E08C9D]">
                  {selectedGrapesForComparison.length} Selected for Comparison
                </p>
                <p className="text-xs text-white truncate mt-0.5 font-serif">
                  {comparedGrapes.map(g => g.name).join(' · ')}
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setSelectedGrapesForComparison([])}
                  className="text-[11px] uppercase tracking-[0.08em] font-bold text-[#D1CCC2] hover:text-white cursor-pointer"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={() => setIsComparingGrapes(true)}
                  disabled={selectedGrapesForComparison.length < 2}
                  className="bg-[#C11D38] hover:bg-[#9E162D] disabled:opacity-40 text-white px-4 py-2 text-[11px] uppercase tracking-[0.08em] font-bold rounded-[2px] transition-colors cursor-pointer whitespace-nowrap"
                >
                  {selectedGrapesForComparison.length < 2
                    ? `Pick ${2 - selectedGrapesForComparison.length} more`
                    : 'Compare'}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Comparison Modal */}
      <AnimatePresence>
        {isComparingGrapes && (
          <GrapeComparisonView 
            grapes={comparedGrapes} 
            onClose={() => setIsComparingGrapes(false)} 
          />
        )}
      </AnimatePresence>

      {/* Side Sheet Form */}
      <AnimatePresence>
        {isFormOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsFormOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[90] pointer-events-auto"
            />
            <WineForm
              bottle={editingBottle}
              grapes={grapes}
              onClose={() => setIsFormOpen(false)}
              onSave={handleCreateOrUpdate}
            />
          </>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isGrapeFormOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsGrapeFormOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 pointer-events-auto"
            />
            <GrapeForm
              grape={editingGrape}
              onClose={() => setIsGrapeFormOpen(false)}
              onSave={handleCreateOrUpdateGrape}
            />
          </>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {itemToDelete && (
          <ConfirmationModal
            title={`Confirm Deletion`}
            message={`Are you sure you want to remove this ${itemToDelete.type}? This action cannot be undone.`}
            onConfirm={confirmDelete}
            onClose={() => setItemToDelete(null)}
            confirmText="Delete"
          />
        )}
      </AnimatePresence>

      {/* Wine Detail Inspection Modal for Grid View (and quick views) */}
      <WineDetailModal
        bottle={selectedBottleForDetail}
        isOpen={!!selectedBottleForDetail}
        onClose={() => setSelectedBottleForDetail(null)}
        onEdit={(bottle) => {
          setSelectedBottleForDetail(null);
          setEditingBottle(bottle);
          setIsFormOpen(true);
        }}
        onDelete={(id) => {
          setSelectedBottleForDetail(null);
          handleDeleteBottle(id);
        }}
      />

      {/* Grape Sensory Dossier Inspection Modal */}
      <GrapeDetailModal
        grape={selectedGrapeForDetail}
        isOpen={!!selectedGrapeForDetail}
        onClose={() => setSelectedGrapeForDetail(null)}
        onEdit={(grape) => {
          setSelectedGrapeForDetail(null);
          setEditingGrape(grape);
          setIsGrapeFormOpen(true);
        }}
      />

      {/* AI Sommelier Cellar Assistant Modal */}
      <SommelierAssistantModal
        isOpen={isSommelierOpen}
        onClose={() => setIsSommelierOpen(false)}
        bottles={bottles}
        onSelectBottle={(bottle) => {
          setIsSommelierOpen(false);
          setSelectedBottleForDetail(bottle);
        }}
      />

      <footer className="border-t border-[#E5E2DC] bg-white mt-auto pb-20 md:pb-0">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#6B6560]">
          <div className="flex items-center gap-2">
            <span className="w-2 h-4 bg-[#C11D38]" aria-hidden="true" />
            <span className="font-serif font-bold text-[#191919]">Bottle Diary</span>
          </div>
          <p className="text-[11px] uppercase tracking-[0.12em]">
            Personal Wine Guide &amp; Tasting Archive
          </p>
        </div>
      </footer>

      {/* Floating 5-Item Bottom Navigation Bar */}
      <BottomNavBar
        currentTab={
          view === 'home'
            ? 'home'
            : view === 'cellar'
            ? 'cellar'
            : view === 'explore' || view === 'tutor' || view === 'grapes'
            ? 'explore'
            : 'profile'
        }
        onSelectTab={(tab) => {
          setView(tab as any);
        }}
        onAddNewWine={() => {
          setEditingBottle(undefined);
          setIsFormOpen(true);
        }}
        onOpenAddModal={() => {
          setEditingBottle(undefined);
          setIsFormOpen(true);
        }}
        wineCount={bottles.length}
        totalBottles={bottles.length}
      />

      {/* Success Toast Notification */}
      <AnimatePresence>
        {showSuccessToast && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="fixed bottom-20 md:bottom-8 left-1/2 -translate-x-1/2 z-[100] px-4 w-full max-w-sm"
          >
            <div className="bg-[#191919] text-white px-4 py-3.5 flex items-center gap-3">
              <Check size={16} className="text-[#4F8A64] shrink-0" />
              <p className="text-xs font-bold uppercase tracking-[0.08em] flex-1">
                Saved to Bottle Diary
              </p>
              <button
                type="button"
                onClick={() => setShowSuccessToast(false)}
                className="text-[#D1CCC2] hover:text-white cursor-pointer"
                aria-label="Dismiss"
              >
                <X size={15} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
