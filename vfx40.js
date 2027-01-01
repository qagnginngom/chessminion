// ==================== ĐÔNG TÂY ĐỐI QUYẾT v16.1.0: HD SPRITE + 60 FPS CANVAS PARTICLE VFX ENGINE (40 SKILLS) ====================
// Uses all 40 extracted HD painterly transparent sprites (assets/vfx/{hero}_{slot}.png)
// paired with custom multi-phase GPU animations, additive Canvas 2D sparks, and board micro-shake!
(() => {
  'use strict';

  // Per-skill animation profile: motion style, duration, size mode ('tile' | 'wide' | 'full'), shake, particle palette
  const SKILL_PROFILES = {
    'lubu:skill1':       { anim: 'vortex', dur: 1150, size: 'tile', scale: 2.3, shake: 0, colors: ['#FFD54F', '#FF8F00', '#E53935'] },
    'lubu:ult':          { anim: 'bloom',  dur: 1550, size: 'full', scale: 0.92, shake: 1, colors: ['#FFC107', '#E53935', '#FFF8E1'] },
    'dragonlord:skill1': { anim: 'bloom',  dur: 1100, size: 'tile', scale: 2.2, shake: 1, colors: ['#8E24AA', '#CE93D8', '#FFD54F'] },
    'dragonlord:ult':    { anim: 'drop',   dur: 1650, size: 'wide', scale: 0.78, shake: 2, colors: ['#D500F9', '#6A1B9A', '#E9D5FF'] },
    'vampire:skill1':    { anim: 'bloom',  dur: 1200, size: 'wide', scale: 0.62, shake: 0, colors: ['#FF1744', '#FF8A80', '#69F0AE'] },
    'vampire:ult':       { anim: 'bloom',  dur: 1550, size: 'full', scale: 0.92, shake: 1, colors: ['#FF5252', '#880E4F', '#69F0AE'] },
    'berserker:skill1':  { anim: 'bloom',  dur: 1150, size: 'tile', scale: 2.6, shake: 1, colors: ['#FFD600', '#FF6D00', '#D50000'] },
    'berserker:ult':     { anim: 'rise',   dur: 1450, size: 'full', scale: 0.88, shake: 2, colors: ['#FF3D00', '#FFAB00', '#FEF08A'] },
    'valkyrie:skill1':   { anim: 'bloom',  dur: 1000, size: 'tile', scale: 2.1, shake: 0, colors: ['#ECEFF1', '#FFD180', '#FF5252'] },
    'valkyrie:ult':      { anim: 'drop',   dur: 1450, size: 'wide', scale: 0.82, shake: 2, colors: ['#FFE082', '#4FC3F7', '#FFFFFF'] },
    'frostqueen:skill1': { anim: 'vortex', dur: 1000, size: 'tile', scale: 1.9, shake: 0, colors: ['#26C6DA', '#E0F7FA', '#FFFFFF'] },
    'frostqueen:ult':    { anim: 'bloom',  dur: 1500, size: 'full', scale: 0.94, shake: 1, colors: ['#0288D1', '#80DEEA', '#FFFFFF'] },
    'paladin:skill1':    { anim: 'bloom',  dur: 1050, size: 'tile', scale: 2.1, shake: 0, colors: ['#FFECB3', '#FFD54F', '#00E676'] },
    'paladin:ult':       { anim: 'drop',   dur: 1600, size: 'wide', scale: 0.72, shake: 1, colors: ['#FFF176', '#FFB300', '#FFFFFF'] },
    'healer:skill1':     { anim: 'bloom',  dur: 1100, size: 'tile', scale: 2.3, shake: 0, colors: ['#00E676', '#B9F6CA', '#FFFFFF'] },
    'healer:ult':        { anim: 'bloom',  dur: 1500, size: 'full', scale: 0.94, shake: 0, colors: ['#1DE9B6', '#69F0AE', '#FFD54F'] },
    'wukong:skill1':     { anim: 'slash',  dur: 1050, size: 'wide', scale: 0.56, shake: 0, colors: ['#FFD54F', '#FFFDE7', '#FF5252'] },
    'wukong:ult':        { anim: 'vortex', dur: 1300, size: 'tile', scale: 2.4, shake: 1, colors: ['#FFC107', '#1E88E5', '#FFFFFF'] },
    'ronin:skill1':      { anim: 'vortex', dur: 1050, size: 'wide', scale: 0.68, shake: 0, colors: ['#1DE9B6', '#80D8FF', '#FFFFFF'] },
    'ronin:ult':         { anim: 'slash',  dur: 1350, size: 'full', scale: 0.94, shake: 1, colors: ['#00E5FF', '#E0F7FA', '#FFFFFF'] },
    'cultivator:skill1': { anim: 'drop',   dur: 1100, size: 'tile', scale: 2.4, shake: 1, colors: ['#26A69A', '#FFE082', '#FFF8E1'] },
    'cultivator:ult':    { anim: 'bloom',  dur: 1400, size: 'wide', scale: 0.72, shake: 1, colors: ['#4DB6AC', '#FFD54F', '#FFFFFF'] },
    'archmage:skill1':   { anim: 'vortex', dur: 1100, size: 'wide', scale: 0.58, shake: 0, colors: ['#00B0FF', '#7C4DFF', '#FFD54F'] },
    'archmage:ult':      { anim: 'vortex', dur: 1750, size: 'full', scale: 0.96, shake: 1, colors: ['#40C4FF', '#FFE082', '#FFFFFF'] },
    'shadow:skill1':     { anim: 'vortex', dur: 950,  size: 'tile', scale: 1.9, shake: 0, colors: ['#E040FB', '#7C4DFF', '#4A148C'] },
    'shadow:ult':        { anim: 'slash',  dur: 1050, size: 'tile', scale: 2.5, shake: 2, colors: ['#D500F9', '#FF1744', '#FFFFFF'] },
    'empress:skill1':    { anim: 'rise',   dur: 1050, size: 'tile', scale: 2.1, shake: 0, colors: ['#FF6D00', '#FFD600', '#D84315'] },
    'empress:ult':       { anim: 'slash',  dur: 1500, size: 'full', scale: 0.92, shake: 2, colors: ['#FF3D00', '#FFC400', '#FEF08A'] },
    'thunderlord:skill1':{ anim: 'vortex', dur: 1000, size: 'tile', scale: 1.9, shake: 0, colors: ['#7C4DFF', '#40C4FF', '#FFD74F'] },
    'thunderlord:ult':   { anim: 'drop',   dur: 1500, size: 'wide', scale: 0.68, shake: 2, colors: ['#FFFFFF', '#FFD600', '#AA00FF'] },
    'venom:skill1':      { anim: 'vortex', dur: 1100, size: 'tile', scale: 2.2, shake: 0, colors: ['#76FF03', '#8E24AA', '#CCFF90'] },
    'venom:ult':         { anim: 'bloom',  dur: 1450, size: 'full', scale: 0.86, shake: 1, colors: ['#64DD17', '#6A1B9A', '#D500F9'] },
    'wuchang:skill1':    { anim: 'vortex', dur: 1150, size: 'tile', scale: 2.4, shake: 1, colors: ['#ECEFF1', '#00E5FF', '#FFD54F'] },
    'wuchang:ult':       { anim: 'bloom',  dur: 1500, size: 'wide', scale: 0.78, shake: 1, colors: ['#18FFFF', '#7E57C2', '#FFFFFF'] },
    'oracle:skill1':     { anim: 'vortex', dur: 1050, size: 'tile', scale: 2.0, shake: 0, colors: ['#FFD54F', '#4DD0E1', '#FFFFFF'] },
    'oracle:ult':        { anim: 'vortex', dur: 1350, size: 'wide', scale: 0.68, shake: 1, colors: ['#00E5FF', '#FFE082', '#FF5252'] },
    'stoneguard:skill1': { anim: 'rise',   dur: 1050, size: 'tile', scale: 2.0, shake: 1, colors: ['#FFB300', '#90A4AE', '#FFF8E1'] },
    'stoneguard:ult':    { anim: 'rise',   dur: 1350, size: 'wide', scale: 0.76, shake: 2, colors: ['#FFAB00', '#FF3D00', '#FFD54F'] },
    'ironcavalry:skill1':{ anim: 'slash',  dur: 1050, size: 'tile', scale: 2.5, shake: 1, colors: ['#E53935', '#FFD54F', '#FFFFFF'] },
    'ironcavalry:ult':   { anim: 'bloom',  dur: 1350, size: 'wide', scale: 0.82, shake: 2, colors: ['#C62828', '#FFD54F', '#00E676'] },
  };

  function cellToPct(r, c, rows, cols, isFlipped) {
    const vr = isFlipped ? (rows - 1 - r) : r;
    const vc = isFlipped ? (cols - 1 - c) : c;
    return {
      x: ((vc + 0.5) / cols) * 100,
      y: ((vr + 0.5) / rows) * 100,
    };
  }

  function microShake(containerEl, strong = false) {
    const host = containerEl?.closest('.board-wrap, .sdm-stage');
    if (!host) return;
    const cls = strong ? 'vfx40-shake-heavy' : 'vfx40-shake-light';
    host.classList.remove('vfx40-shake-light', 'vfx40-shake-heavy');
    void host.offsetWidth;
    host.classList.add(cls);
    setTimeout(() => host.classList.remove(cls), strong ? 280 : 200);
  }

  function spawnFloatText(containerEl, x, y, text, tone = 'dmg', delayMs = 0, durMs = 950) {
    if (!containerEl || !text) return;
    setTimeout(() => {
      const el = document.createElement('div');
      el.className = `vfx40-float tone-${tone}`;
      el.style.left = `${x}%`;
      el.style.top = `${y}%`;
      el.innerHTML = `<span>${text}</span>`;
      containerEl.appendChild(el);
      setTimeout(() => { if (el.parentNode === containerEl) el.remove(); }, durMs + 80);
    }, delayMs);
  }

  // 60 FPS HTML5 Canvas 2D Additive Spark Burst around (pctX, pctY)
  function spawnCanvasSparks(containerEl, pctX, pctY, colors, count = 28, durMs = 950) {
    if (!containerEl) return;
    const rect = containerEl.getBoundingClientRect();
    const w = Math.max(200, Math.round(rect.width || 420));
    const h = Math.max(160, Math.round(rect.height || 360));
    const canvas = document.createElement('canvas');
    canvas.className = 'vfx40-spark-canvas';
    canvas.width = w;
    canvas.height = h;
    containerEl.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    if (!ctx) { canvas.remove(); return; }

    const cx = (pctX / 100) * w;
    const cy = (pctY / 100) * h;
    const parts = [];
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const spd = 1.6 + Math.random() * 4.8;
      parts.push({
        x: cx + (Math.random() - 0.5) * 16,
        y: cy + (Math.random() - 0.5) * 16,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (Math.random() * 1.2),
        size: 2.2 + Math.random() * 4.4,
        color: colors[i % colors.length],
        life: 0.55 + Math.random() * 0.45,
      });
    }

    const start = performance.now();
    function tick(now) {
      const t = (now - start) / durMs;
      if (t >= 1) {
        if (canvas.parentNode === containerEl) canvas.remove();
        return;
      }
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < parts.length; i++) {
        const pt = parts[i];
        const lt = t / pt.life;
        if (lt >= 1) continue;
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.vx *= 0.965;
        pt.vy *= 0.965;
        const alpha = (1 - lt) * 0.95;
        const rad = pt.size * (1 - lt * 0.55);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, rad, 0, Math.PI * 2);
        ctx.fill();
        // Bright white core for crisp sparkle
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, rad * 0.42, 0, Math.PI * 2);
        ctx.fill();
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  // Preload cache for instant 0-latency playback
  const spriteCache = new Map();
  function getSpriteUrl(heroId, slot) {
    const key = `${heroId}_${slot}`;
    const url = `assets/vfx/${key}.png?v=16.1.0`;
    if (!spriteCache.has(key)) {
      const img = new Image();
      img.src = url;
      spriteCache.set(key, img);
    }
    return url;
  }

  function play(heroId, slot, opts = {}) {
    const key = `${heroId}:${slot}`;
    const prof = SKILL_PROFILES[key];
    const el = opts.containerEl || document.getElementById('board-cinema-fx');
    if (!prof || !el) return;

    const rows = opts.rows || 10;
    const cols = opts.cols || 9;
    const isFlipped = typeof opts.isFlipped === 'boolean' ? opts.isFlipped : Boolean(window.__isBoardFlipped?.());
    const toPct = (pt) => {
      if (!pt) return null;
      if (typeof pt.x === 'number' && typeof pt.y === 'number') return pt;
      return cellToPct(pt.r, pt.c, rows, cols, isFlipped);
    };

    const p1 = toPct(opts.p1) || { x: 50, y: 50 };
    const isFull = prof.size === 'full';
    const isWide = prof.size === 'wide';

    // Anchor center: full-board Ults center cleanly on board; targeted skills anchor right on the target piece!
    const ax = isFull ? 50 : Math.max(16, Math.min(84, p1.x));
    const ay = isFull ? 50 : Math.max(18, Math.min(82, p1.y));

    // Compute responsive sprite box width (% of board width)
    const tileW = 100 / cols;
    const widthPct = isFull
      ? Math.round(prof.scale * 100)
      : isWide
        ? Math.round(prof.scale * 100)
        : Math.min(92, Math.round(tileW * prof.scale));

    // Clear previous sprite in demo mode so loops stay razor-clean
    if (opts.containerEl && opts.containerEl.id === 'sdm-cinema-fx') {
      el.innerHTML = '';
    }

    const wrap = document.createElement('div');
    wrap.className = `vfx40-sprite-wrap anim-${prof.anim}`;
    wrap.style.left = `${ax}%`;
    wrap.style.top = `${ay}%`;
    wrap.style.width = `${widthPct}%`;
    wrap.style.setProperty('--v40-dur', `${prof.dur}ms`);
    wrap.style.setProperty('--v40-glow', prof.colors[0]);

    const img = document.createElement('img');
    img.className = 'vfx40-sprite-img';
    img.src = getSpriteUrl(heroId, slot);
    img.alt = '';
    img.draggable = false;
    wrap.appendChild(img);
    el.appendChild(wrap);

    // Impact flash + micro-shake + 60 FPS additive sparks
    const impactDelay = prof.anim === 'drop' ? 240 : 120;
    if (prof.shake > 0) {
      setTimeout(() => microShake(el, prof.shake >= 2), impactDelay);
    }
    setTimeout(() => {
      spawnCanvasSparks(el, ax, ay, prof.colors, isFull ? 38 : 26, Math.min(1050, prof.dur * 0.8));
    }, impactDelay);

    setTimeout(() => {
      if (wrap.parentNode === el) wrap.remove();
    }, prof.dur + 120);
  }

  window.HeroVFX40 = {
    play,
    microShake,
    spawnFloatText,
    spawnCanvasSparks,
    cellToPct,
    preload(heroId) {
      if (!heroId) return;
      getSpriteUrl(heroId, 'skill1');
      getSpriteUrl(heroId, 'ult');
    },
  };
})();
