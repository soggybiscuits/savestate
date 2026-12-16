import test from 'node:test';
import assert from 'node:assert/strict';
import { saves, filterSaves, ranked, wrapIndex, formatCount } from '../src/data.js';

test('search matches game, title and platform without case sensitivity', () => {
  assert.equal(filterSaves(saves, ' ELDEN ').length, 2);
  assert.equal(filterSaves(saves, 'max level')[0].id, 'cyber-phantom');
  assert.ok(filterSaves(saves, 'PS4').length > 0);
  assert.ok(filterSaves(saves, 'PS4').every(s => s.platform === 'PS4'));
  assert.ok(saves.every(s => ['PS4','PS5'].includes(s.platform)));
  assert.equal(filterSaves(saves, 'Elden', 'PS5').length, 1);
  assert.equal(filterSaves(saves, 'Elden', 'PS4').length, 1);
});
test('ranking is descending without mutating fixtures', () => {
  const original = saves.map(s => s.id);
  const result = ranked(saves);
  assert.equal(result[0].id, 'elden-ng');
  assert.ok(result.every((s,i) => !i || result[i-1].downloads >= s.downloads));
  assert.deepEqual(saves.map(s => s.id), original);
});
test('carousel wraps and counts are formatted', () => {
  assert.equal(wrapIndex(-1, 3), 2);
  assert.equal(wrapIndex(3, 3), 0);
  assert.equal(formatCount(24812), '24,812');
});
