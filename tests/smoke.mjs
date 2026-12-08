import { createServer } from 'vite';
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import path from 'node:path';

const CHROME = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
].find((p) => fs.existsSync(p));

if (!CHROME) {
  console.error('No Chrome or Edge executable found.');
  process.exit(1);
}

const outDir = path.join(process.env.TEMP || '.', 'opencode', 'mlbb-shots');
fs.mkdirSync(outDir, { recursive: true });

const server = await createServer({
  server: { host: '127.0.0.1', port: 5191, strictPort: true },
  logLevel: 'error',
});
await server.listen();

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--disable-setuid-sandbox', '--enable-unsafe-swiftshader', '--window-size=1440,900'],
});

const errors = [];
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(`console: ${msg.text()}`);
});

let failed = false;
try {
  await page.goto('http://127.0.0.1:5191/', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForSelector('#menu.active', { timeout: 20000 });
  const modelsReady = await page.waitForFunction(
    () => window.game?.world?.heroModels?.size === 5,
    { timeout: 20000 },
  ).then(() => true).catch(() => false);
  if (!modelsReady) throw new Error('Hero model pack did not load (expected 5 templates).');
  await new Promise((r) => setTimeout(r, 1200));

  const modelStats = await page.evaluate(() => {
    return window.game.world.showcaseRigs.filter((rig) => rig.sharedModel).map((rig) => {
      rig.group.updateWorldMatrix(true, true);
      const bounds = { minY: Infinity, maxY: -Infinity, meshes: 0 };
      rig.modelRoot.traverse((o) => {
        if (!o.isMesh) return;
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        const b = o.geometry.boundingBox;
        const e = o.matrixWorld.elements;
        bounds.meshes += 1;
        for (let i = 0; i < 8; i++) {
          const x = i & 1 ? b.max.x : b.min.x;
          const y = i & 2 ? b.max.y : b.min.y;
          const z = i & 4 ? b.max.z : b.min.z;
          const wy = e[1] * x + e[5] * y + e[9] * z + e[13];
          bounds.minY = Math.min(bounds.minY, wy); bounds.maxY = Math.max(bounds.maxY, wy);
        }
      });
      return {
        heroId: rig.hero.heroId,
        minY: Number(bounds.minY.toFixed(2)),
        height: Number((bounds.maxY - bounds.minY).toFixed(2)),
        meshes: bounds.meshes,
      };
    });
  });

  const layout = await page.evaluate(() => {
    const box = (sel) => {
      const e = document.querySelector(sel);
      if (!e) return null;
      const r = e.getBoundingClientRect();
      return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right), bottom: Math.round(r.bottom), scrollW: e.scrollWidth, clientW: e.clientWidth, scrollH: e.scrollHeight, clientH: e.clientHeight };
    };
    const roster = box('.roster-panel');
    const showcase = box('.hero-showcase');
    const launch = box('.launch-panel');
    return {
      viewport: { w: innerWidth, h: innerHeight, scrollW: document.documentElement.scrollWidth, scrollH: document.documentElement.scrollHeight },
      roster, showcase, launch,
      overlapRosterShowcase: roster.right > showcase.x,
      overlapShowcaseLaunch: showcase.right > launch.x,
      heroCards: document.querySelectorAll('.hero-card').length,
      bootError: !!document.querySelector('.boot-error'),
      gridScroll: box('.hero-grid'),
    };
  });
  await page.click('[data-hero="kael"]');
  await new Promise((r) => setTimeout(r, 250));
  const selection = await page.evaluate(() => ({
    selected: window.game.ui.selectedHero,
    title: document.querySelector('.showcase-copy h1')?.textContent,
    check: document.querySelectorAll('.hero-card.selected').length,
  }));
  await page.screenshot({ path: path.join(outDir, 'menu.png') });

  await page.click('#start-match');
  await page.waitForFunction(() => window.game?.match?.phase === 'playing', { timeout: 20000 });
  await page.waitForSelector('.hud.active', { timeout: 10000 });
  const countdownShown = await page.waitForSelector('#start-countdown.on', { timeout: 5000 }).then(() => true).catch(() => false);
  await new Promise((r) => setTimeout(r, 500));
  const countdownLayout = await page.evaluate(() => {
    const el = document.querySelector('.sc-inner');
    const r = el.getBoundingClientRect();
    return {
      x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height),
      fits: r.top >= 0 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight,
      number: document.querySelector('#sc-number')?.textContent,
      team: document.querySelector('#sc-team')?.textContent,
    };
  });
  await page.screenshot({ path: path.join(outDir, 'countdown.png') });
  await page.waitForFunction(() => window.game && !window.game.deploying, { timeout: 10000 });
  await new Promise((r) => setTimeout(r, 350));

  await page.keyboard.down('KeyD');
  await new Promise((r) => setTimeout(r, 500));
  await page.keyboard.up('KeyD');
  await page.keyboard.press('Digit1');
  await page.keyboard.press('Digit2');
  await new Promise((r) => setTimeout(r, 1200));

  const state = await page.evaluate(() => {
    const g = window.game;
    return {
      hero: g.match.player.heroId,
      phase: g.match.phase,
      time: Number(g.match.time.toFixed(2)),
      heroes: g.match.heroes.length,
      towers: g.match.towers.length,
      cores: g.match.cores.length,
      minions: g.match.minions.length,
      heroRigs: g.world.heroRigs.size,
      minionRigs: g.world.minionRigs.size,
      modelTemplates: g.world.heroModels?.size || 0,
      modelHeroRigs: [...g.world.heroRigs.values()].filter((rig) => rig.sharedModel).length,
      showcaseModelRigs: g.world.showcaseRigs.filter((rig) => rig.sharedModel).length,
      drawCalls: g.world.renderer.info.render.calls,
      hud: document.querySelector('.hud')?.classList.contains('active'),
    };
  });

  state.countdownShown = countdownShown;
  state.countdownLayout = countdownLayout;
  state.towerWarning = await page.evaluate(() => {
    const g = window.game;
    const m = g.match;
    const hud = g.ui.hud;
    const tower = m.towers.find((t) => t.alive && t.team !== m.player.team);
    if (!tower) return null;
    const previous = tower.targetId;
    tower.targetId = m.player.id;
    hud.update(1 / 60);
    const on = document.querySelector('#tower-warning')?.classList.contains('on');
    const text = document.querySelector('#tower-warning-text')?.textContent;
    tower.targetId = previous;
    hud.update(1 / 60);
    const offAfter = !document.querySelector('#tower-warning')?.classList.contains('on');
    return { on: !!on, text, offAfter };
  });

  if (process.env.SMOKE_LONG) {
    state.long = await page.evaluate(() => {
      const g = window.game;
      const m = g.match;
      for (let i = 0; i < 1600 && m.phase === 'playing'; i++) m.update(0.05);
      return {
        time: Number(m.time.toFixed(1)), phase: m.phase, wave: m.wave,
        minions: m.minions.filter((x) => x.alive).length,
        kills: { ...m.score }, structures: { ...m.structuresLost },
        projectiles: m.projectiles.length, effects: g.world.effects.effects.length,
        playerAlive: m.player.alive, playerLevel: m.player.level,
      };
    });
    await new Promise((r) => setTimeout(r, 1200));
    await page.screenshot({ path: path.join(outDir, 'battle.png') });
  }

  await page.screenshot({ path: path.join(outDir, 'hud.png') });

  await page.keyboard.press('KeyP');
  await new Promise((r) => setTimeout(r, 500));
  await page.screenshot({ path: path.join(outDir, 'shop.png') });
  await page.keyboard.press('Escape');

  await page.keyboard.press('Tab');
  await new Promise((r) => setTimeout(r, 400));
  await page.screenshot({ path: path.join(outDir, 'scoreboard.png') });
  await page.keyboard.press('Escape');

  await page.evaluate(() => {
    const g = window.game;
    g.match.player.hp = g.match.player.maxHp;
    g.match.finish('blue', 'nexus');
  });
  await page.waitForSelector('#result-screen.active', { timeout: 8000 });
  await new Promise((r) => setTimeout(r, 500));
  await page.screenshot({ path: path.join(outDir, 'result.png') });

  console.log(JSON.stringify({ layout, selection, modelStats, state, errors, screenshots: outDir }, null, 2));
} catch (err) {
  failed = true;
  console.error('SMOKE FAILED:', err);
  console.error('Errors:', errors);
  try { await page.screenshot({ path: path.join(outDir, 'failure.png') }); } catch { /* ignore */ }
} finally {
  await browser.close();
  await server.close();
}

if (errors.length || failed) process.exit(1);
