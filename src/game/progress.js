// Economy & progression: coins, gems, XP/levels, combos and callouts,
// tutorial steps, daily challenges, truck orders (quotas).
import * as THREE from 'three';
import { G, rand, randi, pick, clamp, fmt } from './ctx.js';
import { CROP, CROPS, BIRDS, COMBO_CALLS, MAX_LEVEL, xpForLevel, unlocksAtLevel, ITEMS } from '../data.js';
import { sfx } from '../core/audio.js';
import { sdk } from '../core/sdk.js';
import { saveState } from '../core/save.js';

export const TUTORIAL = [
  { text: 'Harvest the ripe carrots — look at one and press [E]', stat: 'harvest', n: 3, reward: 20 },
  { text: 'Crows! Shoot them before they eat your crops [LMB]', stat: 'kill', n: 5, reward: 30 },
  { text: 'Plant seeds: press [4], then click the empty soil', stat: 'plant', n: 3, reward: 20 },
  { text: 'Water thirsty crops: press [3] and hold [LMB] (refill at the pump)', stat: 'water', n: 2, reward: 20 },
  { text: 'Sell your harvest at Dottie\'s Market 🛒', stat: 'sell', n: 1, reward: 30 },
  { text: 'Visit the Armory and buy something new 🔫', stat: 'buy', n: 1, reward: 40 },
  { text: 'Place your scarecrow: press [7] and click', stat: 'place', n: 1, reward: 40 },
];
const CHALLENGES = [
  { id: 'kill', text: 'Poof {n} crows', stat: 'kill', n: (d) => 25 + d * 6, coins: 2, gems: 1 },
  { id: 'harvest', text: 'Harvest {n} crops', stat: 'harvest', n: (d) => 10 + d * 2, coins: 4, gems: 1 },
  { id: 'explode', text: 'Poof {n} crows with explosions', stat: 'kill_explosion', n: (d) => 8 + d * 2, coins: 5, gems: 1, lvl: 3 },
  { id: 'combo', text: 'Reach a {n}x combo', stat: 'combo', max: true, n: (d) => Math.min(40, 5 + d), coins: 20, gems: 1 },
  { id: 'strike', text: 'Call in air support {n} times', stat: 'strike', n: () => 2, coins: 60, gems: 2, lvl: 7 },
  { id: 'grab', text: 'Grab {n} crows with your bare hands', stat: 'grab', n: () => 3, coins: 40, gems: 1 },
  { id: 'crowbowl', text: 'Throw a crow into its friends {n} times', stat: 'crowbowl', n: () => 2, coins: 50, gems: 1 },
  { id: 'sell', text: 'Earn {n} coins at the market', stat: 'sell', n: (d) => 100 + d * 60, coins: 0.3, gems: 1 },
  { id: 'plant', text: 'Plant {n} seeds', stat: 'plant', n: (d) => 12 + d * 2, coins: 3, gems: 1 },
  { id: 'water', text: 'Water {n} thirsty crops', stat: 'water', n: (d) => 8 + d, coins: 4, gems: 1 },
  { id: 'deliver', text: 'Deliver {n} crops to Gus', stat: 'deliver', n: (d) => 8 + d * 2, coins: 5, gems: 1 },
  { id: 'turret', text: 'Let your defenses poof {n} crows', stat: 'kill_turret', n: (d) => 10 + d * 3, coins: 4, gems: 1, lvl: 4 },
  { id: 'fire', text: 'Roast {n} crows with fire', stat: 'kill_fire', n: (d) => 6 + d, coins: 8, gems: 1, lvl: 5 },
  { id: 'gold', text: 'Poof a Golden Crow', stat: 'kill_golden', n: () => 1, coins: 100, gems: 2, lvl: 4 },
];
const GUS_LINES = ['Howdy! Got an order from the big city.', 'Those crows giving you trouble again?', 'Fresh veggies, comin\' right up!', 'Load \'er up, kiddo!', 'Back in my day we used a slingshot.'];

export class Progress {
  constructor() {
    const s = G.state;
    this.combo = 0; this.comboT = 0; this.comboCoins = 0; this.lastCall = 0;
    this.today = { kills: 0, harvested: 0, coins: 0, bestCombo: 0, lost: 0, stolen: 0, delivered: 0 };
    if (!s.challenges) this.newChallenges();
    this.tutProg = s.tutProg || 0;
  }

