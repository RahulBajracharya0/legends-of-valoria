export class Input {
  constructor(canvas, world, handlers = {}) {
    this.canvas = canvas;
    this.world = world;
    this.handlers = handlers;
    this.keys = new Set();
    this.pointer = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    this.worldPoint = null;
    this.down = null;
    this.enabled = false;
    this.lastAim = 0;

    this.onKeyDown = (e) => this.keyDown(e);
    this.onKeyUp = (e) => this.keyUp(e);
    this.onPointerMove = (e) => this.pointerMove(e);
    this.onPointerDown = (e) => this.pointerDown(e);
    this.onPointerUp = (e) => this.pointerUp(e);
    this.onWheel = (e) => this.wheel(e);
    this.onContext = (e) => { if (this.enabled) e.preventDefault(); };
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('pointermove', this.onPointerMove);
    canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointerup', this.onPointerUp);
    canvas.addEventListener('wheel', this.onWheel, { passive: false });
    canvas.addEventListener('contextmenu', this.onContext);
    window.addEventListener('blur', () => this.keys.clear());
  }

  setEnabled(on) {
    this.enabled = on;
    if (!on) {
      this.keys.clear();
      this.down = null;
    }
  }

  keyDown(e) {
    if (!this.enabled) return;
    const code = e.code;
    if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) e.preventDefault();
    if (e.repeat) return;
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(code)) {
      this.keys.add(code);
      this.handlers.onMoveKey?.();
      return;
    }
    if (code === 'Tab') { this.handlers.onScoreboard?.(); return; }
    if (code === 'KeyP') { this.handlers.onShop?.(); return; }
    if (code === 'KeyB') { this.handlers.onRecall?.(); return; }
    if (code === 'KeyA' && e.shiftKey) return;
    if (code === 'Escape') { this.handlers.onEscape?.(); return; }
    if (code === 'KeyM') { this.handlers.onMute?.(); return; }
    if (code === 'Space') { this.handlers.onCenter?.(); return; }
    if (code === 'KeyF') { this.handlers.onAttack?.(); return; }
    const n = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(code);
    if (n >= 0) { this.handlers.onAbility?.(n); return; }
    if (code === 'KeyR' && e.ctrlKey) return;
  }

  keyUp(e) {
    this.keys.delete(e.code);
  }

  pointerMove(e) {
    this.pointer.x = e.clientX;
    this.pointer.y = e.clientY;
    if (!this.enabled) return;
    const p = this.world.screenToGround(e.clientX, e.clientY);
    if (p) {
      this.worldPoint = p;
      this.handlers.onAim?.(p, e);
    }
  }

  pointerDown(e) {
    if (!this.enabled) return;
    const p = this.world.screenToGround(e.clientX, e.clientY);
    this.down = {
      button: e.button, x: e.clientX, y: e.clientY, world: p,
      shift: e.shiftKey, ctrl: e.ctrlKey,
    };
  }

  pointerUp(e) {
    if (!this.enabled || !this.down) return;
    const d = this.down;
    this.down = null;
    const moved = Math.hypot(e.clientX - d.x, e.clientY - d.y);
    if (moved > 8) return;
    const p = this.world.screenToGround(e.clientX, e.clientY) || d.world;
    this.handlers.onClick?.(p, e, d);
  }

  wheel(e) {
    if (!this.enabled) return;
    e.preventDefault();
    this.handlers.onZoom?.(Math.sign(e.deltaY));
  }

  update() {
    if (!this.enabled) return;
    let dx = 0;
    let dz = 0;
    if (this.keys.has('KeyA')) dx -= 1;
    if (this.keys.has('KeyD')) dx += 1;
    if (this.keys.has('KeyW')) dz -= 1;
    if (this.keys.has('KeyS')) dz += 1;
    this.handlers.onMove?.(dx, dz);
  }
}
