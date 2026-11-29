import { LIBRARY_BOARDS } from '../src/content/boards.ts';
import { WEEKLY_BOARDS, getIsraelDateKey } from '../src/content/weekly.ts';
import { DRAFT_WEEKLY_BOARDS } from '../src/content/weekly-drafts.ts';
import { validateLibraryBoards, validateWeeklyBoards } from '../src/validation.ts';

const issues = [
  ...validateLibraryBoards(LIBRARY_BOARDS),
  ...validateWeeklyBoards(WEEKLY_BOARDS, LIBRARY_BOARDS),
  // Drafts are checked as if appended to the schedule, so they are ready to publish once approved.
  ...validateWeeklyBoards([...WEEKLY_BOARDS, ...DRAFT_WEEKLY_BOARDS], LIBRARY_BOARDS)
    .filter((issue) => DRAFT_WEEKLY_BOARDS.some((draft) => issue.scope.startsWith(draft.id)) || issue.scope === 'weekly'),
];

if (issues.length > 0) {
  for (const issue of issues) {
    console.error(`[${issue.scope}] ${issue.message}`);
  }
  process.exit(1);
}

const today = getIsraelDateKey();
const upcoming = WEEKLY_BOARDS.filter((board) => (board.publishAt ?? '') > today);
console.log(
  `Validated ${LIBRARY_BOARDS.length} library boards and ${WEEKLY_BOARDS.length} weekly boards (${upcoming.length} scheduled ahead of ${today}).`,
);
if (DRAFT_WEEKLY_BOARDS.length > 0) {
  const first = DRAFT_WEEKLY_BOARDS[0]!;
  const last = DRAFT_WEEKLY_BOARDS.at(-1)!;
  console.log(`Drafts awaiting review (not scheduled): ${DRAFT_WEEKLY_BOARDS.length} boards, #${first.issueNumber} (${first.publishAt}) to #${last.issueNumber} (${last.publishAt}).`);
}
process.exit(0);
