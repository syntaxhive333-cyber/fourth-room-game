// The Fourth Room — pure game logic (no React Native imports, unit-testable in Node).
'use strict';

const LIBRARY_CODE = '1147'; // Study clock stopped at 11:47
const BOOK_PATTERN = ['crimson', 'emerald', 'navy', 'gold'];
const CHEMICAL_ORDER = ['blue', 'red', 'gold', 'green']; // written on torn photo back
const VAULT_PATTERN = ['gold', 'navy', 'emerald', 'crimson']; // UV wall pattern = book pattern reversed

const HIDDEN_OBJECTS = [
  { id: 'spectacles', label: 'Reading spectacles', x: 18, y: 30 },
  { id: 'letter', label: 'Sealed letter', x: 76, y: 22 },
  { id: 'pocketwatch', label: 'Pocket watch', x: 30, y: 62 },
  { id: 'glove', label: 'White cotton glove', x: 82, y: 58 },
  { id: 'ticket', label: 'Exhibition ticket stub', x: 52, y: 82 },
];

const SUSPECTS = [
  { id: 'maya', name: 'Maya Chen', role: 'Assistant Curator', motive: 'Argued with Dr Vane about exhibition credit the day before.', detail: 'Last seen leaving at 9:40 pm. Her staff fingerprints are on file.' },
  { id: 'victor', name: 'Victor Hale', role: 'Head of Security', motive: 'Owes money; he asked for a salary advance last month.', detail: 'On duty all night. Signed the camera-maintenance request.' },
  { id: 'adrian', name: 'Adrian Cole', role: 'Art Restorer / Dealer', motive: 'A private buyer offered him a fortune for the Star of Alden.', detail: 'Restored the diamond frame last week. Signed out at "10:15 pm".' },
];

const DEDUCTION = {
  culprit: 'adrian',
  method: 'copied-key',
  motive: 'buyer',
};
const DEDUCTION_OPTIONS = {
  culprit: SUSPECTS.map((s) => ({ id: s.id, label: s.name + ' — ' + s.role })),
  method: [
    { id: 'copied-key', label: 'Copied the brass key during restoration, returned at night, locked Dr Vane in the vault cell' },
    { id: 'window', label: 'Smashed a gallery window and grabbed the diamond' },
    { id: 'inside-help', label: 'Maya handed him the diamond during the exhibition' },
  ],
  motive: [
    { id: 'buyer', label: 'Sell the Star of Alden to a private buyer and clear his debts' },
    { id: 'credit', label: 'Take credit for the exhibition' },
    { id: 'insurance', label: 'Claim the museum insurance money' },
  ],
};

const CLUES = {
  clock: { title: 'Stopped clock — 11:47', text: 'The Study clock stopped at 11:47, knocked during a struggle. Someone was here at 11:47 pm.', room: 'Study' },
  tornPhoto: { title: 'Torn photograph (half)', text: 'Half a photo: Adrian Cole photographing the vault keypad. On the back, in Dr Vane\u2019s hand: "Blue, Red, Gold, Green — test the solvent."', room: 'Study' },
  bookNote: { title: 'Shelf note', text: 'Dr Vane\u2019s shelf note: "Crimson first, emerald second, navy third, gold last — then the drawer remembers."', room: 'Study' },
  visitorLog: { title: 'Altered visitor log', text: 'Under UV light the log-out time was overwritten: Adrian Cole really left at 11:52 pm, not 10:15 pm.', room: 'Library' },
  cameraNote: { title: 'Camera maintenance note', text: 'Victor Hale booked camera maintenance for 11:30 pm — routine, signed two days earlier. He was at the front desk on camera all night.', room: 'Library' },
  fingerprint: { title: 'Fingerprint result', text: 'The print on the solvent bottle is NOT Maya Chen\u2019s. It matches Adrian Cole\u2019s restoration resin. Maya is innocent.', room: 'Laboratory' },
  sedative: { title: 'Sedative trace', text: 'Dr Vane\u2019s tea cup holds a mild sedative — she was drugged, then locked away alive.', room: 'Laboratory' },
  uvPattern: { title: 'UV wall pattern', text: 'UV light reveals four handprints by the vault: Gold, Navy, Emerald, Crimson — the book pattern in reverse.', room: 'Vault' },
  curatorAlive: { title: 'Dr Vane found alive', text: 'Dr Vane was locked in the vault service cell. The diamond was hidden in the hollow restoration frame — Adrian planned to collect it after police left.', room: 'Vault' },
};

