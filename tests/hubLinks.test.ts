import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getPublisherConfig } from '../src/config/publisher.ts';
import { getActiveWeeklyBoard } from '../src/content/weekly.ts';
import { createDefaultProgress } from '../src/engine.ts';
import { GAMES_STATUS_KEY, readGameStatus } from '../src/gameStatus.ts';
import { GAME_ID, publishHubStatus } from '../src/persistence.ts';

function createStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  };
}

describe('hub status and links', () => {
  it('publishes a summary for the hub next to other games', () => {
    const storage = createStorage();
    storage.setItem(GAMES_STATUS_KEY, JSON.stringify({ 'find-the-rule': { liveIssue: 1, liveSolved: false, librarySolved: 3, libraryTotal: 10, streak: 0, updatedOn: '2026-11-29' } }));
    const now = new Date('2026-11-30T12:00:00Z');
    const live = getActiveWeeklyBoard(now);
    publishHubStatus({ ...createDefaultProgress(), completedBoardIds: [live.id] }, storage, now);

    const mine = readGameStatus(GAME_ID, storage)!;
    assert.equal(mine.liveSolved, true);
    assert.equal(mine.librarySolved, 0);
    assert.equal(mine.libraryTotal, 8);
    assert.equal(readGameStatus('find-the-rule', storage)?.librarySolved, 3);
  });

  it('tags outbound links with UTM parameters', () => {
    const config = getPublisherConfig();
    for (const url of [config.publishingUrl, config.magazineUrl, config.newsletterUrl]) {
      assert.match(url, /utm_source=games\.poetry\.co\.il/);
      assert.match(url, /utm_campaign=arba/);
    }
    assert.equal(config.sisterGame.weeklyUrl, '/find-the-rule/?mode=weekly');
  });
});