  // ------------------------------------------------------------ currency
  coinMult() { return (G.events && G.events.coinMult) || 1; }
  addCoins(n, pos, quiet = false) {
    const s = G.state;
    n = Math.max(0, Math.round(n));
    if (!n) return 0;
    s.coins += n; s.stats.earned += n; this.today.coins += n;
    if (pos && !quiet) G.fx.floatText(pos, `+${fmt(n)}`, 'coin', 0.9);
    G.hud && G.hud.bumpCoins();
    return n;
  }
  spend(n) { const s = G.state; if (s.coins < n) return false; s.coins -= n; G.hud && G.hud.bumpCoins(); return true; }
  addGems(n, pos) { const s = G.state; s.gems += n; sfx.gem(); if (pos) G.fx.floatText(pos, `+${n} 💎`, 'gem', 1.2); G.hud && G.hud.bumpCoins(); }
  xpMult() { const s = G.state; return (1 + (s.perks.xpboost || 0) * 0.2) * ((G.events && G.events.xpMult) || 1); }
  addXP(n) {
    const s = G.state;
    if (s.level >= MAX_LEVEL) return;
    s.xp += n * this.xpMult();
    let ups = 0;
    while (s.level < MAX_LEVEL && s.xp >= xpForLevel(s.level)) { s.xp -= xpForLevel(s.level); s.level++; ups++; }
    if (ups) this.levelUp();
    G.hud && G.hud.updateXP();
  }
  levelUp() {
    const s = G.state;
    sfx.levelUp();
    const unlocks = unlocksAtLevel(s.level);
    G.hud && G.hud.levelUp(s.level, unlocks);
    G.fx.confettiBurst(G.camera.position.clone().add(new THREE.Vector3(0, 1.5, 0).add(G.player.ray.direction.clone().multiplyScalar(3))), 50, 6);
    if (s.level % 5 === 0) { this.addGems(1); sdk.happytime(); }
    if (s.level === 2 || s.level === 6 || s.level === 10) { G.farm.setUnlockedRows(Math.max(G.farm.unlockedRows, 3 + (s.upgrades.field || 0))); }
    saveState(s, true);
  }

  // ------------------------------------------------------------ kills & combos
  onKill(b, o) {
    const s = G.state;
    if (b.def.coins === 0 && b.def.xp === 0) return;
    s.stats.kills++; this.today.kills++;
    const src = o.src || 'gun';
    this.track('kill', 1);
    if (o.explosive || src === 'explosion' || src === 'strike' || src === 'nuke') this.track('kill_explosion', 1);
    if (src === 'turret') this.track('kill_turret', 1);
    if (src === 'fire' || o.burn) this.track('kill_fire', 1);
    if (b.type === 'golden') this.track('kill_golden', 1);
    // combo (player-driven kills only)
    if (src !== 'turret') {
      this.combo++; this.comboT = 2.6 + (s.perks.combo || 0) * 0.6;
      if (this.combo > this.today.bestCombo) this.today.bestCombo = this.combo;
      if (this.combo > s.stats.bestCombo) s.stats.bestCombo = this.combo;
      this.trackMax('combo', this.combo);
      if (this.combo >= 2) { sfx.combo(this.combo); G.hud && G.hud.combo(this.combo); }
      let call = null; for (const [n, txt] of COMBO_CALLS) if (this.combo === n) call = txt;
      if (call) { G.hud && G.hud.comboCall(call, this.combo); if (this.combo >= 12) sdk.happytime(); }
    }
    const comboMult = 1 + Math.min(this.combo, 50) * 0.04;
    const coinMul = (1 + (s.upgrades.bounty || 0) * 0.12 + (s.perks.bounty || 0) * 0.1) * (1 + (s.perks.magnet || 0) * 0.25) * this.coinMult();
    const coins = Math.round(b.def.coins * coinMul * comboMult * (b.tag === 'don' ? 5 : 1));
    const xp = b.def.xp * (1 + (s.perks.magnet || 0) * 0.25);
    this.addCoins(coins, null, true);
    this.comboCoins += coins;
    G.fx.coinBurst(b.pos, Math.min(10, Math.ceil(coins / 4)));
    G.fx.floatText(b.pos.clone().add(new THREE.Vector3(0, b.radius + 0.6, 0)), `+${fmt(coins)}`, 'coin', 1.0, { vy: 2.2 });
    this.addXP(xp);
    if (s.perks.healing) G.farm.heal(b.pos, 6, 8 * s.perks.healing);
    if (b.type === 'golden') { this.addGems(2, b.pos.clone().setY(b.pos.y + 1.5)); G.hud.banner('GOLDEN CROW POOFED! +300', 'gold', 2.5); sfx.fanfare(); sdk.happytime(); }
    if (b.boss) { this.addGems(10, b.pos); s.stats.bossKills++; G.hud.banner('BARON VON BEAK DEFEATED!', 'gold', 4); sfx.fanfare(); sdk.happytime(); }
    if (b.tag === 'don') { G.hud.banner('THE DON HAS BEEN POOFED!', 'gold', 2.5); this.addGems(1); }
    G.npcs && G.npcs.onKill(b, this.combo);
  }
  updateCombo(dt) {
    if (this.combo > 0) {
      this.comboT -= dt;
      if (this.comboT <= 0) {
        if (this.combo >= 3) {
          const bonus = Math.round(this.comboCoins * Math.min(1, this.combo * 0.05));
          if (bonus > 0) { this.addCoins(bonus); G.hud.toast(`COMBO x${this.combo}! Bonus +${fmt(bonus)} coins`, 'combo'); sfx.coin(); }
        }
        this.combo = 0; this.comboCoins = 0;
        G.hud && G.hud.combo(0);
      }
    }
  }

