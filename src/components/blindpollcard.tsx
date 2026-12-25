import type { BlindPoll, PollChoice } from '../types';
import { calculateMultiPollPercentages, getPollOptions } from '../utils/features';

interface BlindPollCardProps {
  poll: BlindPoll;
  selectedChoice?: PollChoice;
  onVote: (pollId: string, choice: PollChoice) => void;
  compact?: boolean;
  label?: string;
}

const SEGMENT_OPACITY = [
  'bg-[#F2F2F2]',
  'bg-[#9A9AA0]',
  'bg-[#66666C]',
  'bg-[#3F3F44]',
];

export function BlindPollCard({
  poll,
  selectedChoice,
  onVote,
  compact = false,
  label = 'Blind Poll',
}: BlindPollCardProps) {
  const options = getPollOptions(poll);
  const { percents, total } = calculateMultiPollPercentages(
    options.map((opt) => opt.votes),
  );
  const hasVoted = options.some((opt) => opt.key === selectedChoice);

  return (
    <section
      aria-label={`Blind poll: ${poll.question}`}
      className={`bg-[#141416] border border-[#262629] rounded-2xl flex flex-col transition-colors duration-150 hover:border-[#3A3A3F] ${
        compact ? 'p-5' : 'p-5 sm:p-6'
      }`}
    >
      {/* Clean unboxed metadata header */}
      <div className="flex items-center justify-between gap-3 text-[12px] text-[#8A8A8E]">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-medium text-[#D4D4D8] truncate">{label}</span>
          <span className="text-[#5C5C62]" aria-hidden="true">
            ·
          </span>
          <span className="truncate">
            {poll.anonId ? poll.anonId : options.length === 2 ? 'This or That' : `${options.length} choices`}
          </span>
        </div>
        <span className="tabular-nums text-[#5C5C62] whitespace-nowrap shrink-0">
          {hasVoted ? `${total} ${total === 1 ? 'vote' : 'votes'}` : 'Tap to reveal'}
        </span>
      </div>

      {/* Debate / poll question */}
      <h3
        className={`mt-3 text-[#F2F2F2] font-medium tracking-[-0.015em] leading-[1.45] ${
          compact ? 'text-[16px]' : 'text-[17px]'
        }`}
      >
        {poll.question}
      </h3>

      {/* Interactive options (2–4) */}
      <div
        className={`mt-4 grid gap-2.5 ${
          options.length === 2 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'
        }`}
      >
        {options.map((opt, idx) => {
          const isSelected = selectedChoice === opt.key;
          const percent = percents[idx] ?? 0;

          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => onVote(poll.id, opt.key)}
              aria-pressed={isSelected}
              className={`relative overflow-hidden min-h-[44px] px-4 py-2.5 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors duration-150 ${
                isSelected
                  ? 'border-[#F2F2F2]/70 bg-[#1B1B1E] text-[#F2F2F2]'
                  : 'border-[#262629] bg-[#0B0B0C] text-[#D4D4D8] hover:border-[#3A3A3F] hover:text-[#F2F2F2]'
              }`}
            >
              {/* Instant animated fill bar after vote */}
              {hasVoted && (
                <span
                  aria-hidden="true"
                  className={`absolute inset-y-0 left-0 transition-[width,opacity] duration-300 ease-out ${
                    isSelected ? 'bg-[#F2F2F2]/16' : 'bg-[#F2F2F2]/6'
                  }`}
                  style={{ width: `${percent}%` }}
                />
              )}

              <span className="relative z-10 flex items-center gap-2 min-w-0">
                <span
                  className={`text-[11px] font-medium shrink-0 ${
                    isSelected ? 'text-[#F2F2F2]' : 'text-[#5C5C62]'
                  }`}
                >
                  {opt.key.toUpperCase()}
                </span>
                <span className="text-[13.5px] font-medium break-words">
                  {opt.text}
                </span>
              </span>

              {hasVoted && (
                <span
                  className={`relative z-10 tabular-nums text-[13px] shrink-0 ${
                    isSelected ? 'text-[#F2F2F2] font-semibold' : 'text-[#8A8A8E]'
                  }`}
                >
                  {percent}%
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Minimal split ratio bar revealed once user votes */}
      {hasVoted && (
        <div
          aria-hidden="true"
          className="mt-3.5 h-1 w-full rounded-full bg-[#262629] overflow-hidden flex"
        >
          {options.map((opt, idx) => (
            <div
              key={opt.key}
              className={`h-full transition-[width] duration-300 ease-out ${
                SEGMENT_OPACITY[idx] ?? 'bg-[#5C5C62]'
              }`}
              style={{ width: `${percents[idx] ?? 0}%` }}
            />
          ))}
        </div>
      )}
    </section>
  );
}
