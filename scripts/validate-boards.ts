import { LIBRARY_BOARDS } from '../src/content/boards.ts';
import { WEEKLY_BOARDS, getIsraelDateKey } from '../src/content/weekly.ts';
import { validateLibraryBoards, validateWeeklyBoards } from '../src/validation.ts';

const issues = [
  ...validateLibraryBoards(LIBRARY_BOARDS),
  ...validateWeeklyBoards(WEEKLY_BOARDS, LIBRARY_BOARDS),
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
process.exit(0);
