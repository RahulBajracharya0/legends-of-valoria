import { HERO_BY_ID } from '../data/heroes.js';
import { ITEMS, ITEM_CATEGORIES, RECOMMENDED_ITEMS } from '../data/items.js';
import { BUFF_INFO, FOUNTAINS, LANES, TOWERS, CAMPS, MAP_BOUNDS } from '../data/mapData.js';
import { abilityRankFor } from '../game/stats.js';
import { formatTime, clamp } from '../core/util.js';
import { portraitSvg, heroColor } from './portraits.js';
import { uiIcon, abilityIcon, classIcon, itemIcon } from './icons.js';

const ABILITY_KEYS = ['1', '2', '3', '4'];
const STAT_LABELS = {
  attack: 'ATK', magic: 'MAG', hp: 'HP', mana: 'MANA', armor: 'ARM', mr: 'MR',
  attackSpeed: 'AS', speed: 'SPD', cdr: 'CDR', lifesteal: 'LS', hpRegen: 'REGEN', manaRegen: 'MREG',
};

const statLine = (stats) => Object.entries(stats || {})
  .filter(([k]) => STAT_LABELS[k])
  .map(([k, v]) => {
    const pct = ['cdr', 'lifesteal', 'attackSpeed'].includes(k);
    return `${STAT_LABELS[k]} +${pct ? Math.round(v * 100) + '%' : v}`;
  }).join('  ');

export class Hud {
  constructor(root, api) {
    this.root = root;
    this.api = api;
    this.match = null;
    this.unsubs = [];
    this.shopOpen = false;
    this.scoreOpen = false;
    this.settingsOpen = false;
    this.shopCategory = 'All';
    this.announceTimer = 0;
    this.announceQueue = [];
    this.refreshTimer = 0;
    this.minimapTimer = 0;
    this.lastDeath = false;
    this.countdownActive = false;
    this.countdownTimer = 0;
    this.root.insertAdjacentHTML('beforeend', this.template());
    this.el = {
      hud: this.q('#hud'),
      time: this.q('#hud-time'),
      phase: this.q('#hud-phase'),
      scoreBlue: this.q('#score-blue'),
      scoreRed: this.q('#score-red'),
      killfeed: this.q('#killfeed'),
      announce: this.q('#announce'),
      countdown: this.q('#start-countdown'),
      countPortrait: this.q('#sc-portrait'),
      countName: this.q('#sc-name'),
      countTitle: this.q('#sc-title'),
      countNumber: this.q('#sc-number'),
      countTeam: this.q('#sc-team'),
      roster: this.q('#team-roster'),
      objectives: this.q('#objectives'),
      minimap: this.q('#minimap'),
      portrait: this.q('#player-portrait'),
      name: this.q('#player-name'),
      level: this.q('#player-level'),
      hpFill: this.q('#hp-fill'),
      hpText: this.q('#hp-text'),
      mpFill: this.q('#mp-fill'),
      mpText: this.q('#mp-text'),
      xpFill: this.q('#xp-fill'),
      gold: this.q('#gold-value'),
      kda: this.q('#player-kda'),
      cs: this.q('#player-cs'),
      buffs: this.q('#buff-bar'),
      items: this.q('#item-slots'),
      abilities: this.q('#ability-dock'),
      death: this.q('#death-overlay'),
      deathText: this.q('#death-text'),
      shop: this.q('#shop-drawer'),
      shopCats: this.q('#shop-categories'),
      shopGrid: this.q('#shop-grid'),
      shopGold: this.q('#shop-gold'),
      shopOwned: this.q('#shop-owned'),
      score: this.q('#scoreboard'),
      scoreBody: this.q('#scoreboard-body'),
      settings: this.q('#hud-settings'),
      toast: this.q('#toast-stack'),
      channel: this.q('#channel-bar'),
      channelFill: this.q('#channel-fill'),
      channelLabel: this.q('#channel-label'),
      auto: this.q('#auto-attack'),
      lowHp: this.q('#low-hp-vignette'),
      towerWarning: this.q('#tower-warning'),
      towerWarningText: this.q('#tower-warning-text'),
    };
    this.mmCtx = this.el.minimap.getContext('2d');
    this.bindStatic();
  }

  q(sel) { return this.root.querySelector(sel); }

