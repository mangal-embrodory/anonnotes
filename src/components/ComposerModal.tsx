import { useEffect, useRef, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import type { MoodKey } from '../types';
import { MAX_THOUGHT_LENGTH, moderateThoughtText } from '../utils/moderation';
import { MOODS } from '../utils/thoughts';

interface ComposerModalProps {
  isOpen: boolean;
  defaultMood: MoodKey;
  onClose: () => void;
  onSubmitThought: (text: string, mood: MoodKey) => void;
}

export function ComposerModal({
  isOpen,
  defaultMood,
  onClose,
  onSubmitThought,
}: ComposerModalProps) {
  const [text, setText] = useState('');
  const [selectedMood, setSelectedMood] = useState<MoodKey>(defaultMood);
  const [warning, setWarning] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSelectedMood(defaultMood);
      setWarning(null);
      window.setTimeout(() => {
        textareaRef.current?.focus();
      }, 40);
    }
  }, [isOpen, defaultMood]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const remaining = MAX_THOUGHT_LENGTH - text.length;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const moderation = moderateThoughtText(text);
    if (!moderation.allowed) {
      setWarning(
        moderation.message ??
          'This contains restricted words or personal info. Please keep this space safe.',
      );
      return;
    }

    onSubmitThought(text, selectedMood);
    setText('');
    setWarning(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6 bg-black/75 backdrop-blur-md"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="composer-dialog-title"
        className="animate-modal-in w-full max-w-[580px] bg-[#141416] border border-[#262629] rounded-t-3xl sm:rounded-2xl p-6 sm:p-7"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2
              id="composer-dialog-title"
              className="text-[18px] font-semibold tracking-[-0.02em] text-[#F2F2F2]"
            >
              Drop a thought
            </h2>
            <p className="mt-1 text-[13px] text-[#8A8A8E]">
              Assigned a random ID automatically. Zero identity stored.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close composer"
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#8A8A8E] hover:text-[#F2F2F2] hover:bg-[#1E1E22] transition-colors shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-5">
          {/* Textarea */}
          <div>
            <label htmlFor="thought-input" className="sr-only">
              Write your anonymous thought
            </label>
            <textarea
              id="thought-input"
              ref={textareaRef}
              value={text}
              onChange={(event) => {
                setText(event.target.value);
                if (warning) setWarning(null);
              }}
              maxLength={MAX_THOUGHT_LENGTH}
              rows={5}
              placeholder="Say what you can't say out loud... (English or ગુજરાતી)"
              className="w-full resize-none rounded-xl bg-[#0B0B0C] border border-[#262629] focus:border-[#5C5C62] focus:outline-none px-4 py-3.5 text-[15.5px] leading-[1.65] text-[#F2F2F2] placeholder:text-[#5C5C62] transition-colors"
            />
            <div className="mt-2 flex items-center justify-between text-[12px]">
              <span className="text-[#5C5C62]">
                No names, numbers, links, or hate speech.
              </span>
              <span
                className={`tabular-nums ${
                  remaining <= 20 ? 'text-[#F2F2F2] font-medium' : 'text-[#8A8A8E]'
                }`}
                aria-live="polite"
              >
                {text.length}/{MAX_THOUGHT_LENGTH}
              </span>
            </div>
          </div>

          {/* Inline calm moderation warning */}
          {warning && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl bg-[#1C1718] border border-rose-400/25 px-3.5 py-3 text-[13px] leading-[1.5] text-[#F2D5D8]"
            >
              <AlertCircle
                className="w-4 h-4 text-rose-400 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>{warning}</span>
            </div>
          )}

          {/* Mood selector pills */}
          <div>
            <span className="block text-[12px] font-medium text-[#8A8A8E] mb-2.5">
              Choose a mood
            </span>
            <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Thought mood">
              {MOODS.map((mood) => {
                const active = selectedMood === mood.key;
                return (
                  <button
                    key={mood.key}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setSelectedMood(mood.key)}
                    className={`min-h-[34px] px-3 rounded-full text-[12px] font-medium flex items-center gap-1.5 border transition-colors duration-150 whitespace-nowrap ${
                      active
                        ? 'bg-[#222226] text-[#F2F2F2] border-[#5C5C62]'
                        : 'bg-[#0B0B0C] text-[#8A8A8E] border-[#262629] hover:text-[#F2F2F2] hover:border-[#3A3A3F]'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${mood.dotClass}`}
                      aria-hidden="true"
                    />
                    <span>{mood.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Actions */}
          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="h-11 px-4 rounded-xl text-[13.5px] font-medium text-[#8A8A8E] hover:text-[#F2F2F2] hover:bg-[#1E1E22] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-11 px-5 rounded-xl bg-[#F2F2F2] text-[#0B0B0C] hover:bg-white text-[13.5px] font-medium transition-all duration-150 active:scale-[0.98]"
            >
              Drop Anonymously
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
