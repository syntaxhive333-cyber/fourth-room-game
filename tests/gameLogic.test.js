const assert = require('assert');
const L = require('../lib/gameLogic');
let passed = 0;
function t(name, fn) { fn(); passed++; console.log('ok -', name); }

t('code feedback exact/present', () => {
  assert.deepStrictEqual(L.codeFeedback('1147'), { exact: 4, present: 0, solved: true });
  assert.deepStrictEqual(L.codeFeedback('1111'), { exact: 2, present: 0, solved: false });
  assert.deepStrictEqual(L.codeFeedback('4711'), { exact: 0, present: 4, solved: false });
  assert.deepStrictEqual(L.codeFeedback('1234'), { exact: 1, present: 1, solved: false });
});
t('book pattern sequence', () => {
  assert.strictEqual(L.sequenceProgress(['crimson', 'emerald'], L.BOOK_PATTERN), 'ok');
  assert.strictEqual(L.sequenceProgress(['crimson', 'navy'], L.BOOK_PATTERN), 'wrong');
  assert.strictEqual(L.sequenceProgress(L.BOOK_PATTERN, L.BOOK_PATTERN), 'complete');
  assert.ok(L.sequenceMatches(L.VAULT_PATTERN, [...L.BOOK_PATTERN].reverse()));
});
t('chemical order', () => {
  assert.strictEqual(L.sequenceProgress(['blue', 'red', 'gold', 'green'], L.CHEMICAL_ORDER), 'complete');
  assert.strictEqual(L.sequenceProgress(['red'], L.CHEMICAL_ORDER), 'wrong');
});
t('room gating chain', () => {
  const f = L.initialFlags();
  assert.ok(L.canEnterRoom('study', f).ok);
  assert.ok(!L.canEnterRoom('library', f).ok);
  f.patternDone = true; assert.ok(L.canEnterRoom('library', f).ok);
  assert.ok(!L.canEnterRoom('lab', f).ok);
  f.libraryCodeDone = true; assert.ok(L.canEnterRoom('lab', f).ok);
  assert.ok(!L.canEnterRoom('vault', f).ok);
  f.chemicalDone = true; assert.ok(L.canEnterRoom('vault', f).ok);
});
t('progress + objective', () => {
  const f = L.initialFlags();
  assert.strictEqual(L.progressPercent(f), 0);
  assert.match(L.nextObjective(f), /Case 1/);
  f.caseStarted = f.hiddenDone = f.patternDone = f.libraryCodeDone = true;
  assert.strictEqual(L.progressPercent(f), 50);
  assert.match(L.nextObjective(f), /Laboratory/);
});
t('deduction', () => {
  assert.ok(L.checkDeduction({ culprit: 'adrian', method: 'copied-key', motive: 'buyer' }).solved);
  const wrong = L.checkDeduction({ culprit: 'maya', method: 'copied-key', motive: 'buyer' });
  assert.ok(!wrong.solved && wrong.parts.method && !wrong.parts.culprit);
});
t('stars', () => {
  assert.strictEqual(L.starsFor(0, 0), 3);
  assert.strictEqual(L.starsFor(2, 0), 2);
  assert.strictEqual(L.starsFor(0, 1), 2);
  assert.strictEqual(L.starsFor(6, 2), 1);
});
t('ranks', () => {
  assert.strictEqual(L.rankFor(0).current.name, 'Rookie Detective');
  assert.strictEqual(L.rankFor(300).current.name, 'Inspector');
  assert.strictEqual(L.rankFor(5000).current.name, 'Master Detective');
  assert.strictEqual(L.rankFor(5000).pct, 100);
});
t('streak claim / next day / missed day', () => {
  let s = { lastClaimDate: null, count: 0, cycleDay: 0 };
  let r = L.claimStreak(s, '2026-12-17');
  assert.strictEqual(r.reward.day, 1); assert.strictEqual(r.streak.count, 1);
  assert.strictEqual(L.claimStreak(r.streak, '2026-12-17'), null);
  r = L.claimStreak(r.streak, '2026-12-18');
  assert.strictEqual(r.reward.day, 2); assert.strictEqual(r.streak.count, 2);
  r = L.claimStreak(r.streak, '2026-12-25');
  assert.strictEqual(r.reward.day, 1); assert.strictEqual(r.streak.count, 1);
});
t('missions progress with daily base', () => {
  const s = L.initialState('2026-12-17');
  s.stats.puzzles = 3;
  assert.strictEqual(L.missionProgress(L.DAILY_MISSIONS[0], s, { puzzles: 2 }), 1);
  assert.strictEqual(L.missionProgress(L.DAILY_MISSIONS[0], s, { puzzles: 3 }), 0);
  assert.strictEqual(L.missionProgress(L.CASE_MISSIONS[2], s, null), 0);
});
t('badges', () => {
  const s = L.initialState('2026-12-17');
  assert.deepStrictEqual(L.earnedBadges(s), []);
  s.stats.cluesFound = 1; s.flags.libraryCodeDone = true;
  assert.ok(L.earnedBadges(s).includes('first-clue'));
  assert.ok(L.earnedBadges(s).includes('code-breaker'));
});
t('dates', () => {
  assert.strictEqual(L.daysBetween('2026-12-17', '2026-12-18'), 1);
  assert.strictEqual(L.dateKey(new Date(2026, 11, 17)), '2026-12-17');
});
console.log('\n' + passed + '/' + passed + ' tests passed');