  template() {
    return `
    <div class="hud" id="hud">
      <div class="hud-top">
        <div class="score-pill blue"><span class="team-dot"></span><span id="score-blue">0</span></div>
        <div class="match-clock">
          <span id="hud-time">00:00</span>
          <span id="hud-phase">WAVE 1</span>
        </div>
        <div class="score-pill red"><span id="score-red">0</span><span class="team-dot"></span></div>
        <div class="top-actions">
          <button class="icon-btn" data-action="scoreboard" title="Scoreboard (Tab)">${uiIcon('scoreboard', 20)}</button>
          <button class="icon-btn" data-action="shop" title="Shop (P)">${uiIcon('shop', 20)}</button>
          <button class="icon-btn" data-action="settings" title="Settings">${uiIcon('settings', 20)}</button>
        </div>
      </div>
      <div class="killfeed" id="killfeed"></div>
      <div class="announce" id="announce"></div>
      <div class="start-countdown" id="start-countdown">
        <div class="sc-inner">
          <div class="sc-kicker">Deploying to the Rift</div>
          <div class="sc-hero">
            <span class="sc-portrait" id="sc-portrait"></span>
            <span class="sc-identity"><b id="sc-name">Hero</b><em id="sc-title">Legend of Valoria</em></span>
          </div>
          <div class="sc-number" id="sc-number">3</div>
          <div class="sc-team" id="sc-team">Aegis Vanguard</div>
        </div>
      </div>
      <div class="team-roster" id="team-roster"></div>
      <div class="objective-bar" id="objectives"></div>
      <div class="minimap-wrap">
        <canvas id="minimap" width="220" height="220"></canvas>
        <div class="minimap-hint">Click to ping</div>
      </div>
      <div class="player-hud">
        <div class="portrait-frame" id="player-portrait"></div>
        <div class="player-bars">
          <div class="player-meta">
            <span id="player-name">Hero</span>
            <span class="player-level" id="player-level">1</span>
          </div>
          <div class="bar hp"><div class="bar-fill" id="hp-fill"></div><span id="hp-text">0 / 0</span></div>
          <div class="bar mana"><div class="bar-fill" id="mp-fill"></div><span id="mp-text">0 / 0</span></div>
          <div class="bar xp"><div class="bar-fill" id="xp-fill"></div></div>
          <div class="player-stats">
            <span class="gold">${uiIcon('coin', 14)}<b id="gold-value">0</b></span>
            <span id="player-kda">0 / 0 / 0</span>
            <span id="player-cs">0 CS</span>
          </div>
        </div>
        <div class="equipment" id="item-slots"></div>
        <div class="buff-bar" id="buff-bar"></div>
      </div>
      <div class="ability-dock" id="ability-dock">
        <div class="ability-group" id="ability-slots"></div>
        <div class="action-group">
          <button class="action-btn attack" data-action="attack" title="Attack (F / Click enemy)">
            ${uiIcon('sword', 25)}<span class="key">F</span>
          </button>
          <button class="action-btn recall" data-action="recall" title="Recall (B)">
            ${uiIcon('recall', 24)}<span class="key">B</span>
          </button>
          <button class="action-btn small" data-action="auto" id="auto-attack" title="Toggle auto attack">
            ${uiIcon('target', 20)}<span class="key">AUTO</span>
          </button>
          <button class="action-btn small" data-action="shop" title="Shop (P)">
            ${uiIcon('shop', 20)}<span class="key">P</span>
          </button>
        </div>
      </div>
      <div class="death-overlay" id="death-overlay">
        <div class="death-card">
          <div class="death-title">YOU HAVE FALLEN</div>
          <div class="death-sub">The Aegis will restore you</div>
          <div class="death-time" id="death-text">0</div>
        </div>
      </div>
      <div class="channel-bar" id="channel-bar">
        <span id="channel-label">Recalling</span>
        <div class="channel-track"><div id="channel-fill"></div></div>
      </div>
      <div class="low-hp" id="low-hp-vignette"></div>
      <div class="tower-warning" id="tower-warning">
        <span class="tw-mark">!</span>
        <span id="tower-warning-text">ENEMY TOWER LOCK</span>
      </div>
      <div class="toast-stack" id="toast-stack"></div>
      <div class="shop-drawer" id="shop-drawer">
        <div class="drawer-head">
          <div>
            <div class="eyebrow">Armory</div>
            <h2>Equip your hero</h2>
          </div>
          <div class="drawer-gold">${uiIcon('coin', 18)} <b id="shop-gold">0</b></div>
          <button class="close-btn" data-action="shop">${uiIcon('close', 22)}</button>
        </div>
        <div class="shop-note" id="shop-note">Purchase at your fountain.</div>
        <div class="shop-categories" id="shop-categories"></div>
        <div class="shop-body">
          <div class="shop-grid" id="shop-grid"></div>
          <aside class="owned-panel">
            <div class="owned-title">Equipped</div>
            <div id="shop-owned"></div>
            <div class="owned-hint">Click an item to sell for 60%.</div>
          </aside>
        </div>
      </div>
      <div class="scoreboard-screen" id="scoreboard">
        <div class="scoreboard-head">
          <div><div class="eyebrow">War Council</div><h2>Battle Scoreboard</h2></div>
          <button class="close-btn" data-action="scoreboard">${uiIcon('close', 22)}</button>
        </div>
        <div class="scoreboard-table" id="scoreboard-body"></div>
      </div>
      <div class="hud-settings" id="hud-settings">
        <div class="settings-row">
          <span>Sound</span>
          <button class="toggle on" data-action="sound">ON</button>
        </div>
        <div class="settings-row">
          <span>Quality</span>
          <div class="seg" data-quality>
            <button data-quality="high">HIGH</button>
            <button data-quality="low">LOW</button>
          </div>
        </div>
        <div class="settings-row">
          <span>Game speed</span>
          <div class="seg" data-speed>
            <button data-speed="1">1x</button>
            <button data-speed="1.5">1.5x</button>
            <button data-speed="2">2x</button>
          </div>
        </div>
        <div class="settings-row">
          <span>Camera</span>
          <div class="seg" data-camera>
            <button data-camera="zoomout">Out</button>
            <button data-camera="zoomin">In</button>
          </div>
        </div>
        <button class="danger-btn" data-action="leave">Leave Match</button>
      </div>
    </div>`;
  }

