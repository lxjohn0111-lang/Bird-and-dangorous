# Kaboom Acres

A first-person farm-defense game for the browser, built for **CrazyGames** with the CrazyGames HTML5 SDK v3.

Grow crops, water them, harvest and sell them. Meanwhile waves of crows try to eat everything, so you defend the farm with a ridiculous (and PEGI 12 friendly) arsenal: crows go *poof* in a cloud of feathers. No blood, no gore.

Everything is procedural: models, textures, sound effects and the soundtrack are generated at runtime. There are no external art or audio files.

## Features

- **Farming loop:** 16 crops from common to mythic rarity. Each crop has its own grow time, yield, sell price and health. Thirsty crops stop growing. Rare crops sometimes grow into giant or golden versions.
- **One-button farming for kids:** look at a plot and press `E` (USE on touch). It picks a ripe crop, plants a seed in empty soil (buying the cheapest seed if you have none) or waters a thirsty crop. Hold `E` to do a row in one go. Press `E` at Dottie's stall to sell everything at once.
- **119 ways to defend the farm**, unlocked as you level up (60 levels):
  - 76 guns, from a pea shooter up to rocket launchers, flamethrowers, miniguns, snipers, railguns and lasers
  - 13 explosives (grenades, molotovs, dynamite, cluster bombs, black holes, popcorn bombs and more)
  - 19 placeable defenses (scarecrows, sprinklers, turrets, zappers, mortars, flak, tesla coils, missile silos, doom beams)
  - 11 air-support calls (drone missile, artillery, bombing runs, a helicopter gunship you ride, orbital laser, satellite railgun and the Popcorn Nuke)
- **Crow variety:** 11 crow species plus a boss, Baron von Beak, who arrives every 5th day. The flock includes thieves that steal crops (shoot them to get the crop back), armored crows, ninjas, the mafia and golden crows.
- **17 random funny events**, including a UFO trying to abduct the cow, Grandma's pie delivery, a meteor shower, a chicken escape, a heatwave, rain, a supply drop and a market boom.
- **Progression:**
  - XP and level-ups unlock bigger weapons.
  - A picture tutorial with almost no words: five tiny goals (pick, plant, water, shoot, sell). Each shows a picture, one word, progress pips and the key to press, and an arrow points at what to use. The day clock waits until it is done. Skip or replay it from the pause menu.
  - For the first days, small picture tips point out thirsty or ripe crops, empty soil, a full basket, Gus's order and the shop.
  - Three new daily challenges every day.
  - Grandpa Gus's truck brings delivery orders.
  - 10 permanent farm upgrades.
  - 30 perks: pick one each night, with rerolls.
  - Combos with callouts, kill streaks and stats.
- **Characters:** a cast of NPCs and animals. Dottie runs the market, Grandpa Gus drives the truck, and Mabel bakes pies. Biscuit the dog chases crows. There are chickens, a cow and a pig.
- **CrazyGames SDK v3:**
  - loading start/stop and gameplay start/stop events
  - happytime on nukes and boss kills
  - midgame ads at natural breaks (overnight, at most every 3 minutes)
  - optional rewarded ads (double the day's coins, free perk reroll, care package, lucky wallet)
  - mute setting, and cloud save through the SDK data module with a localStorage fallback
- **Gentle difficulty curve:** small early waves, crows that nibble slowly on the first days (full appetite by day 7), sturdy crops, generous crow hitboxes, 150 starting coins and longer delivery deadlines.
- **Starts straight into gameplay** after loading. A single click locks the mouse. Menus appear only when the player pauses or uses a shop.
- **Desktop and mobile.** Touch controls (virtual stick, look-drag, buttons), a smaller HUD on phones so more of the farm shows, automatic quality detection and adaptive resolution.
- **Hand-drawn icons, no emoji:** every coin, crop, tool and button icon is an inline SVG drawn in the game's cartoon style, so it looks the same on every device.

## Controls

| Action | Keys |
| --- | --- |
| Move / sprint / jump / dash | `WASD` / `Shift` / `Space` / `Q` |
| Shoot, or use the selected tool | Left mouse |
| Aim down sights, or fire heli rockets | Right mouse |
| Farm (pick, plant, water), sell at Dottie's, talk, grab a landed crow | `E` (hold to repeat) |
| Reload / cycle the selected tool | `R` |
| Tools: 2 guns, watering can, seeds, explosives, radio, build | `1`–`7` or mouse wheel (press a tool's number again to cycle it) |
| Quick-throw an explosive | `G` |
| Pick up a placed defense | `X` |
| Open the Armory shop | `B` or `Tab` |
| Pause, settings, stats | `Esc` |

## Development

```bash
npm install
```

```bash
npm run dev
```

```bash
npm run build
```

`npm run build` writes a self-contained build to `dist/` with relative paths (`base: './'`).

### Uploading to CrazyGames

1. Run `npm run build`.
2. Zip the **contents** of `dist/`, so `index.html` sits at the root of the zip.
3. Upload it as an HTML5 game in the CrazyGames developer portal. The SDK is loaded from `https://sdk.crazygames.com/crazygames-sdk-v3.js` at startup.
4. Outside CrazyGames the game runs standalone: ads are skipped (rewarded ads are simulated locally so the features can be tested) and saves go to `localStorage`.

### Project layout

```
src/
  core/     renderer helpers, toon materials, input, procedural audio, SDK wrapper, save
  models/   procedural characters, crows, animals, crops, props, weapons and defenses
  game/     world, farm, birds, combat, defenses, air strikes, events, NPCs, progression, director
  ui/       HUD, menus (armory, market, orders, night, perks, pause), 3D icon renderer, drawn SVG icon set, touch controls
  data.js   all crops, crows, guns, explosives, defenses, strikes, upgrades and perks
tools/      Playwright helpers for screenshots and scripted playtests, plus a model viewer
```
