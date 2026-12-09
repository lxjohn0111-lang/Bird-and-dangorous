// =====================================================================
//  KABOOM ACRES — game data: crops, birds, arsenal, defenses, strikes,
//  upgrades, perks, events. Everything is data-driven from here.
// =====================================================================
import { ic } from './ui/ic.js';


export const RARITY = {
  common:    { name: 'Common',    color: '#a9b4bb', glow: '#e6edf0', tier: 0 },
  uncommon:  { name: 'Uncommon',  color: '#5fd068', glow: '#c9ffcc', tier: 1 },
  rare:      { name: 'Rare',      color: '#3fa2ff', glow: '#c8e4ff', tier: 2 },
  epic:      { name: 'Epic',      color: '#bb63ff', glow: '#ead2ff', tier: 3 },
  legendary: { name: 'Legendary', color: '#ffad33', glow: '#ffe6b8', tier: 4 },
  mythic:    { name: 'Mythic',    color: '#ff4f86', glow: '#ffd0df', tier: 5 },
};

// ---------------------------------------------------------------------
// CROPS  (grow = seconds of well-watered growth to ripen)
// ---------------------------------------------------------------------
export const CROPS = [
  { id: 'carrot',     name: 'Carrot',        rarity: 'common',    lvl: 1,  seed: 3,    sell: 8,    grow: 38,  yield: [1, 2], hp: 30, color: '#ff8a2a', icon: ic('carrot') },
  { id: 'radish',     name: 'Radish',        rarity: 'common',    lvl: 1,  seed: 2,    sell: 6,    grow: 30,  yield: [1, 2], hp: 26, color: '#ff4f7a', icon: ic('radish') },
  { id: 'lettuce',    name: 'Lettuce',       rarity: 'common',    lvl: 2,  seed: 4,    sell: 11,   grow: 46,  yield: [1, 2], hp: 34, color: '#7fdc4b', icon: ic('lettuce') },
  { id: 'tomato',     name: 'Tomato',        rarity: 'uncommon',  lvl: 3,  seed: 7,    sell: 18,   grow: 62,  yield: [2, 3], hp: 44, color: '#ff3b2f', icon: ic('tomato') },
  { id: 'corn',       name: 'Corn',          rarity: 'uncommon',  lvl: 4,  seed: 8,    sell: 21,   grow: 72,  yield: [1, 3], hp: 48, color: '#ffd23a', icon: ic('corn') },
  { id: 'strawberry', name: 'Strawberry',    rarity: 'uncommon',  lvl: 6,  seed: 9,    sell: 24,   grow: 66,  yield: [2, 4], hp: 40, color: '#ff3355', icon: ic('strawberry') },
  { id: 'pumpkin',    name: 'Pumpkin',       rarity: 'rare',      lvl: 8,  seed: 18,   sell: 52,   grow: 105, yield: [1, 2], hp: 70, color: '#ff8c1a', icon: ic('pumpkin') },
  { id: 'eggplant',   name: 'Eggplant',      rarity: 'rare',      lvl: 10, seed: 16,   sell: 46,   grow: 95,  yield: [2, 3], hp: 62, color: '#7b3fb5', icon: ic('eggplant') },
  { id: 'chili',      name: 'Chili Pepper',  rarity: 'rare',      lvl: 12, seed: 20,   sell: 58,   grow: 90,  yield: [2, 4], hp: 58, color: '#ff2a1a', icon: ic('chili') },
  { id: 'watermelon', name: 'Watermelon',    rarity: 'epic',      lvl: 15, seed: 42,   sell: 125,  grow: 140, yield: [1, 2], hp: 95, color: '#3fbf4a', icon: ic('watermelon') },
  { id: 'sunflower',  name: 'Sunflower',     rarity: 'epic',      lvl: 18, seed: 48,   sell: 140,  grow: 150, yield: [1, 3], hp: 90, color: '#ffcf1f', icon: ic('sunflower') },
  { id: 'pineapple',  name: 'Pineapple',     rarity: 'epic',      lvl: 21, seed: 60,   sell: 175,  grow: 165, yield: [1, 2], hp: 100, color: '#f2b62a', icon: ic('pineapple') },
  { id: 'goldcorn',   name: 'Golden Corn',   rarity: 'legendary', lvl: 26, seed: 130,  sell: 420,  grow: 210, yield: [1, 3], hp: 130, color: '#ffd700', icon: ic('goldcorn') },
  { id: 'rainbowcarrot', name: 'Rainbow Carrot', rarity: 'legendary', lvl: 31, seed: 150, sell: 480, grow: 200, yield: [2, 3], hp: 120, color: '#ff6ad5', icon: ic('rainbowcarrot') },
  { id: 'moonpumpkin', name: 'Moon Pumpkin', rarity: 'mythic',    lvl: 38, seed: 380,  sell: 1250, grow: 280, yield: [1, 2], hp: 180, color: '#8f7bff', icon: ic('moonpumpkin') },
  { id: 'crystalmelon', name: 'Crystal Melon', rarity: 'mythic',  lvl: 46, seed: 520,  sell: 1800, grow: 320, yield: [1, 2], hp: 200, color: '#5ff3ff', icon: ic('crystalmelon') },
];
export const CROP = Object.fromEntries(CROPS.map(c => [c.id, c]));

// ---------------------------------------------------------------------
// BIRDS
// ---------------------------------------------------------------------
export const BIRDS = {
  crow:     { name: 'Crow',          hp: 10,  speed: 8.5, coins: 3,   xp: 4,   size: 1.0,  peck: 4,  minDay: 1 },
  pigeon:   { name: 'Pigeon',        hp: 6,   speed: 7.5, coins: 1,   xp: 2,   size: 0.82, peck: 2,  minDay: 1 },
  fatcrow:  { name: 'Chonky Crow',   hp: 28,  speed: 6.5, coins: 7,   xp: 9,   size: 1.35, peck: 7,  minDay: 3 },
  magpie:   { name: 'Magpie',        hp: 16,  speed: 11,  coins: 6,   xp: 7,   size: 0.95, peck: 5,  minDay: 4 },
  raven:    { name: 'Raven',         hp: 45,  speed: 10,  coins: 11,  xp: 14,  size: 1.25, peck: 9,  minDay: 6 },
  armored:  { name: 'Helmet Crow',   hp: 95,  speed: 7,   coins: 18,  xp: 22,  size: 1.15, peck: 8,  minDay: 9 },
  ninja:    { name: 'Ninja Crow',    hp: 30,  speed: 15,  coins: 14,  xp: 16,  size: 0.95, peck: 6,  minDay: 12 },
  mafia:    { name: 'Mob Crow',      hp: 60,  speed: 9,   coins: 22,  xp: 20,  size: 1.1,  peck: 9,  minDay: 15 },
  buzzard:  { name: 'Buzzard',       hp: 240, speed: 6,   coins: 55,  xp: 60,  size: 2.0,  peck: 18, minDay: 18 },
  golden:   { name: 'Golden Crow',   hp: 35,  speed: 13,  coins: 300, xp: 120, size: 1.1,  peck: 0,  minDay: 99 },
  seagull:  { name: 'Seagull',       hp: 14,  speed: 9,   coins: 4,   xp: 5,   size: 1.05, peck: 4,  minDay: 99 },
  boss:     { name: 'Baron von Beak', hp: 3500, speed: 5, coins: 1500, xp: 900, size: 5.5, peck: 40, minDay: 99 },
};

// ---------------------------------------------------------------------
// ARSENAL — firearms. dmg per bullet/pellet, rpm, mag, reload seconds,
// spread in degrees. `m` = model descriptor for the procedural gun builder.
// ---------------------------------------------------------------------
const W = [];
function gun(o) { W.push(Object.assign({ kind: 'gun', auto: false, pellets: 1, spread: 1.2, crit: 0, range: 160 }, o)); }

// Colors
const GM = '#3b3f46', GD = '#2a2d33', WD = '#8a5a35', WL = '#b07a48', OL = '#5d6b3a', TN = '#c9a46a', GO = '#f2c23a', RD = '#c8352c', BL = '#3a6fd8', PU = '#8048c8', WH = '#e8e4da', CY = '#4fe3ff', GR = '#57c04a', OR = '#ff8a2a', PK = '#ff6fae';

