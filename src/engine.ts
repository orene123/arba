import { currentTime } from './draftPreview.ts';
import { BOARD_BY_ID, LIBRARY_BOARDS } from './content/boards.ts';
import { WEEKLY_BY_ID, getActiveWeeklyBoard, getPublishedWeeklyBoards } from './content/weekly.ts';
import {
  GROUP_COUNT,
  GROUP_SIZE,
  MAX_MISTAKES,
  type BoardDefinition,
  type BoardSession,
  type GameProgress,
  type GroupTier,
  type GuessRecord,
  type SubmitOutcome,
  type WordGroup,
} from './types.ts';
import { normalizeWord, shuffleSeeded } from './utils.ts';
import { createEmptyWeeklyStreak, recordWeeklySolve } from './weeklyStreak.ts';

export function createDefaultProgress(): GameProgress {
  return {
    completedBoardIds: [],
    activeSession: null,
    weeklyStreak: createEmptyWeeklyStreak(),
  };
}

export function getBoardById(boardId: string, now: Date = currentTime()): BoardDefinition | null {
  const library = BOARD_BY_ID.get(boardId);
  if (library) return library;
  const weekly = WEEKLY_BY_ID.get(boardId);
  if (!weekly) return null;
  const published = getPublishedWeeklyBoards(now);
  return published.some((item) => item.id === weekly.id) ? weekly : null;
}

export function getNextLibraryBoard(boardId: string): BoardDefinition | null {
  const current = BOARD_BY_ID.get(boardId);
  if (!current) return null;
  return LIBRARY_BOARDS.find((board) => board.order === current.order + 1) ?? null;
}

export function createBoardSession(board: BoardDefinition): BoardSession {
  const allWords = board.groups.flatMap((group) => group.words);
  return {
    boardId: board.id,
    remainingWords: shuffleSeeded(allWords, `arba:${board.id}`),
    selectedWords: [],
    solvedGroupIds: [],
    mistakesLeft: MAX_MISTAKES,
    status: 'playing',
    guesses: [],
  };
}

export function toggleWordSelection(session: BoardSession, word: string): BoardSession {
  if (session.status !== 'playing') return session;
  if (!session.remainingWords.includes(word)) return session;

  if (session.selectedWords.includes(word)) {
    return {
      ...session,
      selectedWords: session.selectedWords.filter((item) => item !== word),
    };
  }

  if (session.selectedWords.length >= GROUP_SIZE) {
    return session;
  }

  return {
    ...session,
    selectedWords: [...session.selectedWords, word],
  };
}

export function clearSelection(session: BoardSession): BoardSession {
  if (session.selectedWords.length === 0) return session;
  return { ...session, selectedWords: [] };
}

export function shuffleRemainingWords(session: BoardSession, seedSuffix: string): BoardSession {
  if (session.status !== 'playing' || session.remainingWords.length <= 1) return session;
  const shuffled = shuffleSeeded(session.remainingWords, `${session.boardId}:shuffle:${seedSuffix}`);
  // Avoid returning an identical order when shuffling is requested.
  const identical = shuffled.every((word, idx) => word === session.remainingWords[idx]);
  if (identical && shuffled.length >= 2) {
    [shuffled[0], shuffled[1]] = [shuffled[1]!, shuffled[0]!];
  }
  return {
    ...session,
    remainingWords: shuffled,
  };
}

