// Menus that open over the live farm: Armory shop, Dottie's Market, Gus's
// order, night summary (+rewarded double coins), perk cards, pause/settings
// and the click-to-play prompt.
import { G, fmt, clamp, pick, randi, weightedPick } from '../game/ctx.js';
import { ITEMS, GUNS, THROWABLES, DEFENSES, STRIKES, UPGRADES, PERKS, CROPS, CROP, RARITY, TOTAL_DEFENSIVE_OPTIONS } from '../data.js';
import { input } from '../core/input.js';
import { audio, sfx } from '../core/audio.js';
import { sdk } from '../core/sdk.js';
import { saveState, wipeSave } from '../core/save.js';
import { iconFor } from './icons.js';
import { ic } from './ic.js';

const $ = (s, r = document) => r.querySelector(s);
const GUN_CATS = ['All', 'Pistol', 'Revolver', 'SMG', 'Rifle', 'Marksman', 'Sniper', 'Shotgun', 'LMG', 'Minigun', 'Launcher', 'Flamethrower', 'Energy', 'Novelty'];
const RW = { common: 10, uncommon: 6, rare: 3.5, epic: 1.6, legendary: 0.6, mythic: 0.2 };

export class Menus {
  constructor() {
    this.root = $('#menus');
    this.cur = null;
    this.shopTab = 'guns'; this.gunCat = 'All'; this.sel = null; this.marketTab = 'sell';
    this.ctp = $('#clickToPlay');
    this.ctp.innerHTML = `<div class="ctp-box"><div class="ctp-logo">KABOOM <span>ACRES</span></div><div class="ctp-btn">CLICK TO PLAY</div>
      <div class="ctp-keys"><span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> ${ic('walk')} walk</span><span><span class="mouse"><i></i></span> ${ic('crow')} shoot</span><span><kbd>E</kbd> ${ic('carrot')} farm</span><span><kbd>B</kbd> ${ic('cart')} shop</span></div></div>`;
    this.ctp.onclick = () => { audio.unlock(); input.lock(); };
    input.onLockChange = (locked) => this.onLock(locked);
    input.onLockError = () => { sdk.gameplayStop(); if (!this.cur) { G.paused = true; this.ctp.classList.add('show'); } };
    window.addEventListener('keydown', (e) => {
      if (!this.cur) return;
      if (e.code === 'Escape' || ((e.code === 'KeyB' || e.code === 'Tab') && this.cur === 'shop') || (e.code === 'KeyE' && (this.cur === 'shop' || this.cur === 'market' || this.cur === 'order') && this.openedAt && performance.now() - this.openedAt > 300)) { if (this.closable) this.close(e.code !== 'Escape'); }
    });
  }

