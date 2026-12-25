export type MoodKey =
  | 'confession'
  | '3am'
  | 'good-vibe'
  | 'advice'
  | 'vent';

export type FilterKey = 'all' | MoodKey;

export interface MoodDefinition {
  key: MoodKey;
  label: string;
  dotColor: string;
  dotClass: string;
  description: string;
}

export interface Reply {
  id: string;
  anonId: string;
  text: string;
  createdAt: number;
}

export interface Thought {
  id: string;
  anonId: string;
  text: string;
  mood: MoodKey;
  createdAt: number;
  feels: number;
  replies: Reply[];
}

export type ViewMode = 'posts' | 'polls' | 'reels' | 'my';

export type PollChoice = 'a' | 'b' | 'c' | 'd';

export type AmbientMode = 'off' | 'rain' | 'night' | 'vinyl';

export interface PollOption {
  text: string;
  votes: number;
}

export interface BlindPoll {
  id: string;
  question: string;
  optionA: string;
  optionB: string;
  votesA: number;
  votesB: number;
  options?: PollOption[];
  anonId?: string;
  createdAt: number;
}

export interface DailyPrompt {
  id: string;
  dateKey: string;
  question: string;
  hint: string;
}

export interface WordDrop {
  id: string;
  promptId: string;
  anonId: string;
  word: string;
  createdAt: number;
}

export interface MotionCardData {
  id: string;
  anonId: string;
  mood: MoodKey;
  text: string;
  durationLabel: string;
  defaultSound: Exclude<AmbientMode, 'off'>;
}

export interface ModerationResult {
  allowed: boolean;
  reason?: 'empty' | 'too-long' | 'phone' | 'link' | 'restricted';
  message?: string;
}

export interface PersistedState {
  thoughts: Thought[];
  likedIds: string[];
  reportedIds: string[];
  pollVotes: Record<string, PollChoice>;
  polls: BlindPoll[];
  wordDrops: WordDrop[];
  localAnonId: string;
  myThoughtIds: string[];
  myReplyIds: string[];
  myPollIds: string[];
  myWordDropIds: string[];
}
