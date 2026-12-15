"use client";

import React, { useState } from 'react';
import { Download, Copy, Check, RotateCw, BookOpen, CheckCircle2 } from 'lucide-react';
import { DEFAULT_PROSE_NOTE } from '@/lib/anthologyDefaults';
import {
  formatAuthorBadge,
  formatLaureateMonth,
  buildLaureateWhatsAppBroadcast,
  buildLaureateInstagramCaption,
  exportLaureateCardPNG,
} from '@/lib/anthology/laureateCardExport';

export { formatAuthorBadge, exportLaureateCardPNG };

export default function ShareableLaureateCard({
  category = 'Short Story', // 'Short Story' or 'Poetry'
  rank = 1,
  title = "Untitled Manuscript",
  authorName = "Paper Thoughts Author",
  authorArchetype = null,
  chapterName = "Sanctuary",
  monthYear = "October 2026",
  editorCitation = DEFAULT_PROSE_NOTE,
  editorName = "Ufuoma Morgan",
  averageRating = 0,
  ratingsCount = 0,
  isEditor = false,
  showControls = true,
  viewMode = 'flip', // 'flip' | 'side-by-side'
  onReadPiece = null
}) {
  const [isFlipped, setIsFlipped] = useState(false);
  const [copiedType, setCopiedType] = useState(null); // 'ig' or 'wa' or null
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(null); // 'front' | 'back' | 'both'

  const ordinalRank = rank === 1 ? '1st Place' : rank === 2 ? '2nd Place' : '3rd Place';
  const categoryLabel = category === 'poem' || category === 'Poetry' ? 'Poem' : 'Short Story';

  const monthDisplay = formatLaureateMonth(monthYear);
  const formattedArchetype = formatAuthorBadge(authorArchetype);
  const chapterByline = formattedArchetype
    ? `${chapterName} Chapter · ${formattedArchetype}`
    : `${chapterName} Chapter`;

  const handleCopy = (type) => {
    const payload = {
      ordinalRank,
      categoryLabel,
      monthDisplay,
      title,
      authorName,
      chapterName,
      editorCitation,
      editorName,
    };
    const text =
      type === 'ig'
        ? buildLaureateInstagramCaption(payload)
        : buildLaureateWhatsAppBroadcast(payload);
    navigator.clipboard.writeText(text);
    setCopiedType(type);
    setTimeout(() => setCopiedType(null), 2500);
  };

  // Handle Export Single or Both PNGs
  const handleDownload = async (targetFace = 'front') => {
    setIsDownloading(true);
    setDownloadSuccess(null);
    try {
      if (targetFace === 'both') {
        await exportLaureateCardPNG({
          face: 'front',
          category,
          rank,
          title,
          authorName,
          authorArchetype,
          chapterName,
          monthYear,
          editorCitation,
          editorName
        });
        await new Promise(r => setTimeout(r, 350));
        await exportLaureateCardPNG({
          face: 'back',
          category,
          rank,
          title,
          authorName,
          authorArchetype,
          chapterName,
          monthYear,
          editorCitation,
          editorName
        });
        setDownloadSuccess('both');
      } else {
        await exportLaureateCardPNG({
          face: targetFace,
          category,
          rank,
          title,
          authorName,
          authorArchetype,
          chapterName,
          monthYear,
          editorCitation,
          editorName
        });
        setDownloadSuccess(targetFace);
      }
      setTimeout(() => setDownloadSuccess(null), 3000);
    } catch (err) {
      console.error('Failed to export card image:', err);
    } finally {
      setIsDownloading(false);
    }
  };

  // Render Card Front Face Component
  const renderFrontFace = (standalone = false) => (
    <div 
      className={`w-full aspect-[4/5] bg-[#FBF7EE] text-[#20070e] border border-[#c96a42]/30 rounded-2xl sm:rounded-3xl p-2.5 sm:p-7 md:p-9 flex flex-col justify-between shadow-md sm:shadow-xl overflow-hidden ${
        standalone ? 'relative' : 'absolute inset-0'
      }`}
      style={standalone ? {} : { backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
    >
      <div className="absolute -right-16 -top-16 w-48 h-48 bg-[#F2A98A]/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -left-16 -bottom-16 w-48 h-48 bg-[#c96a42]/10 rounded-full blur-3xl pointer-events-none" />

      {/* Top Bar */}
      <div className="relative z-10 flex items-center justify-between border-b border-[#20070e]/10 pb-1.5 sm:pb-3">
        <div className="flex items-center gap-1 sm:gap-1.5">
          <span className="text-[#c96a42] text-[9px] sm:text-sm">✦</span>
          <span className="font-serif text-[8px] sm:text-[11px] tracking-wider uppercase font-bold text-[#20070e] truncate">Paper Thoughts</span>
        </div>
        <span className="text-[7px] sm:text-[10px] font-mono tracking-wider uppercase text-[#c96a42] font-semibold bg-[#c96a42]/10 px-1.5 py-0.2 sm:px-2 sm:py-0.5 rounded-full shrink-0">
          {monthDisplay}
        </span>
      </div>

      {/* Center Area */}
      <div className="relative z-10 my-auto text-center space-y-1 sm:space-y-3 px-0.5 sm:px-2">
        <div className="inline-flex items-center gap-1 px-1.5 py-0.5 sm:px-3 sm:py-1 rounded-full border border-[#c96a42]/30 bg-[#c96a42]/5 text-[#c96a42] text-[8px] sm:text-xs font-semibold uppercase tracking-wider">
          <span>🌿</span> {ordinalRank} · {categoryLabel}
        </div>

        <h3 className="font-serif text-xs sm:text-3xl font-bold leading-tight tracking-tight text-[#20070e] line-clamp-2">
          "{title}"
        </h3>

        <div className="pt-0.5 sm:pt-2 flex flex-col items-center">
          <p className="text-[7px] sm:text-[10px] uppercase tracking-wider text-[#20070e]/50 font-medium">By</p>
          <p className="font-serif text-[10px] sm:text-lg font-bold text-[#20070e] tracking-wide line-clamp-1">
            {authorName}
          </p>
          <p className="text-[8px] sm:text-[11px] text-[#c96a42] italic line-clamp-1">
            {chapterByline}
          </p>
          {averageRating > 0 && (
            <div className="pt-0.5 sm:pt-1.5 flex items-center justify-center gap-1">
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 sm:px-2.5 sm:py-0.5 rounded-full bg-[#c96a42]/10 border border-[#c96a42]/20 text-[#c96a42] text-[8px] sm:text-[10px] font-mono font-bold">
                <span>★</span>
                <span>{Number(averageRating).toFixed(1)}</span>
                <span className="text-[7px] sm:text-[9px] text-[#20070e]/50 font-normal">({ratingsCount})</span>
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="relative z-10 pt-1.5 sm:pt-3 border-t border-[#20070e]/10 flex items-center justify-between text-[7px] sm:text-xs text-[#20070e]/50">
        <div className="flex items-center gap-1">
          <span className="w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full bg-[#c96a42]"></span>
          <span className="text-[7px] sm:text-[10px] tracking-wide uppercase font-semibold">Living Anthology</span>
        </div>
        <span className="text-[7px] sm:text-[10px] italic text-[#c96a42] flex items-center gap-0.5">
          {standalone ? '1080×1350' : <>Flip <RotateCw size={8} className="sm:w-2.5 sm:h-2.5" /></>}
        </span>
      </div>
    </div>
  );

  // Render Card Back Face Component: Warm Parchment with Pure Literary Citation
  const renderBackFace = (standalone = false) => (
    <div 
      className={`w-full aspect-[4/5] bg-[#FBF7EE] text-[#20070e] border border-[#c96a42]/30 rounded-2xl sm:rounded-3xl p-2.5 sm:p-7 md:p-9 flex flex-col justify-between shadow-md sm:shadow-xl overflow-hidden ${
        standalone ? 'relative' : 'absolute inset-0'
      }`}
      style={standalone ? {} : { 
        backfaceVisibility: 'hidden', 
        WebkitBackfaceVisibility: 'hidden',
        transform: 'rotateY(180deg)',
        WebkitTransform: 'rotateY(180deg)'
      }}
    >
      <div className="absolute -right-16 -top-16 w-48 h-48 bg-[#F2A98A]/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -left-16 -bottom-16 w-48 h-48 bg-[#c96a42]/10 rounded-full blur-3xl pointer-events-none" />

      {/* Top Bar */}
      <div className="relative z-10 flex items-center justify-between border-b border-[#20070e]/10 pb-1.5 sm:pb-3">
        <div className="flex items-center gap-1">
          <span className="text-[#c96a42] text-[9px] sm:text-xs">❦</span>
          <span className="font-serif text-[8px] sm:text-[11px] tracking-wider uppercase font-bold text-[#c96a42]">
            Citation
          </span>
        </div>
        <span className="text-[7px] sm:text-[10px] font-mono tracking-wider uppercase text-[#c96a42] font-semibold bg-[#c96a42]/10 px-1.5 py-0.2 sm:px-2 sm:py-0.5 rounded-full">
          {ordinalRank}
        </span>
      </div>

      {/* Center Area: Pure, Beautifully Rendered Literary Quote */}
      <div className="relative z-10 my-auto text-center px-1 sm:px-4 space-y-1 sm:space-y-3">
        <span className="text-xl sm:text-5xl font-serif text-[#c96a42]/30 leading-none select-none block -mb-1 sm:-mb-2">
          &ldquo;
        </span>

        <p className="font-serif italic text-[8px] sm:text-base lg:text-lg text-[#20070e] leading-snug sm:leading-relaxed line-clamp-5 sm:line-clamp-6 font-medium">
          {editorCitation}
        </p>

        <div className="w-6 sm:w-10 h-0.5 bg-[#c96a42]/30 mx-auto rounded-full mt-1 sm:mt-2" />
      </div>

      {/* Bottom Bar */}
      <div className="relative z-10 pt-1.5 sm:pt-3 border-t border-[#20070e]/10 flex items-center justify-between text-[7px] sm:text-xs text-[#20070e]/50">
        <div className="flex items-center gap-1">
          <span className="w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full bg-[#c96a42]"></span>
          <span className="text-[7px] sm:text-[10px] tracking-wide uppercase font-semibold">Living Anthology</span>
        </div>
        <span className="text-[7px] sm:text-[10px] italic text-[#c96a42] flex items-center gap-0.5">
          {standalone ? 'Citation' : <>Flip <RotateCw size={8} className="sm:w-2.5 sm:h-2.5" /></>}
        </span>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col items-center w-full mx-auto">
      
      {/* View Mode: Side-by-Side (Both Faces Visually Displayed Together) */}
      {viewMode === 'side-by-side' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
          <div className="space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#20070e]/60 flex items-center gap-1">
              <span>🎴</span> Winner Card (Front)
            </span>
            {renderFrontFace(true)}
            {isEditor && (
              <button
                onClick={() => handleDownload('front')}
                disabled={isDownloading}
                className="w-full bg-[#c96a42] hover:bg-[#b55832] text-white font-bold py-2 px-3 rounded-xl transition-all shadow-xs flex items-center justify-center gap-1.5 text-xs cursor-pointer active:scale-[0.98]"
              >
                <Download size={13} />
                <span>Download Winner Card PNG</span>
              </button>
            )}
          </div>

          <div className="space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#20070e]/60 flex items-center gap-1">
              <span>❦</span> Editor's Remark (Back)
            </span>
            {renderBackFace(true)}
            {isEditor && (
              <button
                onClick={() => handleDownload('back')}
                disabled={isDownloading}
                className="w-full bg-[#20070e] hover:bg-[#340c17] text-[#F2A98A] border border-[#c96a42]/30 font-bold py-2 px-3 rounded-xl transition-all shadow-xs flex items-center justify-center gap-1.5 text-xs cursor-pointer active:scale-[0.98]"
              >
                <Download size={13} />
                <span>Download Editor's Remark PNG</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        /* View Mode: 3D Flip Card (Interactive 3D Rotation) */
        <div 
          className="w-full aspect-[4/5] cursor-pointer relative max-w-sm sm:max-w-md"
          style={{ perspective: '1200px', WebkitPerspective: '1200px' }}
          onClick={() => setIsFlipped(!isFlipped)}
        >
          <div 
            className="relative w-full h-full duration-700"
            style={{ 
              transformStyle: 'preserve-3d', 
              WebkitTransformStyle: 'preserve-3d',
              transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
              WebkitTransform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
              transition: 'transform 0.8s cubic-bezier(0.2, 0.8, 0.2, 1)'
            }}
          >
            {renderFrontFace(false)}
            {renderBackFace(false)}
          </div>
        </div>
      )}

      {/* Action Controls */}
      {showControls && (
        <div className="w-full mt-2 sm:mt-3.5 space-y-2 max-w-sm sm:max-w-md">
          
          {/* Public Audience Facing: ONLY Flip & Read */}
          {!isEditor ? (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-1 sm:gap-2.5 w-full">
              {onReadPiece && (
                <button
                  onClick={onReadPiece}
                  className="w-full sm:flex-1 bg-[#20070e] hover:bg-[#c96a42] text-[#FBF7EE] font-bold py-1.5 sm:py-2.5 px-2 sm:px-4 rounded-lg sm:rounded-xl transition-all flex items-center justify-center gap-1 text-[9px] sm:text-xs shadow-sm cursor-pointer active:scale-[0.98]"
                >
                  <BookOpen size={11} className="sm:w-3.5 sm:h-3.5" /> <span>Read Piece</span>
                </button>
              )}

              {viewMode !== 'side-by-side' && (
                <button
                  onClick={() => setIsFlipped(!isFlipped)}
                  className="w-full sm:flex-1 bg-white hover:bg-[#FBF7EE] text-[#20070e] border border-[#20070e]/20 font-bold py-1 sm:py-2.5 px-1.5 sm:px-4 rounded-lg sm:rounded-xl transition-all flex items-center justify-center gap-1 text-[8px] sm:text-xs shadow-2xs cursor-pointer active:scale-[0.98]"
                >
                  <RotateCw size={10} className="sm:w-3 sm:h-3" /> <span>{isFlipped ? 'Laureate' : 'Citation'}</span>
                </button>
              )}
            </div>
          ) : (
            /* Chief Editor Mode: Full Media Suite with Dedicated Front/Back/Both Downloads */
            <div className="space-y-2">
              {viewMode !== 'side-by-side' && (
                <>
                  {/* Two Main Download Buttons: Winner Card & Editor's Remark */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => handleDownload('front')}
                      disabled={isDownloading}
                      className="bg-[#c96a42] hover:bg-[#b55832] text-white font-bold py-2 px-2.5 rounded-xl transition-all shadow-xs flex items-center justify-center gap-1.5 text-[11px] cursor-pointer active:scale-[0.98]"
                      title="Download 1080x1350 PNG of Winner Card"
                    >
                      <Download size={13} />
                      <span>Winner Card</span>
                    </button>

                    <button
                      onClick={() => handleDownload('back')}
                      disabled={isDownloading}
                      className="bg-[#20070e] hover:bg-[#340c17] text-[#F2A98A] border border-[#c96a42]/30 font-bold py-2 px-2.5 rounded-xl transition-all shadow-xs flex items-center justify-center gap-1.5 text-[11px] cursor-pointer active:scale-[0.98]"
                      title="Download 1080x1350 PNG of Editor's Citation Remark"
                    >
                      <Download size={13} />
                      <span>Editor's Remark</span>
                    </button>
                  </div>

                  {/* Secondary Action Bar: Download Both + Flip */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleDownload('both')}
                      disabled={isDownloading}
                      className="flex-1 bg-[#FBF7EE] hover:bg-[#f3ede0] text-[#20070e] border border-[#20070e]/20 font-bold py-1.5 px-3 rounded-xl transition-colors flex items-center justify-center gap-1.5 text-[11px] shadow-2xs cursor-pointer active:scale-[0.98]"
                      title="Download both Winner Card and Editor's Remark sequentially"
                    >
                      <Download size={12} className="text-[#c96a42]" />
                      <span>Download Both (Front & Back)</span>
                    </button>

                    <button
                      onClick={() => setIsFlipped(!isFlipped)}
                      className="bg-white hover:bg-[#FBF7EE] text-[#20070e] border border-[#20070e]/20 font-bold py-1.5 px-3 rounded-xl transition-colors flex items-center gap-1 text-[11px] cursor-pointer shrink-0"
                      title="Flip 3D card preview"
                    >
                      <RotateCw size={12} /> {isFlipped ? 'Front' : 'Back'}
                    </button>
                  </div>
                </>
              )}

              {/* Download Feedback Indicator */}
              {downloadSuccess && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-bold py-1 px-2.5 rounded-lg flex items-center justify-center gap-1">
                  <CheckCircle2 size={11} className="text-emerald-600" />
                  <span>
                    {downloadSuccess === 'both' ? 'Both cards exported to Downloads!' : `${downloadSuccess === 'front' ? 'Winner Card' : "Editor's Remark"} exported!`}
                  </span>
                </div>
              )}

              {/* Instagram & WhatsApp Captions Copy Bar */}
              <div className="grid grid-cols-2 gap-2 pt-0.5">
                <button
                  onClick={() => handleCopy('ig')}
                  className="bg-white hover:bg-stone-50 text-stone-700 border border-stone-200 text-[10px] font-bold py-1.5 px-2.5 rounded-lg transition-colors flex items-center justify-center gap-1 shadow-2xs cursor-pointer"
                >
                  {copiedType === 'ig' ? <Check size={11} className="text-green-600" /> : <Copy size={11} />}
                  {copiedType === 'ig' ? 'Copied IG Post!' : 'Copy IG Caption'}
                </button>

                <button
                  onClick={() => handleCopy('wa')}
                  className="bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold py-1.5 px-2.5 rounded-lg transition-colors flex items-center justify-center gap-1 shadow-2xs cursor-pointer"
                >
                  {copiedType === 'wa' ? <Check size={11} className="text-green-600" /> : <Copy size={11} />}
                  {copiedType === 'wa' ? 'Copied WhatsApp!' : 'Copy WhatsApp Post'}
                </button>
              </div>
            </div>
          )}

        </div>
      )}

    </div>
  );
}
