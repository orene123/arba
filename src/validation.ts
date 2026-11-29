import { LIBRARY_BOARDS } from './content/boards.ts';
import { RULE_DECOYS } from './content/rule-decoys.ts';
import {
  WEEKLY_BOARDS,
  WEEKLY_PUBLISH_WEEKDAY,
  WEEKLY_PUBLISH_WEEKDAY_LABEL,
} from './content/weekly.ts';
import {
  BOARD_WORD_COUNT,
  GROUP_COUNT,
  GROUP_SIZE,
  type BoardDefinition,
  type ValidationIssue,
} from './types.ts';
import { normalizeWord } from './utils.ts';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function validateLibraryBoards(boards: BoardDefinition[] = LIBRARY_BOARDS): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (boards.length < 8) {
    issues.push({ scope: 'boards', message: `Expected at least 8 library boards, received ${boards.length}.` });
  }
  const orders = new Set<number>();
  for (const board of boards) {
    if (board.isWeekly) {
      issues.push({ scope: board.id, message: 'Library board must not set isWeekly: true.' });
    }
    if (orders.has(board.order) || board.order < 1) {
      issues.push({ scope: board.id, message: `Invalid or duplicate library board order: ${board.order}.` });
    }
    orders.add(board.order);
  }
  return [...issues, ...validateBoardCollection(boards)];
}

export function validateWeeklyBoards(
  weeklyBoards: BoardDefinition[] = WEEKLY_BOARDS,
  libraryBoards: BoardDefinition[] = LIBRARY_BOARDS,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (weeklyBoards.length === 0) {
    issues.push({ scope: 'weekly', message: 'Expected at least 1 weekly board.' });
    return issues;
  }

  const libraryIds = new Set(libraryBoards.map((board) => board.id));
  const libraryGroupIds = new Set(libraryBoards.flatMap((board) => board.groups.map((group) => group.id)));
  for (const board of weeklyBoards) {
    for (const group of board.groups) {
      if (libraryGroupIds.has(group.id)) {
        issues.push({ scope: `${board.id}:${group.id}`, message: 'Group id is also used on a library board (rule decoys are looked up by group id).' });
      }
    }
  }
  const issueNumbers = new Set<number>();
  const publishDates = new Set<string>();

  for (const board of weeklyBoards) {
    if (!board.isWeekly) {
      issues.push({ scope: board.id, message: 'Weekly board must set isWeekly: true.' });
    }
    if (libraryIds.has(board.id)) {
      issues.push({ scope: board.id, message: 'Weekly board id collides with a library board id.' });
    }
    if (typeof board.issueNumber !== 'number' || board.issueNumber < 1) {
      issues.push({ scope: board.id, message: 'Weekly board must define a positive issueNumber.' });
    } else if (issueNumbers.has(board.issueNumber)) {
      issues.push({ scope: board.id, message: `Duplicate weekly issueNumber ${board.issueNumber}.` });
    } else {
      issueNumbers.add(board.issueNumber);
    }

    if (!board.publishAt || !DATE_RE.test(board.publishAt)) {
      issues.push({ scope: board.id, message: 'Weekly board must define publishAt as YYYY-MM-DD.' });
    } else {
      const [year, month, day] = board.publishAt.split('-').map(Number);
      const parsed = new Date(Date.UTC(year!, month! - 1, day!));
      const validCalendar =
        parsed.getUTCFullYear() === year &&
        parsed.getUTCMonth() === month! - 1 &&
        parsed.getUTCDate() === day;
      if (!validCalendar) {
        issues.push({ scope: board.id, message: `Invalid calendar date publishAt: ${board.publishAt}.` });
      } else if (parsed.getUTCDay() !== WEEKLY_PUBLISH_WEEKDAY) {
        issues.push({
          scope: board.id,
          message: `publishAt (${board.publishAt}) must be a ${WEEKLY_PUBLISH_WEEKDAY_LABEL}.`,
        });
      }
      if (publishDates.has(board.publishAt)) {
        issues.push({ scope: board.id, message: `Duplicate publishAt date ${board.publishAt}.` });
      }
      publishDates.add(board.publishAt);
    }
  }

  const ordered = [...weeklyBoards].sort((a, b) => (a.issueNumber ?? 0) - (b.issueNumber ?? 0));
  for (let idx = 0; idx < ordered.length; idx += 1) {
    const current = ordered[idx]!;
    if (current.issueNumber !== idx + 1) {
      issues.push({ scope: current.id, message: `Expected contiguous issueNumber ${idx + 1}, got ${current.issueNumber}.` });
    }
    if (idx > 0 && current.publishAt && ordered[idx - 1]!.publishAt) {
      if (current.publishAt <= ordered[idx - 1]!.publishAt!) {
        issues.push({ scope: current.id, message: 'Weekly publishAt dates must increase with issueNumber.' });
      }
    }
  }

  return [...issues, ...validateBoardCollection(weeklyBoards)];
}

