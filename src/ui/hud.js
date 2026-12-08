// In-game HUD: level/XP + objectives (top-left), day clock & wave (top),
// coins/gems (top-right), hotbar (bottom), ammo (bottom-right), stamina,
// dash & water (bottom-left), crosshair/hitmarkers, prompts, combos,
// banners, toasts, event cards, boss bar, drone/heli readouts.
import { G, fmt, clamp } from '../game/ctx.js';
import { ITEMS, CROP, CROPS, RARITY, xpForLevel, MAX_LEVEL } from '../data.js';
import { SLOTS } from '../game/player.js';
import { iconFor } from './icons.js';
import { input } from '../core/input.js';

const TOUCH_KEY = { E: 'USE', LMB: 'FIRE', '3': 'SLOT 3' };

const $ = (s, r = document) => r.querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const SLOT_EMOJI = ['', '', '🚿', '🌱', '💣', '📻', '🔨'];
const SLOT_NAME = ['Primary', 'Secondary', 'Watering Can', 'Seeds', 'Explosives', 'Air Support', 'Build'];
const STRIKE_EMOJI = { drone: '🛩️', barrage: '💥', bomber: '✈️', heli: '🚁', missiles: '🚀', laser: '🔆', rail: '🛰️', nuke: '🍿' };

export class HUD {
  constructor() {
    const root = $('#hud');
    root.innerHTML = `
      <div class="tl">
        <div class="lvl"><div class="lvl-badge"><span id="lvlNum">1</span></div><div class="lvl-info"><div class="lvl-title" id="lvlTitle">Farmhand</div><div class="xpbar"><i id="xpFill"></i><b id="xpText">0 / 100 XP</b></div></div></div>
        <div class="coach" id="coach"><div class="cc-ic" id="ccIc"></div><div class="cc-body"><div class="cc-head"><span class="cc-step" id="ccStep"></span><b class="cc-title" id="ccTitle"></b></div><div class="cc-text" id="ccText"></div><div class="cc-checks" id="ccChecks"></div><div class="cc-prog" id="ccProg"><i id="ccFill"></i><span id="ccNum"></span></div><div class="cc-hint" id="ccHint"></div><div class="cc-foot" id="ccFoot"></div></div></div>
        <div class="objectives" id="objectives"></div>
      </div>
      <div class="tc">
        <div class="clock"><div class="day" id="dayText">DAY 1</div><div class="sunbar"><i id="sunFill"></i><span id="sunIcon">☀️</span></div><div class="wave" id="waveText">Get ready...</div></div>
        <div class="bossbar" id="bossBar"><div class="bossname" id="bossName">Baron von Beak</div><div class="bosshp"><i id="bossFill"></i></div></div>
        <div class="evtimer" id="evTimer"></div>
      </div>
      <div id="waypoint"><div class="wa"><svg viewBox="0 0 40 40" width="44" height="44"><path d="M5 14h17V5l14 15-14 15v-9H5z" fill="currentColor" stroke="#2b1a10" stroke-width="3" stroke-linejoin="round"/></svg></div><div class="wl"></div></div>
      <div class="tr">
        <div class="pill coins" id="coinPill"><span class="ic">🪙</span><b id="coinText">0</b></div>
        <div class="pill gems" id="gemPill"><span class="ic">💎</span><b id="gemText">0</b></div>
        <div class="produce" id="produceList"></div>
      </div>
      <div class="bl">
        <div class="meter stam"><span>⚡</span><div class="bar"><i id="stamFill"></i></div></div>
        <div class="meter water"><span>💧</span><div class="bar"><i id="waterFill"></i></div></div>
        <div class="dashpips" id="dashPips"></div>
      </div>
      <div class="br" id="ammoBox"><div class="gunname" id="gunName"></div><div class="ammo"><b id="ammoNow">0</b><span id="ammoMax">/ 0</span></div><div class="reload"><i id="reloadFill"></i></div></div>
      <div class="hotbar" id="hotbar"></div>
      <div class="cross" id="cross"><i class="c1"></i><i class="c2"></i><i class="c3"></i><i class="c4"></i><b class="dot"></b></div>
      <div class="hitmark" id="hitmark"><i></i><i></i><i></i><i></i></div>
      <div class="prompt" id="prompt"></div>
      <div class="combo" id="combo"><div class="cx" id="comboN">x2</div><div class="ctime"><i id="comboFill"></i></div><div class="ccall" id="comboCall"></div></div>
      <div class="banner" id="banner"><div class="bt" id="bannerText"></div><div class="bs" id="bannerSub"></div></div>
      <div class="eventcard" id="eventCard"><div class="eh">RANDOM EVENT</div><div class="ei" id="evIcon"></div><div class="en" id="evName"></div><div class="ed" id="evDesc"></div></div>
      <div class="toasts" id="toasts"></div>
      <div class="levelup" id="levelUp"><div class="lu-t">LEVEL UP!</div><div class="lu-n" id="luNum">2</div><div class="lu-u" id="luUnlocks"></div></div>
      <div class="dronehud" id="droneHud"><div class="alt" id="droneAlt"></div><div class="reticle"></div></div>
      <div class="striketimer" id="strikeTimer"><i id="strikeFill"></i><b id="strikeText"></b></div>
    `;
    this.e = {};
    for (const id of ['lvlNum', 'lvlTitle', 'xpFill', 'xpText', 'objectives', 'dayText', 'sunFill', 'sunIcon', 'waveText', 'bossBar', 'bossName', 'bossFill', 'evTimer', 'coinText', 'gemText', 'coinPill', 'produceList', 'stamFill', 'waterFill', 'dashPips', 'ammoBox', 'gunName', 'ammoNow', 'ammoMax', 'reloadFill', 'hotbar', 'cross', 'hitmark', 'prompt', 'combo', 'comboN', 'comboFill', 'comboCall', 'banner', 'bannerText', 'bannerSub', 'eventCard', 'evIcon', 'evName', 'evDesc', 'toasts', 'levelUp', 'luNum', 'luUnlocks', 'droneHud', 'droneAlt', 'strikeTimer', 'strikeFill', 'strikeText', 'coach', 'ccIc', 'ccStep', 'ccTitle', 'ccText', 'ccChecks', 'ccProg', 'ccFill', 'ccNum', 'ccHint', 'ccFoot']) this.e[id] = document.getElementById(id);
    this.slots = [];
    SLOTS.forEach((s, i) => {
      const d = el('div', 'slot', `<span class="k">${i + 1}</span><div class="icon"></div><span class="cnt"></span><span class="nm"></span>`);
      d.onclick = () => G.player && G.player.equip(i);
      this.e.hotbar.appendChild(d); this.slots.push(d);
    });
    this.last = {};
    this.bannerT = 0; this.cardT = 0; this.luT = 0; this.hitT = 0; this.comboCallT = 0;
    this.refreshHotbar(); this.updateXP(); this.refreshObjectives(); this.bumpCoins();
  }