// ---- Pistols
gun({ id: 'peashooter', name: 'Pea Shooter', cat: 'Pistol', rarity: 'common', lvl: 1, price: 0, dmg: 9, rpm: 300, mag: 10, reload: 1.1, spread: 1.4, desc: 'Grandpa\'s first pistol. Smells like pickles.', m: { t: 'pistol', body: GM, acc: GR, grip: WD } });
gun({ id: 'farmhand9', name: 'Farmhand 9mm', cat: 'Pistol', rarity: 'common', lvl: 3, price: 180, dmg: 13, rpm: 340, mag: 14, reload: 1.1, desc: 'Reliable. Boring. Perfect.', m: { t: 'pistol', body: GD, acc: GM, grip: GD } });
gun({ id: 'machinepistol', name: 'Barn Buzzer', cat: 'Pistol', rarity: 'uncommon', lvl: 7, price: 900, dmg: 9, rpm: 820, auto: true, mag: 24, reload: 1.3, spread: 2.6, desc: 'Full-auto pistol. Sounds like an angry bee.', m: { t: 'pistol', body: OL, acc: GD, grip: GD, mag: 'long' } });
gun({ id: 'deserthawk', name: 'Desert Hawk .50', cat: 'Pistol', rarity: 'rare', lvl: 13, price: 3200, dmg: 48, rpm: 220, mag: 7, reload: 1.5, spread: 0.9, crit: 0.08, desc: 'A hand cannon pretending to be a pistol.', m: { t: 'pistol', body: '#c9ccd2', acc: GD, grip: GD, big: true } });
gun({ id: 'twinkle', name: 'Sparkle Shooter', cat: 'Pistol', rarity: 'epic', lvl: 24, price: 14500, dmg: 60, rpm: 420, mag: 15, reload: 1.0, spread: 0.8, crit: 0.12, desc: 'Every hit throws glitter. Crows hate glitter.', m: { t: 'pistol', body: PK, acc: WH, grip: PU } });
gun({ id: 'goldpistol', name: 'Golden Gat', cat: 'Pistol', rarity: 'legendary', lvl: 40, price: 62000, dmg: 150, rpm: 480, mag: 18, reload: 0.9, spread: 0.6, crit: 0.2, desc: 'Solid gold. Very heavy. Very shiny.', m: { t: 'pistol', body: GO, acc: '#fff3b0', grip: '#6a3d1e', big: true } });

// ---- Revolvers
gun({ id: 'oldbetsy', name: 'Old Betsy', cat: 'Revolver', rarity: 'common', lvl: 1, price: 0, dmg: 14, rpm: 160, mag: 6, reload: 1.6, spread: 0.7, crit: 0.05, desc: 'Six shots of family tradition.', m: { t: 'revolver', body: GM, acc: '#9aa0a8', grip: WD } });
gun({ id: 'rancher357', name: 'Rancher .357', cat: 'Revolver', rarity: 'uncommon', lvl: 5, price: 520, dmg: 26, rpm: 170, mag: 6, reload: 1.5, spread: 0.6, crit: 0.06, desc: 'For ranchers who mean business.', m: { t: 'revolver', body: '#b9bec6', acc: GD, grip: WL } });
gun({ id: 'thundermag', name: 'Thunder Magnum', cat: 'Revolver', rarity: 'rare', lvl: 11, price: 2400, dmg: 58, rpm: 150, mag: 6, reload: 1.6, spread: 0.5, crit: 0.1, desc: 'Every shot is a thunderclap.', m: { t: 'revolver', body: GD, acc: RD, grip: GD, long: true } });
gun({ id: 'sheriff', name: 'Sheriff\'s Hand Cannon', cat: 'Revolver', rarity: 'epic', lvl: 22, price: 12000, dmg: 135, rpm: 140, mag: 5, reload: 1.7, spread: 0.4, crit: 0.15, pierce: 2, desc: 'Shoots through two crows. Sometimes three.', m: { t: 'revolver', body: '#d9dce0', acc: GO, grip: '#5a2f1a', long: true } });
gun({ id: 'sixgold', name: 'Midas Six-Shooter', cat: 'Revolver', rarity: 'legendary', lvl: 36, price: 48000, dmg: 330, rpm: 190, mag: 6, reload: 1.2, spread: 0.3, crit: 0.22, pierce: 3, desc: 'Turns feathers into... more feathers.', m: { t: 'revolver', body: GO, acc: '#fff3b0', grip: WH, long: true } });

// ---- SMGs
gun({ id: 'compactsmg', name: 'Compact SMG', cat: 'SMG', rarity: 'common', lvl: 4, price: 380, dmg: 8, rpm: 780, auto: true, mag: 30, reload: 1.4, spread: 2.4, desc: 'Small, loud, and very busy.', m: { t: 'smg', body: GD, acc: GM, stock: 'wire', mag: 'box' } });
gun({ id: 'cobsmg', name: 'Corn-Cob SMG', cat: 'SMG', rarity: 'uncommon', lvl: 8, price: 1100, dmg: 11, rpm: 840, auto: true, mag: 40, reload: 1.5, spread: 2.2, desc: 'The magazine is a literal corn cob. Don\'t ask.', m: { t: 'smg', body: OL, acc: '#ffd23a', stock: 'wire', mag: 'cob' } });
gun({ id: 'viper', name: 'Viper PDW', cat: 'SMG', rarity: 'rare', lvl: 14, price: 3800, dmg: 17, rpm: 1000, auto: true, mag: 45, reload: 1.3, spread: 1.9, desc: 'Ridiculous fire rate. Zero chill.', m: { t: 'smg', body: '#2f3a2f', acc: GR, stock: 'tac', mag: 'box', sight: 'dot' } });
gun({ id: 'typewriter', name: 'Barnyard Typewriter', cat: 'SMG', rarity: 'rare', lvl: 17, price: 5600, dmg: 18, rpm: 760, auto: true, mag: 70, reload: 2.2, spread: 2.6, desc: 'Drum-fed classic. Clackety clack.', m: { t: 'smg', body: GD, acc: WD, stock: 'wood', mag: 'drum', wood: WD } });
gun({ id: 'turbosmg', name: 'Turbo Twister', cat: 'SMG', rarity: 'epic', lvl: 27, price: 19000, dmg: 30, rpm: 1150, auto: true, mag: 60, reload: 1.2, spread: 1.6, desc: 'Fires so fast it whistles.', m: { t: 'smg', body: BL, acc: WH, stock: 'tac', mag: 'box', sight: 'dot' } });
gun({ id: 'goldsmg', name: 'Gilded Gust', cat: 'SMG', rarity: 'legendary', lvl: 43, price: 72000, dmg: 70, rpm: 1100, auto: true, mag: 80, reload: 1.1, spread: 1.4, crit: 0.12, desc: 'A golden hurricane of hot lead.', m: { t: 'smg', body: GO, acc: GD, stock: 'tac', mag: 'drum', sight: 'dot' } });

