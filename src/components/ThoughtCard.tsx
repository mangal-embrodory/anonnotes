import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  Flag,
  Heart,
  MessageSquare,
  Send,
} from 'lucide-react';
import type { Thought } from '../types';
import {
  MAX_REPLY_LENGTH,
  MODERATION_WARNING_MESSAGE,
  moderateReplyText,
} from '../utils/moderation';
import { formatRelativeTime, MOOD_MAP } from '../utils/thoughts';

interface ThoughtCardProps {
  thought: Thought;
  isLiked: boolean;
  onToggleFeel: (thoughtId: string) => void;
  onAddReply: (thoughtId: string, text: string) => void;
  onShareStory: (thought: Thought) => Promise<void>;
  onReport: (thought: Thought) => void;
  animationDelayMs?: number;
}

export function ThoughtCard({
  thought,
  isLiked,
  onToggleFeel,
  onAddReply,
  onShareStory,
  onReport,
  animationDelayMs = 0,
}: ThoughtCardProps) {
  const [sharingState, setSharingState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [isRepliesOpen, setIsRepliesOpen] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [replyWarning, setReplyWarning] = useState<string | null>(null);
  const replyInputRef = useRef<HTMLInputElement | null>(null);

  const mood = MOOD_MAP[thought.mood];
  const timeLabel = formatRelativeTime(thought.createdAt);
  const isShort = thought.text.length <= 78;
  const replyCount = thought.replies.length;
  const drawerId = `replies-${thought.id}`;

  useEffect(() => {
    if (isRepliesOpen) {
      window.setTimeout(() => {
        replyInputRef.current?.focus({ preventScroll: true });
      }, 160);
    }
  }, [isRepliesOpen]);

  const handleShareClick = async () => {
    if (sharingState === 'saving') return;
    setSharingState('saving');
    try {
      await onShareStory(thought);
      setSharingState('saved');
      window.setTimeout(() => setSharingState('idle'), 1800);
    } catch {
      setSharingState('idle');
    }
  };

  const handleReplySubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const moderation = moderateReplyText(replyText);
    if (!moderation.allowed) {
      setReplyWarning(moderation.message ?? MODERATION_WARNING_MESSAGE);
      return;
    }

    onAddReply(thought.id, replyText);
    setReplyText('');
    setReplyWarning(null);
  };

  return (
    <article
      style={{ animationDelay: `${animationDelayMs}ms` }}
      className="animate-thought-enter bg-[#141416] border border-[#262629] rounded-2xl p-5 transition-colors duration-150 hover:border-[#3A3A3F] flex flex-col"
    >
      {/* Top metadata row: unboxed ID · timestamp + subtle mood dot */}
      <div className="flex items-center justify-between gap-3 text-[12.5px]">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-medium text-[#D4D4D8] whitespace-nowrap truncate">
            {thought.anonId}
          </span>
          <span className="text-[#5C5C62]" aria-hidden="true">
            ·
          </span>
          <time
            dateTime={new Date(thought.createdAt).toISOString()}
            className="text-[#8A8A8E] whitespace-nowrap shrink-0"
          >
            {timeLabel}
          </time>
        </div>

        <span className="flex items-center gap-1.5 text-[12px] text-[#8A8A8E] whitespace-nowrap shrink-0">
          <span
            className={`w-1.5 h-1.5 rounded-full ${mood.dotClass}`}
            aria-hidden="true"
          />
          <span>{mood.label}</span>
        </span>
      </div>

      {/* Main thought prose (Razor-sharp in both English & Gujarati) */}
      <p
        className={`mt-4 mb-5 text-[#F2F2F2] break-words whitespace-pre-wrap tracking-[0.005em] ${
          isShort
            ? 'text-[16.5px] leading-[1.65] font-medium'
            : 'text-[15px] leading-[1.68] font-normal'
        }`}
      >
        {thought.text}
      </p>

      {/* Bottom actions bar */}
      <div className="pt-3.5 border-t border-[#262629]/80 flex items-center justify-between gap-1">
        <div className="flex items-center gap-0.5 min-w-0">
          <button
            type="button"
            onClick={() => onToggleFeel(thought.id)}
            aria-pressed={isLiked}
            aria-label={`${isLiked ? 'Remove empathy for' : 'I feel this from'} ${thought.anonId}`}
            className={`group min-h-[34px] px-2 -ml-2 rounded-lg flex items-center gap-1.5 text-[11.5px] transition-colors duration-150 whitespace-nowrap shrink-0 ${
              isLiked
                ? 'text-[#F2F2F2] bg-[#1F1F23]'
                : 'text-[#8A8A8E] hover:text-[#F2F2F2] hover:bg-[#1B1B1E]'
            }`}
          >
            <Heart
              className={`w-3.5 h-3.5 transition-transform duration-150 group-active:scale-90 ${
                isLiked
                  ? 'fill-[#F2F2F2] text-[#F2F2F2]'
                  : 'text-[#8A8A8E] group-hover:text-[#F2F2F2]'
              }`}
              aria-hidden="true"
            />
            <span>I feel this</span>
            <span className="tabular-nums text-[#8A8A8E]">{thought.feels}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsRepliesOpen((prev) => !prev);
              setReplyWarning(null);
            }}
            aria-expanded={isRepliesOpen}
            aria-controls={drawerId}
            aria-label={`${isRepliesOpen ? 'Hide' : 'Show'} replies for ${thought.anonId} (${replyCount})`}
            className={`min-h-[34px] px-2 rounded-lg flex items-center gap-1 text-[11.5px] transition-colors duration-150 whitespace-nowrap shrink-0 ${
              isRepliesOpen
                ? 'text-[#F2F2F2] bg-[#1F1F23]'
                : 'text-[#8A8A8E] hover:text-[#F2F2F2] hover:bg-[#1B1B1E]'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              Reply <span className="tabular-nums">({replyCount})</span>
            </span>
          </button>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={handleShareClick}
            disabled={sharingState === 'saving'}
            aria-label={`Share story card for ${thought.anonId}`}
            className="min-h-[34px] px-2 rounded-lg flex items-center gap-1 text-[11.5px] text-[#8A8A8E] hover:text-[#F2F2F2] hover:bg-[#1B1B1E] transition-colors duration-150 whitespace-nowrap disabled:opacity-60"
          >
            {sharingState === 'saved' ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#4ADE80]" aria-hidden="true" />
                <span className="text-[#F2F2F2]">Saved</span>
              </>
            ) : (
              <>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{sharingState === 'saving' ? 'Saving...' : 'Share Story'}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onReport(thought)}
            aria-label={`Report thought from ${thought.anonId}`}
            title="Report and hide this thought"
            className="min-h-[34px] w-8 rounded-lg flex items-center justify-center text-[#5C5C62] hover:text-[#8A8A8E] hover:bg-[#1B1B1E] transition-colors duration-150 shrink-0"
          >
            <Flag className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Smooth expandable inline anonymous replies / perspectives drawer */}
      <div
        id={drawerId}
        aria-hidden={!isRepliesOpen}
        className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
          isRepliesOpen
            ? 'grid-rows-[1fr] opacity-100'
            : 'grid-rows-[0fr] opacity-0 pointer-events-none'
        }`}
      >
        <div className="overflow-hidden">
          <div className="mt-3.5 pt-3.5 border-t border-[#262629]/70 flex flex-col gap-3">
            {/* Existing anonymous replies list */}
            {thought.replies.length === 0 ? (
              <p className="text-[12.5px] text-[#5C5C62] py-1">
                No perspectives yet. Be the first anonymous voice here.
              </p>
            ) : (
              <ul
                aria-label={`Perspectives on ${thought.anonId}'s thought`}
                className="flex flex-col gap-2.5 max-h-[240px] overflow-y-auto pr-0.5"
              >
                {thought.replies.map((reply) => (
                  <li
                    key={reply.id}
                    className="rounded-xl bg-[#0B0B0C] border border-[#222226] px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-1.5 text-[11.5px]">
                      <span className="font-medium text-[#D4D4D8] whitespace-nowrap">
                        {reply.anonId}
                      </span>
                      <span className="text-[#5C5C62]" aria-hidden="true">
                        ·
                      </span>
                      <time
                        dateTime={new Date(reply.createdAt).toISOString()}
                        className="text-[#8A8A8E] whitespace-nowrap"
                      >
                        {formatRelativeTime(reply.createdAt)}
                      </time>
                    </div>
                    <p className="mt-1 text-[13.5px] leading-[1.55] text-[#E4E4E7] break-words whitespace-pre-wrap">
                      {reply.text}
                    </p>
                  </li>
                ))}
              </ul>
            )}

            {/* Inline anonymous reply input */}
            <form onSubmit={handleReplySubmit} className="flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <label htmlFor={`reply-input-${thought.id}`} className="sr-only">
                  Share an anonymous perspective on {thought.anonId}&apos;s thought
                </label>
                <input
                  id={`reply-input-${thought.id}`}
                  ref={replyInputRef}
                  type="text"
                  value={replyText}
                  onChange={(event) => {
                    setReplyText(event.target.value);
                    if (replyWarning) setReplyWarning(null);
                  }}
                  maxLength={MAX_REPLY_LENGTH}
                  tabIndex={isRepliesOpen ? 0 : -1}
                  placeholder="Share a perspective..."
                  className="flex-1 min-w-0 h-9 rounded-xl bg-[#0B0B0C] border border-[#262629] focus:border-[#5C5C62] focus:outline-none px-3 text-[13px] text-[#F2F2F2] placeholder:text-[#5C5C62] transition-colors"
                />
                <button
                  type="submit"
                  tabIndex={isRepliesOpen ? 0 : -1}
                  aria-label={`Send reply to ${thought.anonId}`}
                  className="h-9 px-3 rounded-xl bg-[#F2F2F2] text-[#0B0B0C] hover:bg-white text-[12px] font-medium flex items-center gap-1.5 transition-all duration-150 active:scale-[0.97] shrink-0"
                >
                  <Send className="w-3 h-3" aria-hidden="true" />
                  <span>Send</span>
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 text-[11px] px-0.5">
                <span className="text-[#5C5C62]">
                  Anonymous · stays respectful
                </span>
                <span
                  className={`tabular-nums ${
                    MAX_REPLY_LENGTH - replyText.length <= 15
                      ? 'text-[#F2F2F2] font-medium'
                      : 'text-[#5C5C62]'
                  }`}
                >
                  {replyText.length}/{MAX_REPLY_LENGTH}
                </span>
              </div>

              {replyWarning && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl bg-[#1C1718] border border-rose-400/25 px-3 py-2 text-[12px] leading-[1.45] text-[#F2D5D8]"
                >
                  <AlertCircle
                    className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{replyWarning}</span>
                </div>
              )}
            </form>
          </div>
        </div>
      </div>
    </article>
  );
}