export function submitSelection(
  board: BoardDefinition,
  session: BoardSession,
): { session: BoardSession; outcome: SubmitOutcome } {
  if (session.status !== 'playing' || session.selectedWords.length !== GROUP_SIZE) {
    return { session, outcome: { kind: 'incomplete' } };
  }

  const guessSignature = createGuessSignature(session.selectedWords);
  if (session.guesses.some((entry) => createGuessSignature(entry.words) === guessSignature)) {
    return { session, outcome: { kind: 'duplicate' } };
  }

  const selectedTuple = [
    session.selectedWords[0]!,
    session.selectedWords[1]!,
    session.selectedWords[2]!,
    session.selectedWords[3]!,
  ] as [string, string, string, string];

  const wordToGroup = buildWordGroupMap(board);
  const tiers = selectedTuple.map((word) => wordToGroup.get(normalizeWord(word))?.tier ?? 1) as [
    GroupTier,
    GroupTier,
    GroupTier,
    GroupTier,
  ];

  const groupCounts = new Map<string, number>();
  for (const word of selectedTuple) {
    const group = wordToGroup.get(normalizeWord(word));
    if (group) {
      groupCounts.set(group.id, (groupCounts.get(group.id) ?? 0) + 1);
    }
  }

  let matchedGroup: WordGroup | null = null;
  let oneAway = false;
  for (const group of board.groups) {
    const count = groupCounts.get(group.id) ?? 0;
    if (count === GROUP_SIZE) {
      matchedGroup = group;
      break;
    }
    if (count === GROUP_SIZE - 1) {
      oneAway = true;
    }
  }

  const guessRecord: GuessRecord = {
    words: selectedTuple,
    tiers,
    matchedGroupId: matchedGroup?.id ?? null,
    oneAway,
  };

  if (matchedGroup) {
    const solvedSet = new Set(matchedGroup.words.map(normalizeWord));
    const solvedGroupIds = [...session.solvedGroupIds, matchedGroup.id];
    const remainingWords = session.remainingWords.filter((word) => !solvedSet.has(normalizeWord(word)));
    const won = solvedGroupIds.length >= GROUP_COUNT;

    return {
      session: {
        ...session,
        remainingWords,
        selectedWords: [],
        solvedGroupIds,
        status: won ? 'won' : 'playing',
        guesses: [...session.guesses, guessRecord],
      },
      outcome: { kind: 'solved', group: matchedGroup, won },
    };
  }

  const mistakesLeft = Math.max(0, session.mistakesLeft - 1);
  const lost = mistakesLeft === 0;

  return {
    session: {
      ...session,
      selectedWords: lost ? [] : session.selectedWords,
      remainingWords: lost ? [] : session.remainingWords,
      mistakesLeft,
      status: lost ? 'lost' : 'playing',
      guesses: [...session.guesses, guessRecord],
    },
    outcome: oneAway ? { kind: 'one-away', lost } : { kind: 'wrong', lost },
  };
}

export function markBoardCompleted(
  progress: GameProgress,
  board: BoardDefinition,
  now: Date = currentTime(),
): GameProgress {
  const completedBoardIds = progress.completedBoardIds.includes(board.id)
    ? progress.completedBoardIds
    : [...progress.completedBoardIds, board.id];

  let weeklyStreak = progress.weeklyStreak;
  if (board.isWeekly && typeof board.issueNumber === 'number') {
    const liveWeekly = getActiveWeeklyBoard(now);
    if (typeof liveWeekly.issueNumber === 'number') {
      weeklyStreak = recordWeeklySolve(progress.weeklyStreak, board.issueNumber, liveWeekly.issueNumber);
    }
  }

  return {
    ...progress,
    completedBoardIds,
    weeklyStreak,
  };
}

export function getSolvedGroups(board: BoardDefinition, session: BoardSession): WordGroup[] {
  const byId = new Map(board.groups.map((group) => [group.id, group]));
  const solved: WordGroup[] = [];
  for (const id of session.solvedGroupIds) {
    const group = byId.get(id);
    if (group) solved.push(group);
  }
  return solved;
}

export function getUnsolvedGroups(board: BoardDefinition, session: BoardSession): WordGroup[] {
  const solvedSet = new Set(session.solvedGroupIds);
  return board.groups
    .filter((group) => !solvedSet.has(group.id))
    .sort((a, b) => a.tier - b.tier);
}

function buildWordGroupMap(board: BoardDefinition): Map<string, WordGroup> {
  const map = new Map<string, WordGroup>();
  for (const group of board.groups) {
    for (const word of group.words) {
      map.set(normalizeWord(word), group);
    }
  }
  return map;
}

function createGuessSignature(words: readonly string[]): string {
  return [...words].map(normalizeWord).sort().join('::');
}
