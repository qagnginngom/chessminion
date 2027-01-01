// ==================== ĐÔNG TÂY ĐỐI QUYẾT v16.2.0: DIRECTION-SYNCED HD SPRITE + 60 FPS CANVAS VFX ENGINE ====================
// All 40 HD painterly transparent sprites auto-orient (rotate / flip / midpoint-align) to match the exact piece movement & cast direction!
(() => {
  'use strict';

  // dirMode:
  //   'forward_down' -> sprite arrow points DOWN (+Y); flip vertically when caster moves UP (-Y)
  //   'forward_up'   -> sprite arrow points UP (-Y); flip vertically when caster moves DOWN (+Y)
  //   'p1_to_p2'     -> sprite connects p1 -> p2; place at midpoint & rotate from baseDeg to atan2(dy, dx)
  //   'half_bottom'  -> full-board ult drawn for bottom side; flip vertically when top side casts
  //   'none'         -> symmetric / omnidirectional
  const SKILL_PROFILES = {
    'lubu:skill1':       { anim: 'vortex', dur: 1150, size: 'tile', scale: 2.3, shake: 0, dirMode: 'forward_down', colors: ['#FFD54F', '#FF8F00', '#E53935'] },
    'lubu:ult':          { anim: 'bloom',  dur: 1550, size: 'full', scale: 0.92, shake: 1, dirMode: 'half_bottom', colors: ['#FFC107', '#E53935', '#FFF8E1'] },
    'dragonlord:skill1': { anim: 'bloom',  dur: 1100, size: 'tile', scale: 2.2, shake: 1, dirMode: 'forward_up', colors: ['#8E24AA', '#CE93D8', '#FFD54F'] },
    'dragonlord:ult':    { anim: 'drop',   dur: 1650, size: 'wide', scale: 0.72, shake: 2, dirMode: 'none', colors: ['#D500F9', '#6A1B9A', '#E9D5FF'] },
    'vampire:skill1':    { anim: 'bloom',  dur: 1200, size: 'wide', scale: 0.56, shake: 0, dirMode: 'p1_to_p2', baseDeg: 35, colors: ['#FF1744', '#FF8A80', '#69F0AE'] },
    'vampire:ult':       { anim: 'bloom',  dur: 1550, size: 'full', scale: 0.92, shake: 1, dirMode: 'half_bottom', colors: ['#FF5252', '#880E4F', '#69F0AE'] },
    'berserker:skill1':  { anim: 'bloom',  dur: 1150, size: 'tile', scale: 2.6, shake: 1, dirMode: 'none', colors: ['#FFD600', '#FF6D00', '#D50000'] },
    'berserker:ult':     { anim: 'rise',   dur: 1450, size: 'full', scale: 0.88, shake: 2, dirMode: 'none', colors: ['#FF3D00', '#FFAB00', '#FEF08A'] },
    'valkyrie:skill1':   { anim: 'bloom',  dur: 1000, size: 'tile', scale: 2.1, shake: 0, dirMode: 'none', colors: ['#ECEFF1', '#FFD180', '#FF5252'] },
    'valkyrie:ult':      { anim: 'drop',   dur: 1450, size: 'wide', scale: 0.76, shake: 2, dirMode: 'none', colors: ['#FFE082', '#4FC3F7', '#FFFFFF'] },
    'frostqueen:skill1': { anim: 'vortex', dur: 1000, size: 'tile', scale: 1.9, shake: 0, dirMode: 'none', colors: ['#26C6DA', '#E0F7FA', '#FFFFFF'] },
    'frostqueen:ult':    { anim: 'bloom',  dur: 1500, size: 'full', scale: 0.94, shake: 1, dirMode: 'half_bottom', colors: ['#0288D1', '#80DEEA', '#FFFFFF'] },
    'paladin:skill1':    { anim: 'bloom',  dur: 1050, size: 'tile', scale: 2.1, shake: 0, dirMode: 'none', colors: ['#FFECB3', '#FFD54F', '#00E676'] },
    'paladin:ult':       { anim: 'drop',   dur: 1600, size: 'wide', scale: 0.64, shake: 1, dirMode: 'none', colors: ['#FFF176', '#FFB300', '#FFFFFF'] },
    'healer:skill1':     { anim: 'bloom',  dur: 1100, size: 'tile', scale: 2.3, shake: 0, dirMode: 'none', colors: ['#00E676', '#B9F6CA', '#FFFFFF'] },
    'healer:ult':        { anim: 'bloom',  dur: 1500, size: 'full', scale: 0.94, shake: 0, dirMode: 'half_bottom', colors: ['#1DE9B6', '#69F0AE', '#FFD54F'] },
    'wukong:skill1':     { anim: 'slash',  dur: 1050, size: 'wide', scale: 0.46, shake: 0, dirMode: 'p1_to_p2', baseDeg: 25, colors: ['#FFD54F', '#FFFDE7', '#FF5252'] },
    'wukong:ult':        { anim: 'vortex', dur: 1300, size: 'tile', scale: 2.4, shake: 1, dirMode: 'none', colors: ['#FFC107', '#1E88E5', '#FFFFFF'] },
    'ronin:skill1':      { anim: 'vortex', dur: 1050, size: 'wide', scale: 0.62, shake: 0, dirMode: 'p1_to_p2', baseDeg: 0, colors: ['#1DE9B6', '#80D8FF', '#FFFFFF'] },
    'ronin:ult':         { anim: 'slash',  dur: 1350, size: 'full', scale: 0.94, shake: 1, dirMode: 'none', colors: ['#00E5FF', '#E0F7FA', '#FFFFFF'] },
    'cultivator:skill1': { anim: 'drop',   dur: 1100, size: 'tile', scale: 2.3, shake: 1, dirMode: 'none', colors: ['#26A69A', '#FFE082', '#FFF8E1'] },
    'cultivator:ult':    { anim: 'bloom',  dur: 1400, size: 'wide', scale: 0.72, shake: 1, dirMode: 'none', colors: ['#4DB6AC', '#FFD54F', '#FFFFFF'] },
    'archmage:skill1':   { anim: 'vortex', dur: 1100, size: 'wide', scale: 0.56, shake: 0, dirMode: 'none', colors: ['#00B0FF', '#7C4DFF', '#FFD54F'] },
    'archmage:ult':      { anim: 'vortex', dur: 1750, size: 'full', scale: 0.96, shake: 1, dirMode: 'none', colors: ['#40C4FF', '#FFE082', '#FFFFFF'] },
    'shadow:skill1':     { anim: 'vortex', dur: 950,  size: 'tile', scale: 1.9, shake: 0, dirMode: 'none', colors: ['#E040FB', '#7C4DFF', '#4A148C'] },
    'shadow:ult':        { anim: 'slash',  dur: 1050, size: 'tile', scale: 2.5, shake: 2, dirMode: 'none', colors: ['#D500F9', '#FF1744', '#FFFFFF'] },
    'empress:skill1':    { anim: 'rise',   dur: 1050, size: 'tile', scale: 2.1, shake: 0, dirMode: 'none', colors: ['#FF6D00', '#FFD600', '#D84315'] },
    'empress:ult':       { anim: 'slash',  dur: 1500, size: 'wide', scale: 0.76, shake: 2, dirMode: 'p1_to_p2', baseDeg: 0, colors: ['#FF3D00', '#FFC400', '#FEF08A'] },
    'thunderlord:skill1':{ anim: 'vortex', dur: 1000, size: 'tile', scale: 1.9, shake: 0, dirMode: 'none', colors: ['#7C4DFF', '#40C4FF', '#FFD74F'] },
    'thunderlord:ult':   { anim: 'drop',   dur: 1500, size: 'wide', scale: 0.56, shake: 2, dirMode: 'none', colors: ['#FFFFFF', '#FFD600', '#AA00FF'] },
    'venom:skill1':      { anim: 'vortex', dur: 1100, size: 'tile', scale: 2.2, shake: 0, dirMode: 'none', colors: ['#76FF03', '#8E24AA', '#CCFF90'] },
    'venom:ult':         { anim: 'bloom',  dur: 1450, size: 'full', scale: 0.86, shake: 1, dirMode: 'none', colors: ['#64DD17', '#6A1B9A', '#D500F9'] },
    'wuchang:skill1':    { anim: 'vortex', dur: 1150, size: 'tile', scale: 2.4, shake: 1, dirMode: 'none', colors: ['#ECEFF1', '#00E5FF', '#FFD54F'] },
    'wuchang:ult':       { anim: 'bloom',  dur: 1500, size: 'wide', scale: 0.78, shake: 1, dirMode: 'none', colors: ['#18FFFF', '#7E57C2', '#FFFFFF'] },
    'oracle:skill1':     { anim: 'vortex', dur: 1050, size: 'tile', scale: 2.0, shake: 0, dirMode: 'none', colors: ['#FFD54F', '#4DD0E1', '#FFFFFF'] },
    'oracle:ult':        { anim: 'vortex', dur: 1350, size: 'wide', scale: 0.56, shake: 1, dirMode: 'p1_to_p2', baseDeg: 0, colors: ['#00E5FF', '#FFE082', '#FF5252'] },
    'stoneguard:skill1': { anim: 'rise',   dur: 1050, size: 'tile', scale: 2.0, shake: 1, dirMode: 'none', colors: ['#FFB300', '#90A4AE', '#FFF8E1'] },
    'stoneguard:ult':    { anim: 'rise',   dur: 1350, size: 'wide', scale: 0.72, shake: 2, dirMode: 'none', colors: ['#FFAB00', '#FF3D00', '#FFD54F'] },
    'ironcavalry:skill1':{ anim: 'slash',  dur: 1050, size: 'tile', scale: 2.5, shake: 1, dirMode: 'forward_up', colors: ['#E53935', '#FFD54F', '#FFFFFF'] },
    'ironcavalry:ult':   { anim: 'bloom',  dur: 1350, size: 'wide', scale: 0.82, shake: 2, dirMode: 'half_bottom', colors: ['#C62828', '#FFD54F', '#00E676'] },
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
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, rad * 0.42, 0, Math.PI * 2);
        ctx.fill();
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  const spriteCache = new Map();
  function getSpriteUrl(heroId, slot) {
    const key = `${heroId}_${slot}`;
    const url = `assets/vfx/${key}.png?v=16.2.0`;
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
    const side = opts.side || 'chess';
    // Visually moving UP (-Y on screen) when chess on unflipped board, or xiangqi on flipped board
    const movingUpOnScreen = (side === 'chess') !== isFlipped;

    const toPct = (pt) => {
      if (!pt) return null;
      if (typeof pt.x === 'number' && typeof pt.y === 'number') return pt;
      return cellToPct(pt.r, pt.c, rows, cols, isFlipped);
    };

    const p1 = toPct(opts.p1) || { x: 50, y: 50 };
    const p2 = toPct(opts.p2);
    const isFull = prof.size === 'full';
    const isWide = prof.size === 'wide';

    // Compute synchronized anchor (ax, ay) and directional transform (imgTransform)
    let ax = isFull ? 50 : Math.max(14, Math.min(86, p1.x));
    let ay = isFull ? 50 : Math.max(16, Math.min(84, p1.y));
    let imgTransform = '';
    const tileW = 100 / cols;
    let widthPct = isFull
      ? Math.round(prof.scale * 100)
      : isWide
        ? Math.round(prof.scale * 100)
        : Math.min(92, Math.round(tileW * prof.scale));

    if (prof.dirMode === 'forward_down') {
      // Sprite arrow points DOWN; flip vertically if piece moves UP, and shift center slightly ahead of piece
      if (movingUpOnScreen) {
        imgTransform = 'scaleY(-1)';
        ay = Math.max(14, p1.y - (100 / rows) * 0.55);
      } else {
        ay = Math.min(86, p1.y + (100 / rows) * 0.55);
      }
    } else if (prof.dirMode === 'forward_up') {
      // Sprite arrow/charge points UP; flip vertically if piece moves DOWN
      if (p2) {
        ax = (p1.x + p2.x) / 2;
        ay = (p1.y + p2.y) / 2;
      }
      if (!movingUpOnScreen) {
        imgTransform = 'scaleY(-1)';
      }
    } else if (prof.dirMode === 'p1_to_p2' && p2) {
      // Align sprite directly along p1 -> p2 vector at exact midpoint!
      ax = Math.max(14, Math.min(86, (p1.x + p2.x) / 2));
      ay = Math.max(16, Math.min(84, (p1.y + p2.y) / 2));
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const dist = Math.hypot(dx, dy);
      const deg = (Math.atan2(dy, dx) * 180) / Math.PI - (prof.baseDeg || 0);
      imgTransform = `rotate(${deg.toFixed(1)}deg)`;
      if (dist > 8) {
        widthPct = Math.max(30, Math.min(92, Math.round(dist * 1.45)));
      }
    } else if (prof.dirMode === 'half_bottom') {
      // Flip full-board ult vertically when top side casts it
      if (!movingUpOnScreen) {
        imgTransform = 'scaleY(-1)';
      }
    }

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
    if (imgTransform) img.style.transform = imgTransform;
    img.alt = '';
    img.draggable = false;
    wrap.appendChild(img);
    el.appendChild(wrap);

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