  // ------------------------------------------------------------ framework
  get open() { return !!this.cur; }
  show(name, html, closable = true) {
    this.cur = name; this.closable = closable; this.openedAt = performance.now();
    this.root.innerHTML = `<div class="menu ${name}">${closable ? `<button class="xbtn" data-act="close">${ic('close')}</button>` : ''}${html}</div>`;
    this.root.classList.add('show');
    G.paused = true; sdk.gameplayStop();
    if (input.locked) input.unlock();
    this.ctp.classList.remove('show');
    this.root.onclick = (e) => { const b = e.target.closest('[data-act]'); if (b) { sfx.click(); this.act(b.dataset.act, b.dataset); } };
    this.root.querySelectorAll('img[data-icon]').forEach(img => { const it = img.dataset.crop ? Object.assign({ kind: 'crop' }, CROP[img.dataset.icon]) : ITEMS[img.dataset.icon]; if (it) iconFor(it, (u) => { img.src = u; }); });
  }
  close(lock = true) {
    input.pressed.clear();
    this.cur = null; this.root.classList.remove('show'); this.root.innerHTML = '';
    G.hud.refreshHotbar(); G.hud.refreshObjectives(); G.hud.bumpCoins();
    saveState(G.state);
    if (lock) { audio.unlock(); input.lock(); }
    if (!input.locked && !input.touch) this.ctp.classList.add('show');
    else { G.paused = false; sdk.gameplayStart(); }
  }
  onLock(locked) {
    if (locked) { if (!G.started) { G.started = true; if (!(G.tutorial && G.tutorial.active)) G.hud.banner(`DAY ${G.state.day}`, 'day', 3, G.state.day === 1 ? 'Harvest your carrots and protect the farm!' : 'Welcome back, farmer!'); } this.ctp.classList.remove('show'); if (!this.cur) { G.paused = false; sdk.gameplayStart(); } if (input.soft && !input.touch && !this.softTip) { this.softTip = true; G.hud.toast('Push the mouse to the edge to turn', 'sel'); } }
    else {
      sdk.gameplayStop();
      if (!this.cur && G.started) { this.pause(); }
      else if (!this.cur) this.ctp.classList.add('show');
    }
  }
  act(a, d) {
    const s = G.state;
    switch (a) {
      case 'close': this.close(); break;
      case 'tab': this.shopTab = d.v; this.sel = null; this.shop(); break;
      case 'cat': this.gunCat = d.v; this.shop(); break;
      case 'sel': this.sel = d.v; this.shop(); break;
      case 'buy': this.buy(d.v); break;
      case 'equip': s.loadout[+d.slot] = d.v; if (s.loadout[1 - +d.slot] === d.v) s.loadout[1 - +d.slot] = null; G.player.equip(+d.slot, true); G.player.refreshVM(); sfx.buy(); this.shop(); break;
      case 'upg': this.buyUpgrade(d.v); break;
      case 'special': this.special(d.v); break;
      case 'mtab': this.marketTab = d.v; this.market(); break;
      case 'sell': { const n = d.n === 'all' ? s.produce[d.v] || 0 : +d.n; const c = G.progress.sell(d.v, n); if (c) { sfx.coin(); sfx.buy(); } this.market(); break; }
      case 'sellall': { let tot = 0; for (const c of CROPS) { const keep = d.keep && s.truck && s.truck.items[c.id] ? Math.max(0, s.truck.items[c.id] - (s.truck.delivered[c.id] || 0)) : 0; const n = Math.max(0, (s.produce[c.id] || 0) - keep); if (n) tot += G.progress.sell(c.id, n); } if (tot) { sfx.coin(); sfx.buy(); G.hud.toast(`Sold for ${fmt(tot)} coins!`, 'ok'); } this.market(); break; }
      case 'seed': this.buySeeds(d.v, +d.n); break;
      case 'deliver': G.progress.deliver(); this.order(); break;
      case 'night2': this.perks(); break;
      case 'double': this.doubleCoins(); break;
      case 'perk': this.pickPerk(d.v); break;
      case 'reroll': this.reroll(d.how); break;
      case 'resume': this.close(); break;
      case 'settings': this.settings(); break;
      case 'help': this.help(); break;
      case 'pause': this.pause(); break;
      case 'stats': this.stats(); break;
      case 'reset': if (d.sure) { wipeSave(); location.reload(); } else this.confirmReset(); break;
      case 'quality': s.settings.quality = d.v; G.applyQuality && G.applyQuality(); this.settings(); break;
      case 'invert': s.settings.invertY = !s.settings.invertY; this.settings(); break;
      case 'openshop': this.shop(); break;
      case 'skiptut': G.tutorial.skip(); this.close(); break;
      case 'replaytut': G.tutorial.replay(); this.close(); break;
      case 'openmarket': this.market(); break;
    }
  }
  priceOf(it) { return Math.round(it.price * (1 - (G.state.perks.thrifty || 0) * 0.05)); }

