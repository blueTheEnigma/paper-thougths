"use client";

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';

export default function BookstoreShowcaseSection({ bookstoreList, stagger, glideUp }) {
  return (
    <section className="py-24 px-6 md:px-8 bg-[#FBF7EE] border-b border-[#20070e]/10 relative">
      <motion.div
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: '-60px' }}
        variants={stagger}
        className="max-w-7xl mx-auto space-y-16"
      >
        <div className="text-center space-y-3 max-w-2xl mx-auto">
          <span className="text-[#c96a42] uppercase tracking-[0.25em] font-mono font-bold text-xs block">
            Curated Physical Catalog · Zero PDFs
          </span>
          <h2 className="text-3xl md:text-5xl font-display text-[#20070e] font-bold tracking-tight">
            The Bookstore
          </h2>
          <p className="text-sm md:text-base text-[#120308]/75 font-serif leading-relaxed">
            Every book on our shelf is an authentic physical volume. Hand-delivered across Zaria, Kaduna, and Abuja.
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8">
          {bookstoreList.map((book) => (
            <motion.div
              key={book.id}
              variants={glideUp}
              className="flex"
              style={{ perspective: '1200px', WebkitPerspective: '1200px' }}
            >
              <Link
                href="/bookstore"
                className="group flex flex-col justify-between w-full transition-transform duration-300"
                style={{ transformStyle: 'preserve-3d', WebkitTransformStyle: 'preserve-3d' }}
              >
                <div className="space-y-4 w-full">
                  <div className="aspect-[2/3] w-full rounded-xl overflow-hidden shadow-lg border border-[#20070e]/10 bg-white relative group-hover:shadow-2xl transition-all duration-500 group-hover:-translate-y-1.5">
                    <img
                      src={book.imageUrl || 'https://placehold.co/400x600?text=No+Cover'}
                      alt={book.title}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                    <div className="absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/35 via-white/10 to-transparent pointer-events-none" />
                    <div className="absolute inset-0 bg-[#20070e]/25 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                      <span className="bg-[#FBF7EE] text-[#20070e] text-[10px] font-mono font-bold uppercase tracking-wider px-3.5 py-1.5 rounded-full shadow-md">
                        View Hardcopy
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-[#c96a42] uppercase tracking-wider block">
                      {book.genre || 'Hardcopy'}
                    </span>
                    <h4 className="font-display font-bold text-[#20070e] leading-snug line-clamp-1 group-hover:text-[#c96a42] transition-colors">
                      {book.title}
                    </h4>
                    <p className="text-xs text-[#120308]/65 truncate font-serif italic">by {book.author}</p>
                    <div className="pt-1 flex items-baseline justify-between border-t border-[#20070e]/10">
                      <span className="font-mono font-bold text-[#20070e] text-sm">
                        ₦{parseInt(book.price || 0, 10).toLocaleString()}
                      </span>
                      <span className="text-[10px] text-[#120308]/50 uppercase tracking-widest font-mono">
                        In Stock
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>

        <div className="text-center pt-2">
          <Link
            href="/bookstore"
            className="bg-[#20070e] hover:bg-[#120308] text-[#FBF7EE] px-8 py-3.5 uppercase tracking-widest text-xs font-bold transition-all shadow-md rounded-xl inline-flex items-center gap-3 hover:-translate-y-0.5 active:scale-95"
          >
            <span>Explore All Hardcopies in Catalog</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      </motion.div>
    </section>
  );
}
