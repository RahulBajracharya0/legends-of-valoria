import * as THREE from 'three';
import { Match } from './game/Match.js';
import { HERO_BY_ID } from './data/heroes.js';
import { AudioSystem } from './core/Audio.js';
import { Input } from './core/Input.js';
import { WorldRenderer } from './render/world.js';
import { UI } from './ui/UI.js';

export class Game {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.root = document.getElementById('ui-root');
    this.audio = new AudioSystem();
    this.world = new WorldRenderer(this.canvas);
    this.world.audio = this.audio;
    this.match = null;
    this.pending = false;
    this.startTimer = 0;
    this.endTimer = 0;
    this.deployTime = 0;
    this.deployTick = 0;
    this.deploying = false;
    this.lastResult = null;
    this.heroId = 'kael';
    this.difficulty = 'normal';
    this.quality = 'high';
    this.last = performance.now();
    this.soundPref = true;
    this.loadPrefs();

    this.ui = new UI(this.root, {
      start: (heroId, difficulty) => this.start(heroId, difficulty),
      again: () => this.start(this.heroId, this.difficulty),
      menu: () => this.toMenu(),
      leave: () => this.toMenu(),
      castAbility: (i) => this.cast(i),
      attack: () => this.attack(),
      recall: () => this.recall(),
      buyItem: (id) => this.buy(id),
      sellItem: (i) => this.sell(i),
      ping: (x, z) => this.ping(x, z),
      setQuality: (q) => this.setQuality(q),
      setSpeed: (s) => this.setSpeed(s),
      cameraZoom: (d) => this.cameraZoom(d),
      toggleSound: () => this.toggleSound(),
      soundOn: () => this.audio.enabled,
      quality: () => this.quality,
    });

    this.input = new Input(this.canvas, this.world, {
      onMove: (dx, dz) => this.move(dx, dz),
      onMoveKey: () => this.moveKey(),
      onAim: (p) => this.aim(p),
      onClick: (p, e, down) => this.click(p, e, down),
      onAbility: (i) => this.cast(i),
      onAttack: () => this.attack(),
      onRecall: () => this.recall(),
      onShop: () => this.ui.hud.toggleShop(),
      onScoreboard: () => this.ui.hud.toggleScore(),
      onEscape: () => this.escape(),
      onMute: () => this.toggleSound(),
      onCenter: () => this.world.setZoom(1),
      onZoom: (d) => this.cameraZoom(d),
    });

    this.root.addEventListener('click', (e) => {
      if (e.target.closest('button')) {
        this.audio.ensure();
        this.audio.play('ui');
      }
    });
    document.addEventListener('pointerdown', () => this.audio.ensure(), { once: true });
    document.addEventListener('visibilitychange', () => { this.last = performance.now(); });

