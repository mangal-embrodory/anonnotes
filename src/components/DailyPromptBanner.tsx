import { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import type { DailyPrompt, WordDrop } from '../types';
import { formatPromptDate } from '../utils/features';
import {
  MAX_WORD_DROP_LENGTH,
  MODERATION_WARNING_MESSAGE,
  moderateWordDropText,
} from '../utils/moderation';

interface DailyPromptBannerProps {
  prompt: DailyPrompt;
  drops: WordDrop[];
  onDropWord: (word: string) => void;
}

export function DailyPromptBanner({
  prompt,
  drops,
  onDropWord,
}: DailyPromptBannerProps) {
  const [word, setWord] = useState('');
  const [warning, setWarning] = useState<string | null>(null);
  const dateLabel = formatPromptDate();

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const res = moderateWordDropText(word);
    if (!res.allowed) {
      setWarning(res.message ?? MODERATION_WARNING_MESSAGE);
      return;
    }

    onDropWord(word);
    setWord('');
    setWarning(null);
  };

  return (
    <section
      aria-label="Daily prompt and one-word drop"
      className="bg-[#141416] border border-[#262629] rounded-2xl p-5 flex flex-col justify-between transition-colors duration-150 hover:border-[#3A3A3F]"
    >
      <div>
        <div className="flex items-center justify-between gap-3 text-[12px] text-[#8A8A8E]">
          <div className="flex items-center gap-2">
            <span className="font-medium text-[#D4D4D8]">Daily Prompt</span>
            <span className="text-[#5C5C62]" aria-hidden="true">
              ·
            </span>
            <span>{dateLabel}</span>
          </div>
          <span className="tabular-nums text-[#5C5C62] whitespace-nowrap shrink-0">
            {drops.length} {drops.length === 1 ? 'word' : 'words'}
          </span>
        </div>

        <h3 className="mt-3 text-[16px] font-medium tracking-[-0.015em] text-[#F2F2F2] leading-[1.45]">
          {prompt.question}
        </h3>

        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <label htmlFor="daily-word-input" className="sr-only">
              One-word drop for today&apos;s prompt
            </label>
            <input
              id="daily-word-input"
              type="text"
              value={word}
              onChange={(event) => {
                setWord(event.target.value);
                if (warning) setWarning(null);
              }}
              maxLength={MAX_WORD_DROP_LENGTH}
              placeholder={prompt.hint}
              className="flex-1 min-w-0 h-11 rounded-xl bg-[#0B0B0C] border border-[#262629] focus:border-[#5C5C62] focus:outline-none px-3.5 text-[13.5px] text-[#F2F2F2] placeholder:text-[#5C5C62] transition-colors"
            />
            <button
              type="submit"
              className="h-11 px-4 rounded-xl bg-[#F2F2F2] text-[#0B0B0C] hover:bg-white text-[13px] font-medium whitespace-nowrap shrink-0 transition-all duration-150 active:scale-[0.98]"
            >
              Drop
            </button>
          </div>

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
        </form>
      </div>

      {/* Quiet unboxed word river separated by middots */}
      {drops.length > 0 && (
        <div
          aria-label="Recent anonymous word drops"
          className="mt-3.5 pt-3 border-t border-[#262629]/70 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-[#8A8A8E]"
        >
          {drops.slice(0, 8).map((item, idx) => (
            <span key={item.id} className="inline-flex items-center gap-2">
              {idx > 0 && (
                <span className="text-[#3A3A3F]" aria-hidden="true">
                  ·
                </span>
              )}
              <span className={idx === 0 ? 'text-[#F2F2F2] font-medium' : 'text-[#8A8A8E]'}>
                {item.word}
              </span>
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
