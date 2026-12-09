// Touch controls: a virtual stick (move), drag on the right side to look,
// and buttons for fire / aim / jump / dash / sprint / use / reload / throw.
import { input } from '../core/input.js';
import { G } from '../game/ctx.js';
import { ic } from './ic.js';

export function isTouchDevice() {
  return (matchMedia && matchMedia('(pointer: coarse)').matches) || ('ontouchstart' in window && navigator.maxTouchPoints > 0 && !matchMedia('(pointer: fine)').matches);
}

export function initTouch() {
  input.touch = true;
  document.body.classList.add('touch');
  const root = document.getElementById('touch');
  root.innerHTML = `<div class="stick" id="tStick"><i></i></div>
    <div class="tb fire" data-b="fire">FIRE</div><div class="tb aim" data-b="aim">AIM</div>
    <div class="tb jump" data-b="jump">JUMP</div><div class="tb dash" data-b="dash">DASH</div>
    <div class="tb use" data-b="use">USE</div><div class="tb sprint" data-b="sprint">RUN</div>
    <div class="tb tpause" data-b="pause">II</div><div class="tb tshop" data-b="shop">${ic('cart')}</div>`;
  const stick = document.getElementById('tStick'), knob = stick.querySelector('i');
  let stickId = null, sx = 0, sy = 0, lookId = null, lx = 0, ly = 0;
  stick.addEventListener('touchstart', (e) => {
    const t = e.changedTouches[0]; stickId = t.identifier;
    const r = stick.getBoundingClientRect(); sx = r.left + r.width / 2; sy = r.top + r.height / 2;
    e.preventDefault();
  }, { passive: false });
  const btn = (b, on) => {
    if (b === 'fire') { if (on && !input.touchFire) input.touchFirePressed = true; input.touchFire = on; }
    else if (b === 'aim') { if (on) input.touchAim = !input.touchAim; }
    else if (b === 'jump') { if (on) input.touchJump = true; }
    else if (b === 'dash') { if (on) input.touchDash = true; }
    else if (b === 'sprint') { if (on) input.touchSprint = !input.touchSprint; }
    else if (b === 'use' && on) input.pressed.add('KeyE');
    else if (b === 'pause' && on) G.menus && G.menus.pause();
    else if (b === 'shop' && on) G.menus && G.menus.shop();
  };
  root.querySelectorAll('.tb').forEach(el => {
    el.addEventListener('touchstart', (e) => { e.preventDefault(); el.classList.add('on'); btn(el.dataset.b, true); }, { passive: false });
    el.addEventListener('touchend', (e) => { e.preventDefault(); if (el.dataset.b !== 'aim' && el.dataset.b !== 'sprint') el.classList.remove('on'); else el.classList.toggle('on', el.dataset.b === 'aim' ? input.touchAim : input.touchSprint); btn(el.dataset.b, false); }, { passive: false });
  });
  // look: any touch that starts on the canvas
  const canvas = document.getElementById('game');
  canvas.addEventListener('touchstart', (e) => {
    for (const t of e.changedTouches) if (lookId === null) { lookId = t.identifier; lx = t.clientX; ly = t.clientY; }
    e.preventDefault();
  }, { passive: false });
  window.addEventListener('touchmove', (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === stickId) {
        let dx = t.clientX - sx, dy = t.clientY - sy; const d = Math.hypot(dx, dy), m = 60;
        if (d > m) { dx *= m / d; dy *= m / d; }
        knob.style.transform = `translate(${dx}px, ${dy}px)`;
        input.touchMove.x = dx / m; input.touchMove.y = dy / m;
      } else if (t.identifier === lookId) {
        input.touchLook.x += t.clientX - lx; input.touchLook.y += t.clientY - ly; lx = t.clientX; ly = t.clientY;
      }
    }
  }, { passive: false });
  const end = (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === stickId) { stickId = null; knob.style.transform = ''; input.touchMove.x = input.touchMove.y = 0; }
      if (t.identifier === lookId) lookId = null;
    }
  };
  window.addEventListener('touchend', end); window.addEventListener('touchcancel', end);
}
