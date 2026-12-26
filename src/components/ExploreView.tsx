import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Globe, FlaskConical, Sparkles, Search, Plus, Check, X, ArrowRight } from 'lucide-react';
import { WineBottle, GrapeVariety, QuizQuestion } from '../types';
import { WorldMap } from './WorldMap';

interface ExploreViewProps {
  activeSubTab: 'map' | 'grapes' | 'tutor';
  onSubTabChange: (tab: 'map' | 'grapes' | 'tutor') => void;
  bottles: WineBottle[];
  grapes: GrapeVariety[];
  filteredGrapes: GrapeVariety[];
  grapeSearchQuery: string;
  onGrapeSearchChange: (q: string) => void;
  sortByGrapes: 'name' | 'type' | 'newest';
  onSortByGrapesChange: (s: 'name' | 'type' | 'newest') => void;
  selectedGrapesForComparison: string[];
  onToggleCompareGrape: (id: string) => void;
  onOpenAddGrape: () => void;
  onEditGrape: (grape: GrapeVariety) => void;
  onDeleteGrape: (id: string, name: string) => void;
  renderGrapeCard: (grape: GrapeVariety) => React.ReactNode;
  // Tutor
  quizQuestion: QuizQuestion | null;
  isQuizLoading: boolean;
  quizError: string | null;
  quizScore: number;
  totalQuizAnswered: number;
  selectedAnswer: string | null;
  isAnswerRevealed: boolean;
  onSelectAnswer: (option: string) => void;
  onFetchNewQuiz: () => void;
  onSelectBottle?: (bottle: WineBottle) => void;
  onOpenSommelierChat?: () => void;
}

