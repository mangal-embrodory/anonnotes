import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Plus, RotateCcw } from 'lucide-react';
import type {
  FilterKey,
  MoodKey,
  PersistedState,
  PollChoice,
  Thought,
  ViewMode,
} from './types';
import { BlindPollCard } from './components/BlindPollCard';
import { ComposerModal } from './components/ComposerModal';
import { DailyPromptBanner } from './components/DailyPromptBanner';
import { MobileBottomNav } from './components/MobileBottomNav';
import { MobileHeader } from './components/MobileHeader';
import { MyView } from './components/MyView';
import { PollsView } from './components/PollsView';
import { ReelsView } from './components/ReelsView';
import { Sidebar } from './components/Sidebar';
import { ThoughtCard } from './components/ThoughtCard';
import { Toast } from './components/Toast';
import {
  applyPollVote,
  createBlindPollRecord,
  createWordDropRecord,
  getDailyPrompt,
} from './utils/features';
import { reelAudio } from './utils/reelAudio';
import { renderAndDownloadStoryCard } from './utils/storyCanvas';
import { loadPersistedState, savePersistedState } from './utils/storage';
import {
  addReplyToThought,
  createReplyRecord,
  createThoughtRecord,
  distributeIntoColumns,
  filterThoughts,
  MOOD_MAP,
  MOODS,
  toggleThoughtFeel,
} from './utils/thoughts';

