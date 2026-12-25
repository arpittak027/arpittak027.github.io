/* ==========================================================================
   Arpit Tak — Interactive Scripts (sumitsharma.pro clone)
   1. Theme Toggle + Mobile Drawer
   2. Cobalt Bayer-Dithered PaperSky Shader + Cursor Lens
   3. Rotating Multilingual Hero Greeting
   4. Projects List / Grid Toggle
   5. Scroll Reveal Transitions
   6. Live GitHub Contributions SVG + Animated / Playable Snake
   7. Smart Email Launcher (Native Mailto + Webmail Fallback) & Copy Button
   8. Live Bengaluru IST Clock
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const root = document.documentElement;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ----------------------------------------------------
  // 0. Cross-Platform Haptics Engine (Android Vibrate + iOS Switch + Soft Audio Tick)
  // ----------------------------------------------------
  const isIOS = /iP(ad|hone|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const iosHapticLabel = document.getElementById('ios-haptic-label');
  let hapticAudioCtx = null;

  const HAPTIC_PATTERNS = {
    tap: 8,
    pad: 7,
    toggle: 11,
    success: [10, 32, 16],
    batman: [20, 38, 28]
  };

  function playTactileImpulse(preset) {
    if (preset === 'batman') return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    try {
      if (!hapticAudioCtx) {
        hapticAudioCtx = new AudioCtx();
      }
      if (hapticAudioCtx.state === 'suspended') {
        hapticAudioCtx.resume().catch(() => {});
      }

      const now = hapticAudioCtx.currentTime;
      const osc = hapticAudioCtx.createOscillator();
      const gain = hapticAudioCtx.createGain();
      osc.connect(gain);
      gain.connect(hapticAudioCtx.destination);

      if (preset === 'success') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(760, now + 0.026);
        gain.gain.setValueAtTime(0.032, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
        osc.start(now);
        osc.stop(now + 0.034);
      } else if (preset === 'toggle') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(250, now);
        osc.frequency.exponentialRampToValueAtTime(92, now + 0.016);
        gain.gain.setValueAtTime(0.048, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);
        osc.start(now);
        osc.stop(now + 0.02);
      } else {
        osc.type = 'sine';
        const f0 = preset === 'pad' ? 220 : 185;
        const f1 = preset === 'pad' ? 105 : 68;
        osc.frequency.setValueAtTime(f0, now);
        osc.frequency.exponentialRampToValueAtTime(f1, now + 0.013);
        gain.gain.setValueAtTime(0.038, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.015);
        osc.start(now);
        osc.stop(now + 0.017);
      }
    } catch (_) {}
  }

  function triggerHaptic(preset = 'tap') {
    if (reducedMotion) return;
    try {
      document.body.dataset.haptic = preset;
      if (typeof navigator.vibrate === 'function') {
        navigator.vibrate(HAPTIC_PATTERNS[preset] || 8);
      }
      if (isIOS && iosHapticLabel) {
        iosHapticLabel.click();
      }
    } catch (_) {}
    playTactileImpulse(preset);
  }

  document.addEventListener('click', (e) => {
    const target = e.target;
    if (!target || typeof target.closest !== 'function') return;
    if (target.closest('#theme-toggle, .toggle-opt, #footer-copy-email, #batman-trigger, #toggle-snake-btn, #play-snake-btn, #exit-snake-btn, #restart-snake-btn, .pad-btn, #ios-haptic-label, #ios-haptic-switch')) {
      return;
    }
    if (target.closest('.brand, #pill-nav a, .icon-btn, #menu-toggle, .mobile-links a, .mobile-pill, .inline-link, .row:not(.row-static), .project-meta-link, .project-card-media, .project-card-title-link, .project-card-source, .head-link, .foot-link, .mail-fallback-link, .mail-fallback-close')) {
      triggerHaptic('tap');
    }
  });

  // ----------------------------------------------------
  // 1. Theme Toggle + Mobile Drawer
  // ----------------------------------------------------
  const themeToggle = document.getElementById('theme-toggle');
  const metaTheme = document.querySelector('meta[name="theme-color"]');

  function applyTheme(mode) {
    const isLight = mode === 'light';
    root.classList.toggle('light', isLight);
    root.classList.toggle('dark', !isLight);
    if (themeToggle) {
      themeToggle.setAttribute('aria-checked', (!isLight).toString());
    }
    try {
      localStorage.setItem('theme', isLight ? 'light' : 'dark');
    } catch (_) {}
    if (metaTheme) {
      metaTheme.setAttribute('content', isLight ? '#ffffff' : '#000000');
    }
  }

  if (themeToggle) {
    themeToggle.setAttribute('aria-checked', (!root.classList.contains('light')).toString());
    themeToggle.addEventListener('click', () => {
      const nextMode = root.classList.contains('light') ? 'dark' : 'light';
      applyTheme(nextMode);
      renderSkyFrame(performance.now() * 0.00025);
      triggerHaptic('toggle');
    });
  }

  window.addEventListener('keydown', (e) => {
    if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
    if (e.key === 'd' || e.key === 'D') {
      if (themeToggle) themeToggle.click();
    }
  });

  // Glassmorphism Pill Nav Sliding Thumb & Scroll-Spy
  const pillNav = document.getElementById('pill-nav');
  const pillThumb = document.getElementById('nav-pill-thumb');
  const pillLinks = pillNav ? Array.from(pillNav.querySelectorAll('a[data-target]')) : [];
  const navTargets = ['projects', 'experience', 'about', 'stack'];
  let activeNavId = null;

  function movePillThumb(linkEl) {
    if (!pillThumb) return;
    if (!linkEl) {
      pillThumb.style.opacity = '0';
      return;
    }
    pillThumb.style.transform = `translateX(${linkEl.offsetLeft}px)`;
    pillThumb.style.width = `${linkEl.offsetWidth}px`;
    pillThumb.style.opacity = '1';
  }

  function setActiveNav(id) {
    activeNavId = id;
    let activeLink = null;
    pillLinks.forEach(link => {
      const isMatch = link.getAttribute('data-target') === id;
      link.classList.toggle('is-active', isMatch);
      if (isMatch) {
        link.setAttribute('aria-current', 'page');
        activeLink = link;
      } else {
        link.removeAttribute('aria-current');
      }
    });
    movePillThumb(activeLink);
  }

  if (pillNav && pillLinks.length) {
    pillLinks.forEach(link => {
      link.addEventListener('pointerenter', () => movePillThumb(link));
      link.addEventListener('click', () => setActiveNav(link.getAttribute('data-target')));
    });
    pillNav.addEventListener('pointerleave', () => {
      const current = pillLinks.find(l => l.getAttribute('data-target') === activeNavId) || null;
      movePillThumb(current);
    });

    const updateNavSpy = () => {
      const scrollY = window.scrollY;
      if (scrollY < 140) {
        setActiveNav(null);
        return;
      }
      const threshold = Math.max(180, window.innerHeight * 0.35);
      let currentId = null;
      for (const id of navTargets) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= threshold) {
          currentId = id;
        }
      }
      setActiveNav(currentId);
    };

    let navTick = false;
    window.addEventListener('scroll', () => {
      if (!navTick) {
        window.requestAnimationFrame(() => {
          navTick = false;
          updateNavSpy();
        });
        navTick = true;
      }
    }, { passive: true });
    window.addEventListener('resize', updateNavSpy, { passive: true });
  }

  // Mobile Menu Drawer
  const siteHeader = document.querySelector('.site-header');
  const menuToggle = document.getElementById('menu-toggle');
  const mobileMenu = document.getElementById('mobile-menu');
  const mobileBackdrop = document.getElementById('mobile-backdrop');

  function positionDrawer() {
    if (!siteHeader || !mobileMenu) return;
    const hdrBottom = Math.round(siteHeader.getBoundingClientRect().bottom + 8);
    mobileMenu.style.top = `${hdrBottom}px`;
  }

  function setDrawerOpen(open) {
    if (!menuToggle || !mobileMenu || !mobileBackdrop) return;
    menuToggle.setAttribute('aria-expanded', open.toString());
    menuToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (open) {
      positionDrawer();
      mobileBackdrop.removeAttribute('hidden');
      mobileMenu.removeAttribute('hidden');
    } else {
      mobileBackdrop.setAttribute('hidden', '');
      mobileMenu.setAttribute('hidden', '');
    }
  }

  if (menuToggle && mobileMenu && mobileBackdrop) {
    menuToggle.addEventListener('click', () => {
      const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
      setDrawerOpen(!isOpen);
    });

    mobileBackdrop.addEventListener('click', () => setDrawerOpen(false));
    mobileMenu.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => setDrawerOpen(false));
    });
  }

  // ----------------------------------------------------
  // 2. Cobalt Bayer-Dithered PaperSky Shader
  // ----------------------------------------------------
  const skyCanvas = document.getElementById('paper-sky');
  const skyLens = document.getElementById('paper-sky-lens');
  const skyContainer = document.querySelector('.paper-sky');

  // 8x8 Bayer ordered dithering threshold matrix normalized 0..1
  const bayer8 = [
     0, 48, 12, 60,  3, 51, 15, 63,
    32, 16, 44, 28, 35, 19, 47, 31,
     8, 56,  4, 52, 11, 59,  7, 55,
    40, 24, 36, 20, 43, 27, 39, 23,
     2, 50, 14, 62,  1, 49, 13, 61,
    34, 18, 46, 30, 33, 17, 45, 29,
    10, 58,  6, 54,  9, 57,  5, 53,
    42, 26, 38, 22, 41, 25, 37, 21
  ].map(v => (v + 0.5) / 64);

  // Compact smooth value noise + FBM for drifting cloud formations
  function hash2(x, y) {
    const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    return h - Math.floor(h);
  }

  function smoothNoise(x, y) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = hash2(ix, iy);
    const b = hash2(ix + 1, iy);
    const c = hash2(ix, iy + 1);
    const d = hash2(ix + 1, iy + 1);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  }

  function fbm(x, y) {
    let val = 0;
    let amp = 0.54;
    let freq = 1;
    for (let i = 0; i < 3; i++) {
      val += amp * smoothNoise(x * freq, y * freq);
      freq *= 2.05;
      amp *= 0.48;
    }
    return val;
  }

  let skyCtx = null;
  let skyW = 280;
  let skyH = 140;
  let skyImageData = null;
  let skyRaf = null;

  function initSkyCanvas() {
    if (!skyCanvas) return;
    skyCtx = skyCanvas.getContext('2d', { alpha: true });
    if (!skyCtx) return;

    const vw = window.innerWidth || 1280;
    const cellTarget = vw <= 640 ? 4 : 4;
    skyW = Math.max(120, Math.min(360, Math.ceil(vw / cellTarget)));
    skyH = vw <= 640 ? 120 : 160;
    skyCanvas.width = skyW;
    skyCanvas.height = skyH;
    skyImageData = skyCtx.createImageData(skyW, skyH);
    skyCanvas.setAttribute('data-ready', 'true');
  }

  function renderSkyFrame(t) {
    if (!skyCtx || !skyImageData) return;
    const data = skyImageData.data;
    const isLight = root.classList.contains('light');

    // Light mode uses slightly deeper cobalt on warm paper; Dark mode brighter cornflower on pitch black
    const baseR = isLight ? 44 : 112;
    const baseG = isLight ? 78 : 138;
    const baseB = isLight ? 232 : 252;

    let idx = 0;
    for (let y = 0; y < skyH; y++) {
      const ny = y / skyH;
      // Cloud mass concentrated toward top & upper-sides
      const topFalloff = Math.max(0, 1 - ny * 1.15);
      for (let x = 0; x < skyW; x++) {
        const nx = x / skyW;
        // Subtle open valley near top-center so avatar & header breathe smoothly
        const centerValley = 0.16 * Math.exp(-Math.pow((nx - 0.5) / 0.24, 2));
        const n = fbm(nx * 3.6 + t * 0.42, ny * 2.2 - t * 0.18);
        const density = Math.max(0, Math.min(1, (n * 1.28 - 0.34 - centerValley) * (0.45 + 0.72 * topFalloff)));

        const threshold = bayer8[((y & 7) << 3) | (x & 7)];
        const lit = density > threshold;

        if (lit) {
          const glow = Math.min(1, (density - threshold) * 2.6 + 0.45);
          data[idx] = baseR;
          data[idx + 1] = baseG;
          data[idx + 2] = baseB;
          data[idx + 3] = Math.round((isLight ? 215 : 235) * glow);
        } else {
          data[idx] = 0;
          data[idx + 1] = 0;
          data[idx + 2] = 0;
          data[idx + 3] = 0;
        }
        idx += 4;
      }
    }
    skyCtx.putImageData(skyImageData, 0, 0);
  }

  if (skyCanvas) {
    initSkyCanvas();
    renderSkyFrame(0.35);

    if (!reducedMotion) {
      let lastDraw = 0;
      const tickSky = (now) => {
        if (now - lastDraw >= 65) {
          renderSkyFrame(0.35 + now * 0.00018);
          lastDraw = now;
        }
        skyRaf = window.requestAnimationFrame(tickSky);
      };
      skyRaf = window.requestAnimationFrame(tickSky);
    }

    let resizeTimer = null;
    window.addEventListener('resize', () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        initSkyCanvas();
        renderSkyFrame(performance.now() * 0.00018);
      }, 180);
    }, { passive: true });
  }

  // Cursor lens spotlight inside top atmospheric band
  if (skyLens && skyContainer) {
    window.addEventListener('mousemove', (e) => {
      const rect = skyContainer.getBoundingClientRect();
      if (e.clientY >= rect.top && e.clientY <= rect.bottom) {
        skyLens.style.left = `${e.clientX - rect.left}px`;
        skyLens.style.top = `${e.clientY - rect.top}px`;
        skyLens.style.opacity = '1';
      } else {
        skyLens.style.opacity = '0';
      }
    }, { passive: true });
  }

  // ----------------------------------------------------
  // 3. Rotating Multilingual Greeting
  // ----------------------------------------------------
  const greetingEl = document.getElementById('hero-greeting');
  if (greetingEl && !reducedMotion) {
    const greetings = [
      { text: 'नमस्ते', lang: 'hi' },
      { text: 'Hola', lang: 'es' },
      { text: 'Hello', lang: 'en' },
      { text: 'Bonjour', lang: 'fr' },
      { text: 'こんにちは', lang: 'ja' },
      { text: 'Ciao', lang: 'it' }
    ];
    let gIndex = 0;

    setInterval(() => {
      greetingEl.classList.remove('is-visible');
      greetingEl.classList.add('is-leaving');

      setTimeout(() => {
        gIndex = (gIndex + 1) % greetings.length;
        const next = greetings[gIndex];
        greetingEl.textContent = next.text;
        greetingEl.setAttribute('lang', next.lang);
        greetingEl.classList.remove('is-leaving');
        greetingEl.classList.add('is-entering');

        void greetingEl.offsetWidth;

        greetingEl.classList.remove('is-entering');
        greetingEl.classList.add('is-visible');
      }, 280);
    }, 3200);
  }

  // ----------------------------------------------------
  // 4. Projects List / Grid Toggle
  // ----------------------------------------------------
  const viewToggleBtns = document.querySelectorAll('.toggle-opt[data-view]');
  const projectsListView = document.getElementById('projects-list-view');
  const projectsGridView = document.getElementById('projects-grid-view');

  viewToggleBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const view = btn.getAttribute('data-view');
      triggerHaptic('toggle');
      viewToggleBtns.forEach(b => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-checked', active.toString());
      });
      if (projectsListView && projectsGridView) {
        if (view === 'grid') {
          projectsListView.setAttribute('hidden', '');
          projectsGridView.removeAttribute('hidden');
        } else {
          projectsGridView.setAttribute('hidden', '');
          projectsListView.removeAttribute('hidden');
        }
      }
    });
  });

  // ----------------------------------------------------
  // 5. Scroll Reveal Sections ([data-reveal])
  // ----------------------------------------------------
  const revealEls = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window && !reducedMotion) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.setAttribute('data-in', 'true');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });

    revealEls.forEach(el => observer.observe(el));

    const checkPassed = () => {
      const limit = window.innerHeight * 0.96;
      revealEls.forEach(el => {
        if (!el.hasAttribute('data-in') && el.getBoundingClientRect().top <= limit) {
          el.setAttribute('data-in', 'true');
          observer.unobserve(el);
        }
      });
    };
    window.addEventListener('scroll', checkPassed, { passive: true });
    checkPassed();
  } else {
    revealEls.forEach(el => el.setAttribute('data-in', 'true'));
  }

  // ----------------------------------------------------
  // 6. GitHub Contributions SVG Heatmap + Snake Engine
  // ----------------------------------------------------
  const COLS = 53;
  const ROWS = 7;
  const CELL_SIZE = 8;
  const PITCH = 11;

  const cellsLayer = document.getElementById('heatmap-cells');
  const snakeLayer = document.getElementById('snake-layer');
  const foodLayer = document.getElementById('snake-food');
  const activitySummary = document.getElementById('activity-summary');

  const autoControls = document.getElementById('activity-auto-controls');
  const gameControls = document.getElementById('activity-game-controls');
  const snakePadRow = document.getElementById('snake-pad-row');
  const toggleSnakeBtn = document.getElementById('toggle-snake-btn');
  const playSnakeBtn = document.getElementById('play-snake-btn');
  const exitSnakeBtn = document.getElementById('exit-snake-btn');
  const restartSnakeBtn = document.getElementById('restart-snake-btn');

  // Grid matrix storing original and active contribution levels (0..4)
  const baseLevels = Array.from({ length: COLS }, () => Array(ROWS).fill(0));
  const activeLevels = Array.from({ length: COLS }, () => Array(ROWS).fill(0));
  const cellElements = Array.from({ length: COLS }, () => Array(ROWS).fill(null));

  let snakeMode = 'auto'; // 'auto' | 'paused' | 'play'
  let snake = [
    { x: 6, y: 3 },
    { x: 5, y: 3 },
    { x: 4, y: 3 },
    { x: 3, y: 3 },
    { x: 2, y: 3 }
  ];
  let snakeDir = { dx: 1, dy: 0 };
  let queuedDir = null;
  let food = null;
  let snakeTimer = null;

  function buildSeededLevels() {
    for (let c = 0; c < COLS; c++) {
      for (let r = 0; r < ROWS; r++) {
        const seed = Math.abs(Math.sin((c + 1) * 19.3 + (r + 1) * 7.7) * 10000);
        const frac = seed - Math.floor(seed);
        let lvl = 0;
        if (c > 8 && c < 51) {
          if (frac > 0.91) lvl = 4;
          else if (frac > 0.78) lvl = 3;
          else if (frac > 0.62) lvl = 2;
          else if (frac > 0.44) lvl = 1;
        } else if (frac > 0.72) {
          lvl = 1;
        }
        baseLevels[c][r] = lvl;
        activeLevels[c][r] = lvl;
      }
    }
  }

  function renderHeatmapCells() {
    if (!cellsLayer) return;
    const ns = 'http://www.w3.org/2000/svg';
    cellsLayer.innerHTML = '';

    for (let c = 0; c < COLS; c++) {
      for (let r = 0; r < ROWS; r++) {
        const rect = document.createElementNS(ns, 'rect');
        rect.setAttribute('x', String(c * PITCH));
        rect.setAttribute('y', String(r * PITCH + 12));
        rect.setAttribute('width', String(CELL_SIZE));
        rect.setAttribute('height', String(CELL_SIZE));
        rect.setAttribute('rx', '2');
        rect.setAttribute('class', 'contrib-cell');
        rect.setAttribute('data-level', String(activeLevels[c][r]));
        cellsLayer.appendChild(rect);
        cellElements[c][r] = rect;
      }
    }
  }

  function restoreActiveLevels() {
    for (let c = 0; c < COLS; c++) {
      for (let r = 0; r < ROWS; r++) {
        activeLevels[c][r] = baseLevels[c][r];
        if (cellElements[c][r]) {
          cellElements[c][r].setAttribute('data-level', String(activeLevels[c][r]));
        }
      }
    }
  }

  function renderSnake() {
    if (!snakeLayer) return;
    const ns = 'http://www.w3.org/2000/svg';
    snakeLayer.innerHTML = '';

    // Draw smooth segments connecting adjacent non-wrapping cells
    for (let i = snake.length - 1; i >= 0; i--) {
      const seg = snake[i];
      const cx = seg.x * PITCH;
      const cy = seg.y * PITCH + 12;

      if (i > 0) {
        const next = snake[i - 1];
        const dx = next.x - seg.x;
        const dy = next.y - seg.y;
        if (Math.abs(dx) <= 1 && Math.abs(dy) <= 1) {
          const bridge = document.createElementNS(ns, 'rect');
          const bx = dx < 0 ? next.x * PITCH + 3 : seg.x * PITCH + 1;
          const by = dy < 0 ? next.y * PITCH + 12 + 3 : cy + 1;
          const bw = dx !== 0 ? PITCH + 4 : CELL_SIZE - 2;
          const bh = dy !== 0 ? PITCH + 4 : CELL_SIZE - 2;
          bridge.setAttribute('x', String(bx));
          bridge.setAttribute('y', String(by));
          bridge.setAttribute('width', String(bw));
          bridge.setAttribute('height', String(bh));
          bridge.setAttribute('rx', '2');
          bridge.setAttribute('class', 'snake-segment');
          snakeLayer.appendChild(bridge);
        }
      }

      const rect = document.createElementNS(ns, 'rect');
      rect.setAttribute('x', String(cx + (i === snake.length - 1 ? 1 : 0)));
      rect.setAttribute('y', String(cy + (i === snake.length - 1 ? 1 : 0)));
      rect.setAttribute('width', String(i === snake.length - 1 ? CELL_SIZE - 2 : CELL_SIZE));
      rect.setAttribute('height', String(i === snake.length - 1 ? CELL_SIZE - 2 : CELL_SIZE));
      rect.setAttribute('rx', i === 0 ? '3' : '2');
      rect.setAttribute('class', 'snake-segment');
      snakeLayer.appendChild(rect);
    }

    // Draw tongue & eyes on head
    if (snake.length > 0) {
      const head = snake[0];
      const hx = head.x * PITCH;
      const hy = head.y * PITCH + 12;

      const tongue = document.createElementNS(ns, 'rect');
      tongue.setAttribute('x', String(hx + CELL_SIZE / 2 - 1 + snakeDir.dx * 5.5));
      tongue.setAttribute('y', String(hy + CELL_SIZE / 2 - 1 + snakeDir.dy * 5.5));
      tongue.setAttribute('width', '2.2');
      tongue.setAttribute('height', '2.2');
      tongue.setAttribute('rx', '0.5');
      tongue.setAttribute('class', 'snake-tongue');
      snakeLayer.appendChild(tongue);

      const eyeOffset1 = snakeDir.dx !== 0
        ? { ex: hx + (snakeDir.dx > 0 ? 5 : 2), ey: hy + 2 }
        : { ex: hx + 2, ey: hy + (snakeDir.dy > 0 ? 5 : 2) };
      const eyeOffset2 = snakeDir.dx !== 0
        ? { ex: hx + (snakeDir.dx > 0 ? 5 : 2), ey: hy + 5 }
        : { ex: hx + 5, ey: hy + (snakeDir.dy > 0 ? 5 : 2) };

      [eyeOffset1, eyeOffset2].forEach(({ ex, ey }) => {
        const eye = document.createElementNS(ns, 'circle');
        eye.setAttribute('cx', String(ex));
        eye.setAttribute('cy', String(ey));
        eye.setAttribute('r', '1');
        eye.setAttribute('class', 'snake-eye');
        snakeLayer.appendChild(eye);
      });
    }
  }

  function spawnFood() {
    if (!foodLayer) return;
    const ns = 'http://www.w3.org/2000/svg';
    const candidates = [];
    for (let c = 0; c < COLS; c++) {
      for (let r = 0; r < ROWS; r++) {
        if (!snake.some(s => s.x === c && s.y === r)) {
          candidates.push({ x: c, y: r });
        }
      }
    }
    if (!candidates.length) return;
    food = candidates[Math.floor(Math.random() * candidates.length)];

    foodLayer.innerHTML = '';
    const cx = food.x * PITCH + CELL_SIZE / 2;
    const cy = food.y * PITCH + 12 + CELL_SIZE / 2;

    const ring = document.createElementNS(ns, 'circle');
    ring.setAttribute('cx', String(cx));
    ring.setAttribute('cy', String(cy));
    ring.setAttribute('r', '4.2');
    ring.setAttribute('class', 'snake-food-ring');

    const core = document.createElementNS(ns, 'circle');
    core.setAttribute('cx', String(cx));
    core.setAttribute('cy', String(cy));
    core.setAttribute('r', '2');
    core.setAttribute('class', 'snake-food-core');

    foodLayer.appendChild(ring);
    foodLayer.appendChild(core);
    foodLayer.style.display = '';
  }

  function stepAutoSnake() {
    const head = snake[0];
    // Find nearest remaining active contribution cell
    let target = null;
    let bestDist = Infinity;
    for (let c = 0; c < COLS; c++) {
      for (let r = 0; r < ROWS; r++) {
        if (activeLevels[c][r] > 0) {
          const d = Math.abs(c - head.x) + Math.abs(r - head.y);
          if (d < bestDist) {
            bestDist = d;
            target = { x: c, y: r };
          }
        }
      }
    }

    if (!target) {
      restoreActiveLevels();
      return;
    }

    const dirs = [
      { dx: 1, dy: 0 },
      { dx: -1, dy: 0 },
      { dx: 0, dy: 1 },
      { dx: 0, dy: -1 }
    ].filter(d => !(d.dx === -snakeDir.dx && d.dy === -snakeDir.dy));

    // Score candidate moves toward target while avoiding body collision
    let chosen = dirs[0];
    let bestScore = Infinity;
    for (const d of dirs) {
      const nx = (head.x + d.dx + COLS) % COLS;
      const ny = (head.y + d.dy + ROWS) % ROWS;
      const hitsBody = snake.slice(0, -1).some(s => s.x === nx && s.y === ny);
      if (hitsBody) continue;
      const score = Math.abs(target.x - nx) + Math.abs(target.y - ny) + Math.random() * 0.25;
      if (score < bestScore) {
        bestScore = score;
        chosen = d;
      }
    }

    snakeDir = chosen;
    const nextHead = {
      x: (head.x + snakeDir.dx + COLS) % COLS,
      y: (head.y + snakeDir.dy + ROWS) % ROWS
    };

    snake.unshift(nextHead);
    if (activeLevels[nextHead.x][nextHead.y] > 0) {
      activeLevels[nextHead.x][nextHead.y] = 0;
      if (cellElements[nextHead.x][nextHead.y]) {
        cellElements[nextHead.x][nextHead.y].setAttribute('data-level', '0');
      }
      if (snake.length > 14) snake.pop();
    } else {
      snake.pop();
    }
    renderSnake();
  }

  function stepPlaySnake() {
    if (queuedDir) {
      snakeDir = queuedDir;
      queuedDir = null;
    }
    const head = snake[0];
    const nextHead = {
      x: (head.x + snakeDir.dx + COLS) % COLS,
      y: (head.y + snakeDir.dy + ROWS) % ROWS
    };

    const hitsSelf = snake.slice(0, -1).some(s => s.x === nextHead.x && s.y === nextHead.y);
    if (hitsSelf) {
      resetPlayRound();
      return;
    }

    snake.unshift(nextHead);
    if (food && nextHead.x === food.x && nextHead.y === food.y) {
      triggerHaptic('success');
      spawnFood();
    } else {
      snake.pop();
    }
    renderSnake();
  }

  function resetPlayRound() {
    snake = [
      { x: 10, y: 3 },
      { x: 9, y: 3 },
      { x: 8, y: 3 },
      { x: 7, y: 3 },
      { x: 6, y: 3 }
    ];
    snakeDir = { dx: 1, dy: 0 };
    queuedDir = null;
    restoreActiveLevels();
    spawnFood();
    renderSnake();
  }

  function startSnakeLoop() {
    if (snakeTimer) clearInterval(snakeTimer);
    snakeTimer = setInterval(() => {
      if (snakeMode === 'auto') stepAutoSnake();
      else if (snakeMode === 'play') stepPlaySnake();
    }, snakeMode === 'play' ? 140 : 120);
  }

  function queueDirection(dx, dy) {
    if (snakeMode !== 'play') return;
    if (dx === -snakeDir.dx && dy === -snakeDir.dy) return;
    queuedDir = { dx, dy };
  }

  if (toggleSnakeBtn) {
    toggleSnakeBtn.addEventListener('click', () => {
      triggerHaptic('toggle');
      if (snakeMode === 'auto') {
        snakeMode = 'paused';
        toggleSnakeBtn.textContent = 'Resume snake';
      } else if (snakeMode === 'paused') {
        snakeMode = 'auto';
        toggleSnakeBtn.textContent = 'Pause snake';
      }
    });
  }

  if (playSnakeBtn) {
    playSnakeBtn.addEventListener('click', () => {
      triggerHaptic('toggle');
      snakeMode = 'play';
      if (autoControls) autoControls.setAttribute('hidden', '');
      if (gameControls) gameControls.removeAttribute('hidden');
      if (snakePadRow) snakePadRow.removeAttribute('hidden');
      resetPlayRound();
      startSnakeLoop();
    });
  }

  if (exitSnakeBtn) {
    exitSnakeBtn.addEventListener('click', () => {
      triggerHaptic('toggle');
      snakeMode = 'auto';
      if (gameControls) gameControls.setAttribute('hidden', '');
      if (snakePadRow) snakePadRow.setAttribute('hidden', '');
      if (autoControls) autoControls.removeAttribute('hidden');
      if (toggleSnakeBtn) toggleSnakeBtn.textContent = 'Pause snake';
      if (foodLayer) foodLayer.style.display = 'none';
      food = null;
      restoreActiveLevels();
      startSnakeLoop();
    });
  }

  if (restartSnakeBtn) {
    restartSnakeBtn.addEventListener('click', () => {
      triggerHaptic('toggle');
      resetPlayRound();
    });
  }

  document.querySelectorAll('.pad-btn[data-dir]').forEach(btn => {
    btn.addEventListener('click', () => {
      triggerHaptic('pad');
      const dir = btn.getAttribute('data-dir');
      if (dir === 'up') queueDirection(0, -1);
      else if (dir === 'down') queueDirection(0, 1);
      else if (dir === 'left') queueDirection(-1, 0);
      else if (dir === 'right') queueDirection(1, 0);
    });
  });

  window.addEventListener('keydown', (e) => {
    if (snakeMode !== 'play') return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault();
      triggerHaptic('pad');
      if (e.key === 'ArrowUp') queueDirection(0, -1);
      else if (e.key === 'ArrowDown') queueDirection(0, 1);
      else if (e.key === 'ArrowLeft') queueDirection(-1, 0);
      else if (e.key === 'ArrowRight') queueDirection(1, 0);
    }
  });

  async function initActivity() {
    buildSeededLevels();
    renderHeatmapCells();
    renderSnake();
    if (!reducedMotion) startSnakeLoop();

    try {
      const resp = await fetch('https://github-contributions-api.jogruber.de/v4/arpittak027?y=last');
      if (!resp.ok) throw new Error('Network error');
      const data = await resp.json();
      const contributions = data.contributions || [];
      if (!contributions.length) return;

      const total = data.total?.lastYear || contributions.reduce((acc, c) => acc + (c.count || 0), 0);
      if (activitySummary) {
        activitySummary.textContent = `${total.toLocaleString('en-US')} contributions in the past year`;
      }

      const firstDate = new Date(contributions[0].date);
      const startDay = firstDate.getUTCDay();
      const padded = [...Array(startDay).fill(null), ...contributions];
      while (padded.length < COLS * ROWS) padded.push(null);

      for (let c = 0; c < COLS; c++) {
        for (let r = 0; r < ROWS; r++) {
          const day = padded[c * ROWS + r];
          const lvl = day ? Math.min(4, Math.max(0, day.level || 0)) : 0;
          baseLevels[c][r] = lvl;
          activeLevels[c][r] = lvl;
        }
      }
      renderHeatmapCells();
      renderSnake();
    } catch (_) {
      if (activitySummary) {
        activitySummary.textContent = '188+ contributions in the past year';
      }
    }
  }

  initActivity();

  // ----------------------------------------------------
  // 7. Smart Email Launcher & Footer Copy Icon Morph
  // ----------------------------------------------------
  const emailAddress = 'takarpit777@gmail.com';
  const defaultSubjectText = 'Portfolio Inquiry - Arpit Tak';

  function buildWebmailUrls(subjectText = defaultSubjectText) {
    const su = encodeURIComponent(subjectText);
    return {
      outlook: `https://outlook.live.com/mail/0/deeplink/compose?to=${emailAddress}&subject=${su}`,
      gmail: `https://mail.google.com/mail/?view=cm&fs=1&to=${emailAddress}&su=${su}`
    };
  }

  async function copyToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (_) {}
    }
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      textarea.style.left = '-9999px';
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch (_) {
      return false;
    }
  }

  function monitorMailLaunch(fallbackBarEl) {
    if (!fallbackBarEl) return;
    const { outlook, gmail } = buildWebmailUrls();
    const oLink = fallbackBarEl.querySelector('[data-client="outlook"]');
    const gLink = fallbackBarEl.querySelector('[data-client="gmail"]');
    if (oLink) oLink.setAttribute('href', outlook);
    if (gLink) gLink.setAttribute('href', gmail);

    let leftPage = false;
    let checkTimer = null;
    let lingerTimer = null;
    const hadFocusAtClick = document.hasFocus();

    const cleanup = () => {
      window.removeEventListener('blur', onLeave);
      window.removeEventListener('pagehide', onLeave);
      document.removeEventListener('visibilitychange', onVisibility);
      if (checkTimer) clearTimeout(checkTimer);
      if (lingerTimer) clearTimeout(lingerTimer);
    };

    const onLeave = () => {
      leftPage = true;
      fallbackBarEl.setAttribute('hidden', '');
      cleanup();
    };

    const onVisibility = () => {
      if (document.hidden) onLeave();
    };

    window.addEventListener('blur', onLeave);
    window.addEventListener('pagehide', onLeave);
    document.addEventListener('visibilitychange', onVisibility);

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(emailAddress).catch(() => {});
    }

    checkTimer = setTimeout(() => {
      const stillFocused = hadFocusAtClick ? document.hasFocus() : true;
      if (!leftPage && stillFocused && document.visibilityState === 'visible') {
        fallbackBarEl.removeAttribute('hidden');
        copyToClipboard(emailAddress);
        lingerTimer = setTimeout(cleanup, 4000);
      } else {
        cleanup();
      }
    }, 850);
  }

  const heroEmailLink = document.getElementById('hero-email-link');
  const heroMailFallback = document.getElementById('hero-mail-fallback');
  if (heroEmailLink && heroMailFallback) {
    heroEmailLink.addEventListener('click', () => monitorMailLaunch(heroMailFallback));
  }

  const footerEmailLink = document.getElementById('footer-email-link');
  const footerMailFallback = document.getElementById('footer-mail-fallback');
  if (footerEmailLink && footerMailFallback) {
    footerEmailLink.addEventListener('click', () => monitorMailLaunch(footerMailFallback));
  }

  document.querySelectorAll('.mail-fallback').forEach(bar => {
    const closeBtn = bar.querySelector('.mail-fallback-close');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => bar.setAttribute('hidden', ''));
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.mail-fallback').forEach(bar => bar.setAttribute('hidden', ''));
      setDrawerOpen(false);
    }
  });

  // Footer Copy Icon Button (morphs copy squares -> green checkmark)
  const footerCopyBtn = document.getElementById('footer-copy-email');
  if (footerCopyBtn) {
    let copyTimer = null;
    footerCopyBtn.addEventListener('click', async (e) => {
      e.preventDefault();
      await copyToClipboard(emailAddress);
      triggerHaptic('success');
      footerCopyBtn.setAttribute('data-state', 'done');
      if (copyTimer) clearTimeout(copyTimer);
      copyTimer = setTimeout(() => {
        footerCopyBtn.setAttribute('data-state', 'idle');
      }, 2000);
    });
  }

  // ----------------------------------------------------
  // 8. Live Bengaluru IST Clock
  // ----------------------------------------------------
  const istEl = document.getElementById('footer-ist');
  function updateBengaluruClock() {
    if (!istEl) return;
    try {
      const timeStr = new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }).format(new Date());
      istEl.textContent = `Bengaluru, IN · ${timeStr} IST`;
    } catch (_) {
      istEl.textContent = 'Bengaluru, IN · IST';
    }
  }
  updateBengaluruClock();
  setInterval(updateBengaluruClock, 30000);

  // ----------------------------------------------------
  // 9. Batman Footer Voice Trigger ("I'm vengeance.")
  // ----------------------------------------------------
  const batmanTrigger = document.getElementById('batman-trigger');
  const batmanAudio = document.getElementById('batman-audio');
  const batmanQuote = document.getElementById('batman-quote');

  if (batmanTrigger && batmanAudio) {
    let quoteTimer = null;

    const stopSpeakingState = () => {
      batmanTrigger.classList.remove('is-speaking');
      if (batmanQuote) batmanQuote.setAttribute('hidden', '');
      if (quoteTimer) {
        clearTimeout(quoteTimer);
        quoteTimer = null;
      }
    };

    batmanTrigger.addEventListener('click', () => {
      triggerHaptic('batman');
      batmanAudio.currentTime = 0;
      batmanTrigger.classList.add('is-speaking');
      if (batmanQuote) batmanQuote.removeAttribute('hidden');

      if (quoteTimer) clearTimeout(quoteTimer);
      quoteTimer = setTimeout(stopSpeakingState, 2000);

      const playPromise = batmanAudio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {});
      }
    });

    batmanAudio.addEventListener('ended', stopSpeakingState);
  }
});