  bindStatic() {
    this.el.hud.addEventListener('click', (e) => {
      const action = e.target.closest('[data-action]')?.dataset.action;
      if (action === 'shop') this.toggleShop();
      else if (action === 'scoreboard') this.toggleScore();
      else if (action === 'settings') this.toggleSettings();
      else if (action === 'attack') this.api.attack?.();
      else if (action === 'recall') this.api.recall?.();
      else if (action === 'auto') this.toggleAuto();
      else if (action === 'sound') this.toggleSound();
      else if (action === 'leave') this.api.leave?.();
    });
    this.el.minimap.addEventListener('click', (e) => {
      if (!this.match) return;
      const rect = this.el.minimap.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width * this.el.minimap.width;
      const y = (e.clientY - rect.top) / rect.height * this.el.minimap.height;
      const pad = 10;
      const wx = clamp((x - pad) / (this.el.minimap.width - pad * 2) * (MAP_BOUNDS.maxX - MAP_BOUNDS.minX) + MAP_BOUNDS.minX, -98, 98);
      const wz = clamp((y - pad) / (this.el.minimap.height - pad * 2) * (MAP_BOUNDS.maxZ - MAP_BOUNDS.minZ) + MAP_BOUNDS.minZ, -84, 84);
      this.api.ping?.(wx, wz);
    });
    this.el.shopCats.addEventListener('click', (e) => {
      const cat = e.target.closest('[data-cat]')?.dataset.cat;
      if (!cat) return;
      this.shopCategory = cat;
      this.renderShop();
    });
    this.el.hud.querySelectorAll('[data-quality] button').forEach((b) => b.addEventListener('click', () => {
      this.api.setQuality?.(b.dataset.quality);
      this.syncSettings();
    }));
    this.el.hud.querySelectorAll('[data-speed] button').forEach((b) => b.addEventListener('click', () => {
      this.api.setSpeed?.(Number(b.dataset.speed));
      this.syncSettings();
    }));
    this.el.hud.querySelectorAll('[data-camera] button').forEach((b) => b.addEventListener('click', () => {
      this.api.cameraZoom?.(b.dataset.camera === 'zoomin' ? -1 : 1);
    }));
    this.el.shopGrid.addEventListener('click', (e) => {
      const card = e.target.closest('[data-item]');
      if (card) this.api.buyItem?.(card.dataset.item);
    });
    this.el.shopOwned.addEventListener('click', (e) => {
      const card = e.target.closest('[data-sell]');
      if (card) this.api.sellItem?.(Number(card.dataset.sell));
    });
  }

  bindMatch(match) {
    this.unbindMatch();
    this.match = match;
    this.lastProtectedToast = -99;
    const on = (evt, fn) => this.unsubs.push(match.events.on(evt, fn));
    on('announce', (e) => this.announce(e.text, e.sub, e.kind));
    on('killFeed', (e) => this.killFeed(e));
    on('itemPurchased', () => this.refreshShop());
    on('itemSold', () => this.refreshShop());
    on('shopDenied', (e) => this.toast(e.reason, 'warn'));
    on('noTarget', () => this.toast('No target in range', 'warn'));
    on('towerAggro', (e) => {
      if (e.targetId === match.player.id) this.toast('Enemy tower is targeting you', 'warn');
    });
    on('structureProtected', (e) => {
      if (e.team === match.player.team) return;
      if (match.time - this.lastProtectedToast < 2.5) return;
      this.lastProtectedToast = match.time;
      this.toast('Tower is shielded — destroy the outer tower first', 'warn');
    });
    on('recallStart', (e) => this.showChannel('Recalling', e.duration || 3.5));
    on('recallCancelled', () => this.hideChannel());
    on('recallComplete', () => this.hideChannel());
    on('levelUp', () => this.syncAbilitySlots());
    on('heroDeath', (e) => { if (match.player.id === e.heroId) this.lastDeath = true; });
    this.buildPlayerPanel();
    this.buildRoster();
    this.buildAbilities();
    this.renderShop();
    this.syncSettings();
    this.refreshTimer = 0;
    this.minimapTimer = 0;
    this.showChannelTimer = 0;
  }