export const ExploreView: React.FC<ExploreViewProps> = ({
  activeSubTab,
  onSubTabChange,
  bottles,
  grapes,
  filteredGrapes,
  grapeSearchQuery,
  onGrapeSearchChange,
  sortByGrapes,
  onSortByGrapesChange,
  onOpenAddGrape,
  renderGrapeCard,
  quizQuestion,
  isQuizLoading,
  quizError,
  quizScore,
  totalQuizAnswered,
  selectedAnswer,
  isAnswerRevealed,
  onSelectAnswer,
  onFetchNewQuiz,
  onSelectBottle,
  onOpenSommelierChat,
}) => {
  const [grapeTypeFilter, setGrapeTypeFilter] = React.useState<'ALL' | 'Red' | 'White'>('ALL');

  const redGrapesCount = React.useMemo(() => grapes.filter(g => g.type === 'Red').length, [grapes]);
  const whiteGrapesCount = React.useMemo(() => grapes.filter(g => g.type === 'White').length, [grapes]);
  const totalGrapesCount = grapes.length;

  const displayedGrapes = React.useMemo(() => {
    return filteredGrapes.filter(g => {
      if (grapeTypeFilter === 'Red') return g.type === 'Red';
      if (grapeTypeFilter === 'White') return g.type === 'White';
      return true;
    });
  }, [filteredGrapes, grapeTypeFilter]);

  const tabs = [
    { id: 'map' as const, label: 'World Map', icon: Globe },
    { id: 'grapes' as const, label: 'Grape Guides', icon: FlaskConical },
    { id: 'tutor' as const, label: 'AI Wine Tutor', icon: Sparkles },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15, ease: 'easeOut' }}
      className="space-y-8"
    >
      {/* Editorial Hero Banner */}
      <section className="grid grid-cols-1 lg:grid-cols-12 border border-[#E5E2DC] bg-[#F8F6F2] overflow-hidden">
        <div className="lg:col-span-6 p-6 sm:p-8 md:p-10 flex flex-col justify-center space-y-3">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#C11D38]">
            Wine Discovery &amp; Guides
          </p>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-serif font-bold text-[#191919] tracking-tight leading-[1.08]">
            Explore by Region, Grape &amp; Taste
          </h1>
          <p className="text-sm text-[#6B6560] max-w-md leading-relaxed">
            Browse your cellar on a global atlas, compare structural grape profiles, or sharpen your palate with the AI Wine Tutor.
          </p>
        </div>
        <div className="lg:col-span-6 relative min-h-[200px] sm:min-h-[240px] lg:min-h-[260px] bg-[#EFECE6] overflow-hidden">
          <img
            src="/src/assets/images/wine_spectrum_flatlay_1798297498047.jpg"
            alt="Overhead spectrum of red, white, rosé, and orange wines in crystal glasses"
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
        </div>
      </section>

      {/* Underline Sub-Navigation Tabs */}
      <div className="flex items-center gap-6 sm:gap-8 border-b border-[#E5E2DC] overflow-x-auto scroll-hide">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSubTabChange(tab.id)}
              className={`relative py-3.5 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.1em] whitespace-nowrap transition-colors cursor-pointer ${
                isActive ? 'text-[#191919]' : 'text-[#6B6560] hover:text-[#191919]'
              }`}
            >
              <Icon size={15} strokeWidth={isActive ? 2.2 : 1.7} className={isActive ? 'text-[#C11D38]' : ''} />
              <span>{tab.label}</span>
              {isActive && (
                <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#C11D38]" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>

      {/* SubTab 1: World Map */}
      {activeSubTab === 'map' && (
        <WorldMap bottles={bottles} onSelectBottle={onSelectBottle} />
      )}

      {/* SubTab 2: Grape Varieties Encyclopedia */}
      {activeSubTab === 'grapes' && (
        <div className="space-y-6">
          {/* Clean Filter & Toolbar Row */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#E5E2DC]">
            {/* Type Filter Tabs */}
            <div className="flex items-center gap-6 overflow-x-auto scroll-hide">
              {[
                { id: 'ALL' as const, label: 'All Varieties', count: totalGrapesCount, color: '#191919' },
                { id: 'Red' as const, label: 'Red Grapes', count: redGrapesCount, color: '#8F1D2C' },
                { id: 'White' as const, label: 'White Grapes', count: whiteGrapesCount, color: '#C4A23E' },
              ].map((item) => {
                const isActive = grapeTypeFilter === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setGrapeTypeFilter(item.id)}
                    className={`flex items-center gap-2 py-1 text-xs font-bold uppercase tracking-[0.1em] whitespace-nowrap cursor-pointer border-b-2 transition-colors ${
                      isActive
                        ? 'text-[#191919] border-[#C11D38]'
                        : 'text-[#6B6560] border-transparent hover:text-[#191919]'
                    }`}
                  >
                    {item.id !== 'ALL' && (
                      <span
                        className="w-2.5 h-2.5 rounded-[1px] shrink-0"
                        style={{ backgroundColor: item.color }}
                        aria-hidden="true"
                      />
                    )}
                    <span>{item.label}</span>
                    <span className="font-mono text-[11px] font-medium text-[#6B6560] tabular-nums">
                      {item.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Search, Sort & Add */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="relative flex-1 sm:w-64">
                <Search
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6B6560]"
                />
                <input
                  type="text"
                  placeholder="Search grapes, regions, aromas..."
                  value={grapeSearchQuery}
                  onChange={(e) => onGrapeSearchChange(e.target.value)}
                  className="w-full bg-white border border-[#E5E2DC] pl-9 pr-3 py-2 text-xs text-[#191919] placeholder:text-[#6B6560]/70 focus:outline-none focus:border-[#191919] rounded-[2px] transition-colors"
                />
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <div className="flex items-center border border-[#E5E2DC] bg-white rounded-[2px] divide-x divide-[#E5E2DC]">
                  {(['newest', 'name', 'type'] as const).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => onSortByGrapesChange(opt)}
                      className={`px-3 py-2 text-[11px] font-bold uppercase tracking-[0.08em] transition-colors cursor-pointer ${
                        sortByGrapes === opt
                          ? 'bg-[#191919] text-white'
                          : 'text-[#6B6560] hover:text-[#191919]'
                      }`}
                    >
                      {opt === 'newest' ? 'Recent' : opt === 'type' ? 'Color' : 'A–Z'}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={onOpenAddGrape}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#C11D38] hover:bg-[#9E162D] text-white text-[11px] font-bold uppercase tracking-[0.08em] rounded-[2px] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Plus size={14} strokeWidth={2.5} />
                  <span>Add Grape</span>
                </button>
              </div>
            </div>
          </div>

          {/* Grapes Poster Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {displayedGrapes.map((grape) => (
              <React.Fragment key={grape.id}>
                {renderGrapeCard(grape)}
              </React.Fragment>
            ))}

            {displayedGrapes.length === 0 && (
              <div className="col-span-full py-16 bg-[#F8F6F2] border border-[#E5E2DC] flex flex-col items-center justify-center text-center p-8">
                <FlaskConical size={32} className="text-[#C8C2B8] mb-3" strokeWidth={1.3} />
                <h4 className="font-serif text-xl font-bold text-[#191919]">No Grape Guides Found</h4>
                <p className="text-sm text-[#6B6560] mt-1 max-w-sm">
                  {grapeTypeFilter !== 'ALL'
                    ? `No ${grapeTypeFilter.toLowerCase()} grape varieties match your current search.`
                    : 'Adjust your search or add a new grape variety guide.'}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SubTab 3: AI Wine Tutor & Cellar Assistant */}
      {activeSubTab === 'tutor' && (
        <div className="space-y-8 max-w-4xl mx-auto">
          {/* Sommelier Consultation Band */}
          <div className="p-6 sm:p-8 bg-[#191919] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#E08C9D]">
                Private Cellar Consultation · {bottles.length} Bottles Indexed
              </p>
              <h3 className="text-2xl sm:text-3xl font-serif font-bold text-white tracking-tight">
                AI Sommelier Assistant
              </h3>
              <p className="text-sm text-[#D1CCC2] leading-relaxed">
                Ask for dinner pairings, serving order, or which bottle in your cellar is ready to open tonight.
              </p>
            </div>

            <button
              type="button"
              onClick={onOpenSommelierChat}
              className="shrink-0 px-6 py-3 bg-[#C11D38] hover:bg-[#9E162D] text-white font-bold text-xs tracking-[0.1em] uppercase rounded-[2px] transition-colors cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <span>Ask Sommelier</span>
              <ArrowRight size={14} />
            </button>
          </div>

          {/* Quiz Header */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#191919] pb-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#C11D38] mb-1">
                Palate Training
              </p>
              <h3 className="text-2xl sm:text-3xl font-serif font-bold text-[#191919]">
                Wine Knowledge Quiz
              </h3>
            </div>

            <div className="text-left sm:text-right">
              <p className="text-[10px] uppercase font-bold tracking-[0.12em] text-[#6B6560]">
                Current Score
              </p>
              <p className="text-2xl font-serif font-bold text-[#191919] tabular-nums">
                {totalQuizAnswered > 0 ? `${quizScore} / ${totalQuizAnswered}` : '0 / 0'}
              </p>
            </div>
          </div>

          {/* Quiz Surface */}
          <div className="p-6 sm:p-8 bg-white border border-[#E5E2DC]">
            <AnimatePresence mode="wait">
              {isQuizLoading ? (
                <motion.div
                  key="loading"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="py-16 flex flex-col items-center justify-center space-y-4"
                >
                  <div className="w-10 h-10 border-2 border-[#E5E2DC] border-t-[#C11D38] rounded-full animate-spin" />
                  <p className="text-xs uppercase tracking-[0.12em] text-[#6B6560] font-bold">
                    Preparing next question...
                  </p>
                </motion.div>
              ) : quizError ? (
                <motion.div
                  key="error"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="py-12 text-center space-y-4"
                >
                  <p className="text-[#C11D38] text-sm font-medium">{quizError}</p>
                  <button
                    type="button"
                    onClick={onFetchNewQuiz}
                    className="px-5 py-2.5 bg-[#C11D38] hover:bg-[#9E162D] text-white text-xs font-bold uppercase tracking-[0.1em] rounded-[2px] cursor-pointer"
                  >
                    Try Again
                  </button>
                </motion.div>
              ) : quizQuestion ? (
                <motion.div
                  key={quizQuestion.question}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="space-y-6"
                >
                  <div className="space-y-2">
                    <p className="text-[11px] font-mono uppercase font-semibold text-[#C11D38] tracking-[0.12em]">
                      Question {String(totalQuizAnswered + (isAnswerRevealed ? 0 : 1)).padStart(2, '0')}
                    </p>
                    <h4 className="text-xl sm:text-2xl font-serif font-bold text-[#191919] leading-snug">
                      {quizQuestion.question}
                    </h4>
                  </div>

                  <div className="divide-y divide-[#E5E2DC] border-y border-[#E5E2DC]">
                    {quizQuestion.options.map((option, idx) => {
                      const isSelected = selectedAnswer === option;
                      const isCorrect = option === quizQuestion.correctAnswer;

                      let rowClass = 'bg-white text-[#191919] hover:bg-[#F8F6F2]';
                      let icon = null;

                      if (isAnswerRevealed) {
                        if (isCorrect) {
                          rowClass = 'bg-[#EFF5F1] text-[#1E4A2F] font-bold';
                          icon = <Check size={16} className="text-[#316343] shrink-0" />;
                        } else if (isSelected) {
                          rowClass = 'bg-[#F8F1F2] text-[#8F1D2C] font-bold';
                          icon = <X size={16} className="text-[#C11D38] shrink-0" />;
                        } else {
                          rowClass = 'bg-white text-[#6B6560]/60';
                        }
                      }

                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={isAnswerRevealed}
                          onClick={() => onSelectAnswer(option)}
                          className={`w-full text-left px-4 py-4 text-sm flex items-center justify-between gap-4 transition-colors cursor-pointer ${rowClass}`}
                        >
                          <div className="flex items-baseline gap-4 min-w-0">
                            <span className="font-mono text-xs text-[#6B6560] shrink-0">
                              {String.fromCharCode(65 + idx)}.
                            </span>
                            <span>{option}</span>
                          </div>
                          {icon}
                        </button>
                      );
                    })}
                  </div>

                  {isAnswerRevealed && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="p-5 bg-[#F8F6F2] border border-[#E5E2DC] space-y-4"
                    >
                      <div className="space-y-1">
                        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#C11D38]">
                          Sommelier Explanation
                        </p>
                        <p className="text-sm text-[#191919] leading-relaxed">
                          {quizQuestion.explanation}
                        </p>
                      </div>
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={onFetchNewQuiz}
                          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#191919] hover:bg-[#C11D38] text-white text-xs font-bold uppercase tracking-[0.1em] rounded-[2px] transition-colors cursor-pointer"
                        >
                          <span>Next Question</span>
                          <ArrowRight size={14} />
                        </button>
                      </div>
                    </motion.div>
                  )}
                </motion.div>
              ) : (
                <div className="py-16 text-center space-y-4">
                  <p className="text-[#6B6560] text-sm">
                    Test your understanding of wine regions, grapes, and tasting structure.
                  </p>
                  <button
                    type="button"
                    onClick={onFetchNewQuiz}
                    className="px-6 py-3 bg-[#C11D38] hover:bg-[#9E162D] text-white text-xs font-bold uppercase tracking-[0.1em] rounded-[2px] transition-colors cursor-pointer"
                  >
                    Start Quiz
                  </button>
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>
      )}
    </motion.div>
  );
};