  // ------------------------------------------------------------ farming
  onHarvest(id, n, pos) {
    const c = CROP[id];
    this.today.harvested += n;
    this.addXP(Math.round(2 + c.sell * n * 0.12));
    this.track('harvest', n);
  }
  cropLost(id) { this.today.lost++; G.state.stats.lost = (G.state.stats.lost || 0) + 1; G.events && G.events.onCropLost && G.events.onCropLost(id); }
  cropStolen(id) { this.today.stolen++; G.hud && G.hud.toast(`A crow got away with your ${CROP[id].name}! ${CROP[id].icon}`, 'bad'); }
  sellPrice(id) { return Math.round(CROP[id].sell * (1 + (G.state.perks.charm || 0) * 0.07) * (G.events && G.events.marketBoom === id ? 2 : 1)); }
  sell(id, n) {
    const s = G.state;
    n = Math.min(n, s.produce[id] || 0);
    if (n <= 0) return 0;
    s.produce[id] -= n;
    const coins = this.sellPrice(id) * n;
    this.addCoins(coins);
    s.stats.sold += n;
    this.addXP(Math.round(coins * 0.05));
    this.track('sell', coins);
    return coins;
  }

  // ------------------------------------------------------------ tracking
  track(stat, n = 1) {
    const s = G.state;
    // tutorial
    if (s.tut < TUTORIAL.length) {
      const t = TUTORIAL[s.tut];
      if (t.stat === stat) {
        this.tutProg += n; s.tutProg = this.tutProg;
        if (this.tutProg >= t.n) {
          s.tut++; this.tutProg = 0; s.tutProg = 0;
          this.addCoins(t.reward); sfx.buy();
          G.hud && G.hud.toast(`✔ ${t.text.split(' — ')[0].split(':')[0]}  +${t.reward} coins`, 'ok');
          if (s.tut >= TUTORIAL.length) { G.hud.banner('TUTORIAL COMPLETE! THE FARM IS YOURS.', 'gold', 3); this.addGems(2); }
        }
        G.hud && G.hud.refreshObjectives();
      }
    }
    for (const c of s.challenges || []) {
      if (c.done || c.stat !== stat || c.max) continue;
      c.prog = Math.min(c.n, c.prog + n);
      if (c.prog >= c.n) this.completeChallenge(c);
    }
    if (G.events && G.events.track) G.events.track(stat, n);
    G.hud && G.hud.refreshObjectives();
  }
  trackMax(stat, v) {
    for (const c of G.state.challenges || []) {
      if (c.done || c.stat !== stat || !c.max) continue;
      c.prog = Math.max(c.prog, Math.min(v, c.n));
      if (c.prog >= c.n) this.completeChallenge(c);
    }
  }
  completeChallenge(c) {
    c.done = true;
    const coins = Math.round(c.coins < 1 ? c.n * c.coins : c.coins * c.n);
    this.addCoins(coins); this.addGems(c.gems); this.addXP(20 + G.state.day * 5);
    sfx.fanfare();
    G.hud && G.hud.banner(`CHALLENGE COMPLETE! +${fmt(coins)} 🪙 +${c.gems} 💎`, 'gold', 2.5);
  }
  newChallenges() {
    const s = G.state; const d = s.day;
    const pool = CHALLENGES.filter(c => !c.lvl || s.level >= c.lvl);
    const picks = [];
    while (picks.length < 3 && pool.length) { const c = pool.splice(randi(0, pool.length - 1), 1)[0]; picks.push(c); }
    s.challenges = picks.map(c => { const n = c.n(d); return { id: c.id, text: c.text.replace('{n}', n), stat: c.stat, n, prog: 0, coins: c.coins, gems: c.gems, max: !!c.max, done: false }; });
  }

