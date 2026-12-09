// Persistent game state, saved through the CrazyGames Data module (cloud
// save for logged-in players). Falls back to localStorage without the SDK.
import { sdk } from './sdk.js';

const KEY = 'kaboomacres_save_v1';

export function defaultState() {
  return {
    v: 1,
    coins: 150, gems: 0, level: 1, xp: 0,
    day: 1, dayTime: 0,
    owned: { oldbetsy: true },
    loadout: ['oldbetsy', null],
    throwables: {},
    strikes: {},
    defInv: { scarecrow: 1 },
    defPlaced: [],
    seeds: { carrot: 10, radish: 6 },
    produce: {},
    plots: null,
    upgrades: {},
    perks: {},
    gadgetSel: 0,
    seedSel: 'carrot',
    truck: null,
    stats: { kills: 0, harvested: 0, earned: 0, days: 0, bestCombo: 0, bossKills: 0, shots: 0, thrown: 0, nukes: 0, planted: 0, sold: 0 },
    tut: 0, tutStep: 0, tutStepProg: 0, tutDone: false,
    challenges: null,
    rerolls: 0,
    settings: { sens: 1, vol: 0.8, music: 0.45, fov: 78, quality: 'auto', invertY: false },
    seenEvents: {},
  };
}

export function loadState() {
  try {
    const raw = sdk.getItem(KEY);
    if (!raw) return defaultState();
    const s = JSON.parse(raw);
    const d = defaultState();
    if (s.tutDone === undefined) s.tutDone = (s.tut || 0) >= 7;   // finished the old checklist tutorial
    for (const k in d) if (s[k] === undefined) s[k] = d[k];
    s.settings = Object.assign(d.settings, s.settings || {});
    s.stats = Object.assign(d.stats, s.stats || {});
    return s;
  } catch (e) {
    console.warn('save corrupt, starting fresh', e);
    return defaultState();
  }
}

let lastSave = 0, wiped = false;
export function saveState(state, force = false) {
  if (wiped) return;      // "reset progress" is reloading the page: don't write the old farm back
  const now = performance.now();
  if (!force && now - lastSave < 4000) return;
  lastSave = now;
  try { sdk.setItem(KEY, JSON.stringify(state)); } catch (e) { console.warn('save failed', e); }
}

export function wipeSave() { wiped = true; sdk.removeItem(KEY); }
