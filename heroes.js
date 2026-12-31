// ==================== ĐÔNG TÂY ĐỐI QUYẾT v7.0.0: CHIẾN THẦN ĐẤU TRƯỜNG ====================
// 12 Tướng × 2 Chiêu (Chiến Kỹ + Sát Chiêu Nộ Khí) + Ban/Pick + 3 Địa Hình Biến Dị (Cổng Dịch Chuyển, Ô Tăng Lực ×2, Sương Mù)
(() => {
  'use strict';

  const HERO_ROSTER = [
    {
      id: 'lubu',
      name: 'Lữ Bố',
      title: 'Chiến Thần Vô Song',
      role: 'Đấu Sĩ',
      roleTag: '⚔️ Công',
      accent: '#ef4444',
      avatar: 'assets/avatars/lubu.jpg',
      quote: 'Thiên hạ anh hùng, ai địch nổi một kích của ta!',
      skill1: {
        name: 'Phương Thiên Họa Kích',
        type: '⚔️ Công',
        cd: 4,
        target: 'ally',
        desc: 'Bọc Chiến Hồn cho 1 quân mình: nếu ăn quân địch ở lượt này sẽ được đi thêm 1 nước nữa!',
      },
      ult: {
        name: 'Vô Song Loạn Vũ',
        type: '💥 Sát Chiêu',
        target: 'instant',
        desc: 'Kích hoạt Nhị Liên Kích: toàn phe được đi liên tiếp 2 nước trong lượt này!',
      },
    },
    {
      id: 'wukong',
      name: 'Tề Thiên Ngộ Không',
      title: 'Đấu Chiến Thắng Phật',
      role: 'Biến Hóa',
      roleTag: '✨ Phép',
      accent: '#f59e0b',
      avatar: 'assets/avatars/wukong.jpg',
      quote: 'Một bước Cân Đẩu Vân, mười vạn tám nghìn dặm!',
      skill1: {
        name: 'Cân Đẩu Vân',
        type: '✨ Phép',
        cd: 4,
        target: 'ally_then_empty_near2',
        desc: 'Chọn 1 quân mình (trừ Vua/Tướng) rồi chọn 1 ô trống trong bán kính 2 ô để dịch chuyển tức thì!',
      },
      ult: {
        name: '72 Phép Biến Hóa',
        type: '💥 Sát Chiêu',
        target: 'ally_pawn',
        desc: 'Chọn 1 Tốt của mình để hóa thân vĩnh viễn thành Xe (♖/車) ngay lập tức!',
      },
    },
    {
      id: 'shadow',
      name: 'Ảnh Sư Tối Thượng',
      title: 'Bóng Đêm Đoạt Mệnh',
      role: 'Sát Thủ',
      roleTag: '🪤 Bẫy',
      accent: '#a855f7',
      avatar: 'assets/avatars/shadow.jpg',
      quote: 'Trong bóng tối, mỗi bước chân của ngươi đều là cạm bẫy.',
      skill1: {
        name: 'Ám Ảnh Bẫy',
        type: '🪤 Bẫy',
        cd: 4,
        target: 'empty',
        desc: 'Đặt 1 Bẫy Hắc Ám ẩn trên ô trống: quân địch bước vào bị Trói Chân 2 lượt!',
      },
      ult: {
        name: 'Ảnh Bộ Xuyên Tâm',
        type: '💥 Sát Chiêu',
        target: 'enemy_nonroyal',
        desc: 'Ám sát tức thì 1 quân địch bất kỳ (trừ Vua/Tướng/Xe/Hậu) đang đứng trên bàn cờ!',
      },
    },
    {
      id: 'valkyrie',
      name: 'Kiếm Vương Valkyrie',
      title: 'Thánh Kiếm Bất Diệt',
      role: 'Hộ Vệ',
      roleTag: '🛡️ Thủ',
      accent: '#38bdf8',
      avatar: 'assets/avatars/valkyrie.jpg',
      quote: 'Dưới ánh Thánh Kiếm, không kẻ nào chạm được tới đồng đội ta!',
      skill1: {
        name: 'Khiên Thánh Quang',
        type: '🛡️ Thủ',
        cd: 4,
        target: 'ally',
        desc: 'Bọc Khiên Thánh cho 1 quân mình (trừ Vua/Tướng): miễn nhiễm hoàn toàn 1 lần bị ăn!',
      },
      ult: {
        name: 'Thánh Kiếm Phán Quyết',
        type: '💥 Sát Chiêu',
        target: 'instant',
        desc: 'Bọc Khiên Thánh cho tối đa 3 quân đồng minh gần Vua/Tướng nhất + Đóng Băng 1 quân địch mạnh nhất 1 lượt!',
      },
    },
    {
      id: 'ronin',
      name: 'Phong Kiếm Lãng Khách',
      title: 'Nhất Kiếm Ngự Phong',
      role: 'Kiếm Khách',
      roleTag: '✨ Phép',
      accent: '#2dd4bf',
      avatar: 'assets/avatars/ronin.jpg',
      quote: 'Gió không hình, kiếm không bóng — đổi vị trong chớp mắt!',
      skill1: {
        name: 'Hoán Ảnh Phong Bộ',
        type: '✨ Phép',
        cd: 4,
        target: 'two_allies',
        desc: 'Chọn 2 quân bất kỳ của mình (trừ Vua/Tướng) để hoán đổi vị trí tức thì!',
      },
      ult: {
        name: 'Trảm Phong Nhất Kích',
        type: '💥 Sát Chiêu',
        target: 'instant',
        desc: 'Tăng cường toàn quân trong 2 lượt: Hậu/Tịnh/Tượng bỏ giới hạn ≤2 và Mã bỏ cản chân!',
      },
    },
    {
      id: 'cultivator',
      name: 'Tiên Tôn Vương Lâm',
      title: 'Nghịch Thiên Đạp Đạo',
      role: 'Tu Tiên',
      roleTag: '✨ Phép',
      accent: '#818cf8',
      avatar: 'assets/avatars/cultivator.jpg',
      quote: 'Một niệm Cấm Chế, vạn quân bất động!',
      skill1: {
        name: 'Cấm Chế Ấn',
        type: '✨ Phép',
        cd: 4,
        target: 'enemy_nonroyal',
        desc: 'Chọn 1 quân địch (trừ Vua/Tướng) để Đóng Băng / Cấm Chế không thể di chuyển trong 2 lượt!',
      },
      ult: {
        name: 'Hô Phong Hoán Vũ',
        type: '💥 Sát Chiêu',
        target: 'instant',
        desc: 'Đóng băng 2 quân địch mạnh nhất (trừ Vua/Tướng) trong 2 lượt + tạo Ô Tăng Lực ×2 dưới quân mạnh nhất của mình!',
      },
    },
    {
      id: 'empress',
      name: 'Hỏa Viêm Nữ Đế',
      title: 'Phượng Hoàng Phần Thiên',
      role: 'Pháp Sư',
      roleTag: '🪤 Bẫy',
      accent: '#fb923c',
      avatar: 'assets/avatars/empress.jpg',
      quote: 'Ngọn lửa Phượng Hoàng sẽ thiêu rụi mọi đường tiến của ngươi!',
      skill1: {
        name: 'Địa Ngục Hỏa Ấn',
        type: '🪤 Bẫy',
        cd: 4,
        target: 'empty',
        desc: 'Đốt cháy 1 ô trống thành Vùng Lửa trong 3 lượt — phong tỏa không cho quân địch đi vào!',
      },
      ult: {
        name: 'Phượng Hoàng Liêu Nguyên',
        type: '💥 Sát Chiêu',
        target: 'instant',
        desc: 'Thiêu rụi tối đa 2 quân Tốt/Sĩ/Cận Vệ địch gần sông nhất + đốt cháy 2 ô Vùng Lửa chắn đường!',
      },
    },
    {
      id: 'dragonlord',
      name: 'Hắc Long Đế Vương',
      title: 'Chúa Tể Hắc Ám',
      role: 'Chúa Tể',
      roleTag: '⚔️ Công',
      accent: '#6366f1',
      avatar: 'assets/avatars/dragonlord.jpg',
      quote: 'Trước Long Uy của ta, vạn quân phải lùi bước!',
      skill1: {
        name: 'Long Uy Trấn Áp',
        type: '⚔️ Công',
        cd: 4,
        target: 'enemy_nonroyal',
        desc: 'Đẩy lùi 1 quân địch (trừ Vua/Tướng) về phía sân địch 1 ô và gây Choáng 1 lượt!',
      },
      ult: {
        name: 'Hắc Long Thôn Thiên',
        type: '💥 Sát Chiêu',
        target: 'enemy_nonroyal',
        desc: 'Triệu hồi Hắc Long hủy diệt 1 quân địch (trừ Vua/Tướng) đang đứng trên nửa sân mình hoặc quanh sông!',
      },
    },
    {
      id: 'frostqueen',
      name: 'Băng Hoàng Tuyết Cơ',
      title: 'Nữ Hoàng Băng Giá',
      role: 'Khống Chế',
      roleTag: '🛡️ Thủ',
      accent: '#22d3ee',
      avatar: 'assets/avatars/frostqueen.jpg',
      quote: 'Cơn bão tuyết vĩnh hằng sẽ đóng băng mọi mưu đồ.',
      skill1: {
        name: 'Băng Tiễn Trận',
        type: '🪤 Bẫy',
        cd: 4,
        target: 'empty',
        desc: 'Đặt Bẫy Băng ẩn trên 1 ô trống: quân địch bước vào sẽ bị Đóng Băng 2 lượt!',
      },
      ult: {
        name: 'Vĩnh Hằng Băng Giới',
        type: '💥 Sát Chiêu',
        target: 'instant',
        desc: 'Đóng băng 2 quân địch gần Vua/Tướng mình nhất trong 2 lượt + bọc Khiên Thánh cho 1 quân mình!',
      },
    },
    {
      id: 'thunderlord',
      name: 'Lôi Thần Chấn Thiên',
      title: 'Chưởng Khống Thiên Lôi',
      role: 'Sấm Sét',
      roleTag: '🪤 Bẫy',
      accent: '#facc15',
      avatar: 'assets/avatars/thunderlord.jpg',
      quote: 'Cửu Thiên Thần Lôi giáng thế — kẻ xâm phạm tất vong!',
      skill1: {
        name: 'Lôi Trì Bẫy',
        type: '🪤 Bẫy',
        cd: 4,
        target: 'empty',
        desc: 'Đặt Lôi Trì ẩn trên 1 ô trống: quân địch bước vào lập tức bị Sét Đánh tiêu diệt (trừ Vua/Tướng)!',
      },
      ult: {
        name: 'Cửu Thiên Thần Lôi',
        type: '💥 Sát Chiêu',
        target: 'enemy_nonroyal',
        desc: 'Giáng Thiên Lôi xuống 1 quân địch bất kỳ (trừ Vua/Tướng/Xe/Hậu) tiêu diệt ngay lập tức!',
      },
    },
    {
      id: 'archmage',
      name: 'Thời Không Pháp Sư',
      title: 'Bậc Thầy Thời Gian',
      role: 'Thời Không',
      roleTag: '✨ Phép',
      accent: '#c084fc',
      avatar: 'assets/avatars/archmage.jpg',
      quote: 'Không gian là bàn cờ, thời gian nằm trong lòng bàn tay ta.',
      skill1: {
        name: 'Mở Cổng Thời Không',
        type: '✨ Phép',
        cd: 4,
        target: 'instant',
        desc: 'Tái tạo cặp Cổng Dịch Chuyển mới ngay lập tức (1 cổng gần quân mình, 1 cổng sát sân địch)!',
      },
      ult: {
        name: 'Ngưng Đọng Thời Không',
        type: '💥 Sát Chiêu',
        target: 'instant',
        desc: 'Ngưng đọng thời gian đối thủ — bạn lập tức nhận thêm 1 lượt đi liên tiếp!',
      },
    },
    {
      id: 'paladin',
      name: 'Thánh Kỵ Sĩ Quang Minh',
      title: 'Ánh Sáng Phục Sinh',
      role: 'Hỗ Trợ',
      roleTag: '🛡️ Thủ',
      accent: '#fde047',
      avatar: 'assets/avatars/paladin.jpg',
      quote: 'Ánh sáng quang minh không bao giờ tắt — hãy đứng dậy chiến đấu!',
      skill1: {
        name: 'Hộ Thể Quang Minh',
        type: '🛡️ Thủ',
        cd: 4,
        target: 'ally',
        desc: 'Bọc Khiên Thánh cho 1 quân mình + hồi ngay +25% thanh Nộ Khí!',
      },
      ult: {
        name: 'Thánh Quang Phục Sinh',
        type: '💥 Sát Chiêu',
        target: 'instant',
        desc: 'Hồi sinh quân đồng minh mạnh nhất đã bị ăn, đặt vào ô trống gần Vua/Tướng của bạn!',
      },
    },
  ];

  const HERO_MAP = Object.fromEntries(HERO_ROSTER.map((h) => [h.id, h]));

  // ==================== RUNTIME STATE ====================
  const state = {
    enabled: false,         // True when in Chiến Thần Đấu Trường mode!
    enablePortals: true,
    enablePowerTiles: true,
    enableFog: false,       // Optional Fog of War toggle in Ban/Pick!

    // Draft (Ban/Pick) State
    draftPhase: 'ban',      // 'ban' | 'pick' | 'ready'
    bannedIds: [],
    myHeroId: 'lubu',
    oppHeroId: 'cultivator',
    previewHeroId: 'lubu',

    // Match Hero Combat State (keyed by side: 'chess' | 'xiangqi')
    heroes: { chess: 'lubu', xiangqi: 'cultivator' },
    cd: { chess: 0, xiangqi: 0 },        // Skill 1 cooldown (turns remaining)
    rage: { chess: 30, xiangqi: 30 },    // Ult Rage 0..100 (starts at 30% so action begins fast!)
    extraTurns: { chess: 0, xiangqi: 0 },
    windBuffTurns: { chess: 0, xiangqi: 0 }, // Ronin Ult global mobility buff
    hunBuffCell: null, // Lu Bu Skill 1: { r, c, side } -> if kills this turn, +1 move!

    // Active Skill Targeting State
    targeting: null, // { side, slot: 'skill1'|'ult', heroId, step: 0, firstCell: null }

    // Board Overlays & Status Effects
    portals: [],     // [{ r, c }, { r, c }]
    powerTiles: [],  // [{ r, c }, { r, c }]
    traps: [],       // [{ r, c, side, kind: 'shadow'|'frost'|'thunder', ttl }]
    fireTiles: [],   // [{ r, c, side, ttl }]
    frozen: [],      // [{ r, c, ttl }]
    shields: [],     // [{ r, c, side }]
    turnCounter: 0,
    lastRevealedEnemyCell: null,
  };

  function getHero(id) {
    return HERO_MAP[id] || HERO_ROSTER[0];
  }

  function getHeroForSide(side) {
    return getHero(state.heroes[side] || (side === 'chess' ? 'lubu' : 'cultivator'));
  }

  // ==================== TERRAIN SPAWNING ====================
  function randomEmptyCells(board, rows, cols, count, minR, maxR, exclude = []) {
    const cands = [];
    for (let r = minR; r <= maxR; r++) {
      for (let c = 0; c < cols; c++) {
        if (!board[r] || board[r][c]) continue;
        if (exclude.some((e) => e.r === r && e.c === c)) continue;
        cands.push({ r, c });
      }
    }
    const picked = [];
    while (picked.length < count && cands.length > 0) {
      const idx = Math.floor(Math.random() * cands.length);
      picked.push(cands.splice(idx, 1)[0]);
    }
    return picked;
  }

  function spawnDynamicTerrain(board, rows, cols) {
    state.portals = [];
    state.powerTiles = [];
    if (!state.enabled || !board) return;

    const midTop = Math.max(2, Math.floor(rows / 2) - 2);
    const midBot = Math.min(rows - 3, Math.floor(rows / 2) + 1);

    if (state.enablePortals) {
      const pTop = randomEmptyCells(board, rows, cols, 1, midTop, Math.floor(rows / 2) - 1);
      const pBot = randomEmptyCells(board, rows, cols, 1, Math.floor(rows / 2), midBot, pTop);
      if (pTop.length && pBot.length) {
        state.portals = [pTop[0], pBot[0]];
      }
    }
    if (state.enablePowerTiles) {
      const excl = [...state.portals];
      state.powerTiles = randomEmptyCells(board, rows, cols, 2, midTop, midBot, excl);
    }
  }

  function resetMatchState(board, rows, cols, mySide) {
    state.cd = { chess: 0, xiangqi: 0 };
    state.rage = { chess: 35, xiangqi: 35 };
    state.extraTurns = { chess: 0, xiangqi: 0 };
    state.windBuffTurns = { chess: 0, xiangqi: 0 };
    state.hunBuffCell = null;
    state.targeting = null;
    state.traps = [];
    state.fireTiles = [];
    state.frozen = [];
    state.shields = [];
    state.turnCounter = 0;
    state.lastRevealedEnemyCell = null;

    if (mySide === 'xiangqi') {
      state.heroes = { xiangqi: state.myHeroId, chess: state.oppHeroId };
    } else {
      state.heroes = { chess: state.myHeroId, xiangqi: state.oppHeroId };
    }

    if (state.enabled && board) {
      spawnDynamicTerrain(board, rows, cols);
    } else {
      state.portals = [];
      state.powerTiles = [];
    }
    updateSkillHUD();
  }

  // ==================== STATUS HELPERS ====================
  function isFrozenAt(r, c) {
    return state.enabled && state.frozen.some((f) => f.r === r && f.c === c && f.ttl > 0);
  }

  function hasShieldAt(r, c) {
    return state.enabled && state.shields.some((s) => s.r === r && s.c === c);
  }

  function isFireBlockedFor(r, c, side) {
    return state.enabled && state.fireTiles.some((f) => f.r === r && f.c === c && f.side !== side && f.ttl > 0);
  }

  function isPowerBoosted(r, c, side) {
    if (!state.enabled) return false;
    if (state.windBuffTurns[side] > 0) return true;
    return state.powerTiles.some((t) => t.r === r && t.c === c);
  }

  function getPortalExit(r, c) {
    if (!state.enabled || state.portals.length < 2) return null;
    if (state.portals[0].r === r && state.portals[0].c === c) return state.portals[1];
    if (state.portals[1].r === r && state.portals[1].c === c) return state.portals[0];
    return null;
  }

  function moveStatusMarkers(fromR, fromC, toR, toC) {
    state.shields.forEach((s) => {
      if (s.r === fromR && s.c === fromC) { s.r = toR; s.c = toC; }
    });
    state.frozen.forEach((f) => {
      if (f.r === fromR && f.c === fromC) { f.r = toR; f.c = toC; }
    });
    if (state.hunBuffCell && state.hunBuffCell.r === fromR && state.hunBuffCell.c === fromC) {
      state.hunBuffCell.r = toR;
      state.hunBuffCell.c = toC;
    }
  }

  function removeStatusAt(r, c) {
    state.shields = state.shields.filter((s) => !(s.r === r && s.c === c));
    state.frozen = state.frozen.filter((f) => !(f.r === r && f.c === c));
  }

  // ==================== EXTRA MOVES FROM POWER TILE (×2) & WIND BUFF ====================
  function augmentLegalMoves(board, r, c, baseMoves, rows, cols) {
    if (!state.enabled) return baseMoves;
    const p = board[r]?.[c];
    if (!p) return baseMoves;

    // Frozen piece cannot move!
    if (isFrozenAt(r, c)) return [];

    // Filter out enemy fire tiles
    let moves = baseMoves.filter((m) => !isFireBlockedFor(m.r, m.c, p.side));

    // If standing on Power Tile (×2) or Ronin Wind Buff is active -> Supercharged Range!
    if (isPowerBoosted(r, c, p.side)) {
      const addIfValid = (nr, nc) => {
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) return false;
        if (isFireBlockedFor(nr, nc, p.side)) return false;
        const t = board[nr][nc];
        if (!t) {
          if (!moves.some((m) => m.r === nr && m.c === nc)) moves.push({ r: nr, c: nc });
          return true;
        }
        if (t.side !== p.side) {
          if (!moves.some((m) => m.r === nr && m.c === nc)) moves.push({ r: nr, c: nc });
        }
        return false;
      };

      // Queen / Bishop / Xiangqi Elephant: Unlimited diagonal slides!
      if (p.type === 'Q' || p.type === 'B' || p.type === 'e') {
        for (const [dr, dc] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
          for (let step = 1; step < Math.max(rows, cols); step++) {
            if (!addIfValid(r + dr * step, c + dc * step)) break;
          }
        }
      }
      // Xiangqi Horse: Unblocked knight jumps!
      if (p.type === 'h') {
        for (const [dr, dc] of [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]) {
          addIfValid(r + dr, c + dc);
        }
      }
      // Pawns: Also move diagonally forward 1 step!
      if (p.type === 'P' || p.type === 'p') {
        const dir = p.side === 'chess' ? -1 : 1;
        addIfValid(r + dir, c - 1);
        addIfValid(r + dir, c + 1);
      }
      // Guard / Advisor: 2 steps orthogonal/diagonal!
      if (p.type === 'G' || p.type === 'a') {
        for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]]) {
          addIfValid(r + dr * 2, c + dc * 2);
        }
      }
    }

    return moves;
  }

  // ==================== BEFORE / AFTER MOVE HOOKS ====================
  // Check if target piece has Holy Shield (blocks capture!)
  function tryBlockCaptureWithShield(fromR, fromC, toR, toC, board) {
    if (!state.enabled) return false;
    const target = board[toR]?.[toC];
    if (!target) return false;
    const shieldIdx = state.shields.findIndex((s) => s.r === toR && s.c === toC);
    if (shieldIdx === -1) return false;

    state.shields.splice(shieldIdx, 1);
    showToastBanner('🛡️ KHIÊN THÁNH ĐỠ ĐÒN!', 'Quân phòng thủ đã chặn đứng đòn tấn công!');
    return true;
  }

  // Called right after a piece moves to (toR, toC)
  function onAfterMove(board, rows, cols, moverSide, fromR, fromC, toR, toC, capturedPiece) {
    if (!state.enabled) return { extraTurn: false, finalR: toR, finalC: toC };

    moveStatusMarkers(fromR, fromC, toR, toC);
    if (capturedPiece) {
      // Remove any dead status at target (shield already checked before)
      state.frozen = state.frozen.filter((f) => !(f.r === toR && f.c === toC));
    }

    let finalR = toR;
    let finalC = toC;

    // 1. Gain Rage (+12 per move, +22 on capture, opponent +14 when losing a piece)
    const oppSide = moverSide === 'chess' ? 'xiangqi' : 'chess';
    state.rage[moverSide] = Math.min(100, state.rage[moverSide] + (capturedPiece ? 26 : 12));
    if (capturedPiece) {
      state.rage[oppSide] = Math.min(100, state.rage[oppSide] + 16);
    }

    // 2. Check Portal Teleport!
    const exit = getPortalExit(toR, toC);
    if (exit && board[toR]?.[toC]) {
      const destPiece = board[exit.r]?.[exit.c];
      const canTeleport = !destPiece || (destPiece.side !== moverSide && destPiece.type !== 'K' && destPiece.type !== 'k');
      if (canTeleport) {
        const movingPiece = board[toR][toC];
        board[exit.r][exit.c] = movingPiece;
        board[toR][toC] = null;
        moveStatusMarkers(toR, toC, exit.r, exit.c);
        finalR = exit.r;
        finalC = exit.c;
        showToastBanner('🌀 DỊCH CHUYỂN KHÔNG GIAN!', destPiece ? 'Xuyên cổng và hạ gục mục tiêu!' : 'Quân cờ vừa xuyên qua Cổng Dịch Chuyển!');
      }
    }

    // 3. Check Hidden Traps on final tile!
    const trapIdx = state.traps.findIndex((t) => t.r === finalR && t.c === finalC && t.side !== moverSide);
    if (trapIdx !== -1 && board[finalR]?.[finalC]) {
      const trap = state.traps.splice(trapIdx, 1)[0];
      const victim = board[finalR][finalC];
      const isRoyal = victim.type === 'K' || victim.type === 'k';
      if (trap.kind === 'thunder' && !isRoyal) {
        board[finalR][finalC] = null;
        removeStatusAt(finalR, finalC);
        showToastBanner('⚡ BẪY LÔI TRÌ KÍCH HOẠT!', 'Quân cờ bước trúng Lôi Trì và bị sét đánh tan xác!');
      } else if (!isRoyal) {
        state.frozen.push({ r: finalR, c: finalC, ttl: 2 });
        showToastBanner(trap.kind === 'frost' ? '❄️ BẪY BĂNG KÍCH HOẠT!' : '🪤 ÁM ẢNH BẪY!', 'Quân cờ bị trói chân không thể di chuyển trong 2 lượt!');
      } else {
        showToastBanner('⚠️ PHÁ BẪY!', 'Vua/Tướng miễn nhiễm hiệu ứng bẫy!');
      }
    }

    // 4. Check Lu Bu Skill 1 (Kill -> Extra Move!)
    if (capturedPiece && state.hunBuffCell && state.hunBuffCell.side === moverSide && state.hunBuffCell.r === finalR && state.hunBuffCell.c === finalC) {
      state.extraTurns[moverSide] = Math.max(state.extraTurns[moverSide], 1);
      state.hunBuffCell = null;
      showToastBanner('🔥 PHƯƠNG THIÊN HỌA KÍCH!', 'Hạ gục đối thủ — được đi thêm 1 nước!');
    } else if (state.hunBuffCell && state.hunBuffCell.side === moverSide) {
      state.hunBuffCell = null;
    }

    // 5. Track last revealed enemy move for Fog of War
    state.lastRevealedEnemyCell = { r: finalR, c: finalC, side: moverSide };

    // 6. Check Extra Turn vs Normal Turn Progression
    let grantExtra = false;
    if (state.extraTurns[moverSide] > 0) {
      state.extraTurns[moverSide]--;
      grantExtra = true;
    } else {
      // Tick cooldowns & statuses
      state.turnCounter++;
      if (state.cd[moverSide] > 0) state.cd[moverSide]--;
      if (state.windBuffTurns[moverSide] > 0) state.windBuffTurns[moverSide]--;

      state.frozen = state.frozen
        .map((f) => ({ ...f, ttl: f.ttl - 0.5 }))
        .filter((f) => f.ttl > 0);
      state.fireTiles = state.fireTiles
        .map((f) => ({ ...f, ttl: f.ttl - 0.5 }))
        .filter((f) => f.ttl > 0);
      state.traps = state.traps
        .map((t) => ({ ...t, ttl: t.ttl - 0.5 }))
        .filter((t) => t.ttl > 0);

      // Rotate Portals & Power Tiles every 8 half-turns!
      if (state.turnCounter > 0 && state.turnCounter % 8 === 0) {
        spawnDynamicTerrain(board, rows, cols);
        showToastBanner('🌌 THIÊN ĐỊA BIẾN ĐỔI!', 'Cổng Dịch Chuyển & Ô Tăng Lực ×2 vừa đổi vị trí!');
      }
    }

    updateSkillHUD();
    return { extraTurn: grantExtra, finalR, finalC };
  }

  // ==================== SKILL CUT-IN OVERLAY (PERSONA STYLE!) ====================
  let cutInTimer = null;
  function playSkillCutIn(hero, skillName, isUlt = false) {
    const el = document.getElementById('hero-cutin-overlay');
    if (!el) return;
    const imgEl = document.getElementById('cutin-hero-img');
    const nameEl = document.getElementById('cutin-hero-name');
    const skillEl = document.getElementById('cutin-skill-name');
    const tagEl = document.getElementById('cutin-skill-tag');

    if (imgEl) imgEl.src = hero.avatar;
    if (nameEl) nameEl.textContent = `${hero.name} — ${hero.title}`;
    if (skillEl) skillEl.textContent = skillName.toUpperCase();
    if (tagEl) tagEl.textContent = isUlt ? '💥 SÁT CHIÊU TUYỆT KỸ' : '⚡ CHIẾN KỸ';

    el.style.setProperty('--cutin-accent', hero.accent || '#38bdf8');
    el.classList.toggle('is-ult', isUlt);
    el.classList.remove('hidden');
    el.classList.remove('active');
    void el.offsetWidth;
    el.classList.add('active');

    if (cutInTimer) clearTimeout(cutInTimer);
    cutInTimer = setTimeout(() => {
      el.classList.add('hidden');
      el.classList.remove('active');
    }, isUlt ? 1450 : 1050);
  }

  let toastTimer = null;
  function showToastBanner(title, sub) {
    const el = document.getElementById('hero-toast-banner');
    if (!el) return;
    el.innerHTML = `<strong>${title}</strong><span>${sub}</span>`;
    el.classList.remove('hidden');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2600);
  }

  // ==================== SKILL EXECUTION ENGINE ====================
  function isValidSkillTarget(r, c, board, rows, cols) {
    const tgt = state.targeting;
    if (!tgt) return false;
    const hero = getHero(tgt.heroId);
    const skill = tgt.slot === 'ult' ? hero.ult : hero.skill1;
    const p = board[r]?.[c];
    const isRoyal = p && (p.type === 'K' || p.type === 'k');

    if (skill.target === 'ally') {
      return Boolean(p && p.side === tgt.side && !isRoyal);
    }
    if (skill.target === 'ally_pawn') {
      return Boolean(p && p.side === tgt.side && (p.type === 'P' || p.type === 'p'));
    }
    if (skill.target === 'empty') {
      return !p;
    }
    if (skill.target === 'enemy_nonroyal') {
      if (!p || p.side === tgt.side || isRoyal) return false;
      if (tgt.slot === 'ult' && (tgt.heroId === 'shadow' || tgt.heroId === 'thunderlord')) {
        return p.type !== 'R' && p.type !== 'r' && p.type !== 'Q';
      }
      return true;
    }
    if (skill.target === 'two_allies') {
      if (!p || p.side !== tgt.side || isRoyal) return false;
      if (tgt.step === 1 && tgt.firstCell && tgt.firstCell.r === r && tgt.firstCell.c === c) return false;
      return true;
    }
    if (skill.target === 'ally_then_empty_near2') {
      if (tgt.step === 0) return Boolean(p && p.side === tgt.side && !isRoyal);
      if (tgt.step === 1 && tgt.firstCell) {
        const dist = Math.max(Math.abs(r - tgt.firstCell.r), Math.abs(c - tgt.firstCell.c));
        return !p && dist >= 1 && dist <= 2;
      }
    }
    return false;
  }

  function finishSkillCast(side, slot, hero) {
    if (slot === 'ult') {
      state.rage[side] = 0;
    } else {
      state.cd[side] = hero.skill1.cd || 4;
    }
    state.targeting = null;
    playSkillCutIn(hero, slot === 'ult' ? hero.ult.name : hero.skill1.name, slot === 'ult');
    updateSkillHUD();
  }

  function executeInstantSkill(side, slot, hero, board, rows, cols, capturedList) {
    const oppSide = side === 'chess' ? 'xiangqi' : 'chess';

    if (hero.id === 'lubu' && slot === 'ult') {
      state.extraTurns[side] += 1;
      showToastBanner('💥 VÔ SONG LOẠN VŨ!', 'Lữ Bố kích hoạt Nhị Liên Kích — đi liên tiếp 2 nước!');
    } else if (hero.id === 'valkyrie' && slot === 'ult') {
      // Shield up to 3 allies + freeze 1 strongest enemy
      const allies = [];
      const enemies = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const p = board[r][c];
          if (!p || p.type === 'K' || p.type === 'k') continue;
          if (p.side === side && !hasShieldAt(r, c)) allies.push({ r, c });
          else if (p.side === oppSide && !isFrozenAt(r, c)) enemies.push({ r, c });
        }
      }
      allies.slice(0, 3).forEach((a) => state.shields.push({ r: a.r, c: a.c, side }));
      if (enemies.length) state.frozen.push({ r: enemies[0].r, c: enemies[0].c, ttl: 1.5 });
      showToastBanner('🛡️ THÁNH KIẾM PHÁN QUYẾT!', `Bọc Khiên Thánh cho ${Math.min(3, allies.length)} đồng minh!`);
    } else if (hero.id === 'ronin' && slot === 'ult') {
      state.windBuffTurns[side] = 2;
      showToastBanner('🌪️ TRẢM PHONG NHẤT KÍCH!', 'Toàn phe mở khóa tầm đánh siêu tốc trong 2 lượt!');
    } else if (hero.id === 'cultivator' && slot === 'ult') {
      const enemies = [];
      let bestAlly = null;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const p = board[r][c];
          if (!p || p.type === 'K' || p.type === 'k') continue;
          if (p.side === oppSide) enemies.push({ r, c });
          else if (!bestAlly || p.type === 'R' || p.type === 'r' || p.type === 'Q') bestAlly = { r, c };
        }
      }
      enemies.slice(0, 2).forEach((e) => state.frozen.push({ r: e.r, c: e.c, ttl: 2 }));
      if (bestAlly) state.powerTiles.push(bestAlly);
      showToastBanner('❄️ HÔ PHONG HOÁN VŨ!', 'Đóng băng 2 quân địch & triệu hồi Ô Tăng Lực ×2!');
    } else if (hero.id === 'empress' && slot === 'ult') {
      const pawns = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const p = board[r][c];
          if (p && p.side === oppSide && ['P', 'p', 'G', 'a'].includes(p.type)) {
            pawns.push({ r, c, distMid: Math.abs(r - rows / 2) });
          }
        }
      }
      pawns.sort((a, b) => a.distMid - b.distMid);
      pawns.slice(0, 2).forEach((t) => {
        board[t.r][t.c] = null;
        removeStatusAt(t.r, t.c);
        state.fireTiles.push({ r: t.r, c: t.c, side, ttl: 3 });
      });
      showToastBanner('🔥 PHƯỢNG HOÀNG LIÊU NGUYÊN!', `Thiêu rụi ${Math.min(2, pawns.length)} quân địch & để lại Vùng Lửa!`);
    } else if (hero.id === 'frostqueen' && slot === 'ult') {
      const enemies = [];
      let allyToShield = null;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const p = board[r][c];
          if (!p || p.type === 'K' || p.type === 'k') continue;
          if (p.side === oppSide) enemies.push({ r, c });
          else if (!allyToShield && !hasShieldAt(r, c)) allyToShield = { r, c };
        }
      }
      enemies.slice(0, 2).forEach((e) => state.frozen.push({ r: e.r, c: e.c, ttl: 2 }));
      if (allyToShield) state.shields.push({ r: allyToShield.r, c: allyToShield.c, side });
      showToastBanner('❄️ VĨNH HẰNG BĂNG GIỚI!', 'Đóng băng 2 quân địch & tạo Khiên Băng hộ thể!');
    } else if (hero.id === 'archmage' && slot === 'skill1') {
      spawnDynamicTerrain(board, rows, cols);
      showToastBanner('🌀 MỞ CỔNG THỜI KHÔNG!', 'Cặp Cổng Dịch Chuyển vừa được tái định vị!');
    } else if (hero.id === 'archmage' && slot === 'ult') {
      state.extraTurns[side] += 1;
      showToastBanner('⏳ NGƯNG ĐỌNG THỜI KHÔNG!', 'Bạn nhận thêm 1 lượt đi liên tiếp!');
    } else if (hero.id === 'paladin' && slot === 'ult') {
      // Revive strongest captured ally piece near royal
      const lostList = capturedList?.[side] || [];
      const fallbackType = side === 'chess' ? 'N' : 'c';
      const reviveType = lostList.length ? lostList[lostList.length - 1] : fallbackType;
      const homeRowMin = side === 'chess' ? rows - 3 : 0;
      const homeRowMax = side === 'chess' ? rows - 1 : 2;
      const spots = randomEmptyCells(board, rows, cols, 1, homeRowMin, homeRowMax);
      if (spots.length) {
        board[spots[0].r][spots[0].c] = { type: reviveType, side, revealed: true };
        if (lostList.length) lostList.pop();
        showToastBanner('✨ THÁNH QUANG PHỤC SINH!', 'Một chiến binh đồng minh vừa hồi sinh trở lại bàn cờ!');
      } else {
        showToastBanner('⚠️ KHÔNG CÒN Ô TRỐNG!', 'Bọc Khiên Thánh thay thế cho 1 quân đồng minh!');
      }
    }

    finishSkillCast(side, slot, hero);
  }

  function handleSkillTargetClick(r, c, board, rows, cols, onRender) {
    const tgt = state.targeting;
    if (!tgt) return false;
    if (!isValidSkillTarget(r, c, board, rows, cols)) {
      state.targeting = null;
      updateSkillHUD();
      onRender?.();
      return true;
    }

    const hero = getHero(tgt.heroId);
    const skill = tgt.slot === 'ult' ? hero.ult : hero.skill1;

    // 2-step skills
    if ((skill.target === 'two_allies' || skill.target === 'ally_then_empty_near2') && tgt.step === 0) {
      tgt.step = 1;
      tgt.firstCell = { r, c };
      showToastBanner('🎯 CHỌN MỤC TIÊU THỨ 2', skill.target === 'two_allies' ? 'Bấm vào quân đồng minh thứ 2 để hoán đổi!' : 'Bấm vào ô trống trong bán kính 2 ô để dịch chuyển!');
      onRender?.();
      return true;
    }

    // Apply single-step or step-2 skill effect!
    if (hero.id === 'lubu' && tgt.slot === 'skill1') {
      state.hunBuffCell = { r, c, side: tgt.side };
      showToastBanner('🔥 CHIẾN HỒN LỮ BỐ!', 'Quân được chọn ăn địch lượt này sẽ được đi thêm 1 bước!');
    } else if (hero.id === 'wukong' && tgt.slot === 'skill1' && tgt.firstCell) {
      const moving = board[tgt.firstCell.r][tgt.firstCell.c];
      board[r][c] = moving;
      board[tgt.firstCell.r][tgt.firstCell.c] = null;
      moveStatusMarkers(tgt.firstCell.r, tgt.firstCell.c, r, c);
      showToastBanner('☁️ CÂN ĐẨU VÂN!', 'Dịch chuyển tức thì thành công!');
    } else if (hero.id === 'wukong' && tgt.slot === 'ult') {
      board[r][c] = { type: tgt.side === 'chess' ? 'R' : 'r', side: tgt.side, revealed: true };
      showToastBanner('🐒 72 PHÉP BIẾN HÓA!', 'Tốt đã hóa thân thành Xe uy mãnh!');
    } else if (hero.id === 'shadow' && tgt.slot === 'skill1') {
      state.traps.push({ r, c, side: tgt.side, kind: 'shadow', ttl: 5 });
      showToastBanner('🪤 ĐẶT ÁM ẢNH BẪY!', 'Bẫy ẩn đã được gài thành công!');
    } else if ((hero.id === 'shadow' || hero.id === 'thunderlord' || hero.id === 'dragonlord') && tgt.slot === 'ult') {
      board[r][c] = null;
      removeStatusAt(r, c);
      showToastBanner('💥 SÁT CHIÊU ĐOẠT MỆNH!', 'Mục tiêu đối phương đã bị tiêu diệt ngay lập tức!');
    } else if (hero.id === 'valkyrie' && tgt.slot === 'skill1') {
      state.shields.push({ r, c, side: tgt.side });
      showToastBanner('🛡️ KHIÊN THÁNH QUANG!', 'Quân đồng minh đã được bảo hộ miễn nhiễm 1 đòn ăn!');
    } else if (hero.id === 'ronin' && tgt.slot === 'skill1' && tgt.firstCell) {
      const p1 = board[tgt.firstCell.r][tgt.firstCell.c];
      const p2 = board[r][c];
      board[tgt.firstCell.r][tgt.firstCell.c] = p2;
      board[r][c] = p1;
      showToastBanner('🌪️ HOÁN ẢNH PHONG BỘ!', 'Hai quân cờ đã hoán đổi vị trí tức thì!');
    } else if (hero.id === 'cultivator' && tgt.slot === 'skill1') {
      state.frozen.push({ r, c, ttl: 2 });
      showToastBanner('❄️ CẤM CHẾ ẤN!', 'Quân địch đã bị đóng băng trong 2 lượt!');
    } else if (hero.id === 'empress' && tgt.slot === 'skill1') {
      state.fireTiles.push({ r, c, side: tgt.side, ttl: 3 });
      showToastBanner('🔥 ĐỊA NGỤC HỎA ẤN!', 'Ô chiến trường đã bị phong tỏa bởi ngọn lửa trong 3 lượt!');
    } else if (hero.id === 'dragonlord' && tgt.slot === 'skill1') {
      const pushDir = tgt.side === 'chess' ? -1 : 1;
      const nr = r + pushDir;
      if (nr >= 0 && nr < rows && !board[nr][c]) {
        board[nr][c] = board[r][c];
        board[r][c] = null;
        moveStatusMarkers(r, c, nr, c);
        state.frozen.push({ r: nr, c, ttl: 1 });
      } else {
        state.frozen.push({ r, c, ttl: 1 });
      }
      showToastBanner('🐉 LONG UY TRẤN ÁP!', 'Đẩy lùi & làm choáng quân địch!');
    } else if (hero.id === 'frostqueen' && tgt.slot === 'skill1') {
      state.traps.push({ r, c, side: tgt.side, kind: 'frost', ttl: 5 });
      showToastBanner('❄️ ĐẶT BẪY BĂNG!', 'Bẫy Băng ẩn đã được kích hoạt!');
    } else if (hero.id === 'thunderlord' && tgt.slot === 'skill1') {
      state.traps.push({ r, c, side: tgt.side, kind: 'thunder', ttl: 5 });
      showToastBanner('⚡ ĐẶT LÔI TRÌ BẪY!', 'Lôi Trì ẩn đã sẵn sàng giáng sét!');
    } else if (hero.id === 'paladin' && tgt.slot === 'skill1') {
      state.shields.push({ r, c, side: tgt.side });
      state.rage[tgt.side] = Math.min(100, state.rage[tgt.side] + 25);
      showToastBanner('✨ HỘ THỂ QUANG MINH!', 'Bọc Khiên Thánh & hồi +25% Nộ Khí!');
    }

    finishSkillCast(tgt.side, tgt.slot, hero);
    onRender?.();
    return true;
  }

  function triggerSkill(side, slot, board, rows, cols, capturedList, onRender) {
    if (!state.enabled) return;
    const hero = getHeroForSide(side);
    const isUlt = slot === 'ult';
    if (isUlt && state.rage[side] < 100) {
      showToastBanner('⏳ CHƯA ĐỦ NỘ KHÍ!', `Cần 100% Nộ Khí (hiện có ${state.rage[side]}%).`);
      return;
    }
    if (!isUlt && state.cd[side] > 0) {
      showToastBanner('⏳ ĐANG HỒI CHIÊU!', `Còn ${state.cd[side]} lượt hồi chiêu.`);
      return;
    }

    // Cancel if clicking same active skill
    if (state.targeting && state.targeting.side === side && state.targeting.slot === slot) {
      state.targeting = null;
      updateSkillHUD();
      onRender?.();
      return;
    }

    const skill = isUlt ? hero.ult : hero.skill1;
    if (skill.target === 'instant') {
      executeInstantSkill(side, slot, hero, board, rows, cols, capturedList);
      onRender?.();
      return;
    }

    state.targeting = { side, slot, heroId: hero.id, step: 0, firstCell: null };
    showToastBanner(`🎯 ${skill.name.toUpperCase()}`, skill.desc);
    updateSkillHUD();
    onRender?.();
  }

  // Smart AI Skill Casting (AI casts Ult when 100% Rage or Skill 1 occasionally!)
  function maybeAiCastSkill(aiSide, board, rows, cols, capturedList, onRender) {
    if (!state.enabled) return false;
    const hero = getHeroForSide(aiSide);
    if (state.rage[aiSide] >= 100 && hero.ult.target === 'instant') {
      executeInstantSkill(aiSide, 'ult', hero, board, rows, cols, capturedList);
      onRender?.();
      return true;
    }
    if (state.cd[aiSide] === 0 && Math.random() < 0.25) {
      const s1 = hero.skill1;
      if (s1.target === 'instant') {
        executeInstantSkill(aiSide, 'skill1', hero, board, rows, cols, capturedList);
        onRender?.();
        return true;
      }
      // Simple AI auto-target for single-target skills
      state.targeting = { side: aiSide, slot: 'skill1', heroId: hero.id, step: 0, firstCell: null };
      const validCells = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (isValidSkillTarget(r, c, board, rows, cols)) validCells.push({ r, c });
        }
      }
      if (validCells.length && s1.target !== 'two_allies' && s1.target !== 'ally_then_empty_near2') {
        const pick = validCells[Math.floor(Math.random() * validCells.length)];
        handleSkillTargetClick(pick.r, pick.c, board, rows, cols, onRender);
        return true;
      }
      state.targeting = null;
    }
    return false;
  }

  // ==================== BOARD DECORATION HOOK (PORTALS, POWER ×2, FOG, TRAPS, FROZEN, SHIELD) ====================
  function decorateBoardCells(boardEl, board, rows, cols, isFlipped, viewerSide) {
    if (!state.enabled || !boardEl) return;

    // Precompute fog visibility map for viewerSide
    const visible = state.enableFog
      ? Array.from({ length: rows }, () => Array(cols).fill(false))
      : null;

    if (visible) {
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const p = board[r][c];
          if (p && p.side === viewerSide) {
            for (let dr = -2; dr <= 2; dr++) {
              for (let dc = -2; dc <= 2; dc++) {
                const nr = r + dr, nc = c + dc;
                if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) visible[nr][nc] = true;
              }
            }
          }
        }
      }
      if (state.lastRevealedEnemyCell) {
        const { r, c } = state.lastRevealedEnemyCell;
        if (visible[r]) visible[r][c] = true;
      }
    }

    for (let vr = 0; vr < rows; vr++) {
      for (let vc = 0; vc < cols; vc++) {
        const r = isFlipped ? rows - 1 - vr : vr;
        const c = isFlipped ? cols - 1 - vc : vc;
        const cell = boardEl.children[vr * cols + vc];
        if (!cell) continue;

        if (state.portals.some((pt) => pt.r === r && pt.c === c)) {
          cell.classList.add('tile-portal');
        }
        if (state.powerTiles.some((pt) => pt.r === r && pt.c === c)) {
          cell.classList.add('tile-power2x');
        }
        if (state.fireTiles.some((ft) => ft.r === r && ft.c === c && ft.ttl > 0)) {
          cell.classList.add('tile-fire');
        }
        // Only show traps belonging to viewerSide (opponent traps are hidden!)
        const myTrap = state.traps.find((t) => t.r === r && t.c === c && t.side === viewerSide);
        if (myTrap) {
          cell.classList.add('tile-trap-ally');
        }
        if (isFrozenAt(r, c)) {
          cell.classList.add('piece-frozen');
        }
        if (hasShieldAt(r, c)) {
          cell.classList.add('piece-shielded');
        }
        if (state.targeting && isValidSkillTarget(r, c, board, rows, cols)) {
          cell.classList.add('skill-target-valid');
        }
        if (visible && !visible[r][c]) {
          cell.classList.add('tile-fog');
        }
      }
    }
  }

  // ==================== IN-GAME SKILL HUD SYNC ====================
  function updateSkillHUD() {
    const bar = document.getElementById('hero-skill-hud');
    if (!bar) return;
    bar.classList.toggle('hidden', !state.enabled);
    if (!state.enabled) return;

    const mySide = window.__getMyActiveSide ? window.__getMyActiveSide() : 'chess';
    const oppSide = mySide === 'chess' ? 'xiangqi' : 'chess';
    const myHero = getHeroForSide(mySide);
    const oppHero = getHeroForSide(oppSide);

    const btnS1 = document.getElementById('btn-hero-skill1');
    const btnUlt = document.getElementById('btn-hero-ult');
    const rageFill = document.getElementById('hero-rage-fill');
    const rageText = document.getElementById('hero-rage-text');
    const oppBadge = document.getElementById('opp-hero-hud-tag');

    if (btnS1) {
      const cd = state.cd[mySide] || 0;
      const isAim = state.targeting?.slot === 'skill1';
      btnS1.disabled = cd > 0;
      btnS1.classList.toggle('targeting', isAim);
      btnS1.innerHTML = `<span class="sk-type">${myHero.skill1.type}</span><strong>${myHero.skill1.name}</strong><small>${cd > 0 ? `Hồi ${cd} lượt` : (isAim ? 'Chọn ô...' : 'Sẵn sàng')}</small>`;
      btnS1.title = myHero.skill1.desc;
    }
    if (btnUlt) {
      const rage = state.rage[mySide] || 0;
      const ready = rage >= 100;
      const isAim = state.targeting?.slot === 'ult';
      btnUlt.disabled = !ready;
      btnUlt.classList.toggle('ult-ready', ready);
      btnUlt.classList.toggle('targeting', isAim);
      btnUlt.innerHTML = `<span class="sk-type">💥 Sát Chiêu</span><strong>${myHero.ult.name}</strong><small>${ready ? (isAim ? 'Chọn mục tiêu!' : 'KÍCH HOẠT!') : `Nộ ${rage}%`}</small>`;
      btnUlt.title = myHero.ult.desc;
    }
    if (rageFill) rageFill.style.width = `${state.rage[mySide] || 0}%`;
    if (rageText) rageText.textContent = `${state.rage[mySide] || 0}%`;
    if (oppBadge) {
      oppBadge.textContent = `Đối thủ: ${oppHero.name} (Nộ ${state.rage[oppSide] || 0}%)`;
    }

    // Update bottom & top combatant avatars to show chosen Draft Heroes!
    const topAv = document.getElementById('top-player-avatar');
    const botAv = document.getElementById('bottom-player-avatar');
    if (botAv) botAv.innerHTML = `<img class="avatar-img-fit" src="${myHero.avatar}" alt="${myHero.name}" />`;
    if (topAv) topAv.innerHTML = `<img class="avatar-img-fit" src="${oppHero.avatar}" alt="${oppHero.name}" />`;
  }

  // ==================== BAN / PICK DRAFT MODAL CONTROLLER ====================
  let onDraftLaunchCallback = null;

  function openBanPickModal(onLaunch) {
    onDraftLaunchCallback = onLaunch;
    state.draftPhase = 'ban';
    state.bannedIds = [];
    state.myHeroId = '';
    state.oppHeroId = '';
    state.previewHeroId = HERO_ROSTER[0].id;
    renderDraftUI();
    document.getElementById('banpick-modal')?.classList.remove('hidden');
  }

  function closeBanPickModal() {
    document.getElementById('banpick-modal')?.classList.add('hidden');
  }

  function renderDraftUI() {
    const grid = document.getElementById('bp-hero-grid');
    const phaseBanner = document.getElementById('bp-phase-banner');
    const btnConfirm = document.getElementById('btn-bp-confirm');
    const btnLaunch = document.getElementById('btn-bp-launch');
    const mySlot = document.getElementById('bp-my-slot');
    const oppSlot = document.getElementById('bp-opp-slot');
    const banStrip = document.getElementById('bp-banned-strip');

    if (!grid) return;

    if (state.draftPhase === 'ban') {
      phaseBanner.innerHTML = `🚫 BƯỚC 1/2: <strong>CẤM TƯỚNG (BAN)</strong> — Chọn 1 tướng bạn muốn cấm khỏi trận đấu (Đối thủ cũng sẽ cấm 1 tướng)!`;
      phaseBanner.dataset.phase = 'ban';
    } else if (state.draftPhase === 'pick') {
      phaseBanner.innerHTML = `⚔️ BƯỚC 2/2: <strong>CHỌN CHIẾN THẦN (PICK)</strong> — Chọn 1 trong ${HERO_ROSTER.length - state.bannedIds.length} tướng còn lại để xuất trận!`;
      phaseBanner.dataset.phase = 'pick';
    } else {
      phaseBanner.innerHTML = `🔥 <strong>ĐỘI HÌNH SẴN SÀNG!</strong> Kiểm tra 2 Chiêu & Địa Hình Biến Dị rồi bấm <strong>KHAI TRẬN CHIẾN THẦN</strong>!`;
      phaseBanner.dataset.phase = 'ready';
    }

    // Render 12 Hero Portrait Cards
    grid.innerHTML = HERO_ROSTER.map((h) => {
      const isBanned = state.bannedIds.includes(h.id);
      const isMine = state.myHeroId === h.id;
      const isOpp = state.oppHeroId === h.id;
      const isPreview = state.previewHeroId === h.id;
      const cls = [
        'bp-card',
        isBanned ? 'is-banned' : '',
        isMine ? 'is-mine' : '',
        isOpp ? 'is-opp' : '',
        isPreview ? 'is-preview' : '',
      ].filter(Boolean).join(' ');
      const tag = isBanned ? '🚫 BỊ CẤM' : isMine ? '✓ BẠN CHỌN' : isOpp ? '🤖 ĐỐI THỦ' : h.roleTag;
      return `
        <button type="button" class="${cls}" data-hero-id="${h.id}" style="--h-accent:${h.accent}">
          <img src="${h.avatar}" alt="${h.name}" loading="lazy" />
          <span class="bp-card-badge">${tag}</span>
          <div class="bp-card-name">${h.name}</div>
        </button>
      `;
    }).join('');

    // Render Inspector Preview
    const prev = getHero(state.previewHeroId);
    const insp = document.getElementById('bp-inspector');
    if (insp && prev) {
      insp.style.setProperty('--h-accent', prev.accent);
      insp.innerHTML = `
        <div class="bp-insp-top">
          <img class="bp-insp-img" src="${prev.avatar}" alt="${prev.name}" />
          <div>
            <span class="bp-insp-role">${prev.roleTag} • ${prev.role}</span>
            <h3>${prev.name}</h3>
            <small>${prev.title}</small>
            <p class="bp-insp-quote">"${prev.quote}"</p>
          </div>
        </div>
        <div class="bp-skill-box">
          <div class="bp-skill-head">
            <span class="bp-sk-badge s1">CHIÊU 1 • ${prev.skill1.type}</span>
            <span class="bp-sk-cd">Hồi ${prev.skill1.cd} lượt</span>
          </div>
          <strong>${prev.skill1.name}</strong>
          <p>${prev.skill1.desc}</p>
        </div>
        <div class="bp-skill-box is-ult">
          <div class="bp-skill-head">
            <span class="bp-sk-badge ult">SÁT CHIÊU • NỘ 100%</span>
          </div>
          <strong>💥 ${prev.ult.name}</strong>
          <p>${prev.ult.desc}</p>
        </div>
      `;
    }

    // Slots & Banned List
    if (banStrip) {
      banStrip.innerHTML = state.bannedIds.length
        ? `<span>Đã cấm:</span>` + state.bannedIds.map((id) => `<span class="bp-ban-pill">🚫 ${getHero(id).name}</span>`).join('')
        : `<span>Chưa cấm tướng nào</span>`;
    }
    if (mySlot) {
      const mh = state.myHeroId ? getHero(state.myHeroId) : null;
      mySlot.innerHTML = mh
        ? `<img src="${mh.avatar}" alt="${mh.name}" /><div><small>BẠN CHỌN</small><strong>${mh.name}</strong></div>`
        : `<div class="bp-slot-empty">❓ Chưa chọn tướng</div>`;
    }
    if (oppSlot) {
      const oh = state.oppHeroId ? getHero(state.oppHeroId) : null;
      oppSlot.innerHTML = oh
        ? `<img src="${oh.avatar}" alt="${oh.name}" /><div><small>ĐỐI THỦ</small><strong>${oh.name}</strong></div>`
        : `<div class="bp-slot-empty">🤖 Đang chờ Ban/Pick</div>`;
    }

    const previewDisabled = state.bannedIds.includes(state.previewHeroId);
    if (btnConfirm) {
      btnConfirm.classList.toggle('hidden', state.draftPhase === 'ready');
      btnConfirm.disabled = previewDisabled;
      btnConfirm.textContent = state.draftPhase === 'ban'
        ? `🚫 CẤM ${prev.name.toUpperCase()}`
        : `⚔️ CHỌN ${prev.name.toUpperCase()}`;
    }
    if (btnLaunch) {
      btnLaunch.classList.toggle('hidden', state.draftPhase !== 'ready');
    }
  }

  function bindBanPickEvents() {
    document.getElementById('bp-hero-grid')?.addEventListener('click', (e) => {
      const card = e.target.closest('[data-hero-id]');
      if (!card) return;
      state.previewHeroId = card.dataset.heroId;
      renderDraftUI();
    });

    document.getElementById('btn-bp-confirm')?.addEventListener('click', () => {
      if (state.bannedIds.includes(state.previewHeroId)) return;

      if (state.draftPhase === 'ban') {
        state.bannedIds.push(state.previewHeroId);
        // AI opponent also bans 1 random remaining hero
        const rem = HERO_ROSTER.filter((h) => !state.bannedIds.includes(h.id));
        if (rem.length > 2) {
          const aiBan = rem[Math.floor(Math.random() * rem.length)];
          state.bannedIds.push(aiBan.id);
        }
        state.draftPhase = 'pick';
        const firstAvail = HERO_ROSTER.find((h) => !state.bannedIds.includes(h.id));
        if (firstAvail) state.previewHeroId = firstAvail.id;
        renderDraftUI();
      } else if (state.draftPhase === 'pick') {
        state.myHeroId = state.previewHeroId;
        // AI picks 1 random available hero (not banned, not myHeroId)
        const rem = HERO_ROSTER.filter((h) => !state.bannedIds.includes(h.id) && h.id !== state.myHeroId);
        const aiPick = rem[Math.floor(Math.random() * rem.length)] || HERO_ROSTER[0];
        state.oppHeroId = aiPick.id;
        state.draftPhase = 'ready';
        renderDraftUI();
      }
    });

    document.getElementById('btn-bp-quick')?.addEventListener('click', () => {
      // Quick random Ban/Pick for instant play!
      const pool = [...HERO_ROSTER].sort(() => Math.random() - 0.5);
      state.bannedIds = [pool[0].id, pool[1].id];
      state.myHeroId = pool[2].id;
      state.oppHeroId = pool[3].id;
      state.previewHeroId = state.myHeroId;
      state.draftPhase = 'ready';
      renderDraftUI();
    });

    document.getElementById('btn-bp-launch')?.addEventListener('click', () => {
      state.enablePortals = Boolean(document.getElementById('chk-bp-portals')?.checked ?? true);
      state.enablePowerTiles = Boolean(document.getElementById('chk-bp-power')?.checked ?? true);
      state.enableFog = Boolean(document.getElementById('chk-bp-fog')?.checked ?? false);
      state.enabled = true;
      closeBanPickModal();
      onDraftLaunchCallback?.();
    });

    document.getElementById('btn-bp-close')?.addEventListener('click', closeBanPickModal);
  }

  document.addEventListener('DOMContentLoaded', bindBanPickEvents);

  window.HeroArena = {
    ROSTER: HERO_ROSTER,
    state,
    getHero,
    getHeroForSide,
    openBanPickModal,
    closeBanPickModal,
    resetMatchState,
    augmentLegalMoves,
    tryBlockCaptureWithShield,
    onAfterMove,
    handleSkillTargetClick,
    triggerSkill,
    maybeAiCastSkill,
    decorateBoardCells,
    updateSkillHUD,
    isFrozenAt,
    showToastBanner,
  };
})();
