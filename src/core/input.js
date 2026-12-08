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
  soft: false,          // pointer lock refused by the host page: play with an uncaptured cursor
  lockFails: 0,
  unlockedAt: -1e9,
  pendingFail: null,
  promiseLock: true,
  edge: { x: 0, y: 0 },
  enabled: true,

  init(canvas) {
    this.canvas = canvas;
    const prevent = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab']);
    window.addEventListener('keydown', (e) => {
      if (prevent.has(e.code)) e.preventDefault();
      // soft-lock mode has no browser-owned Esc handling: emulate it (deferred so menu key handlers
      // for this same event don't immediately close the pause menu we're about to open)
      if (e.code === 'Escape' && this.soft && this.locked) setTimeout(() => this.unlock(), 0);
      if (!this.keys.has(e.code)) this.pressed.add(e.code);
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => { this.keys.delete(e.code); });
    window.addEventListener('blur', () => { this.keys.clear(); this.mouse.left = this.mouse.right = false; if (this.soft && this.locked) this.unlock(); });
    document.addEventListener('mousemove', (e) => {
      if (!this.locked) return;
      // clamp crazy spikes from some browsers
      const dx = Math.max(-300, Math.min(300, e.movementX || 0));
      const dy = Math.max(-300, Math.min(300, e.movementY || 0));
      this.mouse.dx += dx; this.mouse.dy += dy;
      if (this.soft) {
        // cursor pinned against the frame edge keeps turning (no pointer lock available)
        const ex = e.clientX / Math.max(1, innerWidth), ey = e.clientY / Math.max(1, innerHeight);
        this.edge.x = ex < 0.06 ? -(1 - ex / 0.06) : ex > 0.94 ? (ex - 0.94) / 0.06 : 0;
        this.edge.y = ey < 0.06 ? -(1 - ey / 0.06) : ey > 0.94 ? (ey - 0.94) / 0.06 : 0;
      }
    });
    document.addEventListener('mouseleave', () => { this.edge.x = this.edge.y = 0; });
    window.addEventListener('mousedown', (e) => {
      if (!this.locked) return;
      if (e.button === 0) { this.mouse.left = true; this.mouse.leftPressed = true; }
      if (e.button === 2) { this.mouse.right = true; this.mouse.rightPressed = true; }
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.mouse.left = false;
      if (e.button === 2) this.mouse.right = false;
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('contextmenu', (e) => { if (this.locked) e.preventDefault(); });
    window.addEventListener('wheel', (e) => { if (this.locked) this.mouse.wheel += Math.sign(e.deltaY); }, { passive: true });
    document.addEventListener('pointerlockchange', () => {
      if (this.soft) return;
      this.locked = document.pointerLockElement === canvas;
      if (this.locked) { this.lockFails = 0; this.pendingFail = null; } else this.unlockedAt = performance.now();
      if (!this.locked) { this.mouse.left = false; this.mouse.right = false; }
      if (this.onLockChange) this.onLockChange(this.locked);
    });
    // promise-based requests report failure through their rejection; older browsers only fire this event
    document.addEventListener('pointerlockerror', () => { if (!this.promiseLock && this.pendingFail) this.pendingFail(null); });
  },
  lock() {
    if (this.touch || this.soft) { this.setLocked(true); return; }
    const fail = (err) => {
      if (this.pendingFail !== fail || document.pointerLockElement === this.canvas) return;
      this.pendingFail = null;
      // a sandboxed frame (e.g. an embed without allow-pointer-lock) will never grant the lock:
      // switch to soft lock (plain mouse deltas) instead of looping on "click to play"
      const sandboxed = err && err.name === 'SecurityError' && /sandbox/i.test(err.message || '');
      // (refusals right after leaving the lock are the browser's re-lock cooldown, not a blocked host)
      if (performance.now() - this.unlockedAt > 1500) this.lockFails++;
      if (sandboxed || this.lockFails >= 2 || !this.canvas.requestPointerLock) { this.soft = true; this.setLocked(true); return; }
      this.locked = false;
      if (this.onLockError) this.onLockError(); else if (this.onLockChange) this.onLockChange(false);
    };
    this.pendingFail = fail;
    const plain = () => {
      try { const p2 = this.canvas.requestPointerLock(); this.promiseLock = !!(p2 && p2.catch); if (this.promiseLock) p2.catch(fail); } catch (e) { fail(e); }
    };
    try {
      const p = this.canvas.requestPointerLock({ unadjustedMovement: true });
      this.promiseLock = !!(p && p.catch);
      if (this.promiseLock) p.catch((e) => { if (e && e.name === 'SecurityError') fail(e); else plain(); });
    } catch (e) { if (e && e.name === 'SecurityError') fail(e); else plain(); }
  },
  setLocked(v) {
    this.locked = v;
    if (!v) { this.mouse.left = this.mouse.right = false; this.edge.x = this.edge.y = 0; }
    if (this.soft && !this.touch) document.body.classList.toggle('softlock', v);
    if (this.onLockChange) this.onLockChange(v);
  },
  unlock() {
    if (this.touch || this.soft) { this.setLocked(false); return; }
    if (document.pointerLockElement) document.exitPointerLock();
  },
  // per-frame look from the cursor resting on a frame edge (soft lock only)
  tick(dt) {
    if (!this.soft || !this.locked) return;
    this.mouse.dx += this.edge.x * 900 * dt;
    this.mouse.dy += this.edge.y * 500 * dt;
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
