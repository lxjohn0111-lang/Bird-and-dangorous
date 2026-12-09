// Hand-drawn cartoon icons (inline SVG) used everywhere in the UI instead of
// emoji, so they look the same on every device and match the game's style:
// flat colours, a chunky dark-brown outline, a small highlight.
// ic('coin') returns an <i class="gi"> element string that sizes with the text.

const O = '#2b1a10';
// a coloured line with a dark outline underneath
const L = (d, c, w = 3) => `<path d="${d}" stroke-width="${w + 2.6}"/><path d="${d}" stroke="${c}" stroke-width="${w}"/>`;
const hi = (d, w = 2) => `<path d="${d}" stroke="#fff" stroke-opacity=".7" stroke-width="${w}"/>`;
const dots = (pts, r, c) => `<g fill="${c}" stroke="none">${pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`;

// ---------------------------------------------------------------- produce
const carrot = (body = '#ff8a2a', stripes = null) => `
  <path d="M20 10C18.5 6 19.5 3 22.5 1c1.2 3 1 6-.8 9.2z" fill="#5fd35a"/>
  <path d="M22 11.2c2-3 5-4.2 8.3-3.2-1 3.2-4 4.6-7.4 4.4z" fill="#5fd35a"/>
  <path d="M21 10c.2-4 2.2-7 5.6-8.2.2 3.4-1.4 6.4-4.6 8.4z" fill="#7fe35a"/>
  <path d="M22.5 10.5c3 3 2.4 6.2-.6 9.2L6.5 29.4c-2 1.3-3.6.2-2.6-2L13 11.6c3-3 6.4-3.4 9.5-1.1z" fill="${body}"/>
  ${stripes ? stripes.map((c, i) => `<path d="${['M10.5 17l5 2.4', 'M8 22l5 2.2', 'M13.5 12.6l5.5 2.6'][i]}" stroke="${c}" stroke-width="2.6"/>`).join('')
    : '<path d="M12 16.5l3 1.4M9 21.5l3 1.3M15.5 12.4l2.2 1" stroke-width="1.6"/>'}
  ${hi('M14.5 13.5l-4 7.5')}`;
const corn = (k = '#ffd23a', husk = '#5fd35a', line = '#c98a12') => `
  <path d="M16 2.5c5 0 7.2 6 7.2 13.2S20 29 16 29s-7.2-6.2-7.2-13.3S11 2.5 16 2.5z" fill="${k}"/>
  <path d="M10 10h12M9.2 15.5h13.6M10 21h12M16 3.5v24M12.4 5.5v20M19.6 5.5v20" stroke="${line}" stroke-width="1.1"/>
  <path d="M16 30C9 28.5 4.5 21 5.5 12c4.4 3 7.6 8.6 10.5 18z" fill="${husk}"/>
  <path d="M16 30c7-1.5 11.5-9 10.5-18-4.4 3-7.6 8.6-10.5 18z" fill="${husk}"/>`;
const pumpkin = (c = '#ff8c1a', extra = '') => `
  <path d="M16 10.5c0-3.4 1.2-5.6 3.6-7" stroke-width="5.4"/><path d="M16 10.5c0-3.4 1.2-5.6 3.6-7" stroke="#5a9a2a" stroke-width="2.8"/>
  <ellipse cx="16" cy="19.5" rx="13.5" ry="10" fill="${c}"/>
  <path d="M16 9.8c-4.2 3-4.2 16.4 0 19.4M16 9.8c4.2 3 4.2 16.4 0 19.4M9 11.4c-4.4 5-3.4 13.4 1.8 16.6M23 11.4c4.4 5 3.4 13.4-1.8 16.6" stroke-width="1.6"/>
  ${hi('M6 16.5c.6-2 1.6-3.4 3-4.4')}${extra}`;
const melon = (rind = '#3fbf4a', flesh = '#ff4f5e', seed = '#2b1a10', extra = '') => `
  <path d="M2.5 10.5a13.5 13.5 0 0 0 27 0z" fill="${rind}"/>
  <path d="M5.6 10.5a10.4 10.4 0 0 0 20.8 0z" fill="${flesh}" stroke-width="1.6"/>
  <g fill="${seed}" stroke="none"><ellipse cx="11" cy="14" rx="1" ry="1.5"/><ellipse cx="16" cy="16.5" rx="1" ry="1.5"/><ellipse cx="21" cy="14" rx="1" ry="1.5"/><ellipse cx="13.5" cy="19.5" rx="1" ry="1.4"/><ellipse cx="18.5" cy="19.5" rx="1" ry="1.4"/></g>${extra}`;