const ITEMS = {
  brassKey: { label: 'Brass key', icon: 'key' },
  tornPhoto: { label: 'Torn photo', icon: 'image-broken-variant' },
  uvTorch: { label: 'UV torch', icon: 'flashlight' },
  keycard: { label: 'Lab keycard', icon: 'card-account-details' },
  fingerprint: { label: 'Fingerprint card', icon: 'fingerprint' },
  diamond: { label: 'Star of Alden', icon: 'diamond-stone' },
};

const HINTS = {
  hidden: ['Search the desk scene. Tap the brass markers where something looks out of place.', 'Objects sit near the typewriter, the books, the lamp and the desk edge.', 'Tap each of the 5 brass markers once — spectacles, letter, pocket watch, glove, ticket stub.'],
  pattern: ['Dr Vane left the order in her shelf note. Check your journal.', 'The note names four colours in order, starting with crimson.', 'Tap: Crimson, Emerald, Navy, Gold.'],
  code: ['The code is a time. What did the Study clock show?', 'The clock stopped at 11:47. Four digits, no colon.', 'Enter 1147.'],
  chemical: ['The order is written on the back of the torn photograph.', 'Dr Vane wrote four colours, starting with blue.', 'Tap: Blue, Red, Gold, Green.'],
  vault: ['The vault wants three proofs: pattern, code, fingerprint.', 'UV handprints show the book pattern reversed. The code is the clock time.', 'Pattern: Gold, Navy, Emerald, Crimson. Code: 1147. Then press the fingerprint scanner.'],
  deduction: ['Re-read the fingerprint result and the altered visitor log.', 'Maya is proven innocent. Victor was on camera. Who lied about leaving?', 'Adrian Cole — copied key — sell to a private buyer.'],
};

const ROOM_ORDER = ['study', 'library', 'lab', 'vault'];
const ROOMS = {
  study: { name: 'Room 1 · The Study', short: 'The Study', cliffhanger: 'The drawer held a brass key — and half a photograph of a man at the vault keypad. Who tore it, and where is the other half?' },
  library: { name: 'Room 2 · The Library', short: 'The Library', cliffhanger: 'UV light exposed a lie: Adrian Cole left at 11:52 pm, minutes after the clock stopped. What was he still doing in the museum?' },
  lab: { name: 'Room 3 · The Laboratory', short: 'The Laboratory', cliffhanger: 'Maya is innocent. The solvent print points at the restorer — and Dr Vane was drugged, not taken. She may still be inside this building.' },
  vault: { name: 'Room 4 · The Vault', short: 'The Vault', cliffhanger: 'Behind the steel door, someone is knocking. Three proofs stand between you and the truth.' },
};

function initialFlags() {
  return {
    caseStarted: false, hiddenDone: false, patternDone: false,
    libraryCodeDone: false, chemicalDone: false, uvDone: false,
    vaultDone: false, solved: false,
    foundObjects: [], chestsClaimed: [],
  };
}

function initialState(today) {
  return {
    version: 1,
    coins: 120, hintTokens: 3, xp: 0,
    flags: initialFlags(),
    inventory: [], clues: [], evidence: [], badges: [],
    hintsUsed: 0, wrongDeductions: 0, bestStars: 0, lastStars: 0,
    stats: { puzzles: 0, hiddenFound: 0, roomsOpened: 0, cluesFound: 0, casesSolved: 0, claims: 0 },
    missions: { dailyDate: today || dateKey(new Date()), dailyBase: null, claimed: {} },
    streak: { lastClaimDate: null, count: 0, cycleDay: 0 },
    vibration: true,
  };
}

