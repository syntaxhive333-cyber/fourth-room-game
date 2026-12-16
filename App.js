import React, { useEffect, useRef, useState } from 'react';
import {
  Animated, Image, ImageBackground, Modal, Pressable, ScrollView,
  StyleSheet, Text, Vibration, View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as L from './lib/gameLogic';

const IMG = {
  museum: require('./assets/museum.jpg'), corridor: require('./assets/corridor.jpg'),
  study: require('./assets/study.jpg'), desk: require('./assets/desk.jpg'),
  library: require('./assets/library.jpg'), books: require('./assets/books.jpg'),
  lab: require('./assets/lab.jpg'), vault: require('./assets/vault.jpg'),
  hotel: require('./assets/hotel.jpg'), mansion: require('./assets/mansion.jpg'),
  train: require('./assets/train.jpg'), ship: require('./assets/ship.jpg'),
  notebook: require('./assets/notebook.jpg'), drawers: require('./assets/drawers.jpg'),
  icon: require('./assets/icon.png'),
};
const C = {
  bg: '#1C1814', panel: '#2A231B', panel2: '#352B20', line: '#57452F',
  cream: '#F3EAD8', muted: '#C9B99B', brass: '#C9A24B', brassLight: '#E8C98A',
  wood: '#6B4A2F', red: '#9E3B32', green: '#4E7A4A', charcoal: '#241E17',
};
const SAVE_KEY = 'fourth-room-save-v1';
const clone = (o) => JSON.parse(JSON.stringify(o));

export default function App() {
  const [S, setS] = useState(null);
  const [nav, setNav] = useState({ screen: 'splash' });
  const [toast, setToast] = useState(null);
  const [reward, setReward] = useState(null);      // {title, lines[]}
  const [chest, setChest] = useState(null);        // room id awaiting chest claim
  const [cliff, setCliff] = useState(null);        // room id cliffhanger
  const [hint, setHint] = useState(null);          // {puzzle, level}
  const toastAnim = useRef(new Animated.Value(0)).current;
  const splashAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    (async () => {
      let state = null;
      try {
        const raw = await AsyncStorage.getItem(SAVE_KEY);
        if (raw) state = JSON.parse(raw);
      } catch (e) { /* fresh start */ }
      const today = L.dateKey(new Date());
      if (!state || state.version !== 1) state = L.initialState(today);
      // daily / weekly mission resets
      if (state.missions.dailyDate !== today || !state.missions.dailyBase) {
        state.missions.dailyDate = today;
        state.missions.dailyBase = clone(state.stats);
      }
      const wk = L.weekKey(new Date());
      if (state.missions.weeklyKey !== wk || !state.missions.weeklyBase) {
        state.missions.weeklyKey = wk;
        state.missions.weeklyBase = clone(state.stats);
      }
      setS(state);
      Animated.timing(splashAnim, { toValue: 1, duration: 1400, useNativeDriver: true }).start();
      setTimeout(() => setNav({ screen: 'home' }), 2600);
    })();
  }, []);

  function save(state) { AsyncStorage.setItem(SAVE_KEY, JSON.stringify(state)).catch(() => {}); }
  function buzz(pattern) { if (S && S.vibration) Vibration.vibrate(pattern || 40); }
  function showToast(msg) {
    setToast(msg);
    toastAnim.setValue(0);
    Animated.sequence([
      Animated.timing(toastAnim, { toValue: 1, duration: 220, useNativeDriver: true }),
      Animated.delay(2100),
      Animated.timing(toastAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
    ]).start(() => setToast(null));
  }
  // mutate a draft of state, persist, surface new badges
  function update(fn) {
    setS((prev) => {
      const draft = clone(prev);
      fn(draft);
      const earned = L.earnedBadges(draft);
      const fresh = earned.filter((b) => !draft.badges.includes(b));
      if (fresh.length) {
        draft.badges = earned;
        const names = fresh.map((id) => L.BADGES.find((b) => b.id === id).label).join(', ');
        setTimeout(() => showToast('Badge earned: ' + names), 350);
      }
      save(draft);
      return draft;
    });
  }
  function award(draft, r) {
    if (!r) return;
    draft.coins += r.coins || 0;
    draft.hintTokens += r.hints || 0;
    draft.xp += r.xp || 0;
  }
  function rewardLines(r) {
    const lines = [];
    if (r.coins) lines.push('+' + r.coins + ' coins');
    if (r.hints) lines.push('+' + r.hints + ' hint token' + (r.hints > 1 ? 's' : ''));
    if (r.xp) lines.push('+' + r.xp + ' XP');
    return lines;
  }
  function addClue(draft, id) {
    if (!draft.clues.includes(id)) {
      draft.clues.push(id);
      draft.stats.cluesFound += 1;
      if (!draft.evidence.includes(id)) draft.evidence.push(id);
    }
  }
  function addItem(draft, id) { if (!draft.inventory.includes(id)) draft.inventory.push(id); }
  function go(screen, extra) { setNav(Object.assign({ screen }, extra || {})); }

  if (!S) return <View style={styles.root}><StatusBar style="light" /></View>;

  const ctx = {
    S, update, award, addClue, addItem, go, showToast, buzz,
    setReward, rewardLines, setChest, setCliff, setHint,
  };

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      {nav.screen === 'splash' && <Splash anim={splashAnim} go={go} />}
      {nav.screen === 'home' && <Home {...ctx} />}
      {nav.screen === 'intro' && <Intro {...ctx} />}
      {nav.screen === 'hallway' && <Hallway {...ctx} />}
      {nav.screen === 'room' && <Room {...ctx} room={nav.room} />}
      {nav.screen === 'hidden' && <Hidden {...ctx} />}
      {nav.screen === 'pattern' && <Pattern {...ctx} />}
      {nav.screen === 'code' && <CodeLock {...ctx} />}
      {nav.screen === 'chemical' && <Chemical {...ctx} />}
      {nav.screen === 'vault' && <VaultLock {...ctx} />}
      {nav.screen === 'journal' && <Journal {...ctx} tab={nav.tab || 'clues'} />}
      {nav.screen === 'missions' && <Missions {...ctx} />}
      {nav.screen === 'rewards' && <Rewards {...ctx} />}
      {nav.screen === 'profile' && <Profile {...ctx} />}
      {nav.screen === 'deduction' && <Deduction {...ctx} />}
      {nav.screen === 'solved' && <Solved {...ctx} />}
      {nav.screen === 'teaser' && <Teaser {...ctx} />}

      {toast && (
        <Animated.View style={[styles.toast, { opacity: toastAnim }]}>
          <MaterialCommunityIcons name="bell-ring-outline" size={18} color={C.brassLight} />
          <Text style={styles.toastText}>{toast}</Text>
        </Animated.View>
      )}

      <Modal visible={!!reward} transparent animationType="fade">
        <View style={styles.modalWrap}>
          <View style={styles.modalCard}>
            <MaterialCommunityIcons name="treasure-chest" size={52} color={C.brass} />
            <Text style={styles.modalTitle}>{reward && reward.title}</Text>
            {reward && reward.lines.map((l, i) => <Text key={i} style={styles.rewardLine}>{l}</Text>)}
            <Btn label="Collect" onPress={() => setReward(null)} />
          </View>
        </View>
      </Modal>

      <Modal visible={!!chest} transparent animationType="fade">
        <View style={styles.modalWrap}>
          <View style={styles.modalCard}>
            <MaterialCommunityIcons name="treasure-chest" size={64} color={C.brass} />
            <Text style={styles.modalTitle}>Room complete!</Text>
            <Text style={styles.bodyCenter}>You opened {chest ? L.ROOMS[chest].short : ''}. Open your reward chest.</Text>
            <Btn label="Open chest" onPress={() => {
              const room = chest; setChest(null);
              const r = L.CHEST_REWARDS[room];
              update((d) => { award(d, r); if (!d.flags.chestsClaimed.includes(room)) d.flags.chestsClaimed.push(room); });
              buzz([0, 60, 60, 60]);
              setReward({ title: 'Chest opened', lines: rewardLines(r) });
              setTimeout(() => setCliff(room), 400);
            }} />
          </View>
        </View>
      </Modal>

      <Modal visible={!!cliff && !reward} transparent animationType="fade">
        <View style={styles.modalWrap}>
          <View style={styles.modalCard}>
            <Text style={styles.kicker}>THE STORY CONTINUES</Text>
            <Text style={styles.modalTitle}>{cliff ? L.ROOMS[cliff].name : ''}</Text>
            <Text style={styles.bodyCenter}>{cliff ? L.ROOMS[cliff].cliffhanger : ''}</Text>
            <Btn label="Keep investigating" onPress={() => { setCliff(null); go('hallway'); }} />
          </View>
        </View>
      </Modal>

      <HintModal ctx={ctx} hint={hint} setHint={setHint} />
    </View>
  );
}