  unbindMatch() {
    for (const un of this.unsubs) un();
    this.unsubs = [];
    this.match = null;
    this.el.killfeed.innerHTML = '';
    this.el.announce.classList.remove('show');
    this.hideCountdown();
    this.announceQueue.length = 0;
    this.announceTimer = 0;
    this.hideChannel();
  }

  showCountdown() {
    if (!this.match) return;
    const p = this.match.player;
    const data = HERO_BY_ID[p.heroId];
    clearTimeout(this.countdownTimer);
    this.countdownActive = true;
    this.el.countPortrait.innerHTML = portraitSvg(p.heroId, { size: 70, className: 'sc-portrait-svg' });
    this.el.countName.textContent = data.name;
    this.el.countTitle.textContent = `${data.title} · ${data.cls.toUpperCase()}`;
    this.el.countTeam.textContent = p.team === 'blue' ? 'Aegis Vanguard' : 'Crimson Pact';
    this.el.countTeam.className = `sc-team ${p.team}`;
    this.el.countdown.classList.add('on');
    this.setCountdown(3);
  }

  setCountdown(value) {
    const fight = value === 'FIGHT!';
    this.el.countNumber.textContent = value;
    this.el.countNumber.classList.toggle('fight', fight);
    this.el.countdown.classList.toggle('fight', fight);
    this.el.countNumber.classList.remove('pop');
    void this.el.countNumber.offsetWidth;
    this.el.countNumber.classList.add('pop');
  }

  finishCountdown() {
    this.setCountdown('FIGHT!');
    clearTimeout(this.countdownTimer);
    this.countdownTimer = setTimeout(() => this.hideCountdown(), 900);
  }

  hideCountdown() {
    clearTimeout(this.countdownTimer);
    this.countdownActive = false;
    this.el.countdown.classList.remove('on', 'fight');
  }

  show() { this.el.hud.classList.add('active'); }
  hide() {
    this.el.hud.classList.remove('active');
    this.hideCountdown();
    this.closePanels();
  }

  closePanels() {
    this.shopOpen = false;
    this.scoreOpen = false;
    this.settingsOpen = false;
    this.el.shop.classList.remove('open');
    this.el.score.classList.remove('open');
    this.el.settings.classList.remove('open');
  }

  buildPlayerPanel() {
    const p = this.match.player;
    const data = HERO_BY_ID[p.heroId];
    this.el.portrait.innerHTML = portraitSvg(p.heroId, { size: 108, className: 'hud-portrait' });
    this.el.name.textContent = data.name;
    this.el.name.style.color = heroColor(p.heroId);
    this.el.items.innerHTML = '';
    for (let i = 0; i < 6; i++) {
      const slot = document.createElement('div');
      slot.className = 'item-slot';
      const item = p.items[i];
      if (item) {
        slot.innerHTML = itemIcon(item, 23);
        slot.title = `${item.name}\n${statLine(item.stats)}`;
        slot.style.color = '#ffd166';
      } else {
        slot.innerHTML = '<span class="slot-empty">+</span>';
      }
      this.el.items.appendChild(slot);
    }
  }

  buildRoster() {
    const p = this.match.player;
    const allies = this.match.heroes.filter((h) => h.team === p.team);
    this.el.roster.innerHTML = allies.map((h) => `
      <div class="roster-row${h.isPlayer ? ' self' : ''}" data-hero="${h.id}">
        <div class="roster-portrait">${portraitSvg(h.heroId, { size: 46, className: 'tiny' })}</div>
        <div class="roster-info">
          <div class="roster-name"><span>${h.name}</span><span class="roster-lv">${h.level}</span></div>
          <div class="roster-hp"><div style="width:${Math.max(0, h.hp / h.maxHp) * 100}%"></div></div>
          <div class="roster-status">${h.alive ? (h.role || '').toUpperCase() : `RESPAWN ${Math.ceil(h.respawnTimer)}s`}</div>
        </div>
      </div>`).join('');
  }

  buildAbilities() {
    const p = this.match.player;
    const data = HERO_BY_ID[p.heroId];
    const wrap = this.q('#ability-slots');
    wrap.innerHTML = data.abilities.map((ab, i) => `
      <button class="ability-slot${ab.ultimate ? ' ultimate' : ''}" data-ability="${i}" title="${ab.name}">
        <span class="ab-icon">${abilityIcon(ab, 30)}</span>
        <span class="ab-cd" data-cd="${i}"></span>
        <span class="ab-cdtext" data-cdtext="${i}"></span>
        <span class="ab-rank" data-rank="${i}">1</span>
        <span class="ab-key">${ABILITY_KEYS[i]}</span>
        <span class="ab-mana" data-mana="${i}">${ab.mana}</span>
      </button>`).join('');
    wrap.querySelectorAll('[data-ability]').forEach((b) => b.addEventListener('click', () => {
      this.api.castAbility?.(Number(b.dataset.ability));
    }));
    this.syncAbilitySlots();
  }

