// ==================== ĐÔNG TÂY ĐỐI QUYẾT v18.0.0: 5-SKILL WEBP CINEMA VFX ENGINE ====================
// Faithful port of chessminion_5_VFX_demos_pack (16 original .webp sprites in assets/vfx5/).
// - Zero geometric canvas stand-ins for these 5 skills!
// - Strict mix-blend-mode: screen stacking-context discipline (no opacity/transform/z-index on wrapper).
// - True transparent Alpha WebPs for Lữ Bố (aura_alpha, slash_alpha, burst_alpha) & Ngộ Không (puff_alpha).
// - Hitstop (45-60ms) + micro-shake + radial flash + floating callouts + exact DOM getBoundingClientRect() anchoring.
// - Lazy preload ONLY for heroes chosen in the current match or opened in Hero Codex demo.
(() => {
  'use strict';

  const BASE = 'assets/vfx5/';
  const MANIFEST = {
    lubu: [
      'lu_bo/aura_alpha.webp',
      'lu_bo/slash_alpha.webp',
      'lu_bo/burst_alpha.webp',
    ],
    dragonlord: [
      'hac_long/dragon_head.webp',
      'hac_long/impact_burst.webp',
      'hac_long/void_sigil.webp',
    ],
    wukong: [
      'ngo_khong/cloud.webp',
      'ngo_khong/puff_alpha.webp',
      'ngo_khong/ring.webp',
    ],
    shadow: [
      'anh_su/sigil.webp',
      'anh_su/slash.webp',
      'anh_su/cross.webp',
    ],
    thunderlord: [
      'loi_than/sigil.webp',
      'loi_than/bolt_a.webp',
      'loi_than/bolt_b.webp',
      'loi_than/impact.webp',
    ],
  };

  const SKILLS = {
    'lubu:ult': { dur: 1500, impactAt: 700 },
    'dragonlord:ult': { dur: 2100, impactAt: 1020 },
    'wukong:skill1': { dur: 980, impactAt: 680 },
    'shadow:ult': { dur: 1080, impactAt: 320 },
    'thunderlord:ult': { dur: 1550, impactAt: 560 },
  };

  const imgCache = new Map();
  const preloadedHeroes = new Set();

  function loadImg(rel) {
    if (imgCache.has(rel)) return imgCache.get(rel);
    const img = new Image();
    img.decoding = 'async';
    img.src = BASE + rel;
    imgCache.set(rel, img);
    return img;
  }

  function preload(heroId) {
    const list = MANIFEST[heroId];
    if (!list || preloadedHeroes.has(heroId)) return;
    preloadedHeroes.add(heroId);
    list.forEach(loadImg);
  }

  function hasSkill(heroId, slot) {
    return Boolean(SKILLS[`${heroId}:${slot}`]);
  }

  function getDuration(heroId, slot) {
    return SKILLS[`${heroId}:${slot}`]?.dur || 0;
  }

  // ==================== MATH & HELPERS ====================
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
  const easeOutQuint = (t) => 1 - Math.pow(1 - t, 5);
  const easeInCubic = (t) => t * t * t;
  const easeInOutQuad = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

  function getBox(containerEl) {
    const rect = containerEl.getBoundingClientRect();
    return { rect, w: Math.max(120, rect.width), h: Math.max(120, rect.height) };
  }

  function findBoardEl(containerEl) {
    if (containerEl && containerEl.id === 'sdm-cinema-fx') return document.getElementById('sdm-board');
    return document.getElementById('board');
  }

  function getCellPx(containerEl, r, c, rows, cols, isFlipped) {
    const { rect: cRect, w, h } = getBox(containerEl);
    const boardEl = findBoardEl(containerEl);
    const vr = isFlipped ? (rows - 1 - r) : r;
    const vc = isFlipped ? (cols - 1 - c) : c;
    if (boardEl && boardEl.children && vr >= 0 && vr < rows && vc >= 0 && vc < cols) {
      const cell = boardEl.children[vr * cols + vc];
      if (cell) {
        const b = cell.getBoundingClientRect();
        if (b.width > 4 && b.height > 4) {
          return {
            x: b.left - cRect.left + b.width * 0.5,
            y: b.top - cRect.top + b.height * 0.5,
            tile: Math.min(b.width, b.height),
          };
        }
      }
    }
    const tile = Math.min(w / cols, h / rows);
    return { x: ((vc + 0.5) / cols) * w, y: ((vr + 0.5) / rows) * h, tile };
  }

  function getCellEl(containerEl, r, c, rows, cols, isFlipped) {
    const boardEl = findBoardEl(containerEl);
    if (!boardEl || !boardEl.children) return null;
    const vr = isFlipped ? (rows - 1 - r) : r;
    const vc = isFlipped ? (cols - 1 - c) : c;
    if (vr < 0 || vr >= rows || vc < 0 || vc >= cols) return null;
    return boardEl.children[vr * cols + vc] || null;
  }

  function makeCanvas(containerEl, w, h, zIndex) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const c = document.createElement('canvas');
    c.className = 'vfx5-canvas';
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
    c.style.width = `${w}px`;
    c.style.height = `${h}px`;
    c.style.zIndex = String(zIndex);
    containerEl.appendChild(c);
    const ctx = c.getContext('2d');
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { el: c, ctx };
  }

  function makeImg(containerEl, rel, className, zIndex, screenBlend = false) {
    const img = document.createElement('img');
    img.src = BASE + rel;
    img.alt = '';
    img.decoding = 'async';
    img.draggable = false;
    img.className = `vfx5-sprite ${className}${screenBlend ? ' vfx5-screen' : ''}`;
    img.style.zIndex = String(zIndex);
    img.style.opacity = '0';
    containerEl.appendChild(img);
    return img;
  }

  function makeDiv(containerEl, className, zIndex, html = '') {
    const d = document.createElement('div');
    d.className = className;
    d.style.zIndex = String(zIndex);
    if (html) d.innerHTML = html;
    containerEl.appendChild(d);
    return d;
  }

  function makeShakeHost(containerEl) {
    const isDemo = containerEl && containerEl.id === 'sdm-cinema-fx';
    return isDemo ? document.getElementById('sdm-board') : document.getElementById('board');
  }

  function makeSession(containerEl, onDone) {
    const nodes = [];
    let rafId = 0;
    let closed = false;
    const shakeHost = makeShakeHost(containerEl);
    const track = (el) => { if (el) nodes.push(el); return el; };
    const cleanup = () => {
      if (closed) return;
      closed = true;
      if (rafId) cancelAnimationFrame(rafId);
      nodes.forEach((n) => { if (n && n.parentNode) n.parentNode.removeChild(n); });
      if (shakeHost) shakeHost.style.transform = '';
      onDone?.();
    };
    const setRaf = (id) => { rafId = id; };
    return { track, cleanup, setRaf, shakeHost, isClosed: () => closed };
  }

  // ==================== 1. LỮ BỐ — VÔ SONG LOẠN VŨ (ALPHA WEBP) ====================
  function playLuBuUlt(ctxObj) {
    const { containerEl, w, h, allies, p1, onImpact, onDone } = ctxObj;
    const ses = makeSession(containerEl, onDone);
    const tile = p1.tile;
    const DURATION = 1.50;

    const vignette = ses.track(makeDiv(containerEl, 'vfx5-vignette vfx5-vig-fire', 24));
    const flash = ses.track(makeDiv(containerEl, 'vfx5-flash vfx5-flash-fire', 34));
    const fx = makeCanvas(containerEl, w, h, 28);
    ses.track(fx.el);

    const targets = allies.length ? allies.slice(0, 8) : [p1];
    const auraEls = targets.map((a) => {
      const im = ses.track(makeImg(containerEl, 'lu_bo/aura_alpha.webp', 'vfx5-lubu-aura', 27, false));
      const sz = a.tile * 1.58;
      im.style.width = `${sz}px`;
      im.style.height = `${sz}px`;
      im.style.left = `${a.x}px`;
      im.style.top = `${a.y}px`;
      return im;
    });

    const slashImg = ses.track(makeImg(containerEl, 'lu_bo/slash_alpha.webp', 'vfx5-centered', 31, false));
    const burstImg = ses.track(makeImg(containerEl, 'lu_bo/burst_alpha.webp', 'vfx5-centered', 30, false));
    slashImg.style.left = `${w * 0.5}px`;
    slashImg.style.top = `${h * 0.54}px`;
    burstImg.style.left = `${w * 0.5}px`;
    burstImg.style.top = `${h * 0.54}px`;

    const x2Text = ses.track(makeDiv(containerEl, 'vfx5-x2-text', 35, '×2'));
    x2Text.style.left = `${w * 0.5}px`;
    x2Text.style.top = `${h * 0.50}px`;
    x2Text.style.fontSize = `${Math.max(54, Math.round(tile * 1.75))}px`;

    const particles = [];
    const spawnEmbers = (x, y, n = 14, spdMax = 180) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 40 + Math.random() * spdMax;
        particles.push({
          x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 30,
          r: 1.8 + Math.random() * 3.8,
          age: 0, life: 0.45 + Math.random() * 0.45,
          col: i % 3 === 0 ? '#fff8e1' : (i % 2 === 0 ? '#ffc107' : '#ff3d00'),
        });
      }
    };

    const ignited = targets.map(() => false);
    let t = 0;
    let hitstop = 0;
    let peakDone = false;
    let last = performance.now();

    function loop(now) {
      if (ses.isClosed()) return;
      const rawDt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (hitstop > 0) hitstop -= rawDt;
      else t += rawDt;

      // Vignette
      let va = 0;
      if (t < 0.24) va = easeOutCubic(t / 0.24) * 0.72;
      else if (t < 1.12) va = 0.72;
      else va = (1 - easeOutCubic(clamp((t - 1.12) / 0.36))) * 0.72;
      vignette.style.opacity = va.toFixed(3);

      // Ignite allied dual auras
      targets.forEach((pos, i) => {
        const trigT = 0.24 + i * 0.06;
        if (t >= trigT && !ignited[i]) {
          ignited[i] = true;
          spawnEmbers(pos.x, pos.y, 12, 110);
        }
        const aEl = auraEls[i];
        if (t >= trigT) {
          const lt = clamp((t - trigT) / 0.25);
          const fadeOut = t > 1.12 ? 1 - clamp((t - 1.12) / 0.36) : 1;
          const sc = lerp(0.4, 1.08, easeOutQuint(lt));
          const rot = (t * 140 + i * 45).toFixed(1);
          aEl.style.opacity = (lt * fadeOut).toFixed(3);
          aEl.style.transform = `translate(-50%, -50%) scale(${sc.toFixed(3)}) rotate(${rot}deg)`;
        }
      });

      // Peak burst & onImpact at 0.70s
      if (t >= 0.70 && !peakDone) {
        peakDone = true;
        hitstop = 0.05;
        spawnEmbers(w * 0.5, h * 0.54, 48, 250);
        onImpact?.();
      }

      // Twin crossed flame halberd slash
      if (t >= 0.66 && t <= 1.18) {
        const u = clamp((t - 0.66) / 0.52);
        const sc = lerp(0.45, 1.55, easeOutQuint(u));
        const op = u < 0.2 ? 1 : 1 - easeOutCubic((u - 0.2) / 0.8);
        const sz = tile * 4.8;
        slashImg.style.width = `${sz}px`;
        slashImg.style.height = `${sz}px`;
        slashImg.style.opacity = clamp(op).toFixed(3);
        slashImg.style.transform = `translate(-50%, -50%) scale(${sc.toFixed(3)}) rotate(${lerp(-18, 12, u).toFixed(1)}deg)`;
      } else {
        slashImg.style.opacity = '0';
      }

      // Central fiery shockwave burst
      if (t >= 0.70 && t <= 1.24) {
        const u = clamp((t - 0.70) / 0.54);
        const sc = lerp(0.32, 1.95, easeOutQuint(u));
        const op = u < 0.16 ? 1 : 1 - easeOutCubic((u - 0.16) / 0.84);
        const sz = tile * 4.2;
        burstImg.style.width = `${sz}px`;
        burstImg.style.height = `${sz}px`;
        burstImg.style.opacity = clamp(op).toFixed(3);
        burstImg.style.transform = `translate(-50%, -50%) scale(${sc.toFixed(3)})`;
      } else {
        burstImg.style.opacity = '0';
      }

      // Giant ×2 pop
      if (t >= 0.72 && t <= 1.44) {
        const u = clamp((t - 0.72) / 0.72);
        let sc = 1, op = 1, lift = 0;
        if (u < 0.24) { sc = lerp(0.3, 1.24, easeOutQuint(u / 0.24)); op = u / 0.24; }
        else if (u < 0.65) { sc = lerp(1.24, 1.0, (u - 0.24) / 0.41); }
        else { const f = (u - 0.65) / 0.35; op = 1 - f; lift = f * 18; }
        x2Text.style.opacity = clamp(op).toFixed(3);
        x2Text.style.transform = `translate(-50%, calc(-50% - ${lift.toFixed(1)}px)) scale(${sc.toFixed(3)})`;
      } else {
        x2Text.style.opacity = '0';
      }

      // Flash + board shake
      if (t >= 0.70 && t <= 0.96) {
        const fu = clamp((t - 0.70) / 0.12);
        flash.style.opacity = t < 0.82 ? ((1 - fu) * 0.68).toFixed(3) : '0';
        const amp = (1 - clamp((t - 0.70) / 0.26)) * 8;
        if (ses.shakeHost) {
          ses.shakeHost.style.transform = `translate(${((Math.random() - 0.5) * 2 * amp).toFixed(1)}px, ${((Math.random() - 0.5) * 2 * amp).toFixed(1)}px)`;
        }
      } else {
        flash.style.opacity = '0';
        if (ses.shakeHost) ses.shakeHost.style.transform = '';
      }

      // Infinity fire ribbon + glowing embers on Canvas
      const c2 = fx.ctx;
      if (c2) {
        c2.clearRect(0, 0, w, h);
        if (t >= 0.22 && t <= 0.84) {
          const u = Math.min(1, (t - 0.22) / 0.45);
          const fade = t < 0.64 ? 1 : 1 - (t - 0.64) / 0.2;
          const cx = w * 0.5, cy = h * 0.62;
          const rx = w * 0.36, ry = h * 0.14;
          const steps = 64;
          const end = Math.floor(u * steps);
          c2.save();
          c2.globalAlpha = fade;
          c2.lineCap = 'round';
          c2.strokeStyle = '#ff5722';
          c2.lineWidth = Math.max(6, tile * 0.18);
          c2.beginPath();
          for (let i = 0; i <= end; i++) {
            const s = (i / steps) * Math.PI * 2;
            const px = cx + Math.sin(s) * rx;
            const py = cy + Math.sin(s * 2) * ry * 0.72;
            if (i === 0) c2.moveTo(px, py);
            else c2.lineTo(px, py);
          }
          c2.stroke();
          c2.strokeStyle = '#fff8e1';
          c2.lineWidth = Math.max(2, tile * 0.06);
          c2.stroke();
          c2.restore();
        }
        c2.save();
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.age += rawDt;
          if (p.age >= p.life) { particles.splice(i, 1); continue; }
          p.x += p.vx * rawDt; p.y += p.vy * rawDt;
          p.vx *= 0.94; p.vy *= 0.94;
          const a = 1 - p.age / p.life;
          c2.globalAlpha = a;
          c2.fillStyle = p.col;
          c2.beginPath();
          c2.arc(p.x, p.y, p.r * a + 0.5, 0, Math.PI * 2);
          c2.fill();
        }
        c2.restore();
      }

      if (t >= DURATION) {
        ses.cleanup();
        return;
      }
      ses.setRaf(requestAnimationFrame(loop));
    }
    ses.setRaf(requestAnimationFrame(loop));
  }

  // ==================== 2. HẮC LONG ĐẾ VƯƠNG — HẮC LONG THÔN THIÊN 3D ====================
  function playDragonlordUlt(ctxObj) {
    const { containerEl, w, h, p1, onImpact, onDone } = ctxObj;
    const ses = makeSession(containerEl, onDone);
    const tx = p1.x;
    const ty = p1.y;
    const tile = p1.tile;
    const DURATION = 2.10;
    const txPct = `${(tx / w) * 100}%`;
    const tyPct = `${(ty / h) * 100}%`;

    const vignette = ses.track(makeDiv(containerEl, 'vfx5-vignette vfx5-vig-void', 24));
    vignette.style.setProperty('--tx', txPct);
    vignette.style.setProperty('--ty', tyPct);

    const flash = ses.track(makeDiv(containerEl, 'vfx5-flash vfx5-flash-void', 34));
    flash.style.setProperty('--tx', txPct);
    flash.style.setProperty('--ty', tyPct);

    // Screen-blended black-bg sprites mounted directly inside un-isolated containerEl
    const sigilImg = ses.track(makeImg(containerEl, 'hac_long/void_sigil.webp', 'vfx5-centered', 26, true));
    const burstImg = ses.track(makeImg(containerEl, 'hac_long/impact_burst.webp', 'vfx5-centered', 32, true));
    sigilImg.style.left = txPct; sigilImg.style.top = tyPct;
    burstImg.style.left = txPct; burstImg.style.top = tyPct;

    const shadowLayer = makeCanvas(containerEl, w, h, 27);
    const dragonLayer = makeCanvas(containerEl, w, h, 30);
    ses.track(shadowLayer.el);
    ses.track(dragonLayer.el);

    const callout = ses.track(makeDiv(containerEl, 'vfx5-callout vfx5-co-void', 35, 'THÔN THIÊN!'));
    callout.style.left = txPct;
    callout.style.top = `${Math.max(8, ((ty - tile * 0.72) / h) * 100)}%`;

    const headImg = loadImg('hac_long/dragon_head.webp');
    const FOV = 700;
    const project3D = (wx, wy, wz) => {
      const cx = w * 0.5, cy = h * 0.5;
      const scale = FOV / Math.max(180, FOV - wz);
      return { x: cx + (wx - cx) * scale, y: cy + (wy - cy) * scale - wz * 0.34, scale };
    };
    function sampleDragonPath(u) {
      if (u <= 0) return { x: w * 0.05, y: h * 0.98, z: 40 };
      if (u <= 0.74) {
        const k = u / 0.74;
        const ang = lerp(Math.PI * 0.75, Math.PI * 2.55, k);
        const radX = lerp(w * 0.42, w * 0.16, k * k);
        const radY = lerp(h * 0.32, h * 0.14, k * k);
        const centerX = lerp(w * 0.5, tx, k * k);
        const centerY = lerp(h * 0.54, ty - h * 0.06, k * k);
        const z = 50 + Math.sin(k * Math.PI * 0.88) * 290 + Math.sin(k * Math.PI * 3) * 28;
        return { x: centerX + Math.cos(ang) * radX, y: centerY + Math.sin(ang) * radY, z };
      }
      if (u <= 1.0) {
        const pTop = sampleDragonPath(0.74);
        const k = easeInCubic((u - 0.74) / 0.26);
        return { x: lerp(pTop.x, tx, k), y: lerp(pTop.y, ty, k), z: lerp(pTop.z, 0, k) };
      }
      return { x: tx, y: ty, z: -(u - 1.0) * 340 };
    }

    const particles = [];
    const spawnTrail = (x, y, col, n) => {
      for (let i = 0; i < n; i++) {
        particles.push({
          x: x + (Math.random() - 0.5) * 20, y: y + (Math.random() - 0.5) * 20,
          vx: (Math.random() - 0.5) * 48, vy: (Math.random() - 0.5) * 48 - 18,
          r: 1.8 + Math.random() * 3.6, age: 0, life: 0.36 + Math.random() * 0.32,
          col: Math.random() < 0.35 ? '#f5d0fe' : col,
        });
      }
    };
    const spawnBurst = (x, y, n) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 70 + Math.random() * 330;
        particles.push({
          x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
          r: 2 + Math.random() * 4.5, age: 0, life: 0.48 + Math.random() * 0.55,
          col: i % 4 === 0 ? '#ffffff' : (i % 2 === 0 ? '#f0abfc' : '#d500f9'),
        });
      }
    };

    const NUM_SEGS = 34;
    function drawDragon(uHead, timeSec) {
      const sCtx = shadowLayer.ctx;
      const dCtx = dragonLayer.ctx;
      if (!sCtx || !dCtx) return;
      sCtx.clearRect(0, 0, w, h);
      dCtx.clearRect(0, 0, w, h);
      if (uHead <= 0.01) return;

      const segs = [];
      const spacing = 0.019;
      for (let i = 0; i < NUM_SEGS; i++) {
        const u = uHead - i * spacing;
        if (u <= 0 || u > 1.06) continue;
        const p3 = sampleDragonPath(u);
        if (p3.z < -24) continue;
        const pPrev = sampleDragonPath(u - 0.008);
        const pr = project3D(p3.x, p3.y, p3.z);
        const prPrev = project3D(pPrev.x, pPrev.y, pPrev.z);
        const angle = Math.atan2(pr.y - prPrev.y, pr.x - prPrev.x);
        const f = i / (NUM_SEGS - 1);
        const baseR = (tile * 0.44) * Math.sin(clamp(0.18 + (1 - f) * 0.82) * Math.PI * 0.72) * (1 - f * 0.68);
        const breathe = 1 + Math.sin(timeSec * 12 - i * 0.55) * 0.04;
        const r = Math.max(3, baseR * pr.scale * breathe);
        const vortexAlpha = p3.z < 0 ? clamp(1 + p3.z / 24) : 1;
        const tailFade = i > NUM_SEGS - 5 ? (NUM_SEGS - i) / 5 : 1;
        segs.push({ i, f, u, p3, pr, angle, r, alpha: vortexAlpha * tailFade });
      }
      if (!segs.length) return;

      // Cast 3D shadow on board
      sCtx.save();
      segs.forEach((s) => {
        if (s.p3.z <= 0) return;
        const hn = clamp(s.p3.z / 340);
        const shR = s.r * (0.95 + hn * 0.55);
        sCtx.fillStyle = `rgba(18, 6, 30, ${((0.36 - hn * 0.16) * s.alpha).toFixed(3)})`;
        sCtx.beginPath();
        sCtx.ellipse(s.p3.x + hn * 22, s.p3.y + hn * 14, shR * 1.15, shR * 0.78, s.angle, 0, Math.PI * 2);
        sCtx.fill();
      });
      sCtx.restore();

      const sorted = segs.slice().sort((a, b) => a.p3.z - b.p3.z);
      sorted.forEach((s) => {
        if (s.i === 0 && headImg.complete && headImg.naturalWidth > 0) return;
        const { x, y } = s.pr;
        const r = s.r;
        const nx = -Math.sin(s.angle);
        const ny = Math.cos(s.angle);
        dCtx.save();
        dCtx.globalAlpha = s.alpha;
        dCtx.fillStyle = 'rgba(138, 43, 226, 0.22)';
        dCtx.beginPath(); dCtx.arc(x, y, r * 1.38, 0, Math.PI * 2); dCtx.fill();

        if (s.i % 2 === 1 && s.i < NUM_SEGS - 3) {
          const finH = r * (0.85 + Math.sin(s.f * 9) * 0.2);
          const fx = x - nx * (r * 0.72), fy = y - ny * (r * 0.72);
          const tipX = fx - nx * finH - Math.cos(s.angle) * finH * 0.65;
          const tipY = fy - ny * finH - Math.sin(s.angle) * finH * 0.65;
          dCtx.fillStyle = '#d500f9';
          dCtx.beginPath();
          dCtx.moveTo(x - Math.cos(s.angle) * r * 0.45, y - Math.sin(s.angle) * r * 0.45);
          dCtx.lineTo(tipX, tipY);
          dCtx.lineTo(x + Math.cos(s.angle) * r * 0.3, y + Math.sin(s.angle) * r * 0.3);
          dCtx.closePath(); dCtx.fill();
        }

        const g = dCtx.createRadialGradient(x - r * 0.32 + nx * r * 0.15, y - r * 0.32 + ny * r * 0.15, r * 0.08, x, y, r * 1.05);
        g.addColorStop(0, '#5a3d7a');
        g.addColorStop(0.28, '#231630');
        g.addColorStop(0.75, '#0c0714');
        g.addColorStop(1, '#9c27b0');
        dCtx.fillStyle = g;
        dCtx.beginPath(); dCtx.arc(x, y, r, 0, Math.PI * 2); dCtx.fill();

        dCtx.strokeStyle = 'rgba(225, 110, 255, 0.72)';
        dCtx.lineWidth = Math.max(1, r * 0.12);
        dCtx.beginPath(); dCtx.arc(x, y, r * 0.92, s.angle - 1.15, s.angle + 1.15); dCtx.stroke();

        if (r > 6.5) {
          dCtx.fillStyle = 'rgba(216, 180, 254, 0.24)';
          for (const k of [-0.42, 0, 0.42]) {
            dCtx.beginPath(); dCtx.arc(x + nx * k * r, y + ny * k * r, r * 0.16, 0, Math.PI * 2); dCtx.fill();
          }
        }
        dCtx.restore();
      });

      if (segs.length > 4) {
        dCtx.save();
        dCtx.globalCompositeOperation = 'lighter';
        dCtx.strokeStyle = 'rgba(232, 121, 249, 0.85)';
        dCtx.lineWidth = 2.4;
        dCtx.beginPath();
        segs.forEach((s, idx) => {
          const jx = (Math.random() - 0.5) * s.r * 0.7;
          const jy = (Math.random() - 0.5) * s.r * 0.7;
          if (idx === 0) dCtx.moveTo(s.pr.x + jx, s.pr.y + jy);
          else dCtx.lineTo(s.pr.x + jx, s.pr.y + jy);
        });
        dCtx.stroke();
        dCtx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
        dCtx.lineWidth = 1;
        dCtx.stroke();
        dCtx.restore();
      }

      const headSeg = segs.find((s) => s.i === 0);
      if (headSeg && headImg.complete && headImg.naturalWidth > 0) {
        const hs = Math.max(46, tile * 2.55 * headSeg.pr.scale);
        dCtx.save();
        dCtx.globalAlpha = headSeg.alpha;
        dCtx.translate(headSeg.pr.x, headSeg.pr.y);
        if (Math.cos(headSeg.angle) < -0.15) {
          dCtx.rotate(headSeg.angle);
          dCtx.scale(1, -1);
          dCtx.rotate(-0.35);
        } else {
          dCtx.rotate(headSeg.angle - 0.35);
        }
        dCtx.shadowColor = '#d500f9';
        dCtx.shadowBlur = 22;
        dCtx.drawImage(headImg, -hs * 0.54, -hs * 0.50, hs, hs);
        dCtx.restore();
      }
      if (Math.random() < 0.8 && headSeg) {
        spawnTrail(headSeg.pr.x, headSeg.pr.y, '#e879f9', 2);
        const mid = segs[Math.min(segs.length - 1, 10)];
        if (mid) spawnTrail(mid.pr.x, mid.pr.y, '#9333ea', 1);
      }
    }

    let t = 0, hitstop = 0, hitDone = false, last = performance.now();
    function loop(now) {
      if (ses.isClosed()) return;
      const rawDt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (hitstop > 0) hitstop -= rawDt;
      else t += rawDt;

      let vigA = 0;
      if (t < 0.30) vigA = easeOutCubic(t / 0.30) * 0.84;
      else if (t < 1.62) vigA = 0.84;
      else vigA = (1 - easeInOutQuad(clamp((t - 1.62) / 0.45))) * 0.84;
      vignette.style.opacity = vigA.toFixed(3);

      // Void Sigil (screen blend)
      let sa = 0, ss = 0.25, rot = t * 145;
      if (t < 0.28) { const u = easeOutCubic(t / 0.28); sa = u; ss = lerp(0.25, 1.05, u); }
      else if (t < 1.02) { const u = (t - 0.28) / 0.74; sa = 1; ss = lerp(1.05, 1.38, u); rot = 40 + u * 310; }
      else if (t < 1.62) { const u = (t - 1.02) / 0.60; sa = 1; ss = lerp(1.38, 1.15, u); rot = 350 + u * 480; }
      else { const u = easeInCubic(clamp((t - 1.62) / 0.42)); sa = 1 - u; ss = lerp(1.15, 0.12, u); rot = 830 + u * 260; }
      const sSz = tile * 3.1;
      sigilImg.style.width = `${sSz}px`; sigilImg.style.height = `${sSz}px`;
      sigilImg.style.opacity = clamp(sa).toFixed(3);
      sigilImg.style.transform = `translate(-50%, -50%) scale(${ss.toFixed(3)}) rotate(${rot.toFixed(1)}deg)`;

      const uHead = t >= 0.18 ? (t - 0.18) / (1.02 - 0.18) : 0;
      drawDragon(uHead, t);

      // Render particles
      const dCtx = dragonLayer.ctx;
      if (dCtx) {
        dCtx.save();
        dCtx.globalCompositeOperation = 'lighter';
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.age += rawDt;
          if (p.age >= p.life) { particles.splice(i, 1); continue; }
          p.x += p.vx * rawDt; p.y += p.vy * rawDt;
          p.vx *= 0.94; p.vy *= 0.94;
          const a = 1 - p.age / p.life;
          dCtx.globalAlpha = a;
          dCtx.fillStyle = p.col;
          dCtx.beginPath(); dCtx.arc(p.x, p.y, p.r * (0.35 + 0.65 * a), 0, Math.PI * 2); dCtx.fill();
        }
        dCtx.restore();
      }

      if (t >= 1.02 && !hitDone) {
        hitDone = true;
        hitstop = 0.06;
        spawnBurst(tx, ty, 58);
        onImpact?.();
      }

      if (t >= 1.02 && t <= 1.56) {
        const u = clamp((t - 1.02) / 0.54);
        const bs = lerp(0.32, 2.0, easeOutQuint(u));
        const ba = u < 0.14 ? 1 : 1 - easeOutCubic((u - 0.14) / 0.86);
        const bSz = tile * 3.9;
        burstImg.style.width = `${bSz}px`; burstImg.style.height = `${bSz}px`;
        burstImg.style.opacity = clamp(ba).toFixed(3);
        burstImg.style.transform = `translate(-50%, -50%) scale(${bs.toFixed(3)}) rotate(${(u * 32).toFixed(1)}deg)`;
      } else {
        burstImg.style.opacity = '0';
      }

      if (t >= 1.02 && t <= 1.34) {
        const fu = clamp((t - 1.02) / 0.14);
        flash.style.opacity = (t < 1.16 ? (1 - fu) * 0.8 : 0).toFixed(3);
        const amp = (1 - clamp((t - 1.02) / 0.32)) * 11;
        if (ses.shakeHost) {
          ses.shakeHost.style.transform = `translate(${((Math.random() - 0.5) * 2 * amp).toFixed(1)}px, ${((Math.random() - 0.5) * 2 * amp).toFixed(1)}px)`;
        }
      } else {
        flash.style.opacity = '0';
        if (ses.shakeHost) ses.shakeHost.style.transform = '';
      }

      if (t >= 1.06 && t <= 1.88) {
        const u = clamp((t - 1.06) / 0.82);
        const lift = easeOutCubic(u) * 32;
        const ca = u < 0.14 ? u / 0.14 : 1 - clamp((u - 0.58) / 0.42);
        callout.style.opacity = clamp(ca).toFixed(3);
        callout.style.transform = `translate(-50%, calc(-50% - ${lift.toFixed(1)}px)) scale(${lerp(1.25, 1.0, Math.min(1, u * 3)).toFixed(3)})`;
      } else {
        callout.style.opacity = '0';
      }

      if (t >= DURATION) {
        ses.cleanup();
        return;
      }
      ses.setRaf(requestAnimationFrame(loop));
    }
    ses.setRaf(requestAnimationFrame(loop));
  }

  // ==================== 3. NGỘ KHÔNG — CÂN ĐẨU VÂN ====================
  function playWukongSkill1(ctxObj) {
    const { containerEl, w, h, p1, p2, rows, cols, isFlipped, rawP1, onImpact, onDone } = ctxObj;
    const ses = makeSession(containerEl, onDone);
    const sx = p1.x, sy = p1.y;
    const dest = p2 || { x: Math.min(w - p1.tile * 0.5, sx + p1.tile * 1.6), y: Math.max(p1.tile * 0.5, sy - p1.tile * 1.6), tile: p1.tile };
    const ex = dest.x, ey = dest.y;
    const tile = p1.tile;
    const DURATION = 0.98;

    const fx = makeCanvas(containerEl, w, h, 27);
    ses.track(fx.el);

    const shadowEl = ses.track(makeDiv(containerEl, 'vfx5-wk-shadow', 26));
    const cloudImg = ses.track(makeImg(containerEl, 'ngo_khong/cloud.webp', 'vfx5-centered', 29, true));
    const ringImg = ses.track(makeImg(containerEl, 'ngo_khong/ring.webp', 'vfx5-centered', 28, true));
    ringImg.style.left = `${ex}px`;
    ringImg.style.top = `${ey}px`;

    // Clone piece visually to ride the parabolic somersault cloud cleanly!
    const srcCell = rawP1 ? getCellEl(containerEl, rawP1.r, rawP1.c, rows, cols, isFlipped) : null;
    const srcPiece = srcCell?.querySelector('.piece, .sdm-piece');
    let rider = null;
    let hiddenPiece = null;
    if (srcPiece) {
      rider = ses.track(srcPiece.cloneNode(true));
      rider.style.position = 'absolute';
      rider.style.width = `${tile * 0.84}px`;
      rider.style.height = `${tile * 0.84}px`;
      rider.style.margin = '0';
      rider.style.pointerEvents = 'none';
      rider.style.zIndex = '31';
      rider.style.left = `${sx}px`;
      rider.style.top = `${sy}px`;
      rider.style.transform = 'translate(-50%, -50%) scale(1)';
      containerEl.appendChild(rider);
      hiddenPiece = srcPiece;
      hiddenPiece.style.visibility = 'hidden';
    }

    const callout = ses.track(makeDiv(containerEl, 'vfx5-callout vfx5-co-dmg', 35, '-20 HP'));
    callout.style.left = `${sx}px`;
    callout.style.top = `${Math.max(18, sy - tile * 0.65)}px`;

    const puffImg = loadImg('ngo_khong/puff_alpha.webp');
    const puffs = [];
    const sparks = [];
    const spawnPuff = (x, y, s = 1) => {
      puffs.push({
        x, y, vx: (Math.random() - 0.5) * 28, vy: (Math.random() - 0.5) * 18 - 10,
        size: tile * (0.9 + Math.random() * 0.45) * s, age: 0, life: 0.48 + Math.random() * 0.22,
        rot: (Math.random() - 0.5) * 0.5,
      });
    };
    const spawnSparks = (x, y, n = 10) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 25 + Math.random() * 115;
        sparks.push({
          x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 15,
          r: 1.4 + Math.random() * 2.4, age: 0, life: 0.4 + Math.random() * 0.35,
          col: i % 2 === 0 ? '#fffde7' : '#ffd54f',
        });
      }
    };

    const origCleanup = ses.cleanup;
    const finish = () => {
      if (hiddenPiece) hiddenPiece.style.visibility = '';
      origCleanup();
    };

    let t = 0, landDone = false, puffTimer = 0, last = performance.now();
    function loop(now) {
      if (ses.isClosed()) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt;

      let px = sx, py = sy, arcH = 0, pScale = 1, cloudScale = 0, cloudOp = 0;
      if (t < 0.22) {
        const u = easeOutCubic(t / 0.22);
        cloudScale = lerp(0.3, 1.05, u);
        cloudOp = u;
        arcH = u * 10;
        pScale = lerp(1.0, 1.1, u);
      } else if (t < 0.68) {
        const u = easeInOutQuad((t - 0.22) / 0.46);
        px = lerp(sx, ex, u);
        py = lerp(sy, ey, u);
        arcH = Math.sin(u * Math.PI) * tile * 1.65;
        pScale = 1.08 + Math.sin(u * Math.PI) * 0.22;
        cloudScale = 1.08 + Math.sin(u * Math.PI) * 0.16;
        cloudOp = 1;
        puffTimer += dt;
        if (puffTimer >= 0.042) {
          puffTimer = 0;
          spawnPuff(px, py - arcH + tile * 0.26, 0.88);
          spawnSparks(px, py - arcH + tile * 0.2, 2);
        }
      } else {
        if (!landDone) {
          landDone = true;
          spawnSparks(ex, ey, 18);
          if (rider) rider.style.opacity = '0';
          if (hiddenPiece) hiddenPiece.style.visibility = '';
          onImpact?.();
        }
        px = ex; py = ey;
        const u = clamp((t - 0.68) / 0.30);
        pScale = u < 0.35 ? lerp(1.24, 0.94, u / 0.35) : lerp(0.94, 1.0, (u - 0.35) / 0.65);
        cloudScale = lerp(1.15, 1.55, easeOutCubic(u));
        cloudOp = 1 - easeOutCubic(u);
      }

      if (rider && !landDone) {
        rider.style.left = `${px}px`;
        rider.style.top = `${py - arcH}px`;
        rider.style.transform = `translate(-50%, -50%) scale(${pScale.toFixed(3)})`;
      }

      const hn = clamp(arcH / (tile * 1.65));
      shadowEl.style.width = `${tile * 0.82}px`;
      shadowEl.style.height = `${tile * 0.30}px`;
      shadowEl.style.left = `${px}px`;
      shadowEl.style.top = `${py + tile * 0.20}px`;
      shadowEl.style.opacity = (0.72 - hn * 0.35).toFixed(2);
      shadowEl.style.transform = `translate(-50%, -50%) scale(${(1.0 + hn * 0.35).toFixed(2)})`;

      const cw = tile * 2.35;
      const flip = ex < sx ? -1 : 1;
      cloudImg.style.width = `${cw}px`; cloudImg.style.height = `${cw}px`;
      cloudImg.style.left = `${px}px`;
      cloudImg.style.top = `${py - arcH + tile * 0.30}px`;
      cloudImg.style.opacity = clamp(cloudOp).toFixed(3);
      cloudImg.style.transform = `translate(-50%, -50%) scaleX(${(flip * cloudScale).toFixed(3)}) scaleY(${cloudScale.toFixed(3)})`;

      if (t >= 0.68) {
        const u = clamp((t - 0.68) / 0.30);
        const rs = lerp(0.32, 1.85, easeOutCubic(u));
        const ro = u < 0.2 ? 1 : 1 - easeOutCubic((u - 0.2) / 0.8);
        const rw = tile * 2.5;
        ringImg.style.width = `${rw}px`; ringImg.style.height = `${rw}px`;
        ringImg.style.opacity = clamp(ro).toFixed(3);
        ringImg.style.transform = `translate(-50%, -50%) scale(${rs.toFixed(3)}) rotate(${(u * 42).toFixed(1)}deg)`;
      } else {
        ringImg.style.opacity = '0';
      }

      if (t >= 0.68 && t <= 0.82 && ses.shakeHost) {
        const amp = (1 - (t - 0.68) / 0.14) * 3.5;
        ses.shakeHost.style.transform = `translate(${((Math.random() - 0.5) * 2 * amp).toFixed(1)}px, ${((Math.random() - 0.5) * 2 * amp).toFixed(1)}px)`;
      } else if (ses.shakeHost) {
        ses.shakeHost.style.transform = '';
      }

      if (t >= 0.04 && t <= 0.62) {
        const u = clamp((t - 0.04) / 0.58);
        const lift = easeOutCubic(u) * 26;
        const ca = u < 0.18 ? u / 0.18 : 1 - clamp((u - 0.55) / 0.45);
        callout.style.opacity = clamp(ca).toFixed(3);
        callout.style.transform = `translate(-50%, calc(-50% - ${lift.toFixed(1)}px))`;
      } else {
        callout.style.opacity = '0';
      }

      // Draw transparent alpha puff trail + golden sparks (no screen op needed!)
      const c2 = fx.ctx;
      if (c2) {
        c2.clearRect(0, 0, w, h);
        for (let i = puffs.length - 1; i >= 0; i--) {
          const p = puffs[i];
          p.age += dt;
          if (p.age >= p.life) { puffs.splice(i, 1); continue; }
          p.x += p.vx * dt; p.y += p.vy * dt;
          const u = p.age / p.life;
          const sz = p.size * (0.85 + u * 0.48);
          if (puffImg.complete && puffImg.naturalWidth > 0) {
            c2.save();
            c2.globalAlpha = (1 - u) * 0.92;
            c2.translate(p.x, p.y);
            c2.rotate(p.rot);
            c2.drawImage(puffImg, -sz * 0.5, -sz * 0.5, sz, sz);
            c2.restore();
          }
        }
        c2.save();
        for (let i = sparks.length - 1; i >= 0; i--) {
          const s = sparks[i];
          s.age += dt;
          if (s.age >= s.life) { sparks.splice(i, 1); continue; }
          s.x += s.vx * dt; s.y += s.vy * dt;
          s.vx *= 0.94; s.vy *= 0.94;
          const a = 1 - s.age / s.life;
          c2.globalAlpha = a;
          c2.fillStyle = s.col;
          c2.beginPath(); c2.arc(s.x, s.y, s.r * a + 0.5, 0, Math.PI * 2); c2.fill();
        }
        c2.restore();
      }

      if (t >= DURATION) {
        finish();
        return;
      }
      ses.setRaf(requestAnimationFrame(loop));
    }
    ses.setRaf(requestAnimationFrame(loop));
  }

  // ==================== 4. ẢNH SƯ TỐI THƯỢNG — ẢNH BỘ XUYÊN TÂM ====================
  function playShadowUlt(ctxObj) {
    const { containerEl, w, h, p1, rows, cols, isFlipped, rawP1, onImpact, onDone } = ctxObj;
    const ses = makeSession(containerEl, onDone);
    const tx = p1.x, ty = p1.y, tile = p1.tile;
    const txPct = `${(tx / w) * 100}%`;
    const tyPct = `${(ty / h) * 100}%`;
    const DURATION = 1.08;

    const vignette = ses.track(makeDiv(containerEl, 'vfx5-vignette vfx5-vig-shadow', 24));
    vignette.style.setProperty('--tx', txPct); vignette.style.setProperty('--ty', tyPct);
    const flash = ses.track(makeDiv(containerEl, 'vfx5-flash vfx5-flash-shadow', 34));
    flash.style.setProperty('--tx', txPct); flash.style.setProperty('--ty', tyPct);

    const sigilImg = ses.track(makeImg(containerEl, 'anh_su/sigil.webp', 'vfx5-centered', 26, true));
    const slashImg = ses.track(makeImg(containerEl, 'anh_su/slash.webp', 'vfx5-centered', 30, true));
    const crossImg = ses.track(makeImg(containerEl, 'anh_su/cross.webp', 'vfx5-centered', 31, true));
    [sigilImg, slashImg, crossImg].forEach((el) => { el.style.left = txPct; el.style.top = tyPct; });

    const fx = makeCanvas(containerEl, w, h, 32);
    ses.track(fx.el);

    const callout = ses.track(makeDiv(containerEl, 'vfx5-callout vfx5-co-shadow', 35, '-120 HP'));
    callout.style.left = txPct;
    callout.style.top = `${Math.max(8, ((ty - tile * 0.72) / h) * 100)}%`;

    // Split-piece clone effect if target piece exists
    const victimCell = rawP1 ? getCellEl(containerEl, rawP1.r, rawP1.c, rows, cols, isFlipped) : null;
    const victimPiece = victimCell?.querySelector('.piece, .sdm-piece');
    let splitTop = null, splitBot = null;
    if (victimPiece) {
      const mkHalf = (clip) => {
        const el = ses.track(victimPiece.cloneNode(true));
        el.style.position = 'absolute';
        el.style.width = `${tile * 0.82}px`;
        el.style.height = `${tile * 0.82}px`;
        el.style.margin = '0';
        el.style.left = txPct;
        el.style.top = tyPct;
        el.style.clipPath = clip;
        el.style.pointerEvents = 'none';
        el.style.zIndex = '29';
        el.style.opacity = '0';
        containerEl.appendChild(el);
        return el;
      };
      splitTop = mkHalf('polygon(0 0, 100% 0, 0 100%)');
      splitBot = mkHalf('polygon(100% 0, 100% 100%, 0 100%)');
    }

    const particles = [];
    const spawnShards = (x, y, n) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 80 + Math.random() * 300;
        particles.push({
          x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
          r: 2 + Math.random() * 4.5, age: 0, life: 0.34 + Math.random() * 0.32,
          col: i % 3 === 0 ? '#ffffff' : (i % 2 === 0 ? '#ff5252' : '#d500f9'),
        });
      }
    };

    let t = 0, hitstop = 0, slashDone = false, crossDone = false, last = performance.now();
    function loop(now) {
      if (ses.isClosed()) return;
      const rawDt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (hitstop > 0) hitstop -= rawDt;
      else t += rawDt;

      let vigA = 0;
      if (t < 0.18) vigA = easeOutCubic(t / 0.18) * 0.84;
      else if (t < 0.65) vigA = 0.84;
      else vigA = (1 - easeOutCubic(clamp((t - 0.65) / 0.38))) * 0.84;
      vignette.style.opacity = vigA.toFixed(3);

      // Lock-on sigil
      let sa = 0, ss = 1.85, rot = 0;
      if (t < 0.21) { const u = easeOutQuint(t / 0.21); sa = u; ss = lerp(1.9, 1.0, u); rot = lerp(-75, 0, u); }
      else if (t < 0.60) { sa = 1; ss = 1.0 + (t - 0.21) * 0.22; rot = (t - 0.21) * 40; }
      else { const u = clamp((t - 0.60) / 0.35); sa = 1 - u; ss = lerp(1.08, 1.38, u); rot = 16 + u * 25; }
      const sz = tile * 2.9;
      sigilImg.style.width = `${sz}px`; sigilImg.style.height = `${sz}px`;
      sigilImg.style.opacity = clamp(sa).toFixed(3);
      sigilImg.style.transform = `translate(-50%, -50%) scale(${ss.toFixed(3)}) rotate(${rot.toFixed(1)}deg)`;

      if (t >= 0.21 && !slashDone) {
        slashDone = true;
        spawnShards(tx, ty, 24);
      }

      if (t >= 0.21 && t <= 0.62) {
        const u = clamp((t - 0.21) / 0.13);
        const fade = t < 0.40 ? 1 : 1 - clamp((t - 0.40) / 0.22);
        const sSz = tile * 4.5;
        const p = Math.round(u * 100);
        slashImg.style.width = `${sSz}px`; slashImg.style.height = `${sSz}px`;
        slashImg.style.opacity = clamp(fade).toFixed(3);
        slashImg.style.clipPath = `polygon(0% 100%, ${p}% 100%, ${p}% ${100 - p}%, 0% ${100 - p}%)`;
        slashImg.style.transform = `translate(-50%, -50%) scale(${lerp(0.95, 1.18, clamp((t - 0.21) / 0.38)).toFixed(3)})`;
      } else {
        slashImg.style.opacity = '0';
      }

      if (t >= 0.32 && !crossDone) {
        crossDone = true;
        hitstop = 0.055;
        spawnShards(tx, ty, 42);
        onImpact?.();
      }

      if (t >= 0.32 && t <= 0.78) {
        const u = clamp((t - 0.32) / 0.46);
        const cs = lerp(0.28, 1.88, easeOutQuint(u));
        const ca = u < 0.18 ? 1 : 1 - easeOutCubic((u - 0.18) / 0.82);
        const cSz = tile * 3.8;
        crossImg.style.width = `${cSz}px`; crossImg.style.height = `${cSz}px`;
        crossImg.style.opacity = clamp(ca).toFixed(3);
        crossImg.style.transform = `translate(-50%, -50%) scale(${cs.toFixed(3)})`;
      } else {
        crossImg.style.opacity = '0';
      }

      if (splitTop && splitBot && t >= 0.32 && t <= 0.74) {
        const u = clamp((t - 0.32) / 0.42);
        const sep = easeOutCubic(u) * tile * 0.34;
        const op = 1 - easeInCubic(clamp((u - 0.25) / 0.75));
        splitTop.style.opacity = op.toFixed(3);
        splitBot.style.opacity = op.toFixed(3);
        splitTop.style.transform = `translate(calc(-50% - ${sep.toFixed(1)}px), calc(-50% - ${sep.toFixed(1)}px)) rotate(${(-u * 16).toFixed(1)}deg)`;
        splitBot.style.transform = `translate(calc(-50% + ${sep.toFixed(1)}px), calc(-50% + ${sep.toFixed(1)}px)) rotate(${(u * 16).toFixed(1)}deg)`;
      }

      if (t >= 0.32 && t <= 0.56) {
        const fu = clamp((t - 0.32) / 0.11);
        flash.style.opacity = t < 0.43 ? ((1 - fu) * 0.84).toFixed(3) : '0';
        const amp = (1 - clamp((t - 0.32) / 0.24)) * 10;
        if (ses.shakeHost) {
          ses.shakeHost.style.transform = `translate(${((Math.random() - 0.5) * 2 * amp).toFixed(1)}px, ${((Math.random() - 0.5) * 2 * amp).toFixed(1)}px)`;
        }
      } else {
        flash.style.opacity = '0';
        if (ses.shakeHost) ses.shakeHost.style.transform = '';
      }

      if (t >= 0.34 && t <= 1.02) {
        const u = clamp((t - 0.34) / 0.68);
        const lift = easeOutCubic(u) * 32;
        const ca = u < 0.14 ? u / 0.14 : 1 - clamp((u - 0.55) / 0.45);
        callout.style.opacity = clamp(ca).toFixed(3);
        callout.style.transform = `translate(-50%, calc(-50% - ${lift.toFixed(1)}px)) scale(${lerp(1.36, 1.0, Math.min(1, u * 3.5)).toFixed(3)})`;
      } else {
        callout.style.opacity = '0';
      }

      const c2 = fx.ctx;
      if (c2) {
        c2.clearRect(0, 0, w, h);
        c2.save();
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.age += rawDt;
          if (p.age >= p.life) { particles.splice(i, 1); continue; }
          p.x += p.vx * rawDt; p.y += p.vy * rawDt;
          p.vx *= 0.92; p.vy *= 0.92;
          const a = 1 - p.age / p.life;
          c2.globalAlpha = a;
          c2.fillStyle = p.col;
          c2.beginPath(); c2.arc(p.x, p.y, p.r * a + 0.6, 0, Math.PI * 2); c2.fill();
        }
        c2.restore();
      }

      if (t >= DURATION) {
        ses.cleanup();
        return;
      }
      ses.setRaf(requestAnimationFrame(loop));
    }
    ses.setRaf(requestAnimationFrame(loop));
  }

  // ==================== 5. LÔI THẦN CHẤN THIÊN — CỬU THIÊN THẦN LÔI ====================
  function playThunderlordUlt(ctxObj) {
    const { containerEl, w, h, p1, missed, onImpact, onDone } = ctxObj;
    const ses = makeSession(containerEl, onDone);
    const tx = p1.x, ty = p1.y, tile = p1.tile;
    const txPct = `${(tx / w) * 100}%`;
    const tyPct = `${(ty / h) * 100}%`;
    const DURATION = 1.55;

    const vignette = ses.track(makeDiv(containerEl, 'vfx5-vignette vfx5-vig-thunder', 24));
    vignette.style.setProperty('--tx', txPct); vignette.style.setProperty('--ty', tyPct);
    const flash = ses.track(makeDiv(containerEl, 'vfx5-flash vfx5-flash-thunder', 34));
    flash.style.setProperty('--tx', txPct); flash.style.setProperty('--ty', tyPct);

    const sigilImg = ses.track(makeImg(containerEl, 'loi_than/sigil.webp', 'vfx5-centered', 26, true));
    const impactImg = ses.track(makeImg(containerEl, 'loi_than/impact.webp', 'vfx5-centered', 29, true));
    const boltImg = ses.track(makeImg(containerEl, 'loi_than/bolt_a.webp', 'vfx5-bolt', 31, true));
    sigilImg.style.left = txPct; sigilImg.style.top = tyPct;
    impactImg.style.left = txPct; impactImg.style.top = tyPct;
    boltImg.style.left = txPct; boltImg.style.top = `${((ty + tile * 0.14) / h) * 100}%`;

    const fx = makeCanvas(containerEl, w, h, 32);
    ses.track(fx.el);

    const callout = ses.track(makeDiv(
      containerEl,
      `vfx5-callout ${missed ? 'vfx5-co-thunder-miss' : 'vfx5-co-thunder-hit'}`,
      35,
      missed ? '-80 • CHOÁNG!' : 'THIÊN LÔI DIỆT!'
    ));
    callout.style.left = txPct;
    callout.style.top = `${Math.max(8, ((ty - tile * 0.72) / h) * 100)}%`;

    const particles = [];
    const spawnInward = () => {
      const a = Math.random() * Math.PI * 2;
      const d = tile * (1.2 + Math.random() * 1.1);
      const x = tx + Math.cos(a) * d, y = ty + Math.sin(a) * d;
      const spd = d * 2.9;
      particles.push({
        x, y, vx: -Math.cos(a) * spd, vy: -Math.sin(a) * spd,
        r: 1.6 + Math.random() * 2.6, age: 0, life: 0.34,
        col: Math.random() < 0.5 ? '#ffe082' : '#d500f9',
      });
    };
    const spawnExplosion = (n) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 90 + Math.random() * 320;
        particles.push({
          x: tx, y: ty, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
          r: 2 + Math.random() * 4.2, age: 0, life: 0.42 + Math.random() * 0.42,
          col: i % 3 === 0 ? '#ffffff' : (i % 2 === 0 ? '#ffd600' : '#c084fc'),
        });
      }
    };

    let t = 0, hitstop = 0, s1Done = false, s2Done = false, lastFrameIdx = -1, last = performance.now();
    function loop(now) {
      if (ses.isClosed()) return;
      const rawDt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (hitstop > 0) hitstop -= rawDt;
      else t += rawDt;

      let vigA = 0;
      if (t < 0.34) vigA = easeOutCubic(t / 0.34) * 0.84;
      else if (t < 0.90) vigA = 0.84;
      else vigA = (1 - easeOutCubic(clamp((t - 0.90) / 0.55))) * 0.84;
      vignette.style.opacity = vigA.toFixed(3);

      if (t < 0.36 && Math.random() < 0.85) spawnInward();

      // Ground sigil
      let sa = 0, ss = 0.28, rot = t * 130;
      if (t < 0.36) { const u = easeOutCubic(t / 0.36); sa = u; ss = lerp(0.28, 1.15, u); }
      else if (t < 0.86) { sa = 1; ss = 1.15 + Math.sin((t - 0.36) * 28) * 0.06; rot = 47 + (t - 0.36) * 240; }
      else { const u = clamp((t - 0.86) / 0.62); sa = 1 - easeOutCubic(u); ss = lerp(1.15, 1.48, u); rot = 167 + u * 80; }
      const sigSz = tile * 3.2;
      sigilImg.style.width = `${sigSz}px`; sigilImg.style.height = `${sigSz}px`;
      sigilImg.style.opacity = clamp(sa).toFixed(3);
      sigilImg.style.transform = `translate(-50%, -50%) scale(${ss.toFixed(3)}) rotate(${rot.toFixed(1)}deg)`;

      if (t >= 0.36 && !s1Done) {
        s1Done = true;
        hitstop = 0.048;
        spawnExplosion(34);
      }
      if (t >= 0.56 && !s2Done) {
        s2Done = true;
        hitstop = 0.060;
        spawnExplosion(58);
        onImpact?.();
      }

      // Strobing lightning pillar bolt_a <-> bolt_b <-> mirrored!
      if (t >= 0.36 && t <= 0.88) {
        const frameIdx = Math.floor((t - 0.36) / 0.052);
        if (frameIdx !== lastFrameIdx) {
          lastFrameIdx = frameIdx;
          boltImg.src = BASE + ((frameIdx % 2 === 0) ? 'loi_than/bolt_a.webp' : 'loi_than/bolt_b.webp');
        }
        const flip = (frameIdx % 4 >= 2) ? -1 : 1;
        const isStrike2 = t >= 0.56 && t < 0.72;
        const wScale = isStrike2 ? 1.24 : 0.96;
        const fadeOut = t > 0.72 ? 1 - clamp((t - 0.72) / 0.16) : 1;
        const flicker = (Math.sin(t * 95) > -0.35) ? 1 : 0.55;
        const boltW = tile * 4.2;
        const boltH = h * 0.84;
        boltImg.style.width = `${boltW}px`;
        boltImg.style.height = `${boltH}px`;
        boltImg.style.opacity = clamp(fadeOut * flicker).toFixed(3);
        boltImg.style.transform = `translate(-50%, -90%) scaleX(${(flip * wScale).toFixed(2)}) scaleY(${isStrike2 ? 1.06 : 1.0})`;
      } else {
        boltImg.style.opacity = '0';
      }

      if (t >= 0.36 && t <= 1.18) {
        const isS2 = t >= 0.56;
        const u = clamp(isS2 ? (t - 0.56) / 0.58 : (t - 0.36) / 0.24);
        const sc = isS2 ? lerp(0.32, 2.05, easeOutQuint(u)) : lerp(0.28, 1.35, easeOutQuint(u));
        const op = u < 0.16 ? 1 : 1 - easeOutCubic((u - 0.16) / 0.84);
        const impSz = tile * 3.8;
        impactImg.style.width = `${impSz}px`; impactImg.style.height = `${impSz}px`;
        impactImg.style.opacity = clamp(op).toFixed(3);
        impactImg.style.transform = `translate(-50%, -50%) scale(${sc.toFixed(3)}) rotate(${(u * 24).toFixed(1)}deg)`;
      } else {
        impactImg.style.opacity = '0';
      }

      if ((t >= 0.36 && t <= 0.50) || (t >= 0.56 && t <= 0.86)) {
        const isS2 = t >= 0.56;
        const local = isS2 ? (t - 0.56) : (t - 0.36);
        const flashDur = isS2 ? 0.14 : 0.09;
        flash.style.opacity = local < flashDur ? ((1 - local / flashDur) * (isS2 ? 0.84 : 0.58)).toFixed(3) : '0';
        const shakeDur = isS2 ? 0.28 : 0.14;
        const amp = local < shakeDur ? (1 - local / shakeDur) * (isS2 ? 11 : 6) : 0;
        if (ses.shakeHost) {
          ses.shakeHost.style.transform = `translate(${((Math.random() - 0.5) * 2 * amp).toFixed(1)}px, ${((Math.random() - 0.5) * 2 * amp).toFixed(1)}px)`;
        }
      } else {
        flash.style.opacity = '0';
        if (ses.shakeHost) ses.shakeHost.style.transform = '';
      }

      if (t >= 0.60 && t <= 1.42) {
        const u = clamp((t - 0.60) / 0.82);
        const lift = easeOutCubic(u) * 32;
        const ca = u < 0.15 ? u / 0.15 : 1 - clamp((u - 0.55) / 0.45);
        callout.style.opacity = clamp(ca).toFixed(3);
        callout.style.transform = `translate(-50%, calc(-50% - ${lift.toFixed(1)}px)) scale(${lerp(1.26, 1.0, Math.min(1, u * 3)).toFixed(3)})`;
      } else {
        callout.style.opacity = '0';
      }

      const c2 = fx.ctx;
      if (c2) {
        c2.clearRect(0, 0, w, h);
        c2.save();
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.age += rawDt;
          if (p.age >= p.life) { particles.splice(i, 1); continue; }
          p.x += p.vx * rawDt; p.y += p.vy * rawDt;
          p.vx *= 0.94; p.vy *= 0.94;
          const a = 1 - p.age / p.life;
          c2.globalAlpha = a;
          c2.fillStyle = p.col;
          c2.beginPath(); c2.arc(p.x, p.y, p.r * a + 0.5, 0, Math.PI * 2); c2.fill();
        }
        c2.restore();
      }

      if (t >= DURATION) {
        ses.cleanup();
        return;
      }
      ses.setRaf(requestAnimationFrame(loop));
    }
    ses.setRaf(requestAnimationFrame(loop));
  }

  // ==================== PUBLIC API ====================
  function play(heroId, slot, opts = {}) {
    const key = `${heroId}:${slot}`;
    if (!SKILLS[key]) return false;
    const containerEl = opts.containerEl || document.getElementById('board-cinema-fx');
    if (!containerEl) {
      opts.onImpact?.();
      opts.onDone?.();
      return true;
    }

    preload(heroId);
    const { w, h } = getBox(containerEl);
    const rows = opts.rows || 10;
    const cols = opts.cols || 9;
    const isFlipped = typeof opts.isFlipped === 'boolean' ? opts.isFlipped : Boolean(window.__isBoardFlipped?.());
    const toPx = (pt) => (pt ? getCellPx(containerEl, pt.r, pt.c, rows, cols, isFlipped) : null);

    const p1 = toPx(opts.p1) || { x: w * 0.5, y: h * 0.5, tile: Math.min(w / cols, h / rows) };
    const p2 = toPx(opts.p2);
    const allies = (opts.allies || []).map(toPx).filter(Boolean);
    const ctxObj = {
      containerEl, w, h, rows, cols, isFlipped,
      rawP1: opts.p1 || null,
      p1, p2, allies,
      missed: Boolean(opts.missed),
      onImpact: opts.onImpact,
      onDone: opts.onDone,
    };

    if (containerEl.id === 'sdm-cinema-fx') {
      containerEl.innerHTML = '';
    }

    if (key === 'lubu:ult') playLuBuUlt(ctxObj);
    else if (key === 'dragonlord:ult') playDragonlordUlt(ctxObj);
    else if (key === 'wukong:skill1') playWukongSkill1(ctxObj);
    else if (key === 'shadow:ult') playShadowUlt(ctxObj);
    else if (key === 'thunderlord:ult') playThunderlordUlt(ctxObj);
    return true;
  }

  window.HeroVFX5 = {
    play,
    hasSkill,
    getDuration,
    preload,
    MANIFEST,
  };
})();