// ---- Assault rifles
gun({ id: 'ranchrifle', name: 'Ranch Rifle', cat: 'Rifle', rarity: 'common', lvl: 5, price: 600, dmg: 14, rpm: 600, auto: true, mag: 30, reload: 1.7, spread: 1.4, desc: 'The farm\'s favorite workhorse.', m: { t: 'rifle', body: GD, acc: WD, stock: 'wood', mag: 'curved', wood: WD } });
gun({ id: 'mfarm', name: 'M-Farm Carbine', cat: 'Rifle', rarity: 'uncommon', lvl: 9, price: 1500, dmg: 19, rpm: 680, auto: true, mag: 30, reload: 1.6, spread: 1.2, desc: 'Tactical tractor energy.', m: { t: 'rifle', body: GD, acc: GM, stock: 'tac', mag: 'box', sight: 'dot' } });
gun({ id: 'burstrifle', name: 'Triple Tap', cat: 'Rifle', rarity: 'uncommon', lvl: 12, price: 2600, dmg: 26, rpm: 900, burst: 3, mag: 30, reload: 1.6, spread: 0.9, desc: 'Three-round bursts. Three crows down.', m: { t: 'rifle', body: '#4a4f45', acc: TN, stock: 'tac', mag: 'box', sight: 'dot' } });
gun({ id: 'bullpup', name: 'Bullpup Buckaroo', cat: 'Rifle', rarity: 'rare', lvl: 16, price: 5000, dmg: 28, rpm: 760, auto: true, mag: 40, reload: 1.5, spread: 1.1, desc: 'Compact, accurate, and a bit weird looking.', m: { t: 'bullpup', body: TN, acc: GD, mag: 'box', sight: 'dot' } });
gun({ id: 'tactical', name: 'Tactical Tiller', cat: 'Rifle', rarity: 'rare', lvl: 19, price: 7400, dmg: 36, rpm: 720, auto: true, mag: 35, reload: 1.5, spread: 1.0, desc: 'Has six rails and a flashlight for some reason.', m: { t: 'rifle', body: OL, acc: GD, stock: 'tac', mag: 'box', sight: 'holo', rails: true } });
gun({ id: 'battlerifle', name: 'Haymaker BR', cat: 'Rifle', rarity: 'epic', lvl: 26, price: 17500, dmg: 72, rpm: 560, auto: true, mag: 25, reload: 1.8, spread: 0.8, crit: 0.08, desc: 'Heavy rounds. Heavy feelings.', m: { t: 'rifle', body: GD, acc: '#7a5a3a', stock: 'wood', mag: 'box', sight: 'scope', wood: '#7a4a2a', long: true } });
gun({ id: 'goldar', name: 'Sovereign AR', cat: 'Rifle', rarity: 'legendary', lvl: 39, price: 58000, dmg: 125, rpm: 760, auto: true, mag: 45, reload: 1.3, spread: 0.7, crit: 0.12, desc: 'Royal-grade crow removal.', m: { t: 'rifle', body: GO, acc: GD, stock: 'tac', mag: 'curved', sight: 'holo' } });

// ---- DMR / Marksman
gun({ id: 'leveraction', name: 'Lever-Action Larry', cat: 'Marksman', rarity: 'common', lvl: 2, price: 120, dmg: 24, rpm: 110, mag: 8, reload: 2.0, spread: 0.3, crit: 0.08, desc: 'Cha-chunk. Bang. Cha-chunk.', m: { t: 'lever', body: GM, acc: WD, wood: WL } });
gun({ id: 'huntingrifle', name: 'Hunting Rifle', cat: 'Marksman', rarity: 'uncommon', lvl: 6, price: 760, dmg: 42, rpm: 130, mag: 6, reload: 1.8, spread: 0.2, crit: 0.1, zoom: 40, desc: 'Comes with a scope and a camo sticker.', m: { t: 'lever', body: GD, acc: WD, wood: WD, sight: 'scope' } });
gun({ id: 'dmr', name: 'Marksman Mule', cat: 'Marksman', rarity: 'rare', lvl: 15, price: 4600, dmg: 74, rpm: 260, mag: 15, reload: 1.7, spread: 0.2, crit: 0.12, zoom: 38, desc: 'Semi-auto precision for crow snipers.', m: { t: 'rifle', body: '#5a5f52', acc: GD, stock: 'tac', mag: 'box', sight: 'scope', long: true } });
gun({ id: 'scout', name: 'Scarecrow Scout', cat: 'Marksman', rarity: 'epic', lvl: 25, price: 16000, dmg: 150, rpm: 230, mag: 12, reload: 1.5, spread: 0.15, crit: 0.18, zoom: 34, pierce: 2, desc: 'Light, quick, and terrifyingly accurate.', m: { t: 'rifle', body: '#c7b089', acc: GD, stock: 'skel', mag: 'box', sight: 'scope', long: true } });

// ---- Snipers
gun({ id: 'boltsniper', name: 'Bolt Bertha', cat: 'Sniper', rarity: 'uncommon', lvl: 10, price: 2000, dmg: 120, rpm: 55, mag: 5, reload: 2.2, spread: 0.05, crit: 0.15, zoom: 22, pierce: 3, desc: 'One shot. One very surprised crow.', m: { t: 'sniper', body: OL, acc: GD, stock: 'wood', wood: OL, sight: 'bigscope' } });
gun({ id: 'longtom', name: 'Long Tom', cat: 'Sniper', rarity: 'rare', lvl: 18, price: 6800, dmg: 240, rpm: 60, mag: 5, reload: 2.2, spread: 0.04, crit: 0.18, zoom: 20, pierce: 4, desc: 'So long it needs its own zip code.', m: { t: 'sniper', body: GD, acc: WD, stock: 'wood', wood: WD, sight: 'bigscope', long: true } });
gun({ id: 'antimaterial', name: 'Anti-Crow .50', cat: 'Sniper', rarity: 'epic', lvl: 29, price: 23000, dmg: 520, rpm: 70, mag: 6, reload: 2.4, spread: 0.04, crit: 0.2, zoom: 18, pierce: 8, desc: 'Absolutely unnecessary. Absolutely amazing.', m: { t: 'sniper', body: '#4b5240', acc: GD, stock: 'tac', sight: 'bigscope', long: true, muzzle: 'brake', bipod: true } });
gun({ id: 'twinscope', name: 'Double Vision', cat: 'Sniper', rarity: 'epic', lvl: 33, price: 31000, dmg: 420, rpm: 110, mag: 8, reload: 2.0, spread: 0.04, crit: 0.25, zoom: 20, pierce: 5, desc: 'Two scopes. Twice the crows. Probably.', m: { t: 'sniper', body: '#2f3640', acc: CY, stock: 'tac', sight: 'twinscope', long: true, muzzle: 'brake' } });
gun({ id: 'finalharvest', name: 'The Final Harvest', cat: 'Sniper', rarity: 'legendary', lvl: 47, price: 92000, dmg: 1400, rpm: 75, mag: 7, reload: 1.8, spread: 0.02, crit: 0.3, zoom: 16, pierce: 20, desc: 'The last thing a crow ever sees is gold.', m: { t: 'sniper', body: GO, acc: GD, stock: 'tac', sight: 'bigscope', long: true, muzzle: 'brake', bipod: true } });

// ---- Shotguns
gun({ id: 'doublebarrel', name: 'Double Trouble', cat: 'Shotgun', rarity: 'common', lvl: 2, price: 150, dmg: 7, pellets: 9, rpm: 240, mag: 2, reload: 1.7, spread: 6, desc: 'Two barrels. Twice the trouble.', m: { t: 'shotgun', body: GM, acc: GD, wood: WL, barrels: 2 } });
gun({ id: 'pumpshotgun', name: 'Pump Action Pete', cat: 'Shotgun', rarity: 'common', lvl: 4, price: 420, dmg: 8, pellets: 9, rpm: 75, mag: 6, reload: 2.0, spread: 5.5, desc: 'Shk-shk BOOM. Shk-shk BOOM.', m: { t: 'shotgun', body: GD, acc: GD, wood: WD, pump: true } });
gun({ id: 'sawedoff', name: 'Sawed-Off Sally', cat: 'Shotgun', rarity: 'uncommon', lvl: 8, price: 1200, dmg: 12, pellets: 12, rpm: 300, mag: 2, reload: 1.3, spread: 9, desc: 'Short barrel, short temper, wide spread.', m: { t: 'shotgun', body: GM, acc: GD, wood: '#6a3d1e', barrels: 2, short: true } });
gun({ id: 'autoshotgun', name: 'Auto Thresher', cat: 'Shotgun', rarity: 'rare', lvl: 15, price: 4800, dmg: 12, pellets: 9, rpm: 300, auto: true, mag: 10, reload: 2.2, spread: 5.5, desc: 'Full-auto shotgun. Threshes crows like wheat.', m: { t: 'shotgun', body: '#3a3f2e', acc: GD, stock: 'tac', mag: 'box' } });
gun({ id: 'drumshotgun', name: 'Drum Roll', cat: 'Shotgun', rarity: 'epic', lvl: 23, price: 13500, dmg: 20, pellets: 10, rpm: 360, auto: true, mag: 24, reload: 2.4, spread: 5.5, desc: 'Ba-dum-tss. Ba-dum-BOOM.', m: { t: 'shotgun', body: GD, acc: RD, stock: 'tac', mag: 'drum' } });
gun({ id: 'quadbarrel', name: 'Quad Squad', cat: 'Shotgun', rarity: 'epic', lvl: 28, price: 21000, dmg: 30, pellets: 28, rpm: 120, mag: 1, reload: 1.4, spread: 10, desc: 'Four barrels fire at once. Your shoulder is fine.', m: { t: 'shotgun', body: GM, acc: GD, wood: WD, barrels: 4 } });
gun({ id: 'dragonbreath', name: 'Dragon\'s Breath', cat: 'Shotgun', rarity: 'legendary', lvl: 37, price: 52000, dmg: 34, pellets: 12, rpm: 200, auto: true, mag: 12, reload: 1.9, spread: 6, burn: 25, desc: 'Incendiary shells. Feathers + fire = fun.', m: { t: 'shotgun', body: '#3a2420', acc: OR, stock: 'tac', mag: 'box', pump: true } });