  syncAbilitySlots() {
    if (!this.match) return;
    const p = this.match.player;
    const data = HERO_BY_ID[p.heroId];
    data.abilities.forEach((ab, i) => {
      const rank = abilityRankFor(p, i);
      const rankEl = this.q(`[data-rank="${i}"]`);
      if (rankEl) {
        rankEl.textContent = rank > 0 ? rank : 'LOCKED';
        rankEl.classList.toggle('locked', rank === 0);
      }
      const slot = this.q(`[data-ability="${i}"]`);
      if (slot) {
        slot.classList.toggle('locked', rank === 0);
        slot.title = `${ab.name} — ${ab.desc}\nCooldown ${ab.cooldown}s · Mana ${ab.mana}`;
      }
      const mana = this.q(`[data-mana="${i}"]`);
      if (mana) mana.textContent = ab.mana;
    });
  }

  toggleShop(force) {
    const next = force === undefined ? !this.shopOpen : !!force;
    this.shopOpen = next;
    this.scoreOpen = false;
    this.settingsOpen = false;
    this.el.shop.classList.toggle('open', next);
    this.el.score.classList.remove('open');
    this.el.settings.classList.remove('open');
    if (next) this.refreshShop();
  }

  toggleScore(force) {
    const next = force === undefined ? !this.scoreOpen : !!force;
    this.scoreOpen = next;
    this.shopOpen = false;
    this.settingsOpen = false;
    this.el.score.classList.toggle('open', next);
    this.el.shop.classList.remove('open');
    this.el.settings.classList.remove('open');
    if (next) this.renderScoreboard();
  }

  toggleSettings(force) {
    const next = force === undefined ? !this.settingsOpen : !!force;
    this.settingsOpen = next;
    if (next) {
      this.shopOpen = false;
      this.scoreOpen = false;
      this.el.shop.classList.remove('open');
      this.el.score.classList.remove('open');
    }
    this.el.settings.classList.toggle('open', next);
    this.syncSettings();
  }

  toggleAuto() {
    if (!this.match) return;
    this.match.setAutoAttack(!this.match.playerAutoAttack);
    this.syncSettings();
    this.toast(`Auto attack ${this.match.playerAutoAttack ? 'enabled' : 'disabled'}`);
  }

  toggleSound() {
    this.api.toggleSound?.();
    this.syncSettings();
  }

  syncSettings() {
    const sound = this.el.hud.querySelector('[data-action="sound"]');
    if (sound) {
      sound.textContent = this.api.soundOn?.() ? 'ON' : 'OFF';
      sound.classList.toggle('on', !!this.api.soundOn?.());
    }
    this.el.hud.querySelectorAll('[data-quality] button').forEach((b) => b.classList.toggle('on', b.dataset.quality === this.api.quality?.()));
    this.el.hud.querySelectorAll('[data-speed] button').forEach((b) => b.classList.toggle('on', Number(b.dataset.speed) === (this.match?.speed || 1)));
    const auto = this.el.auto;
    if (auto) {
      auto.classList.toggle('on', !!this.match?.playerAutoAttack);
      auto.querySelector('.key').textContent = this.match?.playerAutoAttack ? 'AUTO ON' : 'AUTO OFF';
    }
  }

  renderShop() {
    if (!this.match) return;
    const p = this.match.player;
    this.el.shopGold.textContent = Math.floor(p.gold);
    this.el.shopCats.innerHTML = ITEM_CATEGORIES.map((cat) => `
      <button class="cat${cat === this.shopCategory ? ' on' : ''}" data-cat="${cat}">${cat}</button>`).join('');
    const recommended = RECOMMENDED_ITEMS[p.cls] || [];
    const list = ITEMS.filter((it) => this.shopCategory === 'All' || it.category === this.shopCategory);
    this.el.shopGrid.innerHTML = list.map((item) => {
      const owned = p.items.some((own) => own.id === item.id);
      const uniqueBlocked = item.unique && p.items.some((own) => own.unique === item.unique);
      const afford = p.gold >= item.cost;
      const rec = recommended.includes(item.id) ? '<span class="rec">REC</span>' : '';
      return `<button class="shop-card${afford ? '' : ' poor'}${owned ? ' owned' : ''}${uniqueBlocked ? ' blocked' : ''}" data-item="${item.id}">
        <div class="shop-icon" style="color:${afford ? '#ffd166' : '#697485'}">${itemIcon(item, 30)}</div>
        <div class="shop-card-main">
          <div class="shop-name">${item.name}${rec}</div>
          <div class="shop-stats">${statLine(item.stats)}</div>
          <div class="shop-desc">${item.desc}</div>
        </div>
        <div class="shop-cost${afford ? '' : ' poor'}">${item.cost}</div>
      </button>`;
    }).join('');
    this.el.shopOwned.innerHTML = p.items.length ? p.items.map((item, idx) => `
      <button class="owned-card" data-sell="${idx}" title="Sell for ${Math.floor(item.cost * 0.6)}">
        <span class="owned-icon">${itemIcon(item, 22)}</span>
        <span class="owned-name">${item.name}</span>
        <span class="owned-sell">+${Math.floor(item.cost * 0.6)}</span>
      </button>`).join('') : '<div class="empty-owned">No equipment yet.</div>';
    const fountain = FOUNTAINS[p.team];
    const near = Math.hypot(p.pos.x - fountain.x, p.pos.z - fountain.z) <= 20;
    this.el.shop.querySelector('#shop-note').textContent = near
      ? 'At the fountain — purchases enabled.'
      : 'Return to your fountain to purchase.';
    this.el.shop.querySelector('#shop-note').classList.toggle('active', near);
    this.buildPlayerPanel();
  }

