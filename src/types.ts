export type GroupTier = 1 | 2 | 3 | 4;
export type SessionStatus = 'playing' | 'won' | 'lost';
export type AppView = 'library' | 'play' | 'help';

export interface WordGroup {
  id: string;
  tier: GroupTier;
  title: string;
  words: [string, string, string, string];
  note?: string;
}

export interface BoardDefinition {
  id: string;
  order: number;
  title: string;
  difficultyLabel: string;
  isWeekly?: boolean;
  issueNumber?: number;
  publishAt?: string;
  publishDateLabel?: string;
  editorialNote?: string;
  groups: [WordGroup, WordGroup, WordGroup, WordGroup];
}

export interface GuessRecord {
  words: [string, string, string, string];
  tiers: [GroupTier, GroupTier, GroupTier, GroupTier];
  matchedGroupId: string | null;
  oneAway: boolean;
}

/** The "guess the rule" bonus after a solved board. Missing: not answered yet. */
export type RuleBonusState = 'correct' | 'wrong';

export interface BoardSession {
  boardId: string;
  remainingWords: string[];
  selectedWords: string[];
  solvedGroupIds: string[];
  mistakesLeft: number;
  status: SessionStatus;
  guesses: GuessRecord[];
  ruleBonus?: RuleBonusState;
}

export interface WeeklyStreak {
  lastIssueNumber: number;
  count: number;
  best: number;
}

export interface GameProgress {
  completedBoardIds: string[];
  activeSession: BoardSession | null;
  weeklyStreak: WeeklyStreak;
}

export type SubmitOutcome =
  | { kind: 'incomplete' }
  | { kind: 'duplicate' }
  | { kind: 'solved'; group: WordGroup; won: boolean }
  | { kind: 'one-away'; lost: boolean }
  | { kind: 'wrong'; lost: boolean };

export interface StatusToast {
  tone: 'info' | 'good' | 'warn';
  text: string;
}

export interface AppState {
  view: AppView;
  progress: GameProgress;
  activeBoardId: string | null;
  toast: StatusToast | null;
  shakeSelection: boolean;
  shareNotice: string | null;
  /** Group solved on the latest submit, so only that row plays the entry pop. */
  lastSolvedGroupId?: string | null;
  /** True on touch devices with navigator.share (the OS share sheet). */
  canNativeShare?: boolean;
  /** Help page: the demo video is shown (and playing) only after the reader taps "watch". */
  demoOpen?: boolean;
  /** Right after the last mistake: the board as it was, until the player asks for the solution. */
  lossPause?: { boardId: string; words: string[]; selected: string[] } | null;
}

export interface ValidationIssue {
  scope: string;
  message: string;
}

export const GROUP_SIZE = 4;
export const GROUP_COUNT = 4;
export const BOARD_WORD_COUNT = 16;
export const MAX_MISTAKES = 3;
