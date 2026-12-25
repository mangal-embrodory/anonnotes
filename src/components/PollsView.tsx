import { useState } from 'react';
import { AlertCircle, Plus, X } from 'lucide-react';
import type { BlindPoll, PollChoice } from '../types';
import { BlindPollCard } from './BlindPollCard';
import {
  MAX_POLL_OPTION_LENGTH,
  MAX_POLL_QUESTION_LENGTH,
  MODERATION_WARNING_MESSAGE,
  moderatePollOptionsInput,
} from '../utils/moderation';

interface PollsViewProps {
  polls: BlindPoll[];
  pollVotes: Record<string, PollChoice>;
  localAnonId: string;
  onVote: (pollId: string, choice: PollChoice) => void;
  onCreatePoll: (question: string, options: string[]) => void;
}

export function PollsView({
  polls,
  pollVotes,
  localAnonId,
  onVote,
  onCreatePoll,
}: PollsViewProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState<string[]>(['', '']);
  const [warning, setWarning] = useState<string | null>(null);

  const handleOptionChange = (index: number, value: string) => {
    setOptions((prev) => prev.map((opt, idx) => (idx === index ? value : opt)));
    if (warning) setWarning(null);
  };

  const handleAddOption = () => {
    setOptions((prev) => (prev.length < 4 ? [...prev, ''] : prev));
    if (warning) setWarning(null);
  };

  const handleRemoveOption = (index: number) => {
    setOptions((prev) => (prev.length > 2 ? prev.filter((_, idx) => idx !== index) : prev));
    if (warning) setWarning(null);
  };

  const resetForm = () => {
    setQuestion('');
    setOptions(['', '']);
    setWarning(null);
    setIsAdding(false);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const res = moderatePollOptionsInput(question, options);
    if (!res.allowed) {
      setWarning(res.message ?? MODERATION_WARNING_MESSAGE);
      return;
    }

    onCreatePoll(
      question.trim(),
      options.map((opt) => opt.trim()),
    );
    resetForm();
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-[20px] sm:text-[22px] font-semibold tracking-[-0.02em] text-[#F2F2F2]">
            Blind Polls
          </h2>
          <p className="mt-1 text-[13.5px] text-[#8A8A8E]">
            Anonymous polls with 2–4 options. Tap a choice to reveal the split instantly.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setIsAdding((prev) => !prev);
            setWarning(null);
          }}
          className="h-10 px-4 rounded-xl bg-[#F2F2F2] text-[#0B0B0C] hover:bg-white text-[13px] font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
        >
          {isAdding ? (
            <>
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Close</span>
            </>
          ) : (
            <>
              <Plus className="w-3.5 h-3.5 stroke-[2.2]" aria-hidden="true" />
              <span>Poll</span>
            </>
          )}
        </button>
      </div>

      {isAdding && (
        <form
          onSubmit={handleSubmit}
          aria-label="Create anonymous poll"
          className="animate-thought-enter bg-[#141416] border border-[#262629] rounded-2xl p-5 flex flex-col gap-3.5"
        >
          <div className="flex items-center justify-between gap-2 text-[12px] text-[#8A8A8E]">
            <span>Posting privately as {localAnonId}</span>
            <span className="tabular-nums text-[#5C5C62]">
              {question.length}/{MAX_POLL_QUESTION_LENGTH}
            </span>
          </div>

          <div>
            <label htmlFor="poll-question" className="sr-only">
              Poll question
            </label>
            <input
              id="poll-question"
              type="text"
              value={question}
              onChange={(e) => {
                setQuestion(e.target.value);
                if (warning) setWarning(null);
              }}
              maxLength={MAX_POLL_QUESTION_LENGTH}
              placeholder="Ask something anonymous (e.g., Text first or wait?)"
              className="w-full h-11 rounded-xl bg-[#0B0B0C] border border-[#262629] focus:border-[#5C5C62] focus:outline-none px-3.5 text-[14px] text-[#F2F2F2] placeholder:text-[#5C5C62]"
            />
          </div>

          <div className="flex flex-col gap-2.5">
            {options.map((opt, idx) => {
              const letter = String.fromCharCode(65 + idx);
              return (
                <div key={idx} className="flex items-center gap-2">
                  <div className="relative flex-1 min-w-0">
                    <span
                      aria-hidden="true"
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[11.5px] font-medium text-[#5C5C62]"
                    >
                      {letter}
                    </span>
                    <input
                      type="text"
                      value={opt}
                      onChange={(e) => handleOptionChange(idx, e.target.value)}
                      maxLength={MAX_POLL_OPTION_LENGTH}
                      aria-label={`Option ${letter}`}
                      placeholder={`Option ${letter}`}
                      className="w-full h-11 rounded-xl bg-[#0B0B0C] border border-[#262629] focus:border-[#5C5C62] focus:outline-none pl-8 pr-14 text-[13.5px] text-[#F2F2F2] placeholder:text-[#5C5C62]"
                    />
                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] tabular-nums text-[#525258]">
                      {opt.length}/{MAX_POLL_OPTION_LENGTH}
                    </span>
                  </div>

                  {options.length > 2 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveOption(idx)}
                      aria-label={`Remove option ${letter}`}
                      className="w-10 h-11 rounded-xl border border-[#262629] bg-[#0B0B0C] text-[#8A8A8E] hover:text-[#F2F2F2] hover:border-[#3A3A3F] flex items-center justify-center shrink-0 transition-colors"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {options.length < 4 && (
            <button
              type="button"
              onClick={handleAddOption}
              className="w-fit h-8 px-3 rounded-lg border border-dashed border-[#2F2F34] text-[12px] text-[#8A8A8E] hover:text-[#F2F2F2] hover:border-[#4A4A52] flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add option ({options.length}/4)</span>
            </button>
          )}

          {warning && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl bg-[#1C1718] border border-rose-400/25 px-3 py-2 text-[12px] leading-[1.45] text-[#F2D5D8]"
            >
              <AlertCircle
                className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>{warning}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={resetForm}
              className="h-10 px-4 rounded-xl text-[13px] text-[#8A8A8E] hover:text-[#F2F2F2] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-10 px-5 rounded-xl bg-[#F2F2F2] text-[#0B0B0C] hover:bg-white text-[13px] font-medium transition-colors"
            >
              Publish Poll
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
        {polls.map((poll, idx) => (
          <BlindPollCard
            key={poll.id}
            poll={poll}
            selectedChoice={pollVotes[poll.id]}
            onVote={onVote}
            label={`Debate ${String(idx + 1).padStart(2, '0')}`}
          />
        ))}
      </div>
    </div>
  );
}