// ---- LMGs
gun({ id: 'squadlmg', name: 'Squad Support', cat: 'LMG', rarity: 'uncommon', lvl: 11, price: 2300, dmg: 16, rpm: 700, auto: true, mag: 100, reload: 3.2, spread: 2.2, desc: 'A hundred reasons for crows to leave.', m: { t: 'lmg', body: GD, acc: OL, mag: 'box', bipod: true } });
gun({ id: 'haybaler', name: 'The Hay Baler', cat: 'LMG', rarity: 'rare', lvl: 17, price: 5900, dmg: 22, rpm: 760, auto: true, mag: 150, reload: 3.4, spread: 2.1, desc: 'Belt-fed. Bales crows into neat little piles.', m: { t: 'lmg', body: '#5a4a32', acc: GD, mag: 'belt', bipod: true } });
gun({ id: 'heavymg', name: 'Heavy Harvester', cat: 'LMG', rarity: 'epic', lvl: 26, price: 18000, dmg: 46, rpm: 650, auto: true, mag: 200, reload: 3.6, spread: 1.8, desc: 'Tractor-mounted. Except it\'s in your hands.', m: { t: 'lmg', body: GD, acc: GD, mag: 'belt', bipod: true, heavy: true } });
gun({ id: 'twinmg', name: 'Twin Thunder', cat: 'LMG', rarity: 'epic', lvl: 32, price: 29000, dmg: 50, rpm: 1100, auto: true, mag: 240, reload: 3.4, spread: 2.0, desc: 'Two machine guns welded together by Uncle Gus.', m: { t: 'lmg', body: GM, acc: RD, mag: 'belt', twin: true } });
gun({ id: 'goldlmg', name: 'Golden Gale', cat: 'LMG', rarity: 'legendary', lvl: 45, price: 82000, dmg: 110, rpm: 900, auto: true, mag: 300, reload: 2.8, spread: 1.6, crit: 0.1, desc: 'A storm of golden bullets.', m: { t: 'lmg', body: GO, acc: GD, mag: 'belt', bipod: true } });

// ---- Miniguns
gun({ id: 'minigun', name: 'Mini Gus', cat: 'Minigun', rarity: 'rare', lvl: 20, price: 9000, dmg: 18, rpm: 2000, auto: true, mag: 400, reload: 4.0, spread: 2.8, spin: 0.8, desc: 'Brrrrrrrrrrrrrt.', m: { t: 'minigun', body: GD, acc: GM } });
gun({ id: 'megaminigun', name: 'Mega Gus', cat: 'Minigun', rarity: 'epic', lvl: 30, price: 26000, dmg: 34, rpm: 2600, auto: true, mag: 600, reload: 4.2, spread: 2.6, spin: 0.9, desc: 'BRRRRRRRRRRRRRRRRRRRRRT.', m: { t: 'minigun', body: '#2a2a2a', acc: RD, big: true } });
gun({ id: 'gatlinggourd', name: 'Gatling Gourd', cat: 'Minigun', rarity: 'legendary', lvl: 42, price: 68000, dmg: 70, rpm: 3000, auto: true, mag: 800, reload: 3.8, spread: 2.4, spin: 0.7, burn: 10, desc: 'Fires flaming pumpkin seeds. Seasonal!', m: { t: 'minigun', body: '#ff8c1a', acc: '#3a6a2a', big: true } });

// ---- Launchers (projectile explosives)
gun({ id: 'grenadelauncher', name: 'Thump Gun', cat: 'Launcher', rarity: 'uncommon', lvl: 7, price: 1000, dmg: 40, rpm: 90, mag: 1, reload: 1.4, spread: 0.6, proj: { type: 'grenade', speed: 38, grav: 14, radius: 5, fuse: 3 }, desc: 'Thoomp. ...BOOM.', m: { t: 'launcher', body: OL, acc: GD, style: 'gl' } });
gun({ id: 'rpg', name: 'RPG-Farm', cat: 'Launcher', rarity: 'rare', lvl: 10, price: 2200, dmg: 120, rpm: 50, mag: 1, reload: 2.0, spread: 0.3, proj: { type: 'rocket', speed: 55, grav: 0, radius: 7.5 }, desc: 'Rocket-propelled garden care.', m: { t: 'launcher', body: OL, acc: WD, style: 'rpg' } });
gun({ id: 'drumgl', name: 'Popper Drum GL', cat: 'Launcher', rarity: 'rare', lvl: 14, price: 4200, dmg: 55, rpm: 180, mag: 6, reload: 2.6, spread: 1.0, proj: { type: 'grenade', speed: 40, grav: 14, radius: 5.5, fuse: 2.5 }, desc: 'Six grenades in a revolving drum. Party time.', m: { t: 'launcher', body: GD, acc: TN, style: 'drumgl' } });
gun({ id: 'bazooka', name: 'Barnzooka', cat: 'Launcher', rarity: 'rare', lvl: 16, price: 5400, dmg: 180, rpm: 45, mag: 1, reload: 2.2, spread: 0.3, proj: { type: 'rocket', speed: 48, grav: 0, radius: 9 }, desc: 'Big tube. Bigger boom.', m: { t: 'launcher', body: '#4a5a3a', acc: GD, style: 'bazooka' } });
gun({ id: 'tomatobazooka', name: 'Tomato Bazooka', cat: 'Launcher', rarity: 'uncommon', lvl: 9, price: 1600, dmg: 60, rpm: 120, mag: 4, reload: 1.8, spread: 1, proj: { type: 'tomato', speed: 42, grav: 9, radius: 4.5 }, desc: 'Explosive heirloom tomatoes. Organic!', m: { t: 'launcher', body: RD, acc: GR, style: 'veg' } });
gun({ id: 'pumpkincannon', name: 'Pumpkin Cannon', cat: 'Launcher', rarity: 'epic', lvl: 21, price: 11000, dmg: 260, rpm: 70, mag: 3, reload: 2.2, spread: 0.6, proj: { type: 'pumpkin', speed: 40, grav: 10, radius: 10 }, desc: 'Launches exploding jack-o\'-lanterns.', m: { t: 'launcher', body: '#ff8c1a', acc: '#3a6a2a', style: 'cannon' } });
gun({ id: 'quadrocket', name: 'Quad Rocket Pod', cat: 'Launcher', rarity: 'epic', lvl: 25, price: 16500, dmg: 150, rpm: 300, mag: 4, reload: 2.8, spread: 2.0, proj: { type: 'rocket', speed: 52, grav: 0, radius: 7.5 }, desc: 'Four rockets, rapid fire. Sky goes boom.', m: { t: 'launcher', body: GD, acc: RD, style: 'quad' } });
gun({ id: 'homing', name: 'Seeker Sally', cat: 'Launcher', rarity: 'epic', lvl: 31, price: 27000, dmg: 220, rpm: 120, mag: 3, reload: 2.4, spread: 2, proj: { type: 'rocket', speed: 44, grav: 0, radius: 8, homing: 3.2 }, desc: 'Homing rockets. They really want to meet a crow.', m: { t: 'launcher', body: WH, acc: RD, style: 'rpg' } });
gun({ id: 'fireworklauncher', name: 'Firework Fiesta', cat: 'Launcher', rarity: 'epic', lvl: 34, price: 34000, dmg: 95, rpm: 420, auto: true, mag: 12, reload: 2.6, spread: 3, proj: { type: 'firework', speed: 48, grav: 2, radius: 6, homing: 1.4 }, desc: 'Every day is the 4th of July.', m: { t: 'launcher', body: PU, acc: GO, style: 'quad' } });
gun({ id: 'thermobaric', name: 'Sunburst Launcher', cat: 'Launcher', rarity: 'legendary', lvl: 44, price: 76000, dmg: 900, rpm: 40, mag: 2, reload: 2.6, spread: 0.3, proj: { type: 'rocket', speed: 50, grav: 0, radius: 16 }, desc: 'Creates a tiny sun. Briefly.', m: { t: 'launcher', body: '#2a2a2a', acc: GO, style: 'bazooka' } });

