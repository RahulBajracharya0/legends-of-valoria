export class AudioSystem {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.volume = 0.55;
    this.enabled = true;
    this.noiseBuffer = null;
    this.lastPlay = new Map();
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return this.ctx;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.volume;
    this.master.connect(this.ctx.destination);
    const len = Math.floor(this.ctx.sampleRate * 0.6);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuffer = buf;
    return this.ctx;
  }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.master) this.master.gain.value = this.volume;
  }

  toggle(on) {
    this.enabled = on;
    if (this.master) this.master.gain.value = on ? this.volume : 0;
  }

  tone({ freq = 440, end = null, dur = 0.12, type = 'sine', gain = 0.12, attack = 0.005, delay = 0 }) {
    const ctx = this.ensure();
    if (!ctx || !this.enabled) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (end) osc.frequency.exponentialRampToValueAtTime(Math.max(20, end), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0001, gain), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  noise({ dur = 0.2, gain = 0.1, freq = 1000, q = 0.8, type = 'bandpass', delay = 0 }) {
    const ctx = this.ensure();
    if (!ctx || !this.enabled || !this.noiseBuffer) return;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(60, freq * 0.35), t + dur);
    filter.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  play(name, opts = {}) {
    const now = performance.now();
    const minGap = { shoot: 45, melee: 45, hit: 35, projectile: 35, step: 120, ui: 25 };
    if (this.lastPlay.has(name) && now - this.lastPlay.get(name) < (minGap[name] || 0)) return;
    this.lastPlay.set(name, now);
    switch (name) {
      case 'ui': this.tone({ freq: 660, end: 780, dur: 0.06, type: 'triangle', gain: 0.04 }); break;
      case 'select': this.tone({ freq: 440, end: 660, dur: 0.14, type: 'triangle', gain: 0.08 }); break;
      case 'back': this.tone({ freq: 400, end: 280, dur: 0.12, type: 'triangle', gain: 0.06 }); break;
      case 'cast': this.tone({ freq: 380, end: 720, dur: 0.18, type: 'sine', gain: 0.07 }); this.noise({ dur: 0.16, gain: 0.03, freq: 1800 }); break;
      case 'ultimate': this.tone({ freq: 140, end: 60, dur: 0.8, type: 'sawtooth', gain: 0.12 }); this.tone({ freq: 300, end: 900, dur: 0.5, type: 'sine', gain: 0.06 }); this.noise({ dur: 0.7, gain: 0.08, freq: 900 }); break;
      case 'shoot': this.tone({ freq: 900, end: 320, dur: 0.08, type: 'square', gain: 0.035 }); break;
      case 'melee': this.noise({ dur: 0.09, gain: 0.06, freq: 2400, type: 'highpass' }); break;
      case 'hit': this.noise({ dur: 0.07, gain: 0.045, freq: 1200 }); break;
      case 'projectile': this.tone({ freq: 600, end: 240, dur: 0.08, type: 'sine', gain: 0.03 }); break;
      case 'explosion': this.noise({ dur: 0.45, gain: 0.16, freq: 500, type: 'lowpass' }); this.tone({ freq: 90, end: 40, dur: 0.4, type: 'sine', gain: 0.12 }); break;
      case 'bigExplosion': this.noise({ dur: 1.1, gain: 0.22, freq: 420, type: 'lowpass' }); this.tone({ freq: 70, end: 28, dur: 1.0, type: 'sine', gain: 0.18 }); break;
      case 'death': this.tone({ freq: 220, end: 55, dur: 0.7, type: 'sawtooth', gain: 0.1 }); break;
      case 'level': [0, 0.09, 0.18].forEach((d, i) => this.tone({ freq: 440 * (1.25 ** i), dur: 0.18, type: 'triangle', gain: 0.06, delay: d })); break;
      case 'purchase': this.tone({ freq: 880, dur: 0.08, type: 'triangle', gain: 0.07 }); this.tone({ freq: 1320, dur: 0.14, type: 'triangle', gain: 0.05, delay: 0.08 }); break;
      case 'denied': this.tone({ freq: 180, end: 120, dur: 0.16, type: 'square', gain: 0.05 }); break;
      case 'recall': this.tone({ freq: 330, end: 660, dur: 1.2, type: 'sine', gain: 0.05 }); break;
      case 'ping': this.tone({ freq: 1200, end: 900, dur: 0.12, type: 'sine', gain: 0.06 }); break;
      case 'warning':
        this.tone({ freq: 880, end: 540, dur: 0.14, type: 'square', gain: 0.045 });
        this.tone({ freq: 680, end: 420, dur: 0.18, type: 'square', gain: 0.04, delay: 0.17 });
        break;
      case 'victory': [523, 659, 784, 1047].forEach((f, i) => this.tone({ freq: f, dur: 0.5, type: 'triangle', gain: 0.08, delay: i * 0.16 })); break;
      case 'defeat': [392, 330, 262, 196].forEach((f, i) => this.tone({ freq: f, dur: 0.65, type: 'sine', gain: 0.08, delay: i * 0.2 })); break;
      case 'countdown': this.tone({ freq: opts.high ? 880 : 520, dur: 0.12, type: 'triangle', gain: 0.07 }); break;
      case 'battleStart':
        [523, 659, 784].forEach((f, i) => this.tone({ freq: f, dur: 0.32, type: 'triangle', gain: 0.06, delay: i * 0.07 }));
        this.tone({ freq: 160, end: 80, dur: 0.45, type: 'sine', gain: 0.1 });
        break;
      default: this.tone({ freq: 500, dur: 0.08, type: 'sine', gain: 0.04 });
    }
  }
}
