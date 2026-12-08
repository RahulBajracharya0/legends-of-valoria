import { HEROES, HERO_BY_ID } from '../data/heroes.js';
import { CLASSES, DIFFICULTY } from '../data/constants.js';
import { formatTime } from '../core/util.js';
import { portraitSvg, heroColor, emblemSvg } from './portraits.js';
import { uiIcon, classIcon, abilityIcon } from './icons.js';
import { Hud } from './hud.js';

const CLASS_FILTERS = ['All', 'Tank', 'Fighter', 'Assassin', 'Mage', 'Marksman', 'Support'];
const DOTS = (n) => Array.from({ length: 3 }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('');
const pct = (v, max) => Math.min(100, Math.round(v / max * 100));

export class UI {
  constructor(root, api) {
    this.root = root;
    this.api = api;
    this.selectedHero = 'kael';
    this.difficulty = 'normal';
    this.filter = 'All';
    this.screen = 'menu';
    this.howOpen = false;
    this.menuSettingsOpen = false;
    root.insertAdjacentHTML('beforeend', this.template());
    this.el = {
      menu: this.q('#menu'),
      grid: this.q('#hero-grid'),
      filters: this.q('#hero-filters'),
      showcase: this.q('#hero-showcase'),
      difficulty: this.q('#difficulty-list'),
      start: this.q('#start-match'),
      menuSettings: this.q('#menu-settings'),
      menuSound: this.q('#menu-sound'),
      menuQuality: this.q('#menu-quality'),
      result: this.q('#result-screen'),
      resultInner: this.q('#result-inner'),
      loading: this.q('#loading'),
      how: this.q('#how-to-play'),
    };
    const hudApi = {
      castAbility: (i) => this.api.castAbility?.(i),
      attack: () => this.api.attack?.(),
      recall: () => this.api.recall?.(),
      buyItem: (id) => this.api.buyItem?.(id),
      sellItem: (i) => this.api.sellItem?.(i),
      ping: (x, z) => this.api.ping?.(x, z),
      leave: () => this.api.leave?.(),
      setQuality: (q) => { this.api.setQuality?.(q); this.syncQuality(); },
      setSpeed: (s) => this.api.setSpeed?.(s),
      cameraZoom: (d) => this.api.cameraZoom?.(d),
      toggleSound: () => { this.api.toggleSound?.(); this.syncSound(); },
      soundOn: () => this.api.soundOn?.() ?? true,
      quality: () => this.api.quality?.() ?? 'high',
    };
    this.hud = new Hud(root, hudApi);
    this.bind();
    this.buildFilters();
    this.buildRoster();
    this.selectHero(this.selectedHero);
    this.buildDifficulty();
    this.syncSound();
    this.syncQuality();
  }

  q(sel) { return this.root.querySelector(sel); }

  template() {
    return `
    <section class="screen menu" id="menu">
      <div class="menu-veil"></div>
      <div class="menu-grain"></div>
      <header class="menu-top">
        <div class="brand">
          <div class="brand-mark">
            <svg viewBox="0 0 48 48" width="46" height="46"><path d="M24 3 43 14v20L24 45 5 34V14L24 3Z" fill="none" stroke="#ffd166" stroke-width="2"/><path d="M24 10 36 17v14L24 38 12 31V17l12-7Z" fill="rgba(255,209,102,.12)" stroke="#ffd166" stroke-width="1"/><path d="m17 30 7-16 7 16-7-4-7 4Z" fill="#ffd166"/></svg>
          </div>
          <div class="brand-text">
            <div class="brand-name">VALORIA</div>
            <div class="brand-tag">RIFT OF LEGENDS</div>
          </div>
        </div>
        <nav class="menu-nav">
          <button class="nav-btn" data-menu="how">${uiIcon('info', 18)} HOW TO PLAY</button>
          <button class="nav-btn" data-menu="sound" id="menu-sound">${uiIcon('volume', 18)} SOUND</button>
          <div class="quality-pick" id="menu-quality">
            <button data-menu-quality="high">HIGH</button><button data-menu-quality="low">LOW</button>
          </div>
        </nav>
      </header>

      <main class="menu-layout">
        <aside class="roster-panel">
          <div class="panel-head">
            <div>
              <div class="eyebrow">The Roster</div>
              <h2>Choose your legend</h2>
            </div>
            <span class="roster-count">${HEROES.length} HEROES</span>
          </div>
          <div class="hero-filters" id="hero-filters"></div>
          <div class="hero-grid" id="hero-grid"></div>
        </aside>

        <section class="hero-showcase" id="hero-showcase"></section>

        <aside class="launch-panel">
          <div class="launch-head">
            <div class="eyebrow">Prepare for battle</div>
            <h2>Deploy to the Rift</h2>
            <p>Three lanes. Ten heroes. One Nexus standing between you and legend.</p>
          </div>
          <div class="difficulty-list" id="difficulty-list"></div>
          <button class="start-btn" id="start-match">
            <span class="start-glow"></span>
            <span class="start-main">${uiIcon('play', 22)} ENTER THE RIFT</span>
            <span class="start-sub">5 v 5 · Classic · Blind Pick</span>
          </button>
          <div class="controls-card">
            <div class="controls-title">${uiIcon('target', 16)} CONTROLS</div>
            <div class="control-row"><kbd>W A S D</kbd><span>Move</span></div>
            <div class="control-row"><kbd>1 2 3 4</kbd><span>Abilities</span></div>
            <div class="control-row"><kbd>CLICK</kbd><span>Move / attack</span></div>
            <div class="control-row"><kbd>B</kbd><span>Recall</span><kbd>P</kbd><span>Shop</span></div>
            <div class="control-row"><kbd>TAB</kbd><span>Scoreboard</span><kbd>F</kbd><span>Attack</span></div>
          </div>
          <div class="menu-footer">A three-lane MOBA forged in Three.js</div>
        </aside>
      </main>

      <div class="menu-settings" id="menu-settings">
        <div class="ms-head">Settings</div>
        <div class="ms-row"><span>Sound</span><button data-ms="sound">ON</button></div>
        <div class="ms-row"><span>Quality</span><button data-ms="quality">HIGH</button></div>
      </div>

      <div class="how-to-play" id="how-to-play">
        <div class="how-card">
          <button class="close-btn" data-how="close">${uiIcon('close', 22)}</button>
          <div class="eyebrow">Field Manual</div>
          <h2>How to play</h2>
          <div class="how-grid">
            <div class="how-block"><div class="how-num">01</div><h3>Hold your lane</h3><p>Minions march every 27 seconds. Last-hit them for gold, push with your wave, and protect your towers.</p></div>
            <div class="how-block"><div class="how-num">02</div><h3>Grow stronger</h3><p>Kills, creeps, and objectives grant gold and experience. Spend gold at your fountain shop to counter the enemy team.</p></div>
            <div class="how-block"><div class="how-num">03</div><h3>Take the river</h3><p>The Ancient Turtle and Storm Drake grant team-wide blessings. Contest them with your jungler.</p></div>
            <div class="how-block"><div class="how-num">04</div><h3>Break the Nexus</h3><p>Destroy towers to open the base, then shatter the enemy Nexus. Recall with B to defend or regroup.</p></div>
          </div>
          <div class="how-keys">
            <span><kbd>WASD</kbd> move</span>
            <span><kbd>1 2 3 4</kbd> cast</span>
            <span><kbd>Click</kbd> move / attack</span>
            <span><kbd>F</kbd> attack target</span>
            <span><kbd>B</kbd> recall</span>
            <span><kbd>P</kbd> shop</span>
            <span><kbd>Tab</kbd> scoreboard</span>
            <span><kbd>Shift+Click</kbd> ping</span>
          </div>
        </div>
      </div>
    </section>

    <section class="screen result" id="result-screen">
      <div class="result-bg"></div>
      <div class="result-inner" id="result-inner"></div>
    </section>

    <div class="screen loading" id="loading">
      <div class="loading-rune">
        <svg viewBox="0 0 100 100" width="78" height="78"><circle cx="50" cy="50" r="44" fill="none" stroke="#ffd166" stroke-width="1.5" stroke-dasharray="8 10"/><path d="M50 16 74 62H26L50 16Z" fill="none" stroke="#ffd166" stroke-width="2"/><circle cx="50" cy="50" r="9" fill="rgba(255,209,102,.3)"/></svg>
      </div>
      <div class="loading-text">Forging the Rift</div>
      <div class="loading-sub">Summoning legends...</div>
    </div>`;
  }

  bind() {
    this.el.filters.addEventListener('click', (e) => {
      const b = e.target.closest('[data-filter]');
      if (!b) return;
      this.filter = b.dataset.filter;
      this.buildFilters();
      this.buildRoster();
    });
    this.el.grid.addEventListener('click', (e) => {
      const card = e.target.closest('[data-hero]');
      if (card) this.selectHero(card.dataset.hero);
    });
    this.el.grid.addEventListener('dblclick', (e) => {
      const card = e.target.closest('[data-hero]');
      if (card) this.startMatch();
    });
    this.el.difficulty.addEventListener('click', (e) => {
      const b = e.target.closest('[data-diff]');
      if (!b) return;
      this.difficulty = b.dataset.diff;
      this.buildDifficulty();
    });
    this.el.start.addEventListener('click', () => this.startMatch());
    this.el.menu.addEventListener('click', (e) => {
      const menu = e.target.closest('[data-menu]')?.dataset.menu;
      if (menu === 'how') this.toggleHow(true);
      if (menu === 'sound') { this.api.toggleSound?.(); this.syncSound(); }
      const q = e.target.closest('[data-menu-quality]')?.dataset.menuQuality;
      if (q) { this.api.setQuality?.(q); this.syncQuality(); }
      if (e.target.closest('[data-how]')) this.toggleHow(false);
      const ms = e.target.closest('[data-ms]')?.dataset.ms;
      if (ms === 'sound') { this.api.toggleSound?.(); this.syncSound(); }
      if (ms === 'quality') {
        this.api.setQuality?.(this.api.quality?.() === 'high' ? 'low' : 'high');
        this.syncQuality();
      }
    });
    this.root.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.howOpen) this.toggleHow(false);
    });
  }

  buildFilters() {
    this.el.filters.innerHTML = CLASS_FILTERS.map((f) => {
      const active = f === this.filter;
      return `<button class="filter${active ? ' on' : ''}" data-filter="${f}">${f === 'All' ? 'ALL' : f.toUpperCase()}</button>`;
    }).join('');
  }

  buildRoster() {
    const list = HEROES.filter((h) => this.filter === 'All' || h.cls === this.filter);
    this.el.grid.innerHTML = list.map((h) => {
      const selected = h.id === this.selectedHero;
      return `<button class="hero-card${selected ? ' selected' : ''}" data-hero="${h.id}" style="--accent:${heroColor(h.id)}">
        <span class="card-art">${portraitSvg(h.id, { size: 132, className: 'card-portrait' })}</span>
        <span class="card-shade"></span>
        <span class="card-class">${classIcon(h.cls, 13)} ${h.cls.toUpperCase()}</span>
        <span class="card-name">${h.name}</span>
        <span class="card-lane">${h.lane.toUpperCase()}</span>
        <span class="card-check">${uiIcon('check', 14)}</span>
      </button>`;
    }).join('');
  }

  selectHero(id) {
    if (!HERO_BY_ID[id]) return;
    this.selectedHero = id;
    this.el.grid.querySelectorAll('[data-hero]').forEach((c) => c.classList.toggle('selected', c.dataset.hero === id));
    const h = HERO_BY_ID[id];
    const cls = CLASSES[h.cls];
    const bars = [
      ['Durability', pct(h.base.hp, 1300)],
      ['Attack', pct(h.base.attack, 100)],
      ['Magic', pct(h.base.magic, 100) + 8],
      ['Mobility', pct(h.base.speed, 8.4)],
    ];
    this.el.showcase.innerHTML = `
      <div class="showcase-inner">
        <div class="showcase-art" style="--accent:${heroColor(id)}">
          <div class="art-halo"></div>
          <div class="art-class">${emblemSvg(h.cls, 34)}</div>
          ${portraitSvg(id, { size: 330, className: 'showcase-portrait' })}
          <div class="art-rank">DIFFICULTY <span>${DOTS(h.difficulty)}</span></div>
        </div>
        <div class="showcase-copy">
          <div class="showcase-kicker"><span style="color:${cls.color}">${classIcon(h.cls, 15)} ${h.cls.toUpperCase()}</span><span class="dot-sep"></span><span>${h.lane.toUpperCase()} LANE</span></div>
          <h1 style="--accent:${heroColor(id)}">${h.name}</h1>
          <div class="showcase-title">${h.title}</div>
          <p class="showcase-lore">${h.lore}</p>
          <div class="stat-grid">
            ${bars.map(([label, v]) => `<div class="stat-row"><span>${label}</span><div class="stat-bar"><i style="width:${v}%;--accent:${heroColor(id)}"></i></div></div>`).join('')}
          </div>
          <div class="ability-list">
            ${h.abilities.map((ab, i) => `
              <div class="ability-row${ab.ultimate ? ' ult' : ''}">
                <div class="ability-ic" style="--accent:${heroColor(id)}">${abilityIcon(ab, 24)}<span>${['Q', 'W', 'E', 'R'][i]}</span></div>
                <div class="ability-info"><div class="ability-name">${ab.name}${ab.ultimate ? ' <em>ULTIMATE</em>' : ''}</div><div class="ability-desc">${ab.desc}</div></div>
                <div class="ability-cost"><span>${ab.cooldown}s</span><span>${ab.mana} MP</span></div>
              </div>`).join('')}
          </div>
        </div>
      </div>`;
  }

  buildDifficulty() {
    this.el.difficulty.innerHTML = Object.entries(DIFFICULTY).map(([key, d]) => {
      const on = key === this.difficulty;
      return `<button class="diff-card${on ? ' on' : ''}" data-diff="${key}">
        <span class="diff-name">${d.label}</span>
        <span class="diff-key">${key.toUpperCase()}</span>
        <span class="diff-bars">${Array.from({ length: 3 }, (_, i) => `<i class="${i <= Object.keys(DIFFICULTY).indexOf(key) ? 'on' : ''}"></i>`).join('')}</span>
      </button>`;
    }).join('');
  }

  syncSound() {
    const on = this.api.soundOn?.() ?? true;
    if (this.el.menuSound) {
      this.el.menuSound.innerHTML = `${uiIcon('volume', 18)} SOUND ${on ? 'ON' : 'OFF'}`;
      this.el.menuSound.classList.toggle('off', !on);
    }
    const ms = this.el.menuSettings?.querySelector('[data-ms="sound"]');
    if (ms) ms.textContent = on ? 'ON' : 'OFF';
  }

  syncQuality() {
    const q = this.api.quality?.() ?? 'high';
    this.el.menuQuality.querySelectorAll('[data-menu-quality]').forEach((b) => b.classList.toggle('on', b.dataset.menuQuality === q));
    const ms = this.el.menuSettings?.querySelector('[data-ms="quality"]');
    if (ms) ms.textContent = q.toUpperCase();
  }

  toggleHow(open) {
    this.howOpen = open;
    this.el.how.classList.toggle('open', open);
  }

  startMatch() {
    if (this.screen !== 'menu') return;
    this.api.start?.(this.selectedHero, this.difficulty);
  }

  showMenu() {
    this.screen = 'menu';
    this.hud.hide();
    this.el.result.classList.remove('active');
    this.el.menu.classList.add('active');
    this.el.loading.classList.remove('active');
    this.toggleHow(false);
    this.buildRoster();
    this.selectHero(this.selectedHero);
    this.syncSound();
    this.syncQuality();
  }

  showLoading() {
    this.el.loading.classList.add('active');
  }

  showMatch(match) {
    this.screen = 'match';
    this.el.loading.classList.remove('active');
    this.el.menu.classList.remove('active');
    this.el.result.classList.remove('active');
    this.hud.bindMatch(match);
    this.hud.show();
  }

  showResult(event) {
    this.screen = 'result';
    this.hud.hide();
    const won = event.playerWon;
    const reason = event.reason === 'time' ? 'THE RIFT TIMER EXPIRED'
      : event.reason === 'surge' ? 'THE NEXUS SURGE CLAIMED THE RIFT'
      : 'THE NEXUS HAS FALLEN';
    const mvp = event.mvp;
    const rows = event.summary.map((s) => `
      <div class="res-row${s.isPlayer ? ' self' : ''}">
        <span class="res-hero"><span class="res-port">${portraitSvg(s.heroId, { size: 32, className: 'micro' })}</span><b>${s.name}</b><em class="${s.team}">${s.team === 'blue' ? 'AEGIS' : 'CRIMSON'}</em></span>
        <span>${s.level}</span><span>${s.kills}</span><span>${s.deaths}</span><span>${s.assists}</span><span>${s.cs}</span><span>${s.gold}</span><span>${s.damage}</span>
      </div>`).join('');
    this.el.resultInner.innerHTML = `
      <div class="result-card ${won ? 'victory' : 'defeat'}">
        <div class="result-crest">${won ? uiIcon('trophy', 54) : uiIcon('skull', 54)}</div>
        <div class="result-kicker">${reason}</div>
        <h1>${won ? 'VICTORY' : 'DEFEAT'}</h1>
        <div class="result-score">
          <span class="blue">${event.score.blue}</span>
          <span class="score-sep">—</span>
          <span class="red">${event.score.red}</span>
        </div>
        <div class="result-meta"><span>${formatTime(event.duration)}</span><span>·</span><span>${event.winner === 'blue' ? 'Aegis Vanguard' : 'Crimson Pact'} controls the Rift</span></div>
        ${mvp ? `<div class="mvp-card"><span class="mvp-label">MATCH MVP</span><span class="mvp-port">${portraitSvg(mvp.heroId, { size: 70, className: 'mvp-portrait' })}</span><span class="mvp-info"><b>${mvp.name}</b><em>${mvp.kills} / ${mvp.deaths} / ${mvp.assists} · ${mvp.damage} damage</em></span></div>` : ''}
        <div class="result-table">
          <div class="res-row head"><span>Hero</span><span>Lv</span><span>K</span><span>D</span><span>A</span><span>CS</span><span>Gold</span><span>Damage</span></div>
          ${rows}
        </div>
        <div class="result-actions">
          <button class="result-btn primary" data-result="again">${uiIcon('refresh', 20)} PLAY AGAIN</button>
          <button class="result-btn" data-result="menu">${uiIcon('home', 20)} CHANGE HERO</button>
        </div>
      </div>`;
    this.el.result.classList.add('active');
    this.el.loading.classList.remove('active');
    this.el.resultInner.querySelector('[data-result="again"]').addEventListener('click', () => this.api.again?.());
    this.el.resultInner.querySelector('[data-result="menu"]').addEventListener('click', () => this.api.menu?.());
  }

  update(dt) {
    if (this.screen === 'match') this.hud.update(dt);
  }

  announce(text, sub, kind) { this.hud.announce(text, sub, kind); }
  toast(text, kind) { this.hud.toast(text, kind); }
}