const CROPS = {
  carrot: carrot(),
  rainbowcarrot: carrot('#ff6ad5', ['#5ff3ff', '#ffe27a', '#7fdc4b']),
  radish: `
    <path d="M16 12C12 10 8.6 6 10.4 2.2c3.4 1 5.6 5 5.6 9.8z" fill="#5fd35a"/>
    <path d="M16 12c.6-4.4 4-8.4 8.6-8.6.8 4.4-3 7.8-8.6 8.6z" fill="#7fe35a"/>
    <path d="M16 28.5v2.5" stroke-width="2"/>
    <path d="M16 11c5 0 9 3.6 9 8.6 0 5-4 8.9-9 8.9s-9-3.9-9-8.9c0-5 4-8.6 9-8.6z" fill="#ff4f7a"/>
    <path d="M10 23c2 3.4 4.4 5 6 5s4-1.6 6-5c-3 1.2-9 1.2-12 0z" fill="#fff" stroke="none"/>
    ${hi('M11.4 16a5.4 5.4 0 0 1 3-2.6')}`,
  lettuce: `
    <circle cx="16" cy="17.5" r="12" fill="#7fdc4b"/>
    <path d="M16 29.5c-4.6-4.6-5-13.4 0-19.5 5 6.1 4.6 14.9 0 19.5z" fill="#b6f07a" stroke-width="1.8"/>
    <path d="M5.2 13c3.4 1 6 4.4 6.4 9M26.8 13c-3.4 1-6 4.4-6.4 9" stroke-width="1.6"/>
    <path d="M16 13v13" stroke="#5aa83a" stroke-width="1.4"/>`,
  tomato: `
    <circle cx="16" cy="18" r="11.5" fill="#ff3b2f"/>
    <path d="M16 9.5 11 6.4l2.2 4.4-5.4.6 5.6 1.6-1.6 3.8L16 13l4.2 3.8-1.6-3.8 5.6-1.6-5.4-.6L21 6.4z" fill="#5fd35a" stroke-width="1.6"/>
    <path d="M16 9.5V5.5" stroke-width="2.2"/>
    ${hi('M8.6 16.6a8 8 0 0 1 2.6-4')}`,
  corn: corn(),
  goldcorn: corn('#ffe14a', '#e8c23a', '#b8860b') + '<path d="M26 3l.9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9z" fill="#fff6c8" stroke-width="1.2"/>',
  strawberry: `
    <path d="M16 29.5C9 26 4.5 20 4.8 14.2c.2-3.4 3-5.2 6-5.2 2.2 0 3.8.8 5.2 2 1.4-1.2 3-2 5.2-2 3 0 5.8 1.8 6 5.2.3 5.8-4.2 11.8-11.2 15.3z" fill="#ff3355"/>
    ${dots([[11, 15], [16, 15.5], [21, 15], [9.5, 19.5], [13.5, 20], [18.5, 20], [22.5, 19.5], [12, 24.5], [16, 25.5], [20, 24.5]], 0.95, '#ffe27a')}
    <path d="M8.6 9.4c2.2-3 5.4-3 7.4 0 2-3 5.2-3 7.4 0-2.2 2-5.2 2.2-7.4 1-2.2 1.2-5.2 1-7.4-1z" fill="#5fd35a"/>
    <path d="M16 8.6V3.6" stroke-width="2.2"/>`,
  pumpkin: pumpkin(),
  moonpumpkin: pumpkin('#8f7bff', '<path d="M19.5 15.5a4.4 4.4 0 1 0 3.2 6.6 3.6 3.6 0 0 1-3.2-6.6z" fill="#fff2a8" stroke-width="1.4"/>'),
  eggplant: `
    <path d="M21.5 9c6.4 4 7.4 11.4 3.4 16.6-3.8 5-12.4 6-17.6 1.8-3.2-2.8-2.2-7.2 2-9.8 4-2.4 6-4.2 7-7.2.8-2.4 3-2.8 5.2-1.4z" fill="#7b3fb5"/>
    <path d="M16.6 8.6c2-2.6 5.6-2.8 7.8-.4 1.2 1.8 1.2 4 .4 5.6-2.6-1-5.6-3-8.2-5.2z" fill="#5fd35a"/>
    <path d="M22.6 7.2l2.8-4" stroke-width="2.8"/>
    ${hi('M9.4 21.4c1.4-1.4 3-2.4 4.6-3.4')}`,
  chili: `
    <path d="M22.4 8.4c3.4 4.4.4 12.6-5.8 17.6-3.4 2.8-8.4 4.6-12.6 3.8 5.2-3.2 9.4-7.4 11.2-12.6 1.2-4 2.4-7.2 4.4-9.2 1-.8 2-.8 2.8.4z" fill="#ff2a1a"/>
    ${L('M20.2 8.6c.6-2.8 3-4.4 6-4.4l2-2.4', '#5a9a2a', 2.6)}
    ${hi('M18.4 12.6c-.6 3.4-2 6.4-4.4 9')}`,
  watermelon: melon(),
  crystalmelon: melon('#3fd8f0', '#c8fbff', '#3f8fb0', '<path d="M9 3l1 2.6 2.6 1-2.6 1L9 10.2 8 7.6 5.4 6.6 8 5.6z" fill="#fff" stroke-width="1.2"/>'),
  sunflower: `
    <g fill="#ffcf1f">${Array.from({ length: 10 }, (_, i) => `<ellipse cx="16" cy="6.6" rx="3.2" ry="5.4" transform="rotate(${i * 36} 16 16)"/>`).join('')}</g>
    <circle cx="16" cy="16" r="6.4" fill="#7a4a2a"/>
    ${dots([[14, 14], [18, 14], [16, 17.5], [13.4, 18], [18.6, 18]], 0.9, '#3a2010')}`,
  pineapple: `
    <path d="M16 12c-2.4-4.2-6.2-6.4-9.6-6.4 1.8 3.4 5 5.6 9.6 6.4z" fill="#5fd35a"/>
    <path d="M16 12c2.4-4.2 6.2-6.4 9.6-6.4-1.8 3.4-5 5.6-9.6 6.4z" fill="#5fd35a"/>
    <path d="M16 12c-1.6-4.4-1-8.6 0-11 1.8 2.4 2.4 6.6 0 11z" fill="#7fe35a"/>
    <ellipse cx="16" cy="20.5" rx="8.4" ry="9.6" fill="#f2b62a"/>
    <path d="M10.4 14.6l11 11.4M8.6 20.4l8.4 8.6M13.4 11.6l9.6 10M21.6 14.6l-11 11.4M23.4 20.4L15 29M18.6 11.6L9 21.6" stroke="#b5781a" stroke-width="1.2"/>
    <ellipse cx="16" cy="20.5" rx="8.4" ry="9.6"/>`,
};

// ---------------------------------------------------------------- birds & critters
const bird = (body = '#3b3650', wing = '#55507a', beak = '#ffb02e') => `
  <path d="M7 18.5 1.4 14.6l1 7.4z" fill="${body}"/>
  <ellipse cx="13.5" cy="19.5" rx="10" ry="7.2" fill="${body}"/>
  <circle cx="22.4" cy="12.4" r="6.2" fill="${body}"/>
  <path d="M27.8 10.8l3.8 2.2-3.8 2.2z" fill="${beak}"/>
  <path d="M7.6 17.6c4-2.4 9-2.2 11.4 1-3 3.2-8.2 4-11.4-1z" fill="${wing}" stroke-width="1.8"/>
  <path d="M11.4 26.6v3M16.6 26.6v3" stroke-width="2"/>
  <circle cx="23.4" cy="11.6" r="2.1" fill="#fff" stroke="none"/><circle cx="24" cy="11.7" r="1.1" fill="#111" stroke="none"/>`;