  refreshShop() {
    if (!this.match) return;
    if (this.shopOpen) this.renderShop();
    else this.buildPlayerPanel();
  }

  renderScoreboard() {
    if (!this.match) return;
    const renderTeam = (team) => {
      const heroes = this.match.heroes.filter((h) => h.team === team).sort((a, b) => b.kills - a.kills);
      return `<div class="sb-team ${team}">
        <div class="sb-team-head">${team === 'blue' ? 'AEGIS VANGUARD' : 'CRIMSON PACT'}<span>${this.match.score[team]} kills</span></div>
        <div class="sb-row head"><span>Hero</span><span>Lv</span><span>K</span><span>D</span><span>A</span><span>CS</span><span>Gold</span><span>DMG</span></div>
        ${heroes.map((h) => `<div class="sb-row${h.isPlayer ? ' self' : ''}">
          <span class="sb-hero"><span class="sb-portrait">${portraitSvg(h.heroId, { size: 28, className: 'micro' })}</span><b>${h.name}</b></span>
          <span>${h.level}</span><span>${h.kills}</span><span>${h.deaths}</span><span>${h.assists}</span>
          <span>${h.cs}</span><span>${Math.round(h.goldEarned)}</span><span>${Math.round(h.heroDamage)}</span>
        </div>`).join('')}
      </div>`;
    };
    this.el.scoreBody.innerHTML = renderTeam('blue') + renderTeam('red');
  }

  update(dt) {
    if (!this.match) return;
    const m = this.match;
    const p = m.player;
    this.el.time.textContent = formatTime(m.time);
    this.el.phase.textContent = m.phase === 'ended' ? 'ENDED' : `WAVE ${m.wave}`;
    this.el.scoreBlue.textContent = m.score.blue;
    this.el.scoreRed.textContent = m.score.red;
    const hpPct = clamp(p.hp / p.maxHp, 0, 1);
    const mpPct = clamp(p.mana / p.maxMana, 0, 1);
    this.el.hpFill.style.width = `${hpPct * 100}%`;
    this.el.hpText.textContent = `${Math.ceil(p.hp)} / ${Math.ceil(p.maxHp)}`;
    this.el.mpFill.style.width = `${mpPct * 100}%`;
    this.el.mpText.textContent = `${Math.ceil(p.mana)} / ${Math.ceil(p.maxMana)}`;
    const need = 110 + (p.level - 1) * 68;
    this.el.xpFill.style.width = `${clamp(p.xp / need, 0, 1) * 100}%`;
    this.el.level.textContent = p.level;
    this.el.gold.textContent = Math.floor(p.gold);
    this.el.kda.textContent = `${p.kills} / ${p.deaths} / ${p.assists}`;
    this.el.cs.textContent = `${p.cs} CS`;
    this.el.lowHp.classList.toggle('on', p.alive && hpPct < 0.25);
    this.updateTowerWarning(p);
    this.updateAbilities(p);
    this.updateDeath(p);
    this.updateChannel(dt, p);

    this.announceTimer = Math.max(0, this.announceTimer - dt);
    if (this.announceTimer <= 0 && this.announceQueue.length) {
      const next = this.announceQueue.shift();
      this.showAnnounce(next);
    } else if (this.announceTimer <= 0) {
      this.el.announce.classList.remove('show');
    }

    this.refreshTimer -= dt;
    if (this.refreshTimer <= 0) {
      this.refreshTimer = 0.35;
      this.updateRoster();
      this.updateObjectives();
      this.updateBuffs(p);
      if (this.scoreOpen) this.renderScoreboard();
    }
    this.minimapTimer -= dt;
    if (this.minimapTimer <= 0) {
      this.minimapTimer = 0.1;
      this.updateMinimap();
    }
  }

  updateAbilities(p) {
    const data = HERO_BY_ID[p.heroId];
    data.abilities.forEach((ab, i) => {
      const cd = p.cooldowns[i] || 0;
      const cdEl = this.q(`[data-cd="${i}"]`);
      const txt = this.q(`[data-cdtext="${i}"]`);
      const slot = this.q(`[data-ability="${i}"]`);
      if (!cdEl) return;
      const rank = abilityRankFor(p, i);
      const locked = rank === 0;
      cdEl.style.background = cd > 0 ? `conic-gradient(rgba(4,8,14,.82) ${Math.min(100, cd / ab.cooldown * 100)}%, transparent 0)` : 'transparent';
      txt.textContent = cd > 0.05 ? (cd >= 1 ? Math.ceil(cd) : cd.toFixed(1)) : '';
      if (slot) {
        slot.classList.toggle('no-mana', !locked && p.mana < ab.mana);
        slot.classList.toggle('dead', !p.alive);
      }
    });
  }

