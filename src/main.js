import './ui/styles.css';
import { Game } from './Game.js';

window.addEventListener('error', (e) => {
  console.error('[Valoria] runtime error:', e.error || e.message);
});

const boot = () => {
  try {
    window.game = new Game();
    const splash = document.getElementById('loading-screen');
    if (splash) {
      splash.classList.add('done');
      setTimeout(() => splash.remove(), 500);
    }
  } catch (err) {
    console.error('[Valoria] failed to boot:', err);
    const app = document.getElementById('app');
    if (app) {
      app.insertAdjacentHTML('beforeend', `<div class="boot-error"><h1>THE RIFT DID NOT OPEN</h1><p>${String(err.message || err)}</p><p>Check the browser console for details.</p></div>`);
    }
  }
};

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