function HintModal({ ctx, hint, setHint }) {
  const { S, update, showToast } = ctx;
  if (!hint) return null;
  const levels = L.HINTS[hint.puzzle] || [];
  return (
    <Modal visible transparent animationType="fade">
      <View style={styles.modalWrap}>
        <View style={styles.modalCard}>
          <MaterialCommunityIcons name="lightbulb-on-outline" size={44} color={C.brass} />
          <Text style={styles.modalTitle}>Hint {hint.level > 0 ? hint.level + ' of 3' : ''}</Text>
          {hint.level === 0
            ? <Text style={styles.bodyCenter}>Reveal a hint for 1 hint token? You have {S.hintTokens}.</Text>
            : <Text style={styles.bodyCenter}>{levels[hint.level - 1]}</Text>}
          {hint.level < 3 && (
            <Btn label={S.hintTokens > 0 ? 'Reveal hint ' + (hint.level + 1) + ' (1 token)' : 'Buy token — 50 coins'}
              onPress={() => {
                if (S.hintTokens > 0) {
                  update((d) => { d.hintTokens -= 1; d.hintsUsed += 1; });
                  setHint({ puzzle: hint.puzzle, level: hint.level + 1 });
                } else if (S.coins >= 50) {
                  update((d) => { d.coins -= 50; d.hintTokens += 1; });
                  showToast('Hint token bought');
                } else showToast('Not enough coins — finish missions for more');
              }} />
          )}
          <Pressable onPress={() => setHint(null)} style={{ padding: 10 }}>
            <Text style={styles.linkText}>Close</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

// ---------- shared UI ----------
function Btn({ label, onPress, ghost, icon, disabled }) {
  return (
    <Pressable onPress={disabled ? null : onPress}
      style={[styles.btn, ghost && styles.btnGhost, disabled && styles.btnDisabled]}>
      {icon && <MaterialCommunityIcons name={icon} size={19} color={ghost ? C.brassLight : '#241E17'} />}
      <Text style={[styles.btnText, ghost && styles.btnGhostText]}>{label}</Text>
    </Pressable>
  );
}
function HUD({ ctx, title, back }) {
  const { S, go } = ctx;
  return (
    <View style={styles.hud}>
      <Pressable onPress={() => go(back || 'home')} style={styles.hudBtn}>
        <MaterialCommunityIcons name="arrow-left" size={22} color={C.cream} />
      </Pressable>
      <Text style={styles.hudTitle} numberOfLines={1}>{title}</Text>
      <View style={styles.pill}>
        <MaterialCommunityIcons name="circle-multiple" size={16} color={C.brassLight} />
        <Text style={styles.pillText}>{S.coins}</Text>
      </View>
      <View style={styles.pill}>
        <MaterialCommunityIcons name="lightbulb-on-outline" size={16} color={C.brassLight} />
        <Text style={styles.pillText}>{S.hintTokens}</Text>
      </View>
    </View>
  );
}
function ObjectiveBar({ ctx }) {
  const pct = L.progressPercent(ctx.S.flags);
  return (
    <View style={styles.objective}>
      <MaterialCommunityIcons name="target" size={18} color={C.brassLight} />
      <View style={{ flex: 1 }}>
        <Text style={styles.objectiveText}>Next: {L.nextObjective(ctx.S.flags)}</Text>
        <View style={styles.barTrack}><View style={[styles.barFill, { width: pct + '%' }]} /></View>
      </View>
      <Text style={styles.objectivePct}>{pct}%</Text>
    </View>
  );
}
function InventoryBar({ ctx }) {
  const { S, go } = ctx;
  return (
    <View style={styles.inventory}>
      <Pressable style={styles.invJournal} onPress={() => go('journal')}>
        <MaterialCommunityIcons name="notebook-outline" size={22} color={C.brassLight} />
        <Text style={styles.invLabel}>Journal</Text>
      </Pressable>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1 }}>
        {S.inventory.length === 0 && <Text style={styles.invEmpty}>Inventory empty — search the rooms</Text>}
        {S.inventory.map((id) => (
          <View key={id} style={styles.invSlot}>
            <MaterialCommunityIcons name={L.ITEMS[id].icon} size={24} color={C.brassLight} />
            <Text style={styles.invLabel}>{L.ITEMS[id].label}</Text>
          </View>
        ))}
      </ScrollView>
      <Pressable style={styles.invJournal} onPress={() => go('missions')}>
        <MaterialCommunityIcons name="clipboard-list-outline" size={22} color={C.brassLight} />
        <Text style={styles.invLabel}>Missions</Text>
      </Pressable>
    </View>
  );
}
function Stars({ n, size }) {
  return (
    <View style={{ flexDirection: 'row', gap: 4 }}>
      {[1, 2, 3].map((i) => (
        <MaterialCommunityIcons key={i} name={i <= n ? 'star' : 'star-outline'}
          size={size || 26} color={i <= n ? C.brass : C.muted} />
      ))}
    </View>
  );
}

// ---------- screens ----------
function Splash({ anim, go }) {
  return (
    <Pressable style={{ flex: 1 }} onPress={() => go('home')}>
      <ImageBackground source={IMG.corridor} style={styles.full} imageStyle={{ opacity: 0.55 }}>
        <View style={styles.splashWrap}>
          <Animated.Image source={IMG.icon}
            style={[styles.splashLogo, { opacity: anim, transform: [{ scale: anim.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) }] }]} />
          <Text style={styles.gameTitle}>THE FOURTH ROOM</Text>
          <Text style={styles.gameSub}>M Y S T E R Y   C A S E S</Text>
          <Text style={styles.splashHint}>Four locked rooms. One truth.</Text>
        </View>
      </ImageBackground>
    </Pressable>
  );
}

const CASES = [
  { id: 1, title: 'Case 1 · The Missing Curator', sub: 'A diamond vanishes. A curator disappears. Four rooms hold the truth.', img: 'museum', locked: false },
  { id: 2, title: 'Case 2 · The Haunted Hotel', sub: 'Room 404 has been empty for 30 years. Last night, someone checked in.', img: 'hotel', locked: true },
  { id: 3, title: 'Case 3 · The Night Train', sub: 'A passenger vanished between two stations. The train never stopped.', img: 'train', locked: true },
  { id: 4, title: 'Case 4 · The Old Mansion', sub: 'A will, four heirs, and a locked east wing.', img: 'mansion', locked: true },
  { id: 5, title: 'Case 5 · The Silent Ship', sub: 'The crew is gone. The captain\u2019s log ends mid-sentence.', img: 'ship', locked: true },
];

