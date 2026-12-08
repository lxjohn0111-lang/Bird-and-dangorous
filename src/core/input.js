// Keyboard / mouse / pointer-lock / touch input.
export const input = {
  keys: new Set(),
  pressed: new Set(),   // pressed this frame
  mouse: { dx: 0, dy: 0, left: false, right: false, leftPressed: false, rightPressed: false, wheel: 0 },
  locked: false,
  canvas: null,
  touch: false,
  touchMove: { x: 0, y: 0 },
  touchLook: { x: 0, y: 0 },
  touchSprint: false, touchJump: false, touchDash: false,
  touchFire: false, touchFirePressed: false, touchAim: false,
  onLockChange: null,
  onLockError: null,
  enabled: true,

  init(canvas) {
    this.canvas = canvas;
    const prevent = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab']);
    window.addEventListener('keydown', (e) => {
      if (prevent.has(e.code)) e.preventDefault();
      if (!this.keys.has(e.code)) this.pressed.add(e.code);
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => { this.keys.delete(e.code); });
    window.addEventListener('blur', () => { this.keys.clear(); this.mouse.left = this.mouse.right = false; });
    document.addEventListener('mousemove', (e) => {
      if (!this.locked) return;
      // clamp crazy spikes from some browsers
      const dx = Math.max(-300, Math.min(300, e.movementX || 0));
      const dy = Math.max(-300, Math.min(300, e.movementY || 0));
      this.mouse.dx += dx; this.mouse.dy += dy;
    });
    canvas.addEventListener('mousedown', (e) => {
      if (!this.locked) return;
      if (e.button === 0) { this.mouse.left = true; this.mouse.leftPressed = true; }
      if (e.button === 2) { this.mouse.right = true; this.mouse.rightPressed = true; }
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.mouse.left = false;
      if (e.button === 2) this.mouse.right = false;
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('wheel', (e) => { if (this.locked) this.mouse.wheel += Math.sign(e.deltaY); }, { passive: true });
    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === canvas;
      if (!this.locked) { this.mouse.left = false; this.mouse.right = false; }
      if (this.onLockChange) this.onLockChange(this.locked);
    });
    document.addEventListener('pointerlockerror', () => { this.locked = false; if (this.onLockError) this.onLockError(); else if (this.onLockChange) this.onLockChange(false); });
  },
  lock() {
    if (this.touch) { this.locked = true; if (this.onLockChange) this.onLockChange(true); return; }
    try {
      const p = this.canvas.requestPointerLock({ unadjustedMovement: true });
      if (p && p.catch) p.catch(() => { try { this.canvas.requestPointerLock(); } catch (e) { /* */ } });
    } catch (e) { try { this.canvas.requestPointerLock(); } catch (e2) { /* */ } }
  },
  unlock() {
    if (this.touch) { this.locked = false; if (this.onLockChange) this.onLockChange(false); return; }
    if (document.pointerLockElement) document.exitPointerLock();
  },
  down(code) { return this.enabled && this.keys.has(code); },
  hit(code) { return this.enabled && this.pressed.has(code); },
  endFrame() {
    this.pressed.clear();
    this.mouse.dx = 0; this.mouse.dy = 0;
    this.mouse.leftPressed = false; this.mouse.rightPressed = false;
    this.mouse.wheel = 0;
  },
};