const I = {
  // ---- money & stuff
  coin: `<circle cx="16" cy="16" r="12.5" fill="#ffc83a"/><circle cx="16" cy="16" r="8" fill="#ffdc6a" stroke="#c98a12" stroke-width="1.8"/><path d="M16 11.4v9.2" stroke="#c98a12" stroke-width="2.4"/>${hi('M7.8 11.6a9.6 9.6 0 0 1 4.6-4.6', 2.2)}`,
  gem: `<path d="M8.4 5h15.2l5.4 7.4L16 28.4 3 12.4z" fill="#4fd4ff"/><path d="M3 12.4h26M12.2 5 9.6 12.4 16 28.4l6.4-16L19.8 5" stroke-width="1.5"/><path d="M9.6 12.4 16 28.4 3 12.4z" fill="#2fb4e8" stroke-width="1.5"/>${hi('M10.4 7.6 8.6 10.4')}`,
  bag: `<path d="M12.4 9.4h7.2l2.4-5.2c-2.4-1.2-9.6-1.2-12 0z" fill="#d9a85a"/><path d="M12.4 9.4c-6 3.8-8.6 9.6-7.6 14.4.8 3.8 5 5 11.2 5s10.4-1.2 11.2-5c1-4.8-1.6-10.6-7.6-14.4z" fill="#d9a85a"/><path d="M12 9.4h8" stroke-width="2.6"/><circle cx="16" cy="20" r="4.6" fill="#ffc83a" stroke-width="1.8"/>`,
  cart: `<path d="M8.6 9.6h20l-3.2 10.6H11z" fill="#ffd23f"/><path d="M2.6 5.4h4.6l4 14.8h14.6" stroke-width="2.8"/><path d="M14 9.6l.8 10.6M20.6 9.6l-.6 10.6" stroke-width="1.5"/><circle cx="12.6" cy="25.6" r="2.8" fill="#fff"/><circle cx="23.6" cy="25.6" r="2.8" fill="#fff"/>`,
  basket: `<path d="M9 13.4c0-7 14-7 14 0" stroke-width="5.4"/><path d="M9 13.4c0-7 14-7 14 0" stroke="#b5703a" stroke-width="2.8"/><circle cx="12" cy="13" r="3.6" fill="#ff3b2f"/><path d="M17 14.4c0-4 3-6.4 6-6.4.6 3.4-2 6-6 6.4z" fill="#5fd35a"/><path d="M3.4 13.6h25.2l-3.2 14.6H6.6z" fill="#d9954a"/><path d="M5 18.4h22M10.6 13.6l1 14.6M16 13.6v14.6M21.4 13.6l-1 14.6" stroke-width="1.3"/>`,
  box: `<rect x="4.4" y="5.4" width="23.2" height="22" rx="2.4" fill="#d9954a"/><path d="M4.4 5.4l23.2 22M27.6 5.4 4.4 27.4" stroke="#a8683a" stroke-width="2.4"/><rect x="4.4" y="5.4" width="23.2" height="22" rx="2.4"/><path d="M4.4 11.4h23.2M4.4 21.4h23.2" stroke-width="1.6"/>`,
  gift: `<rect x="5" y="13.4" width="22" height="15" rx="2" fill="#e8533f"/><rect x="3" y="9" width="26" height="6" rx="2" fill="#ff7a5c"/><path d="M16 9v19.4" stroke-width="5.6"/><path d="M16 9v19.4" stroke="#ffd23f" stroke-width="3"/><path d="M16 9c-3-6-9.4-5.4-7.6-1.2C9.6 9 13 9 16 9zM16 9c3-6 9.4-5.4 7.6-1.2C22.4 9 19 9 16 9z" fill="#ffd23f"/>`,
  tv: `<path d="M11 3.4l5 5 5-5" stroke-width="2.2"/><rect x="2.6" y="8.4" width="26.8" height="18.6" rx="3.4" fill="#5a5470"/><rect x="5.8" y="11.4" width="20.4" height="12.6" rx="1.8" fill="#7fd0ff" stroke-width="1.6"/><path d="M13.6 14.4l6 3.3-6 3.3z" fill="#fff" stroke-width="1.4"/>`,
  dice: `<rect x="4.4" y="4.4" width="23.2" height="23.2" rx="5.4" fill="#fff"/>${dots([[10.4, 10.4], [21.6, 10.4], [16, 16], [10.4, 21.6], [21.6, 21.6]], 2.2, O)}`,
  lock: `<path d="M10 14.4v-4a6 6 0 0 1 12 0v4" stroke-width="5.4"/><path d="M10 14.4v-4a6 6 0 0 1 12 0v4" stroke="#b9c2d0" stroke-width="2.6"/><rect x="5.4" y="13.6" width="21.2" height="15" rx="3.4" fill="#ffc83a"/><path d="M16 19.4v4" stroke-width="3"/>`,
  check: `<circle cx="16" cy="16" r="13" fill="#5fd35a"/><path d="M9.4 16.4l4.6 4.6 8.6-9" stroke-width="6"/><path d="M9.4 16.4l4.6 4.6 8.6-9" stroke="#fff" stroke-width="3.2"/>`,
  star: `<path d="M16 2.6l3.9 8.2 8.9 1.1-6.6 6.1 1.8 8.9L16 22.5l-8 4.4 1.8-8.9-6.6-6.1 8.9-1.1z" fill="#ffd23f"/>${hi('M14.4 8.4l-1.6 3.4')}`,
  sparkle: `<path d="M13 2.4l2.7 8.6 8.5 2.7-8.5 2.7L13 25l-2.7-8.6-8.5-2.7 8.5-2.7z" fill="#ffd23f"/><path d="M25 17.6l1.4 4 4 1.4-4 1.4-1.4 4-1.4-4-4-1.4 4-1.4z" fill="#fff2a8" stroke-width="1.6"/>`,
  crown: `<path d="M4.4 24.4 3 8.6l7.2 6.2L16 4.6l5.8 10.2L29 8.6l-1.4 15.8z" fill="#ffd23f"/><path d="M4.4 24.4h23.2v4H4.4z" fill="#ffb02e"/>${dots([[16, 18], [9.6, 19.6], [22.4, 19.6]], 1.6, '#e8533f')}`,
  // ---- nature & weather
  seed: `<path d="M5 28.4c2.4-4.4 19.6-4.4 22 0z" fill="#8a5a33"/>${L('M16 26.6V16', '#4fae3a', 2.6)}<path d="M15.6 17.4C15.6 11 11 7.6 4.6 8.4c0 6.4 4.4 9.8 11 9z" fill="#6fd14a"/><path d="M16.4 15.6c0-6.4 4.2-9.6 11-9.4 0 7-4.6 10.2-11 9.4z" fill="#8be35a"/>`,
  leaf: `<path d="M4.6 27.4C4.6 13 13 4.6 27.4 4.6c0 14.4-8.4 22.8-22.8 22.8z" fill="#6fd14a"/><path d="M4.6 27.4l14-14M11 20.6h5.6M15 16.6V11" stroke-width="1.8"/>`,
  drop: `<path d="M16 2.6C11 10.6 6.8 15 6.8 20.4a9.2 9.2 0 0 0 18.4 0C25.2 15 21 10.6 16 2.6z" fill="#46b7ff"/>${hi('M11.4 20.6a4.8 4.8 0 0 0 3 4.4', 2.4)}`,
  sun: `${L('M16 1.8v4.4M16 25.8v4.4M1.8 16h4.4M25.8 16h4.4M6 6l3 3M23 23l3 3M6 26l3-3M23 9l3-3', '#ffb02e', 2.4)}<circle cx="16" cy="16" r="7.4" fill="#ffd23f"/>`,
  sunset: `${L('M16 3.4v3.8M6.4 8.8l2.6 2.6M25.6 8.8 23 11.4M2.6 18.4h3.8M25.6 18.4h3.8', '#ffb02e', 2.4)}<path d="M7 21.4a9 9 0 0 1 18 0z" fill="#ff9a3a"/><path d="M3 21.4h26M7.6 26h16.8" stroke-width="2.4"/>`,
  moon: `<path d="M19.4 3.4A12.6 12.6 0 1 0 28.6 22 10.6 10.6 0 0 1 19.4 3.4z" fill="#ffe27a"/>${dots([[12, 17], [15.4, 23]], 1.4, '#e8c23a')}`,
  rain: `<path d="M8.6 20.4a5.2 5.2 0 0 1-.6-10.4 7.4 7.4 0 0 1 14.2-1.6 5.8 5.8 0 0 1 1.6 12z" fill="#e9f2fb"/>${L('M10.6 24.4l-1.2 3.4M16.6 24.4l-1.2 3.4M22.6 24.4l-1.2 3.4', '#46b7ff', 2.2)}`,
  bolt: `<path d="M18.6 2 6 18h8.4l-2.4 12L25.6 13h-8.4z" fill="#ffd23f"/>`,
  fire: `<path d="M16 2c1 6.4 9.4 9 9.4 17.4a9.4 9.4 0 0 1-18.8 0c0-4.2 2-6.6 4.2-8.4 0 3 1 5 3 5.2-1-5.2 0-10.2 2.2-14.2z" fill="#ff6a2a"/><path d="M16 17.4c2 2.2 4.2 4 4.2 6.4a4.2 4.2 0 0 1-8.4 0c0-2.4 2.2-4.2 4.2-6.4z" fill="#ffd23f" stroke-width="1.6"/>`,
  boom: `<path d="M16 1.6l3.4 7.6 7.4-3.8-2.6 8 7.2 2.6-7.2 2.8 3.4 7.8-8-3.2-3.6 8-3.4-8-8 3.2 3.4-7.8L.8 16l7.2-2.6-2.6-8 7.4 3.8z" fill="#ffb02e"/><path d="M16 9.4l2 4.4 4.6-1.4-2.4 4 3.6 3-4.6.4.4 4.6-3.6-3-3.6 3 .4-4.6-4.6-.4 3.6-3-2.4-4 4.6 1.4z" fill="#fff2a8" stroke="none"/>`,
  wind: `${L('M3 11.6h16.4a3.8 3.8 0 1 0-3.8-3.8M3 17.4h21.4a3.8 3.8 0 1 1-3.8 3.8M3 23.4h9', '#e9f2fb', 2.8)}`,
  clover: `${L('M16 17c1.6 5 4.4 8.6 9 11', '#4fae3a', 2.4)}<circle cx="11.4" cy="11.4" r="5" fill="#5fd35a"/><circle cx="20.6" cy="11.4" r="5" fill="#5fd35a"/><circle cx="11.4" cy="20.6" r="5" fill="#5fd35a"/><circle cx="20.6" cy="20.6" r="5" fill="#7fe35a"/>`,
  rainbow: `${L('M3 25a13 13 0 0 1 26 0', '#e8533f', 2.6)}<path d="M6.8 25a9.2 9.2 0 0 1 18.4 0" stroke="#ffd23f" stroke-width="2.6"/><path d="M10.4 25a5.6 5.6 0 0 1 11.2 0" stroke="#46b7ff" stroke-width="2.6"/><path d="M8.6 25a7.4 7.4 0 0 1 14.8 0" stroke="#5fd35a" stroke-width="1.4"/>`,
  comet: `${L('M3 3l14 10M8.6 2.4l10.6 8M2.4 8.6l9.4 7', '#ffb02e', 2.2)}<circle cx="21.4" cy="20.6" r="8" fill="#9a8a7a"/>${dots([[18.6, 18.4], [24, 23]], 1.8, '#6f6050')}`,
  hot: `<path d="M12.6 5.4a3.4 3.4 0 0 1 6.8 0v12.4a6.6 6.6 0 1 1-6.8 0z" fill="#fff"/>${L('M16 23V10.4', '#e8533f', 2.6)}<circle cx="16" cy="23.4" r="3.8" fill="#e8533f" stroke="none"/>`,
  // ---- farm & tools
  field: `<path d="M2.4 18 16 10.4 29.6 18 16 25.6z" fill="#8a5a33"/><path d="M8.2 14.8l13.6 7.6M12.6 12.4l13.6 7.6" stroke-width="1.5"/>${L('M9.4 13.2V9.4M16 17v-3.8M20.6 14.6v-3.8', '#5fd35a', 2)}`,
  can: `${L('M20.4 16.4l8.4-6.4', '#5fb0e8', 2.8)}<path d="M27.4 7.4l3 3.6-2.4 1.4z" fill="#5fb0e8"/><path d="M9.4 12c0-6.4 8.6-6.4 8.6 0" stroke-width="5.4"/><path d="M9.4 12c0-6.4 8.6-6.4 8.6 0" stroke="#3f8fc8" stroke-width="2.6"/><path d="M5.4 11.6h16.6l-1.2 16.4H6.6z" fill="#5fb0e8"/>${hi('M8.6 15v9')}`,
  pump: `${L('M17 13.4h7.4v4', '#5f8fb5', 3)}${L('M13 8V4.4h8.4', '#5f8fb5', 2.4)}<rect x="8.6" y="8" width="8.6" height="20.4" rx="1.4" fill="#7aa8cc"/><path d="M24.4 20.4c-1.6 2.2-2.2 3.2-2.2 4.4a2.2 2.2 0 0 0 4.4 0c0-1.2-.6-2.2-2.2-4.4z" fill="#46b7ff"/>`,
  flask: `<path d="M12.6 3.4h6.8M13.6 3.4v9.2L6.2 25.2a2.6 2.6 0 0 0 2.2 3.8h15.2a2.6 2.6 0 0 0 2.2-3.8l-7.4-12.6V3.4" fill="#e9fbe0"/><path d="M9.6 19.4h12.8l3.2 5.8a2.6 2.6 0 0 1-2.2 3.8H8.6a2.6 2.6 0 0 1-2.2-3.8z" fill="#5fd35a"/>${dots([[14, 23.4], [18.6, 25]], 1.3, '#c8f5a0')}`,
  seedbag: `<path d="M7.6 10.6h16.8l2.2 17.2H5.4z" fill="#e8d2a6"/><path d="M7.6 10.6 6 5.4h20l-1.6 5.2" fill="#d9bb84"/><path d="M7.6 10.6h16.8" stroke-width="2.4"/><ellipse cx="16" cy="19.6" rx="3" ry="4" fill="#a8683a"/>${L('M16 15.6c0-2 1-3 3-3.4', '#5fd35a', 1.8)}`,
  doc: `<rect x="6.4" y="3.4" width="19.2" height="25.2" rx="2.4" fill="#fff4dc"/><rect x="11.4" y="1.6" width="9.2" height="4.4" rx="1.4" fill="#b9c2d0"/><path d="M10.6 11.4h10.8M10.6 16h10.8M10.6 20.6h6.4" stroke-width="1.8"/><circle cx="21.4" cy="23.4" r="3.2" fill="#e8533f"/>`,
  paw: `<path d="M16 15.4c4.6 0 8.4 4 8.4 7.6 0 3-2.6 4.6-4.6 4.6-1.6 0-2.4-.8-3.8-.8s-2.2.8-3.8.8c-2 0-4.6-1.6-4.6-4.6 0-3.6 3.8-7.6 8.4-7.6z" fill="#b5703a"/><ellipse cx="7.4" cy="13.4" rx="2.8" ry="3.4" fill="#b5703a"/><ellipse cx="12.6" cy="7.8" rx="2.8" ry="3.6" fill="#b5703a"/><ellipse cx="19.4" cy="7.8" rx="2.8" ry="3.6" fill="#b5703a"/><ellipse cx="24.6" cy="13.4" rx="2.8" ry="3.4" fill="#b5703a"/>`,
  boot: `<path d="M8.6 3.4h9.6v12.2l7.6 3.6c2.2 1 3.4 2.8 3.4 4.8v2.6H5.8l1.4-9z" fill="#b5703a"/><path d="M8.6 3.4h9.6v4.4H8.6z" fill="#8a4f24"/><path d="M5.8 24.4h23.4" stroke-width="2.4"/><path d="M18.2 15.6l-3 1.6M18.2 11.4l-3 1.4" stroke-width="1.6"/>`,
  hammer: `${L('M8.4 28 19.6 13.4', '#c98a4a', 3)}<path d="M13.4 8.6 19.6 3l9.4 9.4-5.6 6.2z" fill="#9aa3b5"/><path d="M16.4 6 26 15.6" stroke-width="1.5"/>`,
  wrench: `<path d="M21 3.4a7.4 7.4 0 0 0-7 9.6L3.8 23.2a3.2 3.2 0 0 0 4.6 4.6L18.6 17.6a7.4 7.4 0 0 0 9.6-7l-4.4 2-3.6-1-1-3.6z" fill="#b9c2d0"/><circle cx="6.6" cy="25.2" r="1.3" fill="${O}" stroke="none"/>`,
  gear: `<path d="M13.8 2.6h4.4l.8 3.6 2.8 1.2 3.2-2 3.1 3.1-2 3.2 1.2 2.8 3.6.8v4.4l-3.6.8-1.2 2.8 2 3.2-3.1 3.1-3.2-2-2.8 1.2-.8 3.6h-4.4l-.8-3.6-2.8-1.2-3.2 2-3.1-3.1 2-3.2-1.2-2.8-3.6-.8v-4.4l3.6-.8 1.2-2.8-2-3.2 3.1-3.1 3.2 2 2.8-1.2z" fill="#b9c2d0"/><circle cx="16" cy="16" r="4.6" fill="#fff"/>`,
  clock: `<path d="M8.6 3.6 4 7.6M23.4 3.6 28 7.6" stroke-width="3"/><circle cx="16" cy="17.4" r="11.6" fill="#fff4dc"/><path d="M16 10.4v7l4.6 3" stroke-width="2.6"/>`,
  book: `<path d="M3.4 6.4c4.4-2 8.8-2 12.6 1v20.2c-3.8-3-8.2-3-12.6-1z" fill="#4fa8e8"/><path d="M28.6 6.4c-4.4-2-8.8-2-12.6 1v20.2c3.8-3 8.2-3 12.6-1z" fill="#7fc4ff"/><path d="M6.6 11c2-.6 4-.6 6 .2M6.6 15.4c2-.6 4-.6 6 .2" stroke-width="1.4"/>`,
  feather: `<path d="M26.6 2.6C14.4 3.4 7 11.4 6 24.4l1.6 1.6c13-1 20.2-8.6 19-23.4z" fill="#ffe27a"/><path d="M4 28 21.4 9.6" stroke-width="2"/><path d="M12 19.6h5.6M15.4 16V10.6" stroke-width="1.4"/>`,
  heart: `<path d="M16 28.4C6 21.6 2.6 15.6 2.6 11a6.6 6.6 0 0 1 13.4-2 6.6 6.6 0 0 1 13.4 2c0 4.6-3.4 10.6-13.4 17.4z" fill="#ff5a6a"/>${hi('M6.6 10.4a3 3 0 0 1 2.4-2.6')}`,
  heal: `<path d="M16 28.4C6 21.6 2.6 15.6 2.6 11a6.6 6.6 0 0 1 13.4-2 6.6 6.6 0 0 1 13.4 2c0 4.6-3.4 10.6-13.4 17.4z" fill="#5fd35a"/><path d="M16 11.4v9M11.6 16h8.8" stroke="#fff" stroke-width="3"/>`,
  scissors: `<path d="M11.4 20.4 24.6 3.4M20.6 20.4 7.4 3.4" stroke-width="3.4"/><path d="M11.4 20.4 24.6 3.4M20.6 20.4 7.4 3.4" stroke="#dfe6ee" stroke-width="1.6"/><circle cx="9" cy="23.6" r="4.4" fill="#ff5a6a"/><circle cx="23" cy="23.6" r="4.4" fill="#ff5a6a"/><circle cx="9" cy="23.6" r="1.6" fill="#fff" stroke-width="1.2"/><circle cx="23" cy="23.6" r="1.6" fill="#fff" stroke-width="1.2"/>`,
  magnet: `<path d="M5.4 3.4h7.4v12.4a3.2 3.2 0 0 0 6.4 0V3.4h7.4v12.4a10.6 10.6 0 0 1-21.2 0z" fill="#e8533f"/><path d="M5.4 3.4h7.4V9H5.4zM19.2 3.4h7.4V9h-7.4z" fill="#dfe6ee"/>`,
  reload: `${L('M26 13.4A10.4 10.4 0 0 0 7.4 9.6', '#ffb02e', 3)}${L('M6 18.6a10.4 10.4 0 0 0 18.6 3.8', '#ffb02e', 3)}<path d="M3.4 4.6l4.4 7.4 5.6-5.4z" fill="#ffb02e"/><path d="M28.6 27.4l-4.4-7.4-5.6 5.4z" fill="#ffb02e"/>`,
  pierce: `${L('M2.6 16h21', '#9aa3b5', 2)}<circle cx="9.4" cy="16" r="4.4" fill="#ffb02e"/><circle cx="18" cy="16" r="4.4" fill="#5fd35a"/><path d="M23.4 10.6 30 16l-6.6 5.4z" fill="#e8533f"/>`,
  bullets: `${[5.6, 12.6, 19.6].map(x => `<path d="M${x} 13.6c0-6.4 6.4-6.4 6.4 0z" fill="#c98a4a"/><rect x="${x}" y="13.6" width="6.4" height="14.6" rx="1" fill="#ffc83a"/>`).join('')}`,
  // ---- weapons & gadgets
  gun: `<path d="M26.4 9.6V7.4" stroke-width="2.4"/><rect x="2.6" y="9.6" width="26.6" height="6.6" rx="1.6" fill="#8a91a3"/><path d="M10 16.2v2.2c0 2.2 1.6 3.6 3.8 3.6l1-5.8" stroke-width="2"/><path d="M3.4 16.2h7.4L8.6 28.2a1.4 1.4 0 0 1-1.4 1.2H3.6a1.4 1.4 0 0 1-1.4-1.6z" fill="#a8683a"/>${hi('M6 12.4h18')}`,
  bomb: `<circle cx="14" cy="19" r="10.2" fill="#3b3650"/>${L('M20.6 10.6l3-3', '#5a5470', 2.4)}<path d="M23.6 7.6c.6-3 3.6-3.6 5-1.8" stroke="#c98a12" stroke-width="1.8"/><path d="M28.4 2.4l.6 1.6M31 5.2l-1.6.2M28.6 7.6" stroke="#ffb02e" stroke-width="2"/>${hi('M8.6 15.4a6.4 6.4 0 0 1 4.4-4.4', 2.4)}`,
  radio: `${L('M19 9V2.6', '#5a5470', 1.8)}<rect x="8.6" y="8.4" width="14.8" height="20.6" rx="3.4" fill="#4a7d3a"/><rect x="11.6" y="11.6" width="8.8" height="6.4" rx="1.2" fill="#bfe8a0" stroke-width="1.6"/><circle cx="16" cy="23.4" r="2.6" fill="${O}" stroke="none"/>`,
  plane: `<path d="M3 17.4c0-2 1.6-3 3.4-3h17.2c3 0 5.6 1.4 5.6 3s-2.6 3-5.6 3H6.4C4.6 20.4 3 19.4 3 17.4z" fill="#dfe6ee"/><path d="M13 14.4 9 5.4h4l7.4 9zM13 20.4 9 28h4l7.4-7.6z" fill="#e8533f"/><path d="M5.4 14.4 3.6 9h3l3 5.4" fill="#e8533f"/>`,
  rocket: `<path d="M16 2.4c4.4 3.4 6 9 5 15.6H11C10 11.4 11.6 5.8 16 2.4z" fill="#dfe6ee"/><path d="M11 13.4l-4.4 5.4 1 5L11 20zM21 13.4l4.4 5.4-1 5L21 20z" fill="#e8533f"/><circle cx="16" cy="10.4" r="2.6" fill="#7fd0ff" stroke-width="1.6"/><path d="M12.6 18h6.8l-1.4 3.6h-4z" fill="#9aa3b5"/><path d="M14 22.4l2 6.6 2-6.6z" fill="#ffb02e"/>`,
  heli: `${L('M3 6.4h26', '#9aa3b5', 2)}${L('M16 6.4v4', '#5a5470', 2)}<path d="M5.4 15.4c0-3 2.6-5 6-5h7c4 0 7.2 3.4 7.2 7.4 0 3-2.4 5-5.4 5H10.4c-2.8 0-5-2.2-5-5z" fill="#4a7d3a"/><path d="M5.4 16.4H1.4" stroke-width="3"/><path d="M18.4 11.4c2.6.4 4.6 2.6 4.8 5.6h-4.8z" fill="#7fd0ff" stroke-width="1.6"/><path d="M9 26.4h14M11 22.6v3.8M20 22.6v3.8" stroke-width="2"/>`,
  laser: `${L('M16 29V12', '#ff5a6a', 2.6)}<circle cx="16" cy="9" r="6.4" fill="#ffd23f"/><circle cx="16" cy="9" r="2.6" fill="#fff" stroke-width="1.4"/>${L('M5 6.4l2.6 1.6M27 6.4l-2.6 1.6M16 1v-.2', '#ffb02e', 1.6)}`,
  satellite: `<rect x="11.4" y="11.4" width="9.2" height="9.2" rx="1.6" fill="#dfe6ee" transform="rotate(45 16 16)"/><path d="M2.6 9.4l6.6-6.6 5 5-6.6 6.6zM29.4 22.6l-6.6 6.6-5-5 6.6-6.6z" fill="#4fa8e8"/><path d="M5.4 7.4l3.4 3.4M26.6 24.6l-3.4-3.4" stroke-width="1.4"/>`,
  popcorn: `<circle cx="10.4" cy="10.4" r="4.4" fill="#fff6d0"/><circle cx="16.4" cy="8" r="4.6" fill="#fff6d0"/><circle cx="22" cy="10.6" r="4.2" fill="#fff6d0"/><path d="M6.4 12.4h19.2L23 29H9z" fill="#fff"/><path d="M11.6 12.4l1 16.6M20.4 12.4l-1 16.6" stroke="#e8533f" stroke-width="3"/><path d="M6.4 12.4h19.2L23 29H9z"/>`,
  drone: `${L('M5 9.4h7M20 9.4h7', '#9aa3b5', 1.8)}<rect x="9.4" y="12.4" width="13.2" height="7.6" rx="3" fill="#7a8292"/><path d="M8.6 9.4l3.4 4M23.4 9.4 20 13.4" stroke-width="2"/><circle cx="16" cy="16.2" r="2" fill="#ff5a6a" stroke-width="1.2"/><path d="M11.4 20l-1.6 4M20.6 20l1.6 4" stroke-width="2"/>`,
  truck: `<rect x="4.4" y="3.6" width="6" height="5" rx="1" fill="#d9954a" stroke-width="1.6"/><rect x="10.8" y="4.8" width="5.4" height="3.8" rx="1" fill="#ff8a2a" stroke-width="1.6"/><path d="M2.4 8.6h16.6v13H2.4z" fill="#5fb8a8"/><path d="M19 12.4h6.4l4.4 5.4v3.8H19z" fill="#4aa090"/><path d="M21 14.4h3.6l2.6 3.2H21z" fill="#cdeeff" stroke-width="1.5"/><circle cx="8.6" cy="22.8" r="3.6" fill="#3b3650"/><circle cx="23.8" cy="22.8" r="3.6" fill="#3b3650"/>${dots([[8.6, 22.8], [23.8, 22.8]], 1.2, '#b9c2d0')}`,
  // ---- critters & events
  crow: bird(),
  dove: bird('#f4f1ea', '#dcd6ca'),
  gull: bird('#f4f1ea', '#9aa3b5', '#ffd23f'),
  chicken: `<path d="M20.6 6.4c.6-2 2.4-3 3.6-2 1-1.6 3-1 3 .8 1.6.4 1.6 2.4 0 3z" fill="#e8533f"/><path d="M4 14.6c3 1 5 .4 7-1.2 2-1.6 4-6 8.6-6 4 0 6 3 6 6.4 0 2 .6 2.6.6 4.4 0 6.2-5 10.4-11 10.4-6.4 0-11.2-4.4-11.2-14z" fill="#fff"/><path d="M25.4 12l4 1.6-4 1.4z" fill="#ffb02e"/><circle cx="22" cy="11.4" r="1.3" fill="${O}" stroke="none"/><path d="M8.6 18.6c3 3.4 7.6 3.4 10.4 0" stroke-width="1.8"/><path d="M12 28v2.4M17 28v2.4" stroke-width="2"/>`,
  bee: `<path d="M12.6 10.4C10 4 4 5.6 5 9.6c.6 2.4 4.4 2.8 7.6.8zM19.4 10.4C22 4 28 5.6 27 9.6c-.6 2.4-4.4 2.8-7.6.8z" fill="#e9f6ff"/><ellipse cx="16" cy="18" rx="10" ry="8" fill="#ffd23f"/><path d="M12.6 10.6v14.8M19.4 10.6v14.8" stroke-width="3.2"/><circle cx="23" cy="16" r="1.3" fill="${O}" stroke="none"/><path d="M6 18H3" stroke-width="2"/>`,
  ufo: `<path d="M9 16.4a7 7 0 0 1 14 0z" fill="#7fe7ff"/><ellipse cx="16" cy="18.6" rx="14" ry="5" fill="#b9c2d0"/>${dots([[8, 18.8], [16, 20.4], [24, 18.8]], 1.6, '#ffd23f')}<path d="M10.4 23.4 7 30M21.6 23.4 25 30" stroke="#a8f0a0" stroke-width="2"/>`,
  tophat: `<path d="M8.6 4.4h14.8v18.4H8.6z" fill="#3b3650"/><path d="M8.6 17.4h14.8v3.4H8.6z" fill="#e8533f" stroke-width="1.6"/><path d="M2.6 22.6h26.8l-1.4 4H4z" fill="#3b3650"/>${hi('M11.6 7.4v7')}`,
  ninja: `<circle cx="16" cy="16" r="12.4" fill="#3b3650"/><path d="M4.6 12.6h22.8v6.4H4.6z" fill="#ffe0c0" stroke-width="1.8"/><circle cx="11.6" cy="15.8" r="1.7" fill="${O}" stroke="none"/><circle cx="20.4" cy="15.8" r="1.7" fill="${O}" stroke="none"/><path d="M27.4 11l3.4-3.4M27.4 13l3.6-.2" stroke="#e8533f" stroke-width="2.4"/>`,
  pie: `<path d="M2.6 17.6a13.4 6.4 0 0 0 26.8 0v2.6a13.4 6.4 0 0 1-26.8 0z" fill="#c98a4a"/><path d="M2.6 17.6c0-4 6-7 13.4-7s13.4 3 13.4 7-6 6.4-13.4 6.4S2.6 21.6 2.6 17.6z" fill="#f0c070"/><path d="M10.6 16l2 1.4M16 14.4v2.2M21.4 16l-2 1.4" stroke-width="1.8"/>${L('M12 9c-1-2 1-3 0-5M17 8c-1-2 1-3 0-5', '#fff', 1.2)}`,
  coffee: `<path d="M22 14h2.4a3.6 3.6 0 0 1 0 7.2H22" stroke-width="2.4"/><path d="M5.4 11.6h16.8v8.6a7.2 7.2 0 0 1-7.2 7.2h-2.4a7.2 7.2 0 0 1-7.2-7.2z" fill="#fff4dc"/><path d="M6.6 13.4h14.4" stroke="#7a4a2a" stroke-width="2.6"/>${L('M11 3.4c-1 2 1 3 0 5M16.4 3.4c-1 2 1 3 0 5', '#fff', 1.3)}`,
  chart: `<path d="M4 3.4v24.4h24.6" stroke-width="2.6"/>${L('M8.6 22 14 15.4l4.6 3.6 7.6-9.6', '#5fd35a', 2.6)}<path d="M21.4 7.4h6.4V14z" fill="#5fd35a"/>`,
  help: `<circle cx="16" cy="16" r="13" fill="#4fa8e8"/>${L('M11.6 12.4a4.4 4.4 0 1 1 6 4c-1.2.6-1.6 1.4-1.6 2.6v.4', '#fff', 3)}<circle cx="16" cy="24.4" r="2.2" fill="#fff" stroke-width="1.4"/>`,
  // ---- UI glyphs (use the text colour)
  up: `<path d="M16 26V6M7.4 14.4 16 5.8l8.6 8.6" stroke="currentColor" stroke-width="4.2"/>`,
  next: `<path d="M5 16h20M17 7.4l8.6 8.6-8.6 8.6" stroke="currentColor" stroke-width="4.2"/>`,
  back: `<path d="M21 6.4 11.4 16l9.6 9.6" stroke="currentColor" stroke-width="4.6"/>`,
  play: `<path d="M9.4 5.4 26 16 9.4 26.6z" fill="currentColor" stroke="currentColor" stroke-width="2.6"/>`,
  close: `<path d="M8 8l16 16M24 8 8 24" stroke="currentColor" stroke-width="4.6"/>`,
  warn: `<path d="M16 2.6 30 27.6H2z" fill="#ffd23f"/><path d="M16 11.4v7.4" stroke-width="3.4"/><circle cx="16" cy="23.2" r="1.9" fill="${O}" stroke="none"/>`,
  walk: `<path d="M8.6 3.4h9.6v12.2l7.6 3.6c2.2 1 3.4 2.8 3.4 4.8v2.6H5.8l1.4-9z" fill="#b5703a"/><path d="M8.6 3.4h9.6v4.4H8.6z" fill="#8a4f24"/><path d="M5.8 24.4h23.4" stroke-width="2.4"/>`,
  stick: `<circle cx="16" cy="16" r="13" fill="#e9e2d6"/><path d="M16 5.4l2.4 3h-4.8zM16 26.6l2.4-3h-4.8zM5.4 16l3-2.4v4.8zM26.6 16l-3-2.4v4.8z" fill="#9a8a7a" stroke="none"/><circle cx="16" cy="16" r="6.4" fill="#5a5470"/>${hi('M12.6 14a3.6 3.6 0 0 1 2-2.4')}`,
  shop: '',
};
I.shop = I.cart;

const ALL = Object.assign({}, I, CROPS);
const cache = new Map();

/** HTML for an icon; cls adds classes (e.g. 'dim'). Unknown names fall back to a star. */
export function ic(name, cls = '') {
  const k = name + '|' + cls;
  let h = cache.get(k);
  if (!h) {
    const body = ALL[name] || I.star;
    h = `<i class="gi gi-${name}${cls ? ' ' + cls : ''}"><svg viewBox="0 0 32 32" fill="none" stroke="${O}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${body}</svg></i>`;
    cache.set(k, h);
  }
  return h;
}
export const ICON_NAMES = Object.keys(ALL);
/** The bare SVG markup (for favicons etc). */
export function svgOf(name) { return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none" stroke="${O}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">${ALL[name] || I.star}</svg>`; }
