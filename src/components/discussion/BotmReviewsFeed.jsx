"use client";

import { Star, BookOpen, MessageSquare, Loader2 } from 'lucide-react';
import PanguinAvatar from '@/components/PanguinAvatar';

export default function BotmReviewsFeed({
  profile,
  reviews,
  reviewsLoading,
  expandedComments,
  comments,
  commentsLoading,
  commentInputs,
  setCommentInputs,
  submittingComment,
  onToggleComments,
  onSubmitComment,
}) {
  return (
    <div id="botm-reviews-feed" className="scroll-mt-24 lg:col-span-7 space-y-6">
      <h3 className="text-xl font-display font-bold text-burgundy border-b border-sage/10 pb-2">
        Reviews &amp; Reader Reflections ({reviews.length})
      </h3>

      {reviewsLoading ? (
        <div className="text-center py-16 text-ink/40">
          <Loader2 className="animate-spin mx-auto mb-3" size={32} />
          <span className="text-xs font-bold uppercase tracking-wider font-sans">Loading book reviews...</span>
        </div>
      ) : reviews.length === 0 ? (
        <div className="bg-[#FAF6F0] rounded-3xl p-12 text-center border border-sage/15 text-ink/40">
          <BookOpen className="opacity-30 mx-auto mb-3" size={40} />
          <p className="text-sm font-serif italic">No reviews submitted yet for this book. Start the discussion!</p>
        </div>
      ) : (
        <div className="space-y-6">
          {reviews.map((rev) => {
            const isExpanded = !!expandedComments[rev.id];
            const reviewReplies = comments[rev.id] || [];
            const isReplyLoading = !!commentsLoading[rev.id];
            const isRepSubmitting = !!submittingComment[rev.id];
            const replyText = commentInputs[rev.id] || '';

            return (
              <div
                key={rev.id}
                className={`p-6 rounded-3xl border transition-all shadow-sm ${
                  rev.isBookie ? 'bg-primary/5 border-primary/20' : 'bg-white border-sage/12'
                }`}
              >
                <div className="flex justify-between items-start mb-3">
                  <div className="flex items-center gap-3">
                    <PanguinAvatar
                      lifetimeLeaves={rev.lifetimeLeaves || 0}
                      avatarUrl={rev.avatarUrl}
                      variant="compact"
                      archetype={rev.archetype}
                    />
                    <div>
                      <span className="font-sans font-bold text-sm text-ink block">{rev.reviewerName}</span>
                      <span className="text-[10px] font-sans font-semibold text-ink/45 uppercase tracking-wider">
                        {rev.chapterName || 'Other Chapter'}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    <div className="flex gap-0.5 text-accent">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          size={12}
                          className={i < rev.rating ? 'fill-accent stroke-accent' : 'stroke-accent'}
                        />
                      ))}
                    </div>
                    <div className="flex gap-1">
                      {rev.isFinished && (
                        <span className="bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 text-[8px] font-sans font-bold uppercase tracking-wider px-2 py-0.5 rounded-full">
                          Finished
                        </span>
                      )}
                      {rev.isBookie && (
                        <span className="bg-primary/25 text-burgundy border border-primary/35 text-[8px] font-sans font-bold uppercase tracking-wider px-2 py-0.5 rounded-full flex items-center gap-0.5 shadow-sm">
                          🏆 Bookie
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-ink/80 font-serif leading-relaxed whitespace-pre-wrap italic pl-2 border-l-2 border-sage/10 mb-4">
                  &ldquo;{rev.reviewText}&rdquo;
                </p>

                <div className="flex justify-between items-center border-t border-sage/10 pt-3">
                  <button
                    onClick={() => onToggleComments(rev.id)}
                    className="text-xs font-sans font-bold text-burgundy hover:text-ink transition-colors uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
                  >
                    <MessageSquare size={13} />
                    {isExpanded ? 'Hide Replies' : 'Replies & Discussion'}
                  </button>
                  <span className="text-[9px] font-mono text-ink/35">
                    {new Date(rev.createdAt).toLocaleDateString()}
                  </span>
                </div>

                {isExpanded && (
                  <div className="mt-4 border-t border-sage/10 pt-4 pl-4 sm:pl-6 space-y-4 bg-cream/10 rounded-2xl">
                    <div className="space-y-3">
                      {isReplyLoading ? (
                        <div className="flex items-center gap-2 text-xs font-bold text-ink/40 py-2">
                          <Loader2 size={12} className="animate-spin" />
                          <span>Loading replies...</span>
                        </div>
                      ) : reviewReplies.length === 0 ? (
                        <p className="text-[11px] text-ink/40 font-serif italic py-1">
                          No replies yet. Start the debate on this review!
                        </p>
                      ) : (
                        <div className="space-y-3 border-l border-sage/20 pl-3">
                          {reviewReplies.map((reply) => (
                            <div
                              key={reply.id}
                              className="text-xs bg-[#FAF6F0] p-3 rounded-2xl border border-sage/10 shadow-sm space-y-1"
                            >
                              <div className="flex justify-between items-center text-[10px]">
                                <span className="font-sans font-bold text-ink">{reply.userName}</span>
                                <span className="text-[9px] font-sans font-semibold text-ink/40 uppercase tracking-wider">
                                  {reply.chapterName || 'Other'}
                                </span>
                              </div>
                              <p className="font-serif text-ink/80 leading-relaxed">{reply.commentText}</p>
                              <div className="text-[8px] font-mono text-ink/30 text-right">
                                {new Date(reply.createdAt).toLocaleString()}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="border-t border-sage/10 pt-3">
                      {!profile ? (
                        <p className="text-[10px] text-ink/50 font-serif italic">
                          You must be signed in to post a reply.
                        </p>
                      ) : (
                        <form onSubmit={(e) => onSubmitComment(e, rev.id)} className="flex gap-2 items-stretch">
                          <input
                            required
                            type="text"
                            placeholder="Post a reply..."
                            value={replyText}
                            onChange={(e) =>
                              setCommentInputs((prev) => ({ ...prev, [rev.id]: e.target.value }))
                            }
                            className="flex-1 bg-[#FAF6F0] border border-sage/15 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-burgundy text-ink placeholder-ink/35 font-medium"
                          />
                          <button
                            type="submit"
                            disabled={isRepSubmitting || !replyText.trim()}
                            className="bg-burgundy hover:bg-ink text-cream hover:text-white px-4 rounded-xl text-[10px] font-sans font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center disabled:opacity-50"
                          >
                            {isRepSubmitting ? <Loader2 size={12} className="animate-spin" /> : 'Reply'}
                          </button>
                        </form>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
