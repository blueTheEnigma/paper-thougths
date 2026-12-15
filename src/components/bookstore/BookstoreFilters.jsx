"use client";

import { Search } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export function BookstoreLoadingOverlay({ visible, quote }) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="bookstore-loader"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.5 } }}
          className="fixed top-0 left-0 w-screen h-screen bg-[#FFF5EC] z-[9999] flex flex-col items-center justify-center p-6 text-center"
        >
          <div className="flex flex-col items-center max-w-md gap-5">
            <div className="relative w-24 h-24 flex items-center justify-center">
              <div className="absolute inset-0 bg-accent/5 rounded-full blur-lg animate-pulse" />
              <svg
                className="w-20 h-20 animate-spin text-burgundy relative z-10 overflow-visible"
                viewBox="0 0 100 100"
                fill="none"
                stroke="currentColor"
                strokeWidth="3.5"
                strokeLinecap="round"
                style={{ animationDuration: '6s' }}
              >
                <circle cx="50" cy="50" r="10" />
                <circle cx="50" cy="50" r="4" fill="currentColor" />
                <circle cx="50" cy="50" r="30" strokeWidth="2.5" />
                <circle cx="50" cy="50" r="20" strokeWidth="1.2" strokeDasharray="4 2" />
                <line x1="50" y1="10" x2="50" y2="90" />
                <line x1="10" y1="50" x2="90" y2="50" />
                <line x1="22" y1="22" x2="78" y2="78" />
                <line x1="22" y1="78" x2="78" y2="22" />
                <line x1="50" y1="20" x2="50" y2="2" strokeWidth="5" />
                <line x1="50" y1="80" x2="50" y2="98" strokeWidth="5" />
                <line x1="20" y1="50" x2="2" y2="50" strokeWidth="5" />
                <line x1="80" y1="50" x2="98" y2="50" strokeWidth="5" />
                <line x1="29" y1="29" x2="16" y2="16" strokeWidth="5" />
                <line x1="71" y1="71" x2="84" y2="84" strokeWidth="5" />
                <line x1="29" y1="71" x2="16" y2="84" strokeWidth="5" />
                <line x1="71" y1="29" x2="84" y2="16" strokeWidth="5" />
              </svg>
            </div>
            <div className="space-y-3">
              <h4 className="text-[10px] sm:text-xs font-bold uppercase tracking-[0.25em] text-ink/40">
                Preparing the Library
              </h4>
              <p className="text-xs sm:text-sm text-burgundy font-quote italic leading-relaxed px-6">
                {quote}
              </p>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function BookstoreFilters({
  search,
  setSearch,
  genres = [],
  activeGenre,
  setActiveGenre,
  showSoldOut,
  setShowSoldOut,
  showMobileFilters,
  setShowMobileFilters,
}) {
  return (
    <>
      {/* Desktop Filters Sidebar */}
      <div className="hidden lg:flex w-[250px] flex-shrink-0 flex-col gap-6 sticky top-20 z-40">
        <div className="relative w-full">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-ink/40" size={18} />
          <input
            type="text"
            placeholder="Search titles or authors..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-transparent border-none border-b border-ink/20 py-3 pl-12 pr-4 text-ink focus:outline-none focus:border-ink transition-colors"
          />
        </div>

        <div className="flex flex-col gap-1 w-full">
          <h3 className="text-xs font-bold text-ink/40 uppercase tracking-widest mb-3 border-b border-sage/30 pb-2">
            Categories
          </h3>
          {genres.map((g) => (
            <button
              key={g.name}
              onClick={() => setActiveGenre(g.name)}
              className={`text-left px-3 py-2 rounded-lg text-sm font-bold transition-all duration-200 w-full flex justify-between items-center ${
                activeGenre === g.name
                  ? 'bg-burgundy text-cream shadow-md'
                  : 'bg-transparent text-ink/70 hover:bg-sage/20 hover:text-ink'
              }`}
            >
              <span>{g.name}</span> <span className="opacity-50 text-xs">{g.count}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between w-full pt-6 border-t border-sage/20 mt-4">
          <span className="text-sm font-bold text-ink/70">Show Sold Out</span>
          <button
            onClick={() => setShowSoldOut(!showSoldOut)}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-300 focus:outline-none ${
              showSoldOut ? 'bg-burgundy' : 'bg-sage/80'
            }`}
            aria-label="Toggle sold out books"
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform duration-300 ${
                showSoldOut ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Mobile Sticky Filter Control Bar */}
      <div className="lg:hidden w-full sticky top-[72px] sm:top-20 z-40 bg-cream/95 backdrop-blur-xl p-3.5 rounded-2xl shadow-lg border border-sage/40 flex flex-col gap-3">
        <div className="flex gap-2 items-center w-full">
          <div className="relative flex-1">
            <Search
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/40"
              size={16}
            />
            <input
              type="text"
              placeholder="Search books..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-cream border border-sage/30 rounded-full py-2.5 pl-10 pr-4 text-xs text-ink focus:outline-none focus:border-accent transition-colors"
            />
          </div>

          <button
            onClick={() => setShowMobileFilters(!showMobileFilters)}
            className={`flex items-center gap-1.5 px-4 py-2.5 rounded-full border text-xs font-bold transition-all ${
              showMobileFilters || activeGenre !== 'All' || showSoldOut
                ? 'bg-burgundy border-burgundy text-cream'
                : 'bg-cream border-sage/30 text-ink/75 hover:bg-sage/10'
            }`}
          >
            <span>Filter</span>
            {(activeGenre !== 'All' || showSoldOut) && (
              <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
            )}
          </button>
        </div>

        <AnimatePresence>
          {showMobileFilters && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden flex flex-col gap-4 pt-3.5 border-t border-sage/20"
            >
              <div className="flex flex-col gap-1.5">
                <span className="text-[10px] font-bold text-ink/45 uppercase tracking-widest pl-1">
                  Genre
                </span>
                <div className="relative w-full">
                  <select
                    value={activeGenre}
                    onChange={(e) => setActiveGenre(e.target.value)}
                    className="w-full bg-cream border border-sage/30 focus:border-accent transition-colors rounded-xl py-2.5 px-3.5 text-xs text-ink font-bold appearance-none cursor-pointer"
                  >
                    {genres.map((g) => (
                      <option key={g.name} value={g.name}>
                        {g.name} ({g.count})
                      </option>
                    ))}
                  </select>
                  <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-ink/50 text-[10px]">
                    ▼
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between w-full pt-1.5">
                <span className="text-xs font-bold text-ink/70 pl-1">Show Sold Out</span>
                <button
                  onClick={() => setShowSoldOut(!showSoldOut)}
                  className={`relative inline-flex h-5.5 w-10 items-center rounded-full transition-colors duration-300 focus:outline-none ${
                    showSoldOut ? 'bg-burgundy' : 'bg-sage/80'
                  }`}
                  aria-label="Toggle sold out books"
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform duration-300 ${
                      showSoldOut ? 'translate-x-5' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
