// ==================== ĐÔNG TÂY ĐỐI QUYẾT v17.0.0: 40-SKILL CINEMA CANVAS 2D VFX ENGINE ====================
// - 100% procedural Retina (DPR) Canvas 2D — zero dirty PNG cutouts, zero old pre-pack leftovers!
// - Pixel-exact DOM cell anchoring via getBoundingClientRect() (works on 9x10 Hybrid w/ river gap, 8x8 Chess,
//   9x10 Xiangqi, flipped/unflipped, mobile/desktop, AND 5x3 Codex demo board!).
// - Synchronized onImpact() callback so board pieces move/swap/transform/die RIGHT AT the visual hit frame!
(() => {
  'use strict';

  const easeOutExpo = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
  const easeOutBack = (t) => {
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  };
  const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const sub = (t, a, b) => clamp01((t - a) / (b - a));
  const lerp = (a, b, t) => a + (b - a) * t;

  // ==================== PIXEL-EXACT DOM CELL MEASUREMENT ====================
  function getOverlayBox(containerEl) {
    const rect = containerEl.getBoundingClientRect();
    return { rect, w: Math.max(120, rect.width), h: Math.max(120, rect.height) };
  }

  function findBoardElement(containerEl) {
    if (!containerEl) return document.getElementById('board');
    if (containerEl.id === 'sdm-cinema-fx') return document.getElementById('sdm-board');
    return document.getElementById('board');
  }

  function getCellMetrics(containerEl, r, c, rows, cols, isFlipped) {
    const { rect: cRect, w, h } = getOverlayBox(containerEl);
    const boardEl = findBoardElement(containerEl);
    const vr = isFlipped ? (rows - 1 - r) : r;
    const vc = isFlipped ? (cols - 1 - c) : c;
    if (boardEl && boardEl.children && vr >= 0 && vr < rows && vc >= 0 && vc < cols) {
      const cell = boardEl.children[vr * cols + vc];
      if (cell) {
        const bRect = cell.getBoundingClientRect();
        if (bRect.width > 4 && bRect.height > 4) {
          return {
            x: bRect.left - cRect.left + bRect.width * 0.5,
            y: bRect.top - cRect.top + bRect.height * 0.5,
            tile: Math.min(bRect.width, bRect.height),
          };
        }
      }
    }
    // Safe fallback if DOM not visible
    const tile = Math.min(w / cols, h / rows);
    return { x: ((vc + 0.5) / cols) * w, y: ((vr + 0.5) / rows) * h, tile };
  }

  function getRiverCenter(containerEl, rows, cols) {
    const { rect: cRect, w, h } = getOverlayBox(containerEl);
    const riverEl = containerEl.id === 'sdm-cinema-fx' ? null : document.getElementById('river-hud');
    if (riverEl) {
      const rr = riverEl.getBoundingClientRect();
      if (rr.width > 10) {
        return { x: rr.left - cRect.left + rr.width * 0.5, y: rr.top - cRect.top + rr.height * 0.5, tile: Math.min(w / cols, h / rows) };
      }
    }
    return { x: w * 0.5, y: h * 0.5, tile: Math.min(w / cols, h / rows) };
  }

  // ==================== MICRO-SHAKE ====================
  function microShake(containerEl, strong = false) {
    const host = containerEl?.closest('.board-wrap, .sdm-stage');
    if (!host) return;
    const cls = strong ? 'vfx40-shake-heavy' : 'vfx40-shake-light';
    host.classList.remove('vfx40-shake-light', 'vfx40-shake-heavy');
    void host.offsetWidth;
    host.classList.add(cls);
    setTimeout(() => host.classList.remove(cls), strong ? 280 : 200);
  }

  // ==================== PRIMITIVE PAINTERLY HELPERS ====================
  function glowCircle(ctx, x, y, r, inner, outer, alpha = 1) {
    if (r <= 1 || alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, inner);
    g.addColorStop(1, outer);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function strokeRing(ctx, x, y, r, color, width, alpha = 1, dash = null, rot = 0) {
    if (r <= 1 || alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawStar(ctx, x, y, r, points, color, alpha = 1, rot = 0) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const ang = (i * Math.PI) / points;
      const rad = i % 2 === 0 ? r : r * 0.36;
      const px = Math.cos(ang) * rad;
      const py = Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function quadPt(x1, y1, cx, cy, x2, y2, t) {
    const mt = 1 - t;
    return {
      x: mt * mt * x1 + 2 * mt * t * cx + t * t * x2,
      y: mt * mt * y1 + 2 * mt * t * cy + t * t * y2,
    };
  }

  function drawQuadBeam(ctx, x1, y1, x2, y2, bend, progress, colorOuter, colorCore, width, alpha = 1) {
    if (progress <= 0.01 || alpha <= 0.01) return { cx: x1, cy: y1 };
    const mx = (x1 + x2) * 0.5;
    const my = (y1 + y2) * 0.5;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const cx = mx - (dy / len) * bend;
    const cy = my + (dx / len) * bend;
    const steps = 28;
    const maxI = Math.max(1, Math.floor(steps * progress));

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalCompositeOperation = 'lighter';

    ctx.beginPath();
    for (let i = 0; i <= maxI; i++) {
      const p = quadPt(x1, y1, cx, cy, x2, y2, i / steps);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.strokeStyle = colorOuter;
    ctx.lineWidth = width;
    ctx.stroke();

    ctx.strokeStyle = colorCore;
    ctx.lineWidth = Math.max(1.5, width * 0.34);
    ctx.stroke();
    ctx.restore();
    return { cx, cy };
  }

  function drawLightning(ctx, x1, y1, x2, y2, seed, colorGlow, colorCore, width, alpha = 1) {
    if (alpha <= 0.01) return;
    const segs = 11;
    const pts = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const jitter = (i === 0 || i === segs) ? 0 : Math.sin(i * 12.9 + seed * 7.1) * 18 + Math.cos(i * 4.3 + seed * 13.3) * 10;
      pts.push({ x: lerp(x1, x2, t) + jitter, y: lerp(y1, y2, t) });
    }
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalCompositeOperation = 'lighter';
    const trace = (list) => {
      ctx.beginPath();
      list.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    };
    trace(pts);
    ctx.strokeStyle = colorGlow;
    ctx.lineWidth = width * 2.4;
    ctx.stroke();
    ctx.strokeStyle = colorGlow;
    ctx.lineWidth = width * 1.25;
    ctx.stroke();
    ctx.strokeStyle = colorCore;
    ctx.lineWidth = Math.max(1.5, width * 0.45);
    ctx.stroke();

    // Forked side branches
    [3, 6, 8].forEach((idx, bi) => {
      const b = pts[idx];
      if (!b) return;
      const dir = bi % 2 === 0 ? 1 : -1;
      const branch = [
        b,
        { x: b.x + dir * (22 + Math.sin(seed + bi) * 8), y: b.y + 18 },
        { x: b.x + dir * (40 + Math.cos(seed + bi * 2) * 10), y: b.y + 36 },
      ];
      trace(branch);
      ctx.strokeStyle = colorGlow;
      ctx.lineWidth = width * 0.55;
      ctx.stroke();
      ctx.strokeStyle = colorCore;
      ctx.lineWidth = Math.max(1, width * 0.22);
      ctx.stroke();
    });
    ctx.restore();
  }

  function drawCracks(ctx, x, y, r, progress, glowColor, coreColor, alpha = 1) {
    if (progress <= 0.01 || alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineCap = 'round';
    const branches = 7;
    for (let i = 0; i < branches; i++) {
      const ang = (i * Math.PI * 2) / branches + Math.sin(i * 4.1) * 0.22;
      const segs = [
        { d: 0.15, a: ang },
        { d: 0.52, a: ang + Math.sin(i * 2.7) * 0.24 },
        { d: 0.85, a: ang - Math.cos(i * 3.3) * 0.28 },
        { d: 1.05, a: ang + Math.sin(i * 5.1) * 0.2 },
      ];
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let s = 0; s < segs.length; s++) {
        const len = r * segs[s].d * progress;
        ctx.lineTo(x + Math.cos(segs[s].a) * len, y + Math.sin(segs[s].a) * len);
      }
      ctx.strokeStyle = glowColor;
      ctx.lineWidth = Math.max(2.5, r * 0.085);
      ctx.stroke();
      ctx.strokeStyle = coreColor;
      ctx.lineWidth = Math.max(1, r * 0.032);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawFloatingLabel(ctx, x, y, text, colorBg, colorBorder, alpha = 1, scale = 1, tile = 48) {
    if (!text || alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    const fs = Math.max(12, Math.min(20, Math.round(tile * 0.3)));
    ctx.font = `900 ${fs}px system-ui, -apple-system, "Segoe UI", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = Math.max(3.5, fs * 0.26);
    ctx.strokeStyle = 'rgba(10, 8, 18, 0.92)';
    ctx.strokeText(text, 0, 0);
    const g = ctx.createLinearGradient(0, -fs * 0.6, 0, fs * 0.6);
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(0.35, colorBorder);
    g.addColorStop(1, colorBg);
    ctx.fillStyle = g;
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }

  function drawLotus(ctx, x, y, r, rot, petals, colorOuter, colorInner, alpha = 1) {
    if (r <= 1 || alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rot);
    for (let i = 0; i < petals; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI * 2) / petals);
      const g = ctx.createLinearGradient(0, 0, 0, -r);
      g.addColorStop(0, colorInner);
      g.addColorStop(1, colorOuter);
      ctx.fillStyle = g;
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(r * 0.32, -r * 0.45, 0, -r);
      ctx.quadraticCurveTo(-r * 0.32, -r * 0.45, 0, 0);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawSnowflake(ctx, x, y, r, rot, color, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(1.5, r * 0.08);
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -r);
      ctx.moveTo(0, -r * 0.56);
      ctx.lineTo(-r * 0.24, -r * 0.78);
      ctx.moveTo(0, -r * 0.56);
      ctx.lineTo(r * 0.24, -r * 0.78);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawIcePrism(ctx, x, y, r, alpha = 1) {
    if (r <= 1 || alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    const pts = [];
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4 - Math.PI / 8;
      const rad = i % 2 === 0 ? r : r * 0.92;
      pts.push({ x: Math.cos(ang) * rad, y: Math.sin(ang) * rad });
    }
    const g = ctx.createLinearGradient(-r, -r, r, r);
    g.addColorStop(0, 'rgba(240,249,255,0.72)');
    g.addColorStop(0.5, 'rgba(128,222,234,0.32)');
    g.addColorStop(1, 'rgba(2,136,209,0.58)');
    ctx.fillStyle = g;
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#E0F7FA';
    ctx.lineWidth = Math.max(2, r * 0.08);
    ctx.stroke();
    // Inner crystal facet
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x * 0.68, p.y * 0.68) : ctx.lineTo(p.x * 0.68, p.y * 0.68)));
    ctx.closePath();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    // Glint highlight
    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    ctx.beginPath();
    ctx.moveTo(-r * 0.52, -r * 0.56);
    ctx.lineTo(-r * 0.12, -r * 0.72);
    ctx.lineTo(-r * 0.36, -r * 0.25);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawBagua(ctx, x, y, r, rot, colorGold, colorCyan, alpha = 1) {
    if (r <= 1 || alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rot);
    strokeRing(ctx, 0, 0, r, colorGold, Math.max(2.2, r * 0.07), 1);
    strokeRing(ctx, 0, 0, r * 0.76, colorCyan, Math.max(1.5, r * 0.04), 0.9, [8, 5]);
    // 8 trigrams bars around ring
    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 4);
      ctx.fillStyle = colorGold;
      ctx.fillRect(-r * 0.18, -r * 0.92, r * 0.36, r * 0.05);
      if (i % 2 === 0) {
        ctx.fillRect(-r * 0.18, -r * 0.84, r * 0.36, r * 0.04);
      } else {
        ctx.fillRect(-r * 0.18, -r * 0.84, r * 0.14, r * 0.04);
        ctx.fillRect(r * 0.04, -r * 0.84, r * 0.14, r * 0.04);
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function drawRomanClock(ctx, x, y, r, progress, alpha = 1) {
    if (r <= 1 || alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    glowCircle(ctx, 0, 0, r * 1.25, 'rgba(64,196,255,0.3)', 'rgba(64,196,255,0)');
    strokeRing(ctx, 0, 0, r, '#FFE082', Math.max(3, r * 0.04), 0.95);
    strokeRing(ctx, 0, 0, r * 0.68, '#80D8FF', Math.max(1.5, r * 0.02), 0.85, [10, 6]);
    const romans = ['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
    ctx.fillStyle = '#FFF8E1';
    ctx.font = `800 ${Math.max(9, Math.round(r * 0.14))}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < 12; i++) {
      const ang = (i * 30 - 90) * (Math.PI / 180);
      ctx.fillText(romans[i], Math.cos(ang) * r * 0.84, Math.sin(ang) * r * 0.84);
    }
    // 3 meshing gears
    const gear = (gx, gy, gr, spin, col) => {
      ctx.save();
      ctx.translate(gx, gy);
      ctx.rotate(spin);
      strokeRing(ctx, 0, 0, gr, col, Math.max(1.6, gr * 0.18), 0.82, [gr * 0.38, gr * 0.22]);
      strokeRing(ctx, 0, 0, gr * 0.52, col, 1.5, 0.82);
      ctx.restore();
    };
    gear(0, 0, r * 0.24, -progress * Math.PI * 2, '#FFD54F');
    gear(r * 0.3, -r * 0.22, r * 0.16, progress * Math.PI * 2.8, '#80D8FF');
    gear(-r * 0.28, r * 0.24, r * 0.17, progress * Math.PI * 2.5, '#FFE082');
    // Clock hands turning BACKWARD!
    const minAng = -Math.PI * 0.5 - progress * Math.PI * 2.2;
    const hrAng = -Math.PI * 0.2 - progress * Math.PI * 0.6;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(2.5, r * 0.036);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(minAng) * r * 0.62, Math.sin(minAng) * r * 0.62);
    ctx.stroke();
    ctx.strokeStyle = '#FFD54F';
    ctx.lineWidth = Math.max(3, r * 0.042);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(hrAng) * r * 0.42, Math.sin(hrAng) * r * 0.42);
    ctx.stroke();
    // 2 outer curved rewind arrows
    ctx.save();
    ctx.rotate(-progress * Math.PI * 1.1);
    ctx.strokeStyle = '#FFE082';
    ctx.lineWidth = Math.max(3, r * 0.042);
    [0, Math.PI].forEach((offset) => {
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.12, offset - 0.85, offset + 0.85);
      ctx.stroke();
      const ea = offset - 0.85;
      const ex = Math.cos(ea) * r * 1.12;
      const ey = Math.sin(ea) * r * 1.12;
      ctx.fillStyle = '#FFE082';
      ctx.beginPath();
      ctx.arc(ex, ey, Math.max(4, r * 0.055), 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
    ctx.restore();
  }

  function drawChainLine(ctx, x1, y1, x2, y2, colorFill, colorRim, linkSize, alpha = 1) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const ang = Math.atan2(dy, dx);
    const step = linkSize * 1.15;
    const count = Math.max(2, Math.floor(len / step));
    ctx.save();
    ctx.globalAlpha = alpha;
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const lx = lerp(x1, x2, t);
      const ly = lerp(y1, y2, t);
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(ang);
      ctx.strokeStyle = colorRim;
      ctx.lineWidth = Math.max(2, linkSize * 0.42);
      ctx.beginPath();
      ctx.ellipse(0, 0, linkSize * 0.68, i % 2 === 0 ? linkSize * 0.36 : linkSize * 0.16, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = colorFill;
      ctx.lineWidth = Math.max(1.2, linkSize * 0.2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawFeather(ctx, x, y, len, rot, color, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -len * 0.5);
    ctx.quadraticCurveTo(len * 0.24, 0, 0, len * 0.5);
    ctx.quadraticCurveTo(-len * 0.24, 0, 0, -len * 0.5);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(0, -len * 0.48);
    ctx.lineTo(0, len * 0.48);
    ctx.stroke();
    ctx.restore();
  }

  // Particle system helper
  function makeSparks(x, y, count, colors, speedMin, speedMax, sizeMin, sizeMax, gravity = 0) {
    const arr = [];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = speedMin + Math.random() * (speedMax - speedMin);
      arr.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        g: gravity,
        s: sizeMin + Math.random() * (sizeMax - sizeMin),
        c: colors[i % colors.length],
        life: 0.45 + Math.random() * 0.55,
      });
    }
    return arr;
  }

  function drawSparks(ctx, parts, t) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      const lt = clamp01(t / p.life);
      if (lt >= 1) continue;
      const px = p.x + p.vx * lt * 60;
      const py = p.y + p.vy * lt * 60 + 0.5 * p.g * lt * lt * 60;
      const a = 1 - lt;
      const r = p.s * (1 - lt * 0.55);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.c;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(px, py, r * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // ==================== ALL 40 BESPOKE SKILL RENDERERS ====================
  // Each returns { dur, impactAt, setup(ctxData), draw(ctx, t, st) }
  const FX = {
    // 01. LỮ BỐ
    'lubu:skill1': {
      dur: 980, impactAt: 0.46,
      setup: (d) => ({ sp: makeSparks(d.p1.x, d.p1.y, 18, ['#FFD54F', '#FF8F00', '#E53935'], 0.8, 2.5, 2, 4.5, 0) }),
      draw: (ctx, t, d, st) => {
        const { x, y, tile } = d.p1;
        const dirY = d.movingUp ? -1 : 1;
        const inT = easeOutExpo(sub(t, 0, 0.25));
        const flash = t >= 0.22 && t <= 0.52 ? Math.sin(sub(t, 0.22, 0.52) * Math.PI) : 0;
        const fade = 1 - sub(t, 0.78, 1);
        const sc = lerp(1.65, 1.0, inT);
        glowCircle(ctx, x, y, tile * 0.95, `rgba(255,213,79,${0.48 * (0.5 + flash * 0.5) * fade})`, 'rgba(229,57,53,0)');
        // Two curved halberd blades spinning into the piece rim
        [-1, 1].forEach((s) => {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(lerp(s * 0.75, 0, inT) + t * 0.35);
          ctx.scale(sc, sc);
          ctx.globalAlpha = inT * fade;
          ctx.strokeStyle = '#E53935';
          ctx.lineWidth = tile * 0.12;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(0, 0, tile * 0.54, s > 0 ? -0.9 : Math.PI - 0.9, s > 0 ? 0.55 : Math.PI + 0.55);
          ctx.stroke();
          ctx.strokeStyle = '#FFD54F';
          ctx.lineWidth = tile * 0.05;
          ctx.stroke();
          // Crescent halberd tip
          ctx.fillStyle = '#FFD54F';
          ctx.beginPath();
          ctx.moveTo(s * tile * 0.44, -s * tile * 0.34);
          ctx.quadraticCurveTo(s * tile * 0.85, -s * tile * 0.44, s * tile * 0.62, -s * tile * 0.72);
          ctx.quadraticCurveTo(s * tile * 0.54, -s * tile * 0.48, s * tile * 0.38, -s * tile * 0.44);
          ctx.fill();
          ctx.restore();
        });
        if (t > 0.22) drawSparks(ctx, st.sp, sub(t, 0.22, 0.85));
        // Sliding forward arrow strictly synced to piece forward direction!
        if (t > 0.4) {
          const at = sub(t, 0.4, 0.92);
          const ay = y + dirY * lerp(tile * 0.35, tile * 1.15, easeOutExpo(at));
          ctx.save();
          ctx.globalAlpha = (0.55 + 0.45 * Math.sin(at * Math.PI * 3)) * fade;
          const g = ctx.createLinearGradient(x, y, x, ay);
          g.addColorStop(0, 'rgba(229,57,53,0)');
          g.addColorStop(1, '#FFD54F');
          ctx.strokeStyle = g;
          ctx.lineWidth = tile * 0.14;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(x, y + dirY * tile * 0.28);
          ctx.lineTo(x, ay - dirY * tile * 0.18);
          ctx.stroke();
          ctx.fillStyle = '#FFD54F';
          ctx.beginPath();
          ctx.moveTo(x, ay + dirY * tile * 0.14);
          ctx.lineTo(x - tile * 0.22, ay - dirY * tile * 0.2);
          ctx.lineTo(x + tile * 0.22, ay - dirY * tile * 0.2);
          ctx.closePath();
          ctx.fill();
          strokeRing(ctx, x, ay + dirY * tile * 0.08, tile * 0.28, '#FFD54F', 2.4, 0.85, [7, 5], at * 3);
          ctx.restore();
        }
        drawFloatingLabel(ctx, x, y - tile * 0.72, 'CHIẾN HỒN', '#E53935', '#FFD54F', fade, easeOutBack(sub(t, 0.2, 0.48)), tile);
      },
    },

    'lubu:ult': {
      dur: 1450, impactAt: 0.52, shake: 1,
      setup: (d) => ({ sp: makeSparks(d.w * 0.5, d.h * 0.5, 32, ['#FFC107', '#E53935', '#FFF8E1'], 1.2, 4.0, 2, 5, 0) }),
      draw: (ctx, t, d, st) => {
        const fade = 1 - sub(t, 0.78, 1);
        ctx.save();
        ctx.fillStyle = `rgba(28,6,6,${0.26 * Math.sin(t * Math.PI)})`;
        ctx.fillRect(0, 0, d.w, d.h);
        ctx.restore();
        const allies = d.allies.length ? d.allies.slice(0, 8) : [d.p1];
        // Glowing golden-red infinity ribbon linking all allies
        const linkT = sub(t, 0.12, 0.55);
        if (allies.length >= 2) {
          for (let i = 0; i < allies.length - 1; i++) {
            const pA = allies[i], pB = allies[i + 1];
            drawQuadBeam(ctx, pA.x, pA.y, pB.x, pB.y, (i % 2 === 0 ? 1 : -1) * d.tile * 0.6, linkT, '#E53935', '#FFF8E1', d.tile * 0.14, fade * 0.9);
          }
        }
        allies.forEach((a) => {
          const rt = easeOutBack(sub(t, 0.2, 0.58));
          strokeRing(ctx, a.x, a.y, a.tile * 0.52 * rt, '#FFC107', 3.5, fade, null);
          strokeRing(ctx, a.x, a.y, a.tile * 0.64 * rt, '#E53935', 2.4, fade * 0.9, [10, 6], t * 3);
        });
        if (t > 0.45) drawSparks(ctx, st.sp, sub(t, 0.45, 0.95));
        const popT = easeOutBack(sub(t, 0.36, 0.68));
        if (popT > 0.01) {
          ctx.save();
          ctx.globalAlpha = fade;
          ctx.translate(d.w * 0.5, d.river.y);
          ctx.scale(popT, popT);
          const fs = Math.max(46, Math.round(d.tile * 1.45));
          ctx.font = `900 ${fs}px system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.lineWidth = 8;
          ctx.strokeStyle = '#7F1D1D';
          ctx.strokeText('×2', 0, 0);
          const g = ctx.createLinearGradient(0, -fs * 0.5, 0, fs * 0.5);
          g.addColorStop(0, '#FFF8E1');
          g.addColorStop(0.5, '#FFC107');
          g.addColorStop(1, '#E53935');
          ctx.fillStyle = g;
          ctx.fillText('×2', 0, 0);
          ctx.restore();
          drawFloatingLabel(ctx, d.w * 0.5, d.river.y + d.tile * 0.92, 'NHỊ LIÊN KÍCH', '#C62828', '#FFD54F', fade, popT, d.tile);
        }
      },
    },

    // 02. HẮC LONG ĐẾ VƯƠNG
    'dragonlord:skill1': {
      dur: 980, impactAt: 0.42, shake: 1,
      setup: (d) => ({ sp: makeSparks(d.p1.x, d.p1.y, 20, ['#CE93D8', '#8E24AA', '#FFD54F'], 0.9, 2.8, 2, 4.5, 0) }),
      draw: (ctx, t, d, st) => {
        const { x, y, tile } = d.p1;
        const dirY = d.movingUp ? -1 : 1; // push away toward enemy side
        const fade = 1 - sub(t, 0.78, 1);
        const wT = easeOutExpo(sub(t, 0.14, 0.6));
        glowCircle(ctx, x, y, tile * 1.15 * wT, `rgba(142,36,170,${0.55 * fade})`, 'rgba(18,10,30,0)');
        strokeRing(ctx, x, y, tile * 1.25 * wT, '#8E24AA', tile * 0.14, (1 - wT * 0.6) * fade, [14, 8], t * 3);
        strokeRing(ctx, x, y, tile * 0.85 * wT, '#CE93D8', tile * 0.06, fade);
        // Push chevron arrows pointing in EXACT push direction!
        for (let i = 0; i < 2; i++) {
          const ay = y + dirY * tile * (0.35 + i * 0.35 + wT * 0.38);
          ctx.save();
          ctx.globalAlpha = fade;
          ctx.strokeStyle = i === 0 ? '#CE93D8' : '#FFD54F';
          ctx.lineWidth = Math.max(3, tile * 0.09);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(x - tile * 0.34, ay - dirY * tile * 0.16);
          ctx.lineTo(x, ay + dirY * tile * 0.18);
          ctx.lineTo(x + tile * 0.34, ay - dirY * tile * 0.16);
          ctx.stroke();
          ctx.restore();
        }
        drawSparks(ctx, st.sp, sub(t, 0.2, 0.9));
        // Orbiting stun stars on target
        if (t > 0.42) {
          const targetY = y + dirY * tile * (d.p2 ? 1 : 0);
          for (let i = 0; i < 3; i++) {
            const ang = t * 8 + (i * Math.PI * 2) / 3;
            drawStar(ctx, x + Math.cos(ang) * tile * 0.42, targetY - tile * 0.46 + Math.sin(ang) * tile * 0.12, tile * 0.14, 5, '#FFD54F', fade, ang);
          }
        }
        drawFloatingLabel(ctx, x, y - tile * 0.78, 'LONG UY • CHOÁNG 1L', '#6A1B9A', '#CE93D8', fade, easeOutBack(sub(t, 0.22, 0.52)), tile);
      },
    },

    'dragonlord:ult': {
      dur: 1550, impactAt: 0.62, shake: 2,
      setup: (d) => ({ sp: makeSparks(d.p1.x, d.p1.y, 34, ['#D500F9', '#6A1B9A', '#FFD54F', '#FFFFFF'], 1.4, 4.4, 2, 5.5, 0) }),
      draw: (ctx, t, d, st) => {
        const { x, y, tile } = d.p1;
        const fade = 1 - sub(t, 0.82, 1);
        ctx.save();
        ctx.fillStyle = `rgba(11,7,20,${0.48 * Math.sin(t * Math.PI)})`;
        ctx.fillRect(0, 0, d.w, d.h);
        ctx.restore();
        // Abyssal swirling vortex under victim
        const bhT = easeOutExpo(sub(t, 0, 0.35));
        const collapse = 1 - sub(t, 0.58, 0.88) * 0.82;
        const br = tile * 1.38 * bhT * collapse;
        glowCircle(ctx, x, y, br * 1.2, 'rgba(11,7,20,0.92)', 'rgba(106,27,154,0)');
        strokeRing(ctx, x, y, br, '#D500F9', tile * 0.08, fade, [16, 10], -t * 7);
        strokeRing(ctx, x, y, br * 0.68, '#CE93D8', tile * 0.04, fade, [8, 6], t * 9);
        // Dark Dragon energy swooping down from upper corner onto exact target cell
        const sx = d.w * 0.12, sy = -d.tile * 0.6;
        const swT = easeOutExpo(sub(t, 0.12, 0.62));
        drawQuadBeam(ctx, sx, sy, x, y, -d.w * 0.22, swT, '#6A1B9A', '#E9D5FF', tile * 0.42, fade * 0.92);
        const head = quadPt(sx, sy, (sx + x) * 0.5 - d.w * 0.1, (sy + y) * 0.5, x, y, swT);
        glowCircle(ctx, head.x, head.y, tile * 0.72, 'rgba(213,0,249,0.95)', 'rgba(11,7,20,0)', fade);
        drawStar(ctx, head.x, head.y, tile * 0.42, 6, '#FFFFFF', fade * 0.9, t * 5);
        // Impact flash & shockwave
        if (t > 0.58) {
          const im = sub(t, 0.58, 0.95);
          glowCircle(ctx, x, y, tile * 1.7 * (1 - im * 0.3), `rgba(245,208,254,${0.85 * (1 - im)})`, 'rgba(106,27,154,0)');
          strokeRing(ctx, x, y, tile * 2.1 * easeOutExpo(im), '#D500F9', tile * 0.1 * (1 - im), 1 - im);
          drawSparks(ctx, st.sp, im);
        }
        drawFloatingLabel(ctx, x, y - tile * 0.95, 'THÔN THIÊN!', '#4A148C', '#D500F9', fade, easeOutBack(sub(t, 0.56, 0.8)), tile);
      },
    },

    // 03. HUYẾT MA BÁ TƯỚC
    'vampire:skill1': {
      dur: 1180, impactAt: 0.36,
      setup: (d) => ({ sp: makeSparks(d.p1.x, d.p1.y, 18, ['#FF1744', '#FF8A80'], 0.8, 2.2, 2, 4, 0) }),
      draw: (ctx, t, d, st) => {
        const p1 = d.p1;
        const p2 = d.p2 || { x: p1.x + d.tile * 2, y: p1.y + d.tile * 2, tile: d.tile };
        const fade = 1 - sub(t, 0.82, 1);
        // Crimson fangs clamping onto victim p1
        const fT = easeOutExpo(sub(t, 0, 0.28));
        ctx.save();
        ctx.globalAlpha = fade;
        [-1, 1].forEach((s) => {
          ctx.fillStyle = '#FF1744';
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          const ox = p1.x + s * lerp(p1.tile * 0.82, p1.tile * 0.38, fT);
          const oy = p1.y - p1.tile * 0.42;
          ctx.moveTo(ox, oy);
          ctx.quadraticCurveTo(ox - s * p1.tile * 0.08, p1.y + p1.tile * 0.12, p1.x + s * p1.tile * 0.16, p1.y + p1.tile * 0.26);
          ctx.quadraticCurveTo(ox - s * p1.tile * 0.24, p1.y - p1.tile * 0.08, ox - s * p1.tile * 0.14, oy);
          ctx.fill();
          ctx.stroke();
        });
        ctx.restore();
        drawSparks(ctx, st.sp, sub(t, 0.15, 0.75));
        // Flowing blood tether from EXACT victim p1 -> EXACT weakest ally p2!
        const bT = sub(t, 0.2, 0.76);
        const { cx, cy } = drawQuadBeam(ctx, p1.x, p1.y, p2.x, p2.y, p1.tile * 1.1, bT, '#FF1744', '#69F0AE', p1.tile * 0.14, fade);
        for (let i = 0; i < 3; i++) {
          const ot = clamp01(bT - i * 0.14);
          if (ot <= 0 || ot >= 1) continue;
          const pt = quadPt(p1.x, p1.y, cx, cy, p2.x, p2.y, ot);
          glowCircle(ctx, pt.x, pt.y, p1.tile * 0.26, '#FFFFFF', ot > 0.65 ? '#69F0AE' : '#FF1744', fade);
        }
        if (t > 0.56) {
          const ht = easeOutExpo(sub(t, 0.56, 0.95));
          strokeRing(ctx, p2.x, p2.y, p2.tile * 0.78 * ht, '#69F0AE', 3.5, 1 - ht * 0.7);
          drawFloatingLabel(ctx, p2.x, p2.y - p2.tile * 0.72, '+60 HP', '#047857', '#69F0AE', fade, easeOutBack(sub(t, 0.58, 0.82)), p2.tile);
        }
        drawFloatingLabel(ctx, p1.x, p1.y - p1.tile * 0.72, '-60 HP', '#B71C1C', '#FF8A80', fade, easeOutBack(sub(t, 0.18, 0.44)), p1.tile);
      },
    },

    'vampire:ult': {
      dur: 1500, impactAt: 0.48, shake: 1,
      setup: (d) => ({ sp: makeSparks(d.river.x, d.river.y, 28, ['#FF5252', '#880E4F', '#69F0AE'], 1, 3.2, 2, 4.5, 0) }),
      draw: (ctx, t, d, st) => {
        const fade = 1 - sub(t, 0.8, 1);
        const mx = d.river.x, my = d.river.y;
        const mR = d.tile * 1.48 * easeOutExpo(sub(t, 0, 0.32));
        glowCircle(ctx, mx, my, mR * 1.3, 'rgba(255,82,82,0.45)', 'rgba(136,14,79,0)', fade);
        glowCircle(ctx, mx, my, mR * 0.88, 'rgba(183,28,28,0.85)', 'rgba(136,14,79,0.2)', fade);
        strokeRing(ctx, mx, my, mR, '#FF8A80', 3, fade, [12, 6], t * 2);
        const inT = sub(t, 0.22, 0.62);
        const outT = sub(t, 0.48, 0.88);
        d.targets.slice(0, 3).forEach((tg) => {
          drawQuadBeam(ctx, tg.x, tg.y, mx, my, d.tile * 0.5, inT, '#FF1744', '#FFCDD2', d.tile * 0.11, fade);
          drawFloatingLabel(ctx, tg.x, tg.y - tg.tile * 0.68, '-55', '#B71C1C', '#FF8A80', fade, easeOutBack(sub(t, 0.26, 0.5)), tg.tile);
        });
        d.allies.slice(0, 6).forEach((al) => {
          drawQuadBeam(ctx, mx, my, al.x, al.y, -d.tile * 0.4, outT, '#69F0AE', '#FFFFFF', d.tile * 0.09, fade);
          if (t > 0.55) strokeRing(ctx, al.x, al.y, al.tile * 0.58 * easeOutExpo(sub(t, 0.55, 0.92)), '#69F0AE', 2.8, fade);
        });
        drawSparks(ctx, st.sp, sub(t, 0.35, 0.95));
      },
    },

    // 04. CUỒNG CHIẾN BẠO VƯƠNG
    'berserker:skill1': {
      dur: 1050, impactAt: 0.42, shake: 1,
      setup: (d) => ({ sp: makeSparks(d.p1.x, d.p1.y, 26, ['#FFD600', '#FF6D00', '#D50000'], 1.3, 3.6, 2.5, 5, -0.2) }),
      draw: (ctx, t, d, st) => {
        const { x, y, tile } = d.p1;
        const fade = 1 - sub(t, 0.78, 1);
        const wT = easeOutExpo(sub(t, 0.18, 0.72));
        // Golden-crimson shockwave expanding across 1-tile AoE around ally
        glowCircle(ctx, x, y, tile * 1.55 * wT, `rgba(255,214,0,${0.48 * fade})`, 'rgba(213,0,0,0)');
        strokeRing(ctx, x, y, tile * 1.65 * wT, '#FF6D00', tile * 0.16 * (1 - wT * 0.5), fade);
        strokeRing(ctx, x, y, tile * 1.15 * wT, '#FFD600', tile * 0.07, fade, [14, 8], t * 5);
        // Jagged Super Saiyan flames & crackling bolts
        for (let i = 0; i < 6; i++) {
          const ang = (i * Math.PI * 2) / 6 + t * 2;
          drawLightning(ctx, x, y, x + Math.cos(ang) * tile * 0.92, y + Math.sin(ang) * tile * 0.92, t * 20 + i, '#FF6D00', '#FFF9C4', 2.4, fade * 0.85);
        }
        drawSparks(ctx, st.sp, sub(t, 0.16, 0.92));
        d.targets.forEach((tg) => {
          drawFloatingLabel(ctx, tg.x, tg.y - tg.tile * 0.7, '-45 HP', '#D50000', '#FFD600', fade, easeOutBack(sub(t, 0.32, 0.56)), tg.tile);
        });
        drawFloatingLabel(ctx, x, y - tile * 0.78, 'CUỒNG NỘ 2L!', '#E65100', '#FFD600', fade, easeOutBack(sub(t, 0.2, 0.5)), tile);
      },
    },

    'berserker:ult': {
      dur: 1350, impactAt: 0.45, shake: 2,
      setup: (d) => ({ sp: makeSparks(d.w * 0.5, d.h * 0.5, 36, ['#FF3D00', '#FFAB00', '#FFD600'], 1.4, 4.2, 2.5, 5.5, 0.6) }),
      draw: (ctx, t, d, st) => {
        const fade = 1 - sub(t, 0.74, 1);
        const crT = easeOutExpo(sub(t, 0.12, 0.58));
        const list = d.targets.length ? d.targets : [d.p1];
        list.forEach((tg) => {
          glowCircle(ctx, tg.x, tg.y, tg.tile * 1.2 * crT, `rgba(255,61,0,${0.62 * fade})`, 'rgba(62,39,35,0)');
          drawCracks(ctx, tg.x, tg.y, tg.tile * 1.05, crT, '#FF3D00', '#FFD600', fade);
          drawFloatingLabel(ctx, tg.x, tg.y - tg.tile * 0.72, '-100 HP!', '#BF360C', '#FFAB00', fade, easeOutBack(sub(t, 0.36, 0.64)), tg.tile);
        });
        drawSparks(ctx, st.sp, sub(t, 0.22, 0.96));
      },
    },

    // 05. KIẾM VƯƠNG VALKYRIE
    'valkyrie:skill1': {
      dur: 850, impactAt: 0.45,
      setup: (d) => ({ sp: makeSparks(d.p1.x, d.p1.y, 16, ['#FFFFFF', '#FFD180', '#FF5252'], 0.8, 2.2, 1.8, 3.8, 0) }),
      draw: (ctx, t, d, st) => {
        const { x, y, tile } = d.p1;
        const fade = 1 - sub(t, 0.74, 1);
        const rT = easeOutBack(sub(t, 0, 0.42));
        glowCircle(ctx, x, y, tile * 0.85 * rT, `rgba(236,239,241,${0.48 * fade})`, 'rgba(255,209,128,0)');
        strokeRing(ctx, x, y, tile * 0.58 * rT, '#ECEFF1', tile * 0.08, fade);
        // Crossed silver-gold blade glints
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.strokeStyle = '#FFD180';
        ctx.lineWidth = Math.max(3, tile * 0.08);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x - tile * 0.52 * rT, y - tile * 0.52 * rT);
        ctx.lineTo(x + tile * 0.52 * rT, y + tile * 0.52 * rT);
        ctx.moveTo(x + tile * 0.52 * rT, y - tile * 0.52 * rT);
        ctx.lineTo(x - tile * 0.52 * rT, y + tile * 0.52 * rT);
        ctx.stroke();
        ctx.restore();
        drawSparks(ctx, st.sp, sub(t, 0.2, 0.88));
        drawFloatingLabel(ctx, x, y - tile * 0.72, 'KHIÊN PHẢN -40', '#C62828', '#FFE082', fade, rT, tile);
      },
    },

    'valkyrie:ult': {
      dur: 1350, impactAt: 0.42, shake: 2,
      setup: (d) => ({ sp: makeSparks(d.p1.x, d.p1.y, 28, ['#FFE082', '#4FC3F7', '#FFFFFF'], 1.2, 3.6, 2, 4.8, 0.2) }),
      draw: (ctx, t, d, st) => {
        const { x, y, tile } = d.p1;
        const fade = 1 - sub(t, 0.8, 1);
        const dropT = easeOutExpo(sub(t, 0, 0.36));
        const swordY = lerp(-tile * 3, y, dropT);
        // Giant descending golden Holy Sword
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = '#FFE082';
        ctx.beginPath();
        ctx.moveTo(x, swordY + tile * 0.28);
        ctx.lineTo(x - tile * 0.22, swordY - tile * 1.45);
        ctx.lineTo(x, swordY - tile * 2.15);
        ctx.lineTo(x + tile * 0.22, swordY - tile * 1.45);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(x - tile * 0.52, swordY - tile * 1.5, tile * 1.04, tile * 0.14);
        ctx.restore();
        // Hexagonal Ice prism locking target
        if (t > 0.32) {
          drawIcePrism(ctx, x, y, tile * 0.68 * easeOutBack(sub(t, 0.32, 0.58)), fade);
          drawSparks(ctx, st.sp, sub(t, 0.32, 0.92));
        }
        // Golden shield beams to the 2 shielded allies
        d.allies.slice(0, 2).forEach((a) => {
          drawQuadBeam(ctx, x, y - tile * 0.4, a.x, a.y, tile * 0.5, sub(t, 0.42, 0.82), '#FFE082', '#FFFFFF', tile * 0.1, fade);
          if (t > 0.62) strokeRing(ctx, a.x, a.y, a.tile * 0.58, '#ECEFF1', 3.2, fade);
        });
        drawFloatingLabel(ctx, x, y - tile * 0.82, 'ĐÓNG BĂNG 2L', '#0288D1', '#80DEEA', fade, easeOutBack(sub(t, 0.38, 0.66)), tile);
      },
    },

    // 06. BĂNG HOÀNG TUYẾT CƠ
    'frostqueen:skill1': {
      dur: 800, impactAt: 0.48,
      setup: (d) => ({ sp: makeSparks(d.p1.x, d.p1.y, 16, ['#26C6DA', '#E0F7FA', '#FFFFFF'], 0.6, 1.8, 1.8, 3.6, 0.3) }),
      draw: (ctx, t, d, st) => {
        const { x, y, tile } = d.p1;
        const fade = 1 - sub(t, 0.72, 1);
        const sT = easeOutExpo(sub(t, 0, 0.48));
        glowCircle(ctx, x, y, tile * 0.85 * sT, `rgba(38,198,218,${0.4 * fade})`, 'rgba(224,247,250,0)');
        drawSnowflake(ctx, x, y, tile * 0.56 * sT, t * 2.2, '#E0F7FA', fade);
        strokeRing(ctx, x, y, tile * 0.6 * sT, '#26C6DA', 2.4, fade, [6, 5], -t * 3);
        drawSparks(ctx, st.sp, sub(t, 0.2, 0.92));
        drawFloatingLabel(ctx, x, y - tile * 0.68, 'BẪY BĂNG', '#00838F', '#80DEEA', fade, sT, tile);
      },
    },

    'frostqueen:ult': {
      dur: 1400, impactAt: 0.48, shake: 1,
      setup: (d) => ({ sp: makeSparks(d.w * 0.5, d.h * 0.5, 30, ['#80DEEA', '#0288D1', '#FFFFFF'], 0.9, 2.8, 2, 4.5, 0.5) }),
      draw: (ctx, t, d, st) => {
        const fade = 1 - sub(t, 0.78, 1);
        const cy = d.movingUp ? d.h * 0.74 : d.h * 0.26;
        const rT = easeOutExpo(sub(t, 0, 0.45));
        glowCircle(ctx, d.w * 0.5, cy, d.tile * 3.4 * rT, `rgba(128,222,234,${0.28 * fade})`, 'rgba(2,136,209,0)');
        drawSnowflake(ctx, d.w * 0.5, cy, d.tile * 2.2 * rT, t * 0.6, '#E0F7FA', fade * 0.75);
        strokeRing(ctx, d.w * 0.5, cy, d.tile * 2.6 * rT, '#80DEEA', 3.5, fade, [14, 8], -t * 1.4);
        d.targets.slice(0, 2).forEach((tg) => {
          drawQuadBeam(ctx, d.w * 0.5, cy, tg.x, tg.y, d.tile * 0.5, sub(t, 0.2, 0.6), '#0288D1', '#FFFFFF', d.tile * 0.12, fade);
          if (t > 0.42) drawIcePrism(ctx, tg.x, tg.y, tg.tile * 0.66 * easeOutBack(sub(t, 0.42, 0.68)), fade);
          drawFloatingLabel(ctx, tg.x, tg.y - tg.tile * 0.72, 'ĐÓNG BĂNG 1L', '#0277BD', '#80DEEA', fade, easeOutBack(sub(t, 0.42, 0.68)), tg.tile);
        });
        if (d.allies[0]) strokeRing(ctx, d.allies[0].x, d.allies[0].y, d.allies[0].tile * 0.62, '#E0F7FA', 3.5, fade);
        drawSparks(ctx, st.sp, sub(t, 0.25, 0.96));
      },
    },

    // 07. THÁNH KỴ SĨ QUANG MINH
    'paladin:skill1': {
      dur: 880, impactAt: 0.42,
      setup: (d) => ({ sp: makeSparks(d.p1.x, d.p1.y, 16, ['#FFF176', '#FFD54F', '#00E676'], 0.7, 2.2, 2, 4, -0.4) }),
      draw: (ctx, t, d, st) => {
        const { x, y, tile } = d.p1;
        const fade = 1 - sub(t, 0.76, 1);
        const rT = easeOutBack(sub(t, 0, 0.36));
        const dy = lerp(-tile * 0.65, 0, easeOutExpo(sub(t, 0, 0.34)));
        glowCircle(ctx, x, y + dy, tile * 0.92 * rT, `rgba(255,236,179,${0.55 * fade})`, 'rgba(255,179,0,0)');
        strokeRing(ctx, x, y + dy, tile * 0.6 * rT, '#FFD54F', tile * 0.09, fade);
        // Tiny golden wings flanking bottom
        [-1, 1].forEach((s) => {
          drawFeather(ctx, x + s * tile * 0.62 * rT, y + dy + tile * 0.06, tile * 0.72, s * (0.55 - 0.15 * rT), '#FFF8E1', fade);
        });
        drawSparks(ctx, st.sp, sub(t, 0.18, 0.88));
        drawFloatingLabel(ctx, x, y - tile * 0.72, '+30 HP • KHIÊN', '#047857', '#FFD54F', fade, rT, tile);
      },
    },

    'paladin:ult': {
      dur: 1500, impactAt: 0.62, shake: 1,
      setup: (d) => ({
        feathers: Array.from({ length: 7 }, (_, i) => ({
          ang: (i * Math.PI * 2) / 7,
          rad: 0.35 + (i % 3) * 0.25,
          yOff: i * 0.22,
        })),
        sp: makeSparks(d.p1.x, d.p1.y, 28, ['#FFF176', '#FFB300', '#FFFFFF'], 0.9, 3.0, 2, 4.5, -0.5),
      }),
      draw: (ctx, t, d, st) => {
        const { x, y, tile } = d.p1;
        const fade = 1 - sub(t, 0.82, 1);
        const bw = tile * 1.15 * easeOutExpo(sub(t, 0, 0.3)) * fade;
        // Sacred Pillar of Light descending from top of board
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createLinearGradient(x, 0, x, y + tile * 0.6);
        g.addColorStop(0, 'rgba(255,255,255,0.08)');
        g.addColorStop(0.55, `rgba(255,241,118,${0.62 * fade})`);
        g.addColorStop(1, `rgba(255,179,0,${0.82 * fade})`);
        ctx.fillStyle = g;
        ctx.fillRect(x - bw * 0.5, 0, bw, y + tile * 0.55);
        ctx.restore();
        strokeRing(ctx, x, y, tile * 0.86 * easeOutExpo(sub(t, 0.15, 0.65)), '#FFF176', 3.5, fade, [12, 6], t * 3);
        st.feathers.forEach((f) => {
          const ang = f.ang + t * 3.8;
          drawFeather(ctx, x + Math.cos(ang) * tile * f.rad, y - tile * (1.8 - t * 2.1 + f.yOff), tile * 0.42, ang, '#FFF8E1', fade);
        });
        if (t > 0.55) drawSparks(ctx, st.sp, sub(t, 0.55, 0.98));
        drawFloatingLabel(ctx, x, y - tile * 0.86, 'PHỤC SINH!', '#B45309', '#FFF176', fade, easeOutBack(sub(t, 0.48, 0.78)), tile);
      },
    },

    // 08. THÁNH NỮ DƯỢC SƯ
    'healer:skill1': {
      dur: 950, impactAt: 0.44,
      setup: (d) => ({ sp: makeSparks(d.p1.x, d.p1.y, 20, ['#00E676', '#B9F6CA', '#FFFFFF'], 0.6, 2.0, 2, 4, -0.7) }),
      draw: (ctx, t, d, st) => {
        const { x, y, tile } = d.p1;
        const fade = 1 - sub(t, 0.76, 1);
        const lT = easeOutExpo(sub(t, 0, 0.44));
        glowCircle(ctx, x, y, tile * 0.98 * lT, `rgba(185,246,202,${0.55 * fade})`, 'rgba(0,230,118,0)');
        drawLotus(ctx, x, y, tile * 0.72 * lT, t * 0.9, 8, 'rgba(0,230,118,0.85)', 'rgba(255,255,255,0.72)', fade);
        drawSparks(ctx, st.sp, sub(t, 0.16, 0.92));
        drawFloatingLabel(ctx, x, y - tile * 0.72, '100% HP • GIẢI ĐỘC', '#047857', '#B9F6CA', fade, easeOutBack(sub(t, 0.25, 0.55)), tile);
      },
    },

    'healer:ult': {
      dur: 1450, impactAt: 0.48,
      setup: (d) => ({ sp: makeSparks(d.w * 0.5, d.h * 0.68, 30, ['#1DE9B6', '#69F0AE', '#FFD54F'], 0.8, 2.8, 2, 4.5, -0.5) }),
      draw: (ctx, t, d, st) => {
        const fade = 1 - sub(t, 0.78, 1);
        const cy = d.movingUp ? d.h * 0.74 : d.h * 0.26;
        const rT = easeOutExpo(sub(t, 0, 0.65));
        strokeRing(ctx, d.w * 0.5, cy, d.w * 0.62 * rT, '#1DE9B6', tileScale(d, 0.2), (1 - rT * 0.55) * fade);
        strokeRing(ctx, d.w * 0.5, cy, d.w * 0.42 * rT, '#69F0AE', tileScale(d, 0.12), (1 - rT * 0.45) * fade);
        d.allies.slice(0, 8).forEach((al, idx) => {
          const lt = easeOutExpo(sub(t, 0.22 + idx * 0.04, 0.65));
          if (lt <= 0) return;
          drawLotus(ctx, al.x, al.y, al.tile * 0.64 * lt, t * 0.8, 6, 'rgba(29,233,182,0.8)', 'rgba(255,255,255,0.65)', fade);
          if (idx < 2) {
            drawFloatingLabel(ctx, al.x, al.y - al.tile * 0.72, '+50 MAX', '#B45309', '#FFD54F', fade, easeOutBack(sub(t, 0.5, 0.78)), al.tile);
          } else {
            drawFloatingLabel(ctx, al.x, al.y - al.tile * 0.68, '+65%', '#047857', '#69F0AE', fade, lt, al.tile);
          }
        });
        drawSparks(ctx, st.sp, sub(t, 0.2, 0.96));
      },
    },

    // 09. TỀ THIÊN NGỘ KHÔNG
    'wukong:skill1': {
      dur: 940, impactAt: 0.64,
      setup: (d) => ({ sp: makeSparks(d.p1.x, d.p1.y, 18, ['#FFD54F', '#FFFDE7', '#FFFFFF'], 0.8, 2.4, 2, 4.5, -0.3) }),
      draw: (ctx, t, d, st) => {
        const p1 = d.p1;
        const p2 = d.p2 || { x: p1.x + d.tile * 1.5, y: p1.y - d.tile * 1.5, tile: d.tile };
        const fade = 1 - sub(t, 0.8, 1);
        const arcT = easeInOut(sub(t, 0.14, 0.64));
        const { cx, cy } = drawQuadBeam(ctx, p1.x, p1.y, p2.x, p2.y, -p1.tile * 1.15, arcT, '#FFD54F', '#FFFDE7', p1.tile * 0.24, fade * 0.9);
        const cur = quadPt(p1.x, p1.y, cx, cy, p2.x, p2.y, arcT);
        // Fluffy golden Nimbus Cloud traveling from p1 -> p2!
        glowCircle(ctx, cur.x, cur.y, p1.tile * 0.66, '#FFFDE7', 'rgba(255,213,79,0)', fade);
        [-0.28, 0, 0.28].forEach((ox, i) => {
          ctx.save();
          ctx.globalAlpha = fade;
          ctx.fillStyle = i === 1 ? '#FFFDE7' : '#FFD54F';
          ctx.beginPath();
          ctx.arc(cur.x + ox * p1.tile, cur.y + (i === 1 ? -4 : 3), p1.tile * (i === 1 ? 0.28 : 0.22), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });
        if (t > 0.62) strokeRing(ctx, p2.x, p2.y, p2.tile * 0.78 * easeOutExpo(sub(t, 0.62, 0.96)), '#FFD54F', 3.5, fade);
        drawSparks(ctx, st.sp, sub(t, 0.1, 0.82));
        drawFloatingLabel(ctx, p1.x, p1.y - p1.tile * 0.7, '-20 HP', '#B71C1C', '#FF8A80', fade, easeOutBack(sub(t, 0.08, 0.34)), p1.tile);
        drawFloatingLabel(ctx, p2.x, p2.y - p2.tile * 0.74, 'CÂN ĐẨU VÂN!', '#B45309', '#FFD54F', fade, easeOutBack(sub(t, 0.56, 0.82)), p2.tile);
      },
    },

    'wukong:ult': {
      dur: 1220, impactAt: 0.44, shake: 1,
      setup: (d) => ({ sp: makeSparks(d.p1.x, d.p1.y, 28, ['#FFC107', '#FFFFFF', '#1E88E5'], 1.1, 3.4, 2, 5, 0) }),
      draw: (ctx, t, d, st) => {
        const { x, y, tile } = d.p1;
        const fade = 1 - sub(t, 0.78, 1);
        const sT = easeOutExpo(sub(t, 0, 0.44));
        // Golden swirling cloud tornado around Pawn -> poof! -> Rook!
        strokeRing(ctx, x, y, tile * 0.92 * sT, '#FFC107', tile * 0.14, fade, [18, 10], t * 11);
        strokeRing(ctx, x, y, tile * 0.62 * sT, '#1E88E5', tile * 0.06, fade, [10, 8], -t * 14);
        if (t >= 0.36 && t <= 0.7) {
          const ft = sub(t, 0.36, 0.7);
          glowCircle(ctx, x, y, tile * 1.45 * easeOutExpo(ft), `rgba(255,255,255,${0.92 * (1 - ft)})`, 'rgba(255,193,7,0)');
        }
        drawSparks(ctx, st.sp, sub(t, 0.34, 0.96));
        drawFloatingLabel(ctx, x, y - tile * 0.82, 'HÓA XE (3 LƯỢT)!', '#1565C0', '#FFC107', fade, easeOutBack(sub(t, 0.42, 0.7)), tile);
      },
    },

    // 10. PHONG KIẾM LÃNG KHÁCH
    'ronin:skill1': {
      dur: 880, impactAt: 0.56,
      setup: (d) => ({ sp: makeSparks(d.p1.x, d.p1.y, 18, ['#1DE9B6', '#80D8FF', '#FFFFFF'], 0.8, 2.2, 2, 4, 0) }),
      draw: (ctx, t, d, st) => {
        const p1 = d.p1;
        const p2 = d.p2 || { x: p1.x + d.tile * 2, y: p1.y - d.tile * 1.5, tile: d.tile };
        const fade = 1 - sub(t, 0.78, 1);
        const pT = easeInOut(sub(t, 0.12, 0.74));
        // Figure-8 twin wind ribbons connecting the two swapped allies!
        drawQuadBeam(ctx, p1.x, p1.y, p2.x, p2.y, -p1.tile * 1.1, pT, '#1DE9B6', '#FFFFFF', p1.tile * 0.15, fade);
        drawQuadBeam(ctx, p2.x, p2.y, p1.x, p1.y, -p1.tile * 1.1, pT, '#80D8FF', '#FFFFFF', p1.tile * 0.15, fade);
        strokeRing(ctx, p1.x, p1.y, p1.tile * 0.62, '#1DE9B6', 3, fade, [10, 6], t * 6);
        strokeRing(ctx, p2.x, p2.y, p2.tile * 0.62, '#80D8FF', 3, fade, [10, 6], -t * 6);
        drawSparks(ctx, st.sp, sub(t, 0.25, 0.92));
        drawFloatingLabel(ctx, (p1.x + p2.x) * 0.5, (p1.y + p2.y) * 0.5 - p1.tile * 0.4, 'HOÁN ẢNH!', '#00838F', '#1DE9B6', fade, easeOutBack(sub(t, 0.22, 0.5)), p1.tile);
      },
    },

    'ronin:ult': {
      dur: 1180, impactAt: 0.48, shake: 1,
      setup: (d) => ({ sp: makeSparks(d.w * 0.5, d.h * 0.5, 24, ['#00E5FF', '#E0F7FA', '#FFFFFF'], 1.2, 3.8, 2, 4, 0) }),
      draw: (ctx, t, d, st) => {
        const fade = 1 - sub(t, 0.78, 1);
        [0.24, 0.5, 0.76].forEach((ry, i) => {
          const wt = sub(t, i * 0.08, 0.62 + i * 0.08);
          drawQuadBeam(ctx, -20, d.h * ry, d.w + 20, d.h * ry, (i % 2 === 0 ? -1 : 1) * d.tile * 0.9, wt, '#00E5FF', '#FFFFFF', d.tile * 0.2, fade);
        });
        d.allies.slice(0, 6).forEach((al) => {
          strokeRing(ctx, al.x, al.y, al.tile * 0.62, '#00E5FF', 2.8, fade, [12, 6], t * 5);
        });
        drawSparks(ctx, st.sp, sub(t, 0.2, 0.9));
        drawFloatingLabel(ctx, d.w * 0.5, d.river.y, 'TRẢM PHONG • 2 LƯỢT!', '#00838F', '#80D8FF', fade, easeOutBack(sub(t, 0.28, 0.58)), d.tile);
      },
    },

    // 11. TIÊN TÔN VƯƠNG LÂM
    'cultivator:skill1': {
      dur: 880, impactAt: 0.48, shake: 1,
      setup: (d) => ({ sp: makeSparks(d.p1.x, d.p1.y, 18, ['#26A69A', '#FFE082', '#FFFFFF'], 0.8, 2.4, 2, 4, 0) }),
      draw: (ctx, t, d, st) => {
        const { x, y, tile } = d.p1;
        const fade = 1 - sub(t, 0.78, 1);
        const sT = easeOutExpo(sub(t, 0, 0.38));
        drawBagua(ctx, x, y, tile * lerp(1.2, 0.66, sT), lerp(Math.PI * 0.6, 0, sT), '#FFE082', '#26A69A', fade);
        // 4 golden sealing nails slamming into corners
        if (t > 0.26) {
          const nt = easeOutBack(sub(t, 0.26, 0.52));
          [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => {
            const nx = x + sx * tile * 0.48;
            const ny = y + sy * tile * 0.48 - (1 - nt) * tile * 0.6;
            ctx.save();
            ctx.globalAlpha = fade;
            ctx.fillStyle = '#FFE082';
            ctx.strokeStyle = '#00695C';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(nx, ny + tile * 0.14);
            ctx.lineTo(nx - tile * 0.08, ny - tile * 0.18);
            ctx.lineTo(nx + tile * 0.08, ny - tile * 0.18);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          });
        }
        drawSparks(ctx, st.sp, sub(t, 0.3, 0.92));
        drawFloatingLabel(ctx, x, y - tile * 0.76, 'CẤM CHẾ ẤN 1L', '#00695C', '#FFE082', fade, easeOutBack(sub(t, 0.34, 0.62)), tile);
      },
    },

    'cultivator:ult': {
      dur: 1320, impactAt: 0.48, shake: 1,
      setup: (d) => ({ sp: makeSparks(d.w * 0.5, d.h * 0.5, 24, ['#4DB6AC', '#FFD54F', '#FFFFFF'], 1, 3, 2, 4.5, 0) }),
      draw: (ctx, t, d, st) => {
        const fade = 1 - sub(t, 0.78, 1);
        d.targets.slice(0, 2).forEach((tg) => {
          const sT = easeOutExpo(sub(t, 0, 0.46));
          drawBagua(ctx, tg.x, tg.y, tg.tile * lerp(1.3, 0.68, sT), lerp(Math.PI * 0.7, 0, sT), '#FFE082', '#4DB6AC', fade);
          drawFloatingLabel(ctx, tg.x, tg.y - tg.tile * 0.72, 'KHÓA 1L', '#00695C', '#80CBC4', fade, sT, tg.tile);
        });
        if (d.allies[0]) {
          const a = d.allies[0];
          const pT = easeOutBack(sub(t, 0.38, 0.74));
          glowCircle(ctx, a.x, a.y, a.tile * 0.95 * pT, `rgba(255,213,79,${0.5 * fade})`, 'rgba(255,213,79,0)');
          ctx.save();
          ctx.globalAlpha = fade;
          ctx.strokeStyle = '#FFD54F';
          ctx.lineWidth = 4;
          ctx.strokeRect(a.x - a.tile * 0.48 * pT, a.y - a.tile * 0.48 * pT, a.tile * 0.96 * pT, a.tile * 0.96 * pT);
          ctx.restore();
          drawFloatingLabel(ctx, a.x, a.y - a.tile * 0.76, 'Ô ×2 LỰC!', '#B45309', '#FFD54F', fade, pT, a.tile);
        }
        drawSparks(ctx, st.sp, sub(t, 0.28, 0.95));
      },
    },

    // 12. THỜI KHÔNG PHÁP SƯ
    'archmage:skill1': {
      dur: 980, impactAt: 0.5,
      setup: (d) => ({ sp: makeSparks(d.p1.x, d.p1.y, 20, ['#00B0FF', '#7C4DFF', '#FFD54F'], 0.8, 2.5, 2, 4, 0) }),
      draw: (ctx, t, d, st) => {
        const pts = [d.p1, d.p2].filter(Boolean);
        const fade = 1 - sub(t, 0.8, 1);
        pts.forEach((p, idx) => {
          const pT = easeOutBack(sub(t, idx * 0.08, 0.55));
          glowCircle(ctx, p.x, p.y, p.tile * 0.9 * pT, 'rgba(0,176,255,0.58)', 'rgba(69,39,160,0)', fade);
          strokeRing(ctx, p.x, p.y, p.tile * 0.62 * pT, '#FFD54F', 3.5, fade, [10, 6], t * 5);
          strokeRing(ctx, p.x, p.y, p.tile * 0.44 * pT, '#00B0FF', 3, fade, [6, 5], -t * 7);
        });
        if (pts.length === 2) {
          drawQuadBeam(ctx, pts[0].x, pts[0].y, pts[1].x, pts[1].y, d.tile * 0.7, sub(t, 0.25, 0.72), '#7C4DFF', '#00B0FF', d.tile * 0.08, fade);
        }
        drawSparks(ctx, st.sp, sub(t, 0.2, 0.92));
        drawFloatingLabel(ctx, d.w * 0.5, d.river.y, 'MỞ CỔNG THỜI KHÔNG', '#4527A0', '#00B0FF', fade, easeOutBack(sub(t, 0.2, 0.52)), d.tile);
      },
    },

    'archmage:ult': {
      dur: 1600, impactAt: 0.55, shake: 1,
      setup: () => ({}),
      draw: (ctx, t, d) => {
        const fade = 1 - sub(t, 0.82, 1);
        ctx.save();
        ctx.fillStyle = `rgba(18,32,48,${0.32 * Math.sin(t * Math.PI)})`;
        ctx.fillRect(0, 0, d.w, d.h);
        ctx.restore();
        const r = Math.min(d.w, d.h) * 0.36 * easeOutBack(sub(t, 0.05, 0.42));
        drawRomanClock(ctx, d.w * 0.5, d.river.y, r, easeInOut(t), fade);
        drawFloatingLabel(ctx, d.w * 0.5, d.river.y - r - d.tile * 0.25, '+1 LƯỢT (CẤM CHIẾU BÍ)', '#0277BD', '#FFE082', fade, easeOutBack(sub(t, 0.32, 0.6)), d.tile);
      },
    },

    // 13. ẢNH SƯ TỐI THƯỢNG
    'shadow:skill1': {
      dur: 760, impactAt: 0.45,
      setup: (d) => ({ sp: makeSparks(d.p1.x, d.p1.y, 14, ['#E040FB', '#4A148C'], 0.6, 1.8, 1.8, 3.6, 0) }),
      draw: (ctx, t, d, st) => {
        const { x, y, tile } = d.p1;
        const fade = 1 - sub(t, 0.72, 1);
        const sT = easeOutExpo(sub(t, 0, 0.4));
        glowCircle(ctx, x, y, tile * 0.8 * sT, `rgba(74,20,140,${0.7 * fade})`, 'rgba(13,9,20,0)');
        strokeRing(ctx, x, y, tile * 0.52 * sT, '#E040FB', 3, fade, [10, 6], t * 4);
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.strokeStyle = '#E040FB';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(x, y, tile * 0.28 * sT, tile * 0.14 * sT, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#E040FB';
        ctx.beginPath();
        ctx.arc(x, y, tile * 0.08 * sT, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        drawSparks(ctx, st.sp, sub(t, 0.22, 0.88));
        drawFloatingLabel(ctx, x, y - tile * 0.68, 'ÁM ẢNH BẪY', '#4A148C', '#E040FB', fade, sT, tile);
      },
    },

    'shadow:ult': {
      dur: 880, impactAt: 0.36, shake: 2,
      setup: (d) => ({ sp: makeSparks(d.p1.x, d.p1.y, 26, ['#D500F9', '#FF1744', '#FFFFFF'], 1.3, 4.2, 2, 5, 0) }),
      draw: (ctx, t, d, st) => {
        const { x, y, tile } = d.p1;
        const fade = 1 - sub(t, 0.72, 1);
        const slT = easeOutExpo(sub(t, 0.14, 0.36));
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.lineCap = 'round';
        const x1 = x - tile * 1.45, y1 = y + tile * 1.25;
        const x2 = lerp(x1, x + tile * 1.45, slT);
        const y2 = lerp(y1, y - tile * 1.25, slT);
        ctx.strokeStyle = '#050508';
        ctx.lineWidth = tile * 0.34;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = '#D500F9';
        ctx.lineWidth = tile * 0.16;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = tile * 0.05;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.restore();
        if (t > 0.28) drawSparks(ctx, st.sp, sub(t, 0.28, 0.92));
        drawFloatingLabel(ctx, x, y - tile * 0.78, '-120 HP!', '#B71C1C', '#FF5252', fade, easeOutBack(sub(t, 0.3, 0.56)), tile);
      },
    },

    // 14. HỎA VIÊM NỮ ĐẾ
    'empress:skill1': {
      dur: 820, impactAt: 0.45,
      setup: (d) => ({ sp: makeSparks(d.p1.x, d.p1.y, 18, ['#FF6D00', '#FFD600', '#D84315'], 0.8, 2.2, 2, 4, -0.8) }),
      draw: (ctx, t, d, st) => {
        const { x, y, tile } = d.p1;
        const fade = 1 - sub(t, 0.74, 1);
        const sT = easeOutExpo(sub(t, 0, 0.4));
        glowCircle(ctx, x, y, tile * 0.95 * sT, `rgba(255,109,0,${0.6 * fade})`, 'rgba(216,67,21,0)');
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.strokeStyle = '#FFD600';
        ctx.lineWidth = 4;
        ctx.strokeRect(x - tile * 0.46 * sT, y - tile * 0.46 * sT, tile * 0.92 * sT, tile * 0.92 * sT);
        ctx.restore();
        drawSparks(ctx, st.sp, sub(t, 0.14, 0.92));
        drawFloatingLabel(ctx, x, y - tile * 0.72, 'HỎA ẤN 3L', '#BF360C', '#FFD600', fade, sT, tile);
      },
    },

    'empress:ult': {
      dur: 1420, impactAt: 0.48, shake: 2,
      setup: (d) => ({ sp: makeSparks(d.p1.x, d.p1.y, 28, ['#FF3D00', '#FFC400', '#FEF08A'], 1.1, 3.6, 2, 5, -0.7) }),
      draw: (ctx, t, d, st) => {
        const p1 = d.p1;
        const p2 = d.p2 || p1;
        const fade = 1 - sub(t, 0.78, 1);
        if (d.p2) {
          drawQuadBeam(ctx, p1.x, p1.y, p2.x, p2.y, -d.tile * 1.15, sub(t, 0.08, 0.56), '#FF3D00', '#FFC400', d.tile * 0.36, fade);
        }
        [p1, ...(d.p2 ? [p2] : [])].forEach((pt) => {
          const bT = easeOutExpo(sub(t, 0.32, 0.75));
          glowCircle(ctx, pt.x, pt.y, pt.tile * 1.3 * bT, `rgba(255,196,0,${0.7 * fade})`, 'rgba(255,61,0,0)');
          strokeRing(ctx, pt.x, pt.y, pt.tile * 1.1 * bT, '#FF3D00', pt.tile * 0.1, fade);
          drawFloatingLabel(ctx, pt.x, pt.y - pt.tile * 0.76, '-45 HP • LỬA 4L', '#BF360C', '#FFC400', fade, easeOutBack(sub(t, 0.38, 0.64)), pt.tile);
        });
        drawSparks(ctx, st.sp, sub(t, 0.28, 0.96));
      },
    },

    // 15. LÔI THẦN CHẤN THIÊN
    'thunderlord:skill1': {
      dur: 800, impactAt: 0.45,
      setup: (d) => ({ sp: makeSparks(d.p1.x, d.p1.y, 16, ['#7C4DFF', '#40C4FF', '#FFD74F'], 0.7, 2.2, 1.8, 3.8, 0) }),
      draw: (ctx, t, d, st) => {
        const { x, y, tile } = d.p1;
        const fade = 1 - sub(t, 0.72, 1);
        const sT = easeOutExpo(sub(t, 0, 0.4));
        glowCircle(ctx, x, y, tile * 0.85 * sT, 'rgba(124,77,255,0.52)', 'rgba(26,16,43,0)', fade);
        strokeRing(ctx, x, y, tile * 0.56 * sT, '#7C4DFF', 3.5, fade, [10, 6], t * 8);
        drawLightning(ctx, x - tile * 0.3, y - tile * 0.32, x + tile * 0.28, y + tile * 0.3, t * 22, '#7C4DFF', '#FFD74F', 2, fade);
        drawSparks(ctx, st.sp, sub(t, 0.2, 0.9));
        drawFloatingLabel(ctx, x, y - tile * 0.7, 'LÔI TRÌ', '#4A148C', '#FFD74F', fade, sT, tile);
      },
    },

    'thunderlord:ult': {
      dur: 1450, impactAt: 0.42, shake: 2,
      setup: (d) => ({ sp: makeSparks(d.p1.x, d.p1.y, 38, ['#FFFFFF', '#FFD600', '#AA00FF'], 1.6, 5.0, 2, 5.5, 0.4) }),
      draw: (ctx, t, d, st) => {
        const { x, y, tile } = d.p1;
        const fade = 1 - sub(t, 0.8, 1);
        const cloudY = Math.max(tile * 0.7, y - tile * 2.5);
        // Dark swirling thundercloud above exact victim cell
        const clT = easeOutExpo(sub(t, 0, 0.32));
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.translate(x, cloudY);
        ctx.scale(clT, clT);
        for (let i = 0; i < 3; i++) {
          glowCircle(ctx, (i - 1) * tile * 0.58, (i === 1 ? -6 : 4), tile * 0.88, i === 1 ? 'rgba(124,58,237,0.72)' : 'rgba(26,16,43,0.88)', 'rgba(15,23,42,0)');
        }
        strokeRing(ctx, 0, 0, tile * 0.85, '#C4B5FD', 2.5, 0.7, [12, 8], t * 9);
        ctx.restore();
        // Massive white-violet-gold lightning bolt striking straight down!
        if (t >= 0.26 && t <= 0.76) {
          const bAlpha = (0.7 + 0.3 * Math.sin(t * 70)) * fade;
          drawLightning(ctx, x, cloudY, x, y, Math.floor(t * 18), '#AA00FF', '#FFFFFF', tile * 0.16, bAlpha);
          glowCircle(ctx, x, y, tile * 1.55, `rgba(255,255,255,${0.85 * (1 - sub(t, 0.34, 0.78))})`, 'rgba(170,0,255,0)');
        }
        if (t > 0.3) {
          const im = sub(t, 0.3, 0.82);
          strokeRing(ctx, x, y, tile * 1.55 * easeOutExpo(im), '#FFD600', tile * 0.09 * (1 - im), 1 - im);
          drawCracks(ctx, x, y, tile * 1.25, easeOutExpo(im), '#AA00FF', '#FFFFFF', (1 - im * 0.5) * fade);
          drawSparks(ctx, st.sp, im);
        }
        if (d.missed && t > 0.42) {
          for (let i = 0; i < 3; i++) {
            const ang = t * 8 + (i * Math.PI * 2) / 3;
            drawStar(ctx, x + Math.cos(ang) * tile * 0.44, y - tile * 0.46 + Math.sin(ang) * tile * 0.12, tile * 0.13, 5, '#FFD600', fade, ang);
          }
          drawFloatingLabel(ctx, x, y - tile * 0.84, '-80 HP • CHOÁNG', '#B71C1C', '#FFD600', fade, easeOutBack(sub(t, 0.36, 0.62)), tile);
        } else if (t > 0.36) {
          drawFloatingLabel(ctx, x, y - tile * 0.84, 'THIÊN LÔI TRÚNG!', '#6A1B9A', '#FFD600', fade, easeOutBack(sub(t, 0.36, 0.62)), tile);
        }
      },
    },

    // 16. ĐỘC CÔ ĐỘC SƯ
    'venom:skill1': {
      dur: 920, impactAt: 0.44,
      setup: (d) => ({ sp: makeSparks(d.p1.x, d.p1.y, 18, ['#76FF03', '#8E24AA', '#CCFF90'], 0.6, 2.0, 2.5, 5, -0.5) }),
      draw: (ctx, t, d, st) => {
        const { x, y, tile } = d.p1;
        const fade = 1 - sub(t, 0.78, 1);
        const sT = easeOutExpo(sub(t, 0, 0.38));
        glowCircle(ctx, x, y, tile * 0.92 * sT, `rgba(118,255,3,${0.4 * fade})`, 'rgba(142,36,170,0)');
        strokeRing(ctx, x, y, tile * lerp(1.2, 0.56, sT), '#76FF03', tile * 0.09, fade, [12, 6], t * 4);
        strokeRing(ctx, x, y, tile * lerp(1.0, 0.46, sT), '#8E24AA', tile * 0.06, fade, [8, 5], -t * 5);
        drawSparks(ctx, st.sp, sub(t, 0.18, 0.94));
        drawFloatingLabel(ctx, x, y - tile * 0.72, 'CỔ ĐỘC -35/L', '#1B5E20', '#76FF03', fade, easeOutBack(sub(t, 0.24, 0.54)), tile);
      },
    },

    'venom:ult': {
      dur: 1350, impactAt: 0.52,
      setup: (d) => ({ sp: makeSparks(d.w * 0.5, d.h * 0.35, 28, ['#64DD17', '#6A1B9A', '#CCFF90'], 0.9, 2.8, 2, 5, -0.4) }),
      draw: (ctx, t, d, st) => {
        const fade = 1 - sub(t, 0.78, 1);
        const list = d.targets.slice(0, 3);
        const linkT = sub(t, 0.08, 0.62);
        for (let i = 0; i < list.length - 1; i++) {
          drawQuadBeam(ctx, list[i].x, list[i].y, list[i + 1].x, list[i + 1].y, (i % 2 === 0 ? -1 : 1) * d.tile * 0.9, linkT, '#6A1B9A', '#64DD17', d.tile * 0.16, fade);
        }
        list.forEach((tg, idx) => {
          const lt = easeOutExpo(sub(t, 0.2 + idx * 0.08, 0.62));
          if (lt <= 0) return;
          strokeRing(ctx, tg.x, tg.y, tg.tile * 0.58 * lt, '#64DD17', 3.5, fade, [10, 6], t * 4);
          drawFloatingLabel(ctx, tg.x, tg.y - tg.tile * 0.72, 'ĐỘC 3L', '#1B5E20', '#76FF03', fade, lt, tg.tile);
        });
        drawSparks(ctx, st.sp, sub(t, 0.22, 0.95));
      },
    },

    // 17. HẮC BẠCH VÔ THƯỜNG
    'wuchang:skill1': {
      dur: 1000, impactAt: 0.45, shake: 1,
      setup: (d) => ({ sp: makeSparks(d.p1.x, d.p1.y, 22, ['#ECEFF1', '#00E5FF', '#FFD54F'], 1, 3.2, 2, 4.5, 0) }),
      draw: (ctx, t, d, st) => {
        const { x, y, tile } = d.p1;
        const fade = 1 - sub(t, 0.78, 1);
        const cT = easeOutExpo(sub(t, 0, 0.34));
        // Black & White Soul Chains snapping onto victim
        drawChainLine(ctx, x - tile * 1.1 * cT, y - tile * 0.9 * cT, x + tile * 1.1 * cT, y + tile * 0.9 * cT, '#ECEFF1', '#1C1F26', tile * 0.12, fade);
        drawChainLine(ctx, x + tile * 1.1 * cT, y - tile * 0.9 * cT, x - tile * 1.1 * cT, y + tile * 0.9 * cT, '#1C1F26', '#ECEFF1', tile * 0.12, fade);
        if (t > 0.3) {
          strokeRing(ctx, x, y, tile * 0.92 * easeOutExpo(sub(t, 0.3, 0.75)), '#FFD54F', 3.5, fade, [12, 8], t * 5);
          drawSparks(ctx, st.sp, sub(t, 0.3, 0.94));
        }
        drawFloatingLabel(ctx, x, y - tile * 0.76, d.refunded ? 'PHÁ BUFF • +20 NL' : 'CÂU HỒN TÁC', d.refunded ? '#00838F' : '#374151', d.refunded ? '#00E5FF' : '#ECEFF1', fade, easeOutBack(sub(t, 0.32, 0.6)), tile);
      },
    },

    'wuchang:ult': {
      dur: 1450, impactAt: 0.48, shake: 1,
      setup: (d) => ({ sp: makeSparks(d.w * 0.5, d.h * 0.5, 30, ['#18FFFF', '#7E57C2', '#ECEFF1'], 1.1, 3.6, 2, 4.5, 0) }),
      draw: (ctx, t, d, st) => {
        const fade = 1 - sub(t, 0.8, 1);
        const cx = d.p1.x, cy = d.p1.y;
        const wT = easeOutExpo(sub(t, 0, 0.58));
        strokeRing(ctx, cx, cy, d.tile * 2.4 * wT, '#0E1117', d.tile * 0.24, fade * 0.85);
        strokeRing(ctx, cx, cy, d.tile * 2.2 * wT, '#18FFFF', d.tile * 0.08, fade, [18, 10], -t * 4);
        drawSparks(ctx, st.sp, sub(t, 0.22, 0.96));
        drawFloatingLabel(ctx, d.w * 0.5, d.river.y, 'KHÓA CHIÊU 2L • +6 NL', '#0E7490', '#18FFFF', fade, easeOutBack(sub(t, 0.32, 0.64)), d.tile);
      },
    },

    // 18. THIÊN CƠ LÃO NHÂN
    'oracle:skill1': {
      dur: 840, impactAt: 0.48,
      setup: (d) => ({ sp: makeSparks(d.p1.x, d.p1.y, 16, ['#FFD54F', '#4DD0E1', '#FFFFFF'], 0.7, 2.1, 2, 4, 0) }),
      draw: (ctx, t, d, st) => {
        const { x, y, tile } = d.p1;
        const fade = 1 - sub(t, 0.76, 1);
        const sT = easeOutBack(sub(t, 0, 0.44));
        drawBagua(ctx, x, y, tile * 0.62 * sT, lerp(-Math.PI * 0.5, 0, sT), '#FFD54F', '#4DD0E1', fade);
        drawSparks(ctx, st.sp, sub(t, 0.22, 0.9));
        drawFloatingLabel(ctx, x, y - tile * 0.72, 'KHÓA LỘ ẤN 2L', '#00838F', '#FFD54F', fade, sT, tile);
      },
    },

    'oracle:ult': {
      dur: 1260, impactAt: 0.58,
      setup: (d) => ({ sp: makeSparks(d.p1.x, d.p1.y, 20, ['#00E5FF', '#FFE082', '#FF5252'], 0.8, 2.6, 2, 4.2, 0) }),
      draw: (ctx, t, d, st) => {
        const p1 = d.p1;
        const p2 = d.p2 || { x: p1.x + d.tile * 2, y: p1.y, tile: d.tile };
        const fade = 1 - sub(t, 0.8, 1);
        const pT = easeInOut(sub(t, 0.14, 0.64));
        drawBagua(ctx, p1.x, p1.y, p1.tile * 0.62, t * 3, '#FFE082', '#00E5FF', fade);
        drawBagua(ctx, p2.x, p2.y, p2.tile * 0.62, -t * 3, '#FFE082', '#00E5FF', fade);
        drawQuadBeam(ctx, p1.x, p1.y, p2.x, p2.y, -p1.tile * 1.0, pT, '#00E5FF', '#FFFFFF', p1.tile * 0.12, fade);
        drawQuadBeam(ctx, p2.x, p2.y, p1.x, p1.y, -p1.tile * 1.0, pT, '#FFE082', '#FFFFFF', p1.tile * 0.12, fade);
        drawSparks(ctx, st.sp, sub(t, 0.42, 0.96));
        drawFloatingLabel(ctx, p1.x, p1.y - p1.tile * 0.72, '-35 HP', '#B71C1C', '#FFE082', fade, easeOutBack(sub(t, 0.52, 0.78)), p1.tile);
        drawFloatingLabel(ctx, p2.x, p2.y - p2.tile * 0.72, '-35 HP', '#B71C1C', '#00E5FF', fade, easeOutBack(sub(t, 0.52, 0.78)), p2.tile);
      },
    },

    // 19. SƠN THẦN HỘ PHÁP
    'stoneguard:skill1': {
      dur: 820, impactAt: 0.46, shake: 1,
      setup: (d) => ({ sp: makeSparks(d.p1.x, d.p1.y, 18, ['#FFB300', '#90A4AE', '#D7CCC8'], 0.8, 2.4, 2.5, 5, 1.2) }),
      draw: (ctx, t, d, st) => {
        const { x, y, tile } = d.p1;
        const fade = 1 - sub(t, 0.76, 1);
        const rT = easeOutBack(sub(t, 0, 0.44));
        const wh = tile * 0.88 * rT;
        const ww = tile * 0.86;
        ctx.save();
        ctx.globalAlpha = fade;
        const g = ctx.createLinearGradient(x - ww * 0.5, y - wh, x + ww * 0.5, y);
        g.addColorStop(0, '#90A4AE');
        g.addColorStop(0.55, '#546E7A');
        g.addColorStop(1, '#37474F');
        ctx.fillStyle = g;
        ctx.strokeStyle = '#FFB300';
        ctx.lineWidth = 3;
        ctx.fillRect(x - ww * 0.5, y + tile * 0.42 - wh, ww, wh);
        ctx.strokeRect(x - ww * 0.5, y + tile * 0.42 - wh, ww, wh);
        ctx.restore();
        drawSparks(ctx, st.sp, sub(t, 0.14, 0.92));
        drawFloatingLabel(ctx, x, y - tile * 0.72, 'THẠCH BÍCH 2L', '#92400E', '#FFB300', fade, rT, tile);
      },
    },

    'stoneguard:ult': {
      dur: 1200, impactAt: 0.42, shake: 2,
      setup: (d) => ({ sp: makeSparks(d.p1.x, d.p1.y, 30, ['#FFAB00', '#FF3D00', '#A1887F'], 1.3, 4.0, 2.5, 5.5, 0.8) }),
      draw: (ctx, t, d, st) => {
        const { x, y, tile } = d.p1;
        const fade = 1 - sub(t, 0.76, 1);
        const wT = easeOutExpo(sub(t, 0.08, 0.62));
        glowCircle(ctx, x, y, tile * 1.9 * wT, `rgba(255,171,0,${0.48 * fade})`, 'rgba(93,64,55,0)');
        strokeRing(ctx, x, y, tile * 1.95 * wT, '#FFAB00', tile * 0.14 * (1 - wT * 0.4), fade);
        drawCracks(ctx, x, y, tile * 1.5, wT, '#5D4037', '#FFAB00', fade);
        for (let i = 0; i < 4; i++) {
          const ang = (i * Math.PI) / 2;
          const ax = x + Math.cos(ang) * tile * (0.6 + wT * 0.9);
          const ay = y + Math.sin(ang) * tile * (0.6 + wT * 0.9);
          drawStar(ctx, ax, ay, tile * 0.16, 4, '#FFD54F', fade, ang);
        }
        drawSparks(ctx, st.sp, sub(t, 0.2, 0.96));
        drawFloatingLabel(ctx, x, y - tile * 0.84, 'ĐỊA CHẤN ĐẨY LÙI!', '#BF360C', '#FFAB00', fade, easeOutBack(sub(t, 0.28, 0.56)), tile);
      },
    },

    // 20. THIẾT KỴ THỐNG LĨNH
    'ironcavalry:skill1': {
      dur: 840, impactAt: 0.56, shake: 1,
      setup: (d) => ({ sp: makeSparks(d.p1.x, d.p1.y, 18, ['#E53935', '#FFD54F', '#FFFFFF'], 0.9, 2.8, 2, 4.2, 0) }),
      draw: (ctx, t, d, st) => {
        const p1 = d.p1;
        const p2 = d.p2 || { x: p1.x, y: p1.y + (d.movingUp ? -1 : 1) * d.tile * 2, tile: d.tile };
        const fade = 1 - sub(t, 0.78, 1);
        const cT = easeOutExpo(sub(t, 0.12, 0.58));
        drawQuadBeam(ctx, p1.x, p1.y, p2.x, p2.y, 0, cT, '#E53935', '#FFD54F', p1.tile * 0.3, fade);
        if (t > 0.45) strokeRing(ctx, p2.x, p2.y, p2.tile * 0.72 * easeOutExpo(sub(t, 0.45, 0.92)), '#FFD54F', 3.5, fade);
        drawSparks(ctx, st.sp, sub(t, 0.18, 0.92));
        drawFloatingLabel(ctx, p2.x, p2.y - p2.tile * 0.72, 'XUNG PHONG 2 Ô!', '#B71C1C', '#FFD54F', fade, easeOutBack(sub(t, 0.32, 0.62)), p2.tile);
      },
    },

    'ironcavalry:ult': {
      dur: 1120, impactAt: 0.42, shake: 2,
      setup: (d) => ({ sp: makeSparks(d.p1.x, d.p1.y, 26, ['#C62828', '#FFD54F', '#00E676'], 1.1, 3.6, 2, 5, 0) }),
      draw: (ctx, t, d, st) => {
        const fade = 1 - sub(t, 0.76, 1);
        if (d.isCounterProc) {
          const { x, y, tile } = d.p1;
          const sT = easeOutExpo(sub(t, 0.06, 0.38));
          drawQuadBeam(ctx, x - tile * 1.1, y + tile * 0.9, x + tile * 1.1, y - tile * 0.9, 0, sT, '#C62828', '#FFD54F', tile * 0.28, fade);
          drawSparks(ctx, st.sp, sub(t, 0.18, 0.94));
          drawFloatingLabel(ctx, x, y - tile * 0.72, '-70 HP PHẢN!', '#B71C1C', '#FFD54F', fade, easeOutBack(sub(t, 0.22, 0.5)), tile);
          drawFloatingLabel(ctx, x, y + tile * 0.68, '+30 NL', '#B45309', '#FFD54F', fade, easeOutBack(sub(t, 0.34, 0.62)), tile);
          if (d.p2) drawFloatingLabel(ctx, d.p2.x, d.p2.y - d.p2.tile * 0.72, '+60 HP', '#047857', '#00E676', fade, easeOutBack(sub(t, 0.34, 0.62)), d.p2.tile);
        } else {
          ctx.save();
          ctx.globalAlpha = fade;
          ctx.strokeStyle = '#FFD54F';
          ctx.lineWidth = 8;
          ctx.strokeRect(8, 8, d.w - 16, d.h - 16);
          ctx.strokeStyle = '#C62828';
          ctx.lineWidth = 4;
          ctx.strokeRect(16, 16, d.w - 32, d.h - 32);
          ctx.restore();
          drawFloatingLabel(ctx, d.w * 0.5, d.river.y, 'QUÂN LỆNH PHẢN CÔNG (2/2)', '#B71C1C', '#FFD54F', fade, easeOutBack(sub(t, 0.12, 0.44)), d.tile);
        }
      },
    },
  };

  function tileScale(d, f) {
    return Math.max(2, d.tile * f);
  }

  // ==================== PUBLIC PLAY API ====================
  function play(heroId, slot, opts = {}) {
    const def = FX[`${heroId}:${slot}`];
    const containerEl = opts.containerEl || document.getElementById('board-cinema-fx');
    if (!def || !containerEl) {
      opts.onImpact?.();
      opts.onDone?.();
      return;
    }

    const { w, h } = getOverlayBox(containerEl);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const rows = opts.rows || 10;
    const cols = opts.cols || 9;
    const isFlipped = typeof opts.isFlipped === 'boolean' ? opts.isFlipped : Boolean(window.__isBoardFlipped?.());
    const side = opts.side || 'chess';
    const movingUp = (side === 'chess') !== isFlipped;

    const toPx = (pt) => {
      if (!pt) return null;
      return getCellMetrics(containerEl, pt.r, pt.c, rows, cols, isFlipped);
    };

    const p1 = toPx(opts.p1) || { x: w * 0.5, y: h * 0.5, tile: Math.min(w / cols, h / rows) };
    const p2 = toPx(opts.p2);
    const river = getRiverCenter(containerEl, rows, cols);
    const data = {
      w, h, tile: p1.tile, side, movingUp, p1, p2, river,
      targets: (opts.targets || []).map(toPx).filter(Boolean),
      allies: (opts.allies || []).map(toPx).filter(Boolean),
      missed: Boolean(opts.missed),
      refunded: Boolean(opts.refunded),
      isCounterProc: Boolean(opts.isCounterProc),
    };

    // Clear previous demo canvas so loops stay crisp
    if (containerEl.id === 'sdm-cinema-fx') {
      containerEl.innerHTML = '';
    }

    const canvas = document.createElement('canvas');
    canvas.className = 'vfx40-canvas';
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    containerEl.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      canvas.remove();
      opts.onImpact?.();
      opts.onDone?.();
      return;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const stateObj = def.setup ? def.setup(data) : {};
    const impactRatio = typeof opts.impactRatio === 'number' ? opts.impactRatio : (def.impactAt || 0.45);
    let impactFired = false;
    const start = performance.now();

    function frame(now) {
      const t = clamp01((now - start) / def.dur);
      ctx.clearRect(0, 0, w, h);
      def.draw(ctx, t, data, stateObj);

      if (!impactFired && t >= impactRatio) {
        impactFired = true;
        if (def.shake) microShake(containerEl, def.shake >= 2);
        opts.onImpact?.();
      }
      if (t < 1) {
        requestAnimationFrame(frame);
      } else {
        if (canvas.parentNode === containerEl) canvas.remove();
        opts.onDone?.();
      }
    }
    requestAnimationFrame(frame);
  }

  function getDuration(heroId, slot) {
    return FX[`${heroId}:${slot}`]?.dur || 1000;
  }

  window.HeroVFX40 = {
    play,
    getDuration,
    microShake,
    getCellMetrics,
  };
})();
