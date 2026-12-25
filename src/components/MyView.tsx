import { useState } from 'react';
import {
  BarChart2,
  Bookmark,
  Layers,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type { BlindPoll, PollChoice, Thought } from '../types';
import { formatRelativeTime, MOOD_MAP } from '../utils/thoughts';
import { getPollOptions } from '../utils/features';
import { ThoughtCard } from './ThoughtCard';

type MySubTab = 'thoughts' | 'polls' | 'saved';

interface MyViewProps {
  localAnonId: string;
  thoughts: Thought[];
  polls: BlindPoll[];
  pollVotes: Record<string, PollChoice>;
  likedIds: string[];
  reportedIds: string[];
  myThoughtIds: string[];
  myPollIds: string[];
  onDeleteThought: (thoughtId: string) => void;
  onClearMyThoughts: () => void;
  onDeletePoll: (pollId: string) => void;
  onClearMyPolls: () => void;
  onToggleFeel: (thoughtId: string) => void;
  onAddReply: (thoughtId: string, text: string) => void;
  onShareStory: (thought: Thought) => Promise<void>;
  onReportThought: (thought: Thought) => void;
  onRestoreThought: (thoughtId: string) => void;
  onRestoreAllReported: () => void;
  onOpenComposer: () => void;
  onGoToPolls: () => void;
}

export function MyView({
  localAnonId,
  thoughts,
  polls,
  pollVotes,
  likedIds,
  reportedIds,
  myThoughtIds,
  myPollIds,
  onDeleteThought,
  onClearMyThoughts,
  onDeletePoll,
  onClearMyPolls,
  onToggleFeel,
  onAddReply,
  onShareStory,
  onReportThought,
  onRestoreThought,
  onRestoreAllReported,
  onOpenComposer,
  onGoToPolls,
}: MyViewProps) {
  const [activeTab, setActiveTab] = useState<MySubTab>('thoughts');

  const likedSet = new Set(likedIds);
  const reportedSet = new Set(reportedIds);
  const myThoughtSet = new Set(myThoughtIds);
  const myPollSet = new Set(myPollIds);

  const myThoughts = thoughts.filter((t) => myThoughtSet.has(t.id));
  const myPolls = polls.filter((p) => myPollSet.has(p.id));
  const savedThoughts = thoughts.filter(
    (t) => likedSet.has(t.id) && !reportedSet.has(t.id),
  );
  const hiddenThoughts = thoughts.filter((t) => reportedSet.has(t.id));

  const tabs: ReadonlyArray<{
    key: MySubTab;
    label: string;
    count: number;
    icon: typeof Layers;
  }> = [
    { key: 'thoughts', label: 'Thoughts', count: myThoughts.length, icon: Layers },
    { key: 'polls', label: 'Polls', count: myPolls.length, icon: BarChart2 },
    {
      key: 'saved',
      label: 'Saved',
      count: savedThoughts.length + hiddenThoughts.length,
      icon: Bookmark,
    },
  ];

  return (
    <section aria-label="My private activity" className="max-w-[920px] mx-auto">
      {/* Quiet anonymous header (no public profile, no name, no photo) */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-[20px] sm:text-[22px] font-semibold tracking-[-0.02em] text-[#F2F2F2]">
            My
          </h2>
          <p className="mt-1 text-[13.5px] text-[#8A8A8E]">
            Only visible on this device. No name, no photo, no public profile.
          </p>
        </div>

        <div className="h-9 px-3.5 rounded-xl bg-[#141416] border border-[#262629] flex items-center gap-2 text-[12.5px] text-[#8A8A8E]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#4ADE80]" aria-hidden="true" />
          <span>Local ID:</span>
          <span className="font-medium text-[#F2F2F2] tabular-nums">{localAnonId}</span>
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3 border-b border-[#262629]">
        <div
          role="tablist"
          aria-label="My local items"
          className="flex items-center gap-1 overflow-x-auto no-scrollbar"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.key)}
                className={`h-11 px-3.5 text-[13.5px] font-medium whitespace-nowrap flex items-center gap-2 border-b-2 transition-colors ${
                  isActive
                    ? 'border-[#F2F2F2] text-[#F2F2F2]'
                    : 'border-transparent text-[#8A8A8E] hover:text-[#D4D4D8]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
                <span className="tabular-nums text-[12px] text-[#5C5C62]">
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="hidden sm:flex items-center shrink-0">
          {activeTab === 'thoughts' && myThoughts.length > 0 && (
            <button
              type="button"
              onClick={onClearMyThoughts}
              className="text-[12.5px] text-[#8A8A8E] hover:text-rose-300 flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear thoughts</span>
            </button>
          )}

          {activeTab === 'polls' && myPolls.length > 0 && (
            <button
              type="button"
              onClick={onClearMyPolls}
              className="text-[12.5px] text-[#8A8A8E] hover:text-rose-300 flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear polls</span>
            </button>
          )}

          {activeTab === 'saved' && hiddenThoughts.length > 0 && (
            <button
              type="button"
              onClick={onRestoreAllReported}
              className="text-[12.5px] text-[#8A8A8E] hover:text-[#F2F2F2] flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Restore hidden</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile action bar (kept separate so tabs never clip at 390px) */}
      {((activeTab === 'thoughts' && myThoughts.length > 0) ||
        (activeTab === 'polls' && myPolls.length > 0) ||
        (activeTab === 'saved' && hiddenThoughts.length > 0)) && (
        <div className="sm:hidden mt-3 flex justify-end">
          {activeTab === 'thoughts' && (
            <button
              type="button"
              onClick={onClearMyThoughts}
              className="text-[12px] text-[#8A8A8E] hover:text-rose-300 flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear all thoughts</span>
            </button>
          )}
          {activeTab === 'polls' && (
            <button
              type="button"
              onClick={onClearMyPolls}
              className="text-[12px] text-[#8A8A8E] hover:text-rose-300 flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear all polls</span>
            </button>
          )}
          {activeTab === 'saved' && (
            <button
              type="button"
              onClick={onRestoreAllReported}
              className="text-[12px] text-[#8A8A8E] hover:text-[#F2F2F2] flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Restore all hidden</span>
            </button>
          )}
        </div>
      )}

      {/* Tab Content */}
      <div className="mt-4 sm:mt-5">
        {activeTab === 'thoughts' &&
          (myThoughts.length === 0 ? (
            <div className="rounded-2xl bg-[#141416] border border-[#262629] px-6 py-12 text-center flex flex-col items-center">
              <p className="text-[15px] font-medium text-[#F2F2F2]">
                No thoughts posted from this device yet.
              </p>
              <p className="mt-1.5 max-w-sm text-[13px] leading-[1.6] text-[#8A8A8E]">
                Any thought you drop anonymously is logged privately here so you can manage or delete it anytime.
              </p>
              <button
                type="button"
                onClick={onOpenComposer}
                className="mt-5 h-10 px-4.5 rounded-xl bg-[#F2F2F2] text-[#0B0B0C] hover:bg-white text-[13.5px] font-medium flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-4 h-4 stroke-[2.2]" aria-hidden="true" />
                <span>Write a Thought</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {myThoughts.map((thought) => {
                const mood = MOOD_MAP[thought.mood];
                return (
                  <article
                    key={thought.id}
                    className="rounded-2xl bg-[#141416] border border-[#262629] p-4 sm:p-5 flex flex-col gap-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#8A8A8E]">
                          <span className="font-medium text-[#D4D4D8]">{thought.anonId}</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatRelativeTime(thought.createdAt)}</span>
                          <span aria-hidden="true">·</span>
                          <span className="flex items-center gap-1.5">
                            <span className={`w-1.5 h-1.5 rounded-full ${mood.dotClass}`} aria-hidden="true" />
                            <span>{mood.label}</span>
                          </span>
                        </div>
                        <p className="mt-2 text-[14.5px] leading-[1.6] text-[#F2F2F2] break-words">
                          {thought.text}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => onDeleteThought(thought.id)}
                        aria-label={`Delete thought ${thought.anonId}`}
                        className="h-9 px-3 rounded-xl border border-[#262629] bg-[#0B0B0C] text-[#8A8A8E] hover:text-rose-300 hover:border-rose-400/35 text-[12px] font-medium flex items-center gap-1.5 shrink-0 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-4 text-[12px] text-[#6E6E74] tabular-nums">
                      <span>{thought.feels} feels</span>
                      <span>{thought.replies.length} replies</span>
                    </div>
                  </article>
                );
              })}
            </div>
          ))}

        {activeTab === 'polls' &&
          (myPolls.length === 0 ? (
            <div className="rounded-2xl bg-[#141416] border border-[#262629] px-6 py-12 text-center flex flex-col items-center">
              <p className="text-[15px] font-medium text-[#F2F2F2]">
                No polls created from this device yet.
              </p>
              <p className="mt-1.5 max-w-sm text-[13px] leading-[1.6] text-[#8A8A8E]">
                Create a 2–4 option poll under the Polls tab and it will be tracked privately here under your local ID.
              </p>
              <button
                type="button"
                onClick={onGoToPolls}
                className="mt-5 h-10 px-4.5 rounded-xl bg-[#F2F2F2] text-[#0B0B0C] hover:bg-white text-[13.5px] font-medium flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-4 h-4 stroke-[2.2]" aria-hidden="true" />
                <span>Create a Poll</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {myPolls.map((poll) => {
                const options = getPollOptions(poll);
                const totalVotes = options.reduce((acc, o) => acc + o.votes, 0);
                const userVote = pollVotes[poll.id];
                return (
                  <article
                    key={poll.id}
                    className="rounded-2xl bg-[#141416] border border-[#262629] p-4 sm:p-5 flex flex-col gap-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#8A8A8E]">
                          <span className="font-medium text-[#D4D4D8]">
                            {poll.anonId ?? localAnonId}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{formatRelativeTime(poll.createdAt)}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {totalVotes} {totalVotes === 1 ? 'vote' : 'votes'}
                          </span>
                        </div>
                        <h3 className="mt-2 text-[15.5px] font-medium text-[#F2F2F2] break-words">
                          {poll.question}
                        </h3>
                      </div>

                      <button
                        type="button"
                        onClick={() => onDeletePoll(poll.id)}
                        aria-label={`Delete poll ${poll.question}`}
                        className="h-9 px-3 rounded-xl border border-[#262629] bg-[#0B0B0C] text-[#8A8A8E] hover:text-rose-300 hover:border-rose-400/35 text-[12px] font-medium flex items-center gap-1.5 shrink-0 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {options.map((opt) => (
                        <span
                          key={opt.key}
                          className={`px-2.5 py-1 rounded-lg border text-[12px] ${
                            userVote === opt.key
                              ? 'border-[#F2F2F2]/50 bg-[#1B1B1E] text-[#F2F2F2]'
                              : 'border-[#262629] bg-[#0B0B0C] text-[#8A8A8E]'
                          }`}
                        >
                          <span className="font-medium mr-1.5 text-[#5C5C62]">
                            {opt.key.toUpperCase()}
                          </span>
                          <span>{opt.text}</span>
                          <span className="ml-1.5 tabular-nums text-[#5C5C62]">
                            ({opt.votes})
                          </span>
                        </span>
                      ))}
                    </div>
                  </article>
                );
              })}
            </div>
          ))}

        {activeTab === 'saved' &&
          (savedThoughts.length === 0 && hiddenThoughts.length === 0 ? (
            <div className="rounded-2xl bg-[#141416] border border-[#262629] px-6 py-12 text-center">
              <p className="text-[15px] font-medium text-[#F2F2F2]">
                No saved items yet.
              </p>
              <p className="mt-1.5 text-[13px] text-[#8A8A8E]">
                Thoughts you feel or hide locally will appear here.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-6">
              {savedThoughts.length > 0 && (
                <div className="flex flex-col gap-3">
                  <h3 className="text-[12.5px] font-medium text-[#8A8A8E]">
                    Felt thoughts ({savedThoughts.length})
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                    {savedThoughts.map((thought) => (
                      <ThoughtCard
                        key={thought.id}
                        thought={thought}
                        isLiked={true}
                        onToggleFeel={onToggleFeel}
                        onAddReply={onAddReply}
                        onShareStory={onShareStory}
                        onReport={onReportThought}
                      />
                    ))}
                  </div>
                </div>
              )}

              {hiddenThoughts.length > 0 && (
                <div className="flex flex-col gap-3">
                  <h3 className="text-[12.5px] font-medium text-[#8A8A8E]">
                    Hidden locally ({hiddenThoughts.length})
                  </h3>
                  {hiddenThoughts.map((thought) => {
                    const mood = MOOD_MAP[thought.mood];
                    return (
                      <div
                        key={thought.id}
                        className="rounded-2xl bg-[#141416] border border-[#262629] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-[12px] text-[#8A8A8E]">
                            <span className="font-medium text-[#D4D4D8]">{thought.anonId}</span>
                            <span aria-hidden="true">·</span>
                            <span>{formatRelativeTime(thought.createdAt)}</span>
                            <span aria-hidden="true">·</span>
                            <span className="flex items-center gap-1.5">
                              <span className={`w-1.5 h-1.5 rounded-full ${mood.dotClass}`} aria-hidden="true" />
                              <span>{mood.label}</span>
                            </span>
                          </div>
                          <p className="mt-1.5 text-[14px] text-[#A1A1AA] line-clamp-2">
                            {thought.text}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRestoreThought(thought.id)}
                          className="h-9 px-3.5 rounded-xl border border-[#262629] bg-[#0B0B0C] text-[#D4D4D8] hover:text-[#F2F2F2] hover:border-[#3A3A3F] text-[12.5px] font-medium flex items-center gap-1.5 shrink-0 self-start sm:self-center transition-colors"
                        >
                          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Restore</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
      </div>
    </section>
  );
}