// ---- Flamethrowers
gun({ id: 'flamethrower', name: 'Weed Burner', cat: 'Flamethrower', rarity: 'rare', lvl: 12, price: 2800, dmg: 7, rpm: 1200, auto: true, mag: 120, reload: 2.4, spread: 4, flame: true, range: 15, burn: 14, desc: 'For weeds. And crows. Mostly crows.', m: { t: 'flamer', body: RD, acc: GD } });
gun({ id: 'hotsauce', name: 'Hot Sauce Hose', cat: 'Flamethrower', rarity: 'epic', lvl: 22, price: 12500, dmg: 14, rpm: 1300, auto: true, mag: 160, reload: 2.4, spread: 4, flame: true, range: 19, burn: 30, desc: 'Ghost-pepper fuel. Extremely spicy.', m: { t: 'flamer', body: '#ff5a1a', acc: GR } });
gun({ id: 'blueflame', name: 'Blue Blaze', cat: 'Flamethrower', rarity: 'epic', lvl: 30, price: 25000, dmg: 26, rpm: 1400, auto: true, mag: 200, reload: 2.2, spread: 3.5, flame: true, blue: true, range: 22, burn: 55, desc: 'Burns hotter than a July barn roof.', m: { t: 'flamer', body: BL, acc: WH } });
gun({ id: 'dragonhose', name: 'Dragon Hose', cat: 'Flamethrower', rarity: 'legendary', lvl: 41, price: 66000, dmg: 52, rpm: 1500, auto: true, mag: 260, reload: 2.0, spread: 4.5, flame: true, range: 28, burn: 120, desc: 'Legend says it was a real dragon once.', m: { t: 'flamer', body: '#5a1a1a', acc: GO, big: true } });

// ---- Energy / Sci-fi
gun({ id: 'laserrifle', name: 'Laser Lariat', cat: 'Energy', rarity: 'rare', lvl: 19, price: 7800, dmg: 13, rpm: 1500, auto: true, mag: 150, reload: 2.0, spread: 0, beam: 'laser', desc: 'Continuous beam. Pew pew forever.', m: { t: 'ray', body: WH, acc: RD, glow: '#ff3355' } });
gun({ id: 'teslagun', name: 'Tesla Tickler', cat: 'Energy', rarity: 'epic', lvl: 24, price: 14000, dmg: 40, rpm: 400, auto: true, mag: 40, reload: 2.0, spread: 0, beam: 'tesla', chain: 5, desc: 'Lightning that hops from crow to crow.', m: { t: 'ray', body: '#30343c', acc: CY, glow: CY, coils: true } });
gun({ id: 'freezeray', name: 'Brain Freeze Ray', cat: 'Energy', rarity: 'epic', lvl: 27, price: 20000, dmg: 18, rpm: 1400, auto: true, mag: 160, reload: 2.0, spread: 0, beam: 'freeze', desc: 'Frozen crows fall slowly and shatter nicely.', m: { t: 'ray', body: '#dff6ff', acc: BL, glow: '#9fe8ff' } });
gun({ id: 'railgun', name: 'Rail Rancher', cat: 'Energy', rarity: 'legendary', lvl: 35, price: 45000, dmg: 900, rpm: 60, mag: 4, reload: 2.2, spread: 0, beam: 'rail', pierce: 99, desc: 'Pierces every crow in a line. Every. Single. One.', m: { t: 'ray', body: '#2a2f38', acc: BL, glow: '#6fb6ff', long: true } });
gun({ id: 'plasma', name: 'Plasma Pitchfork', cat: 'Energy', rarity: 'legendary', lvl: 38, price: 52000, dmg: 260, rpm: 260, auto: true, mag: 20, reload: 2.2, spread: 0.8, proj: { type: 'plasma', speed: 70, grav: 0, radius: 5 }, desc: 'Three-pronged plasma bolts. Very farm. Very future.', m: { t: 'ray', body: '#3a2a50', acc: '#c46bff', glow: '#d58bff', fork: true } });
gun({ id: 'quantum', name: 'Quantum Cropduster', cat: 'Energy', rarity: 'mythic', lvl: 52, price: 140000, dmg: 160, rpm: 1600, auto: true, mag: 300, reload: 1.6, spread: 0, beam: 'laser', chain: 3, desc: 'Prismatic beam that splits on impact.', m: { t: 'ray', body: WH, acc: PK, glow: '#ff9ef0', long: true, coils: true } });

// ---- Novelty
gun({ id: 'eggblaster', name: 'Egg Blaster', cat: 'Novelty', rarity: 'common', lvl: 3, price: 260, dmg: 18, rpm: 240, auto: true, mag: 12, reload: 1.6, spread: 1.6, proj: { type: 'egg', speed: 45, grav: 8, radius: 2.2 }, desc: 'Fresh from Henrietta. Splat!', m: { t: 'launcher', body: '#f2e6c8', acc: '#ffcc33', style: 'veg' } });
gun({ id: 'cornpopper', name: 'Corn Popper', cat: 'Novelty', rarity: 'uncommon', lvl: 6, price: 700, dmg: 6, pellets: 16, rpm: 160, mag: 6, reload: 1.8, spread: 8, desc: 'Popcorn shotgun. Smells buttery.', m: { t: 'shotgun', body: '#ffd23a', acc: RD, stock: 'tac', pump: true } });
gun({ id: 'chickenrifle', name: 'Rubber Chicken Rifle', cat: 'Novelty', rarity: 'rare', lvl: 13, price: 3000, dmg: 55, rpm: 300, mag: 8, reload: 1.6, spread: 0.6, crit: 0.2, desc: 'Squeaks on every shot. Crits a lot.', m: { t: 'rifle', body: '#ffe14a', acc: '#ff8a2a', stock: 'wood', wood: '#ffe14a', mag: 'none' } });
gun({ id: 'bubbleblaster', name: 'Bubble Trouble', cat: 'Novelty', rarity: 'rare', lvl: 18, price: 6200, dmg: 30, rpm: 600, auto: true, mag: 50, reload: 2.0, spread: 3, proj: { type: 'bubble', speed: 24, grav: -0.5, radius: 3.5 }, desc: 'Bubbles trap crows and float them away.', m: { t: 'ray', body: '#8fe3ff', acc: PK, glow: '#bff4ff' } });
gun({ id: 'leafblower', name: 'Leaf Blower 9000', cat: 'Novelty', rarity: 'epic', lvl: 23, price: 13000, dmg: 9, rpm: 1500, auto: true, mag: 300, reload: 2.0, spread: 6, flame: true, wind: true, range: 24, desc: 'Blows crows right off the map. Literally.', m: { t: 'flamer', body: '#ff9a1a', acc: GD, blower: true } });
gun({ id: 'banjo', name: 'Banjo Blaster', cat: 'Novelty', rarity: 'legendary', lvl: 48, price: 98000, dmg: 380, rpm: 500, auto: true, mag: 40, reload: 1.6, spread: 0.6, proj: { type: 'note', speed: 60, grav: 0, radius: 6, homing: 2.5 }, desc: 'Plays devastating bluegrass solos.', m: { t: 'banjo', body: WL, acc: GO } });
gun({ id: 'cowcannon', name: 'Moo-ltiverse Cannon', cat: 'Novelty', rarity: 'mythic', lvl: 56, price: 175000, dmg: 2600, rpm: 50, mag: 2, reload: 2.4, spread: 0.3, proj: { type: 'cow', speed: 45, grav: 6, radius: 18 }, desc: 'Launches a (very safe, very bouncy) cartoon cow.', m: { t: 'launcher', body: WH, acc: '#2a2a2a', style: 'cannon' } });
gun({ id: 'rainbowgun', name: 'Rainbow Annihilator', cat: 'Energy', rarity: 'mythic', lvl: 60, price: 250000, dmg: 1200, rpm: 600, auto: true, mag: 100, reload: 1.4, spread: 0.5, proj: { type: 'plasma', speed: 90, grav: 0, radius: 9, homing: 1.2, rainbow: true }, desc: 'The final word in crow management.', m: { t: 'ray', body: WH, acc: PK, glow: '#ffffff', long: true, coils: true, rainbow: true } });