// ---- puzzles ----
function codeFeedback(guess, code) {
  code = code || LIBRARY_CODE;
  let exact = 0;
  const g = String(guess).split(''), c = String(code).split('');
  const gRest = [], cRest = [];
  for (let i = 0; i < c.length; i++) {
    if (g[i] === c[i]) exact++;
    else { gRest.push(g[i]); cRest.push(c[i]); }
  }
  let present = 0;
  gRest.forEach((d) => {
    const idx = cRest.indexOf(d);
    if (idx >= 0) { present++; cRest.splice(idx, 1); }
  });
  return { exact, present, solved: exact === c.length };
}
function sequenceMatches(seq, target) {
  return seq.length === target.length && seq.every((v, i) => v === target[i]);
}
function sequenceProgress(seq, target) {
  // returns 'wrong' as soon as a step breaks the order, 'complete', or 'ok'
  for (let i = 0; i < seq.length; i++) if (seq[i] !== target[i]) return 'wrong';
  return seq.length === target.length ? 'complete' : 'ok';
}
function checkDeduction(sel) {
  const parts = {
    culprit: sel.culprit === DEDUCTION.culprit,
    method: sel.method === DEDUCTION.method,
    motive: sel.motive === DEDUCTION.motive,
  };
  return { parts, solved: parts.culprit && parts.method && parts.motive };
}
function starsFor(hintsUsed, wrongDeductions) {
  const penalty = hintsUsed + wrongDeductions * 2;
  if (penalty <= 1) return 3;
  if (penalty <= 4) return 2;
  return 1;
}

// ---- progression ----
function canEnterRoom(room, flags) {
  if (room === 'study') return { ok: true };
  if (room === 'library') return flags.patternDone ? { ok: true } : { ok: false, reason: 'Locked. You need the brass key from the Study drawer.' };
  if (room === 'lab') return flags.libraryCodeDone ? { ok: true } : { ok: false, reason: 'Locked. You need the lab keycard from the Library safe.' };
  if (room === 'vault') return flags.chemicalDone ? { ok: true } : { ok: false, reason: 'Sealed. Finish the Laboratory analysis first — the vault scanner needs the fingerprint card.' };
  return { ok: false, reason: 'Unknown room.' };
}
const MILESTONES = ['caseStarted', 'hiddenDone', 'patternDone', 'libraryCodeDone', 'chemicalDone', 'uvDone', 'vaultDone', 'solved'];
function progressPercent(flags) {
  const done = MILESTONES.filter((m) => flags[m]).length;
  return Math.round((done / MILESTONES.length) * 100);
}
function nextObjective(flags) {
  if (!flags.caseStarted) return 'Open Case 1 and read the case file';
  if (!flags.hiddenDone) return 'Search the Study desk — find 5 hidden objects';
  if (!flags.patternDone) return 'Crack the coloured-book pattern in the Study';
  if (!flags.libraryCodeDone) return 'Use the brass key — crack the Library safe code';
  if (!flags.chemicalDone) return 'Analyse the solvent in the Laboratory';
  if (!flags.uvDone) return 'Shine the UV torch by the Vault door';
  if (!flags.vaultDone) return 'Open the Vault: pattern + code + fingerprint';
  if (!flags.solved) return 'Make your final deduction — who, how, why?';
  return 'Case solved — play Case 2 teaser or replay for 3 stars';
}

// ---- ranks / badges ----
const RANKS = [
  { name: 'Rookie Detective', xp: 0 },
  { name: 'Inspector', xp: 300 },
  { name: 'Senior Inspector', xp: 700 },
  { name: 'Master Detective', xp: 1200 },
];
function rankFor(xp) {
  let cur = RANKS[0], next = null;
  for (let i = 0; i < RANKS.length; i++) {
    if (xp >= RANKS[i].xp) { cur = RANKS[i]; next = RANKS[i + 1] || null; }
  }
  const pct = next ? Math.round(((xp - cur.xp) / (next.xp - cur.xp)) * 100) : 100;
  return { current: cur, next, pct };
}
const BADGES = [
  { id: 'first-clue', label: 'First Clue', desc: 'Find your first clue', test: (s) => s.stats.cluesFound >= 1 },
  { id: 'sharp-eyes', label: 'Sharp Eyes', desc: 'Find all 5 hidden objects', test: (s) => s.stats.hiddenFound >= 5 },
  { id: 'code-breaker', label: 'Code Breaker', desc: 'Crack the Library safe', test: (s) => s.flags.libraryCodeDone },
  { id: 'room-opener', label: 'Room Opener', desc: 'Open all four rooms', test: (s) => s.flags.vaultDone },
  { id: 'case-closed', label: 'Case Closed', desc: 'Solve Case 1', test: (s) => s.flags.solved },
  { id: 'perfect', label: 'Perfect Detective', desc: 'Earn 3 stars on a case', test: (s) => s.bestStars >= 3 },
  { id: 'mission-pro', label: 'Mission Pro', desc: 'Claim 5 mission rewards', test: (s) => s.stats.claims >= 5 },
  { id: 'streak-3', label: 'On a Streak', desc: 'Reach a 3-day streak', test: (s) => s.streak.count >= 3 },
];
function earnedBadges(state) {
  return BADGES.filter((b) => { try { return b.test(state); } catch (e) { return false; } }).map((b) => b.id);
}