  // ------------------------------------------------------------ SHOP
  shop() {
    const s = G.state;
    const tabs = [['guns', `${ic('gun')} Guns`], ['explosives', `${ic('bomb')} Explosives`], ['defenses', `${ic('hammer')} Defenses`], ['air', `${ic('radio')} Air Support`], ['upgrades', `${ic('up')} Farm Upgrades`], ['specials', `${ic('gem')} Specials`]];
    let list = [];
    if (this.shopTab === 'guns') list = GUNS.filter(g => this.gunCat === 'All' || g.cat === this.gunCat);
    if (this.shopTab === 'explosives') list = THROWABLES;
    if (this.shopTab === 'defenses') list = DEFENSES;
    if (this.shopTab === 'air') list = STRIKES;
    list = list.slice().sort((a, b) => a.lvl - b.lvl || a.price - b.price);
    let body = '';
    if (this.shopTab === 'upgrades') body = this.upgradesHtml();
    else if (this.shopTab === 'specials') body = this.specialsHtml();
    else {
      if (!this.sel || !list.find(i => i.id === this.sel)) { const firstNew = list.find(i => i.lvl <= s.level && !(i.group === 'gun' && s.owned[i.id])); this.sel = (firstNew || list[0] || {}).id; }
      const cards = list.map(it => {
        const locked = it.lvl > s.level; const owned = it.group === 'gun' && s.owned[it.id];
        const cnt = it.group === 'throwable' ? s.throwables[it.id] || 0 : it.group === 'defense' ? s.defInv[it.id] || 0 : it.group === 'strike' ? s.strikes[it.id] || 0 : 0;
        const eq = s.loadout.indexOf(it.id);
        const tag = locked ? `<b class="lock">${ic('lock')} LV ${it.lvl}</b>` : owned ? `<b class="own">${eq >= 0 ? 'EQUIPPED ' + (eq + 1) : 'OWNED'}</b>` : `<b class="price ${s.coins >= this.priceOf(it) ? '' : 'no'}">${ic('coin')} ${fmt(this.priceOf(it))}</b>`;
        return `<div class="card r-${it.rarity} ${locked ? 'locked' : ''} ${this.sel === it.id ? 'sel' : ''}" data-act="sel" data-v="${it.id}"><img data-icon="${it.id}" alt=""><div class="cn">${it.name}</div>${tag}${cnt ? `<i class="cnt">x${cnt}</i>` : ''}</div>`;
      }).join('');
      const chips = this.shopTab === 'guns' ? `<div class="chips">${GUN_CATS.map(c => `<button class="chip ${this.gunCat === c ? 'on' : ''}" data-act="cat" data-v="${c}">${c}</button>`).join('')}</div>` : '';
      body = `${chips}<div class="shopwrap"><div class="grid">${cards}</div><div class="detail">${this.sel ? this.detailHtml(ITEMS[this.sel]) : ''}</div></div>`;
    }
    const owned = Object.keys(s.owned).length + THROWABLES.filter(t => s.throwables[t.id] !== undefined).length + DEFENSES.filter(d => s.defInv[d.id] !== undefined || s.defPlaced.some(p => p.id === d.id)).length + STRIKES.filter(t => s.strikes[t.id] !== undefined).length;
    const scroll = this.root.querySelector('.grid') ? this.root.querySelector('.grid').scrollTop : 0;
    this.show('shop', `<div class="mh"><div class="mt">THE ARMORY <small>${owned}/${TOTAL_DEFENSIVE_OPTIONS} ways to say "shoo"</small></div><div class="wallet"><span>${ic('coin')} ${fmt(s.coins)}</span><span>${ic('gem')} ${fmt(s.gems)}</span></div></div>
      <div class="tabs">${tabs.map(([k, n]) => `<button class="tab ${this.shopTab === k ? 'on' : ''}" data-act="tab" data-v="${k}">${n}</button>`).join('')}</div>${body}<div class="hint">Press <kbd>B</kbd> or <kbd>ESC</kbd> to close</div>`);
    const g = this.root.querySelector('.grid'); if (g) g.scrollTop = scroll;
  }
  statBar(label, v, txt) { return `<div class="sb"><span>${label}</span><div class="sbb"><i style="width:${clamp(v, 0.03, 1) * 100}%"></i></div><b>${txt}</b></div>`; }
  detailHtml(it) {
    const s = G.state; if (!it) return '';
    const locked = it.lvl > s.level; const price = this.priceOf(it);
    let stats = '', btns = '', extra = '';
    const R = RARITY[it.rarity];
    if (it.group === 'gun') {
      const dps = it.dmg * (it.pellets || 1) * it.rpm / 60;
      stats += this.statBar('Damage', Math.log10(it.dmg * (it.pellets || 1)) / 3.5, `${fmt(it.dmg)}${it.pellets > 1 ? '×' + it.pellets : ''}`);
      stats += this.statBar('Fire rate', it.rpm / 3000, `${it.rpm} rpm`);
      stats += this.statBar('Magazine', Math.log10(it.mag + 1) / 3, it.mag);
      stats += this.statBar('Reload', 1 - it.reload / 4.5, it.reload + 's');
      stats += this.statBar('DPS', Math.log10(dps) / 4.5, fmt(dps));
      const tags = [];
      if (it.auto) tags.push('Full-auto'); if (it.burst) tags.push(`${it.burst}-round burst`); if (it.pierce) tags.push(`Pierces ${it.pierce}`); if (it.zoom) tags.push('Scope'); if (it.burn) tags.push(`${ic('fire')} Burns`); if (it.proj) tags.push(`${ic('boom')} Explosive (${it.proj.radius}m)`); if (it.proj && it.proj.homing) tags.push(`${ic('rocket')} Homing`); if (it.beam) tags.push(`${ic('bolt')} ${it.beam} beam`); if (it.chain) tags.push(`Chains ×${it.chain}`); if (it.crit) tags.push(`${Math.round(it.crit * 100)}% crit`); if (it.wind) tags.push(`${ic('wind')} Knockback`); if (it.spin) tags.push('Spin-up');
      extra = `<div class="tags">${tags.map(t => `<span>${t}</span>`).join('')}</div>`;
      if (locked) btns = `<button class="big dis">${ic('lock')} Unlocks at level ${it.lvl}</button>`;
      else if (!s.owned[it.id]) btns = `<button class="big buy ${s.coins >= price ? '' : 'dis'}" data-act="buy" data-v="${it.id}">BUY · ${ic('coin')} ${fmt(price)}</button>`;
      else btns = `<button class="big ${s.loadout[0] === it.id ? 'dis' : ''}" data-act="equip" data-slot="0" data-v="${it.id}">${s.loadout[0] === it.id ? `${ic('check')} PRIMARY [1]` : 'EQUIP PRIMARY [1]'}</button><button class="big ${s.loadout[1] === it.id ? 'dis' : ''}" data-act="equip" data-slot="1" data-v="${it.id}">${s.loadout[1] === it.id ? `${ic('check')} SECONDARY [2]` : 'EQUIP SECONDARY [2]'}</button>`;
    } else {
      if (it.group === 'throwable') { stats += this.statBar('Damage', Math.log10(it.dmg) / 3.5, fmt(it.dmg)); stats += this.statBar('Radius', it.radius / 25, it.radius + 'm'); extra = `<div class="tags"><span>Pack of ${it.pack}</span><span>You own ${s.throwables[it.id] || 0}</span><span>Throw: slot 5 or <kbd>G</kbd></span></div>`; }
      if (it.group === 'defense') { if (it.dmg) stats += this.statBar('Damage', Math.log10(it.dmg) / 3, fmt(it.dmg)); if (it.range) stats += this.statBar('Range', it.range / 120, it.range + 'm'); if (it.rate) stats += this.statBar('Rate', Math.min(1, it.rate / 20), it.rate + '/s'); const placed = s.defPlaced.filter(p => p.id === it.id).length; extra = `<div class="tags"><span>In bag: ${s.defInv[it.id] || 0}</span><span>Placed: ${placed}</span><span>Place with slot 7</span></div>`; }
      if (it.group === 'strike') { stats += this.statBar('Damage', Math.log10(Math.min(it.dmg, 9999)) / 4, it.dmg > 9000 ? 'EVERYTHING' : fmt(it.dmg)); stats += this.statBar('Area', Math.min(1, it.radius / 30), it.radius > 900 ? 'Whole map' : it.radius + 'm'); extra = `<div class="tags"><span>Charges: ${s.strikes[it.id] || 0}</span><span>Use: slot 6 (radio)</span></div>`; }
      const label = it.group === 'throwable' ? `BUY ${it.pack} · ${ic('coin')} ${fmt(price)}` : `BUY · ${ic('coin')} ${fmt(price)}`;
      btns = locked ? `<button class="big dis">${ic('lock')} Unlocks at level ${it.lvl}</button>` : `<button class="big buy ${s.coins >= price ? '' : 'dis'}" data-act="buy" data-v="${it.id}">${label}</button>`;
    }
    return `<div class="dimg r-${it.rarity}"><img data-icon="${it.id}" alt=""></div><div class="dn">${it.name}</div><div class="dr" style="color:${R.color}">${R.name}${it.cat ? ' · ' + it.cat : ''}</div><div class="dd">${it.desc}</div>${stats}${extra}<div class="btns">${btns}</div>`;
  }
  buy(id) {
    const s = G.state; const it = ITEMS[id]; const price = this.priceOf(it);
    if (it.lvl > s.level) return;
    if (!G.progress.spend(price)) { sfx.error(); G.hud.toast('Not enough coins!', 'warn'); return; }
    sfx.buy();
    if (it.group === 'gun') { s.owned[id] = true; if (!s.loadout[1]) s.loadout[1] = id; else if (!s.loadout[0]) s.loadout[0] = id; G.hud.toast(`${it.name} unlocked! Equip it to a slot.`, 'ok'); }
    if (it.group === 'throwable') s.throwables[id] = (s.throwables[id] || 0) + it.pack;
    if (it.group === 'defense') { s.defInv[id] = (s.defInv[id] || 0) + 1; s.defSel = id; }
    if (it.group === 'strike') { s.strikes[id] = (s.strikes[id] || 0) + 1; s.strikeSel = id; }
    G.progress.track('buy', 1);
    G.player.refreshVM();
    this.shop();
  }
  upgCost(u) { const lv = G.state.upgrades[u.id] || 0; return Math.round(u.base * Math.pow(u.mult, lv) * (1 - (G.state.perks.thrifty || 0) * 0.05)); }
  upgradesHtml() {
    const s = G.state;
    return `<div class="upgs">${UPGRADES.map(u => { const lv = s.upgrades[u.id] || 0; const max = lv >= u.max; const lock = u.lvl > s.level; const c = this.upgCost(u);
      return `<div class="upg"><div class="ui">${u.icon}</div><div class="ut"><b>${u.name}</b><span>${u.desc}</span><div class="pips">${Array.from({ length: u.max }, (_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</div></div>
      ${max ? '<button class="mid dis">MAXED</button>' : lock ? `<button class="mid dis">${ic('lock')} LV ${u.lvl}</button>` : `<button class="mid buy ${s.coins >= c ? '' : 'dis'}" data-act="upg" data-v="${u.id}">${ic('coin')} ${fmt(c)}</button>`}</div>`; }).join('')}</div>`;
  }
  buyUpgrade(id) {
    const s = G.state; const u = UPGRADES.find(x => x.id === id); const lv = s.upgrades[id] || 0;
    if (lv >= u.max || u.lvl > s.level) return;
    if (!G.progress.spend(this.upgCost(u))) { sfx.error(); G.hud.toast('Not enough coins!', 'warn'); return; }
    s.upgrades[id] = lv + 1; sfx.buy();
    if (id === 'field') G.farm.setUnlockedRows(3 + s.upgrades.field);
    if (id === 'pump') G.enablePump2 && G.enablePump2();
    G.progress.track('buy', 1);
    G.hud.toast(`${u.name} upgraded to level ${lv + 1}!`, 'ok');
    this.shop();
  }
  specialsHtml() {
    const s = G.state;
    const row = (icon, name, desc, btn) => `<div class="upg"><div class="ui">${icon}</div><div class="ut"><b>${name}</b><span>${desc}</span></div>${btn}</div>`;
    const gemBtn = (id, n) => `<button class="mid buy ${s.gems >= n ? '' : 'dis'}" data-act="special" data-v="${id}">${ic('gem')} ${n}</button>`;
    return `<div class="upgs">
      ${row(ic('star'), 'Miracle Grow', 'Every planted crop becomes ripe instantly.', gemBtn('miracle', 5))}
      ${row(ic('box'), 'Strike Crate', 'Two random air support charges you have unlocked (or will soon).', gemBtn('crate', 4))}
      ${row(ic('seed'), 'Seed Bonanza', 'Ten seeds of the best crop you\'ve unlocked.', gemBtn('seeds', 3))}
      ${row(ic('gift'), 'Gus\'s Care Package', 'Watch a short ad: 3 random explosives + 1 random defense.', `<button class="mid ad" data-act="special" data-v="care">${ic('tv')} FREE</button>`)}
      ${row(ic('bag'), 'Lucky Wallet', 'Watch a short ad: double coins from crows for 90 seconds.', `<button class="mid ad" data-act="special" data-v="wallet">${ic('tv')} FREE</button>`)}
    </div><div class="hint">Earn gems from challenges, Golden Crows, bosses, orders, events and level-ups.</div>`;
  }
  async special(id) {
    const s = G.state;
    const gem = (n) => { if (s.gems < n) { sfx.error(); G.hud.toast('Not enough gems!', 'warn'); return false; } s.gems -= n; sfx.gem(); return true; };
    if (id === 'miracle' && gem(5)) { for (const p of G.farm.plots) if (p.crop) { p.growth = 1; p.water = 1; G.farm.updateStage(p); } G.hud.toast(`${ic('star')} Everything is ripe!`, 'ok'); }
    if (id === 'crate' && gem(4)) { for (let i = 0; i < 2; i++) { const st = pick(STRIKES.filter(t => t.lvl <= s.level + 6)); s.strikes[st.id] = (s.strikes[st.id] || 0) + 1; G.hud.toast(`${ic('radio')} +1 ${st.name}`, 'ok'); } }
    if (id === 'seeds' && gem(3)) { const best = CROPS.filter(c => c.lvl <= s.level).pop(); s.seeds[best.id] = (s.seeds[best.id] || 0) + 10; G.hud.toast(`${ic('seed')} +10 ${best.name} seeds`, 'ok'); }
    if (id === 'care' || id === 'wallet') {
      const ok = await sdk.rewarded();
      if (ok) {
        if (id === 'care') { for (let i = 0; i < 3; i++) { const t = pick(THROWABLES.filter(x => x.lvl <= s.level + 4)); s.throwables[t.id] = (s.throwables[t.id] || 0) + 1; } const d = pick(DEFENSES.filter(x => x.lvl <= s.level + 2)); s.defInv[d.id] = (s.defInv[d.id] || 0) + 1; G.hud.toast(`${ic('gift')} Care package: 3 explosives + ${d.name}!`, 'ok'); }
        else { G.events.coinMult = 2; setTimeout(() => { G.events.coinMult = 1; G.hud.toast('Lucky Wallet ended.', 'sel'); }, 90000); G.hud.toast(`${ic('bag')} Double coins for 90 seconds!`, 'ok'); }
        sfx.fanfare();
      } else G.hud.toast('Ad not available right now.', 'warn');
    }
    if (this.cur === 'shop') this.shop();
  }

  // ------------------------------------------------------------ MARKET
  market() {
    const s = G.state;
    let body = '';
    if (this.marketTab === 'sell') {
      const rows = CROPS.filter(c => (s.produce[c.id] || 0) > 0).map(c => {
        const n = s.produce[c.id]; const price = G.progress.sellPrice(c.id);
        const need = s.truck && s.truck.items[c.id] ? Math.max(0, s.truck.items[c.id] - (s.truck.delivered[c.id] || 0)) : 0;
        return `<div class="mrow r-${c.rarity}"><img data-icon="${c.id}" data-crop="1" alt=""><div class="mn"><b>${c.icon} ${c.name}</b><span>x${n} · ${ic('coin')} ${price} each${G.events.marketBoom === c.id ? ' <em>2× TODAY!</em>' : ''}${need ? ` · <em>Gus needs ${need}</em>` : ''}</span></div><button class="mid" data-act="sell" data-v="${c.id}" data-n="1">Sell 1</button><button class="mid buy" data-act="sell" data-v="${c.id}" data-n="all">Sell all · ${ic('coin')} ${fmt(price * n)}</button></div>`;
      }).join('');
      let total = 0, totalKeep = 0;
      for (const c of CROPS) { const n = s.produce[c.id] || 0; const need = s.truck && s.truck.items[c.id] ? Math.max(0, s.truck.items[c.id] - (s.truck.delivered[c.id] || 0)) : 0; total += n * G.progress.sellPrice(c.id); totalKeep += Math.max(0, n - need) * G.progress.sellPrice(c.id); }
      body = rows ? `<div class="mlist">${rows}</div><div class="btns row"><button class="big buy" data-act="sellall">SELL EVERYTHING · ${ic('coin')} ${fmt(total)}</button>${s.truck && totalKeep !== total ? `<button class="big" data-act="sellall" data-keep="1">SELL (KEEP GUS'S ORDER) · ${ic('coin')} ${fmt(totalKeep)}</button>` : ''}</div>` : `<div class="empty">Nothing to sell yet! Harvest ripe crops with <kbd>E</kbd>.</div>`;
    } else {
      body = `<div class="mlist">${CROPS.map(c => { const lock = c.lvl > s.level; const R = RARITY[c.rarity];
        return `<div class="mrow r-${c.rarity} ${lock ? 'locked' : ''}"><img data-icon="${c.id}" data-crop="1" alt=""><div class="mn"><b>${c.icon} ${c.name} <small style="color:${R.color}">${R.name}</small></b><span>Grows in ${c.grow}s · sells ${ic('coin')} ${c.sell} · yield ${c.yield[0]}-${c.yield[1]} · owned ${s.seeds[c.id] || 0}</span></div>
        ${lock ? `<button class="mid dis">${ic('lock')} LV ${c.lvl}</button>` : [1, 5, 10].map(n => `<button class="mid ${n === 5 ? 'buy' : ''} ${s.coins >= c.seed * n ? '' : 'dis'}" data-act="seed" data-v="${c.id}" data-n="${n}">×${n} · ${ic('coin')} ${fmt(c.seed * n)}</button>`).join('')}</div>`; }).join('')}</div>`;
    }
    const scroll = this.root.querySelector('.mlist') ? this.root.querySelector('.mlist').scrollTop : 0;
    this.show('market', `<div class="mh"><div class="mt">DOTTIE'S MARKET <small>"Fresh from the field, sugar!"</small></div><div class="wallet"><span>${ic('coin')} ${fmt(s.coins)}</span><span>${ic('gem')} ${fmt(s.gems)}</span></div></div>
      <div class="tabs"><button class="tab ${this.marketTab === 'sell' ? 'on' : ''}" data-act="mtab" data-v="sell">${ic('basket')} Sell Produce</button><button class="tab ${this.marketTab === 'seeds' ? 'on' : ''}" data-act="mtab" data-v="seeds">${ic('seed')} Buy Seeds</button></div>${body}<div class="hint">Press <kbd>ESC</kbd> to close</div>`);
    const g = this.root.querySelector('.mlist'); if (g) g.scrollTop = scroll;
  }
  buySeeds(id, n) {
    const c = CROP[id]; const s = G.state;
    if (c.lvl > s.level) return;
    if (!G.progress.spend(c.seed * n)) { sfx.error(); G.hud.toast('Not enough coins!', 'warn'); return; }
    s.seeds[id] = (s.seeds[id] || 0) + n; s.seedSel = id; sfx.buy();
    this.market();
  }

  // ------------------------------------------------------------ ORDER
  order() {
    const s = G.state; const t = s.truck;
    if (!t) { this.show('order', `<div class="mh"><div class="mt">GUS'S DELIVERY</div></div><div class="empty">No order right now. Gus will be back tomorrow!</div>`); return; }
    const rows = Object.keys(t.items).map(id => { const c = CROP[id]; const got = Math.min(t.items[id], t.delivered[id] || 0); return `<div class="mrow"><img data-icon="${id}" data-crop="1" alt=""><div class="mn"><b>${c.icon} ${c.name}</b><span>Delivered ${got}/${t.items[id]} · you have ${s.produce[id] || 0}</span><div class="ob"><i style="width:${got / t.items[id] * 100}%"></i></div></div></div>`; }).join('');
    this.show('order', `<div class="mh"><div class="mt">GUS'S ORDER <small>${t.days} day${t.days > 1 ? 's' : ''} left</small></div></div><div class="mlist">${rows}</div><div class="orderreward">Reward: <b>${ic('coin')} ${fmt(t.reward)}</b> · <b>${ic('gem')} ${t.gems}</b> · <b>${t.xp} XP</b></div><div class="btns row"><button class="big buy" data-act="deliver">${ic('truck')} DELIVER WHAT I HAVE</button></div>`);
  }

  // ------------------------------------------------------------ NIGHT
  night() {
    const s = G.state; const T = G.progress.today;
    this.orderMsg = G.progress.orderDayEnd();
    this.doubled = false;
    G.events.endAll();
    this.show('night', `<div class="nt">${ic('moon')} NIGHT ${s.day}</div><div class="nsub">The crows have gone home. Time to count the feathers.</div>
      <div class="nstats"><div><b>${fmt(T.kills)}</b><span>Crows poofed</span></div><div><b>${fmt(T.harvested)}</b><span>Crops harvested</span></div><div><b>x${T.bestCombo}</b><span>Best combo</span></div><div><b>${T.lost + T.stolen}</b><span>Crops lost</span></div><div class="gold"><b id="todayCoins">${ic('coin')} ${fmt(T.coins)}</b><span>Coins earned</span></div></div>
      ${this.orderMsg ? `<div class="nmsg">${ic('truck')} ${this.orderMsg}</div>` : ''}
      <div class="btns row"><button class="big ad" data-act="double" id="dblBtn">${ic('tv')} DOUBLE TODAY'S COINS</button><button class="big buy" data-act="night2">CONTINUE ${ic('next')}</button></div>`, false);
    sfx.night();
    saveState(s, true);
  }
  async doubleCoins() {
    if (this.doubled) return;
    const ok = await sdk.rewarded();
    if (ok) { this.doubled = true; const n = G.progress.today.coins; G.progress.addCoins(n); sfx.fanfare(); const b = document.getElementById('dblBtn'); if (b) { b.classList.add('dis'); b.innerHTML = `${ic('check')} +${fmt(n)} COINS`; } const tc = document.getElementById('todayCoins'); if (tc) tc.innerHTML = `${ic('coin')} ${fmt(n * 2)}`; }
    else G.hud.toast('Ad not available right now.', 'warn');
  }
  rollPerks() {
    const s = G.state;
    const pool = PERKS.filter(p => (s.perks[p.id] || 0) < p.max);
    const out = [];
    while (out.length < 3 && pool.length) { const p = weightedPick(pool, (x) => RW[x.rarity]); out.push(p); pool.splice(pool.indexOf(p), 1); }
    this.perkChoices = out;
  }
  perks(reroll = false) {
    const s = G.state;
    if (!reroll) { this.rollPerks(); this.rerollCount = 0; }
    const cost = 50 + s.day * 30 * (this.rerollCount + 1);
    const cards = this.perkChoices.map(p => { const R = RARITY[p.rarity]; const have = s.perks[p.id] || 0;
      return `<div class="perk r-${p.rarity}" data-act="perk" data-v="${p.id}"><div class="pr" style="color:${R.color}">${R.name}</div><div class="pi">${p.icon}</div><div class="pn">${p.name}</div><div class="pd">${p.desc}</div><div class="ps">${have ? `Stack ${have} → ${have + 1}` : 'NEW'} / ${p.max}</div></div>`; }).join('');
    this.show('perks', `<div class="nt">CHOOSE A PERK</div><div class="nsub">Grandpa Gus left you something for tomorrow...</div><div class="perks">${cards || '<div class="empty">You have every perk maxed. Legend!</div>'}</div>
      <div class="btns row"><button class="mid ${s.coins >= cost ? '' : 'dis'}" data-act="reroll" data-how="coins">${ic('dice')} Reroll · ${ic('coin')} ${fmt(cost)}</button><button class="mid ad" data-act="reroll" data-how="ad">${ic('tv')} Free reroll</button>${cards ? '' : '<button class="big buy" data-act="perk" data-v="">CONTINUE</button>'}</div>`, false);
  }
  async reroll(how) {
    const s = G.state; const cost = 50 + s.day * 30 * (this.rerollCount + 1);
    if (how === 'coins') { if (!G.progress.spend(cost)) { sfx.error(); return; } }
    else { const ok = await sdk.rewarded(); if (!ok) { G.hud.toast('Ad not available right now.', 'warn'); return; } }
    this.rerollCount++; this.rollPerks(); this.perks(true);
  }
  async pickPerk(id) {
    const s = G.state;
    if (id) { s.perks[id] = (s.perks[id] || 0) + 1; sfx.levelUp(); if (id === 'featherweight') G.player.dashCharges = G.player.maxDash; }
    this.root.innerHTML = `<div class="menu night"><div class="nt">${ic('sun')} Rise and shine...</div></div>`;
    await sdk.midgame();
    G.director.morning();
    this.cur = null; this.root.classList.remove('show'); this.root.innerHTML = '';
    G.hud.refreshHotbar(); G.hud.refreshObjectives(); G.hud.bumpCoins();
    audio.unlock(); input.lock();
    setTimeout(() => { if (!input.locked && !this.cur) { if (input.touch) { G.paused = false; sdk.gameplayStart(); } else this.ctp.classList.add('show'); } }, 250);
  }

  // ------------------------------------------------------------ PAUSE / SETTINGS
  pause() {
    const s = G.state;
    this.show('pause', `<div class="nt">PAUSED</div><div class="nsub">Day ${s.day} · Level ${s.level} · ${fmt(s.stats.kills)} crows poofed</div>
      <div class="pbtns"><button class="big buy" data-act="resume">${ic('play')} RESUME</button><button class="big" data-act="openshop">${ic('gun')} ARMORY</button><button class="big" data-act="openmarket">${ic('cart')} MARKET</button><button class="big" data-act="settings">${ic('gear')} SETTINGS</button><button class="big" data-act="help">${ic('help')} HOW TO PLAY</button><button class="big" data-act="stats">${ic('chart')} STATS</button>${G.tutorial && G.tutorial.active ? `<button class="big" data-act="skiptut">${ic('next')} SKIP TUTORIAL</button>` : `<button class="big" data-act="replaytut">${ic('book')} REPLAY TUTORIAL</button>`}</div>`);
  }
  settings() {
    const st = G.state.settings;
    const sl = (k, label, min, max, step, v, fmtv) => `<div class="set"><span>${label}</span><input type="range" min="${min}" max="${max}" step="${step}" value="${v}" data-set="${k}"><b id="sv_${k}">${fmtv(v)}</b></div>`;
    this.show('pause', `<div class="nt">SETTINGS</div><div class="sets">
      ${sl('sens', 'Mouse sensitivity', 0.2, 3, 0.05, st.sens, v => (+v).toFixed(2))}
      ${sl('vol', 'Sound volume', 0, 1, 0.05, st.vol, v => Math.round(v * 100) + '%')}
      ${sl('music', 'Music volume', 0, 1, 0.05, st.music, v => Math.round(v * 100) + '%')}
      ${sl('fov', 'Field of view', 60, 100, 1, st.fov, v => v + '°')}
      <div class="set"><span>Invert Y</span><button class="mid ${st.invertY ? 'buy' : ''}" data-act="invert">${st.invertY ? 'ON' : 'OFF'}</button></div>
      <div class="set"><span>Graphics</span>${['low', 'medium', 'high'].map(q => `<button class="mid ${st.quality === q || (st.quality === 'auto' && G.quality === q) ? 'buy' : ''}" data-act="quality" data-v="${q}">${q.toUpperCase()}</button>`).join('')}</div>
      </div><div class="btns row"><button class="big" data-act="pause">${ic('back')} BACK</button><button class="mid danger" data-act="reset">Reset progress</button></div>`);
    this.root.querySelectorAll('input[data-set]').forEach(inp => inp.oninput = () => {
      const k = inp.dataset.set; const v = +inp.value; st[k] = v;
      const b = document.getElementById('sv_' + k); if (b) b.textContent = k === 'sens' ? v.toFixed(2) : k === 'fov' ? v + '°' : Math.round(v * 100) + '%';
      if (k === 'vol') audio.setVolume(v); if (k === 'music') audio.setMusic(v);
    });
  }
  confirmReset() {
    this.show('pause', `<div class="nt">RESET PROGRESS?</div><div class="nsub">This wipes your farm, coins, guns and levels. Forever. The crows would love that.</div><div class="btns row"><button class="big" data-act="settings">NO, KEEP MY FARM</button><button class="big danger" data-act="reset" data-sure="1">YES, RESET</button></div>`);
  }
  help() {
    this.show('pause', `<div class="nt">HOW TO PLAY</div><div class="helpgrid">
      <div><b>${ic('seed')} Farm</b><span>Look at the field and press [E]: it picks ripe crops, plants seeds and waters thirsty crops. Hold [E] to do lots at once.</span></div>
      <div><b>${ic('crow')} Defend</b><span>Crows swoop in to eat your crops in waves. Poof them with guns [1][2], explosives [5]/[G] and air support [6].</span></div>
      <div><b>${ic('hammer')} Build</b><span>Buy defenses at the Armory and place them with [7]. Scarecrows scare, sprinklers water, turrets shoot. [X] picks them up.</span></div>
      <div><b>${ic('basket')} Sell & deliver</b><span>Press [E] at Dottie's Market to sell everything. Fill Gus's truck orders for big rewards and gems.</span></div>
      <div><b>${ic('star')} Level up</b><span>XP unlocks bigger weapons, rarer crops and new defenses. Every night pick a perk.</span></div>
      <div><b>${ic('fire')} Combos</b><span>Poof crows quickly in a row for combo bonuses. Grab landed crows [E] and throw them at their friends!</span></div>
      </div><div class="btns row"><button class="big" data-act="pause">${ic('back')} BACK</button></div>`);
  }
  stats() {
    const st = G.state.stats;
    const rows = [['Crows poofed', st.kills], ['Crops harvested', st.harvested], ['Coins earned', st.earned], ['Days survived', st.days], ['Best combo', 'x' + st.bestCombo], ['Bosses defeated', st.bossKills], ['Shots fired', st.shots], ['Explosives thrown', st.thrown], ['Nukes dropped', st.nukes], ['Seeds planted', st.planted], ['Orders delivered', st.orders || 0]];
    this.show('pause', `<div class="nt">FARM STATS</div><div class="statgrid">${rows.map(([k, v]) => `<div><span>${k}</span><b>${typeof v === 'number' ? fmt(v) : v}</b></div>`).join('')}</div><div class="btns row"><button class="big" data-act="pause">${ic('back')} BACK</button></div>`);
  }
}