export const GUNS = W;

// ---------------------------------------------------------------------
// THROWABLES / EXPLOSIVES  (bought in packs; gadget slot)
// ---------------------------------------------------------------------
export const THROWABLES = [
  { id: 'grenade',   name: 'Frag Grenade',     rarity: 'common',   lvl: 3,  price: 90,    pack: 5, dmg: 70,   radius: 6,  fuse: 2.2, desc: 'Classic pineapple. Not the fruit kind.', m: { t: 'grenade', body: OL } },
  { id: 'molotov',   name: 'Molotov Cocktail', rarity: 'uncommon', lvl: 5,  price: 140,   pack: 5, dmg: 20,   radius: 5,  impact: true, fire: 8, burn: 20, desc: 'Leaves a pool of fire. Crows hate warm feet.', m: { t: 'bottle', body: '#4aa84a' } },
  { id: 'dynamite',  name: 'Dynamite Bundle',  rarity: 'uncommon', lvl: 7,  price: 220,   pack: 5, dmg: 150,  radius: 8,  fuse: 2.6, desc: 'Three sticks of pure cartoon energy.', m: { t: 'dynamite', body: RD } },
  { id: 'sticky',    name: 'Sticky Bomb',      rarity: 'rare',     lvl: 10, price: 380,   pack: 5, dmg: 180,  radius: 7,  fuse: 2.0, sticky: true, desc: 'Sticks to crows. Crows do not enjoy this.', m: { t: 'sticky', body: '#5ab84a' } },
  { id: 'cluster',   name: 'Cluster Grenade',  rarity: 'rare',     lvl: 14, price: 600,   pack: 5, dmg: 120,  radius: 6,  fuse: 2.0, cluster: 6, desc: 'Splits into six angry little grenades.', m: { t: 'grenade', body: RD } },
  { id: 'seedmine',  name: 'Seed Mine',        rarity: 'rare',     lvl: 16, price: 700,   pack: 5, dmg: 260,  radius: 7,  mine: true, desc: 'Looks like birdseed. Is not birdseed.', m: { t: 'mine', body: '#d9b36a' } },
  { id: 'beehive',   name: 'Beehive Grenade',  rarity: 'epic',     lvl: 20, price: 1100,  pack: 5, dmg: 18,   radius: 12, fuse: 1.5, bees: 14, desc: 'Releases a swarm of very loyal bees.', m: { t: 'hive', body: '#ffc61a' } },
  { id: 'glitter',   name: 'Glitter Bomb',     rarity: 'epic',     lvl: 24, price: 1500,  pack: 5, dmg: 260,  radius: 13, fuse: 1.8, stun: 4, desc: 'Fabulous. Devastating. Impossible to clean.', m: { t: 'grenade', body: PK } },
  { id: 'fireworkbox', name: 'Firework Battery', rarity: 'epic',   lvl: 28, price: 2200,  pack: 3, dmg: 90,   radius: 6,  fireworks: 24, desc: 'Place it, light it, enjoy the show.', m: { t: 'box', body: RD } },
  { id: 'blackhole', name: 'Black Hole Grenade', rarity: 'legendary', lvl: 35, price: 4800, pack: 3, dmg: 900, radius: 18, fuse: 1.5, vortex: 3.5, desc: 'Sucks every crow nearby into a tiny void. Then pop!', m: { t: 'orb', body: '#2a1a4a' } },
  { id: 'popcornbomb', name: 'Popcorn Bomb',   rarity: 'legendary', lvl: 40, price: 6500, pack: 3, dmg: 600,  radius: 16, fuse: 2.0, cluster: 12, desc: 'Explodes into a hundred buttery explosions.', m: { t: 'bucket', body: RD } },
  { id: 'thunderjar', name: 'Thunder Jar',     rarity: 'legendary', lvl: 46, price: 9000, pack: 3, dmg: 400,  radius: 25, fuse: 1.0, storm: 8, desc: 'A storm in a jar. Lightning hits only crows.', m: { t: 'jar', body: CY } },
  { id: 'piebomb',   name: 'Grandma\'s Pie Bomb', rarity: 'mythic', lvl: 54, price: 16000, pack: 3, dmg: 2400, radius: 22, fuse: 2.0, desc: 'Grandma Mabel\'s secret recipe. Feared by crows worldwide.', m: { t: 'pie', body: '#e8b46a' } },
];

// ---------------------------------------------------------------------
// DEFENSES — placeable structures. range in meters, rate = shots/sec
// ---------------------------------------------------------------------
export const DEFENSES = [
  { id: 'scarecrow',   name: 'Scarecrow Steve',    rarity: 'common',   lvl: 1,  price: 60,     type: 'scare',   range: 7,  desc: 'Scares crows away from nearby crops. Mostly.', m: { t: 'scarecrow', shirt: '#d8523a', hat: '#e8c25a' } },
  { id: 'sprinkler',   name: 'Sprinkler',          rarity: 'common',   lvl: 2,  price: 80,     type: 'water',   range: 4.5, rate: 0.35, desc: 'Waters every crop in range. Never forgets.', m: { t: 'sprinkler' } },
  { id: 'autoturret',  name: 'Auto Turret',        rarity: 'uncommon', lvl: 4,  price: 450,    type: 'gun',     range: 30, rate: 4,  dmg: 9,  desc: 'Shoots crows automatically. Your new best friend.', m: { t: 'turret', body: '#4a7a3a', eye: '#ff3322' } },
  { id: 'scarecrow2',  name: 'Scarecrow Deluxe',   rarity: 'uncommon', lvl: 6,  price: 700,    type: 'scare',   range: 12, desc: 'Has a scary face and a fancy hat. Bigger scare radius.', m: { t: 'scarecrow', shirt: '#3a6fd8', hat: '#2a2a2a', deluxe: true } },
  { id: 'twinturret',  name: 'Twin Turret',        rarity: 'uncommon', lvl: 8,  price: 1400,   type: 'gun',     range: 34, rate: 8,  dmg: 12, desc: 'Two barrels, alternate fire.', m: { t: 'turret', body: '#3a5a8a', eye: '#ffcc22', twin: true } },
  { id: 'zapper',      name: 'Crow Zapper',        rarity: 'rare',     lvl: 10, price: 2100,   type: 'zap',     range: 9,  rate: 1.5, dmg: 45, desc: 'Giant bug zapper. ZZZT!', m: { t: 'zapper' } },
  { id: 'flameturret', name: 'Flame Turret',       rarity: 'rare',     lvl: 12, price: 3000,   type: 'flame',   range: 14, rate: 12, dmg: 6, burn: 15, desc: 'Roasts crows that get too close.', m: { t: 'turret', body: '#c8352c', eye: '#ffaa22', flame: true } },
  { id: 'megasprinkler', name: 'Mega Sprinkler',   rarity: 'rare',     lvl: 14, price: 3600,   type: 'water',   range: 9,  rate: 0.6, desc: 'Waters half the farm. Also cools you off.', m: { t: 'sprinkler', mega: true } },
  { id: 'rocketturret', name: 'Rocket Turret',     rarity: 'rare',     lvl: 17, price: 6200,   type: 'rocket',  range: 45, rate: 0.6, dmg: 90, radius: 6, desc: 'Launches homing rockets at flocks.', m: { t: 'turret', body: '#5a5a4a', eye: '#ff3322', rocket: true } },
  { id: 'sniperNest',  name: 'Sniper Nest',        rarity: 'epic',     lvl: 19, price: 8800,   type: 'gun',     range: 90, rate: 0.7, dmg: 280, desc: 'A watchtower with a very patient scarecrow sniper.', m: { t: 'nest' } },
  { id: 'netlauncher', name: 'Net Launcher',       rarity: 'epic',     lvl: 21, price: 10500,  type: 'net',     range: 30, rate: 0.4, dmg: 60, desc: 'Catches whole flocks in a big net.', m: { t: 'turret', body: '#8a6a3a', eye: '#22ccff', net: true } },
  { id: 'teslacoil',   name: 'Tesla Coil',         rarity: 'epic',     lvl: 23, price: 13500,  type: 'tesla',   range: 22, rate: 1.4, dmg: 90, chain: 6, desc: 'Arcs of lightning jump between crows.', m: { t: 'tesla' } },
  { id: 'mortar',      name: 'Mortar Pit',         rarity: 'epic',     lvl: 26, price: 18000,  type: 'mortar',  range: 70, rate: 0.35, dmg: 260, radius: 9, desc: 'Lobs shells at crows sitting on crops.', m: { t: 'mortar' } },
  { id: 'flak',        name: 'Flak Cannon',        rarity: 'epic',     lvl: 29, price: 23000,  type: 'flak',    range: 80, rate: 1.2, dmg: 140, radius: 7, desc: 'Fills the sky with exploding puffs.', m: { t: 'flak' } },
  { id: 'laserturret', name: 'Laser Turret',       rarity: 'legendary', lvl: 33, price: 32000, type: 'laser',   range: 50, rate: 20, dmg: 22, desc: 'Precision laser. Never misses. Never sleeps.', m: { t: 'turret', body: '#e8e8f0', eye: '#ff2266', laser: true } },
  { id: 'gatlingtower', name: 'Gatling Tower',     rarity: 'legendary', lvl: 37, price: 44000, type: 'gun',     range: 55, rate: 30, dmg: 24, desc: 'A wooden tower with a spinning gatling on top.', m: { t: 'gatlingtower' } },
  { id: 'piestand',    name: 'Decoy Pie Stand',    rarity: 'legendary', lvl: 41, price: 52000, type: 'decoy',   range: 25, rate: 0.5, dmg: 500, radius: 10, desc: 'Lures crows with pie, then... surprise!', m: { t: 'piestand' } },
  { id: 'missilesilo', name: 'Missile Silo',       rarity: 'legendary', lvl: 48, price: 85000, type: 'rocket',  range: 120, rate: 1.5, dmg: 260, radius: 9, salvo: 4, desc: 'An underground silo. Under a barn. On a farm.', m: { t: 'silo' } },
  { id: 'doombeam',    name: 'Doom Beam Tower',    rarity: 'mythic',   lvl: 55, price: 160000, type: 'beam',    range: 120, rate: 1, dmg: 220, desc: 'A crystal tower that sweeps the sky with a mega laser.', m: { t: 'doombeam' } },
];