    this.world.setQuality(this.quality);
    this.world.setMode('menu');
    this.ui.showMenu();
    requestAnimationFrame((t) => this.loop(t));
  }

  loadPrefs() {
    try {
      const q = localStorage.getItem('valoria-quality');
      if (q === 'high' || q === 'low') this.quality = q;
      const s = localStorage.getItem('valoria-sound');
      if (s === 'off') { this.soundPref = false; this.audio.enabled = false; }
    } catch { /* storage unavailable */ }
  }

  savePrefs() {
    try {
      localStorage.setItem('valoria-quality', this.quality);
      localStorage.setItem('valoria-sound', this.audio.enabled ? 'on' : 'off');
    } catch { /* storage unavailable */ }
  }

  start(heroId, difficulty) {
    if (this.pending) return;
    this.pending = true;
    this.heroId = HERO_BY_ID[heroId] ? heroId : this.heroId;
    this.difficulty = difficulty || this.difficulty;
    this.audio.ensure();
    this.ui.showLoading();
    clearTimeout(this.startTimer);
    this.startTimer = setTimeout(() => {
      if (!this.pending) return;
      this.beginMatch();
    }, 420);
  }

  beginMatch() {
    clearTimeout(this.endTimer);
    this.endTimer = 0;
    this.lastResult = null;
    if (this.match) {
      this.world.clearMatch();
      this.match = null;
    }
    let match;
    try {
      match = new Match({
        playerHeroId: this.heroId,
        difficulty: this.difficulty,
        seed: (Date.now() % 1000000) + 7,
      });
    } catch (err) {
      console.error('Failed to create match', err);
      this.pending = false;
      this.ui.showMenu();
      this.ui.toast?.('Could not start the match.', 'warn');
      return;
    }
    this.match = match;
    match.speed = 1;
    this.world.bindMatch(match);
    match.events.on('matchEnd', (e) => this.onMatchEnd(e));
    this.ui.showMatch(match);
    this.deploying = true;
    this.deployTime = 3;
    this.deployTick = 4;
    this.ui.hud.showCountdown();
    this.input.setEnabled(false);
    this.pending = false;
    this.syncSettings();
  }

  updateDeploy(dt) {
    this.deployTime = Math.max(0, this.deployTime - dt);
    const sec = Math.ceil(this.deployTime);
    if (sec !== this.deployTick && sec > 0) {
      this.deployTick = sec;
      this.ui.hud.setCountdown(sec);
      this.audio.play('countdown');
    }
    if (this.deployTime <= 0) this.finishDeploy();
  }

  finishDeploy() {
    if (!this.match || !this.deploying) return;
    this.deploying = false;
    this.deployTime = 0;
    this.ui.hud.finishCountdown();
    this.audio.play('battleStart');
    this.match.start();
    this.input.setEnabled(true);
    this.ui.toast('WASD to move · Click to move or attack', '');
  }

  onMatchEnd(e) {
    this.lastResult = e;
    this.input.setEnabled(false);
    clearTimeout(this.endTimer);
    this.endTimer = setTimeout(() => {
      if (!this.match) return;
      this.world.setMode('match');
      this.ui.showResult(e);
    }, 1700);
  }

  toMenu() {
    this.pending = false;
    this.deploying = false;
    this.deployTime = 0;
    clearTimeout(this.startTimer);
    clearTimeout(this.endTimer);
    this.endTimer = 0;
    this.input.setEnabled(false);
    this.ui.hud.hideCountdown();
    this.ui.hud.closePanels();
    this.world.clearMatch();
    this.world.setMode('menu');
    this.match = null;
    this.lastResult = null;
    this.ui.showMenu();
  }

  move(dx, dz) {
    if (!this.match || this.match.phase !== 'playing') return;
    this.match.setPlayerMove(dx, dz);
  }

  moveKey() {
    if (!this.match) return;
    this.match.player.moveTarget = null;
  }

  aim(p) {
    if (!this.match || this.match.phase !== 'playing') return;
    this.match.setPlayerAim(p.x, p.z);
    this.world.setAim(p, true);
  }

  click(p, e, down) {
    if (!this.match || this.match.phase !== 'playing' || !p) return;
    const hero = this.match.player;
    if (!hero.alive) return;
    if (e.shiftKey) {
      this.ping(p.x, p.z);
      return;
    }
    const target = this.pickUnit(e.clientX, e.clientY);
    if (target) {
      hero.forcedTargetId = target.id;
      hero.forcedTargetUntil = this.match.time + 4;
      this.world.setAim({ x: target.pos.x, z: target.pos.z }, true);
      if (this.match.canAttackTarget(hero, target)) {
        hero.attackCd = Math.min(hero.attackCd, 0.08);
        this.audio.play('select');
      } else {
        this.match.setPlayerMoveTarget(target.pos.x, target.pos.z);
        this.match.events.emit('chaseTarget', { targetId: target.id });
      }
      return;
    }
    this.match.setPlayerMoveTarget(p.x, p.z);
    this.match.setPlayerAim(p.x, p.z);
    this.world.setAim(p, true);
  }

  pickUnit(sx, sy) {
    if (!this.match) return null;
    const camera = this.world.camera;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const hero = this.match.player;
    const v = new THREE.Vector3();
    let best = null;
    let bestScore = Infinity;
    const units = [
      ...this.match.heroes,
      ...this.match.minions,
      ...this.match.towers,
      ...this.match.monsters,
      ...this.match.cores,
    ];
    for (const u of units) {
      if (!u.alive || u.team === hero.team) continue;
      if (u.kind === 'hero' && !this.match.isHeroVisibleTo(u, hero.team)) continue;
      const y = u.kind === 'hero' ? 1.6 : u.kind === 'tower' ? 4.2 : u.kind === 'core' ? 5 : u.kind === 'monster' ? 1.8 : 0.8;
      v.set(u.pos.x, y, u.pos.z).project(camera);
      if (v.z < -1 || v.z > 1) continue;
      const px = (v.x * 0.5 + 0.5) * w;
      const py = (-v.y * 0.5 + 0.5) * h;
      const d = Math.hypot(px - sx, py - sy);
      const limit = u.kind === 'hero' ? 34 : u.kind === 'minion' ? 22 : u.kind === 'core' ? 58 : 40;
      if (d > limit) continue;
      const score = d / limit + (u.kind === 'minion' ? 0.3 : 0);
      if (score < bestScore) {
        bestScore = score;
        best = u;
      }
    }
    return best;
  }

  cast(index) {
    if (!this.match || this.match.phase !== 'playing') return;
    this.audio.ensure();
    this.match.castPlayerAbility(index);
  }

  attack() {
    if (!this.match || this.match.phase !== 'playing') return;
    this.match.playerAttack();
  }

  recall() {
    if (!this.match || this.match.phase !== 'playing') return;
    this.match.playerRecall();
  }

  buy(id) {
    if (!this.match) return;
    const res = this.match.purchase(this.match.player, id);
    if (res.ok) this.audio.play('purchase');
  }

  sell(index) {
    if (!this.match) return;
    const res = this.match.sell(this.match.player, index);
    if (res.ok) this.audio.play('purchase');
  }

  ping(x, z) {
    if (!this.match) return;
    this.match.events.emit('ping', { x, z, team: this.match.player.team });
    this.world.ping(x, z, this.match.player.team === 'blue' ? 0x4fc3ff : 0xff5d6c);
  }

  cameraZoom(direction) {
    this.world.setZoom(this.world.zoom + direction * 0.09);
  }

  setQuality(q) {
    this.quality = q === 'low' ? 'low' : 'high';
    this.world.setQuality(this.quality);
    this.savePrefs();
    this.syncSettings();
  }

  setSpeed(s) {
    if (this.match) this.match.speed = s;
    this.syncSettings();
  }

  toggleSound() {
    this.audio.ensure();
    this.audio.toggle(!this.audio.enabled);
    this.savePrefs();
    this.syncSettings();
  }

  syncSettings() {
    this.ui?.syncSound?.();
    this.ui?.syncQuality?.();
    this.ui?.hud?.syncSettings?.();
  }

  escape() {
    const hud = this.ui.hud;
    if (hud.shopOpen || hud.scoreOpen || hud.settingsOpen) {
      hud.closePanels();
      return;
    }
    if (this.ui.howOpen) {
      this.ui.toggleHow(false);
      return;
    }
    hud.toggleSettings(true);
  }

  loop(now) {
    const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    if (this.match && this.match.phase === 'playing') {
      if (this.deploying) {
        this.updateDeploy(dt);
      } else {
        const speed = this.match.speed || 1;
        if (speed > 1.5) {
          this.match.update(dt * speed * 0.5);
          this.match.update(dt * speed * 0.5);
        } else {
          this.match.update(dt * speed);
        }
        this.input.update();
      }
    }
    this.world.update(dt);
    this.ui.update(dt);
    this.world.render();
    requestAnimationFrame((t) => this.loop(t));
  }
}