function validateBoardCollection(boards: BoardDefinition[]): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const boardIds = new Set<string>();
  const allGroupIds = new Set<string>();

  for (const board of boards) {
    if (boardIds.has(board.id)) {
      issues.push({ scope: board.id, message: 'Duplicate board id.' });
    }
    boardIds.add(board.id);

    if (!board.title.trim()) {
      issues.push({ scope: board.id, message: 'Missing board title.' });
    }
    if (board.groups.length !== GROUP_COUNT) {
      issues.push({ scope: board.id, message: `Expected ${GROUP_COUNT} groups, got ${board.groups.length}.` });
    }

    const groupIds = new Set<string>();
    const tiers = new Set<number>();
    const words = new Set<string>();

    for (const group of board.groups) {
      if (groupIds.has(group.id)) {
        issues.push({ scope: `${board.id}:${group.id}`, message: 'Duplicate group id within board.' });
      }
      groupIds.add(group.id);
      if (allGroupIds.has(group.id)) {
        issues.push({ scope: `${board.id}:${group.id}`, message: 'Group id is used on another board (rule decoys are looked up by group id).' });
      }
      allGroupIds.add(group.id);

      if (!group.title.trim()) {
        issues.push({ scope: `${board.id}:${group.id}`, message: 'Missing group title.' });
      }
      if (![1, 2, 3, 4].includes(group.tier)) {
        issues.push({ scope: `${board.id}:${group.id}`, message: `Invalid group tier ${group.tier}.` });
      }
      if (tiers.has(group.tier)) {
        issues.push({ scope: `${board.id}:${group.id}`, message: `Duplicate group tier ${group.tier}.` });
      }
      tiers.add(group.tier);

      const decoys = RULE_DECOYS[group.id];
      if (!decoys || decoys.length !== 2) {
        issues.push({ scope: `${board.id}:${group.id}`, message: 'Missing the two "guess the rule" decoys in content/rule-decoys.ts.' });
      } else {
        const options = [group.title, ...decoys].map((option) => option.trim());
        if (options.some((option) => !option) || new Set(options).size !== 3) {
          issues.push({ scope: `${board.id}:${group.id}`, message: 'Rule decoys must be non-empty, different from each other and from the group title.' });
        }
      }

      if (group.words.length !== GROUP_SIZE) {
        issues.push({ scope: `${board.id}:${group.id}`, message: `Expected ${GROUP_SIZE} words in group.` });
      }

      for (const word of group.words) {
        const normalized = normalizeWord(word);
        if (!normalized) {
          issues.push({ scope: `${board.id}:${group.id}`, message: 'Empty word in group.' });
        } else if (words.has(normalized)) {
          issues.push({ scope: `${board.id}:${group.id}`, message: `Duplicate word "${word}" on board.` });
        } else {
          words.add(normalized);
        }
      }
    }

    if (words.size !== BOARD_WORD_COUNT) {
      issues.push({ scope: board.id, message: `Expected ${BOARD_WORD_COUNT} unique words, got ${words.size}.` });
    }
  }

  return issues;
}
