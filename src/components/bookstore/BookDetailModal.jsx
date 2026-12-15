"use client";

import { createPortal } from 'react-dom';
import { X, ShoppingBag } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export const WHATSAPP_NUMBER = '2348109546849';

export function WhatsAppIcon({ size = 18, className = '' }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={className} fill="currentColor">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L0 24l6.335-1.662c1.746.953 3.71 1.455 5.703 1.456h.004c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}

export function RatingDots({ rating }) {
  const full = Math.floor(rating || 0);
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((i) => (
        <div
          key={i}
          className={`w-2 h-2 rounded-full ${i <= full ? 'bg-accent' : 'bg-sage/30'}`}
        />
      ))}
    </div>
  );
}

export function BookDetailModal({ mounted, selectedBook, onClose, onAddToBag }) {
  if (!mounted || typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {selectedBook && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-ink/60 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="relative w-full max-w-3xl bg-cream rounded-2xl shadow-2xl overflow-hidden flex flex-col md:flex-row z-10 max-h-[90vh]"
          >
            <button
              onClick={onClose}
              className="absolute top-4 right-4 bg-white/50 backdrop-blur rounded-full p-2 hover:bg-white transition-colors z-20"
              aria-label="Close book details"
            >
              <X size={20} className="text-ink" />
            </button>

            <div className="w-full h-56 md:h-auto md:w-2/5 object-cover bg-sage/10 border-b md:border-b-0 md:border-r border-sage/20 relative flex-shrink-0 flex items-center justify-center p-4">
              <img
                src={selectedBook.imageUrl || 'https://placehold.co/400x600?text=No+Cover'}
                alt={selectedBook.title}
                className="w-full h-full object-contain"
              />
            </div>

            <div className="p-6 md:p-8 md:w-3/5 overflow-y-auto">
              <div className="text-xs font-bold text-accent uppercase tracking-widest mb-2">
                {selectedBook.genre} <span className="text-ink/30 mx-2">|</span>{' '}
                <span className="font-mono text-ink/50">ID: {selectedBook.id}</span>
              </div>
              <h2 className="text-2xl md:text-3xl font-display text-burgundy mb-2 leading-tight">
                {selectedBook.title}
              </h2>
              <p className="text-md md:text-lg text-ink/60 mb-4">{selectedBook.author}</p>
              <div className="flex items-center gap-3 mb-6">
                <span className="text-xl md:text-2xl font-display font-bold text-ink">
                  ₦{parseInt(selectedBook.price, 10).toLocaleString()}
                </span>
                <div className="h-4 w-[1px] bg-sage/30" />
                <RatingDots rating={selectedBook.rating} />
              </div>

              <p className="text-ink mb-6 leading-relaxed bg-white p-4 rounded-xl shadow-sm border border-sage/10">
                {selectedBook.description ||
                  'A captivating read ready to be pulled off our shelves.'}
              </p>

              <div className="mb-6">
                <h4 className="font-quote italic text-sm text-accent mb-2">
                  &ldquo;Why we love this one&rdquo;
                </h4>
                <p className="text-xs text-ink/80 italic border-l-2 border-accent pl-3">
                  Honestly, {selectedBook.title} is exactly the kind of book that starts debates at
                  our townhalls. Dive in.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={() => onAddToBag(selectedBook)}
                  className={`flex-1 flex justify-center items-center gap-2 py-4 rounded-xl font-bold transition-all ${
                    selectedBook.status?.toUpperCase() === 'SOLD OUT'
                      ? 'bg-sage/20 text-ink/40 cursor-not-allowed'
                      : 'bg-burgundy text-cream hover:bg-ink shadow-lg shadow-burgundy/20'
                  }`}
                  disabled={selectedBook.status?.toUpperCase() === 'SOLD OUT'}
                >
                  <ShoppingBag size={18} />{' '}
                  {selectedBook.status?.toUpperCase() === 'SOLD OUT' ? 'Sold Out' : 'Add to Bag'}
                </button>
                <a
                  href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
                    `Hi Paper Thoughts! I'd like to buy *${selectedBook.title}* (#${selectedBook.id}). I'll pick it up at the Saturday Zaria Meeting.`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 flex justify-center items-center gap-2 bg-white text-ink border border-sage/30 py-4 rounded-xl font-bold hover:bg-sage/10 transition-colors"
                >
                  <WhatsAppIcon size={18} /> Buy Now
                </a>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}

export function OrderSuccessModal({ mounted, orderId, items = [], onClose }) {
  if (!mounted || typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {orderId && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-ink/75 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 30 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-md bg-[#FFF5EC] rounded-3xl p-8 border border-sage/20 shadow-2xl text-center z-10"
          >
            <div className="w-16 h-16 bg-green-50 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6 border border-green-200 shadow-inner">
              <ShoppingBag size={28} />
            </div>
            <h3 className="text-3xl font-display text-burgundy font-bold mb-2">
              Payment Successful!
            </h3>
            <p className="text-xs font-mono uppercase tracking-widest text-accent font-bold mb-4">
              Order ID: {orderId}
            </p>
            <p className="text-sm text-ink/75 leading-relaxed mb-6 font-serif">
              Thank you for paying it forward! Your books have been successfully purchased and
              logged in the Archive.
              <br />
              <br />
              We have set your books aside. You can pick them up at the next{' '}
              <strong>Saturday meeting in Zaria</strong>.
            </p>

            {items.length > 0 && (
              <a
                href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
                  `Hi! I just purchased the book(s): *${items
                    .map((i) => i.title)
                    .join(', ')}* (Order ID: *${orderId}*). Please verify the payment and list them for Saturday dispatch!`
                )}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-center gap-2 w-full bg-[#25D366] hover:bg-[#128C7E] text-white py-4 rounded-xl font-bold transition-all shadow-lg mb-3 active:scale-95 text-sm cursor-pointer"
              >
                <WhatsAppIcon size={18} /> Notify Dispatch
              </a>
            )}

            <button
              onClick={onClose}
              className="w-full bg-white hover:bg-sage/10 text-ink border border-sage/30 py-4 rounded-xl font-bold transition-all shadow-sm active:scale-95 cursor-pointer text-sm"
            >
              Return to Archive
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
