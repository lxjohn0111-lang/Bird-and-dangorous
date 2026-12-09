# Kaboom Acres: CrazyGames upload kit

| File | What it is |
| --- | --- |
| `kaboom-acres-crazygames.zip` | The game. The zip contains **one file, `index.html`**: all code, styles and fonts are inlined, and there are no asset files. Upload this zip as the HTML5 build. |
| `preview-landscape-1920x1080.mp4` | Landscape preview video: 1920×1080 (16:9), 18 s, 30 fps, H.264, no sound. |
| `preview-portrait-1080x1620.mp4` | Portrait preview video: 1080×1620 (2:3), 18 s, 30 fps, H.264, no sound. |
| `cover-landscape-1920x1080.jpg`, `cover-portrait-800x1200.jpg`, `cover-square-800x800.jpg` | Optional plain covers taken from each video's first frame, so the cover and the start of the video match. |
| `description.txt` | Game description for the listing. |
| `controls.txt` | Controls text for the listing. |

## Settings to pick when submitting

- **Progress save:** select the Progress Save option for the **Data module**.
  - The game saves through `window.CrazyGames.SDK.data` (key `kaboomacres_save_v1`).
  - It autosaves every few seconds, and also when the tab is hidden or closed.
  - The first time it runs on CrazyGames, it moves any older browser save into the Data module once.
  - The save is a few KB, far below the 1 MB limit.
- **SDK:** CrazyGames HTML5 SDK v3, loaded from `https://sdk.crazygames.com/crazygames-sdk-v3.js`. It is the only external request.
  - Loading start and stop, and gameplay start and stop events.
  - Happytime on nukes and boss kills.
  - Midgame ads at natural breaks (overnight).
  - Optional rewarded ads.
  - Mute setting.
- **Devices:** desktop and mobile. Touch controls appear automatically, and the HUD gets smaller on phones.
- **Age rating:** PEGI 12 style cartoon action. Crows burst into feathers, with no blood or gore.
- **Start:** the game goes straight into gameplay after loading, with no main menu.

## Rebuilding

```bash
npm run build:cg
```

This builds the game and writes a fresh `kaboom-acres-crazygames.zip` here.

To record the preview videos again, run the dev server (`npm run dev`), then:

```bash
node tools/record-preview.cjs 1920 1080 crazygames-upload/preview-landscape-1920x1080.mp4
```

```bash
node tools/record-preview.cjs 1080 1620 crazygames-upload/preview-portrait-1080x1620.mp4
```