  updateTowerWarning(p) {
    const tower = p.alive
      ? this.match.towers.find((t) => t.alive && t.team !== p.team && t.targetId === p.id)
      : null;
    this.el.towerWarning.classList.toggle('on', !!tower);
    if (!tower) return;
    const d = Math.hypot(p.pos.x - tower.pos.x, p.pos.z - tower.pos.z);
    this.el.towerWarningText.textContent = d <= tower.range ? 'ENEMY TOWER LOCK' : 'LEAVE TOWER RANGE';
  }

  updateDeath(p) {
    const dead = !p.alive;
    this.el.death.classList.toggle('on', dead);
    if (dead) this.el.deathText.textContent = Math.max(0, Math.ceil(p.respawnTimer));
    if (this.lastDeath && p.alive) this.lastDeath = false;
  }

  showChannel(label, duration) {
    this.channelDuration = duration;
    this.channelElapsed = 0;
    this.el.channelLabel.textContent = label;
    this.el.channel.classList.add('on');
    this.el.channelFill.style.width = '0%';
  }

  hideChannel() {
    this.channelDuration = 0;
    this.el.channel.classList.remove('on');
  }

  updateChannel(dt, p) {
    if (!this.channelDuration) return;
    this.channelElapsed += dt;
    const k = clamp(this.channelElapsed / this.channelDuration, 0, 1);
    this.el.channelFill.style.width = `${k * 100}%`;
    if (p.recallTimer <= 0) this.hideChannel();
  }

  updateRoster() {
    if (!this.match) return;
    const p = this.match.player;
    const allies = this.match.heroes.filter((h) => h.team === p.team);
    for (const h of allies) {
      const row = this.el.roster.querySelector(`[data-hero="${h.id}"]`);
      if (!row) continue;
      row.classList.toggle('dead', !h.alive);
      const hp = row.querySelector('.roster-hp > div');
      if (hp) hp.style.width = `${Math.max(0, h.hp / h.maxHp) * 100}%`;
      const lv = row.querySelector('.roster-lv');
      if (lv) lv.textContent = h.level;
      const status = row.querySelector('.roster-status');
      if (status) status.textContent = h.alive ? (h.role || '').toUpperCase() : `RESPAWN ${Math.ceil(h.respawnTimer)}s`;
    }
    const items = this.el.items.querySelectorAll('.item-slot');
    items.forEach((slot, i) => {
      const item = p.items[i];
      if (item && slot.dataset.id !== item.id) {
        slot.dataset.id = item.id;
        slot.innerHTML = itemIcon(item, 23);
        slot.title = `${item.name}\n${statLine(item.stats)}`;
        slot.style.color = '#ffd166';
      } else if (!item && slot.dataset.id) {
        slot.dataset.id = '';
        slot.innerHTML = '<span class="slot-empty">+</span>';
        slot.style.color = '';
      }
    });
  }

  updateObjectives() {
    const m = this.match;
    const towers = (team) => m.towers.filter((t) => t.team === team && t.alive).length;
    const core = (team) => m.cores.find((c) => c.team === team);
    const boss = m.monsters.filter((x) => x.isBoss);
    const bossAlive = boss.filter((x) => x.alive).length;
    this.el.objectives.innerHTML = `
      <div class="obj"><span class="obj-dot blue"></span>Towers <b>${towers('blue')}</b></div>
      <div class="obj"><span class="obj-dot red"></span>Towers <b>${towers('red')}</b></div>
      <div class="obj"><span class="obj-dot gold"></span>River <b>${bossAlive}/2</b></div>
      <div class="obj core"><span class="obj-dot blue"></span>${Math.ceil(core('blue').hp)} <span class="sep">|</span> <span class="obj-dot red"></span>${Math.ceil(core('red').hp)}</div>`;
  }

  updateBuffs(p) {
    const now = this.match.time;
    const active = p.buffs.filter((b) => b.until > now);
    if (!active.length) {
      this.el.buffs.innerHTML = '';
      return;
    }
    this.el.buffs.innerHTML = active.map((b) => {
      const info = BUFF_INFO[b.id];
      const name = info?.name || b.name || b.id;
      const color = info?.color ? `#${info.color.toString(16).padStart(6, '0')}` : '#ffd166';
      const left = Math.ceil(b.until - now);
      return `<span class="buff-chip" style="--buff:${color}" title="${name}">${name}<i>${left}s</i></span>`;
    }).join('');
  }

  announce(text, sub = '', kind = '') {
    if (!text) return;
    const item = { text, sub, kind };
    if (this.countdownActive || this.announceTimer > 0) {
      this.announceQueue.push(item);
      if (this.announceQueue.length > 3) this.announceQueue.shift();
    } else {
      this.showAnnounce(item);
    }
  }

