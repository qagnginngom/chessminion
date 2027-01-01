// ==================== ĐÔNG TÂY ĐỐI QUYẾT v16.0.0: 40-SKILL BESPOKE ANIMATED VFX ENGINE ====================
// Implements all 40 skills (20 Heroes × 2 Skills) from Mô tả chiêu thức.md & chessminion_40_VFX_pack
// Pure lightweight SVG + CSS Keyframes (60 FPS mobile-ready, auto-cleaned DOM nodes, micro-shake, floating combat text)
(() => {
  'use strict';

  const NS_DUR_PAD = 80;

  // Map board (r, c) to percentage center (0..100) respecting board flip
  function cellToPct(r, c, rows, cols, isFlipped) {
    const vr = isFlipped ? (rows - 1 - r) : r;
    const vc = isFlipped ? (cols - 1 - c) : c;
    return {
      x: ((vc + 0.5) / cols) * 100,
      y: ((vr + 0.5) / rows) * 100,
    };
  }

  // Trigger brief micro-shake on the board container (only for Ults / heavy impacts)
  function microShake(containerEl, strong = false) {
    const host = containerEl?.closest('.board-wrap, .sdm-stage');
    if (!host) return;
    const cls = strong ? 'vfx40-shake-heavy' : 'vfx40-shake-light';
    host.classList.remove('vfx40-shake-light', 'vfx40-shake-heavy');
    void host.offsetWidth;
    host.classList.add(cls);
    setTimeout(() => host.classList.remove(cls), strong ? 280 : 200);
  }

  // Spawn an auto-cleaned DOM node inside containerEl
  function mountNode(containerEl, className, html, durationMs, styleObj = null) {
    if (!containerEl) return null;
    const el = document.createElement('div');
    el.className = className;
    if (styleObj) Object.assign(el.style, styleObj);
    el.innerHTML = html;
    containerEl.appendChild(el);
    setTimeout(() => { if (el.parentNode === containerEl) el.remove(); }, durationMs + NS_DUR_PAD);
    return el;
  }

  // Spawn floating combat number / badge at (pctX, pctY)
  function spawnFloatText(containerEl, x, y, text, tone = 'dmg', delayMs = 0, durMs = 900) {
    if (!containerEl || !text) return;
    setTimeout(() => {
      mountNode(
        containerEl,
        `vfx40-float tone-${tone}`,
        `<span>${text}</span>`,
        durMs,
        { left: `${x}%`, top: `${y}%` }
      );
    }, delayMs);
  }

  // Helper: SVG canvas covering full container (viewBox 0 0 1000 1000)
  function mountSvg(containerEl, className, innerSvg, durationMs) {
    return mountNode(
      containerEl,
      `vfx40-svg-layer ${className}`,
      `<svg viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">${innerSvg}</svg>`,
      durationMs
    );
  }

  // Convert pct (0..100) to SVG 0..1000 coord
  const S = (pct) => (pct * 10).toFixed(1);

  // Build quadratic Bezier path between 2 SVG points with perpendicular bend
  function quadPath(x1, y1, x2, y2, bend = 120) {
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const cx = mx - (dy / len) * bend;
    const cy = my + (dx / len) * bend;
    return `M${x1.toFixed(1)},${y1.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`;
  }

  // ==================== ALL 40 BESPOKE SKILL VFX SEQUENCES ====================
  const SKILLS = {
    // -------------------- 01. LỮ BỐ --------------------
    'lubu:skill1': (el, ctx) => {
      const p = ctx.p1;
      const x = p.x * 10, y = p.y * 10;
      const dir = ctx.side === 'chess' ? -115 : 115;
      mountSvg(el, 'vfx40-lubu-s1', `
        <defs>
          <linearGradient id="lbG" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#FFD54F"/><stop offset="55%" stop-color="#FF8F00"/><stop offset="100%" stop-color="#E53935"/></linearGradient>
        </defs>
        <g class="v40-halberd-wrap" style="transform-origin:${x}px ${y}px">
          <circle cx="${x}" cy="${y}" r="62" fill="none" stroke="url(#lbG)" stroke-width="9" stroke-dasharray="64 26"/>
          <path d="M${x - 68},${y - 46} Q${x - 20},${y - 78} ${x + 18},${y - 54} L${x - 42},${y - 20} Z" fill="url(#lbG)"/>
          <path d="M${x + 68},${y + 46} Q${x + 20},${y + 78} ${x - 18},${y + 54} L${x + 42},${y + 20} Z" fill="url(#lbG)"/>
        </g>
        <g class="v40-guide-arrow">
          <line x1="${x}" y1="${y + dir * 0.45}" x2="${x}" y2="${y + dir}" stroke="url(#lbG)" stroke-width="11" stroke-linecap="round"/>
          <polygon points="${x},${y + dir * 1.24} ${x - 20},${y + dir * 0.9} ${x + 20},${y + dir * 0.9}" fill="#FFD54F"/>
          <circle cx="${x}" cy="${y + dir * 1.25}" r="34" fill="none" stroke="#FFD54F" stroke-width="4" stroke-dasharray="14 8"/>
        </g>
      `, 980);
      spawnFloatText(el, p.x, p.y - 6, 'CHIẾN HỒN', 'buff', 180, 780);
    },

    'lubu:ult': (el, ctx) => {
      microShake(el, false);
      const pts = ctx.allies?.length >= 2 ? ctx.allies.slice(0, 5) : [{ x: 25, y: 72 }, { x: 50, y: 50 }, { x: 75, y: 72 }];
      const ribbon = pts.map((pt, i) => `${i === 0 ? 'M' : 'L'}${S(pt.x)},${S(pt.y)}`).join(' ');
      const rings = pts.map((pt) => `
        <circle cx="${S(pt.x)}" cy="${S(pt.y)}" r="56" fill="none" stroke="#FFC107" stroke-width="6" class="v40-pop-ring" style="transform-origin:${S(pt.x)}px ${S(pt.y)}px"/>
        <circle cx="${S(pt.x)}" cy="${S(pt.y)}" r="44" fill="none" stroke="#E53935" stroke-width="4" stroke-dasharray="16 8"/>
      `).join('');
      mountSvg(el, 'vfx40-lubu-ult', `
        <rect x="0" y="0" width="1000" height="1000" fill="rgba(25,5,5,0.22)"/>
        <path d="${ribbon}" fill="none" stroke="#FFC107" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" class="v40-draw-line" opacity="0.88"/>
        <path d="${ribbon}" fill="none" stroke="#FFF8E1" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" class="v40-draw-line"/>
        ${rings}
        <g class="v40-x2-pop" style="transform-origin:500px 480px">
          <text x="500" y="510" text-anchor="middle" font-size="170" font-weight="900" fill="#FFC107" stroke="#C62828" stroke-width="10">×2</text>
          <text x="500" y="565" text-anchor="middle" font-size="38" font-weight="900" fill="#FFF8E1">VÔ SONG LOẠN VŨ</text>
        </g>
      `, 1400);
    },

    // -------------------- 02. HẮC LONG ĐẾ VƯƠNG --------------------
    'dragonlord:skill1': (el, ctx) => {
      const p = ctx.p1;
      const x = p.x * 10, y = p.y * 10;
      const dir = ctx.side === 'chess' ? -1 : 1;
      mountSvg(el, 'vfx40-dragon-s1', `
        <g class="v40-wave-out" style="transform-origin:${x}px ${y}px">
          <circle cx="${x}" cy="${y}" r="88" fill="none" stroke="#8E24AA" stroke-width="12" stroke-dasharray="28 14"/>
          <circle cx="${x}" cy="${y}" r="58" fill="none" stroke="#CE93D8" stroke-width="6"/>
        </g>
        <g class="v40-push-arrows">
          <polyline points="${x - 30},${y + dir * 20} ${x},${y + dir * 75} ${x + 30},${y + dir * 20}" fill="none" stroke="#CE93D8" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
          <polyline points="${x - 24},${y + dir * 55} ${x},${y + dir * 105} ${x + 24},${y + dir * 55}" fill="none" stroke="#FFD54F" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
        </g>
      `, 950);
      spawnFloatText(el, p.x, p.y - 7, 'ĐẨY LÙI + CHOÁNG', 'cc', 240, 820);
    },

    'dragonlord:ult': (el, ctx) => {
      const p = ctx.p1;
      const x = p.x * 10, y = p.y * 10;
      setTimeout(() => microShake(el, true), 520);
      mountSvg(el, 'vfx40-dragon-ult', `
        <defs>
          <radialGradient id="bhG" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#0B0714"/><stop offset="55%" stop-color="#6A1B9A"/><stop offset="85%" stop-color="#D500F9" stop-opacity="0.7"/><stop offset="100%" stop-color="#0B0714" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect x="0" y="0" width="1000" height="1000" fill="rgba(11,7,20,0.38)"/>
        <circle cx="${x}" cy="${y}" r="115" fill="url(#bhG)" class="v40-bh-spin" style="transform-origin:${x}px ${y}px"/>
        <path d="M80,80 Q${x * 0.6},${y * 0.45} ${x},${y}" fill="none" stroke="#6A1B9A" stroke-width="48" stroke-linecap="round" class="v40-dragon-swoop" opacity="0.85"/>
        <path d="M80,80 Q${x * 0.6},${y * 0.45} ${x},${y}" fill="none" stroke="#D500F9" stroke-width="18" stroke-linecap="round" class="v40-dragon-swoop"/>
        <path d="M80,80 Q${x * 0.6},${y * 0.45} ${x},${y}" fill="none" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" class="v40-dragon-swoop"/>
        <circle cx="${x}" cy="${y}" r="130" fill="none" stroke="#D500F9" stroke-width="10" class="v40-impact-ring" style="transform-origin:${x}px ${y}px"/>
      `, 1550);
      spawnFloatText(el, p.x, p.y - 8, 'THÔN THIÊN!', 'dmg', 560, 950);
    },

    // -------------------- 03. HUYẾT MA BÁ TƯỚC --------------------
    'vampire:skill1': (el, ctx) => {
      const p1 = ctx.p1;
      const p2 = ctx.p2 || { x: Math.min(85, p1.x + 25), y: Math.min(85, p1.y + 30) };
      const x1 = p1.x * 10, y1 = p1.y * 10, x2 = p2.x * 10, y2 = p2.y * 10;
      const path = quadPath(x1, y1, x2, y2, 130);
      mountSvg(el, 'vfx40-vamp-s1', `
        <defs>
          <linearGradient id="vpG" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#FF1744"/><stop offset="65%" stop-color="#FF8A80"/><stop offset="100%" stop-color="#69F0AE"/></linearGradient>
        </defs>
        <g class="v40-fangs" style="transform-origin:${x1}px ${y1}px">
          <path d="M${x1 - 55},${y1 - 38} Q${x1 - 24},${y1 - 6} ${x1 - 12},${y1 + 26} Q${x1 - 34},${y1 - 4} ${x1 - 48},${y1 - 26} Z" fill="#FF1744"/>
          <path d="M${x1 + 55},${y1 - 38} Q${x1 + 24},${y1 - 6} ${x1 + 12},${y1 + 26} Q${x1 + 34},${y1 - 4} ${x1 + 48},${y1 - 26} Z" fill="#FF1744"/>
        </g>
        <path d="${path}" fill="none" stroke="url(#vpG)" stroke-width="14" stroke-linecap="round" class="v40-draw-line"/>
        <circle cx="${x2}" cy="${y2}" r="66" fill="none" stroke="#69F0AE" stroke-width="8" class="v40-impact-ring" style="transform-origin:${x2}px ${y2}px"/>
      `, 1150);
      spawnFloatText(el, p1.x, p1.y - 6, '-60 HP', 'dmg', 120, 820);
      spawnFloatText(el, p2.x, p2.y - 6, '+60 HP', 'heal', 560, 820);
    },

    'vampire:ult': (el, ctx) => {
      microShake(el, false);
      const targets = ctx.targets?.length ? ctx.targets : [{ x: 30, y: 28 }, { x: 50, y: 28 }, { x: 70, y: 28 }];
      const allies = ctx.allies?.length ? ctx.allies.slice(0, 3) : [{ x: 32, y: 74 }, { x: 68, y: 74 }];
      const beamsIn = targets.map((t) => `<path d="${quadPath(t.x * 10, t.y * 10, 500, 500, 80)}" fill="none" stroke="#FF5252" stroke-width="10" class="v40-draw-line"/>`).join('');
      const beamsOut = allies.map((a) => `<path d="${quadPath(500, 500, a.x * 10, a.y * 10, -80)}" fill="none" stroke="#69F0AE" stroke-width="10" class="v40-draw-line"/>`).join('');
      mountSvg(el, 'vfx40-vamp-ult', `
        <defs>
          <radialGradient id="bmG" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#FF5252" stop-opacity="0.72"/><stop offset="68%" stop-color="#880E4F" stop-opacity="0.58"/><stop offset="100%" stop-color="#880E4F" stop-opacity="0"/></radialGradient>
        </defs>
        <circle cx="500" cy="500" r="175" fill="url(#bmG)" stroke="#FF5252" stroke-width="5" class="v40-pop-ring" style="transform-origin:500px 500px"/>
        ${beamsIn}
        ${beamsOut}
      `, 1500);
      targets.forEach((t) => spawnFloatText(el, t.x, t.y - 6, '-55', 'dmg', 320, 820));
      allies.forEach((a) => spawnFloatText(el, a.x, a.y - 6, '+HP', 'heal', 740, 820));
    },

    // -------------------- 04. CUỒNG CHIẾN BẠO VƯƠNG --------------------
    'berserker:skill1': (el, ctx) => {
      const p = ctx.p1;
      const x = p.x * 10, y = p.y * 10;
      microShake(el, false);
      mountSvg(el, 'vfx40-berk-s1', `
        <circle cx="${x}" cy="${y}" r="160" fill="rgba(255,109,0,0.16)" stroke="#FFD600" stroke-width="12" class="v40-impact-ring" style="transform-origin:${x}px ${y}px"/>
        <circle cx="${x}" cy="${y}" r="120" fill="none" stroke="#D50000" stroke-width="8" stroke-dasharray="24 14" class="v40-impact-ring" style="transform-origin:${x}px ${y}px"/>
      `, 1000);
      spawnFloatText(el, p.x, p.y - 7, 'CUỒNG NỘ 2L!', 'buff', 200, 850);
    },

    'berserker:ult': (el, ctx) => {
      microShake(el, true);
      const targets = ctx.targets?.length ? ctx.targets : [{ x: 30, y: 26 }, { x: 70, y: 26 }];
      const cracks = targets.map((t) => {
        const x = t.x * 10, y = t.y * 10;
        return `
          <g class="v40-crack-burst" style="transform-origin:${x}px ${y}px">
            <circle cx="${x}" cy="${y}" r="88" fill="rgba(255,61,0,0.28)"/>
            <polyline points="${x - 85},${y - 30} ${x - 28},${y - 8} ${x},${y} ${x + 35},${y + 18} ${x + 90},${y + 8}" fill="none" stroke="#FFAB00" stroke-width="9"/>
            <polyline points="${x - 20},${y - 85} ${x + 8},${y - 25} ${x},${y} ${x - 16},${y + 42} ${x + 10},${y + 90}" fill="none" stroke="#FF3D00" stroke-width="9"/>
          </g>
        `;
      }).join('');
      mountSvg(el, 'vfx40-berk-ult', cracks, 1350);
      targets.forEach((t) => spawnFloatText(el, t.x, t.y - 7, '-100 HP!', 'dmg', 360, 900));
    },

    // -------------------- 05. KIẾM VƯƠNG VALKYRIE --------------------
    'valkyrie:skill1': (el, ctx) => {
      const p = ctx.p1;
      const x = p.x * 10, y = p.y * 10;
      mountSvg(el, 'vfx40-valk-s1', `
        <g class="v40-pop-ring" style="transform-origin:${x}px ${y}px">
          <circle cx="${x}" cy="${y}" r="66" fill="rgba(236,239,241,0.22)" stroke="#ECEFF1" stroke-width="8"/>
          <line x1="${x - 48}" y1="${y - 48}" x2="${x + 48}" y2="${y + 48}" stroke="#FFD180" stroke-width="7" stroke-linecap="round"/>
          <line x1="${x + 48}" y1="${y - 48}" x2="${x - 48}" y2="${y + 48}" stroke="#FF5252" stroke-width="7" stroke-linecap="round"/>
        </g>
      `, 800);
      spawnFloatText(el, p.x, p.y - 7, 'KHIÊN PHẢN KIẾM', 'cc', 140, 750);
    },

    'valkyrie:ult': (el, ctx) => {
      const p = ctx.p1;
      const x = p.x * 10, y = p.y * 10;
      setTimeout(() => microShake(el, true), 340);
      const allies = ctx.allies?.length ? ctx.allies.slice(0, 2) : [];
      const rays = allies.map((a) => `<path d="${quadPath(x, y - 40, a.x * 10, a.y * 10, 80)}" fill="none" stroke="#FFE082" stroke-width="8" class="v40-draw-line"/>`).join('');
      mountSvg(el, 'vfx40-valk-ult', `
        <g class="v40-sky-drop">
          <polygon points="${x},${y + 38} ${x - 24},${y - 160} ${x},${y - 240} ${x + 24},${y - 160}" fill="#FFE082" stroke="#FFFFFF" stroke-width="5"/>
          <rect x="${x - 52}" y="${y - 175}" width="104" height="16" rx="6" fill="#FFD54F" stroke="#FFFFFF" stroke-width="3"/>
        </g>
        <circle cx="${x}" cy="${y}" r="96" fill="rgba(79,195,247,0.22)" stroke="#4FC3F7" stroke-width="9" class="v40-impact-ring" style="transform-origin:${x}px ${y}px"/>
        ${rays}
      `, 1300);
      spawnFloatText(el, p.x, p.y - 8, 'ĐÓNG BĂNG 2L', 'cc', 420, 850);
    },

    // -------------------- 06. BĂNG HOÀNG TUYẾT CƠ --------------------
    'frostqueen:skill1': (el, ctx) => {
      const p = ctx.p1;
      const x = p.x * 10, y = p.y * 10;
      mountSvg(el, 'vfx40-frost-s1', `
        <g class="v40-pop-ring" style="transform-origin:${x}px ${y}px" stroke="#26C6DA" stroke-width="6" fill="none">
          <circle cx="${x}" cy="${y}" r="56" stroke-dasharray="12 8"/>
          <line x1="${x}" y1="${y - 54}" x2="${x}" y2="${y + 54}"/>
          <line x1="${x - 46}" y1="${y - 28}" x2="${x + 46}" y2="${y + 28}"/>
          <line x1="${x + 46}" y1="${y - 28}" x2="${x - 46}" y2="${y + 28}"/>
        </g>
      `, 750);
      spawnFloatText(el, p.x, p.y - 6, 'BẪY BĂNG', 'cc', 140, 720);
    },

    'frostqueen:ult': (el, ctx) => {
      microShake(el, false);
      const cy = ctx.side === 'chess' ? 720 : 280;
      const targets = ctx.targets?.length ? ctx.targets : [{ x: 35, y: 45 }, { x: 65, y: 45 }];
      const beams = targets.map((t) => `<path d="${quadPath(500, cy, t.x * 10, t.y * 10, 60)}" fill="none" stroke="#80DEEA" stroke-width="10" class="v40-draw-line"/>`).join('');
      mountSvg(el, 'vfx40-frost-ult', `
        <circle cx="500" cy="${cy}" r="290" fill="rgba(2,136,209,0.14)" stroke="#80DEEA" stroke-width="7" stroke-dasharray="28 14" class="v40-pop-ring" style="transform-origin:500px ${cy}px"/>
        ${beams}
      `, 1400);
      targets.forEach((t) => spawnFloatText(el, t.x, t.y - 7, 'ĐÓNG BĂNG!', 'cc', 360, 820));
    },

    // -------------------- 07. THÁNH KỴ SĨ QUANG MINH --------------------
    'paladin:skill1': (el, ctx) => {
      const p = ctx.p1;
      const x = p.x * 10, y = p.y * 10;
      mountSvg(el, 'vfx40-pala-s1', `
        <g class="v40-pop-ring" style="transform-origin:${x}px ${y}px">
          <circle cx="${x}" cy="${y}" r="64" fill="rgba(255,236,179,0.28)" stroke="#FFD54F" stroke-width="8"/>
          <path d="M${x - 72},${y + 10} Q${x - 95},${y - 25} ${x - 42},${y - 36}" fill="none" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round"/>
          <path d="M${x + 72},${y + 10} Q${x + 95},${y - 25} ${x + 42},${y - 36}" fill="none" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round"/>
        </g>
      `, 820);
      spawnFloatText(el, p.x, p.y - 7, '+30 HP & KHIÊN', 'heal', 180, 780);
    },

    'paladin:ult': (el, ctx) => {
      const p = ctx.p1;
      const x = p.x * 10, y = p.y * 10;
      mountSvg(el, 'vfx40-pala-ult', `
        <defs>
          <linearGradient id="plBeam" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.1"/><stop offset="50%" stop-color="#FFF176" stop-opacity="0.72"/><stop offset="100%" stop-color="#FFB300" stop-opacity="0.88"/></linearGradient>
        </defs>
        <rect x="${x - 58}" y="0" width="116" height="${y + 40}" fill="url(#plBeam)" class="v40-pillar" style="transform-origin:${x}px ${y}px"/>
        <circle cx="${x}" cy="${y}" r="88" fill="none" stroke="#FFF176" stroke-width="9" class="v40-impact-ring" style="transform-origin:${x}px ${y}px"/>
      `, 1550);
      spawnFloatText(el, p.x, p.y - 8, 'PHỤC SINH!', 'buff', 420, 920);
    },

    // -------------------- 08. THÁNH NỮ DƯỢC SƯ --------------------
    'healer:skill1': (el, ctx) => {
      const p = ctx.p1;
      const x = p.x * 10, y = p.y * 10;
      mountSvg(el, 'vfx40-heal-s1', `
        <g class="v40-pop-ring" style="transform-origin:${x}px ${y}px" fill="rgba(185,246,202,0.34)" stroke="#00E676" stroke-width="5">
          <ellipse cx="${x}" cy="${y - 42}" rx="18" ry="32"/>
          <ellipse cx="${x}" cy="${y + 42}" rx="18" ry="32"/>
          <ellipse cx="${x - 42}" cy="${y}" rx="32" ry="18"/>
          <ellipse cx="${x + 42}" cy="${y}" rx="32" ry="18"/>
        </g>
      `, 950);
      spawnFloatText(el, p.x, p.y - 7, '100% HP • GIẢI ĐỘC', 'heal', 180, 820);
    },

    'healer:ult': (el, ctx) => {
      const cy = ctx.side === 'chess' ? 760 : 240;
      mountSvg(el, 'vfx40-heal-ult', `
        <circle cx="500" cy="${cy}" r="420" fill="rgba(29,233,182,0.12)" stroke="#1DE9B6" stroke-width="12" class="v40-impact-ring" style="transform-origin:500px ${cy}px"/>
        <circle cx="500" cy="${cy}" r="280" fill="none" stroke="#69F0AE" stroke-width="8" class="v40-impact-ring" style="transform-origin:500px ${cy}px"/>
      `, 1450);
      spawnFloatText(el, 50, cy / 10 - 6, '+65% MAX HP • +50 MAX ×2', 'heal', 260, 960);
    },

    // -------------------- 09. TỀ THIÊN NGỘ KHÔNG --------------------
    'wukong:skill1': (el, ctx) => {
      const p1 = ctx.p1;
      const p2 = ctx.p2 || { x: Math.min(85, p1.x + 20), y: Math.max(15, p1.y - 20) };
      const arc = quadPath(p1.x * 10, p1.y * 10, p2.x * 10, p2.y * 10, -140);
      mountSvg(el, 'vfx40-wk-s1', `
        <path d="${arc}" fill="none" stroke="#FFD54F" stroke-width="16" stroke-dasharray="22 14" stroke-linecap="round" class="v40-draw-line"/>
        <circle cx="${S(p1.x)}" cy="${S(p1.y)}" r="54" fill="rgba(255,253,231,0.45)" stroke="#FFD54F" stroke-width="6"/>
        <circle cx="${S(p2.x)}" cy="${S(p2.y)}" r="66" fill="none" stroke="#FFD54F" stroke-width="8" class="v40-impact-ring" style="transform-origin:${S(p2.x)}px ${S(p2.y)}px"/>
      `, 920);
      spawnFloatText(el, p1.x, p1.y - 6, '-20 HP', 'dmg', 80, 720);
      spawnFloatText(el, p2.x, p2.y - 6, 'CÂN ĐẨU VÂN!', 'buff', 380, 780);
    },

    'wukong:ult': (el, ctx) => {
      const p = ctx.p1;
      const x = p.x * 10, y = p.y * 10;
      mountSvg(el, 'vfx40-wk-ult', `
        <circle cx="${x}" cy="${y}" r="94" fill="rgba(255,193,7,0.34)" stroke="#FFC107" stroke-width="10" stroke-dasharray="32 14" class="v40-bh-spin" style="transform-origin:${x}px ${y}px"/>
        <circle cx="${x}" cy="${y}" r="60" fill="rgba(255,255,255,0.65)" class="v40-impact-ring" style="transform-origin:${x}px ${y}px"/>
      `, 1200);
      spawnFloatText(el, p.x, p.y - 8, 'HÓA XE (3 LƯỢT)!', 'buff', 340, 880);
    },

    // -------------------- 10. PHONG KIẾM LÃNG KHÁCH --------------------
    'ronin:skill1': (el, ctx) => {
      const p1 = ctx.p1;
      const p2 = ctx.p2 || { x: 70, y: 30 };
      const topArc = quadPath(p1.x * 10, p1.y * 10, p2.x * 10, p2.y * 10, -135);
      const botArc = quadPath(p2.x * 10, p2.y * 10, p1.x * 10, p1.y * 10, -135);
      mountSvg(el, 'vfx40-ronin-s1', `
        <path d="${topArc}" fill="none" stroke="#1DE9B6" stroke-width="12" stroke-linecap="round" class="v40-draw-line"/>
        <path d="${botArc}" fill="none" stroke="#80D8FF" stroke-width="12" stroke-linecap="round" class="v40-draw-line"/>
        <circle cx="${S(p1.x)}" cy="${S(p1.y)}" r="54" fill="none" stroke="#1DE9B6" stroke-width="7"/>
        <circle cx="${S(p2.x)}" cy="${S(p2.y)}" r="54" fill="none" stroke="#80D8FF" stroke-width="7"/>
      `, 880);
      spawnFloatText(el, (p1.x + p2.x) / 2, (p1.y + p2.y) / 2, 'HOÁN ẢNH!', 'cc', 240, 720);
    },

    'ronin:ult': (el) => {
      mountSvg(el, 'vfx40-ronin-ult', `
        <path d="M40,260 Q500,180 960,260" fill="none" stroke="#00E5FF" stroke-width="18" stroke-linecap="round" class="v40-draw-line"/>
        <path d="M40,500 Q500,420 960,500" fill="none" stroke="#E0F7FA" stroke-width="22" stroke-linecap="round" class="v40-draw-line"/>
        <path d="M40,740 Q500,660 960,740" fill="none" stroke="#00E5FF" stroke-width="18" stroke-linecap="round" class="v40-draw-line"/>
      `, 1150);
      spawnFloatText(el, 50, 48, 'TRẢM PHONG • 2 LƯỢT!', 'cc', 260, 880);
    },

    // -------------------- 11. TIÊN TÔN VƯƠNG LÂM --------------------
    'cultivator:skill1': (el, ctx) => {
      const p = ctx.p1;
      const x = p.x * 10, y = p.y * 10;
      mountSvg(el, 'vfx40-cult-s1', `
        <g class="v40-seal-slam" style="transform-origin:${x}px ${y}px">
          <circle cx="${x}" cy="${y}" r="66" fill="rgba(38,166,154,0.18)" stroke="#26A69A" stroke-width="7" stroke-dasharray="18 8"/>
          <polygon points="${x - 52},${y - 52} ${x - 36},${y - 52} ${x - 44},${y - 28}" fill="#FFE082"/>
          <polygon points="${x + 52},${y - 52} ${x + 36},${y - 52} ${x + 44},${y - 28}" fill="#FFE082"/>
          <polygon points="${x - 52},${y + 52} ${x - 36},${y + 52} ${x - 44},${y + 28}" fill="#FFE082"/>
          <polygon points="${x + 52},${y + 52} ${x + 36},${y + 52} ${x + 44},${y + 28}" fill="#FFE082"/>
        </g>
      `, 880);
      spawnFloatText(el, p.x, p.y - 7, 'CẤM CHẾ ẤN 1L', 'cc', 220, 760);
    },

    'cultivator:ult': (el, ctx) => {
      const targets = ctx.targets?.length ? ctx.targets : [{ x: 30, y: 26 }, { x: 70, y: 26 }];
      const seals = targets.map((t) => `<circle cx="${S(t.x)}" cy="${S(t.y)}" r="66" fill="rgba(77,182,172,0.22)" stroke="#4DB6AC" stroke-width="8" stroke-dasharray="18 8" class="v40-seal-slam" style="transform-origin:${S(t.x)}px ${S(t.y)}px"/>`).join('');
      const ally = ctx.p2 || { x: 50, y: 74 };
      mountSvg(el, 'vfx40-cult-ult', `
        ${seals}
        <rect x="${ally.x * 10 - 52}" y="${ally.y * 10 - 52}" width="104" height="104" rx="12" fill="rgba(255,213,79,0.24)" stroke="#FFD54F" stroke-width="8" class="v40-pop-ring" style="transform-origin:${S(ally.x)}px ${S(ally.y)}px"/>
      `, 1300);
      spawnFloatText(el, ally.x, ally.y - 7, 'Ô ×2 LỰC!', 'buff', 420, 820);
    },

    // -------------------- 12. THỜI KHÔNG PHÁP SƯ --------------------
    'archmage:skill1': (el, ctx) => {
      const p1 = ctx.p1 || { x: 32, y: 38 };
      const p2 = ctx.p2 || { x: 68, y: 62 };
      mountSvg(el, 'vfx40-arch-s1', `
        <g class="v40-pop-ring" style="transform-origin:${S(p1.x)}px ${S(p1.y)}px">
          <circle cx="${S(p1.x)}" cy="${S(p1.y)}" r="64" fill="rgba(69,39,160,0.34)" stroke="#FFD54F" stroke-width="7"/>
          <circle cx="${S(p1.x)}" cy="${S(p1.y)}" r="46" fill="none" stroke="#00B0FF" stroke-width="6" stroke-dasharray="16 10"/>
        </g>
        <g class="v40-pop-ring" style="transform-origin:${S(p2.x)}px ${S(p2.y)}px">
          <circle cx="${S(p2.x)}" cy="${S(p2.y)}" r="64" fill="rgba(69,39,160,0.34)" stroke="#FFD54F" stroke-width="7"/>
          <circle cx="${S(p2.x)}" cy="${S(p2.y)}" r="46" fill="none" stroke="#00B0FF" stroke-width="6" stroke-dasharray="16 10"/>
        </g>
      `, 980);
      spawnFloatText(el, 50, 48, 'MỞ CỔNG THỜI KHÔNG', 'cc', 240, 780);
    },

    'archmage:ult': (el) => {
      // Uses the v14.0.0 Roman Clockwork + adds "+1 LƯỢT" badge!
      spawnFloatText(el, 50, 26, '+1 LƯỢT (CẤM CHIẾU BÍ)', 'cc', 220, 1250);
    },

    // -------------------- 13. ẢNH SƯ TỐI THƯỢNG --------------------
    'shadow:skill1': (el, ctx) => {
      const p = ctx.p1;
      const x = p.x * 10, y = p.y * 10;
      mountSvg(el, 'vfx40-shad-s1', `
        <g class="v40-pop-ring" style="transform-origin:${x}px ${y}px">
          <circle cx="${x}" cy="${y}" r="54" fill="rgba(13,9,20,0.52)" stroke="#E040FB" stroke-width="6" stroke-dasharray="14 8"/>
          <ellipse cx="${x}" cy="${y}" rx="28" ry="14" fill="none" stroke="#E040FB" stroke-width="5"/>
          <circle cx="${x}" cy="${y}" r="7" fill="#E040FB"/>
        </g>
      `, 750);
      spawnFloatText(el, p.x, p.y - 6, 'ÁM ẢNH BẪY', 'cc', 140, 680);
    },

    'shadow:ult': (el, ctx) => {
      const p = ctx.p1;
      const x = p.x * 10, y = p.y * 10;
      setTimeout(() => microShake(el, true), 180);
      mountSvg(el, 'vfx40-shad-ult', `
        <line x1="${x - 135}" y1="${y + 135}" x2="${x + 135}" y2="${y - 135}" stroke="#050508" stroke-width="30" stroke-linecap="round" class="v40-slash-fast"/>
        <line x1="${x - 135}" y1="${y + 135}" x2="${x + 135}" y2="${y - 135}" stroke="#D500F9" stroke-width="14" stroke-linecap="round" class="v40-slash-fast"/>
        <line x1="${x - 135}" y1="${y + 135}" x2="${x + 135}" y2="${y - 135}" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" class="v40-slash-fast"/>
      `, 880);
      spawnFloatText(el, p.x, p.y - 8, '-120 HP!', 'dmg', 220, 820);
    },

    // -------------------- 14. HỎA VIÊM NỮ ĐẾ --------------------
    'empress:skill1': (el, ctx) => {
      const p = ctx.p1;
      const x = p.x * 10, y = p.y * 10;
      mountSvg(el, 'vfx40-emp-s1', `
        <rect x="${x - 54}" y="${y - 54}" width="108" height="108" rx="10" fill="rgba(216,67,21,0.34)" stroke="#FFD600" stroke-width="8" class="v40-pop-ring" style="transform-origin:${x}px ${y}px"/>
      `, 800);
      spawnFloatText(el, p.x, p.y - 6, 'HỎA ẤN 3L', 'dmg', 140, 740);
    },

    'empress:ult': (el, ctx) => {
      microShake(el, true);
      const p1 = ctx.p1;
      const p2 = ctx.p2 || { x: Math.min(82, p1.x + 28), y: p1.y };
      const wing = quadPath(p1.x * 10, p1.y * 10, p2.x * 10, p2.y * 10, -140);
      mountSvg(el, 'vfx40-emp-ult', `
        <path d="${wing}" fill="none" stroke="#FF3D00" stroke-width="34" stroke-linecap="round" class="v40-draw-line" opacity="0.82"/>
        <path d="${wing}" fill="none" stroke="#FFC400" stroke-width="14" stroke-linecap="round" class="v40-draw-line"/>
        <circle cx="${S(p1.x)}" cy="${S(p1.y)}" r="76" fill="rgba(255,61,0,0.32)" stroke="#FFC400" stroke-width="8" class="v40-impact-ring" style="transform-origin:${S(p1.x)}px ${S(p1.y)}px"/>
        <circle cx="${S(p2.x)}" cy="${S(p2.y)}" r="76" fill="rgba(255,61,0,0.32)" stroke="#FFC400" stroke-width="8" class="v40-impact-ring" style="transform-origin:${S(p2.x)}px ${S(p2.y)}px"/>
      `, 1450);
      spawnFloatText(el, p1.x, p1.y - 7, '-45 HP • VỆT LỬA', 'dmg', 380, 880);
      if (ctx.p2) spawnFloatText(el, p2.x, p2.y - 7, '-45 HP • VỆT LỬA', 'dmg', 460, 880);
    },

    // -------------------- 15. LÔI THẦN CHẤN THIÊN --------------------
    'thunderlord:skill1': (el, ctx) => {
      const p = ctx.p1;
      const x = p.x * 10, y = p.y * 10;
      mountSvg(el, 'vfx40-thun-s1', `
        <circle cx="${x}" cy="${y}" r="58" fill="rgba(26,16,43,0.45)" stroke="#7C4DFF" stroke-width="7" stroke-dasharray="16 10" class="v40-bh-spin" style="transform-origin:${x}px ${y}px"/>
        <polyline points="${x - 24},${y - 26} ${x + 6},${y - 4} ${x - 8},${y + 8} ${x + 22},${y + 28}" fill="none" stroke="#FFD74F" stroke-width="6"/>
      `, 800);
      spawnFloatText(el, p.x, p.y - 6, 'LÔI TRÌ', 'buff', 150, 720);
    },

    'thunderlord:ult': (el, ctx) => {
      // Pairs with v14.0.0 Thundercloud Cinema FX + micro-shake + floating -80/TIÊU DIỆT!
      setTimeout(() => microShake(el, true), 320);
      if (ctx.p1) {
        spawnFloatText(el, ctx.p1.x, ctx.p1.y - 8, ctx.missed ? '-80 HP + CHOÁNG' : 'THIÊN LÔI!', ctx.missed ? 'dmg' : 'buff', 420, 950);
      }
    },

    // -------------------- 16. ĐỘC CÔ ĐỘC SƯ --------------------
    'venom:skill1': (el, ctx) => {
      const p = ctx.p1;
      const x = p.x * 10, y = p.y * 10;
      mountSvg(el, 'vfx40-ven-s1', `
        <circle cx="${x}" cy="${y}" r="66" fill="rgba(118,255,3,0.18)" stroke="#76FF03" stroke-width="8" stroke-dasharray="22 10" class="v40-pop-ring" style="transform-origin:${x}px ${y}px"/>
        <circle cx="${x}" cy="${y}" r="52" fill="none" stroke="#8E24AA" stroke-width="6"/>
      `, 900);
      spawnFloatText(el, p.x, p.y - 7, 'CỔ ĐỘC -35/L', 'dmg', 220, 820);
    },

    'venom:ult': (el, ctx) => {
      const targets = ctx.targets?.length ? ctx.targets : [{ x: 25, y: 26 }, { x: 50, y: 26 }, { x: 75, y: 26 }];
      const snake = targets.map((t, i) => `${i === 0 ? 'M' : 'L'}${S(t.x)},${S(t.y)}`).join(' ');
      const rings = targets.map((t) => `<circle cx="${S(t.x)}" cy="${S(t.y)}" r="62" fill="rgba(100,221,23,0.22)" stroke="#64DD17" stroke-width="8" class="v40-pop-ring" style="transform-origin:${S(t.x)}px ${S(t.y)}px"/>`).join('');
      mountSvg(el, 'vfx40-ven-ult', `
        <path d="${snake}" fill="none" stroke="#6A1B9A" stroke-width="20" stroke-linecap="round" class="v40-draw-line"/>
        <path d="${snake}" fill="none" stroke="#64DD17" stroke-width="9" stroke-linecap="round" class="v40-draw-line"/>
        ${rings}
      `, 1350);
      targets.forEach((t, i) => spawnFloatText(el, t.x, t.y - 7, 'ĐỘC 3L', 'dmg', 340 + i * 110, 820));
    },

    // -------------------- 17. HẮC BẠCH VÔ THƯỜNG --------------------
    'wuchang:skill1': (el, ctx) => {
      const p = ctx.p1;
      const x = p.x * 10, y = p.y * 10;
      mountSvg(el, 'vfx40-wc-s1', `
        <line x1="${x - 110}" y1="${y - 95}" x2="${x + 110}" y2="${y + 95}" stroke="#1C1F26" stroke-width="14" stroke-dasharray="18 10" class="v40-draw-line"/>
        <line x1="${x + 110}" y1="${y - 95}" x2="${x - 110}" y2="${y + 95}" stroke="#ECEFF1" stroke-width="14" stroke-dasharray="18 10" class="v40-draw-line"/>
        <circle cx="${x}" cy="${y}" r="76" fill="none" stroke="#FFD54F" stroke-width="7" stroke-dasharray="14 14" class="v40-impact-ring" style="transform-origin:${x}px ${y}px"/>
      `, 1000);
      spawnFloatText(el, p.x, p.y - 7, ctx.refunded ? 'PHÁ BUFF • +20 NL' : 'CÂU HỒN TÁC', ctx.refunded ? 'cc' : 'buff', 260, 850);
    },

    'wuchang:ult': (el) => {
      microShake(el, false);
      mountSvg(el, 'vfx40-wc-ult', `
        <circle cx="500" cy="500" r="360" fill="rgba(14,17,23,0.22)" stroke="#18FFFF" stroke-width="14" class="v40-impact-ring" style="transform-origin:500px 500px"/>
        <circle cx="500" cy="500" r="240" fill="none" stroke="#0E1117" stroke-width="12" stroke-dasharray="28 14" class="v40-impact-ring" style="transform-origin:500px 500px"/>
      `, 1450);
      spawnFloatText(el, 50, 44, 'KHÓA CHIÊU 2L • +6 NL', 'cc', 300, 1050);
    },

    // -------------------- 18. THIÊN CƠ LÃO NHÂN --------------------
    'oracle:skill1': (el, ctx) => {
      const p = ctx.p1;
      const x = p.x * 10, y = p.y * 10;
      mountSvg(el, 'vfx40-ora-s1', `
        <g class="v40-pop-ring" style="transform-origin:${x}px ${y}px">
          <polygon points="${x},${y - 62} ${x + 44},${y - 44} ${x + 62},${y} ${x + 44},${y + 44} ${x},${y + 62} ${x - 44},${y + 44} ${x - 62},${y} ${x - 44},${y - 44}" fill="rgba(77,208,225,0.22)" stroke="#FFD54F" stroke-width="6"/>
          <circle cx="${x}" cy="${y}" r="30" fill="none" stroke="#4DD0E1" stroke-width="5"/>
        </g>
      `, 820);
      spawnFloatText(el, p.x, p.y - 7, 'KHÓA LỘ ẤN 2L', 'cc', 180, 760);
    },

    'oracle:ult': (el, ctx) => {
      const p1 = ctx.p1;
      const p2 = ctx.p2 || { x: Math.min(82, p1.x + 26), y: p1.y };
      const topArc = quadPath(p1.x * 10, p1.y * 10, p2.x * 10, p2.y * 10, -110);
      const botArc = quadPath(p2.x * 10, p2.y * 10, p1.x * 10, p1.y * 10, -110);
      mountSvg(el, 'vfx40-ora-ult', `
        <path d="${topArc}" fill="none" stroke="#00E5FF" stroke-width="11" stroke-linecap="round" class="v40-draw-line"/>
        <path d="${botArc}" fill="none" stroke="#FFE082" stroke-width="11" stroke-linecap="round" class="v40-draw-line"/>
        <circle cx="${S(p1.x)}" cy="${S(p1.y)}" r="58" fill="none" stroke="#FFE082" stroke-width="7"/>
        <circle cx="${S(p2.x)}" cy="${S(p2.y)}" r="58" fill="none" stroke="#00E5FF" stroke-width="7"/>
      `, 1250);
      spawnFloatText(el, p1.x, p1.y - 7, '-35 HP', 'dmg', 460, 820);
      spawnFloatText(el, p2.x, p2.y - 7, '-35 HP', 'dmg', 460, 820);
    },

    // -------------------- 19. SƠN THẦN HỘ PHÁP --------------------
    'stoneguard:skill1': (el, ctx) => {
      const p = ctx.p1;
      const x = p.x * 10, y = p.y * 10;
      mountSvg(el, 'vfx40-st-s1', `
        <g class="v40-rise-up" style="transform-origin:${x}px ${y + 40}px">
          <rect x="${x - 50}" y="${y - 46}" width="100" height="92" rx="10" fill="#78909C" stroke="#FFB300" stroke-width="7"/>
          <polyline points="${x - 24},${y - 16} ${x},${y + 12} ${x + 26},${y - 14}" fill="none" stroke="#FFB300" stroke-width="6"/>
        </g>
      `, 800);
      spawnFloatText(el, p.x, p.y - 7, 'THẠCH BÍCH 2L', 'buff', 180, 740);
    },

    'stoneguard:ult': (el, ctx) => {
      const p = ctx.p1;
      const x = p.x * 10, y = p.y * 10;
      microShake(el, true);
      mountSvg(el, 'vfx40-st-ult', `
        <circle cx="${x}" cy="${y}" r="185" fill="rgba(255,171,0,0.2)" stroke="#FFAB00" stroke-width="12" class="v40-impact-ring" style="transform-origin:${x}px ${y}px"/>
        <g stroke="#FF3D00" stroke-width="9" stroke-linecap="round" fill="none">
          <line x1="${x}" y1="${y - 50}" x2="${x}" y2="${y - 145}"/>
          <line x1="${x}" y1="${y + 50}" x2="${x}" y2="${y + 145}"/>
          <line x1="${x - 50}" y1="${y}" x2="${x - 145}" y2="${y}"/>
          <line x1="${x + 50}" y1="${y}" x2="${x + 145}" y2="${y}"/>
        </g>
      `, 1150);
      spawnFloatText(el, p.x, p.y - 8, 'ĐỊA CHẤN ĐẨY LÙI!', 'dmg', 260, 880);
    },

    // -------------------- 20. THIẾT KỴ THỐNG LĨNH --------------------
    'ironcavalry:skill1': (el, ctx) => {
      const p1 = ctx.p1;
      const p2 = ctx.p2 || { x: p1.x, y: Math.max(12, p1.y - 22) };
      mountSvg(el, 'vfx40-iron-s1', `
        <line x1="${S(p1.x)}" y1="${S(p1.y)}" x2="${S(p2.x)}" y2="${S(p2.y)}" stroke="#E53935" stroke-width="26" stroke-linecap="round" class="v40-draw-line" opacity="0.78"/>
        <line x1="${S(p1.x)}" y1="${S(p1.y)}" x2="${S(p2.x)}" y2="${S(p2.y)}" stroke="#FFD54F" stroke-width="10" stroke-linecap="round" class="v40-draw-line"/>
        <circle cx="${S(p2.x)}" cy="${S(p2.y)}" r="62" fill="none" stroke="#FFD54F" stroke-width="8" class="v40-impact-ring" style="transform-origin:${S(p2.x)}px ${S(p2.y)}px"/>
      `, 820);
      spawnFloatText(el, p2.x, p2.y - 7, 'XUNG PHONG 2 Ô!', 'buff', 240, 740);
    },

    'ironcavalry:ult': (el, ctx) => {
      const p = ctx.p1 || { x: 50, y: 50 };
      if (ctx.isCounterProc) {
        microShake(el, true);
        const x = p.x * 10, y = p.y * 10;
        mountSvg(el, 'vfx40-iron-proc', `
          <line x1="${x - 110}" y1="${y + 90}" x2="${x + 110}" y2="${y - 90}" stroke="#C62828" stroke-width="24" stroke-linecap="round" class="v40-slash-fast"/>
          <line x1="${x - 110}" y1="${y + 90}" x2="${x + 110}" y2="${y - 90}" stroke="#FFD54F" stroke-width="10" stroke-linecap="round" class="v40-slash-fast"/>
        `, 1050);
        spawnFloatText(el, p.x, p.y - 8, '-70 HP PHẢN!', 'dmg', 120, 880);
        spawnFloatText(el, p.x, p.y + 8, '+30 NL', 'buff', 320, 880);
        if (ctx.p2) spawnFloatText(el, ctx.p2.x, ctx.p2.y - 7, '+60 HP', 'heal', 380, 880);
      } else {
        mountSvg(el, 'vfx40-iron-ult', `
          <rect x="24" y="24" width="952" height="952" rx="26" fill="none" stroke="#FFD54F" stroke-width="18" class="v40-pop-ring" style="transform-origin:500px 500px"/>
          <rect x="42" y="42" width="916" height="916" rx="22" fill="none" stroke="#C62828" stroke-width="10"/>
        `, 820);
        spawnFloatText(el, 50, 46, 'QUÂN LỆNH PHẢN CÔNG (2/2)', 'buff', 140, 880);
      }
    },
  };

  function play(heroId, slot, opts = {}) {
    const fn = SKILLS[`${heroId}:${slot}`];
    const el = opts.containerEl || document.getElementById('board-cinema-fx');
    if (!fn || !el) return;
    const rows = opts.rows || 10;
    const cols = opts.cols || 9;
    const isFlipped = typeof opts.isFlipped === 'boolean' ? opts.isFlipped : Boolean(window.__isBoardFlipped?.());
    const toPct = (pt) => {
      if (!pt) return null;
      if (typeof pt.x === 'number' && typeof pt.y === 'number') return pt;
      return cellToPct(pt.r, pt.c, rows, cols, isFlipped);
    };
    const ctx = {
      side: opts.side || 'chess',
      p1: toPct(opts.p1) || { x: 50, y: 50 },
      p2: toPct(opts.p2),
      targets: Array.isArray(opts.targets) ? opts.targets.map(toPct).filter(Boolean) : [],
      allies: Array.isArray(opts.allies) ? opts.allies.map(toPct).filter(Boolean) : [],
      missed: Boolean(opts.missed),
      refunded: Boolean(opts.refunded),
      isCounterProc: Boolean(opts.isCounterProc),
    };
    fn(el, ctx);
  }

  window.HeroVFX40 = {
    play,
    microShake,
    spawnFloatText,
    cellToPct,
  };
})();