// ---------------------------------------------------------------------
// AIR SUPPORT — called with the radio. Charges are consumables.
// ---------------------------------------------------------------------
export const STRIKES = [
  { id: 'drone',      name: 'Drone Missile',      rarity: 'rare',      lvl: 6,  price: 300,    mode: 'drone',    dmg: 400,  radius: 12, desc: 'Steer a missile from a drone camera. Very sneaky.', m: { t: 'radio', body: OL } },
  { id: 'artillery',  name: 'Artillery Barrage',  rarity: 'rare',      lvl: 11, price: 600,    mode: 'barrage',  dmg: 220,  radius: 8, count: 14, desc: 'A rain of shells on the marked area.', m: { t: 'radio', body: '#6a5a3a' } },
  { id: 'airstrike',  name: 'Bombing Run',        rarity: 'epic',      lvl: 15, price: 950,    mode: 'bomber',   dmg: 320,  radius: 10, count: 10, desc: 'A biplane drops bombs in a line. Woo!', m: { t: 'radio', body: RD } },
  { id: 'heli',       name: 'Helicopter Gunship', rarity: 'epic',      lvl: 18, price: 1400,   mode: 'heli',     dmg: 60,   radius: 4, duration: 25, desc: 'Ride shotgun on a gunship for 25 seconds.', m: { t: 'radio', body: '#3a4a5a' } },
  { id: 'clustermissiles', name: 'Cluster Missiles', rarity: 'epic',   lvl: 22, price: 1900,   mode: 'missiles', dmg: 260,  radius: 8, count: 16, desc: 'Sixteen homing missiles from a distant ship.', m: { t: 'radio', body: GD } },
  { id: 'carpet',     name: 'Carpet Bomber',      rarity: 'legendary', lvl: 27, price: 3200,   mode: 'bomber',   dmg: 450,  radius: 11, count: 28, wide: true, desc: 'A big plane, a big carpet, a lot of boom.', m: { t: 'radio', body: '#4a4a4a' } },
  { id: 'gunship',    name: 'Overwatch Gunship',  rarity: 'legendary', lvl: 32, price: 4500,   mode: 'heli',     dmg: 140,  radius: 7, duration: 35, cannon: true, desc: 'A flying fortress with cannons. 35 seconds of glory.', m: { t: 'radio', body: '#2a3a2a' } },
  { id: 'orbital',    name: 'Orbital Laser',      rarity: 'legendary', lvl: 38, price: 6500,   mode: 'laser',    dmg: 300,  radius: 9, duration: 10, desc: 'A sky laser you steer with your mouse.', m: { t: 'radio', body: '#3a3a5a' } },
  { id: 'railsat',    name: 'Satellite Railgun',  rarity: 'legendary', lvl: 44, price: 9000,   mode: 'rail',     dmg: 2500, radius: 14, count: 5, desc: 'Five hypersonic slugs from space.', m: { t: 'radio', body: '#3a4a6a' } },
  { id: 'popcornnuke', name: 'Popcorn Nuke',      rarity: 'mythic',    lvl: 50, price: 15000,  mode: 'nuke',     dmg: 99999, radius: 999, desc: 'Every crow on the map turns into popcorn. Crops are fine. Trust us.', m: { t: 'radio', body: '#f2c23a' } },
  { id: 'meganuke',   name: 'Corn-ucopia Doomsday', rarity: 'mythic',  lvl: 58, price: 30000,  mode: 'nuke',     dmg: 99999, radius: 999, mega: true, desc: 'The popcorn nuke\'s big brother. Also doubles coins from the blast.', m: { t: 'radio', body: '#ff4f86' } },
];

// ---------------------------------------------------------------------
// FARM UPGRADES (permanent, multi-level)
// ---------------------------------------------------------------------
export const UPGRADES = [
  { id: 'field',     name: 'Field Expansion',    max: 5, base: 250,  mult: 2.6, lvl: 2,  desc: 'Clear another row of farmland (+6 plots).', icon: ic('field') },
  { id: 'can',       name: 'Bigger Watering Can', max: 5, base: 120, mult: 2.2, lvl: 1,  desc: '+40% watering can capacity and pour speed.', icon: ic('can') },
  { id: 'permit',    name: 'Defense Permit',     max: 8, base: 300,  mult: 1.9, lvl: 3,  desc: '+2 maximum placed defenses.', icon: ic('doc') },
  { id: 'bounty',    name: 'Crow Bounty Contract', max: 10, base: 200, mult: 1.8, lvl: 2, desc: '+12% coins for every crow.', icon: ic('bag') },
  { id: 'fertilizer', name: 'Super Fertilizer',  max: 8, base: 260,  mult: 1.9, lvl: 4,  desc: '+10% crop growth speed.', icon: ic('flask') },
  { id: 'boots',     name: 'Running Boots',      max: 5, base: 180,  mult: 2.0, lvl: 2,  desc: '+6% move speed, +15 stamina.', icon: ic('boot') },
  { id: 'pump',      name: 'Field Water Pump',   max: 1, base: 900,  mult: 1,   lvl: 6,  desc: 'Installs a second water pump right by the field.', icon: ic('pump') },
  { id: 'harvester', name: 'Lucky Basket',       max: 5, base: 500,  mult: 2.2, lvl: 7,  desc: '+8% chance of bonus produce per harvest.', icon: ic('basket') },
  { id: 'biscuit',   name: 'Biscuit\'s Training', max: 5, base: 400, mult: 2.0, lvl: 5,  desc: 'Biscuit the dog barks at crows more often and scares more of them.', icon: ic('paw') },
  { id: 'ammo',      name: 'Extended Mags',      max: 5, base: 350,  mult: 2.1, lvl: 5,  desc: '+10% magazine size on every gun.', icon: ic('bullets') },
];

