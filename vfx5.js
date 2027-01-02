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
      'lu_bo/sigil_alpha.webp',
      'lu_bo/crown_alpha.webp',
      'lu_bo/slash_alpha.webp',
      'lu_bo/burst_alpha.webp',
    ],
    dragonlord: [
      'hac_long/winged_dragon.webp',
      'hac_long/void_beam.webp',
      'hac_long/void_crack.webp',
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
      'loi_than/sigil_alpha.webp',
      'loi_than/bolt_a_alpha.webp',
      'loi_than/bolt_b_alpha.webp',
      'loi_than/impact_alpha.webp',
    ],
    frostqueen: [
      'bang_hau/frost_sigil_alpha.webp',
      'bang_hau/frost_crystal_alpha.webp',
    ],
    ronin: [
      'ronin/wind_slash_alpha.webp',
      'ronin/wind_vortex_alpha.webp',
    ],
    empress: [
      'empress/meteor_alpha.webp',
      'empress/crater_alpha.webp',
      'empress/phoenix_alpha.webp',
    ],
    vampire: [
      'vampire/sigil_alpha.webp',
      'vampire/slash_alpha.webp',
    ],
    berserker: [
      'berserker/crater_alpha.webp',
      'berserker/aura_alpha.webp',
    ],
    valkyrie: [
      'valkyrie/sword_alpha.webp',
      'valkyrie/shield_alpha.webp',
    ],
    paladin: [
      'paladin/halo_alpha.webp',
      'paladin/wings_alpha.webp',
    ],
    healer: [
      'healer/lotus_alpha.webp',
      'healer/stream_alpha.webp',
    ],
    cultivator: [
      'cultivator/seal_alpha.webp',
    ],
    venom: [
      'venom/pool_alpha.webp',
    ],
    oracle: [
      'oracle/bagua_alpha.webp',
      'oracle/vortex_alpha.webp',
    ],
  };

  const SKILLS = {
    'lubu:skill1': { dur: 860, impactAt: 160 },
    'lubu:ult': { dur: 1480, impactAt: 460 },
    'dragonlord:ult': { dur: 2450, impactAt: 820 },
    'wukong:skill1': { dur: 980, impactAt: 680 },
    'shadow:ult': { dur: 1080, impactAt: 320 },
    'thunderlord:skill1': { dur: 820, impactAt: 260 },
    'thunderlord:ult': { dur: 1460, impactAt: 520 },
    'archmage:skill1': { dur: 880, impactAt: 420 },
    'archmage:ult': { dur: 1420, impactAt: 540 },
    'wuchang:skill1': { dur: 880, impactAt: 340 },
    'wuchang:ult': { dur: 1400, impactAt: 460 },
    'frostqueen:skill1': { dur: 860, impactAt: 140 },
    'frostqueen:ult': { dur: 1420, impactAt: 220 },
    'ronin:skill1': { dur: 820, impactAt: 360 },
    'ronin:ult': { dur: 1340, impactAt: 420 },
    'empress:skill1': { dur: 900, impactAt: 280 },
    'empress:ult': { dur: 1440, impactAt: 360 },
    'dragonlord:skill1': { dur: 940, impactAt: 260 },
    'shadow:skill1': { dur: 900, impactAt: 280 },
    'wukong:ult': { dur: 1380, impactAt: 520 },
    'vampire:skill1': { dur: 980, impactAt: 340 },
    'vampire:ult': { dur: 1480, impactAt: 460 },
    'berserker:skill1': { dur: 1080, impactAt: 340 },
    'berserker:ult': { dur: 1440, impactAt: 440 },
    'valkyrie:skill1': { dur: 900, impactAt: 280 },
    'valkyrie:ult': { dur: 1420, impactAt: 420 },
    'paladin:skill1': { dur: 940, impactAt: 300 },
    'paladin:ult': { dur: 1480, impactAt: 480 },
    'healer:skill1': { dur: 940, impactAt: 320 },
    'healer:ult': { dur: 1420, impactAt: 440 },
    'cultivator:skill1': { dur: 920, impactAt: 300 },
    'cultivator:ult': { dur: 1420, impactAt: 440 },
    'venom:skill1': { dur: 960, impactAt: 300 },
    'venom:ult': { dur: 1440, impactAt: 440 },
    'oracle:skill1': { dur: 920, impactAt: 300 },
    'oracle:ult': { dur: 1360, impactAt: 460 },
    'stoneguard:skill1': { dur: 920, impactAt: 260 },
    'stoneguard:ult': { dur: 1380, impactAt: 380 },
    'ironcavalry:skill1': { dur: 720, impactAt: 260 },
    'ironcavalry:ult': { dur: 1080, impactAt: 340 },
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

  // ==================== 1. LỮ BỐ — CHIẾN HỒN & VÔ SONG LOẠN VŨ (3-LAYER ALPHA WEBP, DT-INVARIANT) ====================
  function playLuBuSkill(ctxObj, isUlt) {
    const { containerEl, w, h, p1, allies, rawP1, rawAllies, rows, cols, isFlipped, onImpact, onDone } = ctxObj;
    const ses = makeSession(containerEl, onDone);
    const DURATION = isUlt ? 1.48 : 0.86;
    const IGNITE_T = isUlt ? 0.18 : 0.14;
    const PEAK_T = isUlt ? 0.46 : 0.16;
    const HOLD_END = isUlt ? 1.14 : 0.62;

    // Resolve piece list (ult buffs up to 6 allies + caster, skill1 buffs caster p1)
    const pieceList = [];
    if (isUlt && allies && allies.length) {
      allies.slice(0, 6).forEach((pos, idx) => {
        pieceList.push({ pos, raw: (rawAllies && rawAllies[idx]) || null });
      });
    } else {
      pieceList.push({ pos: p1, raw: rawP1 });
    }

    // Monochrome-first warfire glaze so Red/Blue/Black/Gold pieces ALL heat up consistently!
    const glazed = [];
    const applyGlaze = (on) => {
      if (on) {
        pieceList.forEach(({ raw }) => {
          if (!raw) return;
          const cell = getCellEl(containerEl, raw.r, raw.c, rows, cols, isFlipped);
          const pc = cell && cell.querySelector('.piece, .fp-piece');
          if (pc && !glazed.some((g) => g.el === pc)) {
            glazed.push({ el: pc, f: pc.style.filter || '', s: pc.style.boxShadow || '' });
            // Rich bronze-crimson warfire glaze (grayscale 0.82 avoids neon-orange blowout!)
            pc.style.filter = 'grayscale(0.82) sepia(0.65) hue-rotate(-30deg) saturate(1.75) brightness(1.06)';
            pc.style.boxShadow = '0 0 13px rgba(255, 87, 34, 0.82), inset 0 0 8px rgba(255, 248, 225, 0.45)';
          }
        });
      } else {
        glazed.forEach(({ el, f, s }) => { el.style.filter = f; el.style.boxShadow = s; });
        glazed.length = 0;
      }
    };
    const origCleanup = ses.cleanup;
    ses.cleanup = () => { applyGlaze(false); origCleanup(); };

    // Pure Alpha WebP per-piece layers: sigil STRICTLY UNDER piece (z-index: 1), open-center flame crown Y-sorted ABOVE (30 + row)
    const nodes = pieceList.map(({ pos, raw }) => {
      const sortRow = raw && typeof raw.r === 'number' ? raw.r : 0;
      const sigil = ses.track(makeImg(containerEl, 'lu_bo/sigil_alpha.webp', 'vfx5-centered', 1, false));
      const crown = ses.track(makeImg(containerEl, 'lu_bo/crown_alpha.webp', 'vfx5-centered', 30 + sortRow, false));
      sigil.style.left = `${pos.x}px`; sigil.style.top = `${pos.y}px`;
      crown.style.left = `${pos.x}px`; crown.style.top = `${pos.y - pos.tile * 0.03}px`;
      return { pos, sigil, crown };
    });

    // Global Alpha WebP twin reverse-angle halberd slashes + burst & single clean ×2 callout for ult!
    const slashImg = isUlt ? ses.track(makeImg(containerEl, 'lu_bo/slash_alpha.webp', 'vfx5-centered', 42, false)) : null;
    const slashImg2 = isUlt ? ses.track(makeImg(containerEl, 'lu_bo/slash_alpha.webp', 'vfx5-centered', 43, false)) : null;
    const burstImg = isUlt ? ses.track(makeImg(containerEl, 'lu_bo/burst_alpha.webp', 'vfx5-centered', 41, false)) : null;
    if (slashImg) { slashImg.style.left = `${w * 0.5}px`; slashImg.style.top = `${h * 0.52}px`; }
    if (slashImg2) { slashImg2.style.left = `${w * 0.5}px`; slashImg2.style.top = `${h * 0.50}px`; }
    if (burstImg) { burstImg.style.left = `${w * 0.5}px`; burstImg.style.top = `${h * 0.52}px`; }

    const x2Text = isUlt ? ses.track(makeDiv(containerEl, 'vfx5-x2-text', 44, '×2')) : null;
    if (x2Text) {
      x2Text.style.left = `${w * 0.5}px`;
      x2Text.style.top = `${h * 0.50}px`;
      x2Text.style.fontSize = `${Math.max(54, Math.round(p1.tile * 1.72))}px`;
    }

    const fxCanvas = makeCanvas(containerEl, w, h, 43);
    ses.track(fxCanvas.el);

    const embers = [];
    const shards = [];
    const smokes = [];

    const spawnSmoke = (pos, n = 4) => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
        const spd = 22 + Math.random() * 44;
        smokes.push({
          x: pos.x + Math.cos(a) * pos.tile * 0.34,
          y: pos.y + Math.sin(a) * pos.tile * 0.24,
          vx: Math.cos(a) * spd, vy: -20 - Math.random() * 34,
          r0: pos.tile * 0.28, r1: pos.tile * 0.92,
          age: 0, life: 0.45 + Math.random() * 0.32,
        });
      }
    };
    const spawnRingEmbers = (pos, n = 16) => {
      for (let i = 0; i < n; i++) {
        // Spawn from the flame ring edge bursting OUTWARD so piece glyphs remain 100% crisp!
        const a = (i / n) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
        const sr = pos.tile * (0.44 + Math.random() * 0.14);
        const spd = 95 + Math.random() * 195;
        embers.push({
          x: pos.x + Math.cos(a) * sr,
          y: pos.y + Math.sin(a) * sr,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 42,
          r: 1.8 + Math.random() * 3.8,
          col: i % 3 === 0 ? '#fff8e1' : (i % 2 === 0 ? '#ffd54f' : '#ff3d00'),
          age: 0, life: 0.34 + Math.random() * 0.32,
        });
      }
    };
    const spawnBasaltShards = (pos, n = 12) => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
        const sr = pos.tile * 0.46;
        const spd = 110 + Math.random() * 185;
        shards.push({
          x: pos.x + Math.cos(a) * sr,
          y: pos.y + Math.sin(a) * sr,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 35,
          rot: a, vrot: (Math.random() - 0.5) * 16,
          sz: 3.2 + Math.random() * 5.6,
          col: i % 2 === 0 ? '#3b1510' : '#2a0808',
          rim: i % 2 === 0 ? '#ffd54f' : '#ff5722',
          age: 0, life: 0.30 + Math.random() * 0.28,
        });
      }
    };

    let t = 0, hitstop = 0, igniteDone = false, peakDone = false, shatterDone = false, last = performance.now();
    function loop(now) {
      if (ses.isClosed()) return;
      const rawDt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (hitstop > 0) hitstop -= rawDt;
      else t += rawDt;

      // Ignite warfire sigil + glaze + outward smoke
      if (t >= IGNITE_T && !igniteDone) {
        igniteDone = true;
        applyGlaze(true);
        pieceList.forEach(({ pos }) => {
          spawnSmoke(pos, isUlt ? 3 : 4);
          spawnRingEmbers(pos, isUlt ? 10 : 16);
        });
        if (!isUlt) {
          hitstop = 0.024;
          onImpact?.();
        }
      }

      // Peak burst + slash + hitstop on ult
      if (isUlt && t >= PEAK_T && !peakDone) {
        peakDone = true;
        hitstop = 0.042;
        spawnRingEmbers({ x: w * 0.5, y: h * 0.52, tile: p1.tile * 1.4 }, 34);
        onImpact?.();
      }

      // End burst -> outward basalt shards + restore piece color
      if (t >= HOLD_END && !shatterDone) {
        shatterDone = true;
        applyGlaze(false);
        pieceList.forEach(({ pos }) => spawnBasaltShards(pos, isUlt ? 8 : 12));
      }

      // Per-piece Alpha WebP animations
      nodes.forEach(({ pos, sigil, crown }, i) => {
        const tile = pos.tile;
        const trig = IGNITE_T + i * 0.035;
        // 1. Floor Warfire Sigil (z-index: 1, strictly UNDER chess piece)
        const sSz = tile * 2.18;
        let sa = 0, ss = 1.32, srot = 0;
        if (t >= trig - 0.14 && t < trig) {
          const u = clamp((t - (trig - 0.14)) / 0.14);
          sa = u; ss = lerp(1.36, 0.94, easeOutCubic(u)); srot = lerp(-36, 0, u);
        } else if (t >= trig && t < HOLD_END) {
          sa = 0.94; ss = 1.02 + Math.sin(t * 7 + i) * 0.015; srot = (t - trig) * 24;
        } else if (t >= HOLD_END) {
          const u = clamp((t - HOLD_END) / (DURATION - HOLD_END));
          sa = 0.94 * (1 - u); ss = lerp(1.02, 1.18, u); srot = 20 + u * 28;
        }
        sigil.style.width = `${sSz}px`; sigil.style.height = `${sSz}px`;
        sigil.style.opacity = clamp(sa).toFixed(3);
        sigil.style.transform = `translate(-50%, -50%) scale(${ss.toFixed(3)}) rotate(${srot.toFixed(1)}deg)`;

        // 2. Subtle secondary warfire aura rim (breaks static-crown silhouette repeat with Frostqueen!)
        const cSz = tile * 1.24;
        let ca = 0, csx = 1, csy = 1, cyOff = 0;
        if (t >= trig && t < trig + 0.09) {
          const u = easeOutQuint((t - trig) / 0.09);
          ca = 0.68; csx = lerp(0.65, 1.04, u); csy = lerp(0.35, 1.06, u); cyOff = lerp(tile * 0.18, -tile * 0.02, u);
        } else if (t >= trig + 0.09 && t < HOLD_END) {
          ca = 0.58;
          csx = 1 + Math.sin(t * 14 + i) * 0.03;
          csy = 1 + Math.cos(t * 16 + i) * 0.04;
        } else if (t >= HOLD_END) {
          const u = clamp((t - HOLD_END) / 0.14);
          ca = Math.max(0, 0.58 * (1 - u * 1.4)); csx = lerp(1.0, 1.16, u); csy = lerp(1.0, 1.14, u);
        }
        crown.style.width = `${cSz}px`; crown.style.height = `${cSz}px`;
        crown.style.opacity = clamp(ca).toFixed(3);
        crown.style.transform = `translate(-50%, calc(-50% + ${cyOff.toFixed(1)}px)) scale(${csx.toFixed(3)}, ${csy.toFixed(3)})`;
      });

      // Ult TWIN reverse-angle Alpha halberd slashes (hero focal point!) + burst + ×2
      if (isUlt && slashImg && slashImg2 && burstImg && x2Text) {
        // Slash #1: top-left -> bottom-right
        if (t >= PEAK_T - 0.04 && t <= PEAK_T + 0.44) {
          const u = clamp((t - (PEAK_T - 0.04)) / 0.48);
          const sz = p1.tile * 4.8;
          slashImg.style.width = `${sz}px`; slashImg.style.height = `${sz}px`;
          slashImg.style.opacity = clamp(u < 0.2 ? 1 : 1 - easeOutCubic((u - 0.2) / 0.8)).toFixed(3);
          slashImg.style.transform = `translate(-50%, -50%) scale(${lerp(0.42, 1.48, easeOutQuint(u)).toFixed(3)}) rotate(${lerp(-28, -8, u).toFixed(1)}deg)`;
        } else slashImg.style.opacity = '0';

        // Slash #2: FLIPPED horizontal reverse-slash, 1.22x bigger!
        const s2T = PEAK_T + 0.22;
        if (t >= s2T && t <= s2T + 0.48) {
          const u = clamp((t - s2T) / 0.48);
          const sz = p1.tile * 5.6;
          slashImg2.style.width = `${sz}px`; slashImg2.style.height = `${sz}px`;
          slashImg2.style.opacity = clamp(u < 0.18 ? 1 : 1 - easeOutCubic((u - 0.18) / 0.82)).toFixed(3);
          slashImg2.style.transform = `translate(-50%, -50%) scale(${(-lerp(0.48, 1.38, easeOutQuint(u))).toFixed(3)}, ${lerp(0.48, 1.38, easeOutQuint(u)).toFixed(3)}) rotate(${lerp(24, 4, u).toFixed(1)}deg)`;
        } else slashImg2.style.opacity = '0';

        if (t >= PEAK_T && t <= PEAK_T + 0.54) {
          const u = clamp((t - PEAK_T) / 0.54);
          const sz = p1.tile * 4.2;
          burstImg.style.width = `${sz}px`; burstImg.style.height = `${sz}px`;
          burstImg.style.opacity = clamp(u < 0.16 ? 1 : 1 - easeOutCubic((u - 0.16) / 0.84)).toFixed(3);
          burstImg.style.transform = `translate(-50%, -50%) scale(${lerp(0.32, 1.92, easeOutQuint(u)).toFixed(3)})`;
        } else burstImg.style.opacity = '0';

        if (t >= PEAK_T + 0.02 && t <= PEAK_T + 0.82) {
          const u = clamp((t - (PEAK_T + 0.02)) / 0.80);
          let sc = 1, op = 1, lift = 0;
          if (u < 0.22) { sc = lerp(0.3, 1.24, easeOutQuint(u / 0.22)); op = u / 0.22; }
          else if (u < 0.65) { sc = lerp(1.24, 1.0, (u - 0.22) / 0.43); }
          else { const f = (u - 0.65) / 0.35; op = 1 - f; lift = f * 20; }
          x2Text.style.opacity = clamp(op).toFixed(3);
          x2Text.style.transform = `translate(-50%, calc(-50% - ${lift.toFixed(1)}px)) scale(${sc.toFixed(3)})`;
        } else x2Text.style.opacity = '0';
      }

      // Shake (tight punchy mobile-friendly amplitude: 2.5px skill1, 4.8px ult!)
      const shStart = isUlt ? PEAK_T : IGNITE_T;
      const shDur = isUlt ? 0.22 : 0.12;
      const shAmp = isUlt ? 4.8 : 2.5;
      if (t >= shStart && t <= shStart + shDur && ses.shakeHost) {
        const amp = (1 - (t - shStart) / shDur) * shAmp;
        ses.shakeHost.style.transform = `translate(${((Math.random() - 0.5) * 2 * amp).toFixed(1)}px, ${((Math.random() - 0.5) * 2 * amp).toFixed(1)}px)`;
      } else if (ses.shakeHost) {
        ses.shakeHost.style.transform = '';
      }

      // Canvas layer: ult value dip + warm dark smoke + 2-frame white-gold flash + dt-invariant embers/shards
      const ctx = fxCanvas.ctx;
      if (ctx) {
        ctx.clearRect(0, 0, w, h);

        // Value dip behind ult peak flash so white-gold burst pops on bright wood board!
        if (isUlt && t >= PEAK_T - 0.06 && t <= PEAK_T + 0.28) {
          const du = t < PEAK_T + 0.06 ? clamp((t - (PEAK_T - 0.06)) / 0.12) : 1 - clamp((t - (PEAK_T + 0.06)) / 0.22);
          ctx.fillStyle = `rgba(38, 6, 4, ${(du * 0.28).toFixed(3)})`;
          ctx.fillRect(0, 0, w, h);
        }

        // Clamped dt + separated material physics (heavy basalt 0.89 + gravity vs buoyant embers 0.95 + lift!)
        const dt = Math.min(rawDt, 0.05);
        const dampRock = Math.pow(0.89, dt * 60);
        const dampEmber = Math.pow(0.95, dt * 60);
        const dampRot = Math.pow(0.92, dt * 60);

        // Soft charred smoke puffs
        for (let i = smokes.length - 1; i >= 0; i--) {
          const sm = smokes[i];
          sm.age += rawDt;
          if (sm.age >= sm.life) { smokes.splice(i, 1); continue; }
          const u = sm.age / sm.life;
          sm.x += sm.vx * rawDt; sm.y += sm.vy * rawDt;
          const r = lerp(sm.r0, sm.r1, easeOutCubic(u));
          const a = (u < 0.25 ? u / 0.25 : 1 - (u - 0.25) / 0.75) * 0.34;
          const sg = ctx.createRadialGradient(sm.x, sm.y, r * 0.1, sm.x, sm.y, r);
          sg.addColorStop(0, `rgba(60, 18, 12, ${a.toFixed(3)})`);
          sg.addColorStop(0.6, `rgba(42, 8, 8, ${(a * 0.45).toFixed(3)})`);
          sg.addColorStop(1, 'rgba(20, 4, 4, 0)');
          ctx.fillStyle = sg;
          ctx.beginPath(); ctx.arc(sm.x, sm.y, r, 0, Math.PI * 2); ctx.fill();
        }

        // 2-frame white-gold core flash on ignite/peak
        const flT = isUlt ? PEAK_T : IGNITE_T;
        if (t >= flT && t <= flT + 0.085) {
          const fu = 1 - (t - flT) / 0.085;
          const cx = isUlt ? w * 0.5 : p1.x;
          const cy = isUlt ? h * 0.52 : p1.y;
          const fr = isUlt ? Math.max(w, h) * 0.46 : p1.tile * 1.5;
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const fg = ctx.createRadialGradient(cx, cy, 0, cx, cy, fr);
          fg.addColorStop(0, `rgba(255, 248, 225, ${(fu * 0.88).toFixed(3)})`);
          fg.addColorStop(0.42, `rgba(255, 143, 0, ${(fu * 0.48).toFixed(3)})`);
          fg.addColorStop(1, 'rgba(229, 57, 53, 0)');
          ctx.fillStyle = fg;
          ctx.beginPath(); ctx.arc(cx, cy, fr, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }

        // Outward-ring basalt debris shards (dt-invariant!)
        for (let i = shards.length - 1; i >= 0; i--) {
          const sh = shards[i];
          sh.age += rawDt;
          if (sh.age >= sh.life) { shards.splice(i, 1); continue; }
          const a = 1 - Math.pow(sh.age / sh.life, 1.5);
          sh.vx *= dampRock; sh.vy *= dampRock; sh.vy += 360 * dt;
          sh.x += sh.vx * dt; sh.y += sh.vy * dt;
          sh.rot += sh.vrot * dt; sh.vrot *= dampRot;
          ctx.save();
          ctx.globalAlpha = clamp(a);
          ctx.translate(sh.x, sh.y); ctx.rotate(sh.rot);
          ctx.fillStyle = sh.col; ctx.strokeStyle = sh.rim; ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(0, -sh.sz);
          ctx.lineTo(sh.sz * 0.65, -sh.sz * 0.15);
          ctx.lineTo(sh.sz * 0.25, sh.sz * 0.85);
          ctx.lineTo(-sh.sz * 0.55, sh.sz * 0.25);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
          ctx.restore();
        }

        // Additive warfire embers (dt-invariant!)
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = embers.length - 1; i >= 0; i--) {
          const em = embers[i];
          em.age += rawDt;
          if (em.age >= em.life) { embers.splice(i, 1); continue; }
          em.vx *= dampEmber; em.vy *= dampEmber; em.vy -= 120 * dt;
          em.x += em.vx * dt; em.y += em.vy * dt;
          const a = 1 - em.age / em.life;
          ctx.globalAlpha = a;
          ctx.fillStyle = em.col;
          ctx.beginPath(); ctx.arc(em.x, em.y, em.r * (0.35 + 0.65 * a), 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }

      if (t >= DURATION) {
        ses.cleanup();
        return;
      }
      ses.setRaf(requestAnimationFrame(loop));
    }
    ses.setRaf(requestAnimationFrame(loop));
  }

  // ==================== 2. HẮC LONG ĐẾ VƯƠNG — HẮC LONG THÔN THIÊN (UNDER-PIECE SIGIL + SMOKE + FLAME) ====================
  function playDragonlordUlt(ctxObj) {
    const { containerEl, w, h, p1, onImpact, onDone } = ctxObj;
    const ses = makeSession(containerEl, onDone);
    const tx = p1.x;
    const ty = p1.y;
    const tile = p1.tile;
    const DURATION = 2.50;
    const txPct = `${(tx / w) * 100}%`;
    const tyPct = `${(ty / h) * 100}%`;

    const flipX = tx < w * 0.44 ? -1 : 1;

    // z-index 1 sits strictly ABOVE board tiles (0) and strictly BELOW chess pieces (.piece z-index: 2)!
    const sigilImg = ses.track(makeImg(containerEl, 'hac_long/void_sigil.webp', 'vfx5-centered', 1, true));
    const crackImg = ses.track(makeImg(containerEl, 'hac_long/void_crack.webp', 'vfx5-centered', 1, true));
    sigilImg.style.left = txPct; sigilImg.style.top = tyPct;
    crackImg.style.left = txPct; crackImg.style.top = tyPct;

    const vignette = ses.track(makeDiv(containerEl, 'vfx5-vignette vfx5-vig-void', 24));
    vignette.style.setProperty('--tx', txPct);
    vignette.style.setProperty('--ty', tyPct);

    const flash = ses.track(makeDiv(containerEl, 'vfx5-flash vfx5-flash-void', 36));
    flash.style.setProperty('--tx', txPct);
    flash.style.setProperty('--ty', tyPct);

    const beamGlowImg = ses.track(makeImg(containerEl, 'hac_long/void_beam.webp', 'vfx5-centered', 28, true));
    const beamImg = ses.track(makeImg(containerEl, 'hac_long/void_beam.webp', 'vfx5-centered', 29, true));

    const fxCanvas = makeCanvas(containerEl, w, h, 31);
    ses.track(fxCanvas.el);

    const burstImg = ses.track(makeImg(containerEl, 'hac_long/impact_burst.webp', 'vfx5-centered', 33, true));
    burstImg.style.left = txPct; burstImg.style.top = tyPct;

    const callout = ses.track(makeDiv(containerEl, 'vfx5-callout vfx5-co-void', 37, 'THÔN THIÊN!'));
    callout.style.left = txPct;
    callout.style.top = `${Math.max(8, ((ty - tile * 0.80) / h) * 100)}%`;

    const dragonImg = loadImg('hac_long/winged_dragon.webp');
    // Stand slightly further back & higher for a sweeping long-range diagonal breath
    const dW = Math.min(w * 0.78, Math.max(tile * 5.4, 300));
    const dH = dW * (548 / 760);
    const hoverX = clamp(tx - flipX * tile * 2.55, dW * 0.30, w - dW * 0.30);
    const hoverY = clamp(ty - tile * 2.85, dH * 0.34, h - dH * 0.52);
    const startX = hoverX - flipX * w * 0.55;
    const startY = hoverY - h * 0.34;

    const mouthOffsetLocalX = dW * 0.30;
    const mouthOffsetLocalY = dH * 0.14;

    const bW = Math.max(tile * 3.8, Math.abs(tx - hoverX) * 1.48 + tile * 1.35);
    const bH = Math.max(tile * 4.5, (ty - hoverY) * 1.24 + tile * 0.95);
    const beamCX = lerp(hoverX + flipX * mouthOffsetLocalX, tx, 0.52);
    const beamCY = lerp(hoverY + mouthOffsetLocalY, ty, 0.55);
    [beamImg, beamGlowImg].forEach((el) => {
      el.style.left = `${beamCX}px`;
      el.style.top = `${beamCY}px`;
      el.style.width = `${bW}px`;
      el.style.height = `${bH}px`;
    });

    function drawLightning(ctx, x1, y1, x2, y2, segs, amp, width, color, alpha) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = clamp(alpha);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      const dx = x2 - x1, dy = y2 - y1;
      const len = Math.max(1, Math.hypot(dx, dy));
      const nx = -dy / len, ny = dx / len;
      for (let i = 1; i < segs; i++) {
        const f = i / segs;
        const jit = (Math.random() - 0.5) * 2 * amp * Math.sin(f * Math.PI);
        ctx.lineTo(x1 + dx * f + nx * jit, y1 + dy * f + ny * jit);
      }
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.restore();
    }

    const STRIPS = 32;
    function drawWarpedDragon(ctx, cx, cy, scale, rotDeg, timeSec, alpha, breathPower) {
      if (!dragonImg.complete || !dragonImg.naturalWidth || alpha <= 0.01) return;
      const iw = dragonImg.naturalWidth;
      const ih = dragonImg.naturalHeight;
      const srcStep = iw / STRIPS;
      const dstStep = dW / STRIPS;

      ctx.save();
      ctx.globalAlpha = clamp(alpha);
      ctx.translate(cx, cy);
      ctx.rotate((rotDeg * Math.PI) / 180);
      ctx.scale(flipX * scale, scale);

      ctx.shadowColor = breathPower > 0.1 ? '#e879f9' : '#7e22ce';
      ctx.shadowBlur = breathPower > 0.1 ? 28 * (0.5 + breathPower) : 14;

      for (let i = 0; i < STRIPS; i++) {
        const u = i / (STRIPS - 1);
        const sx = i * srcStep;
        const dx = -dW * 0.5 + i * dstStep;

        const tailFactor = Math.pow(clamp(1 - u / 0.55), 1.4);
        const wingFactor = Math.sin(clamp((u - 0.14) / 0.66) * Math.PI);
        const headFactor = Math.pow(clamp((u - 0.62) / 0.38), 1.3);

        const tailWaveY = Math.sin(timeSec * 10.5 - u * 8.6) * (dH * 0.10) * tailFactor;
        const wingFlexY = Math.sin(timeSec * 13.5 - Math.abs(u - 0.45) * 5.2) * (dH * 0.068) * wingFactor;
        const headLungeY = (Math.sin(timeSec * 20) * dH * 0.018 + breathPower * dH * 0.048) * headFactor;
        const dy = tailWaveY + wingFlexY + headLungeY;

        const stripScaleY = 1 + Math.sin(timeSec * 13.5 - Math.abs(u - 0.45) * 3.8) * 0.095 * wingFactor;
        const sh = dH * stripScaleY;
        ctx.drawImage(
          dragonImg,
          sx, 0, srcStep + 0.9, ih,
          dx, -sh * 0.5 + dy, dstStep + 0.95, sh
        );
      }
      ctx.restore();
    }

    const particles = [];
    const smokes = [];
    const flames = [];
    const shards = [];
    const chargeMotes = [];
    const rings = [];

    const spawnSmoke = (x, y, n = 4, spread = tile * 0.85, dark = true) => {
      for (let i = 0; i < n; i++) {
        const ang = -Math.PI * (0.1 + Math.random() * 0.8);
        const spd = 28 + Math.random() * 92;
        smokes.push({
          x: x + (Math.random() - 0.5) * spread,
          y: y + (Math.random() - 0.5) * spread * 0.45,
          vx: Math.cos(ang) * spd * (Math.random() < 0.5 ? -1 : 1) * 0.9,
          vy: -25 - Math.random() * 58,
          r0: tile * (0.28 + Math.random() * 0.28),
          r1: tile * (0.85 + Math.random() * 0.75),
          age: 0,
          life: 0.72 + Math.random() * 0.65,
          dark,
        });
      }
    };

    const spawnFlames = (x, y, n = 5, spread = tile * 0.9) => {
      for (let i = 0; i < n; i++) {
        flames.push({
          x: x + (Math.random() - 0.5) * spread,
          y: y + (Math.random() - 0.5) * spread * 0.35,
          vx: (Math.random() - 0.5) * 44,
          vy: -90 - Math.random() * 145,
          r: tile * (0.18 + Math.random() * 0.24),
          age: 0,
          life: 0.28 + Math.random() * 0.30,
          phase: Math.random() * Math.PI * 2,
          hot: i % 3 === 0,
        });
      }
    };

    const spawnEmbers = (x, y, n, spdMax = 360) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 70 + Math.random() * spdMax;
        particles.push({
          x, y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 65,
          r: 2.0 + Math.random() * 5.0,
          age: 0,
          life: 0.45 + Math.random() * 0.65,
          col: i % 4 === 0 ? '#ffffff' : (i % 3 === 0 ? '#f5d0fe' : (i % 2 === 0 ? '#e879f9' : '#9333ea')),
        });
      }
    };

    const spawnShards = (x, y, n = 34) => {
      for (let i = 0; i < n; i++) {
        const ang = -Math.PI * (0.08 + Math.random() * 0.84);
        const spd = 135 + Math.random() * 305;
        const sz = 5 + Math.random() * 13;
        shards.push({
          x: x + (Math.random() - 0.5) * tile * 0.85,
          y: y + (Math.random() - 0.5) * tile * 0.4,
          vx: Math.cos(ang) * spd * (Math.random() < 0.5 ? -1 : 1) * 0.90,
          vy: Math.sin(ang) * spd * 1.22,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 18,
          sz,
          age: 0,
          life: 0.72 + Math.random() * 0.65,
          col: i % 3 === 0 ? '#4c1d95' : (i % 2 === 0 ? '#2b2435' : '#120c1a'),
          rim: i % 2 === 0 ? '#f0abfc' : '#a855f7',
        });
      }
    };

    const spawnShockwave = (x, y, maxR, width, color, delay = 0) => {
      rings.push({ x, y, maxR, width, color, age: -delay, life: 0.62 });
    };

    let t = 0, hitstop = 0, hitDone = false, last = performance.now();
    function loop(now) {
      if (ses.isClosed()) return;
      const rawDt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (hitstop > 0) hitstop -= rawDt;
      else t += rawDt;

      // 1. Deep Eclipse Vignette (kept softer at center so under-piece sigil glows crisply!)
      let vigA = 0;
      if (t < 0.26) vigA = easeOutCubic(t / 0.26) * 0.82;
      else if (t < 1.96) vigA = 0.82;
      else vigA = (1 - easeInOutQuad(clamp((t - 1.96) / 0.52))) * 0.82;
      vignette.style.opacity = vigA.toFixed(3);

      // 2. Magic Circle Void Sigil (STRICTLY UNDER CHESS PIECES at z-index: 1)
      let sa = 0, ss = 0.28, rot = t * 165;
      if (t < 0.30) { const u = easeOutCubic(t / 0.30); sa = u; ss = lerp(0.28, 1.28, u); }
      else if (t < 1.72) { const u = (t - 0.30) / 1.42; sa = 1; ss = lerp(1.28, 1.62, u); rot = 48 + u * 440; }
      else { const u = easeInCubic(clamp((t - 1.72) / 0.72)); sa = 1 - u; ss = lerp(1.62, 0.22, u); rot = 488 + u * 280; }
      const sSz = tile * 3.6;
      sigilImg.style.width = `${sSz}px`; sigilImg.style.height = `${sSz}px`;
      sigilImg.style.opacity = clamp(sa * 0.96).toFixed(3);
      sigilImg.style.transform = `translate(-50%, -50%) scale(${ss.toFixed(3)}) rotate(${rot.toFixed(1)}deg)`;

      // 3. Dragon choreography (stands further back, roars, charges, blasts long beam!)
      let dx = hoverX, dy = hoverY, dAlpha = 0, dScale = 1, dRot = 0, breathPow = 0, chargePow = 0;
      if (t >= 0.10 && t < 0.56) {
        const u = easeOutQuint((t - 0.10) / 0.46);
        dx = lerp(startX, hoverX, u);
        dy = lerp(startY, hoverY, u) + Math.sin(u * Math.PI) * -tile * 0.58;
        dAlpha = clamp((t - 0.10) / 0.14);
        dScale = lerp(0.60, 1.04, u);
        dRot = flipX * lerp(-22, 5, u);
      } else if (t >= 0.56 && t < 0.78) {
        chargePow = easeOutCubic((t - 0.56) / 0.22);
        dx = hoverX - flipX * chargePow * 16;
        dy = hoverY - chargePow * 9 + Math.sin(t * 22) * 3;
        dAlpha = 1;
        dScale = 1.04 + chargePow * 0.08;
        dRot = flipX * (5 + chargePow * 4);
      } else if (t >= 0.78 && t < 1.74) {
        const bIn = clamp((t - 0.78) / 0.10);
        const bOut = t > 1.50 ? 1 - clamp((t - 1.50) / 0.24) : 1;
        breathPow = bIn * bOut;
        dx = hoverX + Math.sin(t * 36) * 4.5 * breathPow - flipX * breathPow * 18;
        dy = hoverY + Math.sin(t * 14) * 9 - breathPow * 7;
        dAlpha = 1;
        dScale = 1.08 + Math.sin(t * 30) * 0.025 * breathPow;
        dRot = flipX * (2 - breathPow * 8 + Math.sin(t * 9) * 2.2);
      } else if (t >= 1.74) {
        const u = easeInCubic(clamp((t - 1.74) / 0.68));
        dx = hoverX - flipX * 14 + flipX * u * w * 0.42;
        dy = hoverY - u * h * 0.42;
        dAlpha = 1 - u;
        dScale = lerp(1.08, 0.70, u);
        dRot = flipX * lerp(-2, -22, u);
      }

      const mouthX = dx + flipX * mouthOffsetLocalX * dScale;
      const mouthY = dy + mouthOffsetLocalY * dScale;

      // 4. Canvas: shadow sweep + billowing smoke + flickering flame tongues + lightning + dragon + shockwaves + shards + embers
      const ctx = fxCanvas.ctx;
      if (ctx) {
        ctx.clearRect(0, 0, w, h);

        if (t < 0.54) {
          const su = t / 0.54;
          const sx = lerp(-w * 0.35, w * 1.35, flipX > 0 ? su : 1 - su);
          ctx.save();
          ctx.globalAlpha = Math.sin(su * Math.PI) * 0.46;
          ctx.fillStyle = '#06020d';
          ctx.beginPath();
          ctx.ellipse(sx, h * 0.52, w * 0.46, h * 0.15, flipX * -0.25, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        if (dAlpha > 0.05) {
          ctx.save();
          ctx.globalAlpha = dAlpha * 0.38;
          ctx.fillStyle = '#06010e';
          ctx.beginPath();
          ctx.ellipse(dx + flipX * 14, Math.min(h - tile * 0.18, ty + tile * 0.12), dW * 0.36 * dScale, dH * 0.12 * dScale, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Billowing dark-violet volumetric smoke puffs (behind flames & dragon!)
        for (let i = smokes.length - 1; i >= 0; i--) {
          const sm = smokes[i];
          sm.age += rawDt;
          if (sm.age >= sm.life) { smokes.splice(i, 1); continue; }
          const u = sm.age / sm.life;
          sm.x += sm.vx * rawDt;
          sm.y += sm.vy * rawDt;
          sm.vx *= 0.96;
          sm.vy *= 0.985;
          const r = lerp(sm.r0, sm.r1, easeOutCubic(u));
          const a = (u < 0.2 ? u / 0.2 : 1 - Math.pow((u - 0.2) / 0.8, 1.35)) * (sm.dark ? 0.52 : 0.36);
          ctx.save();
          const sg = ctx.createRadialGradient(sm.x, sm.y, r * 0.08, sm.x, sm.y, r);
          if (sm.dark) {
            sg.addColorStop(0, `rgba(28, 12, 46, ${a.toFixed(3)})`);
            sg.addColorStop(0.52, `rgba(48, 18, 78, ${(a * 0.65).toFixed(3)})`);
            sg.addColorStop(1, 'rgba(18, 6, 30, 0)');
          } else {
            sg.addColorStop(0, `rgba(192, 38, 211, ${a.toFixed(3)})`);
            sg.addColorStop(0.55, `rgba(107, 33, 168, ${(a * 0.5).toFixed(3)})`);
            sg.addColorStop(1, 'rgba(88, 28, 135, 0)');
          }
          ctx.fillStyle = sg;
          ctx.beginPath(); ctx.arc(sm.x, sm.y, r, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }

        // Flickering rising violet-white void flame tongues around crater
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = flames.length - 1; i >= 0; i--) {
          const fl = flames[i];
          fl.age += rawDt;
          if (fl.age >= fl.life) { flames.splice(i, 1); continue; }
          const u = fl.age / fl.life;
          fl.x += (fl.vx + Math.sin(t * 24 + fl.phase) * 35) * rawDt;
          fl.y += fl.vy * rawDt;
          const r = fl.r * (1 - u * 0.62);
          const a = (u < 0.18 ? u / 0.18 : 1 - (u - 0.18) / 0.82) * 0.88;
          const fg = ctx.createRadialGradient(fl.x, fl.y + r * 0.25, r * 0.06, fl.x, fl.y, r * 1.45);
          if (fl.hot) {
            fg.addColorStop(0, `rgba(255, 255, 255, ${a.toFixed(3)})`);
            fg.addColorStop(0.35, `rgba(240, 171, 252, ${(a * 0.92).toFixed(3)})`);
            fg.addColorStop(0.75, `rgba(192, 38, 211, ${(a * 0.45).toFixed(3)})`);
            fg.addColorStop(1, 'rgba(147, 51, 234, 0)');
          } else {
            fg.addColorStop(0, `rgba(232, 121, 249, ${a.toFixed(3)})`);
            fg.addColorStop(0.48, `rgba(147, 51, 234, ${(a * 0.72).toFixed(3)})`);
            fg.addColorStop(1, 'rgba(88, 28, 135, 0)');
          }
          ctx.fillStyle = fg;
          ctx.beginPath();
          ctx.ellipse(fl.x, fl.y, r * 0.82, r * 1.55, Math.sin(t * 12 + fl.phase) * 0.18, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        drawWarpedDragon(ctx, dx, dy, dScale, dRot, t, dAlpha, Math.max(breathPow, chargePow * 0.8));

        // Charge-up orb & imploding violet energy motes into roaring jaws
        if (t >= 0.48 && t <= 0.86) {
          if (Math.random() < 0.92) {
            const a = Math.random() * Math.PI * 2;
            const dist = tile * (1.2 + Math.random() * 2.2);
            chargeMotes.push({
              x: mouthX + Math.cos(a) * dist,
              y: mouthY + Math.sin(a) * dist,
              age: 0,
              life: 0.22 + Math.random() * 0.14,
              r: 2.2 + Math.random() * 3.5,
            });
          }
          const orbR = tile * (0.28 + chargePow * 0.56 + Math.sin(t * 48) * 0.06);
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const og = ctx.createRadialGradient(mouthX, mouthY, orbR * 0.1, mouthX, mouthY, orbR);
          og.addColorStop(0, 'rgba(255,255,255,1)');
          og.addColorStop(0.32, 'rgba(240,171,252,0.95)');
          og.addColorStop(0.68, 'rgba(168,85,247,0.55)');
          og.addColorStop(1, 'rgba(168,85,247,0)');
          ctx.fillStyle = og;
          ctx.beginPath(); ctx.arc(mouthX, mouthY, orbR, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = chargeMotes.length - 1; i >= 0; i--) {
          const m = chargeMotes[i];
          m.age += rawDt;
          if (m.age >= m.life) { chargeMotes.splice(i, 1); continue; }
          const k = easeInCubic(m.age / m.life);
          ctx.globalAlpha = 1 - k * 0.4;
          ctx.fillStyle = '#f5d0fe';
          ctx.beginPath();
          ctx.arc(lerp(m.x, mouthX, k), lerp(m.y, mouthY, k), m.r * (1 - k * 0.5), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        if (breathPow > 0.18) {
          drawLightning(ctx, mouthX, mouthY, tx, ty, 9, tile * 0.55, 3.0, '#e879f9', breathPow * 0.90);
          drawLightning(ctx, mouthX, mouthY, tx, ty, 8, tile * 0.28, 1.4, '#ffffff', breathPow * 0.88);
          if (Math.random() < 0.65) {
            const ang = Math.random() * Math.PI * 2;
            const rLen = tile * (1.2 + Math.random() * 1.4);
            drawLightning(ctx, tx, ty, tx + Math.cos(ang) * rLen, ty + Math.sin(ang) * rLen * 0.65, 6, tile * 0.25, 2.2, '#d946ef', breathPow * 0.85);
          }
        }

        for (let i = rings.length - 1; i >= 0; i--) {
          const rg = rings[i];
          rg.age += rawDt;
          if (rg.age < 0) continue;
          if (rg.age >= rg.life) { rings.splice(i, 1); continue; }
          const u = easeOutQuint(rg.age / rg.life);
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = (1 - u) * 0.90;
          ctx.strokeStyle = rg.color;
          ctx.lineWidth = Math.max(1.5, rg.width * (1 - u * 0.72));
          ctx.beginPath();
          ctx.ellipse(rg.x, rg.y, rg.maxR * u, rg.maxR * u * 0.62, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        for (let i = shards.length - 1; i >= 0; i--) {
          const s = shards[i];
          s.age += rawDt;
          if (s.age >= s.life) { shards.splice(i, 1); continue; }
          s.vy += 740 * rawDt;
          s.x += s.vx * rawDt;
          s.y += s.vy * rawDt;
          s.rot += s.vrot * rawDt;
          const a = 1 - Math.pow(s.age / s.life, 1.75);
          ctx.save();
          ctx.globalAlpha = clamp(a);
          ctx.translate(s.x, s.y);
          ctx.rotate(s.rot);
          ctx.fillStyle = s.col;
          ctx.strokeStyle = s.rim;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(-s.sz * 0.6, -s.sz * 0.35);
          ctx.lineTo(s.sz * 0.55, -s.sz * 0.58);
          ctx.lineTo(s.sz * 0.72, s.sz * 0.25);
          ctx.lineTo(-s.sz * 0.38, s.sz * 0.55);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.age += rawDt;
          if (p.age >= p.life) { particles.splice(i, 1); continue; }
          p.x += p.vx * rawDt; p.y += p.vy * rawDt;
          p.vx *= 0.94; p.vy *= 0.94;
          const a = 1 - p.age / p.life;
          ctx.globalAlpha = a;
          ctx.fillStyle = p.col;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * (0.35 + 0.65 * a), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 5. Double-layered blazing Void Fire Breath Beam + continuous smoke & flame spawn
      if (t >= 0.76 && t <= 1.72) {
        const u = clamp((t - 0.76) / 0.10);
        const fadeOut = t > 1.46 ? 1 - clamp((t - 1.46) / 0.26) : 1;
        const pulse = 1 + Math.sin(t * 48) * 0.08;
        beamImg.style.opacity = clamp(u * fadeOut * 1.1).toFixed(3);
        beamImg.style.transform = `translate(-50%, -50%) scale(${(flipX * pulse).toFixed(3)}, ${lerp(0.22, 1.06, easeOutQuint(u)).toFixed(3)})`;
        beamGlowImg.style.opacity = clamp(u * fadeOut * 0.72).toFixed(3);
        beamGlowImg.style.transform = `translate(-50%, -50%) scale(${(flipX * pulse * 1.30).toFixed(3)}, ${lerp(0.28, 1.14, easeOutQuint(u)).toFixed(3)})`;
        if (Math.random() < 0.88) spawnEmbers(tx, ty, 3, 240);
        if (Math.random() < 0.78) spawnFlames(tx, ty, 2, tile * 1.25);
        if (Math.random() < 0.52) spawnSmoke(tx, ty, 1, tile * 1.15, Math.random() < 0.68);
        if (Math.random() < 0.28) spawnSmoke(mouthX, mouthY, 1, tile * 0.45, false);
      } else {
        beamImg.style.opacity = '0';
        beamGlowImg.style.opacity = '0';
        // Lingering smoke & soft flames rising from the cracked abyss!
        if (t > 1.72 && t < 2.25 && Math.random() < 0.36) {
          spawnSmoke(tx, ty, 1, tile * 1.3, true);
          if (Math.random() < 0.55) spawnFlames(tx, ty, 1, tile * 1.05);
        }
      }

      // 6. Impact Hitstop + burst smoke + flames + shards + shockwaves at t = 0.82s
      if (t >= 0.82 && !hitDone) {
        hitDone = true;
        hitstop = 0.080;
        spawnEmbers(tx, ty, 82, 410);
        spawnShards(tx, ty, 34);
        spawnSmoke(tx, ty, 12, tile * 1.35, true);
        spawnSmoke(tx, ty, 8, tile * 1.05, false);
        spawnFlames(tx, ty, 18, tile * 1.35);
        spawnShockwave(tx, ty, Math.max(w, h) * 0.68, 18, '#ffffff', 0.0);
        spawnShockwave(tx, ty, Math.max(w, h) * 0.92, 14, '#e879f9', 0.07);
        spawnShockwave(tx, ty, Math.max(w, h) * 1.12, 10, '#9333ea', 0.14);
        onImpact?.();
      }

      // Ground Void Crack (STRICTLY UNDER CHESS PIECES at z-index: 1)
      if (t >= 0.80 && t <= 2.42) {
        const u = clamp((t - 0.80) / 0.14);
        const fadeOut = t > 1.88 ? 1 - easeInOutQuad(clamp((t - 1.88) / 0.54)) : 1;
        const pulse = 1 + Math.sin(t * 14) * 0.03;
        const cSz = tile * 4.55;
        crackImg.style.width = `${cSz}px`;
        crackImg.style.height = `${cSz}px`;
        crackImg.style.opacity = clamp(u * fadeOut * 0.96).toFixed(3);
        crackImg.style.transform = `translate(-50%, -50%) scale(${(lerp(0.55, 1.08, easeOutQuint(u)) * pulse).toFixed(3)})`;
      } else {
        crackImg.style.opacity = '0';
      }

      if (t >= 0.82 && t <= 1.48) {
        const u = clamp((t - 0.82) / 0.66);
        const bs = lerp(0.32, 2.30, easeOutQuint(u));
        const ba = u < 0.16 ? 1 : 1 - easeOutCubic((u - 0.16) / 0.84);
        const bSz = tile * 4.3;
        burstImg.style.width = `${bSz}px`; burstImg.style.height = `${bSz}px`;
        burstImg.style.opacity = clamp(ba).toFixed(3);
        burstImg.style.transform = `translate(-50%, -50%) scale(${bs.toFixed(3)}) rotate(${(u * 34).toFixed(1)}deg)`;
      } else {
        burstImg.style.opacity = '0';
      }

      if (t >= 0.82 && t <= 1.38) {
        const fu = clamp((t - 0.82) / 0.18);
        flash.style.opacity = (t < 1.00 ? (1 - fu) * 0.92 : 0).toFixed(3);
        const amp = (1 - clamp((t - 0.82) / 0.56)) * 15;
        if (ses.shakeHost) {
          ses.shakeHost.style.transform = `translate(${((Math.random() - 0.5) * 2 * amp).toFixed(1)}px, ${((Math.random() - 0.5) * 2 * amp).toFixed(1)}px)`;
        }
      } else {
        flash.style.opacity = '0';
        if (ses.shakeHost) ses.shakeHost.style.transform = '';
      }

      if (t >= 0.88 && t <= 2.18) {
        const u = clamp((t - 0.88) / 1.30);
        const lift = easeOutCubic(u) * 36;
        const ca = u < 0.12 ? u / 0.12 : 1 - clamp((u - 0.62) / 0.38);
        callout.style.opacity = clamp(ca).toFixed(3);
        callout.style.transform = `translate(-50%, calc(-50% - ${lift.toFixed(1)}px)) scale(${lerp(1.42, 1.0, Math.min(1, u * 4)).toFixed(3)})`;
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
    const ringImg = ses.track(makeImg(containerEl, 'ngo_khong/ring.webp', 'vfx5-centered', 1, true));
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

    const sigilImg = ses.track(makeImg(containerEl, 'anh_su/sigil.webp', 'vfx5-centered', 1, true));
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

  // ==================== 5. LÔI THẦN CHẤN THIÊN — LÔI TRÌ & CỬU THIÊN THẦN LÔI (VERTICAL STRIKE, DT-INVARIANT) ====================
  function playThunderlordSkill(ctxObj, isUlt) {
    const { containerEl, w, h, p1, rawP1, rows, cols, isFlipped, missed, onImpact, onDone } = ctxObj;
    const ses = makeSession(containerEl, onDone);
    const tx = p1.x, ty = p1.y, tile = p1.tile;
    const txPct = `${(tx / w) * 100}%`;
    const tyPct = `${(ty / h) * 100}%`;
    const DURATION = isUlt ? 1.46 : 0.82;
    const S1_T = isUlt ? 0.30 : 0.24;
    const S2_T = 0.52;

    // Clipped host keeps lightning pillars clean on 360-390px mobile screens
    const clipHost = ses.track(document.createElement('div'));
    clipHost.style.position = 'absolute';
    clipHost.style.inset = '0';
    clipHost.style.overflow = 'hidden';
    clipHost.style.pointerEvents = 'none';
    clipHost.style.zIndex = '34';
    containerEl.appendChild(clipHost);

    // Monochrome-first electric violet-gold glaze on victim piece
    const glazed = [];
    const applyGlaze = (on) => {
      if (on && rawP1) {
        const cell = getCellEl(containerEl, rawP1.r, rawP1.c, rows, cols, isFlipped);
        const pc = cell && cell.querySelector('.piece, .fp-piece');
        if (pc && !glazed.length) {
          glazed.push({ el: pc, f: pc.style.filter || '', s: pc.style.boxShadow || '' });
          pc.style.filter = 'grayscale(0.84) sepia(0.35) hue-rotate(218deg) saturate(2.1) brightness(1.12)';
          pc.style.boxShadow = '0 0 14px rgba(192, 132, 252, 0.90), inset 0 0 8px rgba(255, 238, 88, 0.55)';
        }
      } else if (!on) {
        glazed.forEach(({ el, f, s }) => { el.style.filter = f; el.style.boxShadow = s; });
        glazed.length = 0;
      }
    };
    const origCleanup = ses.cleanup;
    ses.cleanup = () => { applyGlaze(false); origCleanup(); };

    // True Alpha WebP (NO mix-blend-mode: screen!) -> zero black boxes even inside clipHost on iOS Safari / Android WebView!
    const sigilImg = ses.track(makeImg(containerEl, 'loi_than/sigil_alpha.webp', 'vfx5-centered', 1, false));
    const impactImg = makeImg(clipHost, 'loi_than/impact_alpha.webp', 'vfx5-centered', 35, false);
    const boltImg = makeImg(clipHost, 'loi_than/bolt_a_alpha.webp', 'vfx5-bolt', 36, false);
    sigilImg.style.left = txPct; sigilImg.style.top = tyPct;
    impactImg.style.left = txPct; impactImg.style.top = tyPct;
    boltImg.style.left = txPct; boltImg.style.top = `${((ty + tile * 0.14) / h) * 100}%`;

    const fx = makeCanvas(clipHost, w, h, 38);

    const sparks = [];
    const arcs = [];
    const spawnInward = () => {
      const a = Math.random() * Math.PI * 2;
      const d = tile * (1.1 + Math.random() * 0.9);
      const spd = d * 3.2;
      sparks.push({
        x: tx + Math.cos(a) * d, y: ty + Math.sin(a) * d,
        vx: -Math.cos(a) * spd, vy: -Math.sin(a) * spd,
        r: tile * (0.032 + Math.random() * 0.032),
        age: 0, life: 0.28, col: Math.random() < 0.5 ? '#ffe082' : '#d500f9',
      });
    };
    const spawnStrikeBurst = (n) => {
      for (let i = 0; i < n; i++) {
        // Outward ring (r = tile * 0.42) so victim glyph stays crisp!
        const a = (i / n) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
        const sr = tile * 0.42;
        const spd = tile * (2.6 + Math.random() * 5.2);
        sparks.push({
          x: tx + Math.cos(a) * sr, y: ty + Math.sin(a) * sr,
          vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - tile * 0.8,
          r: tile * (0.032 + Math.random() * 0.044),
          age: 0, life: 0.34 + Math.random() * 0.28,
          col: i % 3 === 0 ? '#ffffff' : (i % 2 === 0 ? '#ffe082' : '#c084fc'),
        });
      }
      // Radiating ground jagged lightning arcs
      for (let k = 0; k < (isUlt ? 5 : 3); k++) {
        const ang = (k / (isUlt ? 5 : 3)) * Math.PI * 2 + Math.random() * 0.6;
        const len = tile * (1.2 + Math.random() * 0.9);
        arcs.push({ x1: tx, y1: ty, x2: tx + Math.cos(ang) * len, y2: ty + Math.sin(ang) * len * 0.72, age: 0, life: 0.20 });
      }
    };

    const drawJag = (ctx, x1, y1, x2, y2, segs, amp, width, col, alpha) => {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = clamp(alpha);
      ctx.strokeStyle = col; ctx.lineWidth = width; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x1, y1);
      const dx = x2 - x1, dy = y2 - y1, len = Math.max(1, Math.hypot(dx, dy));
      const nx = -dy / len, ny = dx / len;
      for (let i = 1; i < segs; i++) {
        const f = i / segs;
        const j = (Math.random() - 0.5) * 2 * amp * Math.sin(f * Math.PI);
        ctx.lineTo(x1 + dx * f + nx * j, y1 + dy * f + ny * j);
      }
      ctx.lineTo(x2, y2); ctx.stroke();
      ctx.restore();
    };

    let t = 0, hitstop = 0, s1Done = false, s2Done = false, lastFrameIdx = -1, last = performance.now();
    function loop(now) {
      if (ses.isClosed()) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      if (hitstop > 0) hitstop -= dt;
      else t += dt;

      if (t < S1_T && Math.random() < 0.8) spawnInward();

      // Ground sigil (z-index: 1, strictly under chess pieces)
      let sa = 0, ss = 0.28, rot = t * 140;
      if (t < S1_T) { const u = easeOutCubic(t / S1_T); sa = u; ss = lerp(0.32, 1.15, u); }
      else if (t < (isUlt ? 0.92 : 0.62)) { sa = 1; ss = 1.15 + Math.sin(t * 28) * 0.05; rot = 47 + (t - S1_T) * 240; }
      else { const u = clamp((t - (isUlt ? 0.92 : 0.62)) / 0.44); sa = 1 - u; ss = lerp(1.15, 1.42, u); }
      const sigSz = tile * (isUlt ? 3.05 : 2.15);
      sigilImg.style.width = `${sigSz}px`; sigilImg.style.height = `${sigSz}px`;
      sigilImg.style.opacity = clamp(sa).toFixed(3);
      sigilImg.style.transform = `translate(-50%, -50%) scale(${ss.toFixed(3)}) rotate(${rot.toFixed(1)}deg)`;

      if (t >= S1_T && !s1Done) {
        s1Done = true;
        hitstop = isUlt ? 0.036 : 0.026;
        applyGlaze(true);
        spawnStrikeBurst(isUlt ? 18 : 14);
        if (!isUlt) onImpact?.();
      }
      if (isUlt && t >= S2_T && !s2Done) {
        s2Done = true;
        hitstop = 0.048;
        spawnStrikeBurst(28);
        onImpact?.();
      }
      if (t >= (isUlt ? 1.08 : 0.64)) applyGlaze(false);

      // Vertical strobing bolt_a <-> bolt_b pillar straight from top of board!
      const boltEnd = isUlt ? 0.84 : 0.46;
      if (t >= S1_T && t <= boltEnd) {
        const frameIdx = Math.floor((t - S1_T) / 0.05);
        if (frameIdx !== lastFrameIdx) {
          lastFrameIdx = frameIdx;
          boltImg.src = BASE + ((frameIdx % 2 === 0) ? 'loi_than/bolt_a_alpha.webp' : 'loi_than/bolt_b_alpha.webp');
        }
        const flip = (frameIdx % 4 >= 2) ? -1 : 1;
        const isS2 = isUlt && t >= S2_T && t < 0.70;
        const wSc = isS2 ? 1.18 : (isUlt ? 0.92 : 0.56);
        const fadeOut = t > boltEnd - 0.14 ? 1 - clamp((t - (boltEnd - 0.14)) / 0.14) : 1;
        const flicker = Math.sin(t * 95) > -0.35 ? 1 : 0.55;
        boltImg.style.width = `${tile * 3.8}px`;
        boltImg.style.height = `${h * 0.84}px`;
        boltImg.style.opacity = clamp(fadeOut * flicker).toFixed(3);
        boltImg.style.transform = `translate(-50%, -90%) scaleX(${(flip * wSc).toFixed(2)}) scaleY(${isS2 ? 1.06 : 1.0})`;
      } else {
        boltImg.style.opacity = '0';
      }

      if (t >= S1_T && t <= (isUlt ? 1.08 : 0.68)) {
        const isS2 = isUlt && t >= S2_T;
        const u = clamp(isS2 ? (t - S2_T) / 0.52 : (t - S1_T) / 0.24);
        const sc = isS2 ? lerp(0.32, 1.85, easeOutQuint(u)) : lerp(0.28, 1.25, easeOutQuint(u));
        const op = u < 0.16 ? 1 : 1 - easeOutCubic((u - 0.16) / 0.84);
        impactImg.style.width = `${tile * 3.2}px`; impactImg.style.height = `${tile * 3.2}px`;
        impactImg.style.opacity = clamp(op * 0.92).toFixed(3);
        impactImg.style.transform = `translate(-50%, -50%) scale(${sc.toFixed(3)}) rotate(${(u * 22).toFixed(1)}deg)`;
      } else impactImg.style.opacity = '0';

      // Mobile-friendly vertical slam shake (<= 4.6px ult, 2.8px skill1)
      const shStart = (isUlt && t >= S2_T) ? S2_T : S1_T;
      const shDur = (isUlt && t >= S2_T) ? 0.22 : 0.12;
      const shAmp = (isUlt && t >= S2_T) ? 4.6 : 2.8;
      if (t >= shStart && t <= shStart + shDur && ses.shakeHost) {
        const amp = (1 - (t - shStart) / shDur) * shAmp;
        ses.shakeHost.style.transform = `translate(${((Math.random() - 0.5) * 1.4 * amp).toFixed(1)}px, ${((Math.random() - 0.5) * 2.0 * amp).toFixed(1)}px)`;
      } else if (ses.shakeHost) ses.shakeHost.style.transform = '';

      const ctx = fx.ctx;
      if (ctx) {
        ctx.clearRect(0, 0, w, h);

        // Deep electric-indigo value dip behind lightning strikes so white-gold bolts pop!
        if (isUlt && t >= S1_T - 0.08 && t <= 0.88) {
          const du = t < S1_T ? clamp((t - (S1_T - 0.08)) / 0.08) : (t > 0.66 ? 1 - clamp((t - 0.66) / 0.22) : 1);
          ctx.fillStyle = `rgba(14, 10, 38, ${(du * 0.28).toFixed(3)})`;
          ctx.fillRect(0, 0, w, h);
        }

        // 2-frame blinding flash on strikes
        const flT = (isUlt && t >= S2_T) ? S2_T : S1_T;
        if (t >= flT && t <= flT + 0.075) {
          const fu = 1 - (t - flT) / 0.075;
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = `rgba(255, 248, 210, ${(fu * (isUlt ? 0.42 : 0.26)).toFixed(3)})`;
          ctx.fillRect(0, 0, w, h);
          ctx.restore();
        }

        // Radiating ground arcs
        for (let i = arcs.length - 1; i >= 0; i--) {
          const ar = arcs[i];
          ar.age += dt;
          if (ar.age >= ar.life) { arcs.splice(i, 1); continue; }
          const a = 1 - ar.age / ar.life;
          drawJag(ctx, ar.x1, ar.y1, ar.x2, ar.y2, 6, tile * 0.24, 3.0, '#c084fc', a);
          drawJag(ctx, ar.x1, ar.y1, ar.x2, ar.y2, 6, tile * 0.14, 1.3, '#fffde7', a);
        }

        // dt-invariant, tile-scaled electric sparks
        const dampSpark = Math.pow(0.88, dt * 60);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = sparks.length - 1; i >= 0; i--) {
          const p = sparks[i];
          p.age += dt;
          if (p.age >= p.life) { sparks.splice(i, 1); continue; }
          p.vx *= dampSpark; p.vy *= dampSpark;
          p.x += p.vx * dt; p.y += p.vy * dt;
          const a = 1 - p.age / p.life;
          ctx.globalAlpha = a;
          ctx.fillStyle = p.col;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.4 + 0.6 * a), 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }

      if (t >= DURATION) {
        ses.cleanup();
        return;
      }
      ses.setRaf(requestAnimationFrame(loop));
    }
    ses.setRaf(requestAnimationFrame(loop));
  }

  // ==================== 6. BĂNG HẬU — ĐÓNG BĂNG 3 LỚP ALPHA WEBP (CHUẨN 5 TIÊU CHÍ AAA) ====================
  function playFrostqueenSkill(ctxObj, isUlt) {
    const { containerEl, w, h, p1, targets, rawP1, rawTargets, rows, cols, isFlipped, onImpact, onDone } = ctxObj;
    const ses = makeSession(containerEl, onDone);
    const DURATION = isUlt ? 1.42 : 0.86;
    const SNAP_T = isUlt ? 0.18 : 0.14;
    const HOLD_END = isUlt ? 1.02 : 0.62;

    // Resolve target cells (ult freezes up to 2 targets, skill1 freezes p1)
    const freezeList = [];
    if (isUlt && targets && targets.length) {
      targets.slice(0, 2).forEach((pos, idx) => {
        freezeList.push({ pos, raw: (rawTargets && rawTargets[idx]) || null });
      });
    } else {
      freezeList.push({ pos: p1, raw: rawP1 });
    }

    // Track actual DOM .piece elements so we can apply icy glaze (#7BE7FF) cleanly & restore on shatter!
    const glazedPieces = [];
    const applyGlaze = (active) => {
      if (active) {
        freezeList.forEach(({ raw }) => {
          if (!raw) return;
          const cell = getCellEl(containerEl, raw.r, raw.c, rows, cols, isFlipped);
          const pc = cell && cell.querySelector('.piece, .fp-piece');
          if (pc && !glazedPieces.some((g) => g.el === pc)) {
            glazedPieces.push({ el: pc, oldFilter: pc.style.filter || '', oldShadow: pc.style.boxShadow || '' });
            // Monochrome first -> consistent frosty cyan tint across Red/Blue/Black/Gold pieces!
            pc.style.filter = 'grayscale(0.62) sepia(0.38) hue-rotate(168deg) saturate(2.1) brightness(1.06)';
            pc.style.boxShadow = '0 0 12px rgba(77, 208, 225, 0.85), inset 0 0 8px rgba(240, 252, 255, 0.55)';
          }
        });
      } else {
        glazedPieces.forEach(({ el, oldFilter, oldShadow }) => {
          el.style.filter = oldFilter;
          el.style.boxShadow = oldShadow;
        });
        glazedPieces.length = 0;
      }
    };

    // Ensure piece glaze is ALWAYS cleaned up if session closes early
    const origCleanup = ses.cleanup;
    ses.cleanup = () => {
      applyGlaze(false);
      origCleanup();
    };

    // True Alpha WebP layers per target: sigil UNDER piece (z-index: 1), crystal ABOVE piece Y-sorted by row (30 + row)
    const nodes = freezeList.map(({ pos, raw }) => {
      const sortRow = raw && typeof raw.r === 'number' ? raw.r : 0;
      const sigil = ses.track(makeImg(containerEl, 'bang_hau/frost_sigil_alpha.webp', 'vfx5-centered', 1, false));
      const crystal = ses.track(makeImg(containerEl, 'bang_hau/frost_crystal_alpha.webp', 'vfx5-centered', 30 + sortRow, false));
      sigil.style.left = `${pos.x}px`; sigil.style.top = `${pos.y}px`;
      crystal.style.left = `${pos.x}px`; crystal.style.top = `${pos.y + pos.tile * 0.02}px`;
      const callout = ses.track(makeDiv(containerEl, 'vfx5-callout', 36, isUlt ? '' : 'BẪY BĂNG!'));
      callout.style.display = isUlt ? 'none' : '';
      callout.style.left = `${pos.x}px`;
      callout.style.top = `${Math.max(8, ((pos.y - pos.tile * 0.72) / h) * 100)}%`;
      callout.style.color = '#f0fcff';
      callout.style.textShadow = '0 2px 0 #0b2545, 0 0 12px rgba(77,208,225,0.95)';
      return { pos, sigil, crystal, callout };
    });

    const fxCanvas = makeCanvas(containerEl, w, h, 31);
    ses.track(fxCanvas.el);

    const shards = [];
    const mist = [];
    const snow = [];
    const spawnSnow = (pos, n = 10) => {
      for (let i = 0; i < n; i++) {
        snow.push({
          x: pos.x + (Math.random() - 0.5) * pos.tile * 1.45,
          y: pos.y - pos.tile * (0.45 + Math.random() * 0.55),
          vx: (Math.random() - 0.5) * 26,
          vy: 18 + Math.random() * 34,
          r: 1.2 + Math.random() * 2.4,
          age: 0, life: 0.7 + Math.random() * 0.45,
        });
      }
    };
    const spawnMist = (pos, n = 4, outward = true) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = outward ? (18 + Math.random() * 42) : (-(14 + Math.random() * 26));
        mist.push({
          x: pos.x + Math.cos(a) * pos.tile * (outward ? 0.3 : 0.9),
          y: pos.y + Math.sin(a) * pos.tile * (outward ? 0.2 : 0.6),
          vx: Math.cos(a) * spd, vy: Math.sin(a) * spd * 0.65,
          r0: pos.tile * 0.36, r1: pos.tile * (outward ? 1.05 : 0.28),
          age: 0, life: outward ? (0.55 + Math.random() * 0.4) : 0.24,
        });
      }
    };
    const spawnIceShards = (pos, n = 18) => {
      const palette = ['#f0fcff', '#80deea', '#4dd0e1', '#0288d1', '#0b2545'];
      for (let i = 0; i < n; i++) {
        // Spawn from the crystal ring edge bursting OUTWARD so the piece glyph stays 100% readable!
        const a = (i / n) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
        const startR = pos.tile * (0.44 + Math.random() * 0.14);
        const spd = 110 + Math.random() * 195;
        const sz = 3.2 + Math.random() * (i % 4 === 0 ? 7.5 : 4.8);
        shards.push({
          x: pos.x + Math.cos(a) * startR,
          y: pos.y + Math.sin(a) * startR,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 25,
          rot: a + Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 18,
          sz,
          col: palette[i % palette.length],
          rim: i % 2 === 0 ? '#f0fcff' : '#80deea',
          age: 0,
          life: 0.30 + Math.random() * 0.28,
        });
      }
    };

    let t = 0, hitstop = 0, snapDone = false, shatterDone = false, last = performance.now();
    // Seed gentle anticipation mist pulling IN
    freezeList.forEach(({ pos }) => spawnMist(pos, 5, false));

    function loop(now) {
      if (ses.isClosed()) return;
      const rawDt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (hitstop > 0) hitstop -= rawDt;
      else t += rawDt;

      // SNAP-FREEZE impact at 0.18s (instant lock + crisp 3px shake + short hitstop + icy glaze!)
      if (t >= SNAP_T && !snapDone) {
        snapDone = true;
        hitstop = 0.032;
        applyGlaze(true);
        freezeList.forEach(({ pos }) => {
          spawnMist(pos, 5, true);
          spawnSnow(pos, 10);
        });
        onImpact?.();
      }

      // CRACK & SHATTER at HOLD_END (NOT a dull fade-out!)
      if (t >= HOLD_END && !shatterDone) {
        shatterDone = true;
        applyGlaze(false);
        freezeList.forEach(({ pos }) => spawnIceShards(pos, isUlt ? 24 : 18));
      }

      // Animate per-target Alpha WebP layers (sigil under piece, crystal above piece)
      nodes.forEach(({ pos, sigil, crystal, callout }) => {
        const tile = pos.tile;
        // 1. Frost Sigil (z-index: 1, strictly UNDER chess piece)
        const sSz = tile * 2.15;
        let sa = 0, ss = 1.25, srot = 0;
        if (t < SNAP_T) {
          const u = t / SNAP_T;
          sa = clamp(u * 1.15);
          ss = lerp(1.38, 0.92, easeOutCubic(u)); // Contracts sharply into snap!
          srot = lerp(-42, 0, easeOutCubic(u));
        } else if (t < HOLD_END) {
          sa = 0.94;
          ss = 1.02 + Math.sin(t * 6) * 0.01;
          srot = (t - SNAP_T) * 18;
        } else {
          const u = clamp((t - HOLD_END) / (DURATION - HOLD_END));
          sa = 0.94 * (1 - u);
          ss = lerp(1.02, 1.18, u);
          srot = 16 + u * 22;
        }
        sigil.style.width = `${sSz}px`; sigil.style.height = `${sSz}px`;
        sigil.style.opacity = clamp(sa).toFixed(3);
        sigil.style.transform = `translate(-50%, -50%) scale(${ss.toFixed(3)}) rotate(${srot.toFixed(1)}deg)`;

        // 2. Asymmetric Beveled Ice Crystal Crown (z-index: 30, ABOVE piece w/ OPEN center!)
        const cSz = tile * 1.44;
        let ca = 0, csx = 1, csy = 1, cyOff = 0;
        if (t >= SNAP_T && t < SNAP_T + 0.08) {
          // 80ms SNAP eruption from below!
          const u = easeOutQuint((t - SNAP_T) / 0.08);
          ca = 1;
          csx = lerp(0.55, 1.06, u);
          csy = lerp(0.18, 1.08, u);
          cyOff = lerp(tile * 0.28, -tile * 0.02, u);
        } else if (t >= SNAP_T + 0.08 && t < HOLD_END) {
          // Rock-solid frozen hold
          ca = 0.96;
          csx = 1.0; csy = 1.0;
        } else if (t >= HOLD_END) {
          // Instant snap-off into shattering shards
          const u = clamp((t - HOLD_END) / 0.10);
          ca = Math.max(0, 1 - u * 1.8);
          csx = lerp(1.0, 1.16, u);
          csy = lerp(1.0, 1.12, u);
        }
        crystal.style.width = `${cSz}px`; crystal.style.height = `${cSz}px`;
        crystal.style.opacity = clamp(ca).toFixed(3);
        crystal.style.transform = `translate(-50%, calc(-50% + ${cyOff.toFixed(1)}px)) scale(${csx.toFixed(3)}, ${csy.toFixed(3)})`;

        // 3. Callout
        if (t >= SNAP_T + 0.04 && t < HOLD_END + 0.12) {
          const u = clamp((t - (SNAP_T + 0.04)) / (HOLD_END - SNAP_T));
          const oa = u < 0.12 ? u / 0.12 : (u > 0.72 ? (1 - u) / 0.28 : 1);
          callout.style.opacity = clamp(oa).toFixed(3);
          callout.style.transform = `translate(-50%, calc(-50% - ${(easeOutCubic(u) * 14).toFixed(1)}px)) scale(${lerp(1.22, 1.0, Math.min(1, u * 4)).toFixed(3)})`;
        } else {
          callout.style.opacity = '0';
        }
      });

      // Micro 2.5px shake right on snap-freeze
      if (t >= SNAP_T && t <= SNAP_T + 0.14 && ses.shakeHost) {
        const amp = (1 - (t - SNAP_T) / 0.14) * 3.0;
        ses.shakeHost.style.transform = `translate(${((Math.random() - 0.5) * 2 * amp).toFixed(1)}px, ${((Math.random() - 0.5) * 2 * amp).toFixed(1)}px)`;
      } else if (ses.shakeHost) {
        ses.shakeHost.style.transform = '';
      }

      // Canvas layer: ult value dip + soft low-lying Alpha mist + 2-frame white flash + specular glint sweep + shatter crack + dt-normalized shards
      const ctx = fxCanvas.ctx;
      if (ctx) {
        ctx.clearRect(0, 0, w, h);

        // Value dip behind ult flash so white-hot ice core POPS against bright wood/cream board!
        if (isUlt && t >= SNAP_T - 0.04 && t <= SNAP_T + 0.30) {
          const du = t < SNAP_T + 0.08 ? clamp((t - (SNAP_T - 0.04)) / 0.12) : 1 - clamp((t - (SNAP_T + 0.08)) / 0.22);
          ctx.save();
          ctx.fillStyle = `rgba(11, 37, 69, ${(du * 0.24).toFixed(3)})`;
          ctx.fillRect(0, 0, w, h);
          ctx.restore();
        }

        // Soft low-lying cold Alpha mist (opacity 0.25-0.42)
        for (let i = mist.length - 1; i >= 0; i--) {
          const m = mist[i];
          m.age += rawDt;
          if (m.age >= m.life) { mist.splice(i, 1); continue; }
          const u = m.age / m.life;
          m.x += m.vx * rawDt; m.y += m.vy * rawDt;
          const r = lerp(m.r0, m.r1, easeOutCubic(u));
          const a = (u < 0.25 ? u / 0.25 : 1 - (u - 0.25) / 0.75) * 0.36;
          const mg = ctx.createRadialGradient(m.x, m.y, r * 0.1, m.x, m.y, r);
          mg.addColorStop(0, `rgba(224, 247, 250, ${a.toFixed(3)})`);
          mg.addColorStop(0.55, `rgba(77, 208, 225, ${(a * 0.45).toFixed(3)})`);
          mg.addColorStop(1, 'rgba(11, 37, 69, 0)');
          ctx.fillStyle = mg;
          ctx.beginPath(); ctx.arc(m.x, m.y, r, 0, Math.PI * 2); ctx.fill();
        }

        // 2-frame crisp white-core flash right at snap-freeze (180..240ms)
        if (t >= SNAP_T && t <= SNAP_T + 0.075) {
          const fu = 1 - (t - SNAP_T) / 0.075;
          freezeList.forEach(({ pos }) => {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const fg = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, pos.tile * 1.45);
            fg.addColorStop(0, `rgba(240, 252, 255, ${(fu * 0.92).toFixed(3)})`);
            fg.addColorStop(0.45, `rgba(77, 208, 225, ${(fu * 0.52).toFixed(3)})`);
            fg.addColorStop(1, 'rgba(2, 136, 209, 0)');
            ctx.fillStyle = fg;
            ctx.beginPath(); ctx.arc(pos.x, pos.y, pos.tile * 1.45, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          });
        }

        // Single diagonal glossy specular glint sweep across the crystal during Hold (0.42..0.78s)
        if (t >= 0.42 && t <= 0.78) {
          const gu = (t - 0.42) / 0.36;
          freezeList.forEach(({ pos }) => {
            const gx = pos.x + lerp(-pos.tile * 0.75, pos.tile * 0.75, gu);
            const gy = pos.y + lerp(-pos.tile * 0.35, pos.tile * 0.35, gu);
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = Math.sin(gu * Math.PI) * 0.75;
            ctx.translate(gx, gy);
            ctx.rotate(-0.68);
            const gg = ctx.createLinearGradient(-10, 0, 10, 0);
            gg.addColorStop(0, 'rgba(240,252,255,0)');
            gg.addColorStop(0.5, 'rgba(240,252,255,0.95)');
            gg.addColorStop(1, 'rgba(240,252,255,0)');
            ctx.fillStyle = gg;
            ctx.fillRect(-10, -pos.tile * 0.75, 20, pos.tile * 1.5);
            ctx.restore();
          });
        }

        // Horizontal fracture crack flashing across face right before shatter (HOLD_END - 0.10 .. HOLD_END)
        if (t >= HOLD_END - 0.10 && t <= HOLD_END + 0.04) {
          const cu = 1 - Math.abs(t - HOLD_END) / 0.10;
          freezeList.forEach(({ pos }) => {
            ctx.save();
            ctx.globalAlpha = clamp(cu);
            ctx.strokeStyle = '#f0fcff';
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(pos.x - pos.tile * 0.65, pos.y + pos.tile * 0.08);
            ctx.lineTo(pos.x - pos.tile * 0.18, pos.y - pos.tile * 0.06);
            ctx.lineTo(pos.x + pos.tile * 0.22, pos.y + pos.tile * 0.09);
            ctx.lineTo(pos.x + pos.tile * 0.68, pos.y - pos.tile * 0.04);
            ctx.stroke();
            ctx.restore();
          });
        }

        // Spinning beveled shatter ice shards with delta-time invariant air drag (60Hz == 120Hz!)
        // Clamped dt + separated material physics (heavy basalt 0.89 + gravity vs buoyant embers 0.95 + lift!)
        const dt = Math.min(rawDt, 0.05);
        const dampRock = Math.pow(0.89, dt * 60);
        const dampEmber = Math.pow(0.95, dt * 60);
        const dampRot = Math.pow(0.92, dt * 60);
        for (let i = shards.length - 1; i >= 0; i--) {
          const sh = shards[i];
          sh.age += rawDt;
          if (sh.age >= sh.life) { shards.splice(i, 1); continue; }
          const a = 1 - Math.pow(sh.age / sh.life, 1.5);
          sh.vx *= dampRock; sh.vy *= dampRock;
          sh.vy += 260 * rawDt;
          sh.x += sh.vx * rawDt; sh.y += sh.vy * rawDt;
          sh.rot += sh.vrot * rawDt; sh.vrot *= dampRot;
          ctx.save();
          ctx.globalAlpha = clamp(a);
          ctx.translate(sh.x, sh.y); ctx.rotate(sh.rot);
          ctx.fillStyle = sh.col; ctx.strokeStyle = sh.rim; ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(0, -sh.sz * 1.1);
          ctx.lineTo(sh.sz * 0.55, -sh.sz * 0.15);
          ctx.lineTo(sh.sz * 0.2, sh.sz * 0.9);
          ctx.lineTo(-sh.sz * 0.5, sh.sz * 0.25);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
          ctx.restore();
        }

        // Slow drifting snow motes during hold
        ctx.save();
        for (let i = snow.length - 1; i >= 0; i--) {
          const sn = snow[i];
          sn.age += rawDt;
          if (sn.age >= sn.life) { snow.splice(i, 1); continue; }
          sn.x += sn.vx * rawDt; sn.y += sn.vy * rawDt;
          ctx.globalAlpha = (1 - sn.age / sn.life) * 0.85;
          ctx.fillStyle = '#f0fcff';
          ctx.beginPath(); ctx.arc(sn.x, sn.y, sn.r, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }

      if (t >= DURATION) {
        ses.cleanup();
        return;
      }
      ses.setRaf(requestAnimationFrame(loop));
    }
    ses.setRaf(requestAnimationFrame(loop));
  }

  // ==================== 7. PHONG KIẾM LÃNG KHÁCH — HOÁN ẢNH PHONG BỘ & LỘT XÁC PHÁ GIỚI HẠN (ALPHA WEBP) ====================
  function playRoninSkill(ctxObj, isUlt) {
    const { containerEl, w, h, p1, p2, allies, rawP1, rawAllies, rows, cols, isFlipped, onImpact, onDone } = ctxObj;
    const ses = makeSession(containerEl, onDone);
    const DURATION = isUlt ? 1.28 : 0.82;
    const CUT_T = isUlt ? 0.24 : 0.22;
    const IMPACT_T = isUlt ? 0.30 : 0.36;
    const HOLD_END = isUlt ? 0.96 : 0.62;

    // Clipped inner host prevents wide horizontal sword flashes from causing horizontal scroll on 360-390px mobile!
    const clipHost = ses.track(document.createElement('div'));
    clipHost.style.position = 'absolute';
    clipHost.style.inset = '0';
    clipHost.style.overflow = 'hidden';
    clipHost.style.pointerEvents = 'none';
    clipHost.style.zIndex = '34';
    containerEl.appendChild(clipHost);

    // Every effect strictly anchors on the targeted/buffed pieces themselves!
    const pieceList = [];
    if (isUlt && allies && allies.length) {
      allies.slice(0, 6).forEach((pos, idx) => pieceList.push({ pos, raw: (rawAllies && rawAllies[idx]) || null }));
    } else if (isUlt) {
      pieceList.push({ pos: p1, raw: rawP1 });
    } else {
      pieceList.push({ pos: p1, raw: rawP1 });
      if (p2) pieceList.push({ pos: p2, raw: null });
    }

    // Monochrome-first crystal jade-cyan steel glaze (140deg avoids mossy tint!)
    const glazed = [];
    const applyGlaze = (on) => {
      if (on) {
        pieceList.forEach(({ raw }) => {
          if (!raw) return;
          const cell = getCellEl(containerEl, raw.r, raw.c, rows, cols, isFlipped);
          const pc = cell && cell.querySelector('.piece, .fp-piece');
          if (pc && !glazed.some((g) => g.el === pc)) {
            glazed.push({ el: pc, f: pc.style.filter || '', s: pc.style.boxShadow || '' });
            pc.style.filter = 'grayscale(0.82) sepia(0.32) hue-rotate(140deg) saturate(1.85) brightness(1.10)';
            pc.style.boxShadow = '0 0 14px rgba(29, 233, 182, 0.88), inset 0 0 8px rgba(224, 247, 250, 0.58)';
          }
        });
      } else {
        glazed.forEach(({ el, f, s }) => { el.style.filter = f; el.style.boxShadow = s; });
        glazed.length = 0;
      }
    };
    const origCleanup = ses.cleanup;
    ses.cleanup = () => { applyGlaze(false); origCleanup(); };

    // Per-piece bottom vortex strictly UNDER chess pieces (z-index: 1)
    const vortices = pieceList.map(({ pos }) => {
      const v = ses.track(makeImg(containerEl, 'ronin/wind_vortex_alpha.webp', 'vfx5-centered', 1, false));
      v.style.left = `${pos.x}px`; v.style.top = `${pos.y}px`;
      return { pos, el: v };
    });

    // Per-piece focused wind-katana cut slicing cleanly through EACH piece's own center!
    const makeClippedSlash = (z) => {
      const im = document.createElement('img');
      im.src = BASE + 'ronin/wind_slash_alpha.webp';
      im.alt = ''; im.decoding = 'async'; im.draggable = false;
      im.className = 'vfx5-sprite vfx5-centered';
      im.style.zIndex = String(z);
      im.style.opacity = '0';
      clipHost.appendChild(im);
      return im;
    };

    const slashDefs = isUlt
      ? pieceList.map(({ pos, raw }, idx) => ({
          el: makeClippedSlash(35 + (raw && typeof raw.r === 'number' ? raw.r : idx)),
          t0: CUT_T + idx * 0.04,
          dur: 0.17,
          cx: pos.x,
          cy: pos.y,
          tile: pos.tile,
          dir: idx % 2 === 0 ? 1 : -1,
          wPx: pos.tile * 2.55,
          hPx: pos.tile * 0.88,
        }))
      : [
          {
            el: makeClippedSlash(35),
            t0: CUT_T, dur: 0.18,
            cx: (p1.x + (p2 ? p2.x : p1.x)) * 0.5,
            cy: (p1.y + (p2 ? p2.y : p1.y)) * 0.5,
            tile: p1.tile,
            dir: (p2 && p2.x < p1.x) ? -1 : 1,
            wPx: Math.max(p1.tile * 3.4, p2 ? Math.hypot(p2.x - p1.x, p2.y - p1.y) * 1.4 : p1.tile * 3.4),
            hPx: p1.tile * 1.25,
          },
        ];

    const fxCanvas = makeCanvas(clipHost, w, h, 46);
    const leaves = [];
    const shellShards = [];
    const sparks = [];

    // Split-shell halves state per piece (for "lột xác" outer-shell shedding!)
    const shells = isUlt
      ? pieceList.map(({ pos }, idx) => ({
          pos, idx, cutAt: CUT_T + idx * 0.04, splitDone: false,
        }))
      : [];

    const spawnShellShed = (pos, dir) => {
      // Dark stone-slate outer shell chips flying OUTWARD from the rim (never blocking glyph!)
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
        const sr = pos.tile * (0.42 + Math.random() * 0.08);
        const spd = pos.tile * (2.6 + Math.random() * 4.2);
        shellShards.push({
          x: pos.x + Math.cos(a) * sr,
          y: pos.y + Math.sin(a) * sr,
          vx: Math.cos(a) * spd + dir * pos.tile * 0.9,
          vy: Math.sin(a) * spd - pos.tile * 1.2,
          rot: a, vrot: (Math.random() - 0.5) * 16,
          sz: pos.tile * (0.08 + Math.random() * 0.08),
          col: i % 3 === 0 ? '#475569' : (i % 2 === 0 ? '#1e293b' : '#0f172a'),
          rim: i % 2 === 0 ? '#99f6e4' : '#cbd5e1',
          age: 0, life: 0.36 + Math.random() * 0.30,
        });
      }
      // Rising jade/silver spirit wind leaves unleashed from inside the shed shell!
      for (let i = 0; i < 12; i++) {
        const a = Math.random() * Math.PI * 2;
        leaves.push({
          x: pos.x + Math.cos(a) * pos.tile * 0.35,
          y: pos.y + Math.sin(a) * pos.tile * 0.25,
          vx: dir * pos.tile * (1.2 + Math.random() * 2.8) + Math.cos(a) * pos.tile * 1.6,
          vy: -pos.tile * (2.4 + Math.random() * 3.8),
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 12,
          sz: pos.tile * (0.08 + Math.random() * 0.07),
          col: i % 3 === 0 ? '#e0f7fa' : (i % 2 === 0 ? '#1de9b6' : '#0f766e'),
          age: 0, life: 0.50 + Math.random() * 0.36,
        });
      }
      for (let i = 0; i < 10; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = pos.tile * (2.2 + Math.random() * 4.2);
        sparks.push({
          x: pos.x + Math.cos(a) * pos.tile * 0.28,
          y: pos.y + Math.sin(a) * pos.tile * 0.28,
          vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
          r: pos.tile * (0.025 + Math.random() * 0.028),
          col: i % 2 === 0 ? '#ffffff' : '#1de9b6',
          age: 0, life: 0.24 + Math.random() * 0.20,
        });
      }
    };

    const spawnSwapWind = (cx, cy, tile, dir) => {
      for (let i = 0; i < 12; i++) {
        leaves.push({
          x: cx + (Math.random() - 0.5) * tile * 1.2,
          y: cy + (Math.random() - 0.5) * tile * 0.8,
          vx: dir * tile * (3.0 + Math.random() * 4.5),
          vy: (Math.random() - 0.6) * tile * 2.5,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 14,
          sz: tile * (0.08 + Math.random() * 0.07),
          col: i % 3 === 0 ? '#e0f7fa' : (i % 2 === 0 ? '#1de9b6' : '#0a2e36'),
          age: 0, life: 0.44 + Math.random() * 0.32,
        });
      }
    };

    const firedSlash = slashDefs.map(() => false);
    let t = 0, hitstop = 0, impactDone = false, last = performance.now();

    function loop(now) {
      if (ses.isClosed()) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      if (hitstop > 0) hitstop -= dt;
      else t += dt;

      // Focused per-piece wind-katana cut slicing cleanly through EACH piece center!
      slashDefs.forEach((sd, idx) => {
        if (t >= sd.t0 && !firedSlash[idx]) {
          firedSlash[idx] = true;
          if (isUlt) spawnShellShed({ x: sd.cx, y: sd.cy, tile: sd.tile }, sd.dir);
          else spawnSwapWind(sd.cx, sd.cy, sd.tile, sd.dir);
        }
        if (t >= sd.t0 && t <= sd.t0 + sd.dur) {
          const u = clamp((t - sd.t0) / sd.dur);
          const travel = sd.tile * 1.05;
          const xPos = sd.cx + sd.dir * lerp(-travel, travel, easeOutQuint(u));
          const op = u < 0.16 ? u / 0.16 : (u > 0.60 ? (1 - u) / 0.40 : 1);
          sd.el.style.left = `${xPos}px`;
          sd.el.style.top = `${sd.cy}px`;
          sd.el.style.width = `${sd.wPx}px`;
          sd.el.style.height = `${sd.hPx}px`;
          sd.el.style.opacity = clamp(op).toFixed(3);
          sd.el.style.transform = `translate(-50%, -50%) scale(${sd.dir}, 1) rotate(${sd.dir * -8}deg)`;
        } else {
          sd.el.style.opacity = '0';
        }
      });

      // Trigger gameplay impact + glaze + crisp hitstop right as shell cracks open!
      if (t >= IMPACT_T && !impactDone) {
        impactDone = true;
        hitstop = isUlt ? 0.038 : 0.022;
        applyGlaze(true);
        onImpact?.();
      }
      if (t >= HOLD_END) applyGlaze(false);

      // Swirling wind-vortex strictly UNDER each piece (z-index: 1), bursting outward on unleash!
      vortices.forEach(({ pos, el }, i) => {
        const sSz = pos.tile * (isUlt ? 2.15 : 1.92);
        let va = 0, vs = 0.4, vrot = t * (i % 2 === 0 ? 310 : -310);
        if (t < CUT_T) {
          const u = easeOutCubic(t / CUT_T);
          va = u * 0.72; vs = lerp(0.55, 0.88, u);
        } else if (t < HOLD_END) {
          const u = clamp((t - CUT_T) / 0.22);
          va = lerp(0.72, 0.94, u);
          vs = lerp(0.88, 1.12, easeOutQuint(u)) + Math.sin(t * 10 + i) * 0.025;
        } else {
          const u = clamp((t - HOLD_END) / (DURATION - HOLD_END));
          va = 0.94 * (1 - u); vs = lerp(1.12, 1.30, u);
        }
        el.style.width = `${sSz}px`; el.style.height = `${sSz}px`;
        el.style.opacity = clamp(va).toFixed(3);
        el.style.transform = `translate(-50%, -50%) scale(${vs.toFixed(3)}) rotate(${vrot.toFixed(1)}deg)`;
      });

      // Tight crisp shake on unleash
      const shAmp = isUlt ? 3.8 : 2.2;
      if (t >= IMPACT_T && t <= IMPACT_T + 0.14 && ses.shakeHost) {
        const amp = (1 - (t - IMPACT_T) / 0.14) * shAmp;
        ses.shakeHost.style.transform = `translate(${((Math.random() - 0.5) * 2 * amp).toFixed(1)}px, 0px)`;
      } else if (ses.shakeHost) {
        ses.shakeHost.style.transform = '';
      }

      // Canvas layer: value dip + OUTER SHELL (pre-cut seal -> split & fly off left/right!) + tile-scaled dt physics
      const ctx = fxCanvas.ctx;
      if (ctx) {
        ctx.clearRect(0, 0, w, h);

        if (isUlt && t >= CUT_T - 0.08 && t <= CUT_T + 0.34) {
          const du = t < CUT_T + 0.06 ? clamp((t - (CUT_T - 0.08)) / 0.14) : 1 - clamp((t - (CUT_T + 0.06)) / 0.28);
          ctx.fillStyle = `rgba(6, 26, 28, ${(du * 0.24).toFixed(3)})`;
          ctx.fillRect(0, 0, w, h);
        }

        // LỘT XÁC OUTER SHELL ANIMATION anchored directly on EACH buffed piece!
        shells.forEach(({ pos, cutAt }) => {
          const tile = pos.tile;
          const R = tile * 0.48;
          if (t < cutAt) {
            // Phase 1: Cracked stone-seal ring clamping the piece (the "limit" about to break!)
            const u = clamp(t / cutAt);
            ctx.save();
            ctx.translate(pos.x, pos.y);
            ctx.globalAlpha = u * 0.88;
            ctx.strokeStyle = '#334155';
            ctx.lineWidth = Math.max(3, tile * 0.10);
            ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.stroke();
            // Inner glowing seam line right before the sword slices through
            ctx.strokeStyle = '#99f6e4';
            ctx.lineWidth = 1.6;
            ctx.setLineDash([tile * 0.14, tile * 0.08]);
            ctx.beginPath(); ctx.arc(0, 0, R * 0.96, 0, Math.PI * 2); ctx.stroke();
            ctx.restore();
          } else if (t < cutAt + 0.42) {
            // Phase 2: Outer shell CLEANLY SPLITS into LEFT & RIGHT halves, sliding apart & fading off!
            const u = easeOutQuint(clamp((t - cutAt) / 0.42));
            const alpha = (1 - Math.pow(u, 1.35)) * 0.95;
            const sep = u * tile * 0.72;
            const tilt = u * 0.42;
            [-1, 1].forEach((side) => {
              ctx.save();
              ctx.globalAlpha = alpha;
              ctx.translate(pos.x + side * sep, pos.y + u * tile * 0.12);
              ctx.rotate(side * tilt);
              // Thick broken crescent shell half
              ctx.strokeStyle = '#1e293b';
              ctx.lineWidth = Math.max(4, tile * 0.12);
              ctx.lineCap = 'round';
              ctx.beginPath();
              if (side < 0) ctx.arc(0, 0, R, Math.PI * 0.56, Math.PI * 1.44);
              else ctx.arc(0, 0, R, -Math.PI * 0.44, Math.PI * 0.44);
              ctx.stroke();
              // Glowing razor cut-edge highlight!
              ctx.strokeStyle = '#e0f7fa';
              ctx.lineWidth = 2.0;
              ctx.stroke();
              ctx.restore();
            });
          }
          // Brief expanding jade unleash ring right at the piece center
          if (t >= cutAt && t < cutAt + 0.36) {
            const u = easeOutQuint((t - cutAt) / 0.36);
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = (1 - u) * 0.85;
            ctx.strokeStyle = '#1de9b6';
            ctx.lineWidth = Math.max(1.5, tile * 0.08 * (1 - u * 0.7));
            ctx.beginPath();
            ctx.arc(pos.x, pos.y, lerp(R * 0.85, tile * 1.45, u), 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
        });

        // Skill1 twin connecting wind ribbon between swapped allies p1 <-> p2
        if (!isUlt && p2 && t >= 0.08 && t <= 0.62) {
          const u = clamp((t - 0.08) / 0.54);
          const fade = u < 0.2 ? u / 0.2 : 1 - (u - 0.2) / 0.8;
          const mx = (p1.x + p2.x) * 0.5;
          const my = (p1.y + p2.y) * 0.5;
          const dx = p2.x - p1.x, dy = p2.y - p1.y;
          const len = Math.max(1, Math.hypot(dx, dy));
          const nx = -dy / len, ny = dx / len;
          [-1, 1].forEach((side) => {
            ctx.save();
            ctx.globalAlpha = clamp(fade) * 0.92;
            ctx.strokeStyle = side > 0 ? '#1de9b6' : '#e0f7fa';
            ctx.lineWidth = Math.max(2, p1.tile * 0.075);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.quadraticCurveTo(mx + nx * side * p1.tile * 0.85, my + ny * side * p1.tile * 0.85, p2.x, p2.y);
            ctx.stroke();
            ctx.restore();
          });
        }

        // Tile-scaled dt-invariant physics (60Hz == 120Hz AND desktop == 360px mobile!)
        const dampRock = Math.pow(0.89, dt * 60);
        const dampLeaf = Math.pow(0.95, dt * 60);
        const dampRot = Math.pow(0.92, dt * 60);
        const shellGrav = p1.tile * 5.2 * dt;
        const leafLift = -p1.tile * 1.9 * dt;

        // Shattered outer shell stone chips (heavy)
        for (let i = shellShards.length - 1; i >= 0; i--) {
          const sh = shellShards[i];
          sh.age += dt;
          if (sh.age >= sh.life) { shellShards.splice(i, 1); continue; }
          sh.vx *= dampRock; sh.vy = (sh.vy + shellGrav) * dampRock;
          sh.x += sh.vx * dt; sh.y += sh.vy * dt;
          sh.rot += sh.vrot * dt; sh.vrot *= dampRot;
          ctx.save();
          ctx.globalAlpha = 1 - Math.pow(sh.age / sh.life, 1.4);
          ctx.translate(sh.x, sh.y); ctx.rotate(sh.rot);
          ctx.fillStyle = sh.col; ctx.strokeStyle = sh.rim; ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(-sh.sz * 0.5, -sh.sz * 0.45);
          ctx.lineTo(sh.sz * 0.6, -sh.sz * 0.2);
          ctx.lineTo(sh.sz * 0.3, sh.sz * 0.55);
          ctx.lineTo(-sh.sz * 0.45, sh.sz * 0.35);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
          ctx.restore();
        }

        // Unleashed spirit wind leaves (buoyant rising!)
        for (let i = leaves.length - 1; i >= 0; i--) {
          const lf = leaves[i];
          lf.age += dt;
          if (lf.age >= lf.life) { leaves.splice(i, 1); continue; }
          lf.vx *= dampLeaf; lf.vy = (lf.vy + leafLift) * dampLeaf;
          lf.x += lf.vx * dt; lf.y += lf.vy * dt;
          lf.rot += lf.vrot * dt;
          ctx.save();
          ctx.globalAlpha = 1 - lf.age / lf.life;
          ctx.translate(lf.x, lf.y); ctx.rotate(lf.rot);
          ctx.fillStyle = lf.col;
          ctx.beginPath();
          ctx.ellipse(0, 0, lf.sz * 1.4, lf.sz * 0.42, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Crisp steel sparks
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = sparks.length - 1; i >= 0; i--) {
          const sp = sparks[i];
          sp.age += dt;
          if (sp.age >= sp.life) { sparks.splice(i, 1); continue; }
          sp.vx *= dampRock; sp.vy *= dampRock;
          sp.x += sp.vx * dt; sp.y += sp.vy * dt;
          const a = 1 - sp.age / sp.life;
          ctx.globalAlpha = a;
          ctx.fillStyle = sp.col;
          ctx.beginPath(); ctx.arc(sp.x, sp.y, sp.r * (0.4 + 0.6 * a), 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }

      if (t >= DURATION) {
        ses.cleanup();
        return;
      }
      ses.setRaf(requestAnimationFrame(loop));
    }
    ses.setRaf(requestAnimationFrame(loop));
  }

  // ==================== 8. HỎA VIÊM NỮ ĐẾ — THIÊN THẠCH HỎA ẤN & PHƯỢNG HOÀNG LIÊU NGUYÊN (ALPHA WEBP) ====================
  function playEmpressSkill(ctxObj, isUlt) {
    const { containerEl, w, h, p1, p2, targets, rawP1, rawTargets, rows, cols, isFlipped, onImpact, onDone } = ctxObj;
    const ses = makeSession(containerEl, onDone);
    const DURATION = isUlt ? 1.44 : 0.90;
    const METEOR_HIT = 0.28;

    // Clipped host keeps meteor/phoenix flights strictly inside board (no mobile horizontal scrollbar!)
    const clipHost = ses.track(document.createElement('div'));
    clipHost.style.position = 'absolute';
    clipHost.style.inset = '0';
    clipHost.style.overflow = 'hidden';
    clipHost.style.pointerEvents = 'none';
    clipHost.style.zIndex = '34';
    containerEl.appendChild(clipHost);

    // Resolve impact targets strictly anchored on the affected tile(s)
    const hitList = [];
    if (isUlt) {
      if (targets && targets.length) {
        const list = targets.slice(0, 6);
        const stepSec = Math.min(0.22, 0.66 / Math.max(1, list.length));
        list.forEach((pos, idx) => hitList.push({ pos, raw: (rawTargets && rawTargets[idx]) || null, hitAt: 0.34 + idx * stepSec, fired: false }));
      } else {
        hitList.push({ pos: p1, raw: rawP1, hitAt: 0.34, fired: false });
        if (p2) hitList.push({ pos: p2, raw: null, hitAt: 0.56, fired: false });
      }
    } else {
      hitList.push({ pos: p1, raw: rawP1, hitAt: METEOR_HIT, fired: false });
    }

    // Scorched organic molten craters strictly UNDER chess pieces (z-index: 1)
    const craters = hitList.map(({ pos }) => {
      const c = ses.track(makeImg(containerEl, 'empress/crater_alpha.webp', 'vfx5-centered', 1, false));
      c.style.left = `${pos.x}px`; c.style.top = `${pos.y}px`;
      return { pos, el: c };
    });

    // Monochrome-first scorched crimson glaze on hit enemy pieces (ult)
    const glazed = [];
    const glazePiece = (raw) => {
      if (!raw) return;
      const cell = getCellEl(containerEl, raw.r, raw.c, rows, cols, isFlipped);
      const pc = cell && cell.querySelector('.piece, .fp-piece');
      if (pc && !glazed.some((g) => g.el === pc)) {
        glazed.push({ el: pc, f: pc.style.filter || '', s: pc.style.boxShadow || '' });
        // Royal solar gold-amber glaze (distinct from Lu Bu's dark crimson warfire!)
        pc.style.filter = 'grayscale(0.80) sepia(0.75) hue-rotate(-14deg) saturate(1.85) brightness(1.12)';
        pc.style.boxShadow = '0 0 14px rgba(255, 196, 0, 0.90), inset 0 0 8px rgba(255, 252, 220, 0.55)';
      }
    };
    const origCleanup = ses.cleanup;
    ses.cleanup = () => {
      glazed.forEach(({ el, f, s }) => { el.style.filter = f; el.style.boxShadow = s; });
      glazed.length = 0;
      origCleanup();
    };

    // Hero sprite inside clipHost: meteor for skill1, blazing solar phoenix for ult!
    const actorImg = document.createElement('img');
    actorImg.src = BASE + (isUlt ? 'empress/phoenix_alpha.webp' : 'empress/meteor_alpha.webp');
    actorImg.alt = ''; actorImg.decoding = 'async'; actorImg.draggable = false;
    actorImg.className = 'vfx5-sprite vfx5-centered';
    actorImg.style.zIndex = '36';
    actorImg.style.opacity = '0';
    clipHost.appendChild(actorImg);

    const fxCanvas = makeCanvas(clipHost, w, h, 38);
    const cinders = [];
    const embers = [];
    const smokes = [];

    const spawnCraterBlast = (pos, heavy = true) => {
      const tile = pos.tile;
      // Heavy volcanic cinder chunks bursting from the rim outward (never blocking glyph!)
      const nCinder = heavy ? 12 : 8;
      for (let i = 0; i < nCinder; i++) {
        const a = (i / nCinder) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
        const sr = tile * (0.40 + Math.random() * 0.12);
        const spd = tile * (2.6 + Math.random() * 4.4);
        cinders.push({
          x: pos.x + Math.cos(a) * sr,
          y: pos.y + Math.sin(a) * sr,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - tile * 2.2,
          rot: a, vrot: (Math.random() - 0.5) * 16,
          sz: tile * (0.08 + Math.random() * 0.08),
          col: i % 2 === 0 ? '#3b1c12' : '#1e100c',
          rim: i % 2 === 0 ? '#ffd600' : '#ff3d00',
          age: 0, life: 0.36 + Math.random() * 0.28,
        });
      }
      // Buoyant rising solar embers
      const nEmb = heavy ? 18 : 12;
      for (let i = 0; i < nEmb; i++) {
        const a = Math.random() * Math.PI * 2;
        const sr = tile * (0.28 + Math.random() * 0.28);
        embers.push({
          x: pos.x + Math.cos(a) * sr,
          y: pos.y + Math.sin(a) * sr,
          vx: Math.cos(a) * tile * (0.9 + Math.random() * 2.6),
          vy: -tile * (2.0 + Math.random() * 4.0),
          r: tile * (0.032 + Math.random() * 0.042),
          col: i % 3 === 0 ? '#fff8e1' : (i % 2 === 0 ? '#ffd600' : '#ff3d00'),
          age: 0, life: 0.42 + Math.random() * 0.36,
        });
      }
      // Billowing dark volcanic smoke
      for (let i = 0; i < (heavy ? 5 : 4); i++) {
        const a = Math.random() * Math.PI * 2;
        smokes.push({
          x: pos.x + Math.cos(a) * tile * 0.3,
          y: pos.y + Math.sin(a) * tile * 0.2,
          vx: Math.cos(a) * tile * 0.85,
          vy: -tile * (1.2 + Math.random() * 1.4),
          r0: tile * 0.28, r1: tile * 0.96,
          age: 0, life: 0.50 + Math.random() * 0.35,
        });
      }
    };

    // Phoenix flight path anchors smoothly across all target cells!
    const firstPos = hitList[0].pos;
    const lastPos = hitList[hitList.length - 1].pos;
    const phDir = lastPos.x < firstPos.x ? -1 : 1;

    let t = 0, hitstop = 0, impactDone = false, last = performance.now();

    function loop(now) {
      if (ses.isClosed()) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      if (hitstop > 0) hitstop -= dt;
      else t += dt;

      // Trigger per-target blast staggered cleanly
      hitList.forEach((item, idx) => {
        if (t >= item.hitAt && !item.fired) {
          item.fired = true;
          spawnCraterBlast(item.pos, !isUlt || hitList.length <= 2);
          if (isUlt && item.raw) glazePiece(item.raw);
          if (!impactDone) {
            impactDone = true;
            hitstop = isUlt ? 0.038 : 0.030;
            onImpact?.();
          }
        }
      });

      // Animate craters strictly UNDER chess pieces (z-index: 1)
      craters.forEach(({ pos, el }, idx) => {
        const hitAt = hitList[idx].hitAt;
        const cSz = pos.tile * (isUlt ? 1.88 : 1.78);
        let ca = 0, cs = 0.5;
        if (t >= hitAt && t < DURATION - 0.28) {
          const u = clamp((t - hitAt) / 0.12);
          ca = 0.96;
          cs = lerp(0.55, 1.02, easeOutQuint(u));
        } else if (t >= DURATION - 0.28) {
          const u = clamp((t - (DURATION - 0.28)) / 0.28);
          ca = 0.96 * (1 - u);
          cs = lerp(1.02, 1.12, u);
        }
        el.style.width = `${cSz}px`; el.style.height = `${cSz}px`;
        el.style.opacity = clamp(ca).toFixed(3);
        el.style.transform = `translate(-50%, -50%) scale(${cs.toFixed(3)})`;
      });

      // Animate hero actor sprite (Meteor Slam OR Solar Phoenix Sweep!)
      if (!isUlt) {
        // SKILL 1: Accelerating diagonal plummet from upper-left straight into target tile!
        const startX = p1.x - p1.tile * 2.4;
        const startY = p1.y - p1.tile * 2.8;
        if (t >= 0.02 && t <= METEOR_HIT + 0.06) {
          const u = clamp((t - 0.02) / (METEOR_HIT - 0.02));
          const easeIn = u * u * u;
          const mx = lerp(startX, p1.x - p1.tile * 0.28, easeIn);
          const my = lerp(startY, p1.y - p1.tile * 0.24, easeIn);
          const mSz = p1.tile * lerp(1.55, 1.95, easeIn);
          actorImg.style.left = `${mx}px`;
          actorImg.style.top = `${my}px`;
          actorImg.style.width = `${mSz}px`;
          actorImg.style.height = `${mSz * 0.84}px`;
          actorImg.style.opacity = t > METEOR_HIT ? String(clamp(1 - (t - METEOR_HIT) / 0.06).toFixed(3)) : '1';
          actorImg.style.transform = `translate(-50%, -50%) scale(${lerp(0.85, 1.1, easeIn).toFixed(3)})`;
          if (Math.random() < 0.75) {
            embers.push({
              x: mx - p1.tile * 0.25, y: my - p1.tile * 0.25,
              vx: -p1.tile * (0.6 + Math.random() * 1.4),
              vy: -p1.tile * (1.2 + Math.random() * 2.2),
              r: p1.tile * (0.03 + Math.random() * 0.03),
              col: Math.random() < 0.5 ? '#ffd600' : '#ff3d00',
              age: 0, life: 0.24 + Math.random() * 0.16,
            });
          }
        } else {
          actorImg.style.opacity = '0';
        }
      } else {
        // ULT: Blazing Solar Phoenix sweeping dynamically across p1 -> p2!
        const startX = firstPos.x - phDir * p1.tile * 2.6;
        const startY = firstPos.y - p1.tile * 1.8;
        const endX = lastPos.x + phDir * p1.tile * 2.8;
        const endY = lastPos.y - p1.tile * 1.9;
        if (t >= 0.06 && t <= 0.88) {
          const u = clamp((t - 0.06) / 0.82);
          const px = lerp(startX, endX, easeInOutQuad(u));
          const arcDrop = Math.sin(u * Math.PI) * p1.tile * 1.85;
          const py = lerp(startY, endY, u) + arcDrop;
          const wingBeat = 1 + Math.sin(t * 18) * 0.14;
          const pSz = p1.tile * 3.1;
          const op = u < 0.14 ? u / 0.14 : (u > 0.78 ? (1 - u) / 0.22 : 1);
          actorImg.style.left = `${px}px`;
          actorImg.style.top = `${py}px`;
          actorImg.style.width = `${pSz}px`;
          actorImg.style.height = `${pSz * 0.92}px`;
          actorImg.style.opacity = clamp(op).toFixed(3);
          actorImg.style.transform = `translate(-50%, -50%) scale(${(phDir * 1.0).toFixed(2)}, ${wingBeat.toFixed(3)}) rotate(${phDir * lerp(14, -18, u).toFixed(1)}deg)`;
          if (Math.random() < 0.85) {
            embers.push({
              x: px - phDir * p1.tile * 0.4, y: py + p1.tile * 0.1,
              vx: -phDir * p1.tile * (0.8 + Math.random() * 1.8),
              vy: -p1.tile * (0.8 + Math.random() * 2.2),
              r: p1.tile * (0.032 + Math.random() * 0.035),
              col: Math.random() < 0.4 ? '#fff8e1' : (Math.random() < 0.5 ? '#ffd600' : '#ff3d00'),
              age: 0, life: 0.34 + Math.random() * 0.24,
            });
          }
        } else {
          actorImg.style.opacity = '0';
        }
      }

      // Tight mobile-friendly shake (3.6px skill1, 4.6px ult)
      const shStart = hitList[0].hitAt;
      const shAmp = isUlt ? 4.6 : 3.6;
      if (t >= shStart && t <= shStart + 0.18 && ses.shakeHost) {
        const amp = (1 - (t - shStart) / 0.18) * shAmp;
        ses.shakeHost.style.transform = `translate(${((Math.random() - 0.5) * 2 * amp).toFixed(1)}px, ${((Math.random() - 0.5) * 2 * amp).toFixed(1)}px)`;
      } else if (ses.shakeHost) {
        ses.shakeHost.style.transform = '';
      }

      // Canvas layer: ult value dip + telegraph shadow + smoke + 2-frame white-gold flash + tile-scaled dt physics
      const ctx = fxCanvas.ctx;
      if (ctx) {
        ctx.clearRect(0, 0, w, h);

        // Warm royal amber value dip (distinct from Lu Bu's blood-red dip!)
        if (isUlt && t >= 0.22 && t <= 0.72) {
          const du = t < 0.34 ? clamp((t - 0.22) / 0.12) : 1 - clamp((t - 0.50) / 0.22);
          ctx.fillStyle = `rgba(46, 22, 4, ${(du * 0.22).toFixed(3)})`;
          ctx.fillRect(0, 0, w, h);
        }

        // Skill1 pre-impact falling shadow & warning ring strictly on target cell
        if (!isUlt && t < METEOR_HIT) {
          const u = clamp(t / METEOR_HIT);
          ctx.save();
          ctx.globalAlpha = u * 0.52;
          ctx.fillStyle = '#1e100c';
          ctx.beginPath();
          ctx.ellipse(p1.x, p1.y, p1.tile * lerp(0.18, 0.52, u), p1.tile * lerp(0.12, 0.32, u), 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ffd600';
          ctx.lineWidth = 2;
          ctx.globalAlpha = (1 - u * 0.3) * 0.75;
          ctx.beginPath();
          ctx.arc(p1.x, p1.y, p1.tile * lerp(0.95, 0.42, easeOutCubic(u)), 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Billowing volcanic smoke puffs
        for (let i = smokes.length - 1; i >= 0; i--) {
          const sm = smokes[i];
          sm.age += dt;
          if (sm.age >= sm.life) { smokes.splice(i, 1); continue; }
          const u = sm.age / sm.life;
          sm.x += sm.vx * dt; sm.y += sm.vy * dt;
          const r = lerp(sm.r0, sm.r1, easeOutCubic(u));
          const a = (u < 0.22 ? u / 0.22 : 1 - (u - 0.22) / 0.78) * 0.38;
          const sg = ctx.createRadialGradient(sm.x, sm.y, r * 0.1, sm.x, sm.y, r);
          sg.addColorStop(0, `rgba(48, 22, 16, ${a.toFixed(3)})`);
          sg.addColorStop(0.6, `rgba(30, 12, 10, ${(a * 0.48).toFixed(3)})`);
          sg.addColorStop(1, 'rgba(18, 6, 4, 0)');
          ctx.fillStyle = sg;
          ctx.beginPath(); ctx.arc(sm.x, sm.y, r, 0, Math.PI * 2); ctx.fill();
        }

        // 2-frame blinding white-gold flash on each target hit
        hitList.forEach(({ pos, hitAt }) => {
          if (t >= hitAt && t <= hitAt + 0.085) {
            const fu = 1 - (t - hitAt) / 0.085;
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const fg = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, pos.tile * 1.55);
            fg.addColorStop(0, `rgba(255, 248, 225, ${(fu * 0.92).toFixed(3)})`);
            fg.addColorStop(0.45, `rgba(255, 196, 0, ${(fu * 0.54).toFixed(3)})`);
            fg.addColorStop(1, 'rgba(255, 61, 0, 0)');
            ctx.fillStyle = fg;
            ctx.beginPath(); ctx.arc(pos.x, pos.y, pos.tile * 1.55, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          }
        });

        // Tile-scaled dt-invariant physics!
        const dampRock = Math.pow(0.89, dt * 60);
        const dampEmber = Math.pow(0.95, dt * 60);
        const dampRot = Math.pow(0.92, dt * 60);
        const rockGrav = p1.tile * 5.8 * dt;
        const embLift = -p1.tile * 2.0 * dt;

        // Heavy volcanic cinder chunks
        for (let i = cinders.length - 1; i >= 0; i--) {
          const sh = cinders[i];
          sh.age += dt;
          if (sh.age >= sh.life) { cinders.splice(i, 1); continue; }
          sh.vx *= dampRock; sh.vy = (sh.vy + rockGrav) * dampRock;
          sh.x += sh.vx * dt; sh.y += sh.vy * dt;
          sh.rot += sh.vrot * dt; sh.vrot *= dampRot;
          ctx.save();
          ctx.globalAlpha = 1 - Math.pow(sh.age / sh.life, 1.5);
          ctx.translate(sh.x, sh.y); ctx.rotate(sh.rot);
          ctx.fillStyle = sh.col; ctx.strokeStyle = sh.rim; ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(-sh.sz * 0.55, -sh.sz * 0.4);
          ctx.lineTo(sh.sz * 0.5, -sh.sz * 0.5);
          ctx.lineTo(sh.sz * 0.6, sh.sz * 0.35);
          ctx.lineTo(-sh.sz * 0.35, sh.sz * 0.5);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
          ctx.restore();
        }

        // Buoyant solar embers
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = embers.length - 1; i >= 0; i--) {
          const em = embers[i];
          em.age += dt;
          if (em.age >= em.life) { embers.splice(i, 1); continue; }
          em.vx *= dampEmber; em.vy = (em.vy + embLift) * dampEmber;
          em.x += em.vx * dt; em.y += em.vy * dt;
          const a = 1 - em.age / em.life;
          ctx.globalAlpha = a;
          ctx.fillStyle = em.col;
          ctx.beginPath(); ctx.arc(em.x, em.y, em.r * (0.4 + 0.6 * a), 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }

      if (t >= DURATION) {
        ses.cleanup();
        return;
      }
      ses.setRaf(requestAnimationFrame(loop));
    }
    ses.setRaf(requestAnimationFrame(loop));
  }

  // ==================== 9. THỜI KHÔNG PHÁP SƯ — CỔNG DỊCH CHUYỂN & NGƯNG ĐỌNG ĐỒNG HỒ (CLOCK/ASTROLABE) ====================
  function playArchmageSkill(ctxObj, isUlt) {
    const { containerEl, w, h, p1, p2, onImpact, onDone } = ctxObj;
    const ses = makeSession(containerEl, onDone);
    const DURATION = isUlt ? 1.42 : 0.88;
    const STOP_T = 0.50;

    const fxBg = makeCanvas(containerEl, w, h, 1);   // Bottom astrolabe portals strictly UNDER pieces!
    const fxTop = makeCanvas(containerEl, w, h, 35); // Top clock hands, warp tether & frozen dust
    ses.track(fxBg.el);
    ses.track(fxTop.el);

    const motes = [];
    const portalPts = isUlt ? [p1] : [p1, p2].filter(Boolean);
    // Pre-seed golden stardust / clock ticks
    for (let i = 0; i < (isUlt ? 34 : 20); i++) {
      const a = Math.random() * Math.PI * 2;
      const d = Math.random() * Math.min(w, h) * 0.48;
      motes.push({
        x: w * 0.5 + Math.cos(a) * d,
        y: h * 0.5 + Math.sin(a) * d,
        vx: (Math.random() - 0.5) * p1.tile * 2.2,
        vy: (Math.random() - 0.5) * p1.tile * 2.2,
        r: p1.tile * (0.025 + Math.random() * 0.035),
        col: i % 3 === 0 ? '#ffffff' : (i % 2 === 0 ? '#fde68a' : '#38bdf8'),
        rot: Math.random() * Math.PI,
      });
    }

    const drawClockFace = (ctx, cx, cy, r, rotHand, alpha) => {
      if (r <= 4 || alpha <= 0.01) return;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.globalAlpha = alpha;
      // Soft indigo glass disc
      const bg = ctx.createRadialGradient(0, 0, r * 0.08, 0, 0, r);
      bg.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
      bg.addColorStop(0.72, 'rgba(30, 27, 75, 0.40)');
      bg.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2); ctx.fill();

      // Double antique gold outer bezel
      ctx.strokeStyle = '#fcd34d'; ctx.lineWidth = Math.max(2, r * 0.045);
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = Math.max(1.2, r * 0.02);
      ctx.setLineDash([r * 0.14, r * 0.08]);
      ctx.beginPath(); ctx.arc(0, 0, r * 0.86, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);

      // 12 crisp clock hour ticks (stronger at 12/3/6/9)
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2 - Math.PI * 0.5;
        const maj = i % 3 === 0;
        const r0 = r * (maj ? 0.68 : 0.78), r1 = r * 0.94;
        ctx.strokeStyle = maj ? '#fef08a' : '#7dd3fc';
        ctx.lineWidth = maj ? Math.max(2.2, r * 0.04) : Math.max(1.2, r * 0.02);
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * r0, Math.sin(ang) * r0);
        ctx.lineTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
        ctx.stroke();
      }

      // Sweeping minute hand & hour hand that FREEZE DEAD at STOP_T!
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(2.5, r * 0.045);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(rotHand) * r * 0.72, Math.sin(rotHand) * r * 0.72); ctx.stroke();
      ctx.strokeStyle = '#fcd34d'; ctx.lineWidth = Math.max(3, r * 0.055);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(rotHand * 0.16 - 1.2) * r * 0.48, Math.sin(rotHand * 0.16 - 1.2) * r * 0.48); ctx.stroke();

      // Center jewel pin
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(0, 0, Math.max(3, r * 0.065), 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    };

    const drawPortal = (ctx, x, y, r, rot, alpha) => {
      if (r <= 2 || alpha <= 0.01) return;
      ctx.save();
      ctx.translate(x, y); ctx.globalAlpha = alpha;
      const g = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 1.15);
      g.addColorStop(0, 'rgba(224, 242, 254, 0.75)');
      g.addColorStop(0.55, 'rgba(56, 189, 248, 0.45)');
      g.addColorStop(1, 'rgba(67, 56, 202, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2); ctx.fill();
      ctx.rotate(rot);
      ctx.strokeStyle = '#fcd34d'; ctx.lineWidth = 2.6;
      ctx.setLineDash([r * 0.35, r * 0.22]);
      ctx.beginPath(); ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2); ctx.stroke();
      ctx.rotate(-rot * 2.1);
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.2;
      ctx.setLineDash([r * 0.22, r * 0.16]);
      ctx.beginPath(); ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    };

    let t = 0, hitstop = 0, impactDone = false, last = performance.now();
    function loop(now) {
      if (ses.isClosed()) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      if (hitstop > 0) hitstop -= dt;
      else t += dt;

      if (t >= (isUlt ? STOP_T : 0.40) && !impactDone) {
        impactDone = true;
        hitstop = isUlt ? 0.062 : 0.022;
        onImpact?.();
      }

      const bCtx = fxBg.ctx;
      const tCtx = fxTop.ctx;
      if (bCtx) {
        bCtx.clearRect(0, 0, w, h);
        const fade = t > DURATION - 0.28 ? clamp((DURATION - t) / 0.28) : 1;
        if (!isUlt) {
          const pT = easeOutQuint(clamp(t / 0.32));
          portalPts.forEach((pt, idx) => {
            drawPortal(bCtx, pt.x, pt.y, pt.tile * 0.88 * pT, t * (idx === 0 ? 4.2 : -4.2), fade * 0.96);
          });
        } else {
          // Subtle time-stop ring strictly under caster/center
          const cR = Math.min(w, h) * 0.42 * easeOutQuint(clamp(t / 0.34));
          drawPortal(bCtx, w * 0.5, h * 0.5, cR * 0.72, t * 0.9, fade * 0.45);
        }
      }

      if (tCtx) {
        tCtx.clearRect(0, 0, w, h);
        const fade = t > DURATION - 0.28 ? clamp((DURATION - t) / 0.28) : 1;

        if (isUlt) {
          // Deep indigo frozen-time value dip (0.27 keeps black pieces crisp on low-brightness phones!)
          const dipA = t < 0.20 ? clamp(t / 0.20) : (t > 1.08 ? 1 - clamp((t - 1.08) / 0.32) : 1);
          tCtx.fillStyle = `rgba(10, 18, 42, ${(dipA * 0.27).toFixed(3)})`;
          tCtx.fillRect(0, 0, w, h);

          // Clock sweeps fast -> SLAMS DEAD STILL at STOP_T -> pulses reverse ring!
          const handAngle = t < STOP_T
            ? lerp(-Math.PI * 0.5, Math.PI * 1.5, easeInOutQuad(t / STOP_T))
            : Math.PI * 1.5;
          const clockR = Math.min(w, h) * 0.36 * easeOutQuint(clamp(t / 0.34));
          drawClockFace(tCtx, w * 0.5, h * 0.5, clockR, handAngle, fade * 0.96);

          // 2-frame crisp white-gold stop flash at STOP_T
          if (t >= STOP_T && t <= STOP_T + 0.08) {
            const fu = 1 - (t - STOP_T) / 0.08;
            tCtx.save();
            tCtx.globalCompositeOperation = 'lighter';
            tCtx.fillStyle = `rgba(224, 242, 254, ${(fu * 0.44).toFixed(3)})`;
            tCtx.fillRect(0, 0, w, h);
            tCtx.restore();
          }

          // Reverse-time expanding pulse ring after stop
          if (t >= STOP_T && t <= STOP_T + 0.52) {
            const u = easeOutQuint((t - STOP_T) / 0.52);
            tCtx.save();
            tCtx.globalCompositeOperation = 'lighter';
            tCtx.globalAlpha = (1 - u) * 0.90;
            tCtx.strokeStyle = '#fcd34d';
            tCtx.lineWidth = Math.max(1.5, p1.tile * 0.1 * (1 - u * 0.7));
            tCtx.beginPath();
            tCtx.arc(w * 0.5, h * 0.5, lerp(clockR * 0.65, Math.max(w, h) * 0.62, u), 0, Math.PI * 2);
            tCtx.stroke();
            tCtx.restore();
          }
        } else if (portalPts.length === 2 && t >= 0.10 && t <= 0.72) {
          // Curved warp-rift tether connecting the two teleport portals
          const u = clamp((t - 0.10) / 0.62);
          const a = u < 0.2 ? u / 0.2 : 1 - (u - 0.2) / 0.8;
          const [aPt, bPt] = portalPts;
          const mx = (aPt.x + bPt.x) * 0.5, my = (aPt.y + bPt.y) * 0.5 - p1.tile * 0.7;
          tCtx.save();
          tCtx.globalCompositeOperation = 'lighter';
          tCtx.globalAlpha = a * 0.92;
          tCtx.strokeStyle = '#7dd3fc'; tCtx.lineWidth = Math.max(3, p1.tile * 0.10);
          tCtx.beginPath(); tCtx.moveTo(aPt.x, aPt.y); tCtx.quadraticCurveTo(mx, my, bPt.x, bPt.y); tCtx.stroke();
          tCtx.strokeStyle = '#fef08a'; tCtx.lineWidth = Math.max(1.5, p1.tile * 0.04);
          tCtx.stroke();
          tCtx.restore();
        }

        // Dust motes FREEZE mid-air during ult hold (0.50 -> 1.08s)!
        const timeFrozen = isUlt && t >= STOP_T && t <= 1.08;
        const speedMul = timeFrozen ? 0.0 : 1.0;
        motes.forEach((m) => {
          m.x += m.vx * dt * speedMul;
          m.y += m.vy * dt * speedMul;
          tCtx.save();
          tCtx.globalAlpha = fade * (timeFrozen ? 0.95 : 0.75);
          tCtx.fillStyle = m.col;
          tCtx.beginPath(); tCtx.arc(m.x, m.y, m.r, 0, Math.PI * 2); tCtx.fill();
          tCtx.restore();
        });
      }

      if (t >= DURATION) {
        ses.cleanup();
        return;
      }
      ses.setRaf(requestAnimationFrame(loop));
    }
    ses.setRaf(requestAnimationFrame(loop));
  }

  // ==================== 10. HẮC BẠCH VÔ THƯỜNG — CÂU HỒN TÁC & THÁI CỰC VÔ THƯỜNG (INK & IVORY) ====================
  function playWuchangSkill(ctxObj, isUlt) {
    const { containerEl, w, h, p1, rawP1, rows, cols, isFlipped, onImpact, onDone } = ctxObj;
    const ses = makeSession(containerEl, onDone);
    const tx = p1.x, ty = p1.y, tile = p1.tile;
    const DURATION = isUlt ? 1.40 : 0.88;
    const SNAP_T = isUlt ? 0.40 : 0.30;

    // Monochrome spectral-drain glaze on victim piece
    const glazed = [];
    const applyGlaze = (on) => {
      if (on && rawP1) {
        const cell = getCellEl(containerEl, rawP1.r, rawP1.c, rows, cols, isFlipped);
        const pc = cell && cell.querySelector('.piece, .fp-piece');
        if (pc && !glazed.length) {
          glazed.push({ el: pc, f: pc.style.filter || '', s: pc.style.boxShadow || '' });
          pc.style.filter = 'grayscale(0.95) brightness(0.92) contrast(1.18)';
          pc.style.boxShadow = '0 0 14px rgba(24, 255, 255, 0.72), inset 0 0 10px rgba(15, 23, 42, 0.65)';
        }
      } else if (!on) {
        glazed.forEach(({ el, f, s }) => { el.style.filter = f; el.style.boxShadow = s; });
        glazed.length = 0;
      }
    };
    const origCleanup = ses.cleanup;
    ses.cleanup = () => { applyGlaze(false); origCleanup(); };

    const fxBg = makeCanvas(containerEl, w, h, 1);   // Yin-Yang Mandala strictly UNDER pieces!
    const fxTop = makeCanvas(containerEl, w, h, 35); // Snapping Black & White Soul Chains & Ink Wisps
    ses.track(fxBg.el);
    ses.track(fxTop.el);

    const drawYinYang = (ctx, cx, cy, r, rot, alpha) => {
      if (r <= 4 || alpha <= 0.01) return;
      ctx.save();
      ctx.translate(cx, cy); ctx.rotate(rot); ctx.globalAlpha = alpha;
      // Outer ivory/obsidian halo
      ctx.strokeStyle = '#18ffff'; ctx.lineWidth = Math.max(1.5, r * 0.035);
      ctx.beginPath(); ctx.arc(0, 0, r * 1.06, 0, Math.PI * 2); ctx.stroke();
      // Black half
      ctx.fillStyle = 'rgba(15, 19, 28, 0.88)';
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      // White half
      ctx.fillStyle = 'rgba(241, 245, 249, 0.90)';
      ctx.beginPath(); ctx.arc(0, 0, r, -Math.PI * 0.5, Math.PI * 0.5); ctx.fill();
      // Inner S-curve dots
      ctx.fillStyle = 'rgba(241, 245, 249, 0.90)';
      ctx.beginPath(); ctx.arc(0, -r * 0.5, r * 0.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(15, 19, 28, 0.88)';
      ctx.beginPath(); ctx.arc(0, r * 0.5, r * 0.5, 0, Math.PI * 2); ctx.fill();
      // Eye seeds
      ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(0, -r * 0.5, r * 0.14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e2e8f0'; ctx.beginPath(); ctx.arc(0, r * 0.5, r * 0.14, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    };

    const drawChain = (ctx, x1, y1, x2, y2, outerCol, innerCol, width, alpha) => {
      ctx.save();
      ctx.globalAlpha = clamp(alpha);
      ctx.lineCap = 'round';
      ctx.strokeStyle = outerCol; ctx.lineWidth = width;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.strokeStyle = innerCol; ctx.lineWidth = width * 0.45;
      ctx.setLineDash([width * 1.6, width * 1.1]);
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.restore();
    };

    const wisps = [];
    const spawnWisps = (n = 20) => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
        const sr = tile * 0.42;
        const spd = tile * (2.2 + Math.random() * 4.4);
        wisps.push({
          x: tx + Math.cos(a) * sr, y: ty + Math.sin(a) * sr,
          vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - tile * 0.9,
          r: tile * (0.045 + Math.random() * 0.06),
          col: i % 3 === 0 ? '#18ffff' : (i % 2 === 0 ? '#f1f5f9' : '#0f172a'),
          age: 0, life: 0.42 + Math.random() * 0.34,
        });
      }
    };

    let t = 0, hitstop = 0, snapDone = false, last = performance.now();
    function loop(now) {
      if (ses.isClosed()) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      if (hitstop > 0) hitstop -= dt;
      else t += dt;

      if (t >= SNAP_T && !snapDone) {
        snapDone = true;
        hitstop = isUlt ? 0.044 : 0.026;
        applyGlaze(true);
        spawnWisps(isUlt ? 26 : 16);
        onImpact?.();
      }
      if (t >= DURATION - 0.24) applyGlaze(false);

      // Mobile-friendly shake
      if (t >= SNAP_T && t <= SNAP_T + 0.16 && ses.shakeHost) {
        const amp = (1 - (t - SNAP_T) / 0.16) * (isUlt ? 4.2 : 2.6);
        ses.shakeHost.style.transform = `translate(${((Math.random() - 0.5) * 2 * amp).toFixed(1)}px, ${((Math.random() - 0.5) * 2 * amp).toFixed(1)}px)`;
      } else if (ses.shakeHost) ses.shakeHost.style.transform = '';

      const bCtx = fxBg.ctx;
      const tCtx = fxTop.ctx;
      const fade = t > DURATION - 0.30 ? clamp((DURATION - t) / 0.30) : 1;

      if (bCtx) {
        bCtx.clearRect(0, 0, w, h);
        const r = tile * (isUlt ? 1.65 : 1.05) * easeOutQuint(clamp(t / 0.32));
        drawYinYang(bCtx, tx, ty, r, t * (isUlt ? 3.2 : 4.0), fade * 0.92);
      }

      if (tCtx) {
        tCtx.clearRect(0, 0, w, h);

        // Ink value dip on ult (subtle 0.18 so piece glyphs stay razor readable!)
        if (isUlt && t >= SNAP_T - 0.08 && t <= SNAP_T + 0.34) {
          const du = t < SNAP_T + 0.06 ? clamp((t - (SNAP_T - 0.08)) / 0.14) : 1 - clamp((t - (SNAP_T + 0.06)) / 0.28);
          tCtx.fillStyle = `rgba(12, 16, 26, ${(du * 0.18).toFixed(3)})`;
          tCtx.fillRect(0, 0, w, h);
        }

        // 4 diagonal snapping Black & White Soul Chains converging onto target!
        const cProg = clamp(t / SNAP_T);
        const cEase = easeOutQuint(cProg);
        const reach = tile * (isUlt ? 2.1 : 1.45);
        [[-1, -1, true], [1, -1, false], [-1, 1, false], [1, 1, true]].forEach(([sx, sy, isWhite]) => {
          const x1 = tx + sx * reach, y1 = ty + sy * reach;
          const x2 = lerp(x1, tx + sx * tile * 0.36, cEase);
          const y2 = lerp(y1, ty + sy * tile * 0.36, cEase);
          drawChain(tCtx, x1, y1, x2, y2, isWhite ? '#f8fafc' : '#0f172a', isWhite ? '#0f172a' : '#18ffff', tile * 0.11, fade * 0.95);
        });

        // 2-frame cyan-ivory snap flash
        if (t >= SNAP_T && t <= SNAP_T + 0.07) {
          const fu = 1 - (t - SNAP_T) / 0.07;
          tCtx.save();
          tCtx.globalCompositeOperation = 'lighter';
          tCtx.fillStyle = `rgba(24, 255, 255, ${(fu * 0.32).toFixed(3)})`;
          tCtx.fillRect(0, 0, w, h);
          tCtx.restore();
        }

        // Expanding spectral judgment ring
        if (t >= SNAP_T && t <= SNAP_T + 0.44) {
          const u = easeOutQuint((t - SNAP_T) / 0.44);
          tCtx.save();
          tCtx.globalAlpha = (1 - u) * 0.88;
          tCtx.strokeStyle = '#18ffff'; tCtx.lineWidth = Math.max(1.5, tile * 0.08 * (1 - u * 0.65));
          tCtx.beginPath(); tCtx.arc(tx, ty, lerp(tile * 0.42, tile * 2.1, u), 0, Math.PI * 2); tCtx.stroke();
          tCtx.restore();
        }

        // dt-invariant, tile-scaled ink & ivory wisps
        const dampWisp = Math.pow(0.92, dt * 60);
        for (let i = wisps.length - 1; i >= 0; i--) {
          const wp = wisps[i];
          wp.age += dt;
          if (wp.age >= wp.life) { wisps.splice(i, 1); continue; }
          wp.vx *= dampWisp; wp.vy *= dampWisp;
          wp.x += wp.vx * dt; wp.y += wp.vy * dt;
          tCtx.save();
          tCtx.globalAlpha = 1 - wp.age / wp.life;
          tCtx.fillStyle = wp.col;
          tCtx.beginPath(); tCtx.arc(wp.x, wp.y, wp.r, 0, Math.PI * 2); tCtx.fill();
          tCtx.restore();
        }
      }

      if (t >= DURATION) {
        ses.cleanup();
        return;
      }
      ses.setRaf(requestAnimationFrame(loop));
    }
    ses.setRaf(requestAnimationFrame(loop));
  }


  // ==================== 23 REMAINING SKILLS — DISTINCT AAA CANVAS 2D ENGINE ====================
  const PROC_CONFIG = {
    'dragonlord:skill1': { dur: 940, impactAt: 260, dip: 'rgba(18,8,38,0.24)', shake: 3.6, label: 'LONG UY TRẤN ÁP', accent: '#c084fc', glaze: 'grayscale(0.75) sepia(0.32) hue-rotate(242deg) saturate(1.8) brightness(1.04)' },
    'shadow:skill1':     { dur: 900, impactAt: 280, dip: 'rgba(16,6,18,0.22)', shake: 2.2, label: 'ÁM ẢNH BẪY', accent: '#f43f5e', glaze: 'grayscale(0.85) sepia(0.35) hue-rotate(310deg) saturate(1.6) brightness(0.95)' },
    'wukong:ult':        { dur: 1380, impactAt: 520, dip: 'rgba(38,18,4,0.24)', shake: 4.2, label: '72 PHÉP BIẾN HÓA', accent: '#fbbf24', glaze: 'grayscale(0.55) sepia(0.68) hue-rotate(8deg) saturate(2.1) brightness(1.14)' },
    'vampire:skill1':    { dur: 980, impactAt: 340, dip: 'rgba(34,6,14,0.22)', shake: 2.8, label: 'HUYẾT NHA HÚT HỒN', accent: '#fb7185', glaze: 'grayscale(0.70) sepia(0.45) hue-rotate(315deg) saturate(2.0) brightness(1.02)' },
    'vampire:ult':       { dur: 1480, impactAt: 460, dip: 'rgba(38,4,14,0.30)', shake: 4.4, label: 'HUYẾT NGUYỆT TRẬN', accent: '#e11d48', glaze: 'grayscale(0.72) sepia(0.48) hue-rotate(315deg) saturate(2.1) brightness(1.0)' },
    'berserker:skill1':  { dur: 1080, impactAt: 340, dip: 'rgba(42,16,4,0.24)', shake: 4.2, label: 'CUỒNG NỘ BỘC PHÁT', accent: '#f59e0b', glaze: 'grayscale(0.58) sepia(0.62) hue-rotate(-8deg) saturate(2.3) brightness(1.16)' },
    'berserker:ult':     { dur: 1440, impactAt: 440, dip: 'rgba(46,12,4,0.28)', shake: 4.8, label: 'ĐỊA CHẤN HỦY DIỆT', accent: '#fb923c', glaze: 'grayscale(0.78) sepia(0.65) hue-rotate(-18deg) saturate(2.1) brightness(1.08)' },
    'valkyrie:skill1':   { dur: 900, impactAt: 280, dip: 'rgba(8,22,44,0.18)', shake: 2.0, label: 'KHIÊN PHẢN KIẾM', accent: '#38bdf8', glaze: 'grayscale(0.45) sepia(0.28) hue-rotate(175deg) saturate(1.8) brightness(1.12)' },
    'valkyrie:ult':      { dur: 1420, impactAt: 420, dip: 'rgba(8,24,52,0.26)', shake: 4.4, label: 'THÁNH KIẾM PHÁN QUYẾT', accent: '#7dd3fc', glaze: 'grayscale(0.60) sepia(0.32) hue-rotate(178deg) saturate(2.0) brightness(1.14)' },
    'paladin:skill1':    { dur: 940, impactAt: 300, dip: 'rgba(34,26,8,0.16)', shake: 1.6, label: 'HỘ THỂ QUANG MINH', accent: '#fde047', glaze: 'grayscale(0.38) sepia(0.52) hue-rotate(12deg) saturate(1.9) brightness(1.16)' },
    'paladin:ult':       { dur: 1480, impactAt: 480, dip: 'rgba(38,28,8,0.24)', shake: 3.4, label: 'THÁNH QUANG PHỤC SINH', accent: '#fef08a', glaze: 'grayscale(0.30) sepia(0.58) hue-rotate(14deg) saturate(2.0) brightness(1.20)' },
    'healer:skill1':     { dur: 940, impactAt: 320, dip: 'rgba(6,30,22,0.16)', shake: 1.2, label: 'CAM LỘ HỒI XUÂN', accent: '#34d399', glaze: 'grayscale(0.40) sepia(0.32) hue-rotate(110deg) saturate(1.8) brightness(1.14)' },
    'healer:ult':        { dur: 1420, impactAt: 440, dip: 'rgba(6,34,24,0.22)', shake: 2.2, label: 'THÁNH TUYỀN PHỔ ĐỘ', accent: '#6ee7b7', glaze: 'grayscale(0.35) sepia(0.35) hue-rotate(112deg) saturate(1.9) brightness(1.16)' },
    'cultivator:skill1': { dur: 920, impactAt: 300, dip: 'rgba(6,24,34,0.20)', shake: 2.4, label: 'CẤM CHẾ ẤN', accent: '#22d3ee', glaze: 'grayscale(0.75) sepia(0.32) hue-rotate(155deg) saturate(1.8) brightness(1.06)' },
    'cultivator:ult':    { dur: 1420, impactAt: 440, dip: 'rgba(6,28,40,0.26)', shake: 3.8, label: 'HÔ PHONG HOÁN VŨ', accent: '#67e8f9', glaze: 'grayscale(0.72) sepia(0.35) hue-rotate(158deg) saturate(1.9) brightness(1.10)' },
    'venom:skill1':      { dur: 960, impactAt: 300, dip: 'rgba(10,26,8,0.22)', shake: 2.4, label: 'CỔ ĐỘC TRÚNG ĐÍCH', accent: '#a3e635', glaze: 'grayscale(0.68) sepia(0.42) hue-rotate(60deg) saturate(2.2) brightness(1.04)' },
    'venom:ult':         { dur: 1440, impactAt: 440, dip: 'rgba(10,30,8,0.28)', shake: 3.8, label: 'VẠN ĐỘC PHỆ TÂM', accent: '#84cc16', glaze: 'grayscale(0.70) sepia(0.45) hue-rotate(62deg) saturate(2.3) brightness(1.04)' },
    'oracle:skill1':     { dur: 920, impactAt: 300, dip: 'rgba(22,18,10,0.20)', shake: 2.2, label: 'KHÓA LỘ ẤN', accent: '#fbbf24', glaze: 'grayscale(0.65) sepia(0.55) hue-rotate(15deg) saturate(1.6) brightness(1.08)' },
    'oracle:ult':        { dur: 1360, impactAt: 460, dip: 'rgba(18,14,34,0.26)', shake: 3.8, label: 'HOÁN VỊ THIÊN CƠ', accent: '#f59e0b', glaze: 'grayscale(0.60) sepia(0.45) hue-rotate(22deg) saturate(1.9) brightness(1.12)' },
    'stoneguard:skill1': { dur: 920, impactAt: 260, dip: 'rgba(24,18,12,0.22)', shake: 3.6, label: 'THẠCH BÍCH', accent: '#d6a471', glaze: 'grayscale(0.72) sepia(0.42) hue-rotate(-6deg) saturate(1.4) brightness(1.04)' },
    'stoneguard:ult':    { dur: 1380, impactAt: 380, dip: 'rgba(28,18,10,0.28)', shake: 4.8, label: 'ĐỊA CHẤN ĐẨY LÙI', accent: '#e09f5a', glaze: 'grayscale(0.78) sepia(0.48) hue-rotate(-10deg) saturate(1.6) brightness(1.06)' },
    'ironcavalry:skill1':{ dur: 720, impactAt: 260, dip: 'rgba(28,12,12,0.18)', shake: 2.8, label: 'XUNG PHONG BỘ', accent: '#f87171', glaze: 'grayscale(0.60) sepia(0.35) hue-rotate(-22deg) saturate(1.8) brightness(1.12)' },
    'ironcavalry:ult':   { dur: 1080, impactAt: 340, dip: 'rgba(32,12,10,0.24)', shake: 3.8, label: 'QUÂN LỆNH PHẢN CÔNG', accent: '#ef4444', glaze: 'grayscale(0.55) sepia(0.45) hue-rotate(-20deg) saturate(2.0) brightness(1.14)' },
  };

  function drawPolyRing(ctx, x, y, r, sides, rot, color, lw = 2, fill = '') {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2 - Math.PI * 0.5;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (lw > 0) { ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.stroke(); }
    ctx.restore();
  }

  function drawStarBurst(ctx, x, y, rOut, rIn, points, rot, fill, stroke = '') {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const a = (i / (points * 2)) * Math.PI * 2 - Math.PI * 0.5;
      const rr = i % 2 === 0 ? rOut : rIn;
      const px = Math.cos(a) * rr;
      const py = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.6; ctx.stroke(); }
    ctx.restore();
  }

  function drawRadialCracks(ctx, x, y, r, count, seed, color, alpha, lw = 2) {
    ctx.save();
    ctx.globalAlpha = clamp(alpha);
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.lineWidth = lw;
    for (let i = 0; i < count; i++) {
      const baseA = (i / count) * Math.PI * 2 + Math.sin(seed + i * 2.13) * 0.25;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(baseA) * r * 0.14, y + Math.sin(baseA) * r * 0.14);
      const midR = r * (0.48 + 0.14 * Math.sin(i * 3.7 + seed));
      const midA = baseA + Math.sin(i * 5.1 + seed) * 0.18;
      ctx.lineTo(x + Math.cos(midA) * midR, y + Math.sin(midA) * midR);
      ctx.lineTo(x + Math.cos(baseA + Math.cos(i * 2.9) * 0.12) * r, y + Math.sin(baseA + Math.cos(i * 2.9) * 0.12) * r);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawLotus(ctx, x, y, r, petals, rot, fill, stroke, alpha) {
    ctx.save();
    ctx.globalAlpha = clamp(alpha);
    ctx.translate(x, y);
    ctx.rotate(rot);
    for (let i = 0; i < petals; i++) {
      const a = (i / petals) * Math.PI * 2;
      ctx.save();
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.12);
      ctx.quadraticCurveTo(r * 0.34, -r * 0.56, 0, -r);
      ctx.quadraticCurveTo(-r * 0.34, -r * 0.56, 0, -r * 0.12);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawCurvedArrow(ctx, x1, y1, x2, y2, arc, color, width, alpha, dash = false) {
    const mx = (x1 + x2) * 0.5;
    const my = (y1 + y2) * 0.5;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.max(1, Math.hypot(dx, dy));
    const nx = -dy / len;
    const ny = dx / len;
    const cx = mx + nx * arc;
    const cy = my + ny * arc;
    ctx.save();
    ctx.globalAlpha = clamp(alpha);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    if (dash) ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(cx, cy, x2, y2);
    ctx.stroke();
    ctx.restore();
  }

  function drawProceduralGround(ctx, key, p1, p2, targets, allies, tile, t, dur) {
    const p = clamp(t / dur);
    const fade = p < 0.15 ? easeOutCubic(p / 0.15) : (p > 0.78 ? 1 - easeInCubic((p - 0.78) / 0.22) : 1);
    const grow = easeOutQuint(clamp(p * 2.4));

    if (key === 'dragonlord:skill1') {
      const target = p2 || p1;
      const g = ctx.createRadialGradient(p1.x, p1.y, tile * 0.08, p1.x, p1.y, tile * (0.9 + grow * 0.9));
      g.addColorStop(0, `rgba(168,85,247,${0.50 * fade})`);
      g.addColorStop(0.55, `rgba(76,29,149,${0.32 * fade})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(p1.x, p1.y, tile * (0.9 + grow * 0.9), 0, Math.PI * 2); ctx.fill();
      drawRadialCracks(ctx, target.x, target.y, tile * (0.72 + grow * 0.35), 7, 1.4, '#c084fc', 0.78 * fade, 2.2);
      ctx.strokeStyle = `rgba(216,180,254,${0.7 * fade})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(target.x, target.y, tile * (0.46 + p * 0.65), 0, Math.PI * 2); ctx.stroke();
    } else if (key === 'shadow:skill1') {
      const r = tile * (0.78 * grow + 0.12);
      const g = ctx.createRadialGradient(p1.x, p1.y, tile * 0.06, p1.x, p1.y, r * 1.15);
      g.addColorStop(0, `rgba(10,4,14,${0.86 * fade})`);
      g.addColorStop(0.62, `rgba(136,19,55,${0.48 * fade})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(p1.x, p1.y, r * 1.15, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.globalAlpha = fade * 0.85;
      drawPolyRing(ctx, p1.x, p1.y, r * 0.78, 6, t * 0.0022, '#fb7185', 2);
      drawPolyRing(ctx, p1.x, p1.y, r * 0.46, 3, -t * 0.0038, '#f43f5e', 1.8);
      ctx.restore();
    } else if (key === 'wukong:ult') {
      const r = tile * (0.72 + grow * 0.62);
      const g = ctx.createRadialGradient(p1.x, p1.y, tile * 0.1, p1.x, p1.y, r);
      g.addColorStop(0, `rgba(251,191,36,${0.46 * fade})`);
      g.addColorStop(0.55, `rgba(220,38,38,${0.28 * fade})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(p1.x, p1.y, r, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.globalAlpha = fade * 0.88;
      drawPolyRing(ctx, p1.x, p1.y, tile * (0.58 + grow * 0.28), 8, t * 0.003, '#fde047', 2.6);
      drawPolyRing(ctx, p1.x, p1.y, tile * (0.40 + grow * 0.18), 8, -t * 0.004, '#ef4444', 1.8);
      ctx.restore();
    } else if (key === 'vampire:skill1' || key === 'vampire:ult') {
      const list = key === 'vampire:ult' ? (targets.length ? targets : [p1]) : [p1];
      const healList = key === 'vampire:ult' ? allies : (p2 ? [p2] : allies.slice(0, 1));
      list.forEach((pt, idx) => {
        const lp = clamp((t - idx * 90) / (dur * 0.72));
        if (lp <= 0) return;
        const lf = lp < 0.2 ? lp / 0.2 : (lp > 0.8 ? (1 - lp) / 0.2 : 1);
        const r = tile * (0.45 + easeOutCubic(lp) * 0.55);
        const g = ctx.createRadialGradient(pt.x, pt.y, 4, pt.x, pt.y, r);
        g.addColorStop(0, `rgba(159,18,57,${0.55 * lf})`);
        g.addColorStop(0.65, `rgba(225,29,72,${0.26 * lf})`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = `rgba(251,113,133,${0.75 * lf})`;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, r * 0.76, 0, Math.PI * 2); ctx.stroke();
      });
      healList.forEach((pt) => {
        const r = tile * (0.50 + grow * 0.24);
        ctx.strokeStyle = `rgba(253,164,175,${0.72 * fade})`;
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2); ctx.stroke();
      });
    } else if (key === 'berserker:skill1') {
      const r = tile * (0.7 + grow * 1.15);
      const g = ctx.createRadialGradient(p1.x, p1.y, tile * 0.1, p1.x, p1.y, r);
      g.addColorStop(0, `rgba(251,191,36,${0.52 * fade})`);
      g.addColorStop(0.45, `rgba(234,88,12,${0.36 * fade})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(p1.x, p1.y, r, 0, Math.PI * 2); ctx.fill();
      drawRadialCracks(ctx, p1.x, p1.y, tile * (0.9 + grow * 0.65), 10, 0.7, '#fdba74', 0.85 * fade, 2.5);
    } else if (key === 'berserker:ult') {
      const list = targets.length ? targets : [p1];
      for (let i = 1; i < list.length; i++) {
        ctx.save(); ctx.globalAlpha = 0.62 * fade;
        ctx.strokeStyle = '#fb923c'; ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(list[i - 1].x, list[i - 1].y);
        const mx = (list[i - 1].x + list[i].x) * 0.5 + Math.sin(i * 4.3) * tile * 0.25;
        const my = (list[i - 1].y + list[i].y) * 0.5 + Math.cos(i * 3.1) * tile * 0.25;
        ctx.lineTo(mx, my);
        ctx.lineTo(list[i].x, list[i].y);
        ctx.stroke();
        ctx.restore();
      }
      list.forEach((pt, idx) => {
        const lp = clamp((t - idx * 65) / (dur * 0.78));
        if (lp <= 0) return;
        const lf = lp < 0.16 ? lp / 0.16 : (lp > 0.78 ? (1 - lp) / 0.22 : 1);
        drawRadialCracks(ctx, pt.x, pt.y, tile * (0.65 + easeOutCubic(lp) * 0.55), 8, idx + 0.5, '#f97316', 0.86 * lf, 2.4);
      });
    } else if (key === 'valkyrie:skill1' || key === 'valkyrie:ult') {
      const sList = key === 'valkyrie:ult' ? allies : [p1];
      if (key === 'valkyrie:ult') {
        const r = tile * (0.72 + grow * 0.55);
        const g = ctx.createRadialGradient(p1.x, p1.y, 4, p1.x, p1.y, r);
        g.addColorStop(0, `rgba(186,230,253,${0.56 * fade})`);
        g.addColorStop(0.55, `rgba(14,165,233,${0.28 * fade})`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(p1.x, p1.y, r, 0, Math.PI * 2); ctx.fill();
        ctx.save(); ctx.globalAlpha = fade * 0.9;
        drawPolyRing(ctx, p1.x, p1.y, tile * (0.52 + grow * 0.28), 6, t * 0.002, '#e0f2fe', 2.4);
        ctx.restore();
      }
      sList.forEach((pt) => {
        ctx.save(); ctx.globalAlpha = fade * 0.88;
        drawPolyRing(ctx, pt.x, pt.y, tile * (0.54 + grow * 0.14), 6, -t * 0.0018, '#38bdf8', 2.6, 'rgba(56,189,248,0.16)');
        ctx.restore();
      });
    } else if (key === 'paladin:skill1' || key === 'paladin:ult') {
      const r = tile * (key === 'paladin:ult' ? (0.85 + grow * 0.72) : (0.58 + grow * 0.26));
      const g = ctx.createRadialGradient(p1.x, p1.y, 4, p1.x, p1.y, r);
      g.addColorStop(0, `rgba(254,240,138,${0.55 * fade})`);
      g.addColorStop(0.58, `rgba(234,179,8,${0.26 * fade})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(p1.x, p1.y, r, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.globalAlpha = fade * 0.86;
      drawPolyRing(ctx, p1.x, p1.y, r * 0.72, 12, t * 0.0015, '#fde047', 2);
      if (key === 'paladin:ult') drawLotus(ctx, p1.x, p1.y, r * 0.62, 8, -t * 0.001, 'rgba(254,240,138,0.16)', '#fef08a', fade);
      ctx.restore();
    } else if (key === 'healer:skill1' || key === 'healer:ult') {
      const list = key === 'healer:ult' ? (allies.length ? allies : [p1]) : [p1];
      const step = key === 'healer:ult' ? Math.min(0.14, 0.48 / Math.max(1, list.length)) : 0;
      list.forEach((pt, idx) => {
        const lp = clamp((t / 1000 - idx * step) / (dur / 1000 * 0.78));
        if (lp <= 0) return;
        const lf = lp < 0.18 ? lp / 0.18 : (lp > 0.78 ? (1 - lp) / 0.22 : 1);
        const rr = tile * (0.48 + easeOutCubic(lp) * 0.34);
        drawLotus(ctx, pt.x, pt.y, rr, 8, t * 0.0014 + idx * 0.4, 'rgba(52,211,153,0.18)', '#6ee7b7', lf * 0.9);
      });
    } else if (key === 'cultivator:skill1' || key === 'cultivator:ult') {
      const eList = key === 'cultivator:ult' ? (targets.length ? targets : [p1]) : [p1];
      eList.forEach((pt) => {
        ctx.save(); ctx.globalAlpha = fade * 0.88;
        const r = tile * (0.56 + grow * 0.22);
        drawPolyRing(ctx, pt.x, pt.y, r, 4, Math.PI * 0.25 + t * 0.0012, '#22d3ee', 2.4, 'rgba(6,182,212,0.12)');
        drawPolyRing(ctx, pt.x, pt.y, r * 0.76, 4, -t * 0.0016, '#a5f3fc', 1.8);
        ctx.restore();
      });
      if (key === 'cultivator:ult' && allies[0]) {
        const a = allies[0];
        const r = tile * (0.62 + grow * 0.26);
        const g = ctx.createRadialGradient(a.x, a.y, 4, a.x, a.y, r);
        g.addColorStop(0, `rgba(250,204,21,${0.48 * fade})`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(a.x, a.y, r, 0, Math.PI * 2); ctx.fill();
        ctx.save(); ctx.globalAlpha = fade * 0.92;
        drawPolyRing(ctx, a.x, a.y, r * 0.78, 8, t * 0.002, '#fde047', 2.4);
        ctx.restore();
      }
    } else if (key === 'venom:skill1' || key === 'venom:ult') {
      const list = key === 'venom:ult' ? (targets.length ? targets : [p1]) : [p1];
      const step = key === 'venom:ult' ? Math.min(0.18, 0.52 / Math.max(1, list.length)) : 0;
      list.forEach((pt, idx) => {
        const lp = clamp((t / 1000 - idx * step) / (dur / 1000 * 0.8));
        if (lp <= 0) return;
        const lf = lp < 0.2 ? lp / 0.2 : (lp > 0.78 ? (1 - lp) / 0.22 : 1);
        const r = tile * (0.44 + easeOutCubic(lp) * 0.44);
        const g = ctx.createRadialGradient(pt.x, pt.y, 3, pt.x, pt.y, r);
        g.addColorStop(0, `rgba(132,204,22,${0.56 * lf})`);
        g.addColorStop(0.62, `rgba(22,101,52,${0.38 * lf})`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2); ctx.fill();
        ctx.save(); ctx.globalAlpha = 0.7 * lf;
        for (let b = 0; b < 4; b++) {
          const ba = b * Math.PI * 0.5 + idx + t * 0.0016;
          const br = r * (0.34 + 0.16 * Math.sin(b * 2.1 + lp * 6));
          ctx.fillStyle = '#bef264';
          ctx.beginPath(); ctx.arc(pt.x + Math.cos(ba) * br, pt.y + Math.sin(ba) * br, tile * 0.055 * (1 - lp * 0.35), 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      });
    } else if (key === 'oracle:skill1') {
      const r = tile * (0.58 + grow * 0.18);
      ctx.save(); ctx.globalAlpha = fade * 0.92;
      drawPolyRing(ctx, p1.x, p1.y, r, 8, t * 0.0018, '#fbbf24', 2.8, 'rgba(120,53,15,0.28)');
      drawPolyRing(ctx, p1.x, p1.y, r * 0.68, 8, -t * 0.0024, '#fef08a', 1.8);
      ctx.restore();
    } else if (key === 'oracle:ult') {
      const b = p2 || targets[0] || { x: p1.x + tile * 2, y: p1.y };
      [p1, b].forEach((pt, idx) => {
        ctx.save(); ctx.globalAlpha = fade * 0.9;
        drawPolyRing(ctx, pt.x, pt.y, tile * (0.52 + grow * 0.2), 6, (idx ? -1 : 1) * t * 0.0026, '#fbbf24', 2.4, 'rgba(251,191,36,0.14)');
        ctx.restore();
      });
    } else if (key === 'stoneguard:skill1') {
      drawRadialCracks(ctx, p1.x, p1.y, tile * (0.62 + grow * 0.35), 8, 2.2, '#b48a60', 0.85 * fade, 2.4);
      const r = tile * (0.48 + grow * 0.14);
      drawPolyRing(ctx, p1.x, p1.y, r, 4, Math.PI * 0.25, '#d6a471', 2.6, `rgba(120,90,60,${0.32 * fade})`);
    } else if (key === 'stoneguard:ult') {
      const r = tile * (0.65 + grow * 1.15);
      drawRadialCracks(ctx, p1.x, p1.y, r, 12, 0.9, '#d6a471', 0.88 * fade, 2.8);
      ctx.strokeStyle = `rgba(224,159,90,${0.72 * fade})`;
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.arc(p1.x, p1.y, tile * (0.35 + easeOutCubic(p) * 1.45), 0, Math.PI * 2); ctx.stroke();
    } else if (key === 'ironcavalry:skill1') {
      const end = p2 || { x: p1.x, y: p1.y - tile * 2 };
      ctx.save(); ctx.globalAlpha = fade * 0.72;
      ctx.strokeStyle = '#fca5a5'; ctx.lineWidth = tile * 0.22; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(lerp(p1.x, end.x, grow), lerp(p1.y, end.y, grow)); ctx.stroke();
      ctx.restore();
    } else if (key === 'ironcavalry:ult') {
      const r = tile * (0.85 + grow * 1.0);
      const g = ctx.createRadialGradient(p1.x, p1.y, 6, p1.x, p1.y, r);
      g.addColorStop(0, `rgba(239,68,68,${0.40 * fade})`);
      g.addColorStop(0.65, `rgba(245,158,11,${0.18 * fade})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(p1.x, p1.y, r, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.globalAlpha = fade * 0.88;
      drawPolyRing(ctx, p1.x, p1.y, r * 0.72, 12, t * 0.0014, '#f87171', 2.4);
      drawPolyRing(ctx, p1.x, p1.y, r * 0.48, 4, -t * 0.002, '#fbbf24', 2.0);
      ctx.restore();
    }
  }

  function drawProceduralUpper(ctx, key, p1, p2, targets, allies, tile, t, dur, hit) {
    const p = clamp(t / dur);
    const fade = p < 0.14 ? easeOutCubic(p / 0.14) : (p > 0.76 ? 1 - easeInCubic((p - 0.76) / 0.24) : 1);
    const grow = easeOutQuint(clamp(p * 2.5));

    if (key === 'dragonlord:skill1') {
      const dest = p2 || p1;
      const sx = lerp(p1.x, dest.x, easeOutCubic(clamp(p * 2.2)));
      const sy = lerp(p1.y, dest.y, easeOutCubic(clamp(p * 2.2)));
      // Twin violet claw slashes
      ctx.save(); ctx.globalAlpha = fade * (1 - p * 0.45);
      ctx.strokeStyle = '#e9d5ff'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.arc(sx, sy, tile * (0.48 + p * 0.45), -0.9 + i * 0.35, 0.9 + i * 0.35);
        ctx.stroke();
      }
      // Ominous pulsing violet dragon-pressure compression ring + drifting crystal shards (no cartoon stars!)
      const pulseR = tile * (0.42 + 0.14 * Math.sin(t * 0.018));
      ctx.strokeStyle = '#7e22ce'; ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.ellipse(dest.x, dest.y, pulseR * 1.15, pulseR * 0.56, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#e9d5ff'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.ellipse(dest.x, dest.y, pulseR * 0.92, pulseR * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
      for (let s = 0; s < 5; s++) {
        const a = t * 0.0045 + (s / 5) * Math.PI * 2;
        const sx2 = dest.x + Math.cos(a) * tile * 0.52;
        const sy2 = dest.y + Math.sin(a) * tile * 0.34;
        ctx.fillStyle = s % 2 === 0 ? '#c084fc' : '#3b0764';
        ctx.save(); ctx.translate(sx2, sy2); ctx.rotate(a);
        ctx.fillRect(-tile * 0.05, -tile * 0.025, tile * 0.10, tile * 0.05);
        ctx.restore();
      }
      ctx.restore();
    } else if (key === 'shadow:skill1') {
      // Unique Abyssal Shadow Eye fissure + sudden ambush diagonal slash (zero chain overlap with wuchang!)
      const open = easeOutCubic(clamp(p * 2.6));
      const snap = clamp((p - 0.36) / 0.24);
      ctx.save(); ctx.globalAlpha = fade;
      // Expanding dark eye slit
      ctx.fillStyle = 'rgba(15,4,12,0.86)';
      ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(p1.x - tile * 0.58 * open, p1.y);
      ctx.quadraticCurveTo(p1.x, p1.y - tile * 0.32 * open, p1.x + tile * 0.58 * open, p1.y);
      ctx.quadraticCurveTo(p1.x, p1.y + tile * 0.32 * open, p1.x - tile * 0.58 * open, p1.y);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      // Glowing crimson iris slit
      ctx.fillStyle = '#fb7185';
      ctx.beginPath(); ctx.ellipse(p1.x, p1.y, tile * 0.08 * open, tile * 0.19 * open, 0, 0, Math.PI * 2); ctx.fill();
      // Sudden ambush diagonal crimson slash when trap locks
      if (snap > 0) {
        const sLen = tile * 0.88 * easeOutQuint(snap);
        ctx.strokeStyle = '#fff1f2'; ctx.lineWidth = (1 - snap * 0.6) * 5.2; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(p1.x - sLen, p1.y - sLen * 0.68); ctx.lineTo(p1.x + sLen, p1.y + sLen * 0.68); ctx.stroke();
        ctx.strokeStyle = '#e11d48'; ctx.lineWidth = (1 - snap * 0.5) * 9.0;
        ctx.beginPath(); ctx.moveTo(p1.x - sLen * 0.9, p1.y - sLen * 0.6); ctx.lineTo(p1.x + sLen * 0.9, p1.y + sLen * 0.6); ctx.stroke();
      }
      ctx.restore();
    } else if (key === 'wukong:ult') {
      // Golden circular motion-blur arc trail behind spinning Ruyi staff
      ctx.save(); ctx.globalAlpha = fade * 0.62;
      ctx.translate(p1.x, p1.y);
      ctx.rotate(t * 0.015);
      ctx.strokeStyle = 'rgba(253,224,71,0.72)'; ctx.lineWidth = tile * 0.16; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, 0, tile * 0.84, -0.9, 0.25); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, tile * 0.84, Math.PI - 0.9, Math.PI + 0.25); ctx.stroke();
      ctx.restore();
      ctx.save(); ctx.globalAlpha = fade;
      ctx.translate(p1.x, p1.y);
      ctx.rotate(t * 0.015);
      ctx.strokeStyle = '#ef4444'; ctx.lineWidth = tile * 0.14; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-tile * 0.92, 0); ctx.lineTo(tile * 0.92, 0); ctx.stroke();
      ctx.strokeStyle = '#fde047'; ctx.lineWidth = tile * 0.09;
      ctx.beginPath(); ctx.moveTo(-tile * 0.92, 0); ctx.lineTo(-tile * 0.62, 0);
      ctx.moveTo(tile * 0.62, 0); ctx.lineTo(tile * 0.92, 0); ctx.stroke();
      ctx.restore();
      if (hit) {
        const hp = clamp((p - 0.34) / 0.5);
        ctx.save(); ctx.globalAlpha = clamp(1 - hp * 0.85);
        ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.arc(p1.x, p1.y, tile * (0.4 + easeOutCubic(hp) * 0.85), 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
    } else if (key === 'vampire:skill1') {
      const ally = p2 || allies[0];
      // Crimson fangs clamping p1
      const bite = clamp(p * 3.0);
      const gap = lerp(tile * 0.52, tile * 0.12, easeInCubic(bite));
      ctx.save(); ctx.globalAlpha = fade;
      ctx.fillStyle = '#fff1f2'; ctx.strokeStyle = '#be123c'; ctx.lineWidth = 1.6;
      [-1, 1].forEach((sx) => {
        ctx.beginPath();
        ctx.moveTo(p1.x + sx * tile * 0.24 - tile * 0.07, p1.y - gap);
        ctx.lineTo(p1.x + sx * tile * 0.20, p1.y - gap + tile * 0.28);
        ctx.lineTo(p1.x + sx * tile * 0.24 + tile * 0.07, p1.y - gap);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      });
      if (ally) {
        drawCurvedArrow(ctx, p1.x, p1.y, ally.x, ally.y, -tile * 0.65, '#fb7185', 4, fade * 0.92);
        const orbT = clamp((p - 0.18) / 0.62);
        if (orbT > 0 && orbT < 1) {
          const ox = lerp(p1.x, ally.x, easeInOutQuad(orbT));
          const oy = lerp(p1.y, ally.y, easeInOutQuad(orbT)) - Math.sin(orbT * Math.PI) * tile * 0.52;
          ctx.fillStyle = '#fda4af';
          ctx.beginPath(); ctx.arc(ox, oy, tile * 0.16, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();
    } else if (key === 'vampire:ult') {
      // Blood moon crest + arcs siphoning to allies
      const mx = (targets[0]?.x ?? p1.x);
      const my = Math.max(tile * 0.85, (targets[0]?.y ?? p1.y) - tile * 1.1);
      const mr = tile * (0.48 + grow * 0.28);
      ctx.save(); ctx.globalAlpha = fade * 0.86;
      ctx.fillStyle = '#9f1239';
      ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fda4af'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      const tList = targets.length ? targets : [p1];
      tList.forEach((pt, i) => {
        const dest = allies[i % Math.max(1, allies.length)] || { x: mx, y: my };
        drawCurvedArrow(ctx, pt.x, pt.y, dest.x, dest.y, (i % 2 ? 1 : -1) * tile * 0.55, '#fb7185', 3.4, fade * 0.88);
      });
    } else if (key === 'berserker:skill1') {
      // Fiery golden Super Saiyan flame pillars + shockwave ring
      ctx.save(); ctx.globalAlpha = fade;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + t * 0.004;
        const rr = tile * (0.38 + 0.1 * Math.sin(t * 0.02 + i));
        const px = p1.x + Math.cos(a) * rr;
        const py = p1.y + Math.sin(a) * rr * 0.55;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(251,191,36,0.72)' : 'rgba(249,115,22,0.65)';
        ctx.beginPath();
        ctx.moveTo(px - tile * 0.1, py);
        ctx.lineTo(px, py - tile * (0.75 + 0.25 * Math.sin(t * 0.025 + i)));
        ctx.lineTo(px + tile * 0.1, py);
        ctx.closePath(); ctx.fill();
      }
      ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.arc(p1.x, p1.y, tile * (0.42 + easeOutCubic(p) * 1.15), 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    } else if (key === 'berserker:ult') {
      const list = targets.length ? targets : [p1];
      list.forEach((pt, idx) => {
        const lp = clamp((t - idx * 65) / (dur * 0.72));
        if (lp <= 0) return;
        const lf = lp < 0.18 ? lp / 0.18 : (1 - lp) / 0.82;
        const pw = tile * (0.28 + (1 - lp) * 0.22);
        const g = ctx.createLinearGradient(pt.x, pt.y - tile * 2.2, pt.x, pt.y + tile * 0.3);
        g.addColorStop(0, 'rgba(251,146,60,0)');
        g.addColorStop(0.55, `rgba(251,146,60,${0.62 * lf})`);
        g.addColorStop(1, `rgba(254,240,138,${0.86 * lf})`);
        ctx.fillStyle = g;
        ctx.fillRect(pt.x - pw * 0.5, pt.y - tile * 2.2, pw, tile * 2.5);
      });
    } else if (key === 'valkyrie:skill1' || key === 'valkyrie:ult') {
      if (key === 'valkyrie:ult') {
        const drop = easeInCubic(clamp(p * 2.8));
        const swordY = lerp(p1.y - tile * 2.8, p1.y, drop);
        ctx.save(); ctx.globalAlpha = fade;
        // Greatsword blade
        ctx.fillStyle = '#e0f2fe'; ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(p1.x, swordY + tile * 0.18);
        ctx.lineTo(p1.x - tile * 0.13, swordY - tile * 0.95);
        ctx.lineTo(p1.x + tile * 0.13, swordY - tile * 0.95);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        // Crossguard
        ctx.fillStyle = '#facc15';
        ctx.fillRect(p1.x - tile * 0.36, swordY - tile * 1.05, tile * 0.72, tile * 0.12);
        ctx.restore();
      }
      const sList = key === 'valkyrie:ult' ? allies : [p1];
      sList.forEach((pt) => {
        ctx.save(); ctx.globalAlpha = fade * 0.9;
        drawPolyRing(ctx, pt.x, pt.y, tile * (0.48 + 0.06 * Math.sin(t * 0.015)), 6, 0, '#7dd3fc', 3, 'rgba(56,189,248,0.18)');
        // Cross shimmer
        ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(pt.x - tile * 0.24, pt.y - tile * 0.24); ctx.lineTo(pt.x + tile * 0.24, pt.y + tile * 0.24);
        ctx.moveTo(pt.x + tile * 0.24, pt.y - tile * 0.24); ctx.lineTo(pt.x - tile * 0.24, pt.y + tile * 0.24);
        ctx.stroke();
        ctx.restore();
      });
    } else if (key === 'paladin:skill1' || key === 'paladin:ult') {
      const bw = key === 'paladin:ult' ? tile * 0.95 : tile * 0.56;
      const g = ctx.createLinearGradient(p1.x, p1.y - tile * 2.8, p1.x, p1.y + tile * 0.4);
      g.addColorStop(0, 'rgba(254,240,138,0)');
      g.addColorStop(0.6, `rgba(254,240,138,${0.48 * fade})`);
      g.addColorStop(1, `rgba(250,204,21,${0.12 * fade})`);
      ctx.fillStyle = g;
      ctx.fillRect(p1.x - bw * 0.5, p1.y - tile * 2.8, bw, tile * 3.2);
      // Halo ring
      ctx.save(); ctx.globalAlpha = fade * 0.94;
      ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(p1.x, p1.y - tile * 0.42, tile * 0.44, tile * 0.16, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    } else if (key === 'healer:skill1' || key === 'healer:ult') {
      const list = key === 'healer:ult' ? (allies.length ? allies : [p1]) : [p1];
      list.forEach((pt, i) => {
        ctx.save(); ctx.globalAlpha = fade * 0.88;
        const rise = (p * tile * 0.95) + (i % 3) * 4;
        for (let d = 0; d < 3; d++) {
          const a = t * 0.006 + d * (Math.PI * 2 / 3) + i;
          ctx.fillStyle = '#a7f3d0';
          ctx.beginPath(); ctx.arc(pt.x + Math.cos(a) * tile * 0.34, pt.y + tile * 0.18 - rise * 0.65 - d * 6, tile * 0.065, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      });
    } else if (key === 'cultivator:skill1' || key === 'cultivator:ult') {
      const eList = key === 'cultivator:ult' ? (targets.length ? targets : [p1]) : [p1];
      eList.forEach((pt) => {
        ctx.save(); ctx.globalAlpha = fade * 0.94;
        for (let i = 0; i < 4; i++) {
          const a = i * Math.PI * 0.5 + (1 - easeOutCubic(clamp(p * 2.2))) * 1.4;
          const r = lerp(tile * 0.85, tile * 0.36, easeOutCubic(clamp(p * 2.3)));
          ctx.save();
          ctx.translate(pt.x + Math.cos(a) * r, pt.y + Math.sin(a) * r);
          ctx.rotate(a + Math.PI * 0.5);
          ctx.fillStyle = '#fef08a'; ctx.strokeStyle = '#0891b2'; ctx.lineWidth = 1.6;
          ctx.fillRect(-tile * 0.09, -tile * 0.18, tile * 0.18, tile * 0.36);
          ctx.strokeRect(-tile * 0.09, -tile * 0.18, tile * 0.18, tile * 0.36);
          ctx.restore();
        }
        ctx.restore();
      });
    } else if (key === 'venom:skill1' || key === 'venom:ult') {
      const list = key === 'venom:ult' ? (targets.length ? targets : [p1]) : [p1];
      list.forEach((pt, idx) => {
        ctx.save(); ctx.globalAlpha = fade * 0.85;
        ctx.strokeStyle = '#a3e635'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
        ctx.beginPath();
        for (let s = 0; s < 14; s++) {
          const frac = s / 13;
          const ang = frac * Math.PI * 3.2 + t * 0.008 + idx;
          const rr = tile * (0.58 * (1 - frac * 0.45));
          const sx = pt.x + Math.cos(ang) * rr;
          const sy = pt.y + Math.sin(ang) * rr * 0.65 - frac * tile * 0.25;
          if (s === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
        ctx.restore();
      });
    } else if (key === 'oracle:skill1') {
      ctx.save(); ctx.globalAlpha = fade;
      drawStarBurst(ctx, p1.x, p1.y, tile * (0.48 * grow), tile * 0.18, 8, -t * 0.003, 'rgba(251,191,36,0.34)', '#fef08a');
      ctx.restore();
    } else if (key === 'oracle:ult') {
      const b = p2 || targets[0] || { x: p1.x + tile * 2, y: p1.y };
      drawCurvedArrow(ctx, p1.x, p1.y, b.x, b.y, -tile * 0.72, '#fde047', 3.4, fade * 0.92, true);
      drawCurvedArrow(ctx, b.x, b.y, p1.x, p1.y, -tile * 0.72, '#818cf8', 3.4, fade * 0.92, true);
    } else if (key === 'stoneguard:skill1') {
      const drop = easeInCubic(clamp(p * 3.2));
      const sy = lerp(p1.y - tile * 1.9, p1.y, drop);
      const sw = tile * 0.76;
      const sh = tile * 0.56;
      ctx.save(); ctx.globalAlpha = fade;
      ctx.fillStyle = '#78716c'; ctx.strokeStyle = '#d6a471'; ctx.lineWidth = 2.4;
      ctx.fillRect(p1.x - sw * 0.5, sy - sh * 0.5, sw, sh);
      ctx.strokeRect(p1.x - sw * 0.5, sy - sh * 0.5, sw, sh);
      ctx.restore();
    } else if (key === 'stoneguard:ult') {
      const list = targets.length ? targets : [p1];
      list.forEach((pt) => {
        const a = Math.atan2(pt.y - p1.y, pt.x - p1.x);
        ctx.save(); ctx.globalAlpha = fade * 0.88;
        ctx.translate(p1.x, p1.y); ctx.rotate(a);
        const dist = easeOutCubic(p) * Math.hypot(pt.x - p1.x, pt.y - p1.y);
        ctx.fillStyle = 'rgba(224,159,90,0.48)';
        ctx.beginPath(); ctx.moveTo(dist - tile * 0.12, -tile * 0.24); ctx.lineTo(dist + tile * 0.26, 0); ctx.lineTo(dist - tile * 0.12, tile * 0.24); ctx.closePath(); ctx.fill();
        ctx.restore();
      });
    } else if (key === 'ironcavalry:skill1') {
      const end = p2 || { x: p1.x, y: p1.y - tile * 2 };
      const ang = Math.atan2(end.y - p1.y, end.x - p1.x);
      for (let i = 0; i < 3; i++) {
        const frac = clamp(p * 1.65 - i * 0.18);
        if (frac <= 0 || frac >= 1) continue;
        const cx = lerp(p1.x, end.x, frac);
        const cy = lerp(p1.y, end.y, frac);
        ctx.save(); ctx.globalAlpha = fade * (1 - i * 0.24);
        ctx.translate(cx, cy); ctx.rotate(ang);
        const mg = ctx.createLinearGradient(-tile * 0.32, 0, tile * 0.24, 0);
        mg.addColorStop(0, 'rgba(239,68,68,0)');
        mg.addColorStop(0.55, i === 0 ? '#fef2f2' : '#fca5a5');
        mg.addColorStop(1, '#dc2626');
        ctx.strokeStyle = mg; ctx.lineWidth = 5.2 - i * 0.9; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-tile * 0.32, -tile * 0.34); ctx.lineTo(tile * 0.24, 0); ctx.lineTo(-tile * 0.32, tile * 0.34); ctx.stroke();
        ctx.restore();
      }
    } else if (key === 'ironcavalry:ult') {
      // War banner & outward iron spear points
      ctx.save(); ctx.globalAlpha = fade * 0.92;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + t * 0.0012;
        const r0 = tile * 0.56;
        const r1 = tile * (0.95 + grow * 0.55);
        ctx.strokeStyle = i % 2 === 0 ? '#ef4444' : '#fde047'; ctx.lineWidth = 3; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(p1.x + Math.cos(a) * r0, p1.y + Math.sin(a) * r0); ctx.lineTo(p1.x + Math.cos(a) * r1, p1.y + Math.sin(a) * r1); ctx.stroke();
      }
      ctx.restore();
    }
  }

  function playProceduralSkill(key, ctxObj) {
    const cfg = PROC_CONFIG[key];
    const { containerEl, w, h, p1, p2, targets, allies, rawP1, rawTargets, rawAllies, rows, cols, isFlipped, onImpact, onDone } = ctxObj;
    const tile = p1.tile || Math.min(w / cols, h / rows);
    const dur = cfg.dur;
    const impactAt = cfg.impactAt;

    const ses = makeSession(containerEl, onDone);
    const dip = ses.track(makeDiv(containerEl, 'vfx5-dip', 0));
    dip.style.background = cfg.dip;
    dip.style.opacity = '0';

    const clipHost = ses.track(makeDiv(containerEl, 'vfx5-clip-host', 34));
    clipHost.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:34;';

    const gCanv = makeCanvas(containerEl, w, h, 1);
    const uCanv = makeCanvas(clipHost, w, h, 35);
    ses.track(gCanv.el); ses.track(uCanv.el);

    const lbl = ses.track(makeDiv(containerEl, 'vfx5-callout', 48, `<span>${cfg.label}</span>`));
    const isDemoBox = containerEl && containerEl.id === 'sdm-cinema-fx';
    lbl.style.left = `${(w * 0.5).toFixed(1)}px`;
    lbl.style.top = isDemoBox ? '-18px' : `${Math.max(24, Math.min(h * 0.14, 44)).toFixed(1)}px`;
    if (isDemoBox) lbl.style.fontSize = 'clamp(0.82rem, 2.2vw, 1.04rem)';
    lbl.style.textShadow = '0 2px 10px rgba(0,0,0,0.96), 0 0 14px rgba(0,0,0,0.85)';
    lbl.style.whiteSpace = 'nowrap';
    lbl.style.color = cfg.accent;
    lbl.style.opacity = '0';

    // Monochrome-first glaze targets
    const glazeCells = [];
    const pushGlaze = (pt) => { if (pt) { const el = getCellEl(containerEl, pt.r, pt.c, rows, cols, isFlipped); if (el) glazeCells.push(el); } };
    if (key.includes('healer') || key.includes('valkyrie:ult')) (rawAllies || []).forEach(pushGlaze);
    if (rawTargets && rawTargets.length) rawTargets.forEach(pushGlaze);
    if (!glazeCells.length) pushGlaze(rawP1);

    const oldCleanup = ses.cleanup;
    const fullCleanup = () => {
      glazeCells.forEach((el) => { el.style.filter = ''; });
      oldCleanup();
    };

    const parts = [];
    const spawnBurst = (pt, count) => {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const heavy = i % 2 === 0;
        const spd = tile * (heavy ? (2.2 + Math.random() * 2.8) : (1.1 + Math.random() * 2.2));
        parts.push({
          x: pt.x + Math.cos(a) * tile * 0.34,
          y: pt.y + Math.sin(a) * tile * 0.34,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - (heavy ? tile * 1.4 : tile * 1.9),
          sz: tile * (heavy ? (0.05 + Math.random() * 0.05) : (0.04 + Math.random() * 0.04)),
          life: 0.45 + Math.random() * 0.42,
          age: 0,
          heavy,
          rot: Math.random() * 6.28,
          vrot: (Math.random() - 0.5) * 8,
        });
      }
    };

    let t0 = performance.now();
    let last = t0;
    let hit = false;
    function loop(now) {
      if (ses.isClosed()) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      const t = now - t0;
      const p = clamp(t / dur);

      const dipIn = p < 0.16 ? easeOutCubic(p / 0.16) : (p > 0.78 ? 1 - easeInCubic((p - 0.78) / 0.22) : 1);
      dip.style.opacity = String(dipIn);

      if (!hit && t >= impactAt) {
        hit = true;
        onImpact?.();
        const burstList = targets.length ? targets : (allies.length && key.includes('healer') ? allies : [p1]);
        burstList.slice(0, 4).forEach((pt) => spawnBurst(pt, key.endsWith(':ult') ? 10 : 7));
        glazeCells.forEach((el) => { el.style.filter = cfg.glaze; });
      }

      // Label pop
      const lp = clamp((t - 80) / 720);
      lbl.style.opacity = String(lp < 0.18 ? lp / 0.18 : (lp > 0.78 ? (1 - lp) / 0.22 : 1));
      lbl.style.transform = `translate(-50%,-50%) translateY(${-easeOutCubic(lp) * 14}px) scale(${0.86 + 0.16 * easeOutQuint(clamp(lp * 2.5))})`;

      // Subtle mobile-safe shake
      if (ses.shakeHost && hit && t < impactAt + 220) {
        const sp = 1 - (t - impactAt) / 220;
        const mag = cfg.shake * sp;
        ses.shakeHost.style.transform = `translate(${(Math.random() - 0.5) * mag * 2}px, ${(Math.random() - 0.5) * mag * 1.4}px)`;
      } else if (ses.shakeHost) {
        ses.shakeHost.style.transform = '';
      }

      // Clear & draw
      gCanv.ctx.clearRect(0, 0, w, h);
      uCanv.ctx.clearRect(0, 0, w, h);
      drawProceduralGround(gCanv.ctx, key, p1, p2, targets, allies, tile, t, dur);
      drawProceduralUpper(uCanv.ctx, key, p1, p2, targets, allies, tile, t, dur, hit);

      // DT-invariant tile-scaled particles (separated heavy vs buoyant physics)
      const dampRock = Math.pow(0.89, dt * 60);
      const dampEmber = Math.pow(0.95, dt * 60);
      const ctx = uCanv.ctx;
      for (let i = parts.length - 1; i >= 0; i--) {
        const pt = parts[i];
        pt.age += dt;
        if (pt.age >= pt.life) { parts.splice(i, 1); continue; }
        const d = pt.heavy ? dampRock : dampEmber;
        pt.vx *= d; pt.vy *= d;
        pt.vy += (pt.heavy ? tile * 5.4 : -tile * 1.9) * dt;
        pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.rot += pt.vrot * dt;
        const a = 1 - pt.age / pt.life;
        ctx.save(); ctx.globalAlpha = a * 0.92;
        ctx.translate(pt.x, pt.y); ctx.rotate(pt.rot);
        ctx.fillStyle = pt.heavy ? '#e2e8f0' : cfg.accent;
        if (pt.heavy) ctx.fillRect(-pt.sz * 0.5, -pt.sz * 0.5, pt.sz, pt.sz * 0.65);
        else { ctx.beginPath(); ctx.arc(0, 0, pt.sz * 0.65, 0, Math.PI * 2); ctx.fill(); }
        ctx.restore();
      }

      if (t >= dur) {
        fullCleanup();
        return;
      }
      ses.setRaf(requestAnimationFrame(loop));
    }
    ses.setRaf(requestAnimationFrame(loop));
  }



  function drawBloodSiphon(ctx, x1, y1, x2, y2, arc, progress, alpha) {
    const mx = (x1 + x2) * 0.5;
    const my = (y1 + y2) * 0.5;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.max(1, Math.hypot(dx, dy));
    const nx = -dy / len;
    const ny = dx / len;
    const cx = mx + nx * arc;
    const cy = my + ny * arc;
    const bz = (u) => {
      const m = 1 - u;
      return {
        x: m * m * x1 + 2 * m * u * cx + u * u * x2,
        y: m * m * y1 + 2 * m * u * cy + u * u * y2,
      };
    };

    ctx.save();
    ctx.globalAlpha = clamp(alpha);
    // Tapered blood ribbon (thick dark crimson source -> razor thin ruby tip)
    const segs = 14;
    for (let i = 0; i < segs; i++) {
      const u0 = i / segs;
      const u1 = (i + 1) / segs;
      const p0 = bz(u0);
      const p1 = bz(u1);
      const w = (1 - u0 * 0.72) * 6.2;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(136,19,55,0.78)' : 'rgba(225,29,72,0.88)';
      ctx.lineWidth = w;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
    }
    // Bright thin core filament
    ctx.strokeStyle = 'rgba(255,205,210,0.62)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(cx, cy, x2, y2); ctx.stroke();

    // Animated glowing blood droplets rushing along the curve from enemy -> ally
    for (let d = 0; d < 4; d++) {
      const u = (progress * 1.45 + d * 0.25) % 1;
      const pt = bz(u);
      const r = 3.2 + (1 - u) * 3.0;
      ctx.fillStyle = '#fda4af';
      ctx.beginPath(); ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#9f1239'; ctx.lineWidth = 1.2; ctx.stroke();
    }
    ctx.restore();
  }

  // ==================== WAVE 1 TRUE-ALPHA SPRITE VFX (VAMPIRE, BERSERKER, VALKYRIE, PALADIN) ====================
  function playWave1SpriteSkill(heroId, isUlt, ctxObj) {
    const { containerEl, w, h, p1, p2, targets, allies, rawP1, rawTargets, rawAllies, rows, cols, isFlipped, onImpact, onDone } = ctxObj;
    const tile = p1.tile || Math.min(w / cols, h / rows);
    const dur = isUlt ? 1480 : 960;
    const impactAt = isUlt ? 400 : 280;

    const CFG = {
      vampire: {
        ground: 'vampire/sigil_alpha.webp',
        upper: 'vampire/slash_alpha.webp',
        dip: isUlt ? 'rgba(26,4,12,0.30)' : 'rgba(24,6,12,0.22)',
        accent: '#fb7185',
        label: isUlt ? 'HUYẾT NGUYỆT TRẬN' : 'HUYẾT NHA HÚT HỒN',
        shake: isUlt ? 4.0 : 2.6,
        glaze: 'grayscale(0.45) sepia(0.35) hue-rotate(318deg) saturate(1.6) brightness(1.06)',
      },
      berserker: {
        ground: 'berserker/crater_alpha.webp',
        upper: isUlt ? null : 'berserker/aura_alpha.webp',
        dip: isUlt ? 'rgba(20,16,14,0.34)' : 'rgba(36,16,6,0.24)',
        accent: isUlt ? '#f59e0b' : '#fbbf24',
        label: isUlt ? 'ĐỊA CHẤN HỦY DIỆT' : 'CUỒNG NỘ BỘC PHÁT',
        shake: isUlt ? 4.8 : 4.2,
        glaze: isUlt
          ? 'grayscale(0.75) sepia(0.42) hue-rotate(-14deg) saturate(1.45) brightness(0.95)'
          : 'grayscale(0.55) sepia(0.68) hue-rotate(-10deg) saturate(2.35) brightness(1.16)',
      },
      valkyrie: {
        ground: 'valkyrie/shield_alpha.webp',
        upper: isUlt ? 'valkyrie/sword_alpha.webp' : 'valkyrie/shield_alpha.webp',
        dip: isUlt ? 'rgba(10,20,42,0.26)' : 'rgba(8,22,44,0.18)',
        accent: '#7dd3fc',
        label: isUlt ? 'THÁNH KIẾM PHÁN QUYẾT' : 'KHIÊN PHẢN KIẾM',
        shake: isUlt ? 4.4 : 2.0,
        glaze: 'grayscale(0.48) sepia(0.28) hue-rotate(176deg) saturate(1.85) brightness(1.14)',
      },
      paladin: {
        ground: 'paladin/halo_alpha.webp',
        upper: 'paladin/wings_alpha.webp',
        dip: isUlt ? 'rgba(18,16,12,0.30)' : 'rgba(24,20,10,0.22)',
        accent: '#fde047',
        label: isUlt ? 'THÁNH QUANG PHỤC SINH' : 'HỘ THỂ QUANG MINH',
        shake: isUlt ? 3.2 : 1.6,
        glaze: 'grayscale(0.28) sepia(0.50) hue-rotate(12deg) saturate(1.9) brightness(1.18)',
      },
    }[heroId];

    const ses = makeSession(containerEl, onDone);
    const dip = ses.track(makeDiv(containerEl, 'vfx5-dip', 0));
    dip.style.background = CFG.dip;
    dip.style.opacity = '0';

    const clipHost = ses.track(makeDiv(containerEl, 'vfx5-clip-host', 34));
    clipHost.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:34;';

    const groundPts = (heroId === 'vampire' && isUlt) || (heroId === 'berserker' && isUlt)
      ? (targets.length ? targets.slice(0, 3) : [p1])
      : [p1];

    const groundImgs = groundPts.map((pt, idx) => {
      const img = ses.track(makeImg(containerEl, CFG.ground, 'vfx5-w1-ground', 1, false));
      const mult = heroId === 'paladin' ? (isUlt ? 1.88 : 1.60)
        : heroId === 'berserker' && isUlt ? [1.96, 2.26, 1.82][idx % 3]
        : (isUlt ? 2.08 : 1.76);
      const sz = tile * mult;
      img.style.width = `${sz}px`;
      img.style.height = `${sz}px`;
      img.style.left = `${pt.x}px`;
      img.style.top = `${pt.y}px`;
      img.style.transformOrigin = '50% 50%';
      if (heroId === 'berserker' && isUlt) {
        img.style.filter = 'grayscale(0.50) contrast(1.30) brightness(0.84) sepia(0.35) hue-rotate(-14deg)';
      }
      return { img, pt, sz, baseRot: heroId === 'berserker' && isUlt ? [12, 128, 244][idx % 3] : 0 };
    });

    // Twin ally reflect shields for Valkyrie Ult
    const allyShieldImgs = (heroId === 'valkyrie' && isUlt ? (allies || []).slice(0, 2) : []).map((pt) => {
      const img = ses.track(makeImg(clipHost, 'valkyrie/shield_alpha.webp', 'vfx5-w1-shield', 35, false));
      const sz = tile * 1.20;
      img.style.width = `${sz}px`;
      img.style.height = `${sz}px`;
      img.style.left = `${pt.x}px`;
      img.style.top = `${pt.y}px`;
      return { img, pt };
    });

    // Primary upper sprite(s) inside clipHost (NO screen blend!)
    const upperPts = (heroId === 'vampire' && isUlt) || (heroId === 'berserker' && isUlt)
      ? (targets.length ? targets.slice(0, 3) : [p1])
      : [p1];
    const upperImgs = CFG.upper ? upperPts.map((pt, idx) => {
      const img = ses.track(makeImg(heroId === 'paladin' ? containerEl : clipHost, CFG.upper, 'vfx5-w1-upper', heroId === 'paladin' ? 1 : 36, false));
      const sz = tile * (
        heroId === 'valkyrie' && isUlt ? 2.42 :
        heroId === 'paladin' && isUlt ? 2.14 :
        heroId === 'berserker' ? 2.30 :
        heroId === 'vampire' ? (isUlt ? 1.88 : 1.92) :
        1.40
      );
      img.style.width = `${sz}px`;
      img.style.height = `${sz}px`;
      img.style.left = `${pt.x}px`;
      img.style.top = `${pt.y}px`;
      img.style.transformOrigin = '50% 50%';
      if (heroId === 'valkyrie' && isUlt) {
        img.style.filter = 'sepia(0.30) hue-rotate(-6deg) saturate(1.25) brightness(1.18) drop-shadow(0 0 8px rgba(254,240,138,0.65))';
      }
      return { img, pt, idx, sz };
    }) : [];

    const pCanv = makeCanvas(clipHost, w, h, 37);
    ses.track(pCanv.el);

    const lbl = ses.track(makeDiv(containerEl, 'vfx5-callout', 48, `<span>${CFG.label}</span>`));
    const isDemoBox = containerEl && containerEl.id === 'sdm-cinema-fx';
    lbl.style.left = `${(w * 0.5).toFixed(1)}px`;
    lbl.style.top = isDemoBox ? '-18px' : `${Math.max(24, Math.min(h * 0.14, 44)).toFixed(1)}px`;
    if (isDemoBox) lbl.style.fontSize = 'clamp(0.82rem, 2.2vw, 1.04rem)';
    lbl.style.textShadow = '0 2px 10px rgba(0,0,0,0.96), 0 0 14px rgba(0,0,0,0.85)';
    lbl.style.whiteSpace = 'nowrap';
    lbl.style.color = CFG.accent;
    lbl.style.opacity = '0';

    const glazeCells = [];
    const pushGlaze = (pt) => { if (pt) { const el = getCellEl(containerEl, pt.r, pt.c, rows, cols, isFlipped); if (el) glazeCells.push(el); } };
    if (heroId === 'valkyrie' && isUlt) (rawAllies || []).slice(0, 2).forEach(pushGlaze);
    if (rawTargets && rawTargets.length) rawTargets.slice(0, 3).forEach(pushGlaze);
    else pushGlaze(rawP1);

    const origCleanup = ses.cleanup;
    const fullCleanup = () => {
      glazeCells.forEach((el) => { el.style.filter = ''; });
      origCleanup();
    };

    const parts = [];
    const spawnBurst = (pt, count) => {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const heavy = i % 2 === 0;
        const spd = tile * (heavy ? (2.1 + Math.random() * 2.9) : (1.2 + Math.random() * 2.1));
        parts.push({
          x: pt.x + Math.cos(a) * tile * 0.40,
          y: pt.y + Math.sin(a) * tile * 0.40,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - (heavy ? tile * 1.3 : tile * 2.0),
          sz: tile * (heavy ? (0.045 + Math.random() * 0.05) : (0.04 + Math.random() * 0.04)),
          life: 0.46 + Math.random() * 0.42,
          age: 0,
          heavy,
          rot: Math.random() * 6.28,
          vrot: (Math.random() - 0.5) * 9,
        });
      }
    };

    const stepSec = Math.min(0.085, 0.24 / Math.max(1, upperPts.length));
    let t0 = performance.now();
    let last = t0;
    let hit = false;

    function loop(now) {
      if (ses.isClosed()) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      const t = now - t0;
      const p = clamp(t / dur);

      const dipIn = p < 0.14 ? easeOutCubic(p / 0.14) : (p > 0.78 ? 1 - easeInCubic((p - 0.78) / 0.22) : 1);
      dip.style.opacity = String(dipIn);

      if (!hit && t >= impactAt) {
        hit = true;
        onImpact?.();
        upperPts.forEach((pt) => spawnBurst(pt, isUlt ? 12 : 9));
        glazeCells.forEach((el) => { el.style.filter = CFG.glaze; });
      }

      // Ground sprites (z-index: 1, strictly under pieces)
      groundImgs.forEach((g, idx) => {
        const gp = clamp((t / 1000 - idx * stepSec * 0.6) / (dur / 1000 * 0.85));
        const gf = gp < 0.16 ? easeOutCubic(gp / 0.16) : (gp > 0.76 ? 1 - easeInCubic((gp - 0.76) / 0.24) : 1);
        const rot = heroId === 'berserker' ? g.baseRot : (idx % 2 ? -1 : 1) * gp * 28;
        const sc = 0.52 + 0.54 * easeOutQuint(clamp(gp * 2.2));
        g.img.style.opacity = String(clamp(gf * 0.94));
        g.img.style.transform = `translate(-50%,-50%) scale(${sc.toFixed(3)}) rotate(${rot.toFixed(1)}deg)`;
      });

      // Ally reflect shields for Valkyrie Ult
      allyShieldImgs.forEach((s, idx) => {
        const sp = clamp((t - 220 - idx * 90) / (dur - 260));
        if (sp <= 0) return;
        const sf = sp < 0.18 ? easeOutCubic(sp / 0.18) : (sp > 0.78 ? 1 - easeInCubic((sp - 0.78) / 0.22) : 1);
        const sc = 0.65 + 0.42 * easeOutQuint(clamp(sp * 2.6));
        s.img.style.opacity = String(clamp(sf * 0.92));
        s.img.style.transform = `translate(-50%,-50%) scale(${sc.toFixed(3)})`;
      });

      // Upper hero signature sprite(s)
      upperImgs.forEach((u) => {
        const lp = clamp((t / 1000 - u.idx * stepSec) / (dur / 1000 * 0.78));
        if (lp <= 0) { u.img.style.opacity = '0'; return; }
        const lf = lp < 0.14 ? easeOutCubic(lp / 0.14) : (lp > 0.72 ? 1 - easeInCubic((lp - 0.72) / 0.28) : 1);
        let tx = '-50%', ty = '-50%', sc = 1, rot = 0;

        if (heroId === 'valkyrie' && isUlt) {
          const drop = easeInCubic(clamp(lp * 3.4));
          const offY = lerp(-tile * 1.25, -tile * 0.08, drop);
          ty = `calc(-50% + ${offY.toFixed(1)}px)`;
          sc = 0.92 + 0.14 * easeOutQuint(clamp(lp * 3.0));
        } else if (heroId === 'paladin') {
          const rise = easeOutCubic(lp) * tile * 0.35;
          ty = `calc(-50% - ${rise.toFixed(1)}px)`;
          sc = (isUlt ? 0.68 : 0.48) + 0.46 * easeOutQuint(clamp(lp * 2.0));
        } else if (heroId === 'vampire') {
          rot = lerp(-24, 18, easeOutCubic(lp)) * (u.idx % 2 ? -1 : 1);
          sc = 0.72 + 0.42 * easeOutQuint(clamp(lp * 2.4));
        } else if (heroId === 'berserker') {
          const pulse = 1 + 0.08 * Math.sin(t * 0.025 + u.idx);
          sc = (0.72 + 0.36 * easeOutQuint(clamp(lp * 2.2))) * pulse;
        } else {
          sc = 0.72 + 0.34 * easeOutQuint(clamp(lp * 2.5));
        }
        u.img.style.opacity = String(clamp(lf * (heroId === 'vampire' && isUlt ? 0.56 : 0.94)));
        u.img.style.transform = `translate(${tx},${ty}) scale(${sc.toFixed(3)}) rotate(${rot.toFixed(1)}deg)`;
      });

      // Label pop
      const lp = clamp((t - 80) / 760);
      lbl.style.opacity = String(lp < 0.18 ? lp / 0.18 : (lp > 0.78 ? (1 - lp) / 0.22 : 1));
      lbl.style.transform = `translate(-50%,-50%) translateY(${-easeOutCubic(lp) * 14}px) scale(${0.86 + 0.16 * easeOutQuint(clamp(lp * 2.5))})`;

      // Subtle mobile-safe shake
      if (ses.shakeHost && hit && t < impactAt + 240) {
        const sp = 1 - (t - impactAt) / 240;
        const mag = CFG.shake * sp;
        ses.shakeHost.style.transform = `translate(${(Math.random() - 0.5) * mag * 2}px, ${(Math.random() - 0.5) * mag * 1.4}px)`;
      } else if (ses.shakeHost) {
        ses.shakeHost.style.transform = '';
      }

      // Draw drain ribbons (vampire) + DT-invariant tile-scaled particles
      const ctx = pCanv.ctx;
      ctx.clearRect(0, 0, w, h);
      if (heroId === 'vampire') {
        const healList = isUlt ? (allies || []) : (p2 ? [p2] : (allies || []).slice(0, 1));
        upperPts.forEach((pt, idx) => {
          const dest = healList[idx % Math.max(1, healList.length)];
          if (dest) drawBloodSiphon(ctx, pt.x, pt.y, dest.x, dest.y, (idx % 2 ? 1 : -1) * tile * 0.58, p, dipIn * 0.95);
        });
      } else if (heroId === 'berserker' && isUlt) {
        // Expanding basalt-amber earthquake shockwave rings (ground plane feel, NOT flame circles!)
        upperPts.forEach((pt, idx) => {
          const lp = clamp((t / 1000 - idx * stepSec) / (dur / 1000 * 0.72));
          if (lp <= 0) return;
          const lf = lp < 0.16 ? lp / 0.16 : 1 - easeInCubic((lp - 0.16) / 0.84);
          ctx.save(); ctx.globalAlpha = lf * 0.88;
          ctx.strokeStyle = '#78350f'; ctx.lineWidth = 4.6;
          ctx.beginPath(); ctx.ellipse(pt.x, pt.y, tile * (0.42 + easeOutCubic(lp) * 0.98), tile * (0.28 + easeOutCubic(lp) * 0.62), 0, 0, Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.ellipse(pt.x, pt.y, tile * (0.38 + easeOutCubic(lp) * 0.90), tile * (0.24 + easeOutCubic(lp) * 0.56), 0, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        });
      }

      const dampRock = Math.pow(0.89, dt * 60);
      const dampEmber = Math.pow(0.95, dt * 60);
      for (let i = parts.length - 1; i >= 0; i--) {
        const pt = parts[i];
        pt.age += dt;
        if (pt.age >= pt.life) { parts.splice(i, 1); continue; }
        const d = pt.heavy ? dampRock : dampEmber;
        pt.vx *= d; pt.vy *= d;
        pt.vy += (pt.heavy ? tile * 5.4 : -tile * 1.9) * dt;
        pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.rot += pt.vrot * dt;
        const a = 1 - pt.age / pt.life;
        ctx.save(); ctx.globalAlpha = a * 0.94;
        ctx.translate(pt.x, pt.y); ctx.rotate(pt.rot);
        ctx.fillStyle = pt.heavy ? (heroId === 'berserker' && isUlt ? '#57534e' : '#f8fafc') : CFG.accent;
        if (pt.heavy) ctx.fillRect(-pt.sz * 0.5, -pt.sz * 0.5, pt.sz, pt.sz * 0.65);
        else { ctx.beginPath(); ctx.arc(0, 0, pt.sz * 0.68, 0, Math.PI * 2); ctx.fill(); }
        ctx.restore();
      }

      if (t >= dur) {
        fullCleanup();
        return;
      }
      ses.setRaf(requestAnimationFrame(loop));
    }
    ses.setRaf(requestAnimationFrame(loop));
  }


  // ==================== WAVE 2 TRUE-ALPHA SPRITE VFX (HEALER, CULTIVATOR, VENOM, ORACLE) ====================
  function playWave2SpriteSkill(heroId, isUlt, ctxObj) {
    const { containerEl, w, h, p1, p2, targets, allies, rawP1, rawTargets, rawAllies, rows, cols, isFlipped, onImpact, onDone } = ctxObj;
    const tile = p1.tile || Math.min(w / cols, h / rows);
    const dur = isUlt ? 1420 : 940;
    const impactAt = isUlt ? 380 : 280;

    const CFG = {
      healer: {
        ground: 'healer/lotus_alpha.webp',
        upper: 'healer/stream_alpha.webp',
        dip: isUlt ? 'rgba(6,34,24,0.22)' : 'rgba(6,30,22,0.16)',
        accent: '#34d399',
        label: isUlt ? 'THÁNH TUYỀN PHỔ ĐỘ' : 'CAM LỘ HỒI XUÂN',
        shake: isUlt ? 2.0 : 1.2,
        glaze: 'grayscale(0.36) sepia(0.34) hue-rotate(112deg) saturate(1.85) brightness(1.16)',
      },
      cultivator: {
        ground: 'cultivator/seal_alpha.webp',
        upper: null,
        dip: isUlt ? 'rgba(6,28,40,0.26)' : 'rgba(6,24,34,0.20)',
        accent: '#22d3ee',
        label: isUlt ? 'HÔ PHONG HOÁN VŨ' : 'CẤM CHẾ ẤN',
        shake: isUlt ? 3.8 : 2.4,
        glaze: 'grayscale(0.72) sepia(0.35) hue-rotate(158deg) saturate(1.9) brightness(1.10)',
      },
      venom: {
        ground: 'venom/pool_alpha.webp',
        upper: null,
        dip: isUlt ? 'rgba(10,30,8,0.28)' : 'rgba(10,26,8,0.22)',
        accent: '#a3e635',
        label: isUlt ? 'VẠN ĐỘC PHỆ TÂM' : 'CỔ ĐỘC TRÚNG ĐÍCH',
        shake: isUlt ? 3.8 : 2.4,
        glaze: 'grayscale(0.68) sepia(0.45) hue-rotate(60deg) saturate(2.25) brightness(1.04)',
      },
      oracle: {
        ground: 'oracle/bagua_alpha.webp',
        upper: 'oracle/vortex_alpha.webp',
        dip: isUlt ? 'rgba(18,14,34,0.26)' : 'rgba(22,18,10,0.20)',
        accent: '#fbbf24',
        label: isUlt ? 'HOÁN VỊ THIÊN CƠ' : 'KHÓA LỘ ẤN',
        shake: isUlt ? 3.8 : 2.2,
        glaze: 'grayscale(0.60) sepia(0.48) hue-rotate(18deg) saturate(1.85) brightness(1.12)',
      },
    }[heroId];

    const ses = makeSession(containerEl, onDone);
    const dip = ses.track(makeDiv(containerEl, 'vfx5-dip', 0));
    dip.style.background = CFG.dip;
    dip.style.opacity = '0';

    const clipHost = ses.track(makeDiv(containerEl, 'vfx5-clip-host', 34));
    clipHost.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:34;';

    const mainPts = (() => {
      if (heroId === 'healer' && isUlt) return allies.length ? allies.slice(0, 5) : [p1];
      if ((heroId === 'venom' || heroId === 'cultivator') && isUlt) return targets.length ? targets.slice(0, 3) : [p1];
      if (heroId === 'oracle' && isUlt) return [p1, p2 || targets[0] || { x: p1.x + tile * 2, y: p1.y }];
      return [p1];
    })();

    const groundImgs = mainPts.map((pt, idx) => {
      const img = ses.track(makeImg(containerEl, CFG.ground, 'vfx5-w2-ground', 1, false));
      const sz = tile * (isUlt ? 1.95 : 1.78);
      img.style.width = `${sz}px`; img.style.height = `${sz}px`;
      img.style.left = `${pt.x}px`; img.style.top = `${pt.y}px`;
      return { img, pt, idx };
    });

    const upperImgs = CFG.upper ? mainPts.map((pt, idx) => {
      const img = ses.track(makeImg(clipHost, CFG.upper, 'vfx5-w2-upper', 35, false));
      const sz = tile * (heroId === 'oracle' ? 1.88 : 1.72);
      img.style.width = `${sz}px`; img.style.height = `${sz}px`;
      img.style.left = `${pt.x}px`; img.style.top = `${pt.y}px`;
      return { img, pt, idx };
    }) : [];

    // Cultivator Ult golden power tile under strongest ally
    const allyBoostImg = (heroId === 'cultivator' && isUlt && allies[0])
      ? ses.track(makeImg(containerEl, 'cultivator/seal_alpha.webp', 'vfx5-w2-boost', 1, false))
      : null;
    if (allyBoostImg && allies[0]) {
      const sz = tile * 1.82;
      allyBoostImg.style.width = `${sz}px`; allyBoostImg.style.height = `${sz}px`;
      allyBoostImg.style.left = `${allies[0].x}px`; allyBoostImg.style.top = `${allies[0].y}px`;
      allyBoostImg.style.filter = 'sepia(0.55) hue-rotate(-18deg) saturate(1.75) brightness(1.18)';
    }

    const pCanv = makeCanvas(clipHost, w, h, 36);
    ses.track(pCanv.el);

    const lbl = ses.track(makeDiv(containerEl, 'vfx5-callout', 48, `<span>${CFG.label}</span>`));
    const isDemoBox = containerEl && containerEl.id === 'sdm-cinema-fx';
    lbl.style.left = `${(w * 0.5).toFixed(1)}px`;
    lbl.style.top = isDemoBox ? '-18px' : `${Math.max(24, Math.min(h * 0.14, 44)).toFixed(1)}px`;
    if (isDemoBox) lbl.style.fontSize = 'clamp(0.82rem, 2.2vw, 1.04rem)';
    lbl.style.textShadow = '0 2px 10px rgba(0,0,0,0.96), 0 0 14px rgba(0,0,0,0.85)';
    lbl.style.whiteSpace = 'nowrap';
    lbl.style.color = CFG.accent;
    lbl.style.opacity = '0';

    const glazeCells = [];
    const pushGlaze = (pt) => { if (pt) { const el = getCellEl(containerEl, pt.r, pt.c, rows, cols, isFlipped); if (el) glazeCells.push(el); } };
    if (heroId === 'healer' && isUlt) (rawAllies || []).slice(0, 5).forEach(pushGlaze);
    else if (rawTargets && rawTargets.length) rawTargets.slice(0, 3).forEach(pushGlaze);
    else pushGlaze(rawP1);

    const origCleanup = ses.cleanup;
    const fullCleanup = () => {
      glazeCells.forEach((el) => { el.style.filter = ''; });
      origCleanup();
    };

    const parts = [];
    const spawnBurst = (pt, count) => {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const heavy = heroId === 'venom' ? false : (i % 2 === 0);
        const spd = tile * (heavy ? (1.8 + Math.random() * 2.4) : (1.1 + Math.random() * 2.1));
        parts.push({
          x: pt.x + Math.cos(a) * tile * 0.38,
          y: pt.y + Math.sin(a) * tile * 0.38,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - tile * (heavy ? 1.2 : 1.9),
          sz: tile * (0.042 + Math.random() * 0.048),
          life: 0.48 + Math.random() * 0.42,
          age: 0,
          heavy,
          rot: Math.random() * 6.28,
          vrot: (Math.random() - 0.5) * 8,
        });
      }
    };

    const stepSec = Math.min(0.085, 0.24 / Math.max(1, mainPts.length));
    let t0 = performance.now();
    let last = t0;
    let hit = false;

    function loop(now) {
      if (ses.isClosed()) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      const t = now - t0;
      const p = clamp(t / dur);

      const dipIn = p < 0.14 ? easeOutCubic(p / 0.14) : (p > 0.78 ? 1 - easeInCubic((p - 0.78) / 0.22) : 1);
      dip.style.opacity = String(dipIn);

      if (!hit && t >= impactAt) {
        hit = true;
        onImpact?.();
        mainPts.forEach((pt) => spawnBurst(pt, isUlt ? 10 : 8));
        glazeCells.forEach((el) => { el.style.filter = CFG.glaze; });
      }

      groundImgs.forEach((g) => {
        const gp = clamp((t / 1000 - g.idx * stepSec * 0.7) / (dur / 1000 * 0.85));
        const gf = gp < 0.16 ? easeOutCubic(gp / 0.16) : (gp > 0.76 ? 1 - easeInCubic((gp - 0.76) / 0.24) : 1);
        const rot = (g.idx % 2 ? -1 : 1) * gp * (heroId === 'venom' ? 18 : 42);
        const sc = 0.55 + 0.52 * easeOutQuint(clamp(gp * 2.2));
        g.img.style.opacity = String(clamp(gf * 0.94));
        g.img.style.transform = `translate(-50%,-50%) scale(${sc.toFixed(3)}) rotate(${rot.toFixed(1)}deg)`;
      });

      upperImgs.forEach((u) => {
        const lp = clamp((t / 1000 - u.idx * stepSec * 0.7) / (dur / 1000 * 0.8));
        const lf = lp < 0.16 ? easeOutCubic(lp / 0.16) : (lp > 0.74 ? 1 - easeInCubic((lp - 0.74) / 0.26) : 1);
        const rot = (u.idx % 2 ? 1 : -1) * lp * 96;
        const sc = 0.62 + 0.48 * easeOutQuint(clamp(lp * 2.1));
        u.img.style.opacity = String(clamp(lf * (heroId === 'healer' ? 0.54 : 0.90)));
        u.img.style.transform = `translate(-50%,-50%) scale(${sc.toFixed(3)}) rotate(${rot.toFixed(1)}deg)`;
      });

      if (allyBoostImg) {
        allyBoostImg.style.opacity = String(clamp(dipIn * 0.92));
        allyBoostImg.style.transform = `translate(-50%,-50%) scale(${(0.6 + 0.45 * easeOutQuint(clamp(p * 2))).toFixed(3)}) rotate(${(p * 54).toFixed(1)}deg)`;
      }

      const lp = clamp((t - 80) / 760);
      lbl.style.opacity = String(lp < 0.18 ? lp / 0.18 : (lp > 0.78 ? (1 - lp) / 0.22 : 1));
      lbl.style.transform = `translate(-50%,-50%) translateY(${-easeOutCubic(lp) * 14}px) scale(${0.86 + 0.16 * easeOutQuint(clamp(lp * 2.5))})`;

      if (ses.shakeHost && hit && t < impactAt + 220) {
        const sp = 1 - (t - impactAt) / 220;
        const mag = CFG.shake * sp;
        ses.shakeHost.style.transform = `translate(${(Math.random() - 0.5) * mag * 2}px, ${(Math.random() - 0.5) * mag * 1.4}px)`;
      } else if (ses.shakeHost) {
        ses.shakeHost.style.transform = '';
      }

      const ctx = pCanv.ctx;
      ctx.clearRect(0, 0, w, h);

      // Hero-specific crisp secondary ribbons / talismans / venom coils
      if (heroId === 'oracle' && isUlt && mainPts.length >= 2) {
        [[mainPts[0], mainPts[1], '#fde047'], [mainPts[1], mainPts[0], '#818cf8']].forEach(([a, b, col]) => {
          const dx = b.x - a.x, dy = b.y - a.y, ln = Math.max(1, Math.hypot(dx, dy));
          const cx = (a.x + b.x) * 0.5 + (-dy / ln) * (-tile * 0.72);
          const cy = (a.y + b.y) * 0.5 + (dx / ln) * (-tile * 0.72);
          ctx.save(); ctx.globalAlpha = dipIn * 0.94;
          ctx.strokeStyle = col; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
          ctx.setLineDash([10, 7]); ctx.lineDashOffset = -(t * 0.09);
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(cx, cy, b.x, b.y); ctx.stroke();
          // Bright leading star orb flowing along swap arc
          const u = clamp(p * 1.45) % 1;
          const m = 1 - u;
          const ox = m * m * a.x + 2 * m * u * cx + u * u * b.x;
          const oy = m * m * a.y + 2 * m * u * cy + u * u * b.y;
          ctx.setLineDash([]); ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(ox, oy, 4.8, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = col; ctx.lineWidth = 2.2; ctx.stroke();
          ctx.restore();
        });
      } else if (heroId === 'cultivator') {
        mainPts.forEach((pt) => {
          ctx.save(); ctx.globalAlpha = dipIn * 0.92;
          for (let i = 0; i < 4; i++) {
            const a = i * Math.PI * 0.5 + (1 - easeOutCubic(clamp(p * 2.2))) * 1.4;
            const r = lerp(tile * 0.85, tile * 0.42, easeOutCubic(clamp(p * 2.3)));
            ctx.save();
            ctx.translate(pt.x + Math.cos(a) * r, pt.y + Math.sin(a) * r);
            ctx.rotate(a + Math.PI * 0.5);
            ctx.fillStyle = '#fef08a'; ctx.strokeStyle = '#0891b2'; ctx.lineWidth = 1.6;
            ctx.fillRect(-tile * 0.08, -tile * 0.16, tile * 0.16, tile * 0.32);
            ctx.strokeRect(-tile * 0.08, -tile * 0.16, tile * 0.16, tile * 0.32);
            ctx.restore();
          }
          ctx.restore();
        });
      } else if (heroId === 'venom') {
        mainPts.forEach((pt, idx) => {
          ctx.save(); ctx.globalAlpha = dipIn * 0.90; ctx.lineCap = 'round';
          let px = 0, py = 0;
          for (let s = 0; s < 14; s++) {
            const frac = s / 13;
            const ang = frac * Math.PI * 3.2 + t * 0.008 + idx;
            const rr = tile * (0.58 * (1 - frac * 0.42));
            const sx = pt.x + Math.cos(ang) * rr;
            const sy = pt.y + Math.sin(ang) * rr * 0.65 - frac * tile * 0.28;
            if (s > 0) {
              ctx.strokeStyle = s < 5 ? '#bef264' : '#84cc16';
              ctx.lineWidth = Math.max(1.2, (1 - frac * 0.72) * 5.2);
              ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(sx, sy); ctx.stroke();
            }
            px = sx; py = sy;
          }
          ctx.restore();
        });
      }

      const dampRock = Math.pow(0.89, dt * 60);
      const dampEmber = Math.pow(0.95, dt * 60);
      for (let i = parts.length - 1; i >= 0; i--) {
        const pt = parts[i];
        pt.age += dt;
        if (pt.age >= pt.life) { parts.splice(i, 1); continue; }
        const d = pt.heavy ? dampRock : dampEmber;
        pt.vx *= d; pt.vy *= d;
        pt.vy += (pt.heavy ? tile * 5.2 : -tile * 1.9) * dt;
        pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.rot += pt.vrot * dt;
        const a = 1 - pt.age / pt.life;
        ctx.save(); ctx.globalAlpha = a * 0.94;
        ctx.translate(pt.x, pt.y); ctx.rotate(pt.rot);
        ctx.fillStyle = pt.heavy ? '#f8fafc' : CFG.accent;
        if (pt.heavy) ctx.fillRect(-pt.sz * 0.5, -pt.sz * 0.5, pt.sz, pt.sz * 0.65);
        else { ctx.beginPath(); ctx.arc(0, 0, pt.sz * 0.68, 0, Math.PI * 2); ctx.fill(); }
        ctx.restore();
      }

      if (t >= dur) {
        fullCleanup();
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
    const targets = (opts.targets || []).map(toPx).filter(Boolean);
    const ctxObj = {
      containerEl, w, h, rows, cols, isFlipped,
      rawP1: opts.p1 || null,
      rawTargets: opts.targets || [],
      rawAllies: opts.allies || [],
      p1, p2, allies, targets,
      missed: Boolean(opts.missed),
      onImpact: opts.onImpact,
      onDone: opts.onDone,
    };

    if (containerEl.id === 'sdm-cinema-fx') {
      containerEl.innerHTML = '';
    }

    if (key === 'lubu:skill1') playLuBuSkill(ctxObj, false);
    else if (key === 'lubu:ult') playLuBuSkill(ctxObj, true);
    else if (key === 'dragonlord:ult') playDragonlordUlt(ctxObj);
    else if (key === 'wukong:skill1') playWukongSkill1(ctxObj);
    else if (key === 'shadow:ult') playShadowUlt(ctxObj);
    else if (key === 'thunderlord:skill1') playThunderlordSkill(ctxObj, false);
    else if (key === 'thunderlord:ult') playThunderlordSkill(ctxObj, true);
    else if (key === 'archmage:skill1') playArchmageSkill(ctxObj, false);
    else if (key === 'archmage:ult') playArchmageSkill(ctxObj, true);
    else if (key === 'wuchang:skill1') playWuchangSkill(ctxObj, false);
    else if (key === 'wuchang:ult') playWuchangSkill(ctxObj, true);
    else if (key === 'frostqueen:skill1') playFrostqueenSkill(ctxObj, false);
    else if (key === 'frostqueen:ult') playFrostqueenSkill(ctxObj, true);
    else if (key === 'ronin:skill1') playRoninSkill(ctxObj, false);
    else if (key === 'ronin:ult') playRoninSkill(ctxObj, true);
    else if (key === 'empress:skill1') playEmpressSkill(ctxObj, false);
    else if (key === 'empress:ult') playEmpressSkill(ctxObj, true);
    else if (key === 'vampire:skill1') playWave1SpriteSkill('vampire', false, ctxObj);
    else if (key === 'vampire:ult') playWave1SpriteSkill('vampire', true, ctxObj);
    else if (key === 'berserker:skill1') playWave1SpriteSkill('berserker', false, ctxObj);
    else if (key === 'berserker:ult') playWave1SpriteSkill('berserker', true, ctxObj);
    else if (key === 'valkyrie:skill1') playWave1SpriteSkill('valkyrie', false, ctxObj);
    else if (key === 'valkyrie:ult') playWave1SpriteSkill('valkyrie', true, ctxObj);
    else if (key === 'paladin:skill1') playWave1SpriteSkill('paladin', false, ctxObj);
    else if (key === 'paladin:ult') playWave1SpriteSkill('paladin', true, ctxObj);
    else if (key === 'healer:skill1') playWave2SpriteSkill('healer', false, ctxObj);
    else if (key === 'healer:ult') playWave2SpriteSkill('healer', true, ctxObj);
    else if (key === 'cultivator:skill1') playWave2SpriteSkill('cultivator', false, ctxObj);
    else if (key === 'cultivator:ult') playWave2SpriteSkill('cultivator', true, ctxObj);
    else if (key === 'venom:skill1') playWave2SpriteSkill('venom', false, ctxObj);
    else if (key === 'venom:ult') playWave2SpriteSkill('venom', true, ctxObj);
    else if (key === 'oracle:skill1') playWave2SpriteSkill('oracle', false, ctxObj);
    else if (key === 'oracle:ult') playWave2SpriteSkill('oracle', true, ctxObj);
    else if (PROC_CONFIG[key]) playProceduralSkill(key, ctxObj);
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
