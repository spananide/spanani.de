import { FLAGS, LIKE, CONTINENTS } from './data.js';
import * as engine from './engine.js';
import { STR, makeT, contName, flagName } from './i18n.js';
import * as store from './store.js';
import { render as renderQuiz } from './quiz.js';
import { render as renderLearn } from './learn.js';
import { render as renderWall } from './wall.js';

function escapeHtml(s) {
  if (typeof s !== 'string') return '';
  return s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function formatHash(route, params = {}) {
  if (route === 'home') return '#/';
  if (route === 'quiz') {
    const mode = params.mode || 'level';
    const level = params.level || 'starter';
    let base = '#/quiz';
    if (mode === 'daily') {
      base = params.practice ? '#/quiz/daily/practice' : '#/quiz/daily';
    } else if (mode === 'level') {
      base = `#/quiz/${level}`;
    } else {
      base = `#/quiz/${mode}/${level}`;
    }
    if (params.continent) {
      base += `?continent=${encodeURIComponent(params.continent)}`;
    }
    return base;
  }
  if (route === 'learn') {
    return params.continent ? `#/learn/${encodeURIComponent(params.continent)}` : `#/learn`;
  }
  if (route === 'wall') {
    return '#/wall';
  }
  return '#/';
}

function parseHash(hashStr) {
  const raw = hashStr.replace(/^#\/?/, '');
  if (!raw || raw === 'home') return { route: 'home', params: {} };

  const [pathPart, queryPart] = raw.split('?');
  const segments = pathPart.split('/').filter(Boolean);
  const searchParams = new URLSearchParams(queryPart || '');
  const params = Object.fromEntries(searchParams.entries());

  if (segments[0] === 'quiz') {
    if (segments[1] === 'daily') {
      params.mode = 'daily';
      params.level = 'medium';
      if (segments[2] === 'practice') {
        params.practice = true;
      }
    } else if (['streak', 'timed', 'reverse'].includes(segments[1])) {
      params.mode = segments[1];
      params.level = segments[2] || 'medium';
    } else if (segments[1]) {
      params.mode = 'level';
      params.level = segments[1];
    } else {
      params.mode = params.mode || 'level';
      params.level = params.level || 'starter';
    }
    return { route: 'quiz', params };
  }

  if (segments[0] === 'learn') {
    if (segments[1]) {
      params.continent = decodeURIComponent(segments[1]);
    }
    return { route: 'learn', params };
  }

  if (segments[0] === 'wall') {
    return { route: 'wall', params };
  }

  return { route: 'home', params: {} };
}

function go(route, params = {}) {
  const target = formatHash(route, params);
  if (location.hash === target) {
    navigate();
  } else {
    location.hash = target;
  }
}

function getCtx() {
  const t = makeT(store.state.lang);
  return {
    t,
    lang: store.state.lang,
    store,
    go,
    img: (code, alt = '') => `<img src="/flags/svg/${encodeURIComponent(code)}.svg" alt="${escapeHtml(alt)}" class="flag-img" loading="lazy" />`,
    FLAGS,
    engine: { ...engine, LIKE, CONTINENTS },
  };
}

let lastLearnedCount = null;

function renderHomeScreen(root, ctx) {
  const t = ctx.t;
  const lang = ctx.lang;
  const learnedCount = store.learned();
  const totalFlags = FLAGS.length;
  const shouldSpring = lastLearnedCount !== null && lastLearnedCount !== learnedCount;
  lastLearnedCount = learnedCount;

  const todayISO = new Date().toISOString().slice(0, 10);
  const isDoneToday = Boolean(store.state.daily && store.state.daily.date === todayISO);

  const levelKeys = ['starter', 'easy', 'medium', 'hard', 'impossible'];

  const heroCandidates = ctx.FLAGS.filter(f => f.t >= 1 && f.t <= 3);
  const heroPool = heroCandidates.slice();
  const heroFlags = [];
  for (let i = 0; i < 6 && heroPool.length > 0; i++) {
    const idx = Math.floor(Math.random() * heroPool.length);
    heroFlags.push(heroPool[idx]);
    heroPool.splice(idx, 1);
  }

  let activePicker = null;

  root.innerHTML = `
    <div class="home-screen">
      <section class="poster-field">
        <header class="home-header">
          <a class="site-home-link" href="/" aria-label="spanani ${t('home')}">
            <svg width="24" height="24" viewBox="0 0 32 32" aria-hidden="true"><g transform="translate(3.4,3.7) scale(0.065)"><path fill="currentColor" fill-rule="evenodd" d="M 1 85.550 L 1 170.099 45.414 214.800 C 69.842 239.385, 90.098 259.768, 90.427 260.096 C 90.756 260.424, 81.124 270.774, 69.022 283.096 L 47.018 305.500 47.009 280.992 L 47 256.484 24 233.500 L 1 210.516 1 294.758 L 1 379 19.307 379 L 37.614 379 151.751 264.689 L 265.888 150.377 301.150 185.650 C 320.544 205.049, 336.206 221.134, 335.956 221.392 C 326.956 230.678, 284.700 273.491, 245.042 313.506 C 216.694 342.109, 190.474 368.659, 186.775 372.506 L 180.050 379.500 267.275 379.273 C 315.249 379.148, 362.038 379.035, 371.250 379.023 L 388 379 388 293.837 L 388 208.674 343.422 163.821 C 318.904 139.152, 298.992 118.563, 299.172 118.068 C 299.585 116.936, 340.785 75, 341.485 75 C 341.768 75, 342 85.628, 342 98.618 L 342 122.236 364.154 144.868 C 376.339 157.316, 386.689 167.650, 387.154 167.833 C 387.619 168.017, 388 130.554, 388 84.583 L 388 1 317.242 1 L 246.484 1 223.500 24 L 200.516 47 252.770 47 L 305.025 47 214.262 137.469 L 123.500 227.937 88.250 192.724 C 68.862 173.357, 53 157.237, 53 156.902 C 53 156.567, 86.862 122.187, 128.250 80.501 C 169.637 38.816, 204.088 3.875, 204.807 2.855 C 206.077 1.052, 203.240 1, 103.557 1 L 1 1 1 85.550 M 47.005 72.750 L 47.010 98.500 64.518 81 C 74.148 71.375, 85.430 59.788, 89.589 55.250 L 97.151 47 72.075 47 L 47 47 47.005 72.750 M 156.027 91.750 C 149.844 98.213, 132.798 115.538, 118.148 130.252 L 91.511 157.003 107.525 173.018 L 123.540 189.032 177.520 134.966 C 207.209 105.229, 231.687 80.697, 231.917 80.450 C 232.146 80.202, 217.694 80, 199.802 80 L 167.270 80 156.027 91.750 M 210.855 244.332 L 157.210 298.500 188.855 298.791 L 220.500 299.081 258.680 260.291 L 296.859 221.500 281.191 205.750 C 272.574 197.088, 265.293 190.037, 265.012 190.082 C 264.730 190.127, 240.360 214.539, 210.855 244.332 M 337.500 284.478 C 335.850 286.259, 324.379 297.905, 312.008 310.358 L 289.517 333 315.758 333 L 342 333 342 307 C 342 292.700, 341.663 281.054, 341.250 281.120 C 340.837 281.186, 339.150 282.697, 337.500 284.478 M 100.242 355.258 C 87.459 368.050, 77 378.737, 76.999 379.008 C 76.999 379.279, 91.511 379.383, 109.249 379.240 L 141.500 378.980 164.500 355.487 L 187.500 331.994 155.492 331.997 L 123.484 332 100.242 355.258" /></g></svg>
            <span>spanani</span>
          </a>
          <div class="home-controls">
            <div class="lang-toggle" role="group" aria-label="${t('language')}">
              <button class="top-link lang-btn ${lang === 'en' ? 'active' : ''}" id="lang-en" type="button" aria-pressed="${lang === 'en'}">EN</button>
              <button class="top-link lang-btn ${lang === 'de' ? 'active' : ''}" id="lang-de" type="button" aria-pressed="${lang === 'de'}">DE</button>
            </div>
            <button class="top-link btn-sound" id="btn-sound" type="button" aria-pressed="${Boolean(store.state.sound)}">
              ${store.state.sound ? t('sound_on') : t('sound_off')}
            </button>
          </div>
        </header>
        <h1 class="poster-title" id="home-title">${t('app_title')}</h1>
      </section>

      <div class="hero-strip" aria-hidden="true">
        ${heroFlags.map(f => `
          <div class="hero-thumb">
            <img src="/flags/svg/${encodeURIComponent(f.c)}.svg" alt="" class="hero-img" loading="lazy" />
          </div>
        `).join('')}
      </div>

      <section class="progress-sec" aria-label="${learnedCount} ${t('home_progress_of', { total: totalFlags })}">
        <span class="progress-number${shouldSpring ? ' num-spring' : ''}" id="home-learned-count">${learnedCount}</span>
        <p class="progress-sentence">${t('home_progress_of', { total: totalFlags })}</p>
      </section>

      <nav class="bands" aria-label="${t('levels')}">
        <button class="band-btn band-daily" id="daily-btn" type="button">
          <span class="band-main">
            <span class="band-name">${t('daily_title')}</span>
            <span class="band-desc">${isDoneToday ? t('daily_practice') : t('daily_desc')}</span>
          </span>
          <span class="band-state">
            ${isDoneToday ? t('daily_done', { correct: store.state.daily.correct, total: store.state.daily.total }) : t('daily_play')}
          </span>
        </button>

        ${levelKeys.map(lvl => {
          const run = store.state.runs[lvl];
          let statText = t('new_badge');
          if (run && run.total > 0) {
            const pct = Math.round((run.correct / run.total) * 100);
            const stars = pct >= 90 ? '★★★' : pct >= 70 ? '★★' : pct >= 50 ? '★' : '';
            statText = stars ? `${stars} ${pct}%` : `${pct}%`;
          }
          return `
            <button class="band-btn level-tile level-tile-${lvl}" data-level="${lvl}" type="button">
              <span class="band-main">
                <span class="band-name level-tile-name">${t('level_' + lvl)}</span>
                <span class="band-desc level-tile-desc">${t('level_' + lvl + '_desc')}</span>
              </span>
              <span class="band-state level-tile-stat ${run && run.total > 0 ? '' : 'stat-new'}">${statText}</span>
            </button>
          `;
        }).join('')}
      </nav>

      <section class="modes-section" role="region" aria-label="${t('game_modes')}">
        <div class="mode-row">
          <button class="mode-btn" data-mode="learn" type="button">${t('mode_learn')}</button>
          <button class="mode-btn" data-mode="wall" type="button">${t('mode_wall')}</button>
          <button class="mode-btn" data-mode="reverse" type="button">${t('mode_reverse')}</button>
          <button class="mode-btn" data-mode="streak" type="button">${t('mode_streak')}</button>
          <button class="mode-btn" data-mode="timed" type="button">${t('mode_timed')}</button>
        </div>
        <div class="inline-picker" id="inline-picker" style="display: none;">
          <span class="inline-picker-title">${t('pick_level')}</span>
          <div class="inline-chips" id="inline-chips"></div>
        </div>
      </section>

      <footer class="home-footer">
        <div class="home-footer-links">
          <a href="/">${'spanani'}</a>
          <a href="/impressum/">${t('impressum')}</a>
          <a href="/datenschutz/">${t('datenschutz')}</a>
          <button class="footer-link btn-reset" id="btn-reset" type="button">${t('reset_progress')}</button>
        </div>
      </footer>
    </div>
  `;

  // Attach event listeners
  const langEnBtn = root.querySelector('#lang-en');
  const langDeBtn = root.querySelector('#lang-de');
  langEnBtn?.addEventListener('click', () => {
    if (store.state.lang !== 'en') {
      store.state.lang = 'en';
      store.save();
      navigate();
    }
  });
  langDeBtn?.addEventListener('click', () => {
    if (store.state.lang !== 'de') {
      store.state.lang = 'de';
      store.save();
      navigate();
    }
  });

  const soundBtn = root.querySelector('#btn-sound');
  soundBtn?.addEventListener('click', () => {
    store.state.sound = !store.state.sound;
    store.save();
    if (soundBtn) {
      soundBtn.textContent = store.state.sound ? t('sound_on') : t('sound_off');
      soundBtn.setAttribute('aria-pressed', String(Boolean(store.state.sound)));
    }
  });

  const dailyBtn = root.querySelector('#daily-btn');
  dailyBtn?.addEventListener('click', () => {
    if (isDoneToday) {
      ctx.go('quiz', { mode: 'daily', level: 'medium', practice: true });
    } else {
      ctx.go('quiz', { mode: 'daily', level: 'medium' });
    }
  });

  const levelBtns = root.querySelectorAll('.level-tile');
  levelBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const lvl = btn.getAttribute('data-level');
      ctx.go('quiz', { mode: 'level', level: lvl });
    });
  });

  const pickerEl = root.querySelector('#inline-picker');
  const chipsEl = root.querySelector('#inline-chips');
  const modeBtns = root.querySelectorAll('.mode-btn');

  function updatePicker(mode) {
    if (activePicker === mode) {
      activePicker = null;
      if (pickerEl) pickerEl.style.display = 'none';
      modeBtns.forEach(b => b.classList.remove('active'));
      return;
    }

    activePicker = mode;
    modeBtns.forEach(b => {
      if (b.getAttribute('data-mode') === mode) {
        b.classList.add('active');
      } else {
        b.classList.remove('active');
      }
    });

    if (!pickerEl || !chipsEl) return;
    pickerEl.style.display = 'flex';

    let chips = [];
    if (mode === 'reverse') {
      chips = ['easy', 'medium'];
    } else if (mode === 'streak' || mode === 'timed') {
      chips = ['starter', 'easy', 'medium', 'hard', 'impossible'];
    }

    chipsEl.innerHTML = chips.map(lvl => `
      <button class="chip-btn" data-level="${lvl}" type="button">${t('level_' + lvl)}</button>
    `).join('');

    const chipBtns = chipsEl.querySelectorAll('.chip-btn');
    chipBtns.forEach(chip => {
      chip.addEventListener('click', () => {
        const lvl = chip.getAttribute('data-level');
        ctx.go('quiz', { mode: activePicker, level: lvl });
      });
    });
  }

  modeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const mode = btn.getAttribute('data-mode');
      if (mode === 'learn') {
        ctx.go('learn');
      } else if (mode === 'wall') {
        ctx.go('wall');
      } else {
        updatePicker(mode);
      }
    });
  });

  const resetBtn = root.querySelector('#btn-reset');
  resetBtn?.addEventListener('click', () => {
    if (confirm(t('reset_confirm'))) {
      store.reset();
      navigate();
    }
  });

  return function cleanup() {
    // No background intervals in home
  };
}

let currentCleanup = null;

function navigate() {
  const { route, params } = parseHash(location.hash);
  const appRoot = document.getElementById('app');
  if (!appRoot) return;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fadeDuration = prefersReduced ? 0 : 120;

  appRoot.classList.add('screen-fade-out');

  setTimeout(() => {
    if (currentCleanup) {
      try {
        currentCleanup();
      } catch (err) {
        console.error('Screen cleanup error:', err);
      }
      currentCleanup = null;
    }

    appRoot.innerHTML = '';
    appRoot.style.removeProperty('--lv');

    const ctx = getCtx();

    if (route === 'home') {
      currentCleanup = renderHomeScreen(appRoot, ctx);
    } else if (route === 'quiz') {
      currentCleanup = renderQuiz(appRoot, ctx, params);
    } else if (route === 'learn') {
      currentCleanup = renderLearn(appRoot, ctx, params);
    } else if (route === 'wall') {
      currentCleanup = renderWall(appRoot, ctx, params);
    }

    appRoot.classList.remove('screen-fade-out');
  }, fadeDuration);
}

window.addEventListener('hashchange', navigate);

// Initialize app
if (!location.hash) {
  location.hash = '#/';
} else {
  navigate();
}

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/flags/sw.js');
}