// ---- dates / streak ----
function dateKey(d) {
  const x = new Date(d);
  return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
}
function daysBetween(aKey, bKey) {
  const a = new Date(aKey + 'T00:00:00'), b = new Date(bKey + 'T00:00:00');
  return Math.round((b - a) / 86400000);
}
const STREAK_REWARDS = [25, 40, 75, 60, 90, 120, 200]; // coins, day 7 also +2 hints
function streakStatus(streak, today) {
  if (!streak.lastClaimDate) return { canClaim: true, day: 1, count: 0 };
  const diff = daysBetween(streak.lastClaimDate, today);
  if (diff <= 0) return { canClaim: false, day: streak.cycleDay, count: streak.count };
  if (diff === 1) return { canClaim: true, day: (streak.cycleDay % 7) + 1, count: streak.count };
  return { canClaim: true, day: 1, count: 0 }; // missed a day: streak restarts
}
function claimStreak(streak, today) {
  const st = streakStatus(streak, today);
  if (!st.canClaim) return null;
  return {
    streak: { lastClaimDate: today, count: st.count + 1, cycleDay: st.day },
    reward: { coins: STREAK_REWARDS[st.day - 1], hints: st.day === 7 ? 2 : 0, day: st.day },
  };
}

// ---- missions ----
const DAILY_MISSIONS = [
  { id: 'daily-puzzle', label: 'Solve 1 puzzle', target: 1, stat: 'puzzles', reward: { coins: 50, xp: 20 } },
  { id: 'daily-clues', label: 'Find 2 clues', target: 2, stat: 'cluesFound', reward: { coins: 40, xp: 15 } },
  { id: 'daily-hidden', label: 'Find 3 hidden objects', target: 3, stat: 'hiddenFound', reward: { coins: 60, hints: 1, xp: 25 } },
];
const CASE_MISSIONS = [
  { id: 'case-hidden', label: 'Find all 5 hidden objects', target: 5, stat: 'hiddenFound', reward: { coins: 80, xp: 30 } },
  { id: 'case-rooms', label: 'Open all 4 rooms', target: 4, stat: 'roomsOpened', reward: { coins: 120, hints: 1, xp: 50 } },
  { id: 'case-solve', label: 'Solve Case 1', target: 1, stat: 'casesSolved', reward: { coins: 200, hints: 2, xp: 100 } },
];
const WEEKLY_MISSION = { id: 'weekly-puzzles', label: 'Solve 5 puzzles this week', target: 5, stat: 'puzzles', reward: { coins: 250, hints: 2, xp: 80 } };

function missionProgress(mission, state, base) {
  const now = state.stats[mission.stat] || 0;
  const from = base && typeof base[mission.stat] === 'number' ? base[mission.stat] : 0;
  return Math.min(mission.target, Math.max(0, now - from));
}
function weekKey(d) {
  const x = new Date(d); const day = (x.getDay() + 6) % 7;
  x.setDate(x.getDate() - day);
  return dateKey(x);
}

const CHEST_REWARDS = {
  study: { coins: 60, hints: 1, xp: 40 },
  library: { coins: 80, hints: 1, xp: 50 },
  lab: { coins: 100, hints: 1, xp: 60 },
  vault: { coins: 150, hints: 2, xp: 80 },
};

module.exports = {
  LIBRARY_CODE, BOOK_PATTERN, CHEMICAL_ORDER, VAULT_PATTERN, HIDDEN_OBJECTS,
  SUSPECTS, DEDUCTION, DEDUCTION_OPTIONS, CLUES, ITEMS, HINTS, ROOMS, ROOM_ORDER,
  initialFlags, initialState, codeFeedback, sequenceMatches, sequenceProgress,
  checkDeduction, starsFor, canEnterRoom, progressPercent, nextObjective,
  RANKS, rankFor, BADGES, earnedBadges, dateKey, daysBetween, STREAK_REWARDS,
  streakStatus, claimStreak, DAILY_MISSIONS, CASE_MISSIONS, WEEKLY_MISSION,
  missionProgress, weekKey, CHEST_REWARDS,
};
