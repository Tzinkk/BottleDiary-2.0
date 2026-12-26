import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Send, X, Loader2, Wine, Trash2, ChevronRight } from 'lucide-react';
import { WineBottle } from '../types';
import { askSommelierAssistant, ChatMessage } from '../services/aiService';

interface SommelierAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  bottles: WineBottle[];
  onSelectBottle?: (bottle: WineBottle) => void;
}

const QUICK_PROMPTS = [
  'What pairs best with roasted duck or steak tonight?',
  'Which crisp, high-acidity white should I open first?',
  'Suggest a pairing for handmade pasta from my cellar',
  'Which bottle is closest to peak maturity?',
];

export const SommelierAssistantModal: React.FC<SommelierAssistantModalProps> = ({
  isOpen,
  onClose,
  bottles,
  onSelectBottle,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome',
      role: 'assistant',
      content: `Good evening. I have indexed all ${bottles.length} bottles in your cellar.\n\nAsk for food pairings, tasting order recommendations, or help choosing a bottle for tonight.`,
      timestamp: Date.now(),
    },
  ]);

  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      setTimeout(scrollToBottom, 100);
    }
  }, [isOpen, messages]);

  const handleSendMessage = async (textToSend?: string) => {
    const query = (textToSend || input).trim();
    if (!query || isLoading) return;

    const userMsg: ChatMessage = {
      id: 'user-' + Date.now(),
      role: 'user',
      content: query,
      timestamp: Date.now(),
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);
    setError(null);

    try {
      const historyForAI = messages
        .filter(m => m.id !== 'welcome')
        .map(m => ({ role: m.role, content: m.content }));

      const response = await askSommelierAssistant(query, bottles, historyForAI);

      const assistantMsg: ChatMessage = {
        id: 'assistant-' + Date.now(),
        role: 'assistant',
        content: response.text,
        recommendedBottles: response.recommendedBottles,
        timestamp: Date.now(),
      };

      setMessages(prev => [...prev, assistantMsg]);
    } catch (err: any) {
      console.error('Sommelier AI Assistant Error:', err);
      setError(err?.message || 'Unable to review cellar right now. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearHistory = () => {
    setMessages([
      {
        id: 'welcome-' + Date.now(),
        role: 'assistant',
        content: `Conversation cleared. Ready to advise on your ${bottles.length} cellar bottles.`,
        timestamp: Date.now(),
      },
    ]);
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div
        onClick={onClose}
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#191919]/55"
      >
        <motion.div
          onClick={(e) => e.stopPropagation()}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 14 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          className="bg-white border border-[#E5E2DC] w-full max-w-2xl h-[86vh] max-h-[760px] flex flex-col overflow-hidden text-[#191919]"
        >
          {/* Header */}
          <div className="h-[4px] w-full bg-[#C11D38] shrink-0" />
          <div className="px-5 sm:px-6 py-4 bg-white border-b border-[#E5E2DC] flex items-center justify-between shrink-0">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#C11D38]">
                Private Consultation · {bottles.length} Bottles
              </p>
              <h3 className="text-xl font-serif font-bold text-[#191919]">
                AI Sommelier Assistant
              </h3>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleClearHistory}
                className="w-9 h-9 inline-flex items-center justify-center border border-[#E5E2DC] hover:border-[#191919] text-[#6B6560] hover:text-[#191919] rounded-[2px] transition-colors cursor-pointer"
                title="Clear conversation"
                aria-label="Clear conversation"
              >
                <Trash2 size={15} />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 inline-flex items-center justify-center border border-[#E5E2DC] hover:border-[#191919] text-[#191919] rounded-[2px] transition-colors cursor-pointer"
                title="Close"
                aria-label="Close sommelier assistant"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* Chat Body */}
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 bg-[#F8F6F2]">
            {messages.map((msg) => {
              const isAssistant = msg.role === 'assistant';
              const matchedBottles =
                isAssistant && msg.recommendedBottles && msg.recommendedBottles.length > 0
                  ? (msg.recommendedBottles
                      .map(name =>
                        bottles.find(
                          b =>
                            b.name.toLowerCase().includes(name.toLowerCase()) ||
                            name.toLowerCase().includes(b.name.toLowerCase())
                        )
                      )
                      .filter(Boolean) as WineBottle[])
                  : [];

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isAssistant ? 'items-start' : 'items-end'}`}
                >
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#6B6560] mb-1.5">
                    {isAssistant ? 'Sommelier' : 'You'}
                  </p>
                  <div
                    className={`max-w-[88%] p-4 text-sm leading-relaxed whitespace-pre-wrap ${
                      isAssistant
                        ? 'bg-white border border-[#E5E2DC] text-[#191919]'
                        : 'bg-[#191919] text-white'
                    }`}
                  >
                    {msg.content}
                  </div>

                  {matchedBottles.length > 0 && (
                    <div className="mt-3 w-full max-w-[88%] space-y-2">
                      <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#C11D38]">
                        Recommended From Your Cellar
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {matchedBottles.map(bottle => (
                          <button
                            key={bottle.id}
                            type="button"
                            onClick={() => {
                              onSelectBottle?.(bottle);
                              onClose();
                            }}
                            className="flex items-center gap-3 p-2.5 bg-white border border-[#E5E2DC] hover:border-[#191919] text-left transition-colors cursor-pointer group"
                          >
                            <div className="w-9 h-12 bg-[#F8F6F2] shrink-0 flex items-center justify-center p-1">
                              {bottle.imageUrl ? (
                                <img
                                  src={bottle.imageUrl}
                                  alt={bottle.name}
                                  className="w-full h-full object-contain"
                                  referrerPolicy="no-referrer"
                                />
                              ) : (
                                <Wine size={16} className="text-[#C8C2B8]" />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <h5 className="font-serif font-bold text-xs text-[#191919] truncate group-hover:text-[#C11D38]">
                                {bottle.name}
                              </h5>
                              <p className="text-[10px] text-[#6B6560] truncate">
                                {[bottle.year || 'NV', bottle.region, bottle.type].filter(Boolean).join(' · ')}
                              </p>
                            </div>
                            <ChevronRight size={14} className="text-[#6B6560] group-hover:text-[#C11D38]" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {isLoading && (
              <div className="flex items-center gap-2.5 text-xs text-[#6B6560] font-medium">
                <Loader2 size={14} className="animate-spin text-[#C11D38]" />
                <span>Reviewing your cellar inventory...</span>
              </div>
            )}

            {error && (
              <div className="p-3.5 bg-[#F8F1F2] border border-[#E5CCD0] text-xs text-[#8F1D2C] flex items-center justify-between gap-3">
                <span>{error}</span>
                <button
                  type="button"
                  onClick={() => handleSendMessage()}
                  className="font-bold uppercase tracking-wider underline cursor-pointer shrink-0"
                >
                  Retry
                </button>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Prompt Row */}
          {messages.length <= 2 && (
            <div className="px-5 py-2.5 bg-white border-t border-[#E5E2DC] overflow-x-auto scroll-hide shrink-0 flex items-center gap-4">
              {QUICK_PROMPTS.map((prompt, i) => (
                <button
                  key={i}
                  type="button"
                  disabled={isLoading}
                  onClick={() => handleSendMessage(prompt)}
                  className="text-xs whitespace-nowrap text-[#6B6560] hover:text-[#C11D38] font-medium transition-colors cursor-pointer disabled:opacity-50"
                >
                  “{prompt}”
                </button>
              ))}
            </div>
          )}

          {/* Input Footer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="p-4 bg-white border-t border-[#E5E2DC] shrink-0 flex items-center gap-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about food pairings, serving order, or what to open..."
              disabled={isLoading}
              className="flex-1 px-3.5 py-2.5 border border-[#E5E2DC] focus:border-[#191919] focus:outline-none text-sm bg-white rounded-[2px]"
            />
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              className="px-5 py-2.5 bg-[#C11D38] hover:bg-[#9E162D] text-white rounded-[2px] text-xs font-bold uppercase tracking-[0.08em] inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer transition-colors"
            >
              <span>Ask</span>
              <Send size={13} />
            </button>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