function Home(ctx) {
  const { S, go, showToast } = ctx;
  const rank = L.rankFor(S.xp);
  const streak = L.streakStatus(S.streak, L.dateKey(new Date()));
  return (
    <View style={styles.screen}>
      <ImageBackground source={IMG.museum} style={styles.homeHeader} imageStyle={{ opacity: 0.6 }}>
        <Text style={styles.gameTitleSmall}>THE FOURTH ROOM</Text>
        <Text style={styles.gameSubSmall}>MYSTERY CASES</Text>
        <View style={styles.homePills}>
          <View style={styles.pill}><MaterialCommunityIcons name="circle-multiple" size={16} color={C.brassLight} /><Text style={styles.pillText}>{S.coins}</Text></View>
          <View style={styles.pill}><MaterialCommunityIcons name="lightbulb-on-outline" size={16} color={C.brassLight} /><Text style={styles.pillText}>{S.hintTokens}</Text></View>
          <View style={styles.pill}><MaterialCommunityIcons name="fire" size={16} color={C.brassLight} /><Text style={styles.pillText}>{S.streak.count} day streak</Text></View>
        </View>
      </ImageBackground>
      <View style={styles.quickRow}>
        <QuickAction icon="clipboard-list-outline" label="Missions" onPress={() => go('missions')} />
        <QuickAction icon="gift-outline" label={streak.canClaim ? 'Rewards ●' : 'Rewards'} onPress={() => go('rewards')} />
        <QuickAction icon="account-badge-outline" label="My Rank" onPress={() => go('profile')} />
        <QuickAction icon="notebook-outline" label="Journal" onPress={() => go('journal')} />
      </View>
      <Text style={styles.rankLine}>{rank.current.name} · {S.xp} XP{rank.next ? ' · next: ' + rank.next.name : ''}</Text>
      <ObjectiveBar ctx={ctx} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 8 }}>
        {CASES.map((c) => (
          <Pressable key={c.id} style={styles.caseCard}
            onPress={() => c.locked ? showToast('Solve the previous case to unlock this one') : go(S.flags.caseStarted ? 'hallway' : 'intro')}>
            <Image source={IMG[c.img]} style={styles.caseImg} />
            <View style={{ flex: 1, padding: 12 }}>
              <Text style={styles.caseTitle}>{c.title}</Text>
              <Text style={styles.bodySmall}>{c.sub}</Text>
              {c.id === 1 && (
                <View style={{ marginTop: 6 }}>
                  <Stars n={S.bestStars} size={18} />
                  <Text style={styles.bodySmall}>{S.flags.solved ? 'Solved — replay for 3 stars' : S.flags.caseStarted ? L.progressPercent(S.flags) + '% complete — continue' : 'Tap to open the case file'}</Text>
                </View>
              )}
            </View>
            <MaterialCommunityIcons name={c.locked ? 'lock' : 'chevron-right'} size={26} color={C.brass} style={{ alignSelf: 'center', marginRight: 10 }} />
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}
function QuickAction({ icon, label, onPress }) {
  return (
    <Pressable style={styles.quick} onPress={onPress}>
      <MaterialCommunityIcons name={icon} size={24} color={C.brassLight} />
      <Text style={styles.invLabel}>{label}</Text>
    </Pressable>
  );
}

function Intro(ctx) {
  const { update, go } = ctx;
  return (
    <View style={styles.screen}>
      <HUD ctx={ctx} title="Case 1 · The Missing Curator" />
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Image source={IMG.museum} style={styles.heroImg} />
        <Text style={styles.h1}>The Star of Alden is gone.</Text>
        <Text style={styles.body}>
          At midnight, the Alden Museum alarm stayed silent — but its most famous diamond vanished,
          and chief curator Dr Eleanor Vane never came home. The police found four locked rooms off
          the east corridor: her Study, the Library, the Laboratory and the Vault.
        </Text>
        <Text style={styles.body}>
          Each room hides a clue. Each clue opens the next door. Find Dr Vane, recover the diamond,
          and name the thief — who, how, and why.
        </Text>
        <Text style={styles.h2}>The suspects</Text>
        {L.SUSPECTS.map((s) => (
          <View key={s.id} style={styles.card}>
            <Text style={styles.cardTitle}>{s.name} — {s.role}</Text>
            <Text style={styles.bodySmall}>{s.detail}</Text>
            <Text style={styles.bodySmall}>Motive: {s.motive}</Text>
          </View>
        ))}
        <Btn label="Enter the east corridor" icon="door-open"
          onPress={() => { update((d) => { d.flags.caseStarted = true; }); go('hallway'); }} />
      </ScrollView>
    </View>
  );
}

const ROOM_META = {
  study: { img: 'study', desc: 'Dr Vane\u2019s desk, her books, and a clock that stopped at the wrong moment.' },
  library: { img: 'library', desc: 'Rows of silent shelves. The visitor log and a small safe wait here.' },
  lab: { img: 'lab', desc: 'Glassware, solvents and the truth about a fingerprint.' },
  vault: { img: 'vault', desc: 'Steel, silence — and something knocking from inside.' },
};

function Hallway(ctx) {
  const { S, go, showToast } = ctx;
  const done = { study: S.flags.patternDone, library: S.flags.libraryCodeDone, lab: S.flags.chemicalDone, vault: S.flags.vaultDone };
  return (
    <View style={styles.screen}>
      <HUD ctx={ctx} title="East Corridor" />
      <ObjectiveBar ctx={ctx} />
      <ImageBackground source={IMG.corridor} style={{ flex: 1 }} imageStyle={{ opacity: 0.75 }}>
        <ScrollView contentContainerStyle={{ padding: 16, justifyContent: 'flex-end', flexGrow: 1 }}>
          {L.ROOM_ORDER.map((room) => {
            const gate = L.canEnterRoom(room, S.flags);
            return (
              <Pressable key={room} style={styles.doorCard}
                onPress={() => gate.ok ? go('room', { room }) : showToast(gate.reason)}>
                <MaterialCommunityIcons name={done[room] ? 'door-open' : gate.ok ? 'door' : 'lock'}
                  size={34} color={done[room] ? C.green : C.brass} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{L.ROOMS[room].name}</Text>
                  <Text style={styles.bodySmall}>{done[room] ? 'Searched — clue secured' : gate.ok ? 'Unlocked — tap to enter' : gate.reason}</Text>
                </View>
                {done[room] && <MaterialCommunityIcons name="check-circle" size={24} color={C.green} />}
              </Pressable>
            );
          })}
          {S.flags.vaultDone && !S.flags.solved && (
            <Btn label="Make the final deduction" icon="gavel" onPress={() => go('deduction')} />
          )}
          {S.flags.solved && <Btn label="Case solved — see your result" icon="trophy-outline" onPress={() => go('solved')} />}
        </ScrollView>
      </ImageBackground>
      <InventoryBar ctx={ctx} />
    </View>
  );
}

function Room(ctx) {
  const { room, S, go, update, addClue, showToast, buzz } = ctx;
  const meta = ROOM_META[room];
  const f = S.flags;
  const actions = {
    study: [
      { label: 'Search the desk (hidden objects)', icon: 'magnify', done: f.hiddenDone, onPress: () => go('hidden') },
      { label: 'Examine the stopped clock', icon: 'clock-outline', done: S.clues.includes('clock'),
        onPress: () => { update((d) => addClue(d, 'clock')); showToast('Clue added: clock stopped at 11:47'); buzz(); } },
      { label: 'Coloured-book pattern lock', icon: 'bookshelf', done: f.patternDone, onPress: () => go('pattern') },
    ],
    library: [
      { label: 'Crack the safe code', icon: 'safe-square-outline', done: f.libraryCodeDone, onPress: () => go('code') },
      { label: 'Read the camera note', icon: 'cctv', done: S.clues.includes('cameraNote'),
        onPress: () => { update((d) => addClue(d, 'cameraNote')); showToast('Clue added: camera maintenance note'); buzz(); } },
    ],
    lab: [
      { label: 'Analyse the solvent (chemical order)', icon: 'flask-outline', done: f.chemicalDone, onPress: () => go('chemical') },
      { label: 'Test Dr Vane\u2019s tea cup', icon: 'cup-outline', done: S.clues.includes('sedative'),
        onPress: () => { update((d) => addClue(d, 'sedative')); showToast('Clue added: sedative trace'); buzz(); } },
    ],
    vault: [
      { label: 'Shine the UV torch on the wall', icon: 'flashlight', done: f.uvDone,
        onPress: () => {
          update((d) => { d.flags.uvDone = true; addClue(d, 'uvPattern'); });
          showToast('UV handprints: Gold, Navy, Emerald, Crimson'); buzz([0, 50, 50, 50]);
        } },
      { label: 'Final vault lock (pattern + code + fingerprint)', icon: 'lock-check-outline', done: f.vaultDone, onPress: () => go('vault') },
    ],
  }[room];
  return (
    <View style={styles.screen}>
      <HUD ctx={ctx} title={L.ROOMS[room].name} back="hallway" />
      <ObjectiveBar ctx={ctx} />
      <ImageBackground source={IMG[meta.img]} style={{ flex: 1 }} imageStyle={{ opacity: 0.9 }}>
        <View style={styles.roomShade}>
          <Text style={styles.roomDesc}>{meta.desc}</Text>
          {actions.map((a, i) => (
            <Pressable key={i} style={styles.actionCard} onPress={a.onPress}>
              <MaterialCommunityIcons name={a.icon} size={28} color={a.done ? C.green : C.brass} />
              <Text style={[styles.actionText, a.done && { color: C.muted }]}>{a.label}</Text>
              {a.done
                ? <MaterialCommunityIcons name="check-circle" size={22} color={C.green} />
                : <MaterialCommunityIcons name="chevron-right" size={22} color={C.brass} />}
            </Pressable>
          ))}
          <Btn label="Back to corridor" ghost icon="door" onPress={() => go('hallway')} />
        </View>
      </ImageBackground>
      <InventoryBar ctx={ctx} />
    </View>
  );
}

// ---------- puzzles ----------
function PuzzleShell(ctx, title, puzzleId, children) {
  return (
    <View style={styles.screen}>
      <HUD ctx={ctx} title={title} back="hallway" />
      <ObjectiveBar ctx={ctx} />
      {children}
      <View style={{ padding: 14 }}>
        <Btn label="Hint" ghost icon="lightbulb-on-outline" onPress={() => ctx.setHint({ puzzle: puzzleId, level: 0 })} />
      </View>
      <InventoryBar ctx={ctx} />
    </View>
  );
}

function Hidden(ctx) {
  const { S, update, addClue, go, showToast, buzz, award, rewardLines, setReward } = ctx;
  const found = S.flags.foundObjects;
  function tap(obj) {
    if (found.includes(obj.id)) return;
    buzz(60);
    const nowFound = found.length + 1;
    update((d) => {
      if (!d.flags.foundObjects.includes(obj.id)) {
        d.flags.foundObjects.push(obj.id);
        d.stats.hiddenFound += 1;
      }
      if (d.flags.foundObjects.length >= 5 && !d.flags.hiddenDone) {
        d.flags.hiddenDone = true;
        d.stats.puzzles += 1;
        addClue(d, 'bookNote');
        award(d, { coins: 40, xp: 30 });
      }
    });
    if (nowFound >= 5) {
      setReward({ title: 'Desk searched — shelf note found', lines: rewardLines({ coins: 40, xp: 30 }).concat(['Clue added: shelf note']) });
      setTimeout(() => go('room', { room: 'study' }), 300);
    } else showToast('Found: ' + obj.label + ' (' + nowFound + '/5)');
  }
  return PuzzleShell(ctx, 'Search the desk', 'hidden', (
    <View style={{ flex: 1 }}>
      <ImageBackground source={IMG.desk} style={{ flex: 1 }}>
        {L.HIDDEN_OBJECTS.map((o) => (
          <Pressable key={o.id} onPress={() => tap(o)}
            style={[styles.hotspot, { left: o.x + '%', top: o.y + '%' }, found.includes(o.id) && styles.hotspotDone]}>
            <MaterialCommunityIcons name={found.includes(o.id) ? 'check' : 'magnify'} size={20} color="#241E17" />
          </Pressable>
        ))}
      </ImageBackground>
      <View style={styles.findList}>
        {L.HIDDEN_OBJECTS.map((o) => (
          <Text key={o.id} style={[styles.findItem, found.includes(o.id) && styles.findDone]}>
            {found.includes(o.id) ? '✓ ' : '• '}{o.label}
          </Text>
        ))}
      </View>
    </View>
  ));
}

const BOOK_COLORS = [
  { id: 'crimson', label: 'Crimson', color: '#8E2F2F' },
  { id: 'emerald', label: 'Emerald', color: '#2F6B4F' },
  { id: 'navy', label: 'Navy', color: '#2C3E63' },
  { id: 'gold', label: 'Gold', color: '#B98A2F' },
  { id: 'violet', label: 'Violet', color: '#5B4A6B' },
];
function Pattern(ctx) {
  const { S, update, addClue, addItem, go, showToast, buzz, award, setChest } = ctx;
  const [seq, setSeq] = useState([]);
  function tap(id) {
    if (S.flags.patternDone) return;
    const next = seq.concat(id);
    const res = L.sequenceProgress(next, L.BOOK_PATTERN);
    if (res === 'wrong') { buzz([0, 80, 40, 80]); showToast('The drawer stays shut. Wrong order.'); setSeq([]); return; }
    buzz(40); setSeq(next);
    if (res === 'complete') {
      update((d) => {
        if (!d.flags.patternDone) {
          d.flags.patternDone = true; d.stats.puzzles += 1; d.stats.roomsOpened += 1;
          addItem(d, 'brassKey'); addItem(d, 'tornPhoto'); addClue(d, 'tornPhoto');
          award(d, { coins: 50, xp: 40 });
        }
      });
      showToast('Drawer open: brass key + torn photograph');
      setTimeout(() => setChest('study'), 500);
    }
  }
  return PuzzleShell(ctx, 'Coloured-book pattern', 'pattern', (
    <ScrollView contentContainerStyle={{ padding: 16 }}>
      <Image source={IMG.books} style={styles.heroImg} />
      <Text style={styles.body}>Pull the books in the order Dr Vane\u2019s shelf note describes. {S.clues.includes('bookNote') ? 'The note is in your journal.' : 'Search the desk first if you need the note.'}</Text>
      <View style={styles.seqDots}>
        {[0, 1, 2, 3].map((i) => <View key={i} style={[styles.seqDot, i < seq.length && styles.seqDotOn]} />)}
      </View>
      <View style={styles.bookRow}>
        {BOOK_COLORS.map((b) => (
          <Pressable key={b.id} onPress={() => tap(b.id)} style={[styles.book, { backgroundColor: b.color }]}>
            <Text style={styles.bookLabel}>{b.label}</Text>
          </Pressable>
        ))}
      </View>
      {S.flags.patternDone && <Btn label="Return to corridor" onPress={() => go('hallway')} />}
    </ScrollView>
  ));
}

function Keypad({ value, onChange, max }) {
  return (
    <View>
      <View style={styles.codeDisplay}>
        {Array.from({ length: max }).map((_, i) => (
          <View key={i} style={styles.codeBox}><Text style={styles.codeDigit}>{value[i] || '·'}</Text></View>
        ))}
      </View>
      <View style={styles.keypad}>
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map((k, i) => (
          <Pressable key={i} style={styles.key} disabled={!k}
            onPress={() => {
              if (k === '⌫') onChange(value.slice(0, -1));
              else if (value.length < max) onChange(value + k);
            }}>
            <Text style={styles.keyText}>{k}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function CodeLock(ctx) {
  const { S, update, addClue, addItem, go, showToast, buzz, award, setChest } = ctx;
  const [guess, setGuess] = useState('');
  const [tries, setTries] = useState([]);
  function submit() {
    if (guess.length !== 4) { showToast('Enter 4 digits'); return; }
    const fb = L.codeFeedback(guess);
    setTries(tries.concat([{ guess, fb }]));
    setGuess('');
    if (fb.solved) {
      buzz([0, 60, 60, 60]);
      update((d) => {
        if (!d.flags.libraryCodeDone) {
          d.flags.libraryCodeDone = true; d.stats.puzzles += 1; d.stats.roomsOpened += 1;
          addItem(d, 'uvTorch'); addItem(d, 'keycard'); addClue(d, 'visitorLog');
          award(d, { coins: 60, xp: 50 });
        }
      });
      showToast('Safe open: UV torch + lab keycard. The log was altered!');
      setTimeout(() => setChest('library'), 500);
    } else { buzz(90); showToast(fb.exact + ' in place · ' + fb.present + ' right digit, wrong place'); }
  }
  return PuzzleShell(ctx, 'Library safe code', 'code', (
    <ScrollView contentContainerStyle={{ padding: 16 }}>
      <Text style={styles.body}>A 4-digit code. Dr Vane used a time she would never forget — something you already found in the Study. Feedback tells you how many digits are in place, and how many are right but misplaced.</Text>
      <Keypad value={guess} onChange={setGuess} max={4} />
      <Btn label="Try code" icon="safe-square-outline" onPress={submit} />
      {tries.slice().reverse().map((t, i) => (
        <Text key={i} style={styles.tryLine}>{t.guess} — {t.fb.exact} in place, {t.fb.present} misplaced</Text>
      ))}
      {S.flags.libraryCodeDone && <Btn label="Return to corridor" ghost onPress={() => go('hallway')} />}
    </ScrollView>
  ));
}

const FLASKS = [
  { id: 'blue', label: 'Blue reagent', color: '#2E5F8A' },
  { id: 'red', label: 'Red reagent', color: '#9E3B32' },
  { id: 'gold', label: 'Gold reagent', color: '#B98A2F' },
  { id: 'green', label: 'Green reagent', color: '#4E7A4A' },
];
function Chemical(ctx) {
  const { S, update, addClue, addItem, go, showToast, buzz, award, setChest } = ctx;
  const [seq, setSeq] = useState([]);
  function tap(id) {
    if (S.flags.chemicalDone) return;
    const next = seq.concat(id);
    const res = L.sequenceProgress(next, L.CHEMICAL_ORDER);
    if (res === 'wrong') { buzz([0, 80, 40, 80]); showToast('The mixture clouds. Wrong order — start again.'); setSeq([]); return; }
    buzz(40); setSeq(next);
    if (res === 'complete') {
      update((d) => {
        if (!d.flags.chemicalDone) {
          d.flags.chemicalDone = true; d.stats.puzzles += 1; d.stats.roomsOpened += 1;
          addItem(d, 'fingerprint'); addClue(d, 'fingerprint');
          award(d, { coins: 70, xp: 60 });
        }
      });
      showToast('Fingerprint developed: NOT Maya\u2019s. It matches Adrian\u2019s resin.');
      setTimeout(() => setChest('lab'), 500);
    }
  }
  return PuzzleShell(ctx, 'Laboratory analysis', 'chemical', (
    <ScrollView contentContainerStyle={{ padding: 16 }}>
      <Image source={IMG.lab} style={styles.heroImg} />
      <Text style={styles.body}>Mix the reagents in the order written on the torn photograph to develop the fingerprint on the solvent bottle.</Text>
      <View style={styles.seqDots}>
        {[0, 1, 2, 3].map((i) => <View key={i} style={[styles.seqDot, i < seq.length && styles.seqDotOn]} />)}
      </View>
      <View style={styles.flaskRow}>
        {FLASKS.map((fl) => (
          <Pressable key={fl.id} onPress={() => tap(fl.id)} style={styles.flask}>
            <View style={[styles.flaskBody, { backgroundColor: fl.color }]}>
              <MaterialCommunityIcons name="flask-outline" size={34} color="#F3EAD8" />
            </View>
            <Text style={styles.invLabel}>{fl.label}</Text>
          </Pressable>
        ))}
      </View>
      {S.flags.chemicalDone && <Btn label="Return to corridor" ghost onPress={() => go('hallway')} />}
    </ScrollView>
  ));
}

function VaultLock(ctx) {
  const { S, update, addClue, addItem, go, showToast, buzz, award, setChest } = ctx;
  const [stage, setStage] = useState(S.flags.vaultDone ? 3 : 0); // 0 pattern, 1 code, 2 fingerprint, 3 done
  const [seq, setSeq] = useState([]);
  const [code, setCode] = useState('');
  function tapPattern(id) {
    const next = seq.concat(id);
    const res = L.sequenceProgress(next, L.VAULT_PATTERN);
    if (res === 'wrong') { buzz([0, 80, 40, 80]); showToast('The dial resets. Follow the UV handprints.'); setSeq([]); return; }
    buzz(40); setSeq(next);
    if (res === 'complete') { showToast('First proof accepted: the reversed pattern'); setStage(1); }
  }
  function submitCode() {
    if (L.codeFeedback(code).solved) { buzz(60); showToast('Second proof accepted: 11:47'); setStage(2); }
    else { buzz(90); showToast('Wrong code. The clock in the Study knows.'); setCode(''); }
  }
  function scan() {
    buzz([0, 60, 60, 120]);
    update((d) => {
      if (!d.flags.vaultDone) {
        d.flags.vaultDone = true; d.stats.puzzles += 1; d.stats.roomsOpened += 1;
        addItem(d, 'diamond'); addClue(d, 'curatorAlive');
        award(d, { coins: 100, xp: 80 });
      }
    });
    setStage(3);
    showToast('Vault open — Dr Vane is alive inside!');
    setTimeout(() => setChest('vault'), 600);
  }
  return PuzzleShell(ctx, 'The final vault lock', 'vault', (
    <ScrollView contentContainerStyle={{ padding: 16 }}>
      <Image source={IMG.vault} style={styles.heroImg} />
      <Text style={styles.body}>Three proofs open this door: the UV pattern, the clock code, and the fingerprint card.</Text>
      <View style={styles.stageRow}>
        {['Pattern', 'Code', 'Fingerprint'].map((label, i) => (
          <View key={label} style={[styles.stageChip, stage > i && styles.stageDone, stage === i && styles.stageNow]}>
            <Text style={styles.stageText}>{stage > i ? '✓ ' : ''}{label}</Text>
          </View>
        ))}
      </View>
      {stage === 0 && (
        <View>
          <Text style={styles.bodySmall}>{S.flags.uvDone ? 'UV handprints: Gold, Navy, Emerald, Crimson.' : 'You have not checked the wall with the UV torch yet.'}</Text>
          <View style={styles.bookRow}>
            {BOOK_COLORS.slice(0, 4).map((b) => (
              <Pressable key={b.id} onPress={() => tapPattern(b.id)} style={[styles.book, { backgroundColor: b.color }]}>
                <Text style={styles.bookLabel}>{b.label}</Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.seqDots}>
            {[0, 1, 2, 3].map((i) => <View key={i} style={[styles.seqDot, i < seq.length && styles.seqDotOn]} />)}
          </View>
        </View>
      )}
      {stage === 1 && (
        <View>
          <Keypad value={code} onChange={setCode} max={4} />
          <Btn label="Enter code" onPress={submitCode} />
        </View>
      )}
      {stage === 2 && (
        <Pressable style={styles.scanner} onPress={scan}>
          <MaterialCommunityIcons name="fingerprint" size={90} color={C.brass} />
          <Text style={styles.bodyCenter}>Press the fingerprint card to the scanner</Text>
        </Pressable>
      )}
      {stage === 3 && (
        <View>
          <Text style={styles.h2}>Dr Vane is alive.</Text>
          <Text style={styles.body}>Locked in the service cell, weak but breathing. The Star of Alden was hidden inside the hollow restoration frame — the thief planned to collect it once police left. Now name him.</Text>
          <Btn label="Make the final deduction" icon="gavel" onPress={() => go('deduction')} />
        </View>
      )}
    </ScrollView>
  ));
}

// ---------- journal / missions / rewards / profile ----------
function Journal(ctx) {
  const { S, go } = ctx;
  const [tab, setTab] = useState(ctx.tab || 'clues');
  return (
    <View style={styles.screen}>
      <HUD ctx={ctx} title="Evidence notebook" back="hallway" />
      <View style={styles.tabRow}>
        {[['clues', 'Clues'], ['items', 'Inventory'], ['suspects', 'Suspects']].map(([id, label]) => (
          <Pressable key={id} onPress={() => setTab(id)} style={[styles.tab, tab === id && styles.tabOn]}>
            <Text style={[styles.tabText, tab === id && styles.tabTextOn]}>{label}</Text>
          </Pressable>
        ))}
      </View>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        {tab === 'clues' && (
          S.clues.length === 0
            ? <Text style={styles.body}>No clues yet. Search the Study desk and examine the clock.</Text>
            : S.clues.map((id) => (
              <View key={id} style={styles.paperCard}>
                <Text style={styles.paperTitle}>{L.CLUES[id].title}</Text>
                <Text style={styles.paperText}>{L.CLUES[id].text}</Text>
                <Text style={styles.paperMeta}>Found in: {L.CLUES[id].room}</Text>
              </View>
            ))
        )}
        {tab === 'items' && (
          S.inventory.length === 0
            ? <Text style={styles.body}>Inventory is empty.</Text>
            : S.inventory.map((id) => (
              <View key={id} style={styles.card}>
                <Text style={styles.cardTitle}>{L.ITEMS[id].label}</Text>
              </View>
            ))
        )}
        {tab === 'suspects' && L.SUSPECTS.map((s) => (
          <View key={s.id} style={styles.paperCard}>
            <Text style={styles.paperTitle}>{s.name} — {s.role}</Text>
            <Text style={styles.paperText}>{s.detail}</Text>
            <Text style={styles.paperText}>Motive: {s.motive}</Text>
            {s.id === 'maya' && S.clues.includes('fingerprint') && <Text style={styles.cleared}>CLEARED by fingerprint evidence</Text>}
            {s.id === 'victor' && S.clues.includes('cameraNote') && <Text style={styles.cleared}>On camera at the front desk all night</Text>}
            {s.id === 'adrian' && S.clues.includes('visitorLog') && <Text style={styles.suspectFlag}>Lied about leaving — still here at 11:52 pm</Text>}
          </View>
        ))}
        <Btn label="Back to corridor" ghost onPress={() => go('hallway')} />
      </ScrollView>
    </View>
  );
}

function MissionRow({ mission, progress, claimed, onClaim }) {
  const done = progress >= mission.target;
  const r = mission.reward;
  const rewardText = [r.coins && r.coins + ' coins', r.hints && r.hints + ' hint', r.xp && r.xp + ' XP'].filter(Boolean).join(' · ');
  return (
    <View style={styles.card}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={styles.cardTitle}>{mission.label}</Text>
        <Text style={styles.bodySmall}>{progress}/{mission.target}</Text>
      </View>
      <View style={styles.barTrack}>
        <View style={[styles.barFill, { width: Math.round((progress / mission.target) * 100) + '%' }]} />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
        <Text style={styles.bodySmall}>Reward: {rewardText}</Text>
        {claimed
          ? <Text style={styles.claimed}>Claimed ✓</Text>
          : <Pressable disabled={!done} onPress={onClaim} style={[styles.claimBtn, !done && styles.btnDisabled]}>
              <Text style={styles.claimText}>Claim</Text>
            </Pressable>}
      </View>
    </View>
  );
}

function Missions(ctx) {
  const { S, update, award, showToast, buzz, rewardLines, setReward } = ctx;
  const today = L.dateKey(new Date());
  const wk = L.weekKey(new Date());
  function claim(key, mission) {
    update((d) => {
      if (d.missions.claimed[key]) return;
      d.missions.claimed[key] = true;
      d.stats.claims += 1;
      award(d, mission.reward);
    });
    buzz([0, 50, 50, 50]);
    setReward({ title: 'Mission complete', lines: rewardLines(mission.reward) });
  }
  return (
    <View style={styles.screen}>
      <HUD ctx={ctx} title="Missions" />
      <ObjectiveBar ctx={ctx} />
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Text style={styles.h2}>Daily missions</Text>
        <Text style={styles.bodySmall}>New tasks every day. Come back tomorrow for more.</Text>
        {L.DAILY_MISSIONS.map((m) => (
          <MissionRow key={m.id} mission={m}
            progress={L.missionProgress(m, S, S.missions.dailyBase)}
            claimed={!!S.missions.claimed['daily:' + m.id + ':' + today]}
            onClaim={() => claim('daily:' + m.id + ':' + today, m)} />
        ))}
        <Text style={styles.h2}>Case missions</Text>
        {L.CASE_MISSIONS.map((m) => (
          <MissionRow key={m.id} mission={m}
            progress={L.missionProgress(m, S, null)}
            claimed={!!S.missions.claimed['case:' + m.id]}
            onClaim={() => claim('case:' + m.id, m)} />
        ))}
        <Text style={styles.h2}>Weekly mission</Text>
        <MissionRow mission={L.WEEKLY_MISSION}
          progress={L.missionProgress(L.WEEKLY_MISSION, S, S.missions.weeklyBase)}
          claimed={!!S.missions.claimed['weekly:' + wk]}
          onClaim={() => claim('weekly:' + wk, L.WEEKLY_MISSION)} />
      </ScrollView>
      <InventoryBar ctx={ctx} />
    </View>
  );
}

function Rewards(ctx) {
  const { S, update, award, showToast, buzz, rewardLines, setReward, setChest } = ctx;
  const today = L.dateKey(new Date());
  const status = L.streakStatus(S.streak, today);
  const unclaimedChests = L.ROOM_ORDER.filter((r) => {
    const doneFlag = { study: 'patternDone', library: 'libraryCodeDone', lab: 'chemicalDone', vault: 'vaultDone' }[r];
    return S.flags[doneFlag] && !S.flags.chestsClaimed.includes(r);
  });
  return (
    <View style={styles.screen}>
      <HUD ctx={ctx} title="Rewards & streak" />
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Text style={styles.h2}>7-day login streak</Text>
        <Text style={styles.bodySmall}>Play every day to grow your streak. Day 7 gives the biggest reward.</Text>
        <View style={styles.streakRow}>
          {L.STREAK_REWARDS.map((coins, i) => {
            const day = i + 1;
            const claimed = day < status.day || (!status.canClaim && day <= S.streak.cycleDay);
            const isToday = status.canClaim && day === status.day;
            return (
              <View key={day} style={[styles.streakDay, isToday && styles.streakToday, claimed && styles.streakClaimed]}>
                <Text style={styles.streakDayLabel}>Day {day}</Text>
                <MaterialCommunityIcons name={claimed ? 'check-circle' : 'circle-multiple'} size={22} color={claimed ? C.green : C.brass} />
                <Text style={styles.streakCoins}>{coins}</Text>
              </View>
            );
          })}
        </View>
        <Text style={styles.body}>Current streak: {S.streak.count} day{S.streak.count === 1 ? '' : 's'}</Text>
        {status.canClaim
          ? <Btn label={'Claim Day ' + status.day + ' reward'} icon="gift-outline" onPress={() => {
              const res = L.claimStreak(S.streak, today);
              if (!res) return;
              update((d) => { d.streak = res.streak; award(d, res.reward); });
              buzz([0, 50, 50, 50]);
              setReward({ title: 'Day ' + res.reward.day + ' streak reward', lines: rewardLines(res.reward) });
            }} />
          : <Text style={styles.bodySmall}>Today\u2019s reward claimed. Come back tomorrow to keep the streak alive.</Text>}
        <Text style={styles.h2}>Reward chests</Text>
        {unclaimedChests.length === 0
          ? <Text style={styles.bodySmall}>No unopened chests. Finish a room to earn one.</Text>
          : unclaimedChests.map((r) => (
            <View key={r} style={styles.card}>
              <Text style={styles.cardTitle}>{L.ROOMS[r].short} chest</Text>
              <Btn label="Open chest" icon="treasure-chest" onPress={() => setChest(r)} />
            </View>
          ))}
        <Text style={styles.h2}>Your balance</Text>
        <View style={styles.card}>
          <Text style={styles.body}>{S.coins} coins · {S.hintTokens} hint tokens · {S.xp} XP</Text>
          <Text style={styles.bodySmall}>Coins buy hint tokens (50 coins) when you are stuck. No energy, no waiting — the story never blocks you.</Text>
        </View>
      </ScrollView>
      <InventoryBar ctx={ctx} />
    </View>
  );
}

function Profile(ctx) {
  const { S, update, go } = ctx;
  const rank = L.rankFor(S.xp);
  return (
    <View style={styles.screen}>
      <HUD ctx={ctx} title="Detective profile" />
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <View style={styles.profileHead}>
          <MaterialCommunityIcons name="account-badge-outline" size={64} color={C.brass} />
          <Text style={styles.h1}>{rank.current.name}</Text>
          <Text style={styles.bodySmall}>{S.xp} XP{rank.next ? ' · ' + (rank.next.xp - S.xp) + ' XP to ' + rank.next.name : ' · highest rank'}</Text>
          <View style={[styles.barTrack, { width: '80%', marginTop: 10 }]}>
            <View style={[styles.barFill, { width: rank.pct + '%' }]} />
          </View>
        </View>
        <View style={styles.statGrid}>
          {[['Cases solved', S.stats.casesSolved], ['Best stars', S.bestStars + ' / 3'],
            ['Puzzles solved', S.stats.puzzles], ['Clues found', S.stats.cluesFound],
            ['Hidden objects', S.stats.hiddenFound], ['Day streak', S.streak.count]].map(([label, v]) => (
            <View key={label} style={styles.statBox}>
              <Text style={styles.statValue}>{v}</Text>
              <Text style={styles.invLabel}>{label}</Text>
            </View>
          ))}
        </View>
        <Text style={styles.h2}>Achievement badges</Text>
        <View style={styles.badgeGrid}>
          {L.BADGES.map((b) => {
            const earned = S.badges.includes(b.id);
            return (
              <View key={b.id} style={[styles.badge, !earned && styles.badgeLocked]}>
                <MaterialCommunityIcons name={earned ? 'medal-outline' : 'lock-outline'} size={30} color={earned ? C.brass : C.muted} />
                <Text style={styles.badgeLabel}>{b.label}</Text>
                <Text style={styles.badgeDesc}>{b.desc}</Text>
              </View>
            );
          })}
        </View>
        <Text style={styles.h2}>Evidence collection</Text>
        {S.evidence.length === 0
          ? <Text style={styles.bodySmall}>Evidence cards you collect will appear here.</Text>
          : S.evidence.map((id) => (
            <View key={id} style={styles.paperCard}>
              <Text style={styles.paperTitle}>{L.CLUES[id].title}</Text>
              <Text style={styles.paperMeta}>{L.CLUES[id].room}</Text>
            </View>
          ))}
        <Text style={styles.h2}>Settings</Text>
        <Pressable style={styles.card} onPress={() => update((d) => { d.vibration = !d.vibration; })}>
          <Text style={styles.cardTitle}>Vibration: {S.vibration ? 'On' : 'Off'}</Text>
          <Text style={styles.bodySmall}>Tap to toggle reward and puzzle vibration.</Text>
        </Pressable>
        <Btn label="Back to cases" ghost onPress={() => go('home')} />
      </ScrollView>
    </View>
  );
}

// ---------- deduction / solved / teaser ----------
function Deduction(ctx) {
  const { S, update, award, go, showToast, buzz, setHint } = ctx;
  const [sel, setSel] = useState({ culprit: null, method: null, motive: null });
  const [feedback, setFeedback] = useState(null);
  function submit() {
    if (!sel.culprit || !sel.method || !sel.motive) { showToast('Choose who, how and why first'); return; }
    const res = L.checkDeduction(sel);
    if (res.solved) {
      buzz([0, 70, 70, 140]);
      update((d) => {
        if (!d.flags.solved) {
          d.flags.solved = true;
          d.stats.casesSolved += 1;
          const stars = L.starsFor(d.hintsUsed, d.wrongDeductions);
          d.lastStars = stars;
          if (stars > d.bestStars) d.bestStars = stars;
          award(d, { coins: 150, hints: 2, xp: 120 });
        }
      });
      go('solved');
    } else {
      buzz([0, 90, 40, 90]);
      update((d) => { d.wrongDeductions += 1; });
      const wrong = [];
      if (!res.parts.culprit) wrong.push('the culprit');
      if (!res.parts.method) wrong.push('the method');
      if (!res.parts.motive) wrong.push('the motive');
      setFeedback('Not quite — check ' + wrong.join(' and ') + ' against your journal evidence. Wrong deductions cost stars.');
    }
  }
  const groups = [['culprit', 'Who did it?'], ['method', 'How did they do it?'], ['motive', 'Why did they do it?']];
  return (
    <View style={styles.screen}>
      <HUD ctx={ctx} title="Final deduction" back="hallway" />
      <ObjectiveBar ctx={ctx} />
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Text style={styles.body}>Dr Vane is safe and the diamond is recovered. Now close the case with evidence — every answer is in your journal.</Text>
        {groups.map(([key, label]) => (
          <View key={key}>
            <Text style={styles.h2}>{label}</Text>
            {L.DEDUCTION_OPTIONS[key].map((o) => (
              <Pressable key={o.id} onPress={() => setSel(Object.assign({}, sel, { [key]: o.id }))}
                style={[styles.option, sel[key] === o.id && styles.optionOn]}>
                <MaterialCommunityIcons name={sel[key] === o.id ? 'radiobox-marked' : 'radiobox-blank'} size={22} color={C.brass} />
                <Text style={styles.optionText}>{o.label}</Text>
              </Pressable>
            ))}
          </View>
        ))}
        {feedback && <Text style={styles.feedback}>{feedback}</Text>}
        <Btn label="Accuse" icon="gavel" onPress={submit} />
        <Btn label="Review journal" ghost icon="notebook-outline" onPress={() => go('journal', { tab: 'suspects' })} />
        <Btn label="Hint" ghost icon="lightbulb-on-outline" onPress={() => setHint({ puzzle: 'deduction', level: 0 })} />
      </ScrollView>
    </View>
  );
}

function Solved(ctx) {
  const { S, update, go } = ctx;
  function replay() {
    update((d) => {
      d.flags = L.initialFlags();
      d.flags.caseStarted = true;
      d.inventory = []; d.clues = [];
      d.hintsUsed = 0; d.wrongDeductions = 0;
    });
    go('hallway');
  }
  return (
    <View style={styles.screen}>
      <HUD ctx={ctx} title="Case solved" />
      <ScrollView contentContainerStyle={{ padding: 16, alignItems: 'center' }}>
        <MaterialCommunityIcons name="trophy-outline" size={76} color={C.brass} />
        <Text style={styles.h1}>Case 1 solved!</Text>
        <Stars n={S.lastStars || S.bestStars} size={44} />
        <Text style={styles.bodyCenter}>
          Adrian Cole copied the brass key while restoring the frame, drugged Dr Vane\u2019s tea,
          locked her in the vault cell and hid the Star of Alden in the hollow frame — ready to
          sell to a private buyer. Your evidence chain caught him.
        </Text>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Rewards earned</Text>
          <Text style={styles.body}>+150 coins · +2 hint tokens · +120 XP</Text>
          <Text style={styles.bodySmall}>Stars: 3 = almost no hints and no wrong accusation. Replay to perfect your score.</Text>
        </View>
        <Btn label="Next case teaser" icon="arrow-right-circle-outline" onPress={() => go('teaser')} />
        <Btn label="Replay Case 1 for 3 stars" ghost icon="replay" onPress={replay} />
        <Btn label="Missions & rewards" ghost icon="clipboard-list-outline" onPress={() => go('missions')} />
        <Btn label="Back to cases" ghost onPress={() => go('home')} />
      </ScrollView>
    </View>
  );
}

function Teaser(ctx) {
  const { go, showToast } = ctx;
  return (
    <View style={styles.screen}>
      <HUD ctx={ctx} title="Case 2 · The Haunted Hotel" back="solved" />
      <ImageBackground source={IMG.hotel} style={{ flex: 1 }} imageStyle={{ opacity: 0.8 }}>
        <View style={styles.roomShade}>
          <Text style={styles.kicker}>NEXT CASE</Text>
          <Text style={styles.h1}>Room 404 checked in.</Text>
          <Text style={styles.body}>
            The Grand Meridian Hotel sealed Room 404 thirty years ago. Last night the night clerk
            logged a guest into it — in handwriting identical to a signature from 1996. Four locked
            rooms wait on the fourth floor.
          </Text>
          <View style={styles.paperCard}>
            <Text style={styles.paperText}>"Detective — you opened my fourth room once. Come and open another. — A friend"</Text>
            <Text style={styles.paperMeta}>Note found inside the recovered diamond frame</Text>
          </View>
          <Btn label="Play next case (coming soon)" icon="lock-outline"
            onPress={() => showToast('Case 2 is in development — finish missions and keep your streak meanwhile')} />
          <Btn label="Back to cases" ghost onPress={() => go('home')} />
        </View>
      </ImageBackground>
      <InventoryBar ctx={ctx} />
    </View>
  );
}

// ---------- styles ----------
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  screen: { flex: 1, backgroundColor: C.bg, paddingTop: 36 },
  full: { flex: 1 },
  splashWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  splashLogo: { width: 190, height: 190, borderRadius: 36, marginBottom: 22 },
  gameTitle: { color: C.cream, fontSize: 34, fontWeight: '800', letterSpacing: 2, textAlign: 'center' },
  gameTitleSmall: { color: C.cream, fontSize: 26, fontWeight: '800', letterSpacing: 2 },
  gameSub: { color: C.brass, fontSize: 15, fontWeight: '700', marginTop: 8 },
  gameSubSmall: { color: C.brassLight, fontSize: 13, fontWeight: '700', letterSpacing: 3, marginTop: 4 },
  splashHint: { color: C.muted, marginTop: 26, fontSize: 15 },
  homeHeader: { padding: 20, paddingBottom: 18 },
  homePills: { flexDirection: 'row', gap: 8, marginTop: 14, flexWrap: 'wrap' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(28,24,20,0.85)', borderWidth: 1, borderColor: C.line, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  pillText: { color: C.cream, fontWeight: '700', fontSize: 13 },
  quickRow: { flexDirection: 'row', paddingHorizontal: 16, paddingTop: 12, gap: 10 },
  quick: { flex: 1, alignItems: 'center', backgroundColor: C.panel, borderWidth: 1, borderColor: C.line, borderRadius: 14, paddingVertical: 10, gap: 4 },
  rankLine: { color: C.muted, paddingHorizontal: 16, paddingTop: 10, fontSize: 13 },
  hud: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: C.charcoal, borderBottomWidth: 1, borderBottomColor: C.line },
  hudBtn: { padding: 4 },
  hudTitle: { flex: 1, color: C.cream, fontSize: 17, fontWeight: '800' },
  objective: { flexDirection: 'row', alignItems: 'center', gap: 10, margin: 12, marginBottom: 4, backgroundColor: C.panel, borderWidth: 1, borderColor: C.line, borderRadius: 14, padding: 10 },
  objectiveText: { color: C.cream, fontSize: 13, fontWeight: '700', marginBottom: 6 },
  objectivePct: { color: C.brassLight, fontWeight: '800' },
  barTrack: { height: 8, backgroundColor: '#171310', borderRadius: 999, overflow: 'hidden' },
  barFill: { height: 8, backgroundColor: C.brass, borderRadius: 999 },
  inventory: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.charcoal, borderTopWidth: 1, borderTopColor: C.line, paddingHorizontal: 10, paddingVertical: 8 },
  invJournal: { alignItems: 'center', width: 58, gap: 2 },
  invSlot: { alignItems: 'center', width: 74, backgroundColor: C.panel, borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingVertical: 7, marginRight: 8, gap: 2 },
  invLabel: { color: C.muted, fontSize: 11, textAlign: 'center' },
  invEmpty: { color: C.muted, fontSize: 12, paddingVertical: 14 },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: C.brass, borderRadius: 14, paddingVertical: 14, paddingHorizontal: 18, marginVertical: 6 },
  btnGhost: { backgroundColor: 'transparent', borderWidth: 1, borderColor: C.brass },
  btnDisabled: { opacity: 0.4 },
  btnText: { color: '#241E17', fontWeight: '800', fontSize: 16 },
  btnGhostText: { color: C.brassLight },
  linkText: { color: C.brassLight, fontWeight: '700' },
  h1: { color: C.cream, fontSize: 26, fontWeight: '800', marginVertical: 10 },
  h2: { color: C.brassLight, fontSize: 18, fontWeight: '800', marginTop: 18, marginBottom: 8 },
  kicker: { color: C.brass, fontWeight: '800', letterSpacing: 2, fontSize: 12 },
  body: { color: C.cream, fontSize: 15, lineHeight: 22, marginVertical: 6 },
  bodySmall: { color: C.muted, fontSize: 13, lineHeight: 18, marginVertical: 3 },
  bodyCenter: { color: C.cream, fontSize: 15, lineHeight: 22, textAlign: 'center', marginVertical: 8 },
  heroImg: { width: '100%', height: 210, borderRadius: 16, marginBottom: 8 },
  card: { backgroundColor: C.panel, borderWidth: 1, borderColor: C.line, borderRadius: 14, padding: 14, marginVertical: 6, width: '100%' },
  cardTitle: { color: C.cream, fontSize: 16, fontWeight: '800', marginBottom: 4 },
  caseCard: { flexDirection: 'row', backgroundColor: C.panel, borderWidth: 1, borderColor: C.line, borderRadius: 16, overflow: 'hidden', marginBottom: 12 },
  caseImg: { width: 96, height: 128 },
  caseTitle: { color: C.cream, fontSize: 16, fontWeight: '800' },
  doorCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: 'rgba(36,30,23,0.94)', borderWidth: 1, borderColor: C.line, borderRadius: 16, padding: 14, marginBottom: 10 },
  roomShade: { flex: 1, justifyContent: 'flex-end', padding: 16, backgroundColor: 'rgba(20,16,12,0.35)' },
  roomDesc: { color: C.cream, fontSize: 15, lineHeight: 21, backgroundColor: 'rgba(28,24,20,0.88)', borderRadius: 12, padding: 12, marginBottom: 10 },
  actionCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: 'rgba(42,35,27,0.96)', borderWidth: 1, borderColor: C.line, borderRadius: 14, padding: 14, marginBottom: 10 },
  actionText: { flex: 1, color: C.cream, fontSize: 15, fontWeight: '700' },
  hotspot: { position: 'absolute', width: 44, height: 44, marginLeft: -22, marginTop: -22, borderRadius: 22, backgroundColor: 'rgba(201,162,75,0.92)', borderWidth: 2, borderColor: '#F3EAD8', alignItems: 'center', justifyContent: 'center' },
  hotspotDone: { backgroundColor: 'rgba(78,122,74,0.95)' },
  findList: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, padding: 12, backgroundColor: C.charcoal },
  findItem: { color: C.cream, backgroundColor: C.panel, borderWidth: 1, borderColor: C.line, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5, fontSize: 13, overflow: 'hidden' },
  findDone: { color: C.muted, textDecorationLine: 'line-through' },
  seqDots: { flexDirection: 'row', gap: 8, justifyContent: 'center', marginVertical: 14 },
  seqDot: { width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: C.brass },
  seqDotOn: { backgroundColor: C.brass },
  bookRow: { flexDirection: 'row', gap: 8, justifyContent: 'center', marginVertical: 8 },
  book: { flex: 1, height: 150, borderRadius: 8, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 12, borderWidth: 1, borderColor: 'rgba(243,234,216,0.35)' },
  bookLabel: { color: '#F3EAD8', fontWeight: '800', fontSize: 12, transform: [{ rotate: '-90deg' }], width: 90, textAlign: 'center' },
  codeDisplay: { flexDirection: 'row', gap: 10, justifyContent: 'center', marginVertical: 16 },
  codeBox: { width: 56, height: 68, borderRadius: 12, backgroundColor: '#171310', borderWidth: 1, borderColor: C.brass, alignItems: 'center', justifyContent: 'center' },
  codeDigit: { color: C.brassLight, fontSize: 32, fontWeight: '800' },
  keypad: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginBottom: 10 },
  key: { width: '28%', height: 58, borderRadius: 14, backgroundColor: C.panel2, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  keyText: { color: C.cream, fontSize: 22, fontWeight: '800' },
  tryLine: { color: C.muted, fontSize: 14, paddingVertical: 4, textAlign: 'center' },
  flaskRow: { flexDirection: 'row', gap: 10, justifyContent: 'center', marginVertical: 10 },
  flask: { alignItems: 'center', gap: 6, flex: 1 },
  flaskBody: { width: 68, height: 88, borderRadius: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(243,234,216,0.4)' },
  stageRow: { flexDirection: 'row', gap: 8, marginVertical: 12 },
  stageChip: { flex: 1, borderRadius: 999, borderWidth: 1, borderColor: C.line, paddingVertical: 8, alignItems: 'center', backgroundColor: C.panel },
  stageNow: { borderColor: C.brass, backgroundColor: C.panel2 },
  stageDone: { backgroundColor: '#2E4429', borderColor: C.green },
  stageText: { color: C.cream, fontWeight: '700', fontSize: 13 },
  scanner: { alignItems: 'center', backgroundColor: C.panel, borderWidth: 1, borderColor: C.brass, borderRadius: 20, padding: 28, marginVertical: 12 },
  tabRow: { flexDirection: 'row', gap: 8, padding: 12, paddingBottom: 0 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.panel },
  tabOn: { backgroundColor: C.brass, borderColor: C.brass },
  tabText: { color: C.muted, fontWeight: '800' },
  tabTextOn: { color: '#241E17' },
  paperCard: { backgroundColor: '#EFE3C8', borderRadius: 6, padding: 14, marginVertical: 6, borderLeftWidth: 5, borderLeftColor: C.brass, width: '100%' },
  paperTitle: { color: '#33291B', fontSize: 16, fontWeight: '800', marginBottom: 4 },
  paperText: { color: '#4A3B28', fontSize: 14, lineHeight: 20 },
  paperMeta: { color: '#8A7452', fontSize: 12, marginTop: 6, fontStyle: 'italic' },
  cleared: { color: C.green, fontWeight: '800', marginTop: 6 },
  suspectFlag: { color: C.red, fontWeight: '800', marginTop: 6 },
  claimBtn: { backgroundColor: C.brass, borderRadius: 10, paddingHorizontal: 16, paddingVertical: 8 },
  claimText: { color: '#241E17', fontWeight: '800' },
  claimed: { color: C.green, fontWeight: '800' },
  streakRow: { flexDirection: 'row', gap: 6, marginVertical: 12 },
  streakDay: { flex: 1, alignItems: 'center', backgroundColor: C.panel, borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingVertical: 10, gap: 4 },
  streakToday: { borderColor: C.brass, backgroundColor: C.panel2 },
  streakClaimed: { opacity: 0.75 },
  streakDayLabel: { color: C.muted, fontSize: 11, fontWeight: '700' },
  streakCoins: { color: C.cream, fontWeight: '800', fontSize: 13 },
  profileHead: { alignItems: 'center', paddingVertical: 10 },
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginVertical: 10 },
  statBox: { width: '31%', alignItems: 'center', backgroundColor: C.panel, borderWidth: 1, borderColor: C.line, borderRadius: 14, paddingVertical: 12, gap: 3 },
  statValue: { color: C.cream, fontSize: 20, fontWeight: '800' },
  badgeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  badge: { width: '48%', alignItems: 'center', backgroundColor: C.panel, borderWidth: 1, borderColor: C.brass, borderRadius: 14, padding: 12, gap: 4 },
  badgeLocked: { borderColor: C.line, opacity: 0.65 },
  badgeLabel: { color: C.cream, fontWeight: '800', fontSize: 14, textAlign: 'center' },
  badgeDesc: { color: C.muted, fontSize: 12, textAlign: 'center' },
  option: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.panel, borderWidth: 1, borderColor: C.line, borderRadius: 14, padding: 14, marginBottom: 8 },
  optionOn: { borderColor: C.brass, backgroundColor: C.panel2 },
  optionText: { flex: 1, color: C.cream, fontSize: 15, lineHeight: 21 },
  feedback: { color: '#E8A49A', fontSize: 14, lineHeight: 20, marginVertical: 8 },
  toast: { position: 'absolute', left: 16, right: 16, bottom: 96, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(36,30,23,0.97)', borderWidth: 1, borderColor: C.brass, borderRadius: 14, padding: 13 },
  toastText: { flex: 1, color: C.cream, fontWeight: '700', fontSize: 14 },
  modalWrap: { flex: 1, backgroundColor: 'rgba(12,10,8,0.78)', alignItems: 'center', justifyContent: 'center', padding: 22 },
  modalCard: { width: '100%', alignItems: 'center', backgroundColor: C.panel, borderWidth: 1, borderColor: C.brass, borderRadius: 22, padding: 24 },
  modalTitle: { color: C.cream, fontSize: 22, fontWeight: '800', textAlign: 'center', marginVertical: 10 },
  rewardLine: { color: C.brassLight, fontSize: 18, fontWeight: '800', marginVertical: 2 },
});