interface ToastState {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

function useColumnCount(): number {
  const getCount = () => {
    if (typeof window === 'undefined') return 3;
    if (window.innerWidth >= 1280) return 3;
    if (window.innerWidth >= 768) return 2;
    return 1;
  };

  const [columns, setColumns] = useState<number>(getCount);

  useEffect(() => {
    const update = () => setColumns(getCount());
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  return columns;
}

export default function App() {
  const [state, setState] = useState<PersistedState>(() => loadPersistedState());
  const [activeView, setActiveView] = useState<ViewMode>('posts');
  const [activeFilter, setActiveFilter] = useState<FilterKey>('all');
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [, setClockTick] = useState(0);
  const toastTimerRef = useRef<number | null>(null);

  const columnCount = useColumnCount();
  const dailyPrompt = useMemo(() => getDailyPrompt(), []);

  // Persist every state change to localStorage
  useEffect(() => {
    savePersistedState(state);
  }, [state]);

  // Keep audio strictly off whenever user is outside the Reels tab
  useEffect(() => {
    if (activeView !== 'reels') {
      reelAudio.stop();
    }
  }, [activeView]);

  // Gently refresh relative timestamps every 30s
  useEffect(() => {
    const interval = window.setInterval(() => {
      setClockTick((t) => t + 1);
    }, 30_000);
    return () => window.clearInterval(interval);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback((next: ToastState, durationMs = 4200) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast(next);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, durationMs);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const countsByFilter = useMemo<Record<FilterKey, number>>(() => {
    const hiddenSet = new Set(state.reportedIds);
    const counts: Record<FilterKey, number> = {
      all: 0,
      confession: 0,
      '3am': 0,
      'good-vibe': 0,
      advice: 0,
      vent: 0,
    };

    for (const thought of state.thoughts) {
      if (hiddenSet.has(thought.id)) continue;
      counts.all += 1;
      counts[thought.mood] += 1;
    }

    return counts;
  }, [state.thoughts, state.reportedIds]);

  const visibleThoughts = useMemo(
    () => filterThoughts(state.thoughts, activeFilter, state.reportedIds),
    [state.thoughts, activeFilter, state.reportedIds],
  );

  const todayDrops = useMemo(
    () => state.wordDrops.filter((d) => d.promptId === dailyPrompt.id),
    [state.wordDrops, dailyPrompt.id],
  );

  const likedSet = useMemo(() => new Set(state.likedIds), [state.likedIds]);

  const columns = useMemo(
    () => distributeIntoColumns(visibleThoughts, columnCount),
    [visibleThoughts, columnCount],
  );

  const handleToggleFeel = useCallback((thoughtId: string) => {
    setState((prev) => {
      const result = toggleThoughtFeel(prev.thoughts, prev.likedIds, thoughtId);
      return {
        ...prev,
        thoughts: result.thoughts,
        likedIds: result.likedIds,
      };
    });
  }, []);

  const handleDropThought = useCallback(
    (text: string, mood: MoodKey) => {
      const newThought = createThoughtRecord(text, mood);
      setState((prev) => ({
        ...prev,
        thoughts: [newThought, ...prev.thoughts],
        myThoughtIds: [newThought.id, ...prev.myThoughtIds],
      }));

      setActiveView('posts');
      if (activeFilter !== 'all' && activeFilter !== mood) {
        setActiveFilter(mood);
      }

      showToast({ message: `Dropped as ${newThought.anonId}` });
    },
    [activeFilter, showToast],
  );

  const handleAddReply = useCallback(
    (thoughtId: string, text: string) => {
      const reply = createReplyRecord(text);
      setState((prev) => ({
        ...prev,
        thoughts: addReplyToThought(prev.thoughts, thoughtId, reply),
        myReplyIds: [reply.id, ...prev.myReplyIds],
      }));
      showToast({ message: `Perspective added as ${reply.anonId}` });
    },
    [showToast],
  );

  const handleVotePoll = useCallback((pollId: string, choice: PollChoice) => {
    setState((prev) => {
      const result = applyPollVote(prev.polls, prev.pollVotes, pollId, choice);
      return {
        ...prev,
        polls: result.polls,
        pollVotes: result.pollVotes,
      };
    });
  }, []);

  const handleCreatePoll = useCallback(
    (question: string, options: string[]) => {
      const [optionA = '', optionB = '', ...extraOptions] = options;
      setState((prev) => {
        const poll = createBlindPollRecord(
          question,
          optionA,
          optionB,
          Date.now(),
          extraOptions,
          prev.localAnonId,
        );
        return {
          ...prev,
          polls: [poll, ...prev.polls],
          myPollIds: [poll.id, ...prev.myPollIds],
        };
      });
      showToast({ message: `Poll published as ${state.localAnonId}` });
    },
    [showToast, state.localAnonId],
  );

  const handleDropWord = useCallback(
    (word: string) => {
      const drop = createWordDropRecord(dailyPrompt.id, word);
      setState((prev) => ({
        ...prev,
        wordDrops: [drop, ...prev.wordDrops],
        myWordDropIds: [drop.id, ...prev.myWordDropIds],
      }));
      showToast({ message: `Dropped "${drop.word}" as ${drop.anonId}` });
    },
    [dailyPrompt.id, showToast],
  );

  const handleReportThought = useCallback(
    (thought: Thought) => {
      setState((prev) => {
        if (prev.reportedIds.includes(thought.id)) return prev;
        return {
          ...prev,
          reportedIds: [...prev.reportedIds, thought.id],
        };
      });

      showToast(
        {
          message: `Hidden ${thought.anonId} from your feed`,
          actionLabel: 'Undo',
          onAction: () => {
            setState((prev) => ({
              ...prev,
              reportedIds: prev.reportedIds.filter((id) => id !== thought.id),
            }));
          },
        },
        6500,
      );
    },
    [showToast],
  );

  const handleRestoreReported = useCallback(() => {
    setState((prev) => ({ ...prev, reportedIds: [] }));
    showToast({ message: 'Hidden thoughts restored' });
  }, [showToast]);

  const handleRestoreSingleThought = useCallback(
    (thoughtId: string) => {
      setState((prev) => ({
        ...prev,
        reportedIds: prev.reportedIds.filter((id) => id !== thoughtId),
      }));
      showToast({ message: 'Post restored to feed' });
    },
    [showToast],
  );

  const handleDeleteThought = useCallback(
    (thoughtId: string) => {
      setState((prev) => ({
        ...prev,
        thoughts: prev.thoughts.filter((t) => t.id !== thoughtId),
        myThoughtIds: prev.myThoughtIds.filter((id) => id !== thoughtId),
        likedIds: prev.likedIds.filter((id) => id !== thoughtId),
        reportedIds: prev.reportedIds.filter((id) => id !== thoughtId),
      }));
      showToast({ message: 'Thought deleted from this device' });
    },
    [showToast],
  );

  const handleClearMyThoughts = useCallback(() => {
    setState((prev) => {
      const mine = new Set(prev.myThoughtIds);
      return {
        ...prev,
        thoughts: prev.thoughts.filter((t) => !mine.has(t.id)),
        likedIds: prev.likedIds.filter((id) => !mine.has(id)),
        reportedIds: prev.reportedIds.filter((id) => !mine.has(id)),
        myThoughtIds: [],
      };
    });
    showToast({ message: 'Cleared your posted thoughts' });
  }, [showToast]);

  const handleDeletePoll = useCallback(
    (pollId: string) => {
      setState((prev) => {
        const nextVotes = { ...prev.pollVotes };
        delete nextVotes[pollId];
        return {
          ...prev,
          polls: prev.polls.filter((p) => p.id !== pollId),
          myPollIds: prev.myPollIds.filter((id) => id !== pollId),
          pollVotes: nextVotes,
        };
      });
      showToast({ message: 'Poll deleted from this device' });
    },
    [showToast],
  );

  const handleClearMyPolls = useCallback(() => {
    setState((prev) => {
      const mine = new Set(prev.myPollIds);
      const nextVotes: Record<string, PollChoice> = {};
      for (const [id, choice] of Object.entries(prev.pollVotes)) {
        if (!mine.has(id)) nextVotes[id] = choice;
      }
      return {
        ...prev,
        polls: prev.polls.filter((p) => !mine.has(p.id)),
        myPollIds: [],
        pollVotes: nextVotes,
      };
    });
    showToast({ message: 'Cleared your created polls' });
  }, [showToast]);

  const handleShareStory = useCallback(
    async (thought: Thought) => {
      try {
        await renderAndDownloadStoryCard(thought);
        showToast({ message: 'Story card saved (1080×1920 PNG)' });
      } catch {
        showToast({ message: 'Could not generate story image in this browser' });
        throw new Error('Canvas export failed');
      }
    },
    [showToast],
  );

  const activeMoodMeta = activeFilter === 'all' ? null : MOOD_MAP[activeFilter];
  const defaultComposerMood: MoodKey =
    activeFilter === 'all' ? MOODS[1].key : activeFilter;
  const featuredPoll = state.polls[0];

  return (
    <div className="min-h-screen bg-[#0B0B0C] text-[#F2F2F2] flex flex-col lg:flex-row">
      {/* Desktop sidebar */}
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        activeFilter={activeFilter}
        onSelectFilter={setActiveFilter}
        onOpenComposer={() => setIsComposerOpen(true)}
        countsByFilter={countsByFilter}
        pollCount={state.polls.length}
        reportedCount={state.reportedIds.length}
        onRestoreReported={handleRestoreReported}
      />

      {/* Mobile compact sticky header */}
      <MobileHeader />

      {/* Main region */}
      <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 xl:px-10 py-5 lg:py-9 pb-28 lg:pb-16">
        <div className="max-w-[1220px] mx-auto">
          {activeView === 'polls' && (
            <PollsView
              polls={state.polls}
              pollVotes={state.pollVotes}
              localAnonId={state.localAnonId}
              onVote={handleVotePoll}
              onCreatePoll={handleCreatePoll}
            />
          )}

          {activeView === 'my' && (
            <MyView
              localAnonId={state.localAnonId}
              thoughts={state.thoughts}
              polls={state.polls}
              pollVotes={state.pollVotes}
              likedIds={state.likedIds}
              reportedIds={state.reportedIds}
              myThoughtIds={state.myThoughtIds}
              myPollIds={state.myPollIds}
              onDeleteThought={handleDeleteThought}
              onClearMyThoughts={handleClearMyThoughts}
              onDeletePoll={handleDeletePoll}
              onClearMyPolls={handleClearMyPolls}
              onToggleFeel={handleToggleFeel}
              onAddReply={handleAddReply}
              onShareStory={handleShareStory}
              onReportThought={handleReportThought}
              onRestoreThought={handleRestoreSingleThought}
              onRestoreAllReported={handleRestoreReported}
              onOpenComposer={() => setIsComposerOpen(true)}
              onGoToPolls={() => setActiveView('polls')}
            />
          )}

          {activeView === 'reels' && <ReelsView />}

          {activeView === 'posts' && (
            <>
              {/* Mobile in-flow mood filter strip (keeps total sticky chrome <= 15% of viewport) */}
              <nav
                aria-label="Mood filters"
                className="lg:hidden -mx-4 px-4 mb-5 flex items-center gap-2 overflow-x-auto no-scrollbar"
              >
                <button
                  type="button"
                  onClick={() => setActiveFilter('all')}
                  aria-pressed={activeFilter === 'all'}
                  className={`min-h-[36px] px-3.5 rounded-full text-[12.5px] font-medium whitespace-nowrap shrink-0 flex items-center border transition-colors ${
                    activeFilter === 'all'
                      ? 'bg-[#F2F2F2] text-[#0B0B0C] border-[#F2F2F2]'
                      : 'bg-[#141416] text-[#8A8A8E] border-[#262629]'
                  }`}
                >
                  All
                </button>
                {MOODS.map((mood) => {
                  const isActive = activeFilter === mood.key;
                  return (
                    <button
                      key={mood.key}
                      type="button"
                      onClick={() => setActiveFilter(mood.key)}
                      aria-pressed={isActive}
                      className={`min-h-[36px] px-3.5 rounded-full text-[12.5px] font-medium whitespace-nowrap shrink-0 flex items-center gap-2 border transition-colors ${
                        isActive
                          ? 'bg-[#1F1F23] text-[#F2F2F2] border-[#3A3A3F]'
                          : 'bg-[#141416] text-[#8A8A8E] border-[#262629]'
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
              </nav>
              {/* Featured row: Daily Prompt / One-Word Drop + Blind Poll / Split Debate */}
              <div className="mb-7 grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-5">
                <DailyPromptBanner
                  prompt={dailyPrompt}
                  drops={todayDrops}
                  onDropWord={handleDropWord}
                />
                {featuredPoll && (
                  <BlindPollCard
                    poll={featuredPoll}
                    selectedChoice={state.pollVotes[featuredPoll.id]}
                    onVote={handleVotePoll}
                    compact
                  />
                )}
              </div>

              {/* Quiet section heading */}
              <div className="mb-5 flex items-baseline justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2.5">
                    {activeMoodMeta && (
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${activeMoodMeta.dotClass}`}
                        aria-hidden="true"
                      />
                    )}
                    <h2 className="text-[20px] sm:text-[22px] font-semibold tracking-[-0.02em] text-[#F2F2F2] truncate">
                      {activeMoodMeta ? activeMoodMeta.label : 'All thoughts'}
                    </h2>
                  </div>
                  <p className="mt-1 text-[13.5px] text-[#8A8A8E]">
                    {activeMoodMeta
                      ? activeMoodMeta.description
                      : 'Unspoken moments from strangers passing through.'}
                  </p>
                </div>

                <span className="text-[12.5px] text-[#5C5C62] tabular-nums whitespace-nowrap shrink-0">
                  {visibleThoughts.length}{' '}
                  {visibleThoughts.length === 1 ? 'thought' : 'thoughts'}
                </span>
              </div>

              {/* Empty state or responsive Masonry grid */}
              {visibleThoughts.length === 0 ? (
                <section className="rounded-2xl bg-[#141416] border border-[#262629] px-6 py-16 text-center flex flex-col items-center">
                  <p className="text-[16px] font-medium text-[#F2F2F2]">
                    Nothing quiet here right now.
                  </p>
                  <p className="mt-2 max-w-sm text-[13.5px] leading-[1.6] text-[#8A8A8E]">
                    {state.reportedIds.length > 0
                      ? 'Some posts are currently hidden on this device. Restore them or drop a new thought.'
                      : 'Be the first anonymous voice to drop something under this mood.'}
                  </p>
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => setIsComposerOpen(true)}
                      className="h-10 px-5 rounded-xl bg-[#F2F2F2] text-[#0B0B0C] hover:bg-white text-[13.5px] font-medium transition-colors"
                    >
                      Write a Thought
                    </button>
                    {state.reportedIds.length > 0 && (
                      <button
                        type="button"
                        onClick={handleRestoreReported}
                        className="h-10 px-4 rounded-xl border border-[#262629] text-[#8A8A8E] hover:text-[#F2F2F2] hover:border-[#3A3A3F] text-[13.5px] font-medium flex items-center gap-2 transition-colors"
                      >
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                        Restore hidden
                      </button>
                    )}
                  </div>
                </section>
              ) : (
                <div
                  data-testid="thoughts-grid"
                  className="grid gap-4 sm:gap-5 items-start"
                  style={{
                    gridTemplateColumns: `repeat(${columnCount}, minmax(0, 1fr))`,
                  }}
                >
                  {columns.map((colItems, colIndex) => (
                    <div key={colIndex} className="flex flex-col gap-4 sm:gap-5 min-w-0">
                      {colItems.map((thought, rowIndex) => (
                        <ThoughtCard
                          key={thought.id}
                          thought={thought}
                          isLiked={likedSet.has(thought.id)}
                          onToggleFeel={handleToggleFeel}
                          onAddReply={handleAddReply}
                          onShareStory={handleShareStory}
                          onReport={handleReportThought}
                          animationDelayMs={Math.min((colIndex + rowIndex) * 35, 180)}
                        />
                      ))}
                    </div>
                  ))}
                </div>
              )}

              {/* Mobile subtle restore hidden link if any posts are hidden */}
              {state.reportedIds.length > 0 && visibleThoughts.length > 0 && (
                <div className="lg:hidden mt-8 flex justify-center">
                  <button
                    type="button"
                    onClick={handleRestoreReported}
                    className="flex items-center gap-1.5 text-[12.5px] text-[#8A8A8E] hover:text-[#F2F2F2] transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      Restore {state.reportedIds.length} hidden{' '}
                      {state.reportedIds.length === 1 ? 'post' : 'posts'}
                    </span>
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      {/* Mobile 4-tab bottom navigation bar */}
      <MobileBottomNav
        activeView={activeView}
        onSelectView={setActiveView}
      />

      {/* Mobile floating "+" button (above bottom nav, hidden on Reels and My) */}
      {activeView !== 'reels' && activeView !== 'my' && (
        <button
          type="button"
          onClick={() => setIsComposerOpen(true)}
          aria-label="Write a new anonymous thought"
          className="lg:hidden fixed right-4 bottom-[76px] z-30 w-13 h-13 rounded-full bg-[#F2F2F2] text-[#0B0B0C] hover:bg-white shadow-lg shadow-black/50 flex items-center justify-center transition-transform duration-150 active:scale-95"
        >
          <Plus className="w-6 h-6 stroke-[2.2]" aria-hidden="true" />
        </button>
      )}

      {/* Composer modal */}
      <ComposerModal
        isOpen={isComposerOpen}
        defaultMood={defaultComposerMood}
        onClose={() => setIsComposerOpen(false)}
        onSubmitThought={handleDropThought}
      />

      {/* Quiet feedback toast */}
      {toast && (
        <Toast
          message={toast.message}
          actionLabel={toast.actionLabel}
          onAction={toast.onAction}
          onDismiss={dismissToast}
        />
      )}
    </div>
  );
}