  set(key, elx, v, prop = 'textContent') { if (this.last[key] !== v) { this.last[key] = v; elx[prop] = v; } }

  // ------------------------------------------------------------ messages
  banner(text, cls = '', dur = 2.4, sub = '') {
    const b = this.e.banner;
    this.e.bannerText.textContent = text; this.e.bannerSub.textContent = sub || '';
    b.className = 'banner show ' + cls; void b.offsetWidth; b.classList.add('anim');
    this.bannerT = dur;
  }
  toast(text, cls = '') {
    const t = el('div', 'toast ' + cls, text);
    this.e.toasts.appendChild(t);
    while (this.e.toasts.children.length > 4) this.e.toasts.firstChild.remove();
    setTimeout(() => t.classList.add('out'), 2600);
    setTimeout(() => t.remove(), 3200);
  }
  eventCard(icon, name, desc) {
    this.e.evIcon.textContent = icon; this.e.evName.textContent = name; this.e.evDesc.textContent = desc;
    this.e.eventCard.className = 'eventcard show'; this.cardT = 6;
  }
  setPrompt(f) {
    const key = f ? f.key + '|' + f.label : '';
    if (this.last.prompt === key) return; this.last.prompt = key;
    if (!f) { this.e.prompt.className = 'prompt'; return; }
    const k = f.key && input.touch ? TOUCH_KEY[f.key] || (f.key === 'X' ? '' : f.key) : f.key;
    this.e.prompt.innerHTML = (k ? `<kbd>${k}</kbd>` : '') + `<span>${f.label}</span>`;
    this.e.prompt.className = 'prompt show' + (f.kind === 'info' ? ' info' : f.kind === 'warn' ? ' warn' : '');
  }
  /** Tutorial / tip card under the clock. Pass null to hide. */
  coach(o) {
    const e = this.e;
    if (!o) { e.coach.className = 'coach'; this.coachKey = null; return; }
    const head = o.icon + '|' + o.title + '|' + !!o.done;
    if (this.coachKey !== head) { this.coachKey = head; e.coach.className = 'coach'; void e.coach.offsetWidth; }
    e.coach.className = 'coach show' + (o.done ? ' done' : '') + (o.tip ? ' tip' : '');
    e.ccIc.textContent = o.icon; e.ccStep.textContent = o.step || (o.tip ? 'TIP' : ''); e.ccTitle.textContent = o.title;
    e.ccText.innerHTML = o.text || '';
    e.ccChecks.innerHTML = o.checks ? o.checks.map(([t, ok]) => `<span class="${ok ? 'ok' : ''}">${ok ? '✔' : '○'} ${t}</span>`).join('') : '';
    if (o.prog) { e.ccProg.style.display = 'block'; e.ccFill.style.width = (o.prog[0] / o.prog[1] * 100) + '%'; e.ccNum.textContent = `${o.prog[0]} / ${o.prog[1]}`; }
    else e.ccProg.style.display = 'none';
    e.ccHint.innerHTML = o.hint || ''; e.ccHint.className = 'cc-hint' + (o.hint ? ' show' : '');
    e.ccFoot.textContent = o.foot || '';
  }
  hitmarker(crit, kill) {
    this.hitT = 0.18; this.e.hitmark.className = 'hitmark show' + (crit ? ' crit' : '') + (kill ? ' kill' : '');
  }
  combo(n) {
    if (n < 2) { this.e.combo.classList.remove('show'); return; }
    this.e.combo.classList.add('show');
    this.e.comboN.textContent = 'x' + n;
    this.e.comboN.classList.remove('pop'); void this.e.comboN.offsetWidth; this.e.comboN.classList.add('pop');
    this.e.combo.style.setProperty('--heat', clamp(n / 30, 0, 1));
  }
  comboCall(text, n) {
    const c = this.e.comboCall; c.textContent = text; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); this.comboCallT = 1.6;
  }
  levelUp(level, unlocks) {
    this.e.luNum.textContent = level;
    this.e.luUnlocks.innerHTML = unlocks.length ? '<div class="lu-h">NEW UNLOCKS</div>' + unlocks.slice(0, 6).map(u => `<span style="--rc:${RARITY[u.rarity].color}">${u.name}</span>`).join('') : '<div class="lu-h">Keep going — bigger guns await!</div>';
    this.e.levelUp.className = 'levelup show'; this.luT = 3.6;
    this.updateXP();
  }
  bumpCoins() {
    const s = G.state; if (!s) return;
    this.e.coinText.textContent = fmt(s.coins); this.e.gemText.textContent = fmt(s.gems);
    this.e.coinPill.classList.remove('bump'); void this.e.coinPill.offsetWidth; this.e.coinPill.classList.add('bump');
  }
  updateXP() {
    const s = G.state; if (!s) return;
    const need = xpForLevel(s.level);
    this.e.lvlNum.textContent = s.level;
    const titles = ['Farmhand', 'Seed Slinger', 'Crow Botherer', 'Scarecrow Scholar', 'Feather Fighter', 'Barnyard Baron', 'Harvest Hero', 'Crow Crusher', 'Sky Sweeper', 'Legendary Farmer', 'Agri-Apocalypse'];
    this.e.lvlTitle.textContent = titles[Math.min(titles.length - 1, Math.floor((s.level - 1) / 6))];
    if (s.level >= MAX_LEVEL) { this.e.xpFill.style.width = '100%'; this.e.xpText.textContent = 'MAX LEVEL'; return; }
    this.e.xpFill.style.width = (s.xp / need * 100).toFixed(1) + '%';
    this.e.xpText.textContent = `${fmt(s.xp)} / ${fmt(need)} XP`;
  }
  refreshObjectives() {
    const s = G.state; if (!s) return;
    let h = '';
    if (s.truck) {
      const t = s.truck;
      h += `<div class="obj order"><div class="oh">🚚 GUS'S ORDER · ${t.days} day${t.days > 1 ? 's' : ''} left</div>`;
      for (const id in t.items) { const got = Math.min(t.items[id], t.delivered[id] || 0); const have = s.produce[id] || 0; h += `<div class="oi ${got >= t.items[id] ? 'done' : ''}"><span>${CROP[id].icon} ${CROP[id].name}</span><b>${got}/${t.items[id]}</b>${got < t.items[id] && have ? `<em>(+${Math.min(have, t.items[id] - got)} ready)</em>` : ''}</div>`; }
      h += `<div class="orw">Reward: ${fmt(t.reward)} 🪙 + ${t.gems} 💎</div></div>`;
    }
    if (s.tutDone && s.challenges) {
      h += `<div class="obj chal"><div class="oh">⭐ DAILY CHALLENGES</div>`;
      for (const c of s.challenges) h += `<div class="oc ${c.done ? 'done' : ''}"><span>${c.done ? '✔ ' : ''}${c.text}</span><div class="ob"><i style="width:${c.prog / c.n * 100}%"></i><span>${fmt(c.prog)}/${fmt(c.n)}</span></div></div>`;
      h += `</div>`;
    }
    if (this.last.obj !== h) { this.last.obj = h; this.e.objectives.innerHTML = h; }
  }
  refreshHotbar() {
    const s = G.state, p = G.player; if (!s || !p) return;
    SLOTS.forEach((name, i) => {
      const d = this.slots[i];
      const icon = d.querySelector('.icon'), cnt = d.querySelector('.cnt'), nm = d.querySelector('.nm');
      d.classList.toggle('sel', p.slot === i);
      let label = SLOT_NAME[i], count = '', rar = '';
      if (i <= 1) {
        const id = s.loadout[i];
        if (id) { const it = ITEMS[id]; label = it.name; rar = RARITY[it.rarity].color; this.iconImg(icon, it); }
        else { icon.innerHTML = '<span class="emo dim">—</span>'; label = 'Empty'; }
      } else if (i === 3) {
        const c = CROP[s.seedSel]; icon.innerHTML = `<span class="emo">${c ? c.icon : '🌱'}</span>`; count = c ? (s.seeds[s.seedSel] || 0) : 0; label = c ? c.name + ' seeds' : 'Seeds';
      } else if (i === 4) {
        const id = p.selThrow(); if (id) { this.iconImg(icon, ITEMS[id]); count = s.throwables[id]; label = ITEMS[id].name; rar = RARITY[ITEMS[id].rarity].color; } else { icon.innerHTML = '<span class="emo dim">💣</span>'; label = 'No explosives'; }
      } else if (i === 5) {
        const id = p.selStrike(); if (id) { icon.innerHTML = `<span class="emo">${STRIKE_EMOJI[ITEMS[id].mode] || '📻'}</span>`; count = s.strikes[id]; label = ITEMS[id].name; rar = RARITY[ITEMS[id].rarity].color; } else { icon.innerHTML = '<span class="emo dim">📻</span>'; label = 'No air support'; }
      } else if (i === 6) {
        const id = p.selDefense(); if (id) { this.iconImg(icon, ITEMS[id]); count = s.defInv[id]; label = ITEMS[id].name; rar = RARITY[ITEMS[id].rarity].color; } else { icon.innerHTML = '<span class="emo dim">🔨</span>'; label = 'No defenses'; }
      } else icon.innerHTML = `<span class="emo">${SLOT_EMOJI[i]}</span>`;
      cnt.textContent = count === '' ? '' : 'x' + count;
      nm.textContent = label;
      d.style.setProperty('--rc', rar || 'rgba(255,255,255,0.25)');
    });
  }
  iconImg(container, item) {
    const key = 'i_' + item.id;
    if (container.dataset.k === key) return;
    container.dataset.k = key;
    const img = document.createElement('img'); container.innerHTML = ''; container.appendChild(img);
    iconFor(item, (url) => { img.src = url; });
  }
  openOrder() { G.menus && G.menus.order(); }
  setDroneAlt(alt, sp) {
    if (alt === null) { this.e.droneHud.className = 'dronehud'; return; }
    this.e.droneHud.className = 'dronehud show';
    this.e.droneAlt.innerHTML = `ALT ${alt.toFixed(0)}m<br>SPD ${sp.toFixed(0)}m/s<br><span>${(G.time * 7 % 1) > 0.5 ? '● REC' : '○ REC'}</span>`;
  }
  setStrikeTimer(t, total) {
    if (t === null || t === undefined) { this.e.strikeTimer.className = 'striketimer'; return; }
    this.e.strikeTimer.className = 'striketimer show';
    this.e.strikeFill.style.width = (t / total * 100) + '%'; this.e.strikeText.textContent = t.toFixed(1) + 's';
  }
  setBoss(b) { this.extBoss = b; }
  setEventTimer(t) { if (!t) { this.e.evTimer.className = 'evtimer'; return; } this.e.evTimer.className = 'evtimer show'; this.e.evTimer.textContent = t; }

  // ------------------------------------------------------------ per frame
  update(dt) {
    const s = G.state, p = G.player; if (!s || !p) return;
    this.bannerT -= dt; if (this.bannerT <= 0 && this.e.banner.classList.contains('show')) this.e.banner.classList.remove('show');
    this.cardT -= dt; if (this.cardT <= 0) this.e.eventCard.classList.remove('show');
    this.luT -= dt; if (this.luT <= 0) this.e.levelUp.classList.remove('show');
    this.hitT -= dt; if (this.hitT <= 0) this.e.hitmark.className = 'hitmark';
    this.comboCallT -= dt; if (this.comboCallT <= 0) this.e.comboCall.classList.remove('pop');
    const fp = G.mode === 'fp';
    document.body.classList.toggle('mode-fp', fp);
    // clock
    const d = G.director;
    this.set('day', this.e.dayText, `DAY ${s.day}`);
    const f = d.frac;
    this.e.sunFill.style.width = (f * 100).toFixed(1) + '%';
    this.e.sunIcon.style.left = (f * 100).toFixed(1) + '%';
    this.set('sunic', this.e.sunIcon, d.phase === 'day' ? (G.events.rain ? '🌧️' : f > 0.8 ? '🌇' : '☀️') : '🌙');
    let wt;
    if (G.tutorial && G.tutorial.active) wt = 'Tutorial · the crows wait for you';
    else if (d.phase !== 'day') wt = 'Sunset — crows heading home';
    else {
      const h = G.birds.hostiles();
      const next = d.waves.find(w => !w.done);
      if (d.waveIdx === 0) wt = `First wave in ${Math.max(0, Math.ceil((d.waves[0].t - f) * d.dayLen))}s`;
      else wt = `Wave ${d.waveIdx}/${d.waveCount} · ${h} crow${h === 1 ? '' : 's'}` + (next ? ` · next in ${Math.max(0, Math.ceil((next.t - f) * d.dayLen))}s` : '');
    }
    this.set('wave', this.e.waveText, wt);
    // boss bar
    const bb = G.birds.bossBird && G.birds.bossBird.alive ? { name: '👑 BARON VON BEAK', hp: G.birds.bossBird.hp, max: G.birds.bossBird.maxHp } : this.extBoss;
    if (bb) { this.e.bossBar.classList.add('show'); this.set('bossn', this.e.bossName, bb.name); this.e.bossFill.style.width = clamp(bb.hp / bb.max * 100, 0, 100) + '%'; }
    else this.e.bossBar.classList.remove('show');
    // meters
    this.e.stamFill.style.width = (p.stamina / p.maxStamina * 100).toFixed(1) + '%';
    this.e.waterFill.style.width = (p.water * 100).toFixed(1) + '%';
    const pips = '●'.repeat(p.dashCharges) + '○'.repeat(Math.max(0, p.maxDash - p.dashCharges));
    this.set('dash', this.e.dashPips, 'DASH ' + pips);
    // ammo
    const gun = p.currentGun();
    if (gun && fp) {
      this.e.ammoBox.classList.add('show');
      this.set('gn', this.e.gunName, gun.name);
      this.set('an', this.e.ammoNow, String(p.ammo[gun.id] ?? 0));
      this.set('am', this.e.ammoMax, '/ ' + p.magSize(gun));
      this.e.ammoNow.classList.toggle('low', (p.ammo[gun.id] ?? 0) <= p.magSize(gun) * 0.25);
      this.e.reloadFill.style.width = p.reloading > 0 ? ((1 - p.reloading / p.reloadTotal) * 100) + '%' : '0%';
      this.e.ammoBox.classList.toggle('reloading', p.reloading > 0);
    } else this.e.ammoBox.classList.remove('show');
    // produce summary
    const prod = CROPS.filter(c => (s.produce[c.id] || 0) > 0).slice(0, 6).map(c => `<span>${c.icon}${s.produce[c.id]}</span>`).join('');
    this.set('prod', this.e.produceList, prod, 'innerHTML');
    // crosshair
    let spread = 8;
    if (gun) spread = 6 + (gun.spread || 0) * 3 * (p.ads > 0.5 ? 0.45 : 1) + p.recoil * 10 + (p.sprinting ? 8 : 0);
    this.e.cross.style.setProperty('--sp', spread.toFixed(1) + 'px');
    this.e.cross.style.opacity = !fp || (gun && gun.zoom && p.ads > 0.6) ? 0 : 1;
    document.getElementById('scope').classList.toggle('show', !!(fp && gun && gun.zoom && p.ads > 0.85));
    // combo timer
    if (G.progress.combo >= 2) this.e.comboFill.style.width = clamp(G.progress.comboT / (2.6 + (s.perks.combo || 0) * 0.6) * 100, 0, 100) + '%';
    this.uT = (this.uT || 0) - dt; if (this.uT < 0) { this.uT = 0.5; this.refreshObjectives(); }
  }
}