// ---------------------------------------------------------------------
// NIGHT PERKS — choose one of three each night. Stackable.
// ---------------------------------------------------------------------
export const PERKS = [
  { id: 'deeproots',   name: 'Deep Roots',        rarity: 'common',   max: 5, desc: 'Soil stays wet 8% longer.', icon: ic('seed') },
  { id: 'greenthumb',  name: 'Green Thumb',       rarity: 'common',   max: 5, desc: 'Crops grow 7% faster.', icon: ic('leaf') },
  { id: 'hollow',      name: 'Feather Busters',   rarity: 'common',   max: 6, desc: '+8% weapon damage.', icon: ic('boom') },
  { id: 'quickhands',  name: 'Quick Hands',       rarity: 'common',   max: 5, desc: '+10% reload speed.', icon: ic('reload') },
  { id: 'bounty',      name: 'Bounty Hunter',     rarity: 'common',   max: 6, desc: '+10% coins per crow.', icon: ic('coin') },
  { id: 'charm',       name: 'Market Charm',      rarity: 'common',   max: 6, desc: 'Crops sell for 7% more.', icon: ic('cart') },
  { id: 'lungs',       name: 'Iron Lungs',        rarity: 'common',   max: 4, desc: '+20 max stamina.', icon: ic('heart') },
  { id: 'swift',       name: 'Swift Boots',       rarity: 'common',   max: 4, desc: '+6% move speed.', icon: ic('boot') },
  { id: 'trigger',     name: 'Trigger Happy',     rarity: 'uncommon', max: 5, desc: '+7% fire rate.', icon: ic('gun') },
  { id: 'pockets',     name: 'Deep Pockets',      rarity: 'uncommon', max: 4, desc: '+15% magazine size.', icon: ic('bullets') },
  { id: 'lucky',       name: 'Lucky Feather',     rarity: 'uncommon', max: 5, desc: '+4% critical hit chance.', icon: ic('feather') },
  { id: 'boom',        name: 'Big Boom Theory',   rarity: 'uncommon', max: 5, desc: '+12% explosion radius.', icon: ic('bomb') },
  { id: 'hothands',    name: 'Hot Sauce',         rarity: 'uncommon', max: 5, desc: '+20% fire and burn damage.', icon: ic('fire') },
  { id: 'tinker',      name: 'Turret Tinkerer',   rarity: 'uncommon', max: 5, desc: '+12% defense damage and fire rate.', icon: ic('wrench') },
  { id: 'bigharvest',  name: 'Bumper Crop',       rarity: 'uncommon', max: 5, desc: '+12% chance of an extra produce.', icon: ic('basket') },
  { id: 'combo',       name: 'Combo Chef',        rarity: 'uncommon', max: 3, desc: 'Combo window +0.6s.', icon: ic('clock') },
  { id: 'dew',         name: 'Sunrise Sprinkle',  rarity: 'rare',     max: 1, desc: 'All crops start every morning fully watered.', icon: ic('drop') },
  { id: 'seedsaver',   name: 'Seed Saver',        rarity: 'rare',     max: 3, desc: '15% chance to get the seed back on harvest.', icon: ic('seedbag') },
  { id: 'doubletap',   name: 'Double Tap',        rarity: 'rare',     max: 3, desc: '6% chance a shot fires twice for free.', icon: ic('bullets') },
  { id: 'overtime',    name: 'Overtime',          rarity: 'rare',     max: 3, desc: 'Days last 20 seconds longer.', icon: ic('clock') },
  { id: 'airmail',     name: 'Air Mail',          rarity: 'rare',     max: 3, desc: '15% chance an air strike charge is not used up.', icon: ic('radio') },
  { id: 'healing',     name: 'Feather Fertilizer', rarity: 'rare',    max: 3, desc: 'Every crow you poof heals nearby crops a little.', icon: ic('heal') },
  { id: 'featherweight', name: 'Featherweight',   rarity: 'rare',     max: 2, desc: '+1 dash charge.', icon: ic('wind') },
  { id: 'thrifty',     name: 'Coupon Clipper',    rarity: 'rare',     max: 3, desc: 'Shop prices are 5% lower.', icon: ic('scissors') },
  { id: 'magnet',      name: 'Coin Magnet',       rarity: 'epic',     max: 2, desc: 'Crows drop 25% more coins and XP.', icon: ic('magnet') },
  { id: 'overcharge',  name: 'Overcharged',       rarity: 'epic',     max: 3, desc: '+20% energy weapon and tesla damage.', icon: ic('bolt') },
  { id: 'goldtouch',   name: 'Golden Touch',      rarity: 'epic',     max: 2, desc: '3% chance a harvest is golden (x5 value).', icon: ic('sparkle') },
  { id: 'pierce',      name: 'Skewer',            rarity: 'epic',     max: 2, desc: 'Bullets pierce one more crow.', icon: ic('pierce') },
  { id: 'aftershock',  name: 'Aftershock',        rarity: 'legendary', max: 1, desc: 'Explosions trigger a second, smaller explosion.', icon: ic('boom') },
  { id: 'xpboost',     name: 'Fast Learner',      rarity: 'legendary', max: 2, desc: '+20% XP from everything.', icon: ic('book') },
];
export const PERK = Object.fromEntries(PERKS.map(p => [p.id, p]));

// ---------------------------------------------------------------------
// LEVELS
// ---------------------------------------------------------------------
export const MAX_LEVEL = 60;
export function xpForLevel(l) { return Math.round(48 * Math.pow(l, 1.3) + 30); }

// all items in one lookup, with a 'group'
export const ITEMS = {};
for (const g of GUNS) ITEMS[g.id] = Object.assign(g, { group: 'gun' });
for (const t of THROWABLES) ITEMS[t.id] = Object.assign(t, { group: 'throwable', kind: 'throwable' });
for (const d of DEFENSES) ITEMS[d.id] = Object.assign(d, { group: 'defense', kind: 'defense' });
for (const s of STRIKES) ITEMS[s.id] = Object.assign(s, { group: 'strike', kind: 'strike' });

export const TOTAL_DEFENSIVE_OPTIONS = GUNS.length + THROWABLES.length + DEFENSES.length + STRIKES.length;

// What unlocks at a level (for the level-up popup)
export function unlocksAtLevel(l) {
  const out = [];
  for (const id in ITEMS) if (ITEMS[id].lvl === l) out.push({ name: ITEMS[id].name, rarity: ITEMS[id].rarity });
  for (const c of CROPS) if (c.lvl === l) out.push({ name: c.name + ' Seeds', rarity: c.rarity });
  return out;
}

// Funny combo callouts
export const COMBO_CALLS = [
  [2, 'DOUBLE POOF!'], [3, 'TRIPLE POOF!'], [5, 'FEATHER FRENZY!'], [8, 'CAW-TASTROPHE!'],
  [12, 'BIRDPOCALYPSE!'], [18, 'UN-CROW-LIEVABLE!'], [25, 'FOWL PLAY!'], [35, 'CROWMAGEDDON!'],
  [50, 'FEATHER STORM!!'], [75, 'LEGENDARY FARMER!!'], [100, 'GOD OF THE HARVEST!!!'],
];

export const TIPS = [
  'Crows love rare crops. Defend your Pumpkins!',
  'Press E on a crow that landed to grab it — then throw it at its friends!',
  'Sprinklers keep crops watered while you blast.',
  'Fill the truck quota before it leaves for a fat bonus.',
  'Explosions + big flocks = huge combos.',
  'Biscuit the dog barks at crows. Good boy.',
  'The radio can call in drone missiles. Very sneaky.',
  'Scarecrows keep crows away from crops in their range.',
  'Thirsty crops stop growing. Keep that soil dark!',
];