  showAnnounce({ text, sub, kind }) {
    this.el.announce.className = `announce show ${kind || ''}`;
    this.el.announce.innerHTML = `<div class="announce-main">${text}</div>${sub ? `<div class="announce-sub">${sub}</div>` : ''}`;
    this.announceTimer = kind === 'start' ? 2.8 : 2.1;
  }

  killFeed(e) {
    const row = document.createElement('div');
    row.className = 'kf-row';
    const victim = e.victim?.structure
      ? `<span class="kf-structure">${e.victim.name}</span>`
      : `<span class="kf-hero ${e.victim.team}">${e.victim.name}</span>`;
    const killer = e.killer
      ? `<span class="kf-hero ${e.killer.team}">${e.killer.name}</span>`
      : '<span class="kf-creep">The Rift</span>';
    const assists = e.assists?.length
      ? `<span class="kf-assists">+${e.assists.map((a) => a.name).join(', ')}</span>` : '';
    row.innerHTML = `${killer}<span class="kf-sword">${uiIcon('sword', 14)}</span>${victim}${assists}`;
    this.el.killfeed.prepend(row);
    while (this.el.killfeed.children.length > 5) this.el.killfeed.lastElementChild.remove();
    setTimeout(() => row.classList.add('fade'), 5200);
    setTimeout(() => row.remove(), 6200);
  }

  toast(text, kind = '') {
    const el = document.createElement('div');
    el.className = `toast ${kind}`;
    el.textContent = text;
    this.el.toast.appendChild(el);
    setTimeout(() => el.classList.add('show'), 10);
    setTimeout(() => el.classList.remove('show'), 2200);
    setTimeout(() => el.remove(), 2600);
  }

  updateMinimap() {
    const m = this.match;
    const ctx = this.mmCtx;
    const w = this.el.minimap.width;
    const h = this.el.minimap.height;
    const pad = 10;
    const sx = (x) => pad + (x - MAP_BOUNDS.minX) / (MAP_BOUNDS.maxX - MAP_BOUNDS.minX) * (w - pad * 2);
    const sy = (z) => pad + (z - MAP_BOUNDS.minZ) / (MAP_BOUNDS.maxZ - MAP_BOUNDS.minZ) * (h - pad * 2);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(5,13,18,.86)';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(22,54,44,.8)';
    ctx.fillRect(pad, pad, w - pad * 2, h - pad * 2);
    ctx.fillStyle = 'rgba(28,96,116,.34)';
    ctx.fillRect(sx(-11), sy(-84), sx(11) - sx(-11), sy(84) - sy(-84));
    ctx.strokeStyle = 'rgba(198,178,124,.32)';
    ctx.lineWidth = 3;
    for (const lane of Object.values(LANES)) {
      ctx.beginPath();
      lane.path.forEach(([x, z], i) => { if (i) ctx.lineTo(sx(x), sy(z)); else ctx.moveTo(sx(x), sy(z)); });
      ctx.stroke();
    }
    for (const tower of m.towers) {
      if (!tower.alive) continue;
      ctx.fillStyle = tower.team === 'blue' ? '#4fc3ff' : '#ff5d6c';
      ctx.fillRect(sx(tower.pos.x) - 2.5, sy(tower.pos.z) - 2.5, 5, 5);
    }
    for (const core of m.cores) {
      if (!core.alive) continue;
      ctx.fillStyle = core.team === 'blue' ? '#4fc3ff' : '#ff5d6c';
      ctx.beginPath();
      ctx.arc(sx(core.pos.x), sy(core.pos.z), 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.5)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    for (const monster of m.monsters) {
      if (!monster.alive) continue;
      ctx.fillStyle = monster.isBoss ? '#ffd166' : 'rgba(180,220,190,.55)';
      ctx.beginPath();
      ctx.arc(sx(monster.pos.x), sy(monster.pos.z), monster.isBoss ? 3.4 : 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const minion of m.minions) {
      if (!minion.alive) continue;
      ctx.fillStyle = minion.team === 'blue' ? 'rgba(79,195,255,.42)' : 'rgba(255,93,108,.42)';
      ctx.fillRect(sx(minion.pos.x) - 1, sy(minion.pos.z) - 1, 2, 2);
    }
    for (const hero of m.heroes) {
      if (!hero.alive) continue;
      if (hero.team !== m.player.team && !m.isHeroVisibleTo(hero, m.player.team)) continue;
      const color = hero.team === 'blue' ? '#4fc3ff' : '#ff5d6c';
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(sx(hero.pos.x), sy(hero.pos.z), hero.isPlayer ? 5.2 : 3.8, 0, Math.PI * 2);
      ctx.fill();
      if (hero.isPlayer) {
        ctx.strokeStyle = '#fff3c4';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
  }

  renderResult(data) {
    this.hide();
  }
}
