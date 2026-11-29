import type { BoardDefinition } from '../types.ts';

/**
 * DRAFT weekly boards, awaiting editorial review.
 * -----------------------------------------------
 * These are NOT on the live schedule and are not part of the game bundle.
 * `npm test` validates them as if they were scheduled after WEEKLY_BOARDS.
 *
 * To publish a board after review: cut its entry from this file, paste it at
 * the end of WEEKLY_BOARDS in weekly.ts, run `npm test`, then
 * `npm run package` and upload.
 *
 * Editorial checklist for every board: is there exactly one way to split the
 * 16 words into the four layers? Deliberate decoys are fine (a word that seems
 * to fit two layers) as long as only one full split works.
 */
export const DRAFT_WEEKLY_BOARDS: BoardDefinition[] = [
  // Empty: every draft so far has been reviewed and moved to weekly.ts.
];