  // ------------------------------------------------------------ truck orders
  newOrder() {
    const s = G.state; const d = s.day;
    const avail = CROPS.filter(c => c.lvl <= s.level);
    const kinds = Math.min(avail.length, d < 3 ? 1 : d < 6 ? 2 : 3);
    const items = {};
    const pool = avail.slice().sort(() => Math.random() - 0.5);
    // prefer crops the player has seeds for
    pool.sort((a, b) => (s.seeds[b.id] || 0) - (s.seeds[a.id] || 0));
    for (let i = 0; i < kinds; i++) {
      const c = pool[i]; if (!c) break;
      const base = Math.max(3, Math.round((6 + d * 2.2) * 8 / Math.max(6, c.sell) / kinds * 3));
      items[c.id] = clamp(base, 3, 60);
    }
    let value = 0; for (const id in items) value += CROP[id].sell * items[id];
    s.truck = { items, delivered: {}, days: d < 3 ? 2 : 3, reward: Math.round(value * 2.2 + 50 * d), gems: d >= 3 ? 2 : 1, xp: Math.round(40 + value * 0.3) };
    G.hud && G.hud.refreshObjectives();
  }
  orderProgress() {
    const t = G.state.truck; if (!t) return 0;
    let need = 0, got = 0;
    for (const id in t.items) { need += t.items[id]; got += Math.min(t.items[id], t.delivered[id] || 0); }
    return need ? got / need : 0;
  }
  deliver() {
    const s = G.state; const t = s.truck;
    if (!t) return;
    let moved = 0;
    for (const id in t.items) {
      const need = t.items[id] - (t.delivered[id] || 0);
      const n = Math.min(need, s.produce[id] || 0);
      if (n > 0) { s.produce[id] -= n; t.delivered[id] = (t.delivered[id] || 0) + n; moved += n; }
    }
    if (!moved) { sfx.error(); G.npcs && G.npcs.say('gus', this.orderProgress() >= 1 ? 'All set!' : 'Need more veggies, kiddo! Check the order list.'); return; }
    this.today.delivered += moved;
    this.track('deliver', moved);
    sfx.harvest(); sfx.coin();
    G.hud.toast(`Delivered ${moved} crops to Gus 🚚`, 'ok');
    if (this.orderProgress() >= 1) this.completeOrder();
    else G.npcs && G.npcs.say('gus', pick(['Much obliged!', 'Almost there!', 'Lookin\' fresh!']));
    G.hud.refreshObjectives();
  }
  completeOrder() {
    const s = G.state; const t = s.truck;
    this.addCoins(t.reward); this.addGems(t.gems); this.addXP(t.xp);
    sfx.fanfare(); sfx.horn();
    G.hud.banner(`ORDER COMPLETE! +${fmt(t.reward)} 🪙  +${t.gems} 💎`, 'gold', 3.5);
    G.fx.confettiBurst(G.npcs ? G.npcs.truckPos() : G.player.pos, 60, 8);
    s.stats.orders = (s.stats.orders || 0) + 1;
    s.truck = null;
    G.npcs && G.npcs.truckLeave(true);
    sdk.happytime();
  }
  /** End of day: tick order deadline. Returns summary text if it expired. */
  orderDayEnd() {
    const s = G.state; const t = s.truck;
    if (!t) return null;
    t.days--;
    if (t.days > 0) return null;
    const p = this.orderProgress();
    const pay = Math.round(t.reward * p * 0.5);
    if (pay > 0) this.addCoins(pay);
    s.truck = null;
    return pay > 0 ? `Gus left with a partial order: +${fmt(pay)} coins` : 'Gus left without your order...';
  }
  // the next order arrives each morning if none is active
  morning() {
    if (!G.state.truck) this.newOrder();
    this.newChallenges();
    this.today = { kills: 0, harvested: 0, coins: 0, bestCombo: 0, lost: 0, stolen: 0, delivered: 0 };
  }
  update(dt) { this.updateCombo(dt); }
}
export { GUS_LINES };
