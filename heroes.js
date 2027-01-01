// ==================== ĐÔNG TÂY ĐỐI QUYẾT v7.1.0: CHIẾN THẦN ĐẤU TRƯỜNG (BALANCE PATCH) ====================
// Hệ thống 120 Năng Lượng dùng chung cho cả Chiêu 1 (35-60 NL) & Sát Chiêu (80-120 NL)
// 12 Tướng × 2 Chiêu cân bằng + Ban/Pick + 3 Địa Hình Biến Dị (Cổng Dịch Chuyển, Ô Tăng Lực ×2, Sương Mù)
(() => {
  'use strict';

  const MAX_ENERGY = 120;

  // Dynamic energy cost (50 - 80 NL) for Wukong's Cân Đẩu Vân based on teleported piece strength
  function getWukongTeleportCost(piece) {
    if (!piece) return 50;
    const t = piece.type;
    if (['P', 'p', 'G', 'a'].includes(t)) return 50;
    if (['B', 'e'].includes(t)) return 60;
    if (['N', 'h', 'c'].includes(t)) return 70;
    return 80; // R, r, Q
  }

  // Legacy helper kept exported (now delegates to 50-80 NL for dynamic skill1)
  function getDynamicPieceEnergyCost(piece) {
    return getWukongTeleportCost(piece);
  }

  // Thunderlord Ult hit chance (80% near your Royal -> 40% deep in enemy backline)
  function getThunderHitChance(board, rows, cols, casterSide, targetR, targetC) {
    let royalR = casterSide === 'chess' ? rows - 1 : 0;
    let royalC = Math.floor(cols / 2);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const p = board[r]?.[c];
        if (p && p.side === casterSide && (p.type === 'K' || p.type === 'k')) {
          royalR = r;
          royalC = c;
          break;
        }
      }
    }
    const dist = Math.hypot(targetR - royalR, targetC - royalC);
    if (dist <= 3.5) return 70;
    if (dist <= 5.5) return 60;
    if (dist <= 7.5) return 50;
    return 40;
  }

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
        cost: 55,
        cd: 3,
        target: 'ally',
        desc: 'Tốn 55 NL. Bọc Chiến Hồn cho 1 quân mình: nếu ăn quân địch ở lượt này sẽ được đi thêm 1 nước!',
      },
      ult: {
        name: 'Vô Song Loạn Vũ',
        type: '💥 Sát Chiêu',
        cost: 120,
        target: 'instant',
        desc: 'Tốn 120 NL. Kích hoạt Nhị Liên Kích: toàn phe được đi liên tiếp 2 nước trong lượt này!',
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
      quote: 'Một bước Cân Đẩu Vân, biến hóa khôn lường!',
      skill1: {
        name: 'Cân Đẩu Vân',
        type: '✨ Phép',
        cost: 50,
        dynamicCost: true,
        costLabel: '50-80 NL',
        cd: 3,
        target: 'ally_then_empty_near2',
        desc: 'Tốn 50–80 NL tùy quân dịch chuyển (Tốt/Sĩ: 50, Tượng: 60, Mã/Pháo: 70, Xe/Hậu: 80) và mất 20 HP của quân đó. Chọn 1 quân mình (trừ Vua/Tướng) rồi chọn ô trống bán kính 2 ô để dịch chuyển. Sau khi dịch chuyển KHÔNG thể ăn Vua/Tướng địch trong nước đó!',
      },
      ult: {
        name: '72 Phép Biến Hóa',
        type: '💥 Sát Chiêu',
        cost: 120,
        target: 'ally_pawn',
        desc: 'Tốn 120 NL. Chọn 1 Tốt của mình hóa thân thành Xe (♖/車) trong 3 lượt (hết 3 lượt tự hoàn nguyên thành Tốt)!',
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
      quote: 'Trong bóng tối, không kẻ thù nào thoát khỏi lưỡi dao đoạt mệnh.',
      skill1: {
        name: 'Ám Ảnh Bẫy',
        type: '🪤 Bẫy',
        cost: 45,
        cd: 3,
        target: 'empty',
        desc: 'Tốn 45 NL. Đặt 1 Bẫy Hắc Ám ẩn trên ô trống: quân địch bước vào bị Trói Chân 1 lượt!',
      },
      ult: {
        name: 'Ảnh Bộ Xuyên Tâm',
        type: '💥 Sát Chiêu',
        cost: 120,
        target: 'enemy_nonroyal',
        desc: 'Tốn 120 NL. Gây -120 HP cố định lên 1 quân địch bất kỳ (trừ Vua/Tướng) — mục tiêu dính bẫy hoặc mất máu trước sẽ bị hạ gục tức thì!',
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
      quote: 'Thánh Kiếm phong ấn mọi kẻ thù — dù mạnh đến đâu cũng phải dừng bước!',
      skill1: {
        name: 'Khiên Phản Kiếm',
        type: '🛡️ Thủ',
        cost: 50,
        cd: 3,
        target: 'ally',
        desc: 'Tốn 50 NL. Bọc Khiên Phản Kiếm cho 1 quân mình (trừ Vua/Tướng): miễn nhiễm 1 lần bị ăn và phản ngay -40 HP lên kẻ tấn công khi vỡ khiên!',
      },
      ult: {
        name: 'Thánh Kiếm Phán Quyết',
        type: '💥 Sát Chiêu',
        cost: 120,
        target: 'enemy_nonroyal',
        desc: 'Tốn 120 NL. Đóng băng 2 lượt quân địch bất kỳ (trừ Vua/Tướng) + bọc 2 Khiên Phản Kiếm (-40 HP khi vỡ) cho đồng minh!',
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
        cost: 45,
        cd: 3,
        target: 'two_allies',
        desc: 'Tốn 45 NL. Chọn 2 quân bất kỳ của mình (trừ Vua/Tướng) để hoán đổi vị trí tức thì!',
      },
      ult: {
        name: 'Trảm Phong Nhất Kích',
        type: '💥 Sát Chiêu',
        cost: 120,
        target: 'instant',
        desc: 'Tốn 120 NL. Tăng cường toàn quân trong 2 lượt: Hậu/Tịnh/Tượng bỏ giới hạn ≤2 và Mã bỏ cản chân!',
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
      quote: 'Một niệm Cấm Chế, khóa chân vạn địch!',
      skill1: {
        name: 'Cấm Chế Ấn',
        type: '✨ Phép',
        cost: 55,
        cd: 3,
        target: 'enemy_nonroyal',
        desc: 'Tốn 55 NL. Chọn 1 quân địch (trừ Vua/Tướng) để khóa chân không thể di chuyển trong đúng 1 lượt!',
      },
      ult: {
        name: 'Hô Phong Hoán Vũ',
        type: '💥 Sát Chiêu',
        cost: 120,
        target: 'instant',
        desc: 'Tốn 120 NL. Khóa chân 2 quân địch mạnh nhất (trừ Vua/Tướng) trong 1 lượt + tạo Ô Tăng Lực ×2 dưới quân mạnh nhất của mình!',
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
        cost: 40,
        cd: 3,
        target: 'empty',
        desc: 'Tốn 40 NL. Đốt cháy 1 ô trống thành Vùng Lửa trong 3 lượt — phong tỏa không cho quân địch đi vào!',
      },
      ult: {
        name: 'Phượng Hoàng Liêu Nguyên',
        type: '💥 Sát Chiêu',
        cost: 120,
        target: 'two_river_enemies',
        desc: 'Tốn 120 NL. Chọn tối đa 2 quân địch bất kỳ ở vùng gần sông (trừ Vua/Tướng) đốt -45 HP & để lại Vệt Lửa 4 lượt: đứng trong lửa mất -40 HP/lượt đến chết (quân phe ta bước vào chịu 1/2 = -20 HP/lượt)!',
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
        cost: 50,
        cd: 3,
        target: 'enemy_nonroyal',
        desc: 'Tốn 50 NL. Đẩy lùi 1 quân địch (trừ Vua/Tướng) về phía sân địch 1 ô và gây Choáng 1 lượt!',
      },
      ult: {
        name: 'Hắc Long Thôn Thiên',
        type: '💥 Sát Chiêu',
        cost: 120,
        target: 'enemy_nonroyal',
        desc: 'Tốn 120 NL. Triệu hồi Hắc Long tiêu diệt 1 quân địch (trừ Vua/Tướng) đang đứng trên nửa sân mình!',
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
        cost: 45,
        cd: 3,
        target: 'empty',
        desc: 'Tốn 45 NL. Đặt Bẫy Băng ẩn trên 1 ô trống: quân địch bước vào sẽ bị Đóng Băng 1 lượt!',
      },
      ult: {
        name: 'Vĩnh Hằng Băng Giới',
        type: '💥 Sát Chiêu',
        cost: 120,
        target: 'instant',
        desc: 'Tốn 120 NL. Đóng băng 2 quân địch gần Vua/Tướng mình nhất trong 1 lượt + bọc Khiên Thánh cho 1 quân mình!',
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
      quote: 'Cửu Thiên Thần Lôi giáng thế — kẻ càng tiến gần càng khó thoát!',
      skill1: {
        name: 'Lôi Trì Biến Hình',
        type: '🪤 Bẫy',
        cost: 55,
        cd: 3,
        target: 'empty',
        desc: 'Tốn 55 NL. Đặt Lôi Trì ẩn trên ô trống: quân địch bước vào (trừ Vua/Tướng) sẽ bị sét làm suy yếu, biến thành Tốt trong 3 lượt!',
      },
      ult: {
        name: 'Cửu Thiên Thần Lôi',
        type: '💥 Sát Chiêu',
        cost: 120,
        target: 'enemy_nonroyal',
        desc: 'Tốn 120 NL. Giáng Thiên Lôi xuống 1 quân địch (trừ Vua/Tướng) với tỉ lệ tiêu diệt 70% → 40% tùy khoảng cách (trượt vẫn gây -80 HP + Choáng 1 lượt)!',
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
        cost: 35,
        cd: 3,
        target: 'instant',
        desc: 'Tốn 35 NL. Tái tạo cặp Cổng Dịch Chuyển mới ngay lập tức trên bàn cờ!',
      },
      ult: {
        name: 'Ngưng Đọng Thời Không',
        type: '💥 Sát Chiêu',
        cost: 120,
        target: 'instant',
        desc: 'Tốn 120 NL. Ngưng đọng thời gian đối thủ — bạn lập tức nhận thêm 1 lượt đi liên tiếp (cấm chiếu bí / ăn Vua–Tướng trong lượt thêm)!',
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
        cost: 50,
        cd: 3,
        target: 'ally',
        desc: 'Tốn 50 NL. Bọc Khiên Thánh Quang cho 1 quân đồng minh (trừ Vua/Tướng) miễn nhiễm 1 lần bị ăn và hồi ngay +30 HP!',
      },
      ult: {
        name: 'Thánh Quang Phục Sinh',
        type: '💥 Sát Chiêu',
        cost: 120,
        target: 'instant',
        desc: 'Tốn 120 NL. Chọn tùy ý 1 quân đã bị hạ từ CẢ 2 BÊN (quân mình hoặc quân địch) để hồi sinh về phe bạn tại ô trống ngẫu nhiên xung quanh Vua/Tướng!',
      },
    },
    {
      id: 'vampire',
      name: 'Huyết Ma Bá Tước',
      title: 'Chúa Tể Hút Máu',
      role: 'Hút Máu',
      roleTag: '🩸 Công',
      accent: '#e11d48',
      avatar: 'assets/avatars/vampire.jpg',
      quote: 'Mỗi giọt sinh lực của ngươi sẽ thắp sáng lại đội quân của ta!',
      skill1: {
        name: 'Huyết Nha Hút Hồn',
        type: '🩸 Hút Máu',
        cost: 45,
        cd: 3,
        target: 'enemy_nonroyal',
        desc: 'Tốn 45 NL. Gây 60 sát thương HP cho 1 quân địch (trừ Vua/Tướng) và hồi ngay +60 HP cho quân mình bị thương nặng nhất!',
      },
      ult: {
        name: 'Huyết Nguyệt Trận',
        type: '💥 Sát Chiêu',
        cost: 120,
        target: 'instant',
        desc: 'Tốn 120 NL. Rút 55 HP từ tối đa 3 quân địch gần sông nhất và hồi sáng lại máu cho toàn quân mình đang bị thương!',
      },
    },
    {
      id: 'healer',
      name: 'Thánh Nữ Dược Sư',
      title: 'Tiên Dược Cứu Thế',
      role: 'Hồi Máu',
      roleTag: '💚 Thủ',
      accent: '#10b981',
      avatar: 'assets/avatars/healer.jpg',
      quote: 'Dưới ánh Cam Lộ, bóng tối thương tích sẽ lập tức tan biến!',
      skill1: {
        name: 'Cam Lộ Hồi Xuân',
        type: '💚 Hồi Máu',
        cost: 40,
        cd: 3,
        target: 'ally',
        desc: 'Tốn 40 NL. Hồi đầy 100% HP (sáng rực trở lại) và giải độc cho 1 quân đồng minh được chọn!',
      },
      ult: {
        name: 'Thánh Tuyền Phổ Độ',
        type: '💥 Sát Chiêu',
        cost: 120,
        target: 'instant',
        desc: 'Tốn 120 NL. Hồi 65% Max HP & giải độc cho TOÀN BỘ quân đồng minh trên bàn cờ + tăng +50 Max HP cho 2 quân chủ lực!',
      },
    },
    {
      id: 'berserker',
      name: 'Cuồng Chiến Bạo Vương',
      title: 'Bạo Chúa Cuồng Nộ',
      role: 'Cuồng Nộ',
      roleTag: '💢 Công',
      accent: '#f97316',
      avatar: 'assets/avatars/berserker.jpg',
      quote: 'Càng mất máu càng điên cuồng — kẻ yếu máu tất phải gục ngã!',
      skill1: {
        name: 'Huyết Chiến Cuồng Nộ',
        type: '💢 Công',
        cost: 50,
        cd: 3,
        target: 'ally',
        desc: 'Tốn 50 NL. Tự hiến 40% HP của 1 quân mình để hóa Super Saiyan Cuồng Nộ (2 lượt): lập tức nổ sóng xung kích -45 HP quanh bản thân (1 ô), đồng thời khi ăn quân địch sẽ đánh lan -50 HP (phạm vi 1 ô, tối đa 3 quân) và -20 HP (phạm vi 2 ô, tối đa 2 quân)!',
      },
      ult: {
        name: 'Địa Chấn Hủy Diệt',
        type: '💥 Sát Chiêu',
        cost: 120,
        target: 'instant',
        desc: 'Tốn 120 NL. Gây 100 sát thương chuẩn HP lên TẤT CẢ quân địch đang bị mất máu (đang tối) trên bàn cờ (trừ Vua/Tướng)!',
      },
    },
    {
      id: 'venom',
      name: 'Độc Cô Độc Sư',
      title: 'Bậc Thầy Cổ Độc',
      role: 'Độc Dược',
      roleTag: '☠️ Bẫy',
      accent: '#84cc16',
      avatar: 'assets/avatars/venom.jpg',
      quote: 'Nhìn chúng tối dần từng lượt trong nọc độc thật tuyệt diệu...',
      skill1: {
        name: 'Cổ Độc Trúng Đích',
        type: '☠️ Độc',
        cost: 45,
        cd: 3,
        target: 'enemy_nonroyal',
        desc: 'Tốn 45 NL. Hạ độc 1 quân địch (trừ Vua/Tướng): mất 35 HP mỗi lượt trong 3 lượt liên tiếp!',
      },
      ult: {
        name: 'Vạn Độc Phệ Tâm',
        type: '💥 Sát Chiêu',
        cost: 120,
        target: 'instant',
        desc: 'Tốn 120 NL. Gieo Cổ Độc 3 lượt (-35 HP/lượt) lên tối đa 3 quân địch có lượng máu cao nhất (trừ Vua/Tướng)!',
      },
    },
    {
      id: 'wuchang',
      name: 'Hắc Bạch Vô Thường',
      title: 'Khắc Chế • Phá Buff',
      role: 'Khắc Chế',
      roleTag: '⚖️ Phép',
      accent: '#e2e8f0',
      avatar: 'assets/avatars/wuchang.jpg',
      quote: 'Sinh tử vô thường — mọi hào quang hộ thể trước mặt ta đều tan biến!',
      skill1: {
        name: 'Câu Hồn Tác',
        type: '⚖️ Phá Buff',
        cost: 50,
        cd: 3,
        target: 'enemy_nonroyal',
        desc: 'Tốn 50 NL. Gỡ sạch Khiên / Chiến Hồn / Cuồng Nộ / Biến Hóa trên 1 quân địch (trừ Vua/Tướng). Gỡ được ≥1 buff → hoàn ngay +20 NL!',
      },
      ult: {
        name: 'Quỷ Môn Tịch Diệt',
        type: '💥 Sát Chiêu',
        cost: 120,
        target: 'instant',
        desc: 'Tốn 120 NL. Áp 2 lượt Khóa Chiêu + Suy Kiệt NL (địch chỉ nhận +6 NL/nước thay vì +12/+24) và xóa sạch bẫy ẩn địch trong bán kính 2 ô!',
      },
    },
    {
      id: 'oracle',
      name: 'Thiên Cơ Lão Nhân',
      title: 'Phép • Thế Cờ',
      role: 'Thế Cờ',
      roleTag: '🔮 Phép',
      accent: '#38bdf8',
      avatar: 'assets/avatars/oracle.jpg',
      quote: 'Thiên cơ bất khả lộ — một nét ấn định đoạt cả cục diện!',
      skill1: {
        name: 'Khóa Lộ Ấn',
        type: '🔮 Ấn Ký',
        cost: 45,
        cd: 3,
        target: 'empty',
        desc: 'Tốn 45 NL. Đánh dấu 1 ô lộ thiên trong 2 lượt. Quân địch đi qua hoặc dừng vào ô bị khóa chân 1 lượt + Chặn Hồi +15 HP lượt kế!',
      },
      ult: {
        name: 'Hoán Vị Thiên Cơ',
        type: '💥 Sát Chiêu',
        cost: 120,
        target: 'two_enemies_near3',
        desc: 'Tốn 120 NL. Đổi chỗ 2 quân cùng phe của địch cách nhau ≤ 3 ô (trừ Vua/Tướng) + gây -35 HP chấn động lên cả 2 quân đó!',
      },
    },
    {
      id: 'stoneguard',
      name: 'Sơn Thần Hộ Pháp',
      title: 'Thủ • Địa Hình',
      role: 'Địa Hình',
      roleTag: '🪨 Thủ',
      accent: '#d97706',
      avatar: 'assets/avatars/stoneguard.jpg',
      quote: 'Bất động như sơn — một bức thạch bích chặn đứng thiên quân vạn mã!',
      skill1: {
        name: 'Thạch Bích',
        type: '🪨 Địa Hình',
        cost: 45,
        cd: 3,
        target: 'empty',
        desc: 'Tốn 45 NL. Dựng 1 tường đá trên ô trống trong 2 lượt (chặn Xe/Hậu đi xuyên, làm ngòi Pháo được; không thể ăn/chiếu vào tường)!',
      },
      ult: {
        name: 'Địa Chấn Đẩy Lùi',
        type: '💥 Sát Chiêu',
        cost: 120,
        target: 'any_cell',
        desc: 'Tốn 120 NL. Chọn 1 ô tâm: đẩy lùi mọi quân địch xung quanh (1 ô, trừ Vua/Tướng) ra ngoài 1 ô. Quân va tường/mép bàn/quân khác chịu -65 HP + Chặn Hồi 2 lượt!',
      },
    },
    {
      id: 'ironcavalry',
      name: 'Thiết Kỵ Thống Lĩnh',
      title: 'Công • Phản Đòn',
      role: 'Phản Đòn',
      roleTag: '⚔️ Công',
      accent: '#f43f5e',
      avatar: 'assets/avatars/ironcavalry.jpg',
      quote: 'Kẻ nào dám chạm vào Thiết Kỵ của ta sẽ phải trả giá bằng máu!',
      skill1: {
        name: 'Xung Phong Bộ',
        type: '⚔️ Xung Phong',
        cost: 40,
        cd: 3,
        target: 'ally_charge',
        desc: 'Tốn 40 NL. Chọn 1 quân Tốt/Mã/Tượng/Tịnh lướt thẳng tiến 2 ô trống về phía sân địch (cấm chiếu bí / ăn Vua–Tướng ngay nước đó)!',
      },
      ult: {
        name: 'Quân Lệnh Phản Công',
        type: '💥 Sát Chiêu',
        cost: 120,
        target: 'instant',
        desc: 'Tốn 120 NL. Hiệu lực 2 lượt (tối đa 2 lần): khi bị ăn 1 quân, kẻ ăn chịu -70 HP & mất thưởng +24 NL (chỉ nhận +12); đồng minh gần nhất +60 HP; phe mình thêm +16 NL (tổng +30 NL kèm +14 bù mặc định)!',
      },
    },
  ];

  const HERO_MAP = Object.fromEntries(HERO_ROSTER.map((h) => [h.id, h]));

  const PIECE_COMBAT_STATS = {
    P: { hp: 100 }, p: { hp: 100 },
    G: { hp: 100 }, a: { hp: 100 },
    B: { hp: 150 }, e: { hp: 150 },
    N: { hp: 150 }, h: { hp: 150 },
    c: { hp: 150 },
    R: { hp: 200 }, r: { hp: 200 },
    Q: { hp: 200 },
    K: { hp: 100 }, k: { hp: 100 },
  };

  function getPieceStats(type) {
    return PIECE_COMBAT_STATS[type] || { hp: 100 };
  }

  function ensurePieceHp(piece) {
    if (!piece) return;
    if (typeof piece.maxHp !== 'number' || typeof piece.hp !== 'number') {
      const st = getPieceStats(piece.type);
      piece.maxHp = st.hp;
      piece.hp = st.hp;
    }
  }

  function initBoardHp(board, rows, cols) {
    if (!board) return;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (board[r]?.[c]) {
          const st = getPieceStats(board[r][c].type);
          board[r][c].maxHp = st.hp;
          board[r][c].hp = st.hp;
        }
      }
    }
  }

  function applyDirectDamage(board, r, c, dmg) {
    const p = board[r]?.[c];
    if (!p || p.type === 'K' || p.type === 'k') return false;
    ensurePieceHp(p);
    p.hp = Math.max(0, p.hp - dmg);
    if (p.hp <= 0) {
      board[r][c] = null;
      removeStatusAt(r, c);
      pushTransientFx(r, c, 'shatter', 1450);
      return true; // killed
    }
    return false;
  }

  // ==================== RUNTIME STATE ====================
  const state = {
    enabled: false,
    enablePortals: true,
    enablePowerTiles: true,
    enablePieceHp: true,
    enableFog: false,

    draftPhase: 'ban',
    bannedIds: [],
    myHeroId: 'lubu',
    oppHeroId: 'cultivator',
    previewHeroId: 'lubu',

    heroes: { chess: 'lubu', xiangqi: 'cultivator' },
    cd: { chess: 0, xiangqi: 0 },
    cd2: { chess: 0, xiangqi: 0 },       // Skill 2 (Copy Enemy Skill): 7-turn cooldown after cast!
    copiedSkill: { chess: null, xiangqi: null }, // { heroId, slot: 'skill1'|'ult', ttl: 2|4 }
    copyPickerOpen: false,
    energy: { chess: 35, xiangqi: 35 },  // 0 .. MAX_ENERGY (120)
    extraTurns: { chess: 0, xiangqi: 0 },
    windBuffTurns: { chess: 0, xiangqi: 0 },
    hunBuffCell: null,

    // Online Synchronized Ban/Pick state
    onlineMode: false,
    onlineIsHost: true,
    onlineSendFn: null,
    onlineMyBanDone: false,
    onlineOppBanDone: false,
    onlineMyPickDone: false,
    onlineOppPickDone: false,

    targeting: null, // { side, slot: 'skill1'|'ult', heroId, step: 0, firstCell: null }

    portals: [],
    powerTiles: [],
    traps: [],       // [{ r, c, side, kind: 'shadow'|'frost'|'thunder', ttl }]
    fireTiles: [],   // [{ r, c, side, ttl }]
    frozen: [],      // [{ r, c, ttl }]
    shields: [],     // [{ r, c, side }]
    transformed: [], // [{ r, c, origType, side, ttl }]
    poisoned: [],    // [{ r, c, side, dmg, ttl }]
    critBuff: [],    // [{ r, c, side }] -> Berserker X2 damage buff!
    transientFx: [], // [{ r, c, kind: 'heal'|'teleport'|'shatter', until }]
    silenceTurns: { chess: 0, xiangqi: 0 },     // Wuchang Ult: block casting skills
    drainTurns: { chess: 0, xiangqi: 0 },       // Wuchang Ult: +6 NL per move only
    sealTiles: [],                              // Oracle S1: [{ r, c, side, ttl }]
    stoneWalls: [],                             // Stoneguard S1: [{ r, c, side, ttl }]
    healBlock: [],                              // [{ r, c, ttl }] -> blocks +15 HP regen
    counterOrder: { chess: null, xiangqi: null }, // Ironcavalry Ult: { turns, charges }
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
    state.cd2 = { chess: 0, xiangqi: 0 };
    state.copiedSkill = { chess: null, xiangqi: null };
    state.copyPickerOpen = false;
    state.energy = { chess: 35, xiangqi: 35 };
    state.extraTurns = { chess: 0, xiangqi: 0 };
    state.windBuffTurns = { chess: 0, xiangqi: 0 };
    state.hunBuffCell = null;
    state.targeting = null;
    state.traps = [];
    state.fireTiles = [];
    state.frozen = [];
    state.shields = [];
    state.transformed = [];
    state.poisoned = [];
    state.critBuff = [];
    state.transientFx = [];
    state.silenceTurns = { chess: 0, xiangqi: 0 };
    state.drainTurns = { chess: 0, xiangqi: 0 };
    state.sealTiles = [];
    state.stoneWalls = [];
    state.healBlock = [];
    state.counterOrder = { chess: null, xiangqi: null };
    state.turnCounter = 0;
    state.lastRevealedEnemyCell = null;

    if (mySide === 'xiangqi') {
      state.heroes = { xiangqi: state.myHeroId, chess: state.oppHeroId };
    } else {
      state.heroes = { chess: state.myHeroId, xiangqi: state.oppHeroId };
    }

    if (state.enabled && board) {
      initBoardHp(board, rows, cols);
      spawnDynamicTerrain(board, rows, cols);
    } else {
      state.portals = [];
      state.powerTiles = [];
    }
    updateSkillHUD();
  }

  // ==================== STATUS HELPERS ====================
  function pushTransientFx(r, c, kind, durMs = 1400) {
    if (!state.transientFx) state.transientFx = [];
    const now = Date.now();
    state.transientFx = state.transientFx.filter((fx) => fx.until > now);
    state.transientFx.push({ r, c, kind, until: now + durMs });
  }

  function isFrozenAt(r, c) {
    return state.enabled && state.frozen.some((f) => f.r === r && f.c === c && f.ttl > 0);
  }

  function hasShieldAt(r, c) {
    return state.enabled && state.shields.some((s) => s.r === r && s.c === c);
  }

  function isFireBlockedFor(r, c, side) {
    return state.enabled && state.fireTiles.some((f) => f.r === r && f.c === c && f.kind !== 'burn' && f.side !== side && f.ttl > 0);
  }

  function isNearRiverRow(r, rows) {
    const mid = Math.floor(rows / 2);
    return r >= mid - 2 && r <= mid + 1;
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
    state.transformed.forEach((tr) => {
      if (tr.r === fromR && tr.c === fromC) { tr.r = toR; tr.c = toC; }
    });
    state.poisoned.forEach((po) => {
      if (po.r === fromR && po.c === fromC) { po.r = toR; po.c = toC; }
    });
    state.critBuff.forEach((cb) => {
      if (cb.r === fromR && cb.c === fromC) { cb.r = toR; cb.c = toC; }
    });
    if (state.hunBuffCell && state.hunBuffCell.r === fromR && state.hunBuffCell.c === fromC) {
      state.hunBuffCell.r = toR;
      state.hunBuffCell.c = toC;
    }
  }

  function removeStatusAt(r, c) {
    state.shields = state.shields.filter((s) => !(s.r === r && s.c === c));
    state.frozen = state.frozen.filter((f) => !(f.r === r && f.c === c));
    state.transformed = state.transformed.filter((tr) => !(tr.r === r && tr.c === c));
    state.poisoned = state.poisoned.filter((po) => !(po.r === r && po.c === c));
    state.critBuff = state.critBuff.filter((cb) => !(cb.r === r && cb.c === c));
    if (state.healBlock) state.healBlock = state.healBlock.filter((hb) => !(hb.r === r && hb.c === c));
  }

  function swapStatusMarkers(r1, c1, r2, c2) {
    const swapArr = (arr) => {
      if (!arr) return;
      arr.forEach((item) => {
        if (item.r === r1 && item.c === c1) { item.r = r2; item.c = c2; }
        else if (item.r === r2 && item.c === c2) { item.r = r1; item.c = c1; }
      });
    };
    swapArr(state.shields);
    swapArr(state.frozen);
    swapArr(state.transformed);
    swapArr(state.poisoned);
    swapArr(state.critBuff);
    swapArr(state.healBlock);
    if (state.hunBuffCell) {
      if (state.hunBuffCell.r === r1 && state.hunBuffCell.c === c1) { state.hunBuffCell.r = r2; state.hunBuffCell.c = c2; }
      else if (state.hunBuffCell.r === r2 && state.hunBuffCell.c === c2) { state.hunBuffCell.r = r1; state.hunBuffCell.c = c1; }
    }
  }

  function isStoneWallAt(r, c) {
    return (state.stoneWalls || []).some((w) => w.r === r && w.c === c && w.ttl > 0);
  }

  function isPathBlockedByStoneWall(r1, c1, r2, c2) {
    const dr = Math.sign(r2 - r1);
    const dc = Math.sign(c2 - c1);
    if (dr !== 0 && dc !== 0 && Math.abs(r2 - r1) !== Math.abs(c2 - c1)) return false;
    let cr = r1 + dr;
    let cc = c1 + dc;
    while (cr !== r2 || cc !== c2) {
      if (isStoneWallAt(cr, cc)) return true;
      cr += dr;
      cc += dc;
    }
    return false;
  }

  // ==================== EXTRA MOVES FROM POWER TILE (×2) & WIND BUFF ====================
  function augmentLegalMoves(board, r, c, baseMoves, rows, cols) {
    if (!state.enabled) return baseMoves;
    const p = board[r]?.[c];
    if (!p) return baseMoves;

    if (isFrozenAt(r, c)) return [];

    let moves = baseMoves.filter((m) => {
      if (isFireBlockedFor(m.r, m.c, p.side)) return false;
      if (isStoneWallAt(m.r, m.c)) return false;
      // Sliding pieces (except Cannon jumping & Knight/Horse) cannot pass through Stone Walls
      if (p.type !== 'N' && p.type !== 'h' && p.type !== 'c' && isPathBlockedByStoneWall(r, c, m.r, m.c)) {
        return false;
      }
      return true;
    });

    // Cannon ('c') CAN use a Stone Wall as a jump screen to capture an enemy behind it!
    if (p.type === 'c' && state.stoneWalls && state.stoneWalls.some((w) => w.ttl > 0)) {
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        let screens = 0;
        for (let step = 1; step < Math.max(rows, cols); step++) {
          const nr = r + dr * step;
          const nc = c + dc * step;
          if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) break;
          const wall = isStoneWallAt(nr, nc);
          const occ = board[nr]?.[nc];
          if (wall) {
            screens++;
            if (screens > 1) break;
            continue;
          }
          if (occ) {
            if (screens === 1 && occ.side !== p.side && !isFireBlockedFor(nr, nc, p.side)) {
              if (!moves.some((m) => m.r === nr && m.c === nc)) moves.push({ r: nr, c: nc });
            }
            screens++;
            if (screens > 1) break;
          }
        }
      }
    }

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

      if (p.type === 'Q' || p.type === 'B' || p.type === 'e') {
        for (const [dr, dc] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
          for (let step = 1; step < Math.max(rows, cols); step++) {
            if (!addIfValid(r + dr * step, c + dc * step)) break;
          }
        }
      }
      if (p.type === 'h') {
        for (const [dr, dc] of [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]) {
          addIfValid(r + dr, c + dc);
        }
      }
      if (p.type === 'P' || p.type === 'p') {
        const dir = p.side === 'chess' ? -1 : 1;
        addIfValid(r + dir, c - 1);
        addIfValid(r + dir, c + 1);
      }
      if (p.type === 'G' || p.type === 'a') {
        for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]]) {
          addIfValid(r + dr * 2, c + dc * 2);
        }
      }
    }

    if (state.noRoyalKillTurn && state.noRoyalKillTurn[p.side]) {
      return moves.filter((m) => {
        const dst = board[m.r]?.[m.c];
        return !(dst && (dst.type === 'K' || dst.type === 'k'));
      });
    }
    return moves;
  }

  // ==================== BEFORE / AFTER MOVE HOOKS ====================
  function tryBlockCaptureWithShield(fromR, fromC, toR, toC, board) {
    if (!state.enabled) return false;
    const target = board[toR]?.[toC];
    if (!target) return false;
    const shieldIdx = state.shields.findIndex((s) => s.r === toR && s.c === toC);
    if (shieldIdx === -1) return false;

    const shield = state.shields.splice(shieldIdx, 1)[0];
    if (shield.reflectDmg && board[fromR]?.[fromC]) {
      const killed = applyDirectDamage(board, fromR, fromC, shield.reflectDmg);
      window.HeroVFX40?.spawnFloatText(document.getElementById('board-cinema-fx'), ((fromC + 0.5) / 9) * 100, ((fromR + 0.5) / 10) * 100, `-${shield.reflectDmg} PHẢN KIẾM!`, 'dmg', 80, 900);
      showToastBanner('⚔️ KHIÊN PHẢN KIẾM!', killed ? 'Vỡ khiên phản -40 HP hạ gục kẻ tấn công!' : 'Vỡ khiên chặn đòn & phản -40 HP lên kẻ tấn công!');
    } else {
      showToastBanner('🛡️ KHIÊN THÁNH ĐỠ ĐÒN!', 'Quân phòng thủ đã chặn đứng đòn tấn công!');
    }
    return true;
  }

  // ATK removed in v12.7.0: normal captures always resolve directly (HP is retained for Poison / HP-damage skills!)
  function resolveAttackWithHp() {
    return false;
  }

  function onAfterMove(board, rows, cols, moverSide, fromR, fromC, toR, toC, capturedPiece) {
    if (!state.enabled) return { extraTurn: false, finalR: toR, finalC: toC };
    if (state.noRoyalKillTurn) state.noRoyalKillTurn[moverSide] = false;

    // Remove captured victim's status markers at (toR, toC) FIRST, BEFORE moving the attacker's own markers there!
    if (capturedPiece) {
      state.frozen = state.frozen.filter((f) => !(f.r === toR && f.c === toC));
      state.transformed = state.transformed.filter((tr) => !(tr.r === toR && tr.c === toC));
      state.poisoned = state.poisoned.filter((po) => !(po.r === toR && po.c === toC));
      state.shields = state.shields.filter((s) => !(s.r === toR && s.c === toC));
      state.critBuff = state.critBuff.filter((cb) => !(cb.r === toR && cb.c === toC));
    }
    moveStatusMarkers(fromR, fromC, toR, toC);

    let finalR = toR;
    let finalC = toC;

    // Berserker Super Saiyan Splash: -50 HP (range 1, max 3) & -20 HP (range 2, max 2) on capture!
    if (capturedPiece && state.critBuff.some((cb) => cb.r === toR && cb.c === toC && cb.side === moverSide)) {
      const r1Targets = [];
      const r2Targets = [];
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dist = Math.max(Math.abs(dr), Math.abs(dc));
          if (dist === 0) continue;
          const nr = toR + dr;
          const nc = toC + dc;
          const np = board[nr]?.[nc];
          if (np && np.side !== moverSide && np.type !== 'K' && np.type !== 'k') {
            if (dist === 1) r1Targets.push({ r: nr, c: nc });
            else if (dist === 2) r2Targets.push({ r: nr, c: nc });
          }
        }
      }
      let splashHits = 0;
      let splashKills = 0;
      r1Targets.slice(0, 3).forEach((t) => {
        splashHits++;
        if (applyDirectDamage(board, t.r, t.c, 50)) splashKills++;
      });
      r2Targets.slice(0, 2).forEach((t) => {
        splashHits++;
        if (applyDirectDamage(board, t.r, t.c, 20)) splashKills++;
      });
      if (splashHits > 0) {
        triggerBoardWeather('saiyan', 3200);
        showToastBanner(
          '⚡ CUỒNG NỘ ĐÁNH LAN!',
          `Sóng khí quét trúng ${splashHits} quân địch (-50 HP phạm vi 1 ô, -20 HP phạm vi 2 ô)${splashKills ? ` — hạ gục ${splashKills}` : ''}!`
        );
      }
    }

    // 1. Gain Energy (0 .. 120): +12 per move, +24 on capture (+6 only if Wuchang Drain active!), +14 when losing a piece
    const oppSide = moverSide === 'chess' ? 'xiangqi' : 'chess';
    const isDrained = (state.drainTurns?.[moverSide] || 0) > 0;
    const counterOrd = state.counterOrder?.[oppSide];
    const triggerCounter = Boolean(capturedPiece && counterOrd && counterOrd.turns > 0 && counterOrd.charges > 0);
    const moverGain = isDrained ? 6 : (capturedPiece && !triggerCounter ? 24 : 12);
    state.energy[moverSide] = Math.min(MAX_ENERGY, state.energy[moverSide] + moverGain);
    if (capturedPiece) {
      state.energy[oppSide] = Math.min(MAX_ENERGY, state.energy[oppSide] + 14);
    }

    // Ironcavalry Ult: Quân Lệnh Phản Công!
    if (triggerCounter) {
      counterOrd.charges -= 1;
      if (counterOrd.charges <= 0) state.counterOrder[oppSide] = null;
      const killerDied = applyDirectDamage(board, toR, toC, 70);
      state.energy[oppSide] = Math.min(MAX_ENERGY, state.energy[oppSide] + 16); // +16 extra (+30 total with +14 loss bonus)
      let bestAlly = null;
      let bestDist = 999;
      for (let ar = 0; ar < rows; ar++) {
        for (let ac = 0; ac < cols; ac++) {
          const ap = board[ar]?.[ac];
          if (ap && ap.side === oppSide && ap.type !== 'K' && ap.type !== 'k') {
            const d = Math.hypot(ar - toR, ac - toC);
            if (d < bestDist) {
              bestDist = d;
              bestAlly = { p: ap, r: ar, c: ac };
            }
          }
        }
      }
      if (bestAlly) {
        ensurePieceHp(bestAlly.p);
        bestAlly.p.hp = Math.min(bestAlly.p.maxHp, bestAlly.p.hp + 60);
        pushTransientFx(bestAlly.r, bestAlly.c, 'heal', 1500);
      }
      window.HeroVFX40?.play('ironcavalry', 'ult', {
        side: oppSide, rows, cols,
        p1: { r: toR, c: toC },
        p2: bestAlly ? { r: bestAlly.r, c: bestAlly.c } : null,
        isCounterProc: true,
      });
      showToastBanner(
        '⚔️ QUÂN LỆNH PHẢN CÔNG!',
        `Kẻ ăn chịu -70 HP${killerDied ? ' (tử trận!)' : ''} & mất thưởng +24 NL • Đồng minh +60 HP • Phe phản công +30 NL!`
      );
    }

    // Oracle S1: Check Khóa Lộ Ấn (passing through or landing on an enemy open seal tile!)
    if (state.sealTiles && state.sealTiles.length && board[toR]?.[toC]) {
      const hitSealIdx = state.sealTiles.findIndex((st) => {
        if (st.side === moverSide || st.ttl <= 0) return false;
        if (st.r === toR && st.c === toC) return true;
        // Check orthogonal/diagonal path between (fromR, fromC) and (toR, toC)
        const dr = Math.sign(toR - fromR);
        const dc = Math.sign(toC - fromC);
        if (dr === 0 || dc === 0 || Math.abs(toR - fromR) === Math.abs(toC - fromC)) {
          let cr = fromR + dr;
          let cc = fromC + dc;
          while (cr !== toR || cc !== toC) {
            if (st.r === cr && st.c === cc) return true;
            cr += dr;
            cc += dc;
          }
        }
        return false;
      });
      if (hitSealIdx !== -1) {
        state.sealTiles.splice(hitSealIdx, 1);
        const victim = board[toR]?.[toC];
        if (victim && victim.type !== 'K' && victim.type !== 'k') {
          state.frozen.push({ r: toR, c: toC, ttl: 1, kind: 'web' });
          state.healBlock.push({ r: toR, c: toC, ttl: 1 });
          showToastBanner('🔮 DẪM KHÓA LỘ ẤN!', 'Quân cờ bị khóa chân 1 lượt & Chặn Hồi +15 HP lượt kế!');
        }
      }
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
        pushTransientFx(toR, toC, 'teleport', 900);
        pushTransientFx(exit.r, exit.c, 'teleport', 1100);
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
        // Rebalanced Thunder Trap: Polymorph into Pawn for 3 turns instead of instant kill!
        const origType = victim.type;
        const pawnType = victim.side === 'chess' ? 'P' : 'p';
        if (origType !== pawnType) {
          victim.type = pawnType;
          state.transformed = state.transformed.filter((tr) => !(tr.r === finalR && tr.c === finalC));
          state.transformed.push({ r: finalR, c: finalC, origType, side: victim.side, ttl: 3 });
        }
        showToastBanner('⚡ LÔI TRÌ BIẾN HÌNH!', 'Quân cờ trúng sét suy yếu — hóa thành Tốt trong 3 lượt!');
        if (window.__getMyActiveSide && victim.side === window.__getMyActiveSide()) {
          showEnemyHitCard({
            heroName: 'Lôi Thần Chấn Thiên',
            avatar: getHero('thunderlord')?.avatar || '',
            skillName: 'Lôi Trì Biến Hình (Bẫy)',
            desc: 'Quân cờ của bạn vừa dẫm phải Bẫy Lôi Trì — bị sét đánh biến thành Tốt trong 3 lượt!',
            isUlt: false,
          });
        }
      } else if (!isRoyal) {
        state.frozen.push({ r: finalR, c: finalC, ttl: 1, kind: trap.kind === 'frost' ? 'ice' : 'web' });
        showToastBanner(trap.kind === 'frost' ? '❄️ BẪY BĂNG KÍCH HOẠT!' : '🪤 ÁM ẢNH BẪY!', 'Quân cờ bị trói chân 1 lượt!');
        if (window.__getMyActiveSide && victim.side === window.__getMyActiveSide()) {
          const isFrost = trap.kind === 'frost';
          showEnemyHitCard({
            heroName: isFrost ? 'Băng Hoàng Tuyết Cơ' : 'Ảnh Sư Tối Thượng',
            avatar: getHero(isFrost ? 'frostqueen' : 'shadow')?.avatar || '',
            skillName: isFrost ? 'Bẫy Băng (Bẫy)' : 'Ám Ảnh Bẫy (Bẫy)',
            desc: 'Quân cờ của bạn vừa dẫm phải bẫy ẩn của đối thủ — bị khóa chân / đóng băng trong 1 lượt!',
            isUlt: false,
          });
        }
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

    state.lastRevealedEnemyCell = { r: finalR, c: finalC, side: moverSide };

    // 5. Extra Turn vs Normal Turn Progression
    let grantExtra = false;
    if (state.extraTurns[moverSide] > 0) {
      state.extraTurns[moverSide]--;
      grantExtra = true;
    } else {
      state.turnCounter++;
      if (state.cd[moverSide] > 0) state.cd[moverSide]--;
      if (state.cd2[moverSide] > 0) state.cd2[moverSide]--;
      if (state.copiedSkill[moverSide]) {
        state.copiedSkill[moverSide].ttl -= 1;
        if (state.copiedSkill[moverSide].ttl <= 0) {
          state.copiedSkill[moverSide] = null;
          state.cd2[moverSide] = 7;
        }
      }
      if (state.windBuffTurns[moverSide] > 0) state.windBuffTurns[moverSide]--;

      // Tick temporary transformations (Wukong 3-turn Rook & Thunderlord 3-turn Pawn)
      for (let i = state.transformed.length - 1; i >= 0; i--) {
        const tr = state.transformed[i];
        tr.ttl -= 0.5;
        if (tr.ttl <= 0) {
          const curP = board[tr.r]?.[tr.c];
          if (curP && curP.side === tr.side) {
            curP.type = tr.origType;
            showToastBanner('✨ HẾT THỜI GIAN BIẾN HÓA!', 'Quân cờ đã hoàn nguyên về hình dạng ban đầu!');
          }
          state.transformed.splice(i, 1);
        }
      }

      // Balanced Passive Regen (+15 HP per own turn for injured, non-poisoned pieces)
      if (state.enablePieceHp) {
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const p = board[r]?.[c];
            if (!p || p.side !== moverSide || p.type === 'K' || p.type === 'k') continue;
            ensurePieceHp(p);
            if (p.hp < p.maxHp) {
              const isPoisoned = state.poisoned.some((po) => po.r === r && po.c === c);
              const isBurning = state.fireTiles.some((f) => f.r === r && f.c === c && f.kind === 'burn' && f.ttl > 0);
              const isHealBlocked = (state.healBlock || []).some((hb) => hb.r === r && hb.c === c && hb.ttl > 0);
              if (!isPoisoned && !isBurning && !isHealBlocked) {
                p.hp = Math.min(p.maxHp, p.hp + 15);
              }
            }
          }
        }
      }

      // Tick Burning Fire Trails (Empress Ult: -40 HP/turn to enemy, -20 HP/turn = 1/2 to ally!)
      for (let i = 0; i < state.fireTiles.length; i++) {
        const ft = state.fireTiles[i];
        if (ft.kind !== 'burn' || ft.ttl <= 0) continue;
        const p = board[ft.r]?.[ft.c];
        if (!p || p.type === 'K' || p.type === 'k') continue;
        if (p.side === moverSide) {
          const burnDmg = p.side === ft.side ? Math.round((ft.dmg || 40) / 2) : (ft.dmg || 40);
          const killed = applyDirectDamage(board, ft.r, ft.c, burnDmg);
          if (killed) {
            showToastBanner('🔥 THIÊU CHÁY TRONG BIỂN LỬA!', 'Một quân cờ không rời khỏi Vệt Lửa đã bị đốt tới chết!');
          }
        }
      }

      // Tick Wuchang Silence / Drain, Oracle SealTiles, Stoneguard StoneWalls, HealBlock & Ironcavalry CounterOrder
      if (state.silenceTurns?.[moverSide] > 0) state.silenceTurns[moverSide]--;
      if (state.drainTurns?.[moverSide] > 0) state.drainTurns[moverSide]--;
      if (state.counterOrder?.[moverSide]) {
        state.counterOrder[moverSide].turns -= 1;
        if (state.counterOrder[moverSide].turns <= 0) state.counterOrder[moverSide] = null;
      }
      if (state.sealTiles) {
        state.sealTiles.forEach((st) => { st.ttl -= 0.5; });
        state.sealTiles = state.sealTiles.filter((st) => st.ttl > 0);
      }
      if (state.stoneWalls) {
        state.stoneWalls.forEach((w) => { w.ttl -= 0.5; });
        state.stoneWalls = state.stoneWalls.filter((w) => w.ttl > 0);
      }
      if (state.healBlock) {
        state.healBlock.forEach((hb) => { hb.ttl -= 0.5; });
        state.healBlock = state.healBlock.filter((hb) => hb.ttl > 0);
      }

      // Tick Berserker Super Saiyan Buff (2 own turns)
      for (let i = state.critBuff.length - 1; i >= 0; i--) {
        const cb = state.critBuff[i];
        if (cb.side === moverSide && typeof cb.ttl === 'number') {
          cb.ttl -= 1;
          if (cb.ttl <= 0) state.critBuff.splice(i, 1);
        }
      }

      // Tick Poison Damage (-35 HP per turn)
      for (let i = state.poisoned.length - 1; i >= 0; i--) {
        const po = state.poisoned[i];
        po.ttl -= 0.5;
        if (Math.abs(po.ttl - Math.round(po.ttl)) < 0.01) {
          const killed = applyDirectDamage(board, po.r, po.c, po.dmg || 35);
          if (killed) {
            showToastBanner('☠️ ĐỘC PHÁT TỬ VONG!', 'Một quân cờ vừa gục ngã vì Cổ Độc!');
            state.poisoned.splice(i, 1);
            continue;
          }
        }
        if (po.ttl <= 0) state.poisoned.splice(i, 1);
      }

      state.frozen = state.frozen
        .map((f) => ({ ...f, ttl: f.ttl - 0.5 }))
        .filter((f) => f.ttl > 0);
      state.fireTiles = state.fireTiles
        .map((f) => ({ ...f, ttl: f.ttl - 0.5 }))
        .filter((f) => f.ttl > 0);
      state.traps = state.traps
        .map((t) => ({ ...t, ttl: t.ttl - 0.5 }))
        .filter((t) => t.ttl > 0);

      if (state.turnCounter > 0 && state.turnCounter % 8 === 0) {
        spawnDynamicTerrain(board, rows, cols);
        showToastBanner('🌌 THIÊN ĐỊA BIẾN ĐỔI!', 'Cổng Dịch Chuyển & Ô Tăng Lực ×2 vừa đổi vị trí!');
      }
    }

    updateSkillHUD();
    return { extraTurn: grantExtra, finalR, finalC };
  }

  // ==================== SKILL CUT-IN OVERLAY & TOAST ====================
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
    }, isUlt ? 1400 : 1000);
  }

  let toastTimer = null;
  function showToastBanner(title, sub) {
    const el = document.getElementById('hero-toast-banner');
    if (!el) return;
    el.innerHTML = `<strong>${title}</strong><span>${sub}</span>`;
    el.classList.remove('hidden');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 3200);
  }

  // ==================== V12.5.1: READABLE ENEMY-HIT SKILL CARD (7s DURATION, ONLY WHEN HIT!) ====================
  const OFFENSIVE_HIT_SKILLS = new Set([
    'shadow:ult', 'valkyrie:ult', 'wanglin:skill1', 'wanglin:ult',
    'phoenix:skill1', 'phoenix:ult', 'dragonlord:skill1', 'dragonlord:ult',
    'frostqueen:ult', 'thunderlord:ult', 'vampire:skill1', 'vampire:ult',
    'berserker:ult', 'venom:skill1', 'venom:ult', 'lubu:ult', 'chronomancer:ult',
  ]);
  let enemyHitTimer = null;
  let lastSeenHitEventId = 0;

  function showEnemyHitCard(ev) {
    if (!ev) return;
    let card = document.getElementById('enemy-skill-hit-card');
    if (!card) {
      card = document.createElement('div');
      card.id = 'enemy-skill-hit-card';
      card.className = 'enemy-skill-hit-card hidden';
      card.setAttribute('role', 'alert');
      document.body.appendChild(card);
    }
    const badgeTxt = ev.isUlt ? '💥 BẠN VỪA DÍNH SÁT CHIÊU!' : '⚡ BẠN VỪA DÍNH CHIÊU!';
    const imgHtml = ev.avatar ? `<img class="esh-avatar" src="${ev.avatar}" alt="${ev.heroName || ''}" />` : '';
    card.classList.toggle('is-ult', Boolean(ev.isUlt));
    card.innerHTML = `
      ${imgHtml}
      <div class="esh-body">
        <div class="esh-top">
          <span class="esh-badge">${badgeTxt}</span>
          <button type="button" class="esh-close" aria-label="Đóng">✕</button>
        </div>
        <strong class="esh-title">${ev.heroName || 'Chiến Thần'} • ${ev.skillName || 'Kỹ Năng'}</strong>
        <p class="esh-desc">${ev.desc || ''}</p>
        <div class="esh-progress"><span class="esh-progress-bar"></span></div>
      </div>
    `;
    card.classList.remove('hidden');
    // Restart 7-second smooth progress animation
    const bar = card.querySelector('.esh-progress-bar');
    if (bar) {
      bar.style.animation = 'none';
      void bar.offsetWidth;
      bar.style.animation = 'eshCountdown 7s linear forwards';
    }
    const hideCard = () => {
      card.classList.add('hidden');
      if (enemyHitTimer) { clearTimeout(enemyHitTimer); enemyHitTimer = null; }
    };
    card.querySelector('.esh-close')?.addEventListener('click', hideCard);
    if (enemyHitTimer) clearTimeout(enemyHitTimer);
    enemyHitTimer = setTimeout(hideCard, 7000);
  }

  // ==================== SKILL TARGETING & EXECUTION ====================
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
      // Dynamic energy check for Shadow & Valkyrie Ults (80-120 NL depending on target strength!)
      if (skill.dynamicCost) {
        const needed = getDynamicPieceEnergyCost(p);
        if ((state.energy[tgt.side] || 0) < needed) return false;
      }
      // Dragonlord Ult targets enemy on our half of the board
      if (tgt.heroId === 'dragonlord' && tgt.slot === 'ult') {
        const inMyHalf = tgt.side === 'chess' ? r >= Math.floor(rows / 2) : r < Math.floor(rows / 2);
        if (!inMyHalf) return false;
      }
      return true;
    }
    if (skill.target === 'two_river_enemies') {
      if (!p || p.side === tgt.side || isRoyal) return false;
      if (!isNearRiverRow(r, rows)) return false;
      if (tgt.step === 1 && tgt.firstCell && tgt.firstCell.r === r && tgt.firstCell.c === c) return false;
      return true;
    }
    if (skill.target === 'two_allies') {
      if (!p || p.side !== tgt.side || isRoyal) return false;
      if (tgt.step === 1 && tgt.firstCell && tgt.firstCell.r === r && tgt.firstCell.c === c) return false;
      return true;
    }
    if (skill.target === 'ally_then_empty_near2') {
      if (tgt.step === 0) {
        if (!p || p.side !== tgt.side || isRoyal) return false;
        if (!tgt.fromCopySlot && skill.dynamicCost && (state.energy[tgt.side] || 0) < getWukongTeleportCost(p)) return false;
        return true;
      }
      if (tgt.step === 1 && tgt.firstCell) {
        const dist = Math.max(Math.abs(r - tgt.firstCell.r), Math.abs(c - tgt.firstCell.c));
        return !p && dist >= 1 && dist <= 2;
      }
    }
    if (skill.target === 'two_enemies_near3') {
      if (!p || p.side === tgt.side || isRoyal) return false;
      if (tgt.step === 1 && tgt.firstCell) {
        if (tgt.firstCell.r === r && tgt.firstCell.c === c) return false;
        const dist = Math.max(Math.abs(r - tgt.firstCell.r), Math.abs(c - tgt.firstCell.c));
        return dist <= 3;
      }
      return true;
    }
    if (skill.target === 'any_cell') {
      return true;
    }
    if (skill.target === 'ally_charge') {
      if (!p || p.side !== tgt.side || !['P', 'p', 'N', 'h', 'B', 'e'].includes(p.type)) return false;
      const dir = tgt.side === 'chess' ? -1 : 1;
      const r1 = r + dir;
      const r2 = r + dir * 2;
      return r2 >= 0 && r2 < rows && !board[r1]?.[c] && !board[r2]?.[c] && !isStoneWallAt(r1, c) && !isStoneWallAt(r2, c);
    }
    return false;
  }

  function finishSkillCast(side, slot, hero, energySpent, fromCopySlot = false) {
    state.energy[side] = Math.max(0, (state.energy[side] || 0) - energySpent);
    if (fromCopySlot) {
      state.copiedSkill[side] = null;
      state.cd2[side] = 7;
    } else if (slot === 'skill1') {
      state.cd[side] = hero.skill1.cd || 3;
    }
    state.targeting = null;
    state.copyPickerOpen = false;

    const skObj = slot === 'ult' ? hero.ult : hero.skill1;
    if (OFFENSIVE_HIT_SKILLS.has(`${hero.id}:${slot}`)) {
      const hitEv = {
        id: Date.now() + Math.random(),
        casterSide: side,
        heroName: hero.name,
        avatar: hero.avatar,
        skillName: skObj.name,
        desc: skObj.desc,
        isUlt: slot === 'ult',
      };
      state.lastHitEvent = hitEv;
      const viewerSide = window.__getMyActiveSide ? window.__getMyActiveSide() : null;
      if (viewerSide && side !== viewerSide) {
        lastSeenHitEventId = hitEv.id;
        showEnemyHitCard(hitEv);
      }
    } else {
      state.lastHitEvent = null;
    }

    playSkillCutIn(hero, skObj.name, slot === 'ult');
    triggerBoardWeather(getHeroWeatherKind(hero.id, slot), 3200);
    updateSkillHUD();
    window.__syncOnlineHeroState?.();
  }

  function createSnapshot() {
    return {
      cd: { ...state.cd },
      cd2: { ...state.cd2 },
      copiedSkill: {
        chess: state.copiedSkill.chess ? { ...state.copiedSkill.chess } : null,
        xiangqi: state.copiedSkill.xiangqi ? { ...state.copiedSkill.xiangqi } : null,
      },
      energy: { ...state.energy },
      extraTurns: { ...state.extraTurns },
      noRoyalKillTurn: state.noRoyalKillTurn ? { ...state.noRoyalKillTurn } : { chess: false, xiangqi: false },
      windBuffTurns: { ...state.windBuffTurns },
      hunBuffCell: state.hunBuffCell ? { ...state.hunBuffCell } : null,
      portals: state.portals.map((p) => ({ ...p })),
      powerTiles: state.powerTiles.map((p) => ({ ...p })),
      traps: state.traps.map((t) => ({ ...t })),
      fireTiles: state.fireTiles.map((f) => ({ ...f })),
      frozen: state.frozen.map((f) => ({ ...f })),
      shields: state.shields.map((s) => ({ ...s })),
      transformed: state.transformed.map((tr) => ({ ...tr })),
      poisoned: state.poisoned.map((po) => ({ ...po })),
      critBuff: state.critBuff.map((cb) => ({ ...cb })),
      silenceTurns: state.silenceTurns ? { ...state.silenceTurns } : { chess: 0, xiangqi: 0 },
      drainTurns: state.drainTurns ? { ...state.drainTurns } : { chess: 0, xiangqi: 0 },
      sealTiles: (state.sealTiles || []).map((st) => ({ ...st })),
      stoneWalls: (state.stoneWalls || []).map((w) => ({ ...w })),
      healBlock: (state.healBlock || []).map((hb) => ({ ...hb })),
      counterOrder: {
        chess: state.counterOrder?.chess ? { ...state.counterOrder.chess } : null,
        xiangqi: state.counterOrder?.xiangqi ? { ...state.counterOrder.xiangqi } : null,
      },
      turnCounter: state.turnCounter,
      lastRevealedEnemyCell: state.lastRevealedEnemyCell ? { ...state.lastRevealedEnemyCell } : null,
      lastHitEvent: state.lastHitEvent ? { ...state.lastHitEvent } : null,
    };
  }

  function restoreSnapshot(snap) {
    if (!snap) return;
    state.cd = { ...snap.cd };
    state.cd2 = snap.cd2 ? { ...snap.cd2 } : { chess: 0, xiangqi: 0 };
    state.copiedSkill = snap.copiedSkill
      ? {
          chess: snap.copiedSkill.chess ? { ...snap.copiedSkill.chess } : null,
          xiangqi: snap.copiedSkill.xiangqi ? { ...snap.copiedSkill.xiangqi } : null,
        }
      : { chess: null, xiangqi: null };
    state.copyPickerOpen = false;
    state.energy = { ...snap.energy };
    state.extraTurns = { ...snap.extraTurns };
    state.noRoyalKillTurn = snap.noRoyalKillTurn ? { ...snap.noRoyalKillTurn } : { chess: false, xiangqi: false };
    state.windBuffTurns = { ...snap.windBuffTurns };
    state.hunBuffCell = snap.hunBuffCell ? { ...snap.hunBuffCell } : null;
    state.portals = (snap.portals || []).map((p) => ({ ...p }));
    state.powerTiles = (snap.powerTiles || []).map((p) => ({ ...p }));
    state.traps = (snap.traps || []).map((t) => ({ ...t }));
    state.fireTiles = (snap.fireTiles || []).map((f) => ({ ...f }));
    state.frozen = (snap.frozen || []).map((f) => ({ ...f }));
    state.shields = (snap.shields || []).map((s) => ({ ...s }));
    state.transformed = (snap.transformed || []).map((tr) => ({ ...tr }));
    state.poisoned = (snap.poisoned || []).map((po) => ({ ...po }));
    state.critBuff = (snap.critBuff || []).map((cb) => ({ ...cb }));
    state.silenceTurns = snap.silenceTurns ? { ...snap.silenceTurns } : { chess: 0, xiangqi: 0 };
    state.drainTurns = snap.drainTurns ? { ...snap.drainTurns } : { chess: 0, xiangqi: 0 };
    state.sealTiles = (snap.sealTiles || []).map((st) => ({ ...st }));
    state.stoneWalls = (snap.stoneWalls || []).map((w) => ({ ...w }));
    state.healBlock = (snap.healBlock || []).map((hb) => ({ ...hb }));
    state.counterOrder = snap.counterOrder
      ? {
          chess: snap.counterOrder.chess ? { ...snap.counterOrder.chess } : null,
          xiangqi: snap.counterOrder.xiangqi ? { ...snap.counterOrder.xiangqi } : null,
        }
      : { chess: null, xiangqi: null };
    state.turnCounter = snap.turnCounter || 0;
    state.lastRevealedEnemyCell = snap.lastRevealedEnemyCell ? { ...snap.lastRevealedEnemyCell } : null;
    state.targeting = null;
    updateSkillHUD();
    if (snap.lastHitEvent && snap.lastHitEvent.id && snap.lastHitEvent.id !== lastSeenHitEventId) {
      const viewerSide = window.__getMyActiveSide ? window.__getMyActiveSide() : null;
      if (viewerSide && snap.lastHitEvent.casterSide !== viewerSide) {
        lastSeenHitEventId = snap.lastHitEvent.id;
        showEnemyHitCard(snap.lastHitEvent);
      }
    }
  }

  function executeInstantSkill(side, slot, hero, board, rows, cols, capturedList, overrideCost = null, fromCopySlot = false) {
    const oppSide = side === 'chess' ? 'xiangqi' : 'chess';
    const cost = overrideCost !== null ? overrideCost : (slot === 'ult' ? hero.ult.cost : hero.skill1.cost);
    const skName = slot === 'ult' ? hero.ult.name : hero.skill1.name;
    window.__recordHeroSkillHistory?.(`⚡ ${hero.name}: ${skName} (-${cost} NL)`, side);

    if (hero.id === 'lubu' && slot === 'ult') {
      state.extraTurns[side] += 1;
      triggerCinemaClock();
      showToastBanner('💥 VÔ SONG LOẠN VŨ (-120 NL)!', 'Lữ Bố kích hoạt Nhị Liên Kích — đi liên tiếp 2 nước!');
    } else if (hero.id === 'ronin' && slot === 'ult') {
      state.windBuffTurns[side] = 2;
      showToastBanner('🌪️ TRẢM PHONG NHẤT KÍCH (-120 NL)!', 'Toàn phe mở khóa tầm đánh siêu tốc trong 2 lượt!');
    } else if (hero.id === 'cultivator' && slot === 'ult') {
      const enemies = [];
      const allies = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const p = board[r][c];
          if (!p || p.type === 'K' || p.type === 'k') continue;
          const val = REVIVE_PIECE_INFO[p.type]?.val || 1;
          if (p.side === oppSide) enemies.push({ r, c, val });
          else allies.push({ r, c, val });
        }
      }
      enemies.sort((a, b) => b.val - a.val);
      allies.sort((a, b) => b.val - a.val);
      const bestAlly = allies[0] || null;
      enemies.slice(0, 2).forEach((e) => state.frozen.push({ r: e.r, c: e.c, ttl: 1, kind: 'web' }));
      if (bestAlly && !state.powerTiles.some((pt) => pt.r === bestAlly.r && pt.c === bestAlly.c)) {
        state.powerTiles.push({ r: bestAlly.r, c: bestAlly.c });
      }
      showToastBanner('❄️ HÔ PHONG HOÁN VŨ (-120 NL)!', 'Khóa chân 2 quân địch mạnh nhất 1 lượt & tạo Ô Tăng Lực ×2 dưới quân mạnh nhất của bạn!');
    } else if (hero.id === 'frostqueen' && slot === 'ult') {
      let kr = side === 'chess' ? rows - 1 : 0;
      let kc = Math.floor(cols / 2);
      const enemies = [];
      let allyToShield = null;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const p = board[r][c];
          if (p && p.side === side && (p.type === 'K' || p.type === 'k')) { kr = r; kc = c; }
        }
      }
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const p = board[r][c];
          if (!p || p.type === 'K' || p.type === 'k') continue;
          if (p.side === oppSide) enemies.push({ r, c, dist: Math.hypot(r - kr, c - kc) });
          else if (!allyToShield && !hasShieldAt(r, c)) allyToShield = { r, c };
        }
      }
      enemies.sort((a, b) => a.dist - b.dist);
      enemies.slice(0, 2).forEach((e) => state.frozen.push({ r: e.r, c: e.c, ttl: 1, kind: 'ice' }));
      if (allyToShield) state.shields.push({ r: allyToShield.r, c: allyToShield.c, side });
      showToastBanner('❄️ VĨNH HẰNG BĂNG GIỚI (-120 NL)!', 'Đóng băng 2 quân địch gần Vua/Tướng nhất 1 lượt & bọc Khiên Băng!');
    } else if (hero.id === 'archmage' && slot === 'skill1') {
      spawnDynamicTerrain(board, rows, cols);
      showToastBanner('🌀 MỞ CỔNG THỜI KHÔNG (-35 NL)!', 'Cặp Cổng Dịch Chuyển vừa được tái định vị!');
    } else if (hero.id === 'archmage' && slot === 'ult') {
      state.extraTurns[side] += 1;
      if (!state.noRoyalKillTurn) state.noRoyalKillTurn = { chess: false, xiangqi: false };
      state.noRoyalKillTurn[side] = true;
      triggerCinemaClock();
      showToastBanner('⏳ NGƯNG ĐỌNG THỜI KHÔNG (-120 NL)!', 'Nhận thêm 1 lượt đi liên tiếp (cấm chiếu bí / ăn Vua–Tướng trong lượt thêm)!');
    } else if (hero.id === 'paladin' && slot === 'ult') {
      // AI / automatic fallback: pick the strongest fallen piece from EITHER side!
      const candidates = [];
      [side, oppSide].forEach((srcSide) => {
        const list = capturedList?.[srcSide] || [];
        list.forEach((t, idx) => {
          if (t === 'K' || t === 'k') return;
          candidates.push({ srcSide, idx, type: t, val: (REVIVE_PIECE_INFO[t]?.val || 1) });
        });
      });
      candidates.sort((a, b) => b.val - a.val);
      const spot = findRandomSpotNearRoyal(board, rows, cols, side);
      if (spot) {
        const chosen = candidates[0];
        const rawType = chosen ? chosen.type : (side === 'chess' ? 'N' : 'c');
        const finalType = mapReviveTypeForSide(rawType, side);
        const st = getPieceStats(finalType);
        board[spot.r][spot.c] = { type: finalType, side, revealed: true, hp: st.hp, maxHp: st.hp };
        if (chosen && capturedList?.[chosen.srcSide]) {
          capturedList[chosen.srcSide].splice(chosen.idx, 1);
        }
        pushTransientFx(spot.r, spot.c, 'heal', 1600);
        const info = REVIVE_PIECE_INFO[finalType] || { sym: '✨', name: 'Chiến binh' };
        showToastBanner('✨ THÁNH QUANG PHỤC SINH (-120 NL)!', `Hồi sinh ${info.sym} ${info.name} tại ô ngẫu nhiên xung quanh Vua/Tướng!`);
      } else {
        showToastBanner('⚠️ KHÔNG CÒN Ô TRỐNG!', 'Không có ô trống quanh Vua/Tướng để hồi sinh!');
      }
    } else if (hero.id === 'vampire' && slot === 'ult') {
      const enemies = [];
      const allies = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const p = board[r][c];
          if (!p || p.type === 'K' || p.type === 'k') continue;
          ensurePieceHp(p);
          if (p.side === oppSide) enemies.push({ r, c, distMid: Math.abs(r - rows / 2) });
          else if (p.hp < p.maxHp) allies.push({ p, r, c });
        }
      }
      enemies.sort((a, b) => a.distMid - b.distMid);
      let drained = 0;
      enemies.slice(0, 3).forEach((e) => {
        applyDirectDamage(board, e.r, e.c, 55);
        drained += 55;
      });
      if (allies.length && drained > 0) {
        const healEach = Math.ceil(drained / allies.length);
        allies.forEach(({ p: a, r: ar, c: ac }) => {
          a.hp = Math.min(a.maxHp, a.hp + healEach);
          pushTransientFx(ar, ac, 'heal', 1500);
        });
      }
      showToastBanner('🩸 HUYẾT NGUYỆT TRẬN (-120 NL)!', `Hút máu ${Math.min(3, enemies.length)} quân địch & hồi sáng lại đồng minh!`);
    } else if (hero.id === 'healer' && slot === 'ult') {
      let healed = 0;
      const majors = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const p = board[r][c];
          if (!p || p.side !== side) continue;
          ensurePieceHp(p);
          const healAmt = Math.round(p.maxHp * 0.65);
          if (p.hp < p.maxHp) {
            healed++;
            pushTransientFx(r, c, 'heal', 1500);
          }
          p.hp = Math.min(p.maxHp, p.hp + healAmt);
          state.poisoned = state.poisoned.filter((po) => !(po.r === r && po.c === c));
          if (['R', 'r', 'Q', 'c', 'N', 'h'].includes(p.type)) majors.push({ p, r, c });
        }
      }
      majors.slice(0, 2).forEach(({ p: m, r: mr, c: mc }) => {
        m.maxHp += 50;
        m.hp = Math.min(m.maxHp, m.hp + 50);
        pushTransientFx(mr, mc, 'heal', 1500);
      });
      showToastBanner('💚 THÁNH TUYỀN PHỔ ĐỘ (-120 NL)!', `Hồi +65% Max HP & giải độc toàn quân (${healed} quân hồi phục) + tăng +50 Max HP cho 2 chủ lực!`);
    } else if (hero.id === 'berserker' && slot === 'ult') {
      let hits = 0;
      let kills = 0;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const p = board[r][c];
          if (!p || p.side !== oppSide || p.type === 'K' || p.type === 'k') continue;
          ensurePieceHp(p);
          if (p.hp < p.maxHp) {
            hits++;
            if (applyDirectDamage(board, r, c, 100)) kills++;
          }
        }
      }
      showToastBanner('💢 ĐỊA CHẤN HỦY DIỆT (-120 NL)!', hits ? `Gây 100 sát thương chuẩn lên ${hits} quân địch mất máu (${kills} hạ gục)!` : 'Chưa có quân địch nào mất máu trên bàn cờ!');
    } else if (hero.id === 'venom' && slot === 'ult') {
      const enemies = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const p = board[r][c];
          if (!p || p.side !== oppSide || p.type === 'K' || p.type === 'k') continue;
          ensurePieceHp(p);
          enemies.push({ r, c, hp: p.hp });
        }
      }
      enemies.sort((a, b) => b.hp - a.hp);
      enemies.slice(0, 3).forEach((e) => {
        state.poisoned = state.poisoned.filter((po) => !(po.r === e.r && po.c === e.c));
        state.poisoned.push({ r: e.r, c: e.c, side: oppSide, dmg: 35, ttl: 3 });
      });
      showToastBanner('☠️ VẠN ĐỘC PHỆ TÂM (-120 NL)!', `Gieo Cổ Độc 3 lượt (-35 HP/lượt) lên ${Math.min(3, enemies.length)} quân địch!`);
    } else if (hero.id === 'wuchang' && slot === 'ult') {
      if (!state.silenceTurns) state.silenceTurns = { chess: 0, xiangqi: 0 };
      if (!state.drainTurns) state.drainTurns = { chess: 0, xiangqi: 0 };
      state.silenceTurns[oppSide] = 2;
      state.drainTurns[oppSide] = 2;
      const beforeTraps = state.traps.length;
      state.traps = state.traps.filter((t) => {
        if (t.side === side) return true;
        for (let rr = 0; rr < rows; rr++) {
          for (let cc = 0; cc < cols; cc++) {
            const p = board[rr]?.[cc];
            if (p && p.side === side && Math.max(Math.abs(rr - t.r), Math.abs(cc - t.c)) <= 2) return false;
          }
        }
        return true;
      });
      const cleared = beforeTraps - state.traps.length;
      showToastBanner(
        '⚖️ QUỶ MÔN TỊCH DIỆT (-120 NL)!',
        `Áp 2 lượt Khóa Chiêu + Suy Kiệt NL (+6 NL/nước)${cleared ? ` & xóa ${cleared} bẫy ẩn địch!` : '!'}`
      );
    } else if (hero.id === 'ironcavalry' && slot === 'ult') {
      if (!state.counterOrder) state.counterOrder = { chess: null, xiangqi: null };
      state.counterOrder[side] = { turns: 2, charges: 2 };
      showToastBanner('⚔️ QUÂN LỆNH PHẢN CÔNG (-120 NL)!', '2 lượt (tối đa 2 lần): bị ăn quân sẽ phản -70 HP kẻ ăn, hồi +60 HP đồng minh & +30 NL!');
    }

    window.HeroVFX40?.play(hero.id, slot, {
      side, rows, cols,
      p1: state.portals?.[0] || null,
      p2: state.portals?.[1] || null,
    });
    finishSkillCast(side, slot, hero, cost, fromCopySlot);
  }

  function handleSkillTargetClick(r, c, board, rows, cols, onRender) {
    const tgt = state.targeting;
    if (!tgt) return false;
    const hero = getHero(tgt.heroId);
    const skill = tgt.slot === 'ult' ? hero.ult : hero.skill1;

    if (!isValidSkillTarget(r, c, board, rows, cols)) {
      // Helpful feedback for Wukong S1 dynamic cost (50-80 NL) instead of silently cancelling!
      const clickedP = board[r]?.[c];
      if (hero.id === 'wukong' && tgt.slot === 'skill1' && tgt.step === 0 && clickedP && clickedP.side === tgt.side && clickedP.type !== 'K' && clickedP.type !== 'k') {
        const needed = getWukongTeleportCost(clickedP);
        const curE = state.energy[tgt.side] || 0;
        if (!tgt.fromCopySlot && curE < needed) {
          showToastBanner(`⚡ CẦN ${needed} NL ĐỂ DỊCH CHUYỂN QUÂN NÀY!`, `Hiện có ${curE} NL (Tốt/Sĩ: 50, Tượng: 60, Mã/Pháo: 70, Xe/Hậu: 80 NL).`);
          return true;
        }
      }
      state.targeting = null;
      updateSkillHUD();
      onRender?.();
      return true;
    }

    if ((skill.target === 'two_allies' || skill.target === 'ally_then_empty_near2' || skill.target === 'two_river_enemies' || skill.target === 'two_enemies_near3') && tgt.step === 0) {
      if (skill.target === 'two_river_enemies') {
        // Count how many other valid river enemies exist; if only 1 exists, fire immediately on 1 target!
        let otherCount = 0;
        for (let rr = 0; rr < rows; rr++) {
          for (let cc = 0; cc < cols; cc++) {
            if (rr === r && cc === c) continue;
            const ep = board[rr]?.[cc];
            if (ep && ep.side !== tgt.side && ep.type !== 'K' && ep.type !== 'k' && isNearRiverRow(rr, rows)) {
              otherCount++;
            }
          }
        }
        if (otherCount > 0) {
          tgt.step = 1;
          tgt.firstCell = { r, c };
          showToastBanner('🔥 CHỌN QUÂN ĐỊCH THỨ 2 GẦN SÔNG', 'Bấm vào quân địch thứ 2 ở vùng sông để thiêu đốt cả 2!');
          onRender?.();
          return true;
        }
      } else {
        tgt.step = 1;
        tgt.firstCell = { r, c };
        const step2Msg =
          skill.target === 'two_allies' ? 'Bấm vào quân đồng minh thứ 2 để hoán đổi!' :
          skill.target === 'two_enemies_near3' ? 'Bấm vào quân địch thứ 2 cách nhau ≤ 3 ô để Hoán Vị & gây -35 HP!' :
          'Bấm vào ô trống bán kính 2 ô để dịch chuyển (-20 HP quân dịch chuyển)!';
        showToastBanner('🎯 CHỌN MỤC TIÊU THỨ 2', step2Msg);
        onRender?.();
        return true;
      }
    }

    const targetPiece = board[r]?.[c];
    const sourcePiece = tgt.firstCell ? board[tgt.firstCell.r]?.[tgt.firstCell.c] : null;
    let energySpent = tgt.fromCopySlot
      ? 0
      : (hero.id === 'wukong' && tgt.slot === 'skill1' && sourcePiece
        ? getWukongTeleportCost(sourcePiece)
        : (skill.dynamicCost ? getDynamicPieceEnergyCost(targetPiece) : skill.cost));
    window.__recordHeroSkillHistory?.(`⚡ ${hero.name}: ${skill.name}${energySpent ? ` (-${energySpent} NL)` : ' (Sao Chép)'}`, tgt.side);

    let vfxExtraP2 = null;
    if (hero.id === 'lubu' && tgt.slot === 'skill1') {
      state.hunBuffCell = { r, c, side: tgt.side };
      showToastBanner('🔥 CHIẾN HỒN LỮ BỐ (-55 NL)!', 'Quân được chọn ăn địch lượt này sẽ được đi thêm 1 nước!');
    } else if (hero.id === 'wukong' && tgt.slot === 'skill1' && tgt.firstCell) {
      const moving = board[tgt.firstCell.r][tgt.firstCell.c];
      if (moving) {
        ensurePieceHp(moving);
        moving.hp = Math.max(1, moving.hp - 20);
      }
      board[r][c] = moving;
      board[tgt.firstCell.r][tgt.firstCell.c] = null;
      moveStatusMarkers(tgt.firstCell.r, tgt.firstCell.c, r, c);
      pushTransientFx(tgt.firstCell.r, tgt.firstCell.c, 'teleport', 950);
      pushTransientFx(r, c, 'teleport', 1100);
      if (!state.noRoyalKillTurn) state.noRoyalKillTurn = { chess: false, xiangqi: false };
      state.noRoyalKillTurn[tgt.side] = true;
      showToastBanner(`☁️ CÂN ĐẨU VÂN (-${energySpent} NL, -20 HP)!`, 'Dịch chuyển thành công! (Không thể ăn Vua/Tướng địch trong nước này)');
    } else if (hero.id === 'wukong' && tgt.slot === 'ult') {
      // Rebalanced Wukong Ult: 3-turn temporary Rook transformation!
      const origType = targetPiece.type;
      board[r][c].type = tgt.side === 'chess' ? 'R' : 'r';
      state.transformed = state.transformed.filter((tr) => !(tr.r === r && tr.c === c));
      state.transformed.push({ r, c, origType, side: tgt.side, ttl: 3 });
      showToastBanner('🐒 72 PHÉP BIẾN HÓA (-120 NL)!', 'Tốt hóa thân thành Xe trong 3 lượt!');
    } else if (hero.id === 'shadow' && tgt.slot === 'skill1') {
      state.traps.push({ r, c, side: tgt.side, kind: 'shadow', ttl: 5 });
      showToastBanner('🪤 ĐẶT ÁM ẢNH BẪY (-45 NL)!', 'Bẫy ẩn trói chân 1 lượt đã được gài!');
    } else if (hero.id === 'shadow' && tgt.slot === 'ult') {
      const killed = applyDirectDamage(board, r, c, 120);
      showToastBanner(
        `💥 ẢNH BỘ XUYÊN TÂM (-${energySpent} NL)!`,
        killed ? 'Gây -120 HP cố định — hạ gục mục tiêu thành công!' : 'Gây -120 HP cố định lên mục tiêu (địch vẫn trụ được)!'
      );
    } else if (hero.id === 'valkyrie' && tgt.slot === 'skill1') {
      state.shields.push({ r, c, side: tgt.side, reflectDmg: 40 });
      showToastBanner('🛡️ KHIÊN PHẢN KIẾM (-50 NL)!', 'Miễn nhiễm 1 lần bị ăn & phản -40 HP lên kẻ tấn công khi vỡ khiên!');
    } else if (hero.id === 'valkyrie' && tgt.slot === 'ult') {
      // Rebalanced Valkyrie Ult: Freeze ANY selected enemy (80-120 NL) for 2 turns + shield 2 allies!
      state.frozen.push({ r, c, ttl: 2, kind: 'ice' });
      const allies = [];
      for (let ar = 0; ar < rows; ar++) {
        for (let ac = 0; ac < cols; ac++) {
          const ap = board[ar][ac];
          if (ap && ap.side === tgt.side && ap.type !== 'K' && ap.type !== 'k' && !hasShieldAt(ar, ac)) {
            allies.push({ r: ar, c: ac });
          }
        }
      }
      allies.slice(0, 2).forEach((a) => state.shields.push({ r: a.r, c: a.c, side: tgt.side, reflectDmg: 40 }));
      showToastBanner(`❄️ THÁNH KIẾM PHÁN QUYẾT (-${energySpent} NL)!`, 'Đóng băng mục tiêu 2 lượt & bọc 2 Khiên Phản Kiếm (-40 HP) cho đồng minh!');
    } else if (hero.id === 'ronin' && tgt.slot === 'skill1' && tgt.firstCell) {
      const p1 = board[tgt.firstCell.r][tgt.firstCell.c];
      const p2 = board[r][c];
      board[tgt.firstCell.r][tgt.firstCell.c] = p2;
      board[r][c] = p1;
      swapStatusMarkers(tgt.firstCell.r, tgt.firstCell.c, r, c);
      pushTransientFx(tgt.firstCell.r, tgt.firstCell.c, 'teleport', 1050);
      pushTransientFx(r, c, 'teleport', 1050);
      showToastBanner('🌪️ HOÁN ẢNH PHONG BỘ (-45 NL)!', 'Hai quân cờ đã hoán đổi vị trí tức thì!');
    } else if (hero.id === 'cultivator' && tgt.slot === 'skill1') {
      // Rebalanced Wang Lin Skill 1: Lock enemy for 1 turn only!
      state.frozen.push({ r, c, ttl: 1, kind: 'web' });
      showToastBanner('🕸️ CẤM CHẾ ẤN (-55 NL)!', 'Đã trói chân quân địch trong 1 lượt!');
    } else if (hero.id === 'empress' && tgt.slot === 'skill1') {
      state.fireTiles.push({ r, c, side: tgt.side, kind: 'block', ttl: 3 });
      showToastBanner('🔥 ĐỊA NGỤC HỎA ẤN (-40 NL)!', 'Ô chiến trường bị phong tỏa bởi ngọn lửa 3 lượt!');
    } else if (hero.id === 'empress' && tgt.slot === 'ult') {
      const targets = tgt.firstCell ? [tgt.firstCell, { r, c }] : [{ r, c }];
      let kills = 0;
      targets.forEach((pt) => {
        if (applyDirectDamage(board, pt.r, pt.c, 45)) kills++;
        state.fireTiles = state.fireTiles.filter((f) => !(f.r === pt.r && f.c === pt.c));
        state.fireTiles.push({ r: pt.r, c: pt.c, side: tgt.side, kind: 'burn', dmg: 40, ttl: 4 });
      });
      showToastBanner(
        '🔥 PHƯỢNG HOÀNG LIÊU NGUYÊN (-120 NL)!',
        `Đốt -45 HP lên ${targets.length} quân gần sông${kills ? ` (${kills} hạ gục)` : ''} & để lại Vệt Lửa (-40 HP/lượt, phe ta -20 HP/lượt)!`
      );
    } else if (hero.id === 'dragonlord' && tgt.slot === 'skill1') {
      const pushDir = tgt.side === 'chess' ? -1 : 1;
      const nr = r + pushDir;
      if (nr >= 0 && nr < rows && !board[nr][c] && !isStoneWallAt(nr, c)) {
        board[nr][c] = board[r][c];
        board[r][c] = null;
        moveStatusMarkers(r, c, nr, c);
        state.frozen.push({ r: nr, c, ttl: 1, kind: 'ice' });
      } else {
        state.frozen.push({ r, c, ttl: 1, kind: 'ice' });
      }
      showToastBanner('🐉 LONG UY TRẤN ÁP (-50 NL)!', 'Đẩy lùi & làm choáng quân địch 1 lượt!');
    } else if (hero.id === 'dragonlord' && tgt.slot === 'ult') {
      board[r][c] = null;
      removeStatusAt(r, c);
      pushTransientFx(r, c, 'shatter', 1450);
      showToastBanner('🐉 HẮC LONG THÔN THIÊN (-120 NL)!', 'Hắc Long đã hủy diệt kẻ xâm phạm sân nhà!');
    } else if (hero.id === 'frostqueen' && tgt.slot === 'skill1') {
      state.traps.push({ r, c, side: tgt.side, kind: 'frost', ttl: 5 });
      showToastBanner('❄️ ĐẶT BẪY BĂNG (-45 NL)!', 'Bẫy Băng ẩn (trói 1 lượt) đã kích hoạt!');
    } else if (hero.id === 'thunderlord' && tgt.slot === 'skill1') {
      state.traps.push({ r, c, side: tgt.side, kind: 'thunder', ttl: 5 });
      showToastBanner('⚡ ĐẶT LÔI TRÌ BIẾN HÌNH (-55 NL)!', 'Quân địch bước vào sẽ bị biến thành Tốt 3 lượt!');
    } else if (hero.id === 'thunderlord' && tgt.slot === 'ult') {
      // Rebalanced Thunderlord Ult: 80% -> 40% distance-based kill chance!
      const chance = getThunderHitChance(board, rows, cols, tgt.side, r, c);
      const roll = Math.random() * 100;
      triggerCinemaThunder(r, c, rows, cols);
      if (roll < chance) {
        board[r][c] = null;
        removeStatusAt(r, c);
        pushTransientFx(r, c, 'shatter', 1450);
        showToastBanner(`⚡ THIÊN LÔI TRÚNG ĐÍCH (${chance}%)!`, 'Sét đánh vỡ vụn thành tro hoàn toàn mục tiêu!');
      } else {
        const killedByMiss = applyDirectDamage(board, r, c, 80);
        if (!killedByMiss) state.frozen.push({ r, c, ttl: 1, kind: 'ice' });
        showToastBanner(
          `⚡ THIÊN LÔI SƯỢT QUA (${chance}%)!`,
          killedByMiss ? 'Sát thương lan -80 HP vẫn hạ gục mục tiêu!' : 'Gây -80 HP & làm Choáng mục tiêu 1 lượt!'
        );
      }
    } else if (hero.id === 'paladin' && tgt.slot === 'skill1') {
      state.shields.push({ r, c, side: tgt.side });
      if (targetPiece) {
        ensurePieceHp(targetPiece);
        targetPiece.hp = Math.min(targetPiece.maxHp, targetPiece.hp + 30);
        pushTransientFx(r, c, 'heal', 1200);
      }
      showToastBanner('✨ HỘ THỂ QUANG MINH (-50 NL)!', 'Bọc Khiên Thánh miễn nhiễm 1 lần bị ăn & hồi ngay +30 HP!');
    } else if (hero.id === 'vampire' && tgt.slot === 'skill1') {
      const killed = applyDirectDamage(board, r, c, 60);
      let weakest = null;
      let weakestCell = null;
      for (let ar = 0; ar < rows; ar++) {
        for (let ac = 0; ac < cols; ac++) {
          const ap = board[ar][ac];
          if (ap && ap.side === tgt.side && ap.type !== 'K' && ap.type !== 'k') {
            ensurePieceHp(ap);
            if (ap.hp < ap.maxHp && (!weakest || ap.hp / ap.maxHp < weakest.hp / weakest.maxHp)) {
              weakest = ap;
              weakestCell = { r: ar, c: ac };
            }
          }
        }
      }
      if (weakest && weakestCell) {
        weakest.hp = Math.min(weakest.maxHp, weakest.hp + 60);
        pushTransientFx(weakestCell.r, weakestCell.c, 'heal', 1500);
        vfxExtraP2 = weakestCell;
      }
      showToastBanner('🩸 HUYẾT NHA HÚT HỒN (-45 NL)!', killed ? 'Hút cạn sinh lực hạ gục địch & hồi +60 HP đồng minh!' : 'Gây 60 sát thương & hồi +60 HP cho đồng minh bị thương!');
    } else if (hero.id === 'healer' && tgt.slot === 'skill1') {
      ensurePieceHp(targetPiece);
      targetPiece.hp = targetPiece.maxHp;
      state.poisoned = state.poisoned.filter((po) => !(po.r === r && po.c === c));
      pushTransientFx(r, c, 'heal', 1500);
      showToastBanner('💚 CAM LỘ HỒI XUÂN (-40 NL)!', 'Hồi đầy 100% HP sáng rực & giải sạch độc!');
    } else if (hero.id === 'berserker' && tgt.slot === 'skill1') {
      ensurePieceHp(targetPiece);
      const sac = Math.max(20, Math.round(targetPiece.maxHp * 0.4));
      targetPiece.hp = Math.max(10, targetPiece.hp - sac);
      state.critBuff = state.critBuff.filter((cb) => !(cb.r === r && cb.c === c));
      state.critBuff.push({ r, c, side: tgt.side, ttl: 2 });
      let shockHits = 0;
      let shockKills = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = r + dr;
          const nc = c + dc;
          const np = board[nr]?.[nc];
          if (np && np.side !== tgt.side && np.type !== 'K' && np.type !== 'k') {
            shockHits++;
            if (applyDirectDamage(board, nr, nc, 45)) shockKills++;
          }
        }
      }
      triggerBoardWeather('saiyan', 4800);
      showToastBanner(
        '⚡ HUYẾT CHIẾN CUỒNG NỘ (-50 NL)!',
        shockHits
          ? `Hóa Super Saiyan 2 lượt — sóng khí nổ -45 HP lên ${shockHits} địch xung quanh${shockKills ? ` (${shockKills} hạ gục)` : ''} & đánh lan -50 HP khi ăn quân!`
          : 'Hiến 40% HP hóa Super Saiyan 2 lượt — đánh lan -50 HP sang địch kề bên khi ăn quân!'
      );
    } else if (hero.id === 'venom' && tgt.slot === 'skill1') {
      state.poisoned = state.poisoned.filter((po) => !(po.r === r && po.c === c));
      state.poisoned.push({ r, c, side: targetPiece.side, dmg: 35, ttl: 3 });
      showToastBanner('☠️ CỔ ĐỘC TRÚNG ĐÍCH (-45 NL)!', 'Quân địch trúng độc — mất 35 HP mỗi lượt trong 3 lượt!');
    } else if (hero.id === 'wuchang' && tgt.slot === 'skill1') {
      let stripped = 0;
      const shBefore = state.shields.length;
      state.shields = state.shields.filter((s) => !(s.r === r && s.c === c));
      if (state.shields.length < shBefore) stripped++;
      if (state.hunBuffCell && state.hunBuffCell.r === r && state.hunBuffCell.c === c) {
        state.hunBuffCell = null;
        stripped++;
      }
      const cbBefore = state.critBuff.length;
      state.critBuff = state.critBuff.filter((cb) => !(cb.r === r && cb.c === c));
      if (state.critBuff.length < cbBefore) stripped++;
      const trIdx = state.transformed.findIndex((tr) => tr.r === r && tr.c === c);
      if (trIdx !== -1) {
        const tr = state.transformed.splice(trIdx, 1)[0];
        if (board[r]?.[c]) board[r][c].type = tr.origType;
        stripped++;
      }
      if (stripped > 0) {
        energySpent = Math.max(0, energySpent - 20);
        showToastBanner(`⚖️ CÂU HỒN TÁC (-${energySpent} NL)!`, `Đã gỡ sạch ${stripped} buff trên mục tiêu & hoàn ngay +20 NL!`);
      } else {
        showToastBanner(`⚖️ CÂU HỒN TÁC (-${energySpent} NL)!`, 'Mục tiêu không có buff nào để gỡ.');
      }
    } else if (hero.id === 'oracle' && tgt.slot === 'skill1') {
      if (!state.sealTiles) state.sealTiles = [];
      state.sealTiles = state.sealTiles.filter((st) => !(st.r === r && st.c === c));
      state.sealTiles.push({ r, c, side: tgt.side, ttl: 2 });
      showToastBanner('🔮 KHÓA LỘ ẤN (-45 NL)!', 'Ô lộ thiên đã đánh dấu 2 lượt — địch đi qua/dừng sẽ bị khóa chân & Chặn Hồi!');
    } else if (hero.id === 'oracle' && tgt.slot === 'ult' && tgt.firstCell) {
      const r1 = tgt.firstCell.r;
      const c1 = tgt.firstCell.c;
      const p1 = board[r1][c1];
      const p2 = board[r][c];
      board[r1][c1] = p2;
      board[r][c] = p1;
      swapStatusMarkers(r1, c1, r, c);
      pushTransientFx(r1, c1, 'teleport', 1050);
      pushTransientFx(r, c, 'teleport', 1050);
      let kills = 0;
      if (applyDirectDamage(board, r1, c1, 35)) kills++;
      if (applyDirectDamage(board, r, c, 35)) kills++;
      showToastBanner('🔮 HOÁN VỊ THIÊN CƠ (-120 NL)!', `Đổi chỗ 2 quân địch & gây -35 HP chấn động lên cả hai${kills ? ` (${kills} hạ gục)` : ''}!`);
    } else if (hero.id === 'stoneguard' && tgt.slot === 'skill1') {
      if (!state.stoneWalls) state.stoneWalls = [];
      state.stoneWalls = state.stoneWalls.filter((w) => !(w.r === r && w.c === c));
      state.stoneWalls.push({ r, c, side: tgt.side, ttl: 2 });
      showToastBanner('🪨 THẠCH BÍCH (-45 NL)!', 'Tường đá đã dựng lên trong 2 lượt (chặn Xe/Hậu, làm ngòi Pháo được)!');
    } else if (hero.id === 'stoneguard' && tgt.slot === 'ult') {
      let pushed = 0;
      let slammed = 0;
      let kills = 0;
      const ring = [];
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const er = r + dr;
          const ec = c + dc;
          const ep = board[er]?.[ec];
          if (ep && ep.side !== tgt.side && ep.type !== 'K' && ep.type !== 'k') {
            ring.push({ er, ec, dr, dc });
          }
        }
      }
      ring.forEach(({ er, ec, dr, dc }) => {
        const nr = er + dr;
        const nc = ec + dc;
        const blocked = nr < 0 || nr >= rows || nc < 0 || nc >= cols || Boolean(board[nr]?.[nc]) || isStoneWallAt(nr, nc);
        if (!blocked) {
          board[nr][nc] = board[er][ec];
          board[er][ec] = null;
          moveStatusMarkers(er, ec, nr, nc);
          pushed++;
        } else {
          slammed++;
          if (applyDirectDamage(board, er, ec, 65)) {
            kills++;
          } else {
            if (!state.healBlock) state.healBlock = [];
            state.healBlock.push({ r: er, c: ec, ttl: 2 });
          }
        }
      });
      showToastBanner(
        '🪨 ĐỊA CHẤN ĐẨY LÙI (-120 NL)!',
        `Đẩy lùi ${pushed} địch • ${slammed} địch va tường/mép bàn chịu -65 HP & Chặn Hồi 2 lượt${kills ? ` (${kills} hạ gục)` : ''}!`
      );
    } else if (hero.id === 'ironcavalry' && tgt.slot === 'skill1') {
      const dir = tgt.side === 'chess' ? -1 : 1;
      const nr = r + dir * 2;
      const mover = board[r][c];
      board[nr][c] = mover;
      board[r][c] = null;
      moveStatusMarkers(r, c, nr, c);
      pushTransientFx(r, c, 'teleport', 900);
      pushTransientFx(nr, c, 'teleport', 1000);
      if (!state.noRoyalKillTurn) state.noRoyalKillTurn = { chess: false, xiangqi: false };
      state.noRoyalKillTurn[tgt.side] = true;
      showToastBanner('⚔️ XUNG PHONG BỘ (-40 NL)!', 'Lướt thẳng tiến 2 ô trống! (Cấm chiếu bí / ăn Vua–Tướng ngay nước này)');
    }

    window.HeroVFX40?.play(hero.id, tgt.slot, {
      side: tgt.side,
      rows,
      cols,
      p1: tgt.firstCell || { r, c },
      p2: vfxExtraP2 || (tgt.firstCell ? { r, c } : (hero.id === 'ironcavalry' && tgt.slot === 'skill1' ? { r: r + (tgt.side === 'chess' ? -2 : 2), c } : null)),
    });
    finishSkillCast(tgt.side, tgt.slot, hero, energySpent, Boolean(tgt.fromCopySlot));
    onRender?.();
    return true;
  }

  // Skill 2 (Universal Copy Skill): 60 NL to copy enemy's Skill 1 (2 turns) or Ult (4 turns), 7-turn CD!
  function copyEnemySkill(side, enemySlot, onRender) {
    if (!state.enabled) return;
    if ((state.cd2[side] || 0) > 0) {
      showToastBanner('⏳ CHIÊU 2 ĐANG HỒI!', `Còn ${state.cd2[side]} nước để tái kích hoạt Sao Chép!`);
      return;
    }
    if ((state.energy[side] || 0) < 60) {
      showToastBanner('⚡ KHÔNG ĐỦ 60 NĂNG LƯỢNG!', `Cần 60 NL để Sao Chép kỹ năng địch (hiện có ${state.energy[side] || 0}/120 NL).`);
      return;
    }
    const oppSide = side === 'chess' ? 'xiangqi' : 'chess';
    const oppHero = getHeroForSide(oppSide);
    const ttl = enemySlot === 'ult' ? 4 : 2;
    const skName = enemySlot === 'ult' ? oppHero.ult.name : oppHero.skill1.name;

    window.__recordHeroSkillHistory?.(`🎭 Sao Chép: ${skName} của ${oppHero.name} (-60 NL)`, side);
    state.energy[side] = Math.max(0, (state.energy[side] || 0) - 60);
    state.copiedSkill[side] = { heroId: oppHero.id, slot: enemySlot, ttl };
    state.copyPickerOpen = false;
    showToastBanner(`🎭 SAO CHÉP THÀNH CÔNG (-60 NL)!`, `Đã lấy "${skName}" trong ${ttl} lượt — bấm Chiêu 2 để tung chiêu!`);
    updateSkillHUD();
    window.__syncOnlineHeroState?.();
    onRender?.();
  }

  // ==================== V13.3.0: PALADIN 2-SIDE REVIVE PICKER ====================
  const REVIVE_PIECE_INFO = {
    Q: { sym: '♕', name: 'Hậu', val: 9 },
    R: { sym: '♖', name: 'Xe', val: 8 },
    N: { sym: '♘', name: 'Mã', val: 5 },
    B: { sym: '♗', name: 'Tượng', val: 4 },
    G: { sym: '🛡️', name: 'Vệ Sĩ', val: 3 },
    P: { sym: '♙', name: 'Tốt', val: 2 },
    r: { sym: '車', name: 'Xe', val: 8 },
    c: { sym: '炮', name: 'Pháo', val: 7 },
    h: { sym: '馬', name: 'Mã', val: 5 },
    e: { sym: '相', name: 'Tượng', val: 3 },
    a: { sym: '仕', name: 'Sĩ', val: 3 },
    p: { sym: '兵', name: 'Tốt', val: 2 },
  };

  function mapReviveTypeForSide(rawType, targetSide) {
    const isChessType = rawType === rawType.toUpperCase();
    // In pure Chess or pure Xiangqi, both sides already use the same faction piece set
    if (typeof window.gameVariant === 'string' && window.gameVariant !== 'hybrid') return rawType;
    if (targetSide === 'chess' && !isChessType) {
      return { r: 'R', c: 'Q', h: 'N', e: 'B', a: 'G', p: 'P' }[rawType] || 'N';
    }
    if (targetSide === 'xiangqi' && isChessType) {
      return { Q: 'c', R: 'r', N: 'h', B: 'e', G: 'a', P: 'p' }[rawType] || 'h';
    }
    return rawType;
  }

  function findRandomSpotNearRoyal(board, rows, cols, side) {
    let kr = side === 'chess' ? rows - 1 : 0;
    let kc = Math.floor(cols / 2);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const p = board[r]?.[c];
        if (p && p.side === side && (p.type === 'K' || p.type === 'k')) {
          kr = r;
          kc = c;
          break;
        }
      }
    }
    for (const radius of [1, 2]) {
      const ring = [];
      for (let dr = -radius; dr <= radius; dr++) {
        for (let dc = -radius; dc <= radius; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = kr + dr;
          const nc = kc + dc;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && !board[nr]?.[nc]) {
            ring.push({ r: nr, c: nc });
          }
        }
      }
      if (ring.length) return ring[Math.floor(Math.random() * ring.length)];
    }
    const homeRowMin = side === 'chess' ? rows - 3 : 0;
    const homeRowMax = side === 'chess' ? rows - 1 : 2;
    const fallback = randomEmptyCells(board, rows, cols, 1, homeRowMin, homeRowMax);
    return fallback[0] || null;
  }

  function openPaladinRevivePicker(side, hero, board, rows, cols, capturedList, overrideCost, fromCopySlot, onRender) {
    const oppSide = side === 'chess' ? 'xiangqi' : 'chess';
    const ownLost = (capturedList?.[side] || []).map((t, idx) => ({ t, idx, srcSide: side })).filter((x) => x.t !== 'K' && x.t !== 'k');
    const oppLost = (capturedList?.[oppSide] || []).map((t, idx) => ({ t, idx, srcSide: oppSide })).filter((x) => x.t !== 'K' && x.t !== 'k');

    if (!ownLost.length && !oppLost.length) {
      showToastBanner('⚠️ CHƯA CÓ QUÂN BỊ HẠ!', 'Chưa có quân cờ nào của 2 bên tử trận để hồi sinh!');
      return;
    }
    const modal = document.getElementById('paladin-revive-modal');
    const bodyEl = document.getElementById('paladin-revive-body');
    const closeBtn = document.getElementById('btn-close-paladin-revive');
    if (!modal || !bodyEl) {
      executeInstantSkill(side, 'ult', hero, board, rows, cols, capturedList, overrideCost, fromCopySlot);
      onRender?.();
      return;
    }

    const renderGroup = (items, isEnemy) => {
      if (!items.length) return '<div class="pr-empty">Chưa có quân nào bị hạ.</div>';
      return `<div class="pr-grid">${items.map((item) => {
        const rawInfo = REVIVE_PIECE_INFO[item.t] || { sym: item.t, name: item.t };
        const finalType = mapReviveTypeForSide(item.t, side);
        const finalInfo = REVIVE_PIECE_INFO[finalType] || rawInfo;
        const convHtml = finalType !== item.t ? `<span class="pr-convert">→ ${finalInfo.sym} ${finalInfo.name}</span>` : '';
        return `<button type="button" class="pr-btn ${isEnemy ? 'is-enemy' : ''}" data-pr-side="${item.srcSide}" data-pr-idx="${item.idx}">
          <span class="pr-sym">${rawInfo.sym}</span>
          <span class="pr-name">${rawInfo.name}</span>
          ${convHtml}
        </button>`;
      }).join('')}</div>`;
    };

    bodyEl.innerHTML = `
      <div>
        <div class="pr-section-title">🛡️ Quân Phe Mình Đã Hạ (${ownLost.length})</div>
        ${renderGroup(ownLost, false)}
      </div>
      <div>
        <div class="pr-section-title is-enemy">⚔️ Quân Phe Địch Đã Hạ — Thu Phục Về Phe Mình (${oppLost.length})</div>
        ${renderGroup(oppLost, true)}
      </div>
    `;

    const closeModal = () => { modal.classList.add('hidden'); };
    if (closeBtn) closeBtn.onclick = closeModal;
    modal.onclick = (e) => { if (e.target === modal) closeModal(); };

    bodyEl.onclick = (e) => {
      const btn = e.target.closest('.pr-btn');
      if (!btn) return;
      const srcSide = btn.dataset.prSide;
      const idx = Number(btn.dataset.prIdx);
      const list = capturedList?.[srcSide];
      if (!list || idx < 0 || idx >= list.length) {
        closeModal();
        return;
      }
      const spot = findRandomSpotNearRoyal(board, rows, cols, side);
      if (!spot) {
        closeModal();
        showToastBanner('⚠️ KHÔNG CÒN Ô TRỐNG!', 'Xung quanh Vua/Tướng đã kín chỗ, không thể hồi sinh!');
        return;
      }
      const rawType = list.splice(idx, 1)[0];
      const finalType = mapReviveTypeForSide(rawType, side);
      const st = getPieceStats(finalType);
      board[spot.r][spot.c] = { type: finalType, side, revealed: true, hp: st.hp, maxHp: st.hp };
      pushTransientFx(spot.r, spot.c, 'heal', 1600);
      window.HeroVFX40?.play('paladin', 'ult', { side, rows, cols, p1: spot });
      const cost = overrideCost !== null ? overrideCost : hero.ult.cost;
      const finalInfo = REVIVE_PIECE_INFO[finalType] || { sym: '✨', name: 'Chiến binh' };
      window.__recordHeroSkillHistory?.(`✨ ${hero.name}: Phục Sinh ${finalInfo.sym} ${finalInfo.name} (-${cost} NL)`, side);
      closeModal();
      showToastBanner('✨ THÁNH QUANG PHỤC SINH!', `Đã hồi sinh ${finalInfo.sym} ${finalInfo.name} tại ô ngẫu nhiên xung quanh Vua/Tướng!`);
      finishSkillCast(side, 'ult', hero, cost, Boolean(fromCopySlot));
      onRender?.();
    };

    modal.classList.remove('hidden');
  }

  function triggerCopySkill(side, board, rows, cols, capturedList, onRender) {
    if (!state.enabled) return;
    if ((state.silenceTurns?.[side] || 0) > 0) {
      showToastBanner('⚖️ ĐANG BỊ KHÓA CHIÊU!', `Quỷ Môn Tịch Diệt đang khóa toàn bộ kỹ năng còn ${state.silenceTurns[side]} lượt!`);
      return;
    }
    const copied = state.copiedSkill[side];

    // Case A: Already holding a copied enemy skill -> CAST IT (0 extra energy, already paid 60 NL!)
    if (copied) {
      const srcHero = getHero(copied.heroId);
      const srcSlot = copied.slot;
      const srcSkill = srcSlot === 'ult' ? srcHero.ult : srcHero.skill1;

      if (state.targeting && state.targeting.side === side && state.targeting.fromCopySlot) {
        state.targeting = null;
        updateSkillHUD();
        onRender?.();
        return;
      }
      if (srcHero.id === 'paladin' && srcSlot === 'ult') {
        openPaladinRevivePicker(side, srcHero, board, rows, cols, capturedList, 0, true, onRender);
        return;
      }
      if (srcSkill.target === 'instant') {
        executeInstantSkill(side, srcSlot, srcHero, board, rows, cols, capturedList, 0, true);
        onRender?.();
        return;
      }
      state.targeting = { side, slot: srcSlot, heroId: srcHero.id, step: 0, firstCell: null, fromCopySlot: true };
      showToastBanner(`🎭 TUNG CHIÊU SAO CHÉP: ${srcSkill.name.toUpperCase()}`, srcSkill.desc);
      updateSkillHUD();
      onRender?.();
      return;
    }

    // Case B: Not holding a copied skill -> Toggle 2-option Copy Picker (Enemy Skill 1 [2 lượt] vs Enemy Ult [4 lượt])
    if ((state.cd2[side] || 0) > 0) {
      showToastBanner('⏳ CHIÊU 2 ĐANG HỒI!', `Tái kích hoạt sau ${state.cd2[side]} nước nữa!`);
      return;
    }
    if ((state.energy[side] || 0) < 60) {
      showToastBanner('⚡ KHÔNG ĐỦ 60 NĂNG LƯỢNG!', `Chiêu 2 Sao Chép tốn 60 NL (hiện có ${state.energy[side] || 0}/120 NL).`);
      return;
    }
    state.copyPickerOpen = !state.copyPickerOpen;
    updateSkillHUD();
  }

  function triggerSkill(side, slot, board, rows, cols, capturedList, onRender) {
    if (!state.enabled) return;
    if ((state.silenceTurns?.[side] || 0) > 0) {
      showToastBanner('⚖️ ĐANG BỊ KHÓA CHIÊU!', `Quỷ Môn Tịch Diệt đang khóa toàn bộ kỹ năng còn ${state.silenceTurns[side]} lượt!`);
      return;
    }
    const hero = getHeroForSide(side);
    const isUlt = slot === 'ult';
    const skill = isUlt ? hero.ult : hero.skill1;
    const curEnergy = state.energy[side] || 0;

    if (!isUlt && state.cd[side] > 0) {
      showToastBanner('⏳ ĐANG HỒI CHIÊU!', `Chiêu 1 còn ${state.cd[side]} lượt hồi chiêu.`);
      return;
    }
    if (curEnergy < skill.cost) {
      showToastBanner('⚡ KHÔNG ĐỦ NĂNG LƯỢNG!', `Cần tối thiểu ${skill.cost} NL (hiện có ${curEnergy}/${MAX_ENERGY} NL).`);
      return;
    }

    if (state.targeting && state.targeting.side === side && state.targeting.slot === slot) {
      state.targeting = null;
      updateSkillHUD();
      onRender?.();
      return;
    }

    if (hero.id === 'paladin' && slot === 'ult') {
      openPaladinRevivePicker(side, hero, board, rows, cols, capturedList, null, false, onRender);
      return;
    }

    if (skill.target === 'instant') {
      executeInstantSkill(side, slot, hero, board, rows, cols, capturedList);
      onRender?.();
      return;
    }

    if (skill.target === 'two_river_enemies') {
      let hasAny = false;
      for (let rr = 0; rr < rows && !hasAny; rr++) {
        for (let cc = 0; cc < cols; cc++) {
          const ep = board[rr]?.[cc];
          if (ep && ep.side !== side && ep.type !== 'K' && ep.type !== 'k' && isNearRiverRow(rr, rows)) {
            hasAny = true;
            break;
          }
        }
      }
      if (!hasAny) {
        showToastBanner('🔥 CHƯA CÓ MỤC TIÊU GẦN SÔNG!', 'Cần có ít nhất 1 quân địch đứng ở 2 hàng sát sông mỗi bên!');
        return;
      }
    }

    state.targeting = { side, slot, heroId: hero.id, step: 0, firstCell: null };
    // Pre-verify at least 1 valid target exists so player is never stuck in an empty targeting mode!
    let validTargets = 0;
    for (let rr = 0; rr < rows && !validTargets; rr++) {
      for (let cc = 0; cc < cols; cc++) {
        if (isValidSkillTarget(rr, cc, board, rows, cols)) { validTargets++; break; }
      }
    }
    if (!validTargets) {
      state.targeting = null;
      const reason =
        skill.target === 'ally_pawn' ? 'Bạn không còn quân Tốt nào trên bàn cờ để biến hóa!' :
        skill.target === 'ally_charge' ? 'Không có Tốt/Mã/Tượng nào có đủ 2 ô trống phía trước để xung phong!' :
        hero.id === 'dragonlord' && slot === 'ult' ? 'Chưa có quân địch nào đứng trên nửa sân của bạn!' :
        hero.id === 'wukong' && slot === 'skill1' ? 'Chưa đủ NL cho quân hiện có (Tốt/Sĩ: 50, Tượng: 60, Mã/Pháo: 70, Xe/Hậu: 80 NL)!' :
        'Hiện chưa có mục tiêu hợp lệ trên bàn cờ cho kỹ năng này!';
      showToastBanner('⚠️ CHƯA CÓ MỤC TIÊU HỢP LỆ!', reason);
      updateSkillHUD();
      return;
    }
    showToastBanner(`🎯 ${skill.name.toUpperCase()}`, skill.desc);
    updateSkillHUD();
    onRender?.();
  }

  function maybeAiCastSkill(aiSide, board, rows, cols, capturedList, onRender) {
    if (!state.enabled) return false;
    if ((state.silenceTurns?.[aiSide] || 0) > 0) return false;
    const hero = getHeroForSide(aiSide);
    const curEnergy = state.energy[aiSide] || 0;

    if (curEnergy >= hero.ult.cost && hero.ult.target === 'instant') {
      executeInstantSkill(aiSide, 'ult', hero, board, rows, cols, capturedList);
      onRender?.();
      return true;
    }
    if (state.cd[aiSide] === 0 && curEnergy >= hero.skill1.cost && Math.random() < 0.28) {
      const s1 = hero.skill1;
      if (s1.target === 'instant') {
        executeInstantSkill(aiSide, 'skill1', hero, board, rows, cols, capturedList);
        onRender?.();
        return true;
      }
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

  // ==================== V14.0.0: ARTWORK-FAITHFUL ANIMATED SVG & CINEMA VFX ====================
  // Ảnh 4: 4-Corner Heavy Iron Chains + Golden Padlock + Golden Sparks
  const SVG_CHAIN_LOCK = `<svg viewBox="0 0 100 100" aria-hidden="true">
    <defs>
      <linearGradient id="chMetal" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#94a3b8"/><stop offset="45%" stop-color="#475569"/><stop offset="100%" stop-color="#1e293b"/></linearGradient>
      <linearGradient id="chGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fef08a"/><stop offset="50%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#92400e"/></linearGradient>
    </defs>
    <g fill="none" stroke="url(#chMetal)" stroke-width="5.5" stroke-linecap="round" stroke-dasharray="10 5">
      <line x1="6" y1="6" x2="28" y2="28"/><line x1="94" y1="6" x2="72" y2="28"/>
      <line x1="6" y1="94" x2="28" y2="72"/><line x1="94" y1="94" x2="72" y2="72"/>
    </g>
    <g fill="none" stroke="#1e293b" stroke-width="7.5" stroke-linecap="round">
      <path d="M12,50 C14,76 34,86 50,86 C66,86 86,76 88,50"/>
    </g>
    <g fill="none" stroke="url(#chMetal)" stroke-width="4.8" stroke-linecap="round" stroke-dasharray="9 4">
      <path d="M12,50 C14,76 34,86 50,86 C66,86 86,76 88,50"/>
      <path d="M16,56 C26,74 44,78 52,78 C64,78 78,70 84,54" stroke-dasharray="8 5"/>
    </g>
    <g class="chain-lock">
      <path d="M56,74 V67 C56,61 68,61 68,67 V74" fill="none" stroke="url(#chGold)" stroke-width="3.8" stroke-linecap="round"/>
      <rect x="52" y="73" width="20" height="17" rx="4" fill="url(#chGold)" stroke="#78350f" stroke-width="1.8"/>
      <circle cx="62" cy="80" r="2.2" fill="#451a03"/>
      <path d="M62,81 L60.5,86 H63.5 Z" fill="#451a03"/>
    </g>
    <g class="chain-sparks" stroke="#fde047" stroke-width="2" stroke-linecap="round">
      <line x1="20" y1="32" x2="14" y2="28"/><line x1="80" y1="32" x2="86" y2="28"/>
      <line x1="40" y1="90" x2="36" y2="96"/><line x1="76" y1="84" x2="83" y2="88"/>
    </g>
  </svg>`;

  // Ảnh 2A: Faceted Translucent Octagonal Cyan-White Ice Crystal
  const SVG_ICE_CRYSTAL = `<svg viewBox="0 0 100 100" aria-hidden="true">
    <defs>
      <linearGradient id="iceGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="rgba(240,249,255,0.68)"/>
        <stop offset="45%" stop-color="rgba(125,211,252,0.28)"/>
        <stop offset="100%" stop-color="rgba(14,165,233,0.52)"/>
      </linearGradient>
    </defs>
    <polygon points="50,3 79,14 96,46 84,84 52,97 16,86 4,48 19,14" fill="url(#iceGrad)" stroke="#e0f2fe" stroke-width="2.6"/>
    <polygon points="50,12 72,21 86,47 76,77 51,88 23,78 13,49 25,21" fill="none" stroke="rgba(255,255,255,0.68)" stroke-width="1.4"/>
    <g stroke="rgba(224,242,254,0.75)" stroke-width="1.5">
      <line x1="50" y1="3" x2="50" y2="12"/><line x1="79" y1="14" x2="72" y2="21"/>
      <line x1="96" y1="46" x2="86" y2="47"/><line x1="84" y1="84" x2="76" y2="77"/>
      <line x1="52" y1="97" x2="51" y2="88"/><line x1="16" y1="86" x2="23" y2="78"/>
      <line x1="4" y1="48" x2="13" y2="49"/><line x1="19" y1="14" x2="25" y2="21"/>
    </g>
    <polygon points="20,18 38,14 26,30" fill="rgba(255,255,255,0.72)"/>
    <polygon points="82,66 74,80 68,70" fill="rgba(224,242,254,0.65)"/>
  </svg>`;

  // Ảnh 2C: Sculpted Blazing Orange-Gold Fire Ring hugging the piece
  const SVG_FIRE_RING = `<svg viewBox="0 0 100 100" aria-hidden="true">
    <defs>
      <linearGradient id="fireGrad" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0%" stop-color="#ea580c"/><stop offset="50%" stop-color="#f97316"/><stop offset="85%" stop-color="#fde047"/><stop offset="100%" stop-color="#ffffff"/>
      </linearGradient>
    </defs>
    <g class="fl-crown">
      <path d="M50,2 C57,14 66,18 68,28 C78,24 88,36 88,52 C88,74 71,92 50,92 C29,92 12,74 12,52 C12,35 22,22 33,26 C35,15 43,10 50,2 Z" fill="none" stroke="url(#fireGrad)" stroke-width="7.5" stroke-linejoin="round"/>
      <path d="M40,14 C44,4 52,0 55,10 C60,5 64,12 61,20" fill="url(#fireGrad)" opacity="0.92"/>
      <path d="M22,34 C15,24 22,16 29,24" fill="#f97316" opacity="0.88"/>
      <path d="M78,34 C86,24 80,15 72,24" fill="#f97316" opacity="0.88"/>
    </g>
    <circle cx="50" cy="54" r="37" fill="none" stroke="#fef08a" stroke-width="2.2" opacity="0.9"/>
  </svg>`;

  // Ảnh 2B: Dripping Neon-Green Acid Slime Ring + Curling Purple Smoke
  const SVG_POISON_SLIME = `<svg viewBox="0 0 100 100" aria-hidden="true">
    <g class="ps-smoke" fill="none" stroke="#c084fc" stroke-linecap="round">
      <path d="M22,30 C12,18 24,6 38,10" stroke-width="5" opacity="0.55"/>
      <path d="M62,14 C72,4 88,12 82,28" stroke-width="5.5" opacity="0.52"/>
      <path d="M16,66 C8,52 14,36 22,32" stroke-width="4" opacity="0.45"/>
    </g>
    <circle cx="50" cy="52" r="38" fill="none" stroke="#84cc16" stroke-width="6.5"/>
    <circle cx="50" cy="52" r="35" fill="none" stroke="#d9f99d" stroke-width="2" opacity="0.85"/>
    <g class="ps-drops" fill="#84cc16" stroke="#365314" stroke-width="1">
      <path d="M16,42 C12,50 12,58 16,58 C20,58 20,50 16,42 Z"/>
      <path d="M84,48 C80,56 80,64 84,64 C88,64 88,56 84,48 Z"/>
      <circle cx="28" cy="14" r="4"/><circle cx="76" cy="22" r="3.2"/><circle cx="64" cy="88" r="4.2"/>
    </g>
  </svg>`;

  // Ảnh 2E: Blazing Crimson-Red Jagged Flame & Lightning Aura (Berserker Cuồng Nộ)
  const SVG_CRIMSON_AURA = `<svg viewBox="0 0 100 100" aria-hidden="true">
    <defs>
      <linearGradient id="crimGrad" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0%" stop-color="#991b1b"/><stop offset="55%" stop-color="#ef4444"/><stop offset="100%" stop-color="#fecaca"/>
      </linearGradient>
    </defs>
    <polygon points="50,1 58,15 74,8 73,24 91,25 83,42 98,52 84,63 92,80 74,79 71,94 56,86 50,99 42,86 27,93 25,77 8,79 16,62 2,52 17,41 9,25 27,24 26,8 42,15" fill="none" stroke="url(#crimGrad)" stroke-width="5.5" stroke-linejoin="round"/>
    <circle cx="50" cy="52" r="38" fill="none" stroke="#fca5a5" stroke-width="2.4"/>
    <g class="cr-bolts" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round">
      <polyline points="14,38 22,45 16,52 24,58"/>
      <polyline points="86,36 78,44 85,51 77,60"/>
      <polyline points="42,8 50,16 56,9"/>
    </g>
  </svg>`;

  // Ảnh 2D: Orbiting Horizontal Emerald Rings + Floating + & Sparkles (Heal)
  const SVG_HEAL_RINGS = `<svg viewBox="0 0 100 100" aria-hidden="true">
    <g class="hl-rings" fill="none">
      <ellipse cx="50" cy="76" rx="44" ry="13" stroke="#6ee7b7" stroke-width="3.2" opacity="0.95"/>
      <ellipse cx="50" cy="68" rx="40" ry="11" stroke="#34d399" stroke-width="2.2" opacity="0.78"/>
      <ellipse cx="50" cy="82" rx="34" ry="9" stroke="#a7f3d0" stroke-width="1.8" opacity="0.75"/>
    </g>
    <g class="hl-plus">
      <path d="M74,10 H80 V16 H86 V22 H80 V28 H74 V22 H68 V16 H74 Z" fill="#4ade80" stroke="#ecfdf5" stroke-width="1.2"/>
      <path d="M18,22 H22 V26 H26 V30 H22 V34 H18 V30 H14 V26 H18 Z" fill="#6ee7b7"/>
      <path d="M48,2 L50,8 L56,10 L50,12 L48,18 L46,12 L40,10 L46,8 Z" fill="#fef08a"/>
      <circle cx="88" cy="40" r="2.2" fill="#a7f3d0"/><circle cx="14" cy="48" r="2" fill="#a7f3d0"/>
    </g>
  </svg>`;

  // Ảnh 1B: Cracked Glowing Magma Piece Shattering into Ash & Rising Smoke
  const SVG_SHATTER_ASH = `<svg viewBox="0 0 100 100" aria-hidden="true">
    <g class="ash-smoke" fill="rgba(148,163,184,0.48)">
      <path d="M58,42 C66,28 54,14 68,4 C78,12 72,26 82,36 C74,46 64,48 58,42 Z"/>
      <circle cx="66" cy="24" r="9" opacity="0.4"/>
    </g>
    <circle cx="46" cy="54" r="30" fill="rgba(30,41,59,0.82)" stroke="#475569" stroke-width="2.5" stroke-dasharray="16 6"/>
    <g fill="none" stroke="#f97316" stroke-width="2.8" stroke-linecap="round">
      <polyline points="46,24 44,42 54,54 46,74"/>
      <polyline points="24,52 44,50 64,62"/>
      <polyline points="54,54 70,40"/>
    </g>
    <g class="ash-shards" fill="#334155" stroke="#f97316" stroke-width="1">
      <polygon points="62,36 74,30 76,42"/>
      <polygon points="74,50 86,46 84,58"/>
      <polygon points="64,66 78,70 70,80"/>
      <polygon points="82,66 90,72 84,78"/>
      <circle cx="72" cy="24" r="2.8" fill="#fb923c" stroke="none"/>
      <circle cx="88" cy="40" r="2.2" fill="#f97316" stroke="none"/>
      <circle cx="58" cy="84" r="2.5" fill="#475569" stroke="none"/>
    </g>
  </svg>`;

  // Ảnh 1A: Full-Board Thundercloud + Forked Violet-White Lightning Bolt + Shockwave Cracks
  function renderCinemaThunder(containerEl, pctX, pctY) {
    if (!containerEl) return;
    const tx = Math.max(12, Math.min(88, pctX)) * 3;
    const ty = Math.max(24, Math.min(88, pctY)) * 3.4;
    const cy = Math.max(26, ty - 145);
    const midY1 = cy + (ty - cy) * 0.34;
    const midY2 = cy + (ty - cy) * 0.68;
    const wrap = document.createElement('div');
    wrap.className = 'cinema-thunder';
    wrap.innerHTML = `<svg viewBox="0 0 300 340" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <radialGradient id="ctCloudG" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#fef08a" stop-opacity="0.95"/>
          <stop offset="28%" stop-color="#7c3aed" stop-opacity="0.88"/>
          <stop offset="68%" stop-color="#1e1b4b" stop-opacity="0.92"/>
          <stop offset="100%" stop-color="#0f172a" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="ctHitG" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="1"/>
          <stop offset="38%" stop-color="#fde047" stop-opacity="0.85"/>
          <stop offset="72%" stop-color="#a855f7" stop-opacity="0.65"/>
          <stop offset="100%" stop-color="#7c3aed" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <g class="ct-cloud">
        <ellipse cx="${tx}" cy="${cy}" rx="68" ry="22" fill="url(#ctCloudG)"/>
        <ellipse cx="${tx}" cy="${cy}" rx="44" ry="12" fill="none" stroke="#c4b5fd" stroke-width="2" stroke-dasharray="10 6" opacity="0.8"/>
      </g>
      <g class="ct-bolt" fill="none" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="${tx},${cy} ${tx + 12},${midY1} ${tx - 14},${midY2} ${tx},${ty}" stroke="#a855f7" stroke-width="11" opacity="0.72"/>
        <polyline points="${tx},${cy} ${tx + 12},${midY1} ${tx - 14},${midY2} ${tx},${ty}" stroke="#ffffff" stroke-width="4.5"/>
        <polyline points="${tx + 12},${midY1} ${tx + 34},${midY1 + 26} ${tx + 44},${midY1 + 42}" stroke="#e9d5ff" stroke-width="2.2"/>
        <polyline points="${tx - 14},${midY2} ${tx - 38},${midY2 + 22}" stroke="#e9d5ff" stroke-width="2.2"/>
      </g>
      <g class="ct-impact">
        <ellipse cx="${tx}" cy="${ty}" rx="56" ry="30" fill="url(#ctHitG)"/>
        <ellipse cx="${tx}" cy="${ty}" rx="46" ry="24" fill="none" stroke="#f5d0fe" stroke-width="3.2"/>
        <g stroke="#e9d5ff" stroke-width="2" fill="none">
          <polyline points="${tx - 18},${ty} ${tx - 48},${ty - 10} ${tx - 62},${ty - 4}"/>
          <polyline points="${tx + 18},${ty} ${tx + 50},${ty - 12} ${tx + 64},${ty - 2}"/>
          <polyline points="${tx - 14},${ty + 10} ${tx - 46},${ty + 22}"/>
          <polyline points="${tx + 14},${ty + 10} ${tx + 48},${ty + 22}"/>
        </g>
      </g>
    </svg>`;
    containerEl.innerHTML = '';
    containerEl.appendChild(wrap);
    setTimeout(() => { if (wrap.parentNode === containerEl) wrap.remove(); }, 1600);
  }

  // Ảnh 3: Giant Translucent Golden-Cyan Roman-Numeral Clockwork (2-Move Skills!)
  function renderCinemaClock(containerEl) {
    if (!containerEl) return;
    const romans = ['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
    let numHtml = '';
    for (let i = 0; i < 12; i++) {
      const ang = (i * 30 - 90) * Math.PI / 180;
      const x = (150 + Math.cos(ang) * 86).toFixed(1);
      const y = (150 + Math.sin(ang) * 86 + 5).toFixed(1);
      numHtml += `<text x="${x}" y="${y}" text-anchor="middle" font-size="14" font-weight="800" fill="#fef3c7" font-family="Georgia,serif">${romans[i]}</text>`;
    }
    const wrap = document.createElement('div');
    wrap.className = 'cinema-clock';
    wrap.innerHTML = `<svg viewBox="0 0 300 300" aria-hidden="true">
      <defs>
        <radialGradient id="clkHalo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="rgba(56,189,248,0.34)"/>
          <stop offset="68%" stop-color="rgba(250,204,21,0.18)"/>
          <stop offset="100%" stop-color="rgba(56,189,248,0)"/>
        </radialGradient>
      </defs>
      <circle cx="150" cy="150" r="140" fill="url(#clkHalo)"/>
      <circle cx="150" cy="150" r="102" fill="rgba(14,165,233,0.12)" stroke="#fef08a" stroke-width="3.2"/>
      <circle cx="150" cy="150" r="72" fill="none" stroke="#bae6fd" stroke-width="1.8" opacity="0.85"/>
      ${numHtml}
      <g class="clk-gear-1" fill="none" stroke="#fde047" stroke-width="2.4" opacity="0.88">
        <circle cx="150" cy="150" r="24" stroke-dasharray="6 4"/>
        <circle cx="150" cy="150" r="14"/>
      </g>
      <g class="clk-gear-2" fill="none" stroke="#7dd3fc" stroke-width="2" opacity="0.8">
        <circle cx="180" cy="124" r="18" stroke-dasharray="5 3"/>
        <circle cx="180" cy="124" r="9"/>
      </g>
      <g class="clk-gear-3" fill="none" stroke="#fde68a" stroke-width="2" opacity="0.8">
        <circle cx="122" cy="176" r="18" stroke-dasharray="5 3"/>
        <circle cx="122" cy="176" r="9"/>
      </g>
      <g class="clk-hand-min" stroke="#fef9c3" stroke-linecap="round">
        <line x1="150" y1="150" x2="150" y2="74" stroke-width="4"/>
        <line x1="150" y1="150" x2="112" y2="128" stroke-width="4.5" stroke="#fde047"/>
        <circle cx="150" cy="150" r="5" fill="#fef08a"/>
      </g>
      <g class="clk-arrows" fill="none" stroke="#fef08a" stroke-width="4.2" stroke-linecap="round">
        <path d="M52,150 A98,98 0 0,1 198,64"/>
        <polyline points="42,140 52,154 64,142"/>
        <path d="M248,150 A98,98 0 0,1 102,236"/>
        <polyline points="236,158 248,146 258,160"/>
      </g>
    </svg>`;
    containerEl.innerHTML = '';
    containerEl.appendChild(wrap);
    setTimeout(() => { if (wrap.parentNode === containerEl) wrap.remove(); }, 2350);
  }

  function triggerCinemaThunder(r, c, rows, cols) {
    const el = document.getElementById('board-cinema-fx');
    if (!el) return;
    const isFlipped = Boolean(window.__isBoardFlipped?.());
    const vr = isFlipped ? (rows - 1 - r) : r;
    const vc = isFlipped ? (cols - 1 - c) : c;
    const pctX = ((vc + 0.5) / cols) * 100;
    const pctY = ((vr + 0.5) / rows) * 100;
    renderCinemaThunder(el, pctX, pctY);
  }

  function triggerCinemaClock() {
    renderCinemaClock(document.getElementById('board-cinema-fx'));
  }

  // ==================== BOARD DECORATION HOOK ====================
  function decorateBoardCells(boardEl, board, rows, cols, isFlipped, viewerSide) {
    if (!state.enabled || !boardEl) return;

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

    const tgt = state.targeting;
    const tgtHero = tgt ? getHero(tgt.heroId) : null;
    const tgtSkill = tgtHero ? (tgt.slot === 'ult' ? tgtHero.ult : tgtHero.skill1) : null;

    for (let vr = 0; vr < rows; vr++) {
      for (let vc = 0; vc < cols; vc++) {
        const r = isFlipped ? rows - 1 - vr : vr;
        const c = isFlipped ? cols - 1 - vc : vc;
        const cell = boardEl.children[vr * cols + vc];
        if (!cell) continue;

        if (state.portals.some((pt) => pt.r === r && pt.c === c)) cell.classList.add('tile-portal');
        if (state.powerTiles.some((pt) => pt.r === r && pt.c === c)) cell.classList.add('tile-power2x');
        if ((state.sealTiles || []).some((st) => st.r === r && st.c === c && st.ttl > 0)) cell.classList.add('tile-seal');
        if ((state.stoneWalls || []).some((w) => w.r === r && w.c === c && w.ttl > 0)) cell.classList.add('tile-stone-wall');
        const hasFireTile = state.fireTiles.some((ft) => ft.r === r && ft.c === c && ft.ttl > 0);
        if (hasFireTile) cell.classList.add('tile-fire');
        if (state.traps.some((t) => t.r === r && t.c === c && t.side === viewerSide)) cell.classList.add('tile-trap-ally');
        const frozenEntry = state.frozen.find((f) => f.r === r && f.c === c);
        if (frozenEntry) {
          if (frozenEntry.kind === 'web') cell.classList.add('piece-webbed');
          else cell.classList.add('piece-frozen');
        }
        if (hasShieldAt(r, c)) cell.classList.add('piece-shielded');
        const isPoisonedCell = state.poisoned.some((po) => po.r === r && po.c === c);
        if (isPoisonedCell) cell.classList.add('piece-poisoned');
        const isCritCell = state.critBuff.some((cb) => cb.r === r && cb.c === c);
        if (isCritCell) cell.classList.add('piece-crit-buff');

        // Visual Dark/Light Piece HP Shading + Rich Status VFX Overlays (v13.0.0)
        const pieceObj = board[r]?.[c];
        if (pieceObj && hasFireTile) {
          cell.classList.add('piece-burning');
        }
        if (pieceObj) {
          const pieceEl = cell.querySelector('.piece');
          if (pieceEl) {
            if (state.enablePieceHp) {
              ensurePieceHp(pieceObj);
              const lostRatio = Math.max(0, Math.min(0.92, (pieceObj.maxHp - pieceObj.hp) / (pieceObj.maxHp || 1)));
              pieceEl.title = `${pieceEl.title || ''} • ❤️ ${pieceObj.hp}/${pieceObj.maxHp} HP`;
              if (lostRatio > 0.01) {
                const shade = document.createElement('span');
                shade.className = 'piece-hp-shade';
                shade.style.height = `${Math.round(lostRatio * 100)}%`;
                pieceEl.appendChild(shade);
              }
            }
            // 1. Iron Chains + Golden Padlock overlay for Trói Chân (Ảnh 4)
            if (frozenEntry && frozenEntry.kind === 'web') {
              const web = document.createElement('span');
              web.className = 'fx-web-overlay';
              web.innerHTML = SVG_CHAIN_LOCK;
              cell.appendChild(web);
            }
            // 2. Faceted Octagonal Cyan-White Ice Crystal for Đóng Băng (Ảnh 2A)
            if (frozenEntry && frozenEntry.kind !== 'web') {
              const ice = document.createElement('span');
              ice.className = 'fx-ice-cube';
              ice.innerHTML = SVG_ICE_CRYSTAL;
              cell.appendChild(ice);
            }
            // 3. Sculpted Blazing Orange-Gold Fire Ring for Thiêu Đốt (Ảnh 2C)
            if (hasFireTile) {
              const fl = document.createElement('span');
              fl.className = 'fx-burn-flames';
              fl.innerHTML = SVG_FIRE_RING;
              cell.appendChild(fl);
            }
            // 4. Dripping Neon-Green Acid Slime + Purple Smoke for Độc (Ảnh 2B)
            if (isPoisonedCell) {
              const ps = document.createElement('span');
              ps.className = 'fx-poison-aura';
              ps.innerHTML = SVG_POISON_SLIME;
              cell.appendChild(ps);
            }
            // 5. Blazing Crimson-Red Flame & Lightning Aura for Cuồng Chiến (Ảnh 2E)
            if (isCritCell) {
              const ss = document.createElement('span');
              ss.className = 'fx-saiyan-aura';
              ss.innerHTML = SVG_CRIMSON_AURA;
              cell.appendChild(ss);
            }
          }
        }

        // 6, 7 & 8. Transient Heal (Ảnh 2D), Teleport & Shatter-to-Ash (Ảnh 1B) VFX
        const nowFx = Date.now();
        if (state.transientFx && state.transientFx.length) {
          state.transientFx.forEach((fx) => {
            if (fx.until > nowFx && fx.r === r && fx.c === c) {
              const fxEl = document.createElement('span');
              if (fx.kind === 'heal') {
                fxEl.className = 'fx-heal-burst';
                fxEl.innerHTML = SVG_HEAL_RINGS;
              } else if (fx.kind === 'teleport') {
                fxEl.className = 'fx-teleport-vortex';
              } else if (fx.kind === 'shatter') {
                fxEl.className = 'fx-shatter-ash';
                fxEl.innerHTML = SVG_SHATTER_ASH;
              }
              cell.appendChild(fxEl);
            }
          });
        }

        // Show temporary transform badge (e.g. Wukong 3-turn Rook or Thunder 3-turn Pawn)
        const trInfo = state.transformed.find((tr) => tr.r === r && tr.c === c);
        if (trInfo) {
          const tb = document.createElement('span');
          tb.className = 'tile-meta-tag is-transform';
          tb.textContent = `⏳${Math.ceil(trInfo.ttl)}`;
          cell.appendChild(tb);
        }

        if (tgt && isValidSkillTarget(r, c, board, rows, cols)) {
          cell.classList.add('skill-target-valid');
          // Dynamic Energy Cost or Thunder Hit Chance tag right on the target tile!
          if (tgtSkill?.dynamicCost && board[r]?.[c]) {
            const tag = document.createElement('span');
            tag.className = 'tile-meta-tag is-cost';
            tag.textContent = `${getDynamicPieceEnergyCost(board[r][c])}NL`;
            cell.appendChild(tag);
          } else if (tgt.heroId === 'thunderlord' && tgt.slot === 'ult') {
            const tag = document.createElement('span');
            tag.className = 'tile-meta-tag is-chance';
            tag.textContent = `${getThunderHitChance(board, rows, cols, tgt.side, r, c)}%`;
            cell.appendChild(tag);
          }
        }
        if (visible && !visible[r][c]) cell.classList.add('tile-fog');
      }
    }
    syncBoardWeather();
  }

  // ==================== V13.2.0: DYNAMIC WEATHER & ATMOSPHERIC BACKGROUND VFX ENGINE ====================
  let boardWeatherOverride = null; // { kind, until }
  let boardWeatherTimer = null;

  function getHeroWeatherKind(heroId, slot) {
    if (heroId === 'empress' || heroId === 'dragonlord' || heroId === 'ironcavalry') return 'fire';
    if (heroId === 'frostqueen' || (heroId === 'valkyrie' && slot === 'ult')) return 'ice';
    if (heroId === 'venom') return 'poison';
    if (heroId === 'shadow' || heroId === 'cultivator' || heroId === 'wuchang') return 'web';
    if (heroId === 'berserker' || heroId === 'thunderlord' || heroId === 'lubu' || heroId === 'stoneguard') return 'saiyan';
    if (heroId === 'healer' || heroId === 'paladin' || heroId === 'vampire' || heroId === 'valkyrie') return 'heal';
    if (heroId === 'wukong' || heroId === 'ronin' || heroId === 'archmage' || heroId === 'oracle') return 'teleport';
    return 'saiyan';
  }

  function renderWeatherFx(el, kind) {
    if (!el) return;
    if (!kind) {
      if (el.dataset.weatherKind) {
        el.dataset.weatherKind = '';
        el.className = 'weather-fx-layer';
        el.innerHTML = '';
      }
      return;
    }
    if (el.dataset.weatherKind === kind) return;
    el.dataset.weatherKind = kind;
    el.className = `weather-fx-layer is-active weather-${kind}`;

    let particles = '<div class="wfx-vignette"></div>';
    if (kind === 'fire') {
      for (let i = 0; i < 14; i++) {
        const left = (i * 7.2 + 3) % 96;
        const delay = (i * 0.23).toFixed(2);
        const dur = (1.6 + (i % 4) * 0.45).toFixed(2);
        particles += `<span class="wfx-p wfx-ember" style="left:${left}%;animation-delay:${delay}s;animation-duration:${dur}s"></span>`;
      }
    } else if (kind === 'ice') {
      for (let i = 0; i < 16; i++) {
        const left = (i * 6.3 + 2) % 97;
        const delay = (i * 0.26).toFixed(2);
        const dur = (2.1 + (i % 4) * 0.55).toFixed(2);
        const glyph = i % 3 === 0 ? '❄' : '•';
        particles += `<span class="wfx-p wfx-snow" style="left:${left}%;animation-delay:${delay}s;animation-duration:${dur}s">${glyph}</span>`;
      }
    } else if (kind === 'poison') {
      particles += '<div class="wfx-fog-band"></div>';
      for (let i = 0; i < 12; i++) {
        const left = (i * 8.4 + 4) % 95;
        const delay = (i * 0.28).toFixed(2);
        const dur = (2.0 + (i % 3) * 0.5).toFixed(2);
        particles += `<span class="wfx-p wfx-spore" style="left:${left}%;animation-delay:${delay}s;animation-duration:${dur}s"></span>`;
      }
    } else if (kind === 'web') {
      particles += '<div class="wfx-shadow-mist"></div>';
      for (let i = 0; i < 10; i++) {
        const left = (i * 9.8 + 4) % 94;
        const delay = (i * 0.34).toFixed(2);
        particles += `<span class="wfx-p wfx-wisp" style="left:${left}%;animation-delay:${delay}s"></span>`;
      }
    } else if (kind === 'saiyan') {
      particles += '<div class="wfx-lightning-flash"></div>';
      for (let i = 0; i < 12; i++) {
        const left = (i * 8.2 + 4) % 95;
        const delay = (i * 0.14).toFixed(2);
        particles += `<span class="wfx-p wfx-ki-beam" style="left:${left}%;animation-delay:${delay}s"></span>`;
      }
    } else if (kind === 'heal') {
      particles += '<div class="wfx-sunbeams"></div>';
      for (let i = 0; i < 12; i++) {
        const left = (i * 8.3 + 4) % 95;
        const delay = (i * 0.25).toFixed(2);
        const glyph = i % 2 === 0 ? '+' : '✦';
        particles += `<span class="wfx-p wfx-heal-mote" style="left:${left}%;animation-delay:${delay}s">${glyph}</span>`;
      }
    } else if (kind === 'teleport') {
      particles += '<div class="wfx-rift-ring"></div>';
      for (let i = 0; i < 12; i++) {
        const left = (i * 8.3 + 3) % 95;
        const top = (i * 19 + 8) % 88;
        const delay = (i * 0.2).toFixed(2);
        particles += `<span class="wfx-p wfx-star" style="left:${left}%;top:${top}%;animation-delay:${delay}s">✦</span>`;
      }
    }
    el.innerHTML = particles;
  }

  function triggerBoardWeather(kind, durationMs = 3200) {
    boardWeatherOverride = { kind, until: Date.now() + durationMs };
    renderWeatherFx(document.getElementById('board-weather-fx'), kind);
    if (boardWeatherTimer) clearTimeout(boardWeatherTimer);
    boardWeatherTimer = setTimeout(() => {
      boardWeatherOverride = null;
      renderWeatherFx(document.getElementById('board-weather-fx'), null);
    }, durationMs);
  }

  function syncBoardWeather() {
    const el = document.getElementById('board-weather-fx');
    if (!el) return;
    // Weather FX plays ONLY during the brief cast moment — never lingers persistently after!
    if (state.enabled && boardWeatherOverride && boardWeatherOverride.until > Date.now()) {
      renderWeatherFx(el, boardWeatherOverride.kind);
    } else {
      renderWeatherFx(el, null);
    }
  }

  function stripCostText(desc) {
    return String(desc || '').replace(/^Tốn\s+[^.]+\.\s*/i, '');
  }

  // ==================== IN-GAME SKILL HUD SYNC (120 ENERGY BAR) ====================
  function updateSkillHUD() {
    const bar = document.getElementById('hero-skill-hud');
    const oppPillsEl = document.getElementById('opp-skill-pills');
    if (!bar) return;
    bar.classList.toggle('hidden', !state.enabled);
    if (oppPillsEl) oppPillsEl.classList.toggle('hidden', !state.enabled);
    if (!state.enabled) return;

    const mySide = window.__getMyActiveSide ? window.__getMyActiveSide() : 'chess';
    const oppSide = mySide === 'chess' ? 'xiangqi' : 'chess';
    const myHero = getHeroForSide(mySide);
    const oppHero = getHeroForSide(oppSide);
    const myEnergy = state.energy[mySide] || 0;

    const btnS1 = document.getElementById('btn-hero-skill1');
    const btnS2 = document.getElementById('btn-hero-skill2');
    const btnUlt = document.getElementById('btn-hero-ult');
    const copyPop = document.getElementById('hero-copy-popover');
    const rageFill = document.getElementById('hero-rage-fill');
    const rageText = document.getElementById('hero-rage-text');
    const oppBadge = document.getElementById('opp-hero-hud-tag');

    if (btnS1) {
      const cd = state.cd[mySide] || 0;
      const cost1 = myHero.skill1.cost;
      const cost1Label = myHero.skill1.costLabel || `${cost1} NL`;
      const canCast1 = cd === 0 && myEnergy >= cost1;
      const isAim = state.targeting?.slot === 'skill1' && !state.targeting?.fromCopySlot;
      btnS1.disabled = !canCast1;
      btnS1.classList.toggle('targeting', isAim);
      const sub1 = cd > 0 ? `Hồi ${cd} lượt` : (myEnergy < cost1 ? `Cần ${cost1Label}` : (isAim ? 'Chọn ô...' : `⚡ ${cost1Label}`));
      btnS1.innerHTML = `<span class="sk-type">${myHero.skill1.type}</span><strong>${myHero.skill1.name}</strong><small>${sub1}</small>`;
      btnS1.title = myHero.skill1.desc;
    }
    if (btnS2) {
      const copied = state.copiedSkill[mySide];
      const cd2 = state.cd2[mySide] || 0;
      const isAim2 = Boolean(state.targeting?.fromCopySlot);
      if (copied) {
        const srcHero = getHero(copied.heroId);
        const srcSk = copied.slot === 'ult' ? srcHero.ult : srcHero.skill1;
        btnS2.disabled = false;
        btnS2.classList.add('has-copied');
        btnS2.classList.toggle('targeting', isAim2);
        btnS2.innerHTML = `<span class="sk-type">🎭 Đã Copy (⏳${copied.ttl}L)</span><strong>${srcSk.name}</strong><small>${isAim2 ? 'Chọn ô...' : 'Bấm để tung!'}</small>`;
        btnS2.title = `Chiêu sao chép từ ${srcHero.name} (còn ${copied.ttl} lượt): ${srcSk.desc}`;
      } else {
        const canCopy = cd2 === 0 && myEnergy >= 60;
        btnS2.disabled = !canCopy;
        btnS2.classList.remove('has-copied');
        btnS2.classList.toggle('targeting', state.copyPickerOpen);
        const sub2 = cd2 > 0 ? `Hồi ${cd2} nước` : (myEnergy < 60 ? 'Cần 60 NL' : '60 NL • Copy địch');
        btnS2.innerHTML = `<span class="sk-type">🎭 Chiêu 2 • 60 NL</span><strong>Sao Chép Chiêu</strong><small>${sub2}</small>`;
        btnS2.title = 'Tốn 60 NL: Copy Chiêu 1 (2 lượt) hoặc Sát Chiêu (4 lượt) của tướng địch. Hồi chiêu 7 nước.';
      }
    }
    if (copyPop) {
      const showPop = state.copyPickerOpen && !state.copiedSkill[mySide] && (state.cd2[mySide] || 0) === 0 && myEnergy >= 60;
      copyPop.classList.toggle('hidden', !showPop);
      if (showPop) {
        copyPop.innerHTML = `
          <div class="copy-pop-title">🎭 CHỌN CHIÊU CỦA ${oppHero.name.toUpperCase()} ĐỂ SAO CHÉP (-60 NL):</div>
          <div class="copy-pop-btns">
            <button type="button" class="copy-pop-btn" data-copy-slot="skill1">
              <span>${oppHero.skill1.type} • Giữ 2 lượt</span>
              <strong>${oppHero.skill1.name}</strong>
            </button>
            <button type="button" class="copy-pop-btn is-ult" data-copy-slot="ult">
              <span>💥 Sát Chiêu • Giữ 4 lượt</span>
              <strong>${oppHero.ult.name}</strong>
            </button>
          </div>
        `;
      }
    }
    if (btnUlt) {
      const minUltCost = myHero.ult.cost;
      const costLabel = myHero.ult.costLabel || `${minUltCost} NL`;
      const ready = myEnergy >= minUltCost;
      const isAim = state.targeting?.slot === 'ult';
      btnUlt.disabled = !ready;
      btnUlt.classList.toggle('ult-ready', ready);
      btnUlt.classList.toggle('targeting', isAim);
      btnUlt.innerHTML = `<span class="sk-type">💥 Sát Chiêu • ${costLabel}</span><strong>${myHero.ult.name}</strong><small>${ready ? (isAim ? 'Chọn mục tiêu!' : 'KÍCH HOẠT!') : `Cần ${costLabel}`}</small>`;
      btnUlt.title = myHero.ult.desc;
    }
    if (rageFill) rageFill.style.width = `${Math.min(100, (myEnergy / MAX_ENERGY) * 100)}%`;
    if (rageText) rageText.textContent = `${myEnergy}/${MAX_ENERGY}`;
    if (oppBadge) {
      // Hide opponent's energy completely!
      oppBadge.textContent = `Đối thủ: ${oppHero.name}`;
    }

    // Show Opponent Hero's 2 Skills on top dock WITHOUT energy or energy cost!
    if (oppPillsEl) {
      const d1 = stripCostText(oppHero.skill1.desc);
      const d2 = stripCostText(oppHero.ult.desc);
      oppPillsEl.innerHTML = `
        <span class="opp-sk-pill s1" title="Chiêu 1 (${oppHero.skill1.type}): ${d1}">
          <small>${oppHero.skill1.type}</small><b>${oppHero.skill1.name}</b>
        </span>
        <span class="opp-sk-pill ult" title="Sát Chiêu: ${d2}">
          <small>💥 Sát Chiêu</small><b>${oppHero.ult.name}</b>
        </span>
      `;
    }

    const topAv = document.getElementById('top-player-avatar');
    const botAv = document.getElementById('bottom-player-avatar');
    const topName = document.getElementById('top-player-name');
    if (botAv) botAv.innerHTML = `<img class="avatar-img-fit" src="${myHero.avatar}" alt="${myHero.name}" />`;
    if (topAv) topAv.innerHTML = `<img class="avatar-img-fit" src="${oppHero.avatar}" alt="${oppHero.name}" />`;
    if (topName) topName.textContent = `${oppHero.name} (AI)`;
  }

  // ==================== BAN / PICK DRAFT MODAL CONTROLLER (WITH 6s AUTO-RANDOM TIMER!) ====================
  let onDraftLaunchCallback = null;
  let bpTurnTimer = null;
  let bpSecondsLeft = 6;

  function clearBanPickTimer() {
    if (bpTurnTimer) {
      clearInterval(bpTurnTimer);
      bpTurnTimer = null;
    }
  }

  function getBpPhaseDurationSec() {
    if (state.onlineMode) {
      if (state.draftPhase === 'pick') return 20; // Chọn tướng Online: 20s
      return 15; // Cấm tướng & Xác nhận đội hình Online: 15s
    }
    return 6;
  }

  function updateBpTimerBadge() {
    const el = document.getElementById('bp-timer-badge');
    if (!el) return;
    el.textContent = `⏱️ ${bpSecondsLeft}s`;
    el.classList.toggle('is-urgent', bpSecondsLeft <= (state.onlineMode ? 5 : 2));
  }

  function shouldRunBpTimer() {
    if (state.onlineMode && state.draftPhase === 'ready') return true;
    if (state.draftPhase !== 'ban' && state.draftPhase !== 'pick') return false;
    if (state.onlineMode) {
      if (state.draftPhase === 'ban' && state.onlineMyBanDone) return false;
      if (state.draftPhase === 'pick' && state.onlineMyPickDone) return false;
    }
    return true;
  }

  function startBanPickTurnTimer() {
    clearBanPickTimer();
    if (!shouldRunBpTimer()) return;
    bpSecondsLeft = getBpPhaseDurationSec();
    updateBpTimerBadge();
    bpTurnTimer = setInterval(() => {
      if (!shouldRunBpTimer()) {
        clearBanPickTimer();
        return;
      }
      bpSecondsLeft--;
      updateBpTimerBadge();
      if (bpSecondsLeft <= 0) {
        clearBanPickTimer();
        if (state.onlineMode && state.draftPhase === 'ready') {
          document.getElementById('btn-bp-launch')?.click();
          return;
        }
        const avail = HERO_ROSTER.filter((h) => !state.bannedIds.includes(h.id) && (state.draftPhase !== 'pick' || h.id !== state.oppHeroId));
        if (avail.length > 0) {
          const randHero = avail[Math.floor(Math.random() * avail.length)];
          state.previewHeroId = randHero.id;
          executeBanPickConfirm();
        }
      }
    }, 1000);
  }

  function openBanPickModal(onLaunch) {
    onDraftLaunchCallback = onLaunch;
    state.onlineMode = false;
    state.draftPhase = 'ban';
    state.bannedIds = [];
    state.myHeroId = '';
    state.oppHeroId = '';
    state.previewHeroId = HERO_ROSTER[0].id;
    renderDraftUI();
    document.getElementById('banpick-modal')?.classList.remove('hidden');
    startBanPickTurnTimer();
  }

  function closeBanPickModal() {
    clearBanPickTimer();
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
      const banSec = state.onlineMode ? 15 : 6;
      const timerHtml = shouldRunBpTimer() ? ` <span id="bp-timer-badge" class="bp-timer-badge ${bpSecondsLeft <= (state.onlineMode ? 5 : 2) ? 'is-urgent' : ''}">⏱️ ${bpSecondsLeft}s</span>` : '';
      phaseBanner.innerHTML = `🚫 BƯỚC 1/2: <strong>CẤM TƯỚNG (BAN)</strong> — ${banSec} giây mỗi lượt (hết giờ tự chọn ngẫu nhiên)!${timerHtml}`;
      phaseBanner.dataset.phase = 'ban';
    } else if (state.draftPhase === 'pick') {
      const pickSec = state.onlineMode ? 20 : 6;
      const timerHtml = shouldRunBpTimer() ? ` <span id="bp-timer-badge" class="bp-timer-badge ${bpSecondsLeft <= (state.onlineMode ? 5 : 2) ? 'is-urgent' : ''}">⏱️ ${bpSecondsLeft}s</span>` : '';
      phaseBanner.innerHTML = `⚔️ BƯỚC 2/2: <strong>CHỌN CHIẾN THẦN (PICK)</strong> — ${pickSec} giây chọn 1 trong ${HERO_ROSTER.length - state.bannedIds.length} tướng!${timerHtml}`;
      phaseBanner.dataset.phase = 'pick';
    } else {
      const timerHtml = shouldRunBpTimer() ? ` <span id="bp-timer-badge" class="bp-timer-badge ${bpSecondsLeft <= 5 ? 'is-urgent' : ''}">⏱️ ${bpSecondsLeft}s</span>` : '';
      phaseBanner.innerHTML = state.onlineMode
        ? `🔥 <strong>ĐỘI HÌNH SẴN SÀNG!</strong> Bấm <strong>XÁC NHẬN & CHỌN MÀU CỜ</strong> (tự động chuyển sau 15s)!${timerHtml}`
        : `🔥 <strong>ĐỘI HÌNH SẴN SÀNG!</strong> Kiểm tra 3 Chiêu & Địa Hình Biến Dị rồi bấm <strong>KHAI TRẬN CHIẾN THẦN</strong>!`;
      phaseBanner.dataset.phase = 'ready';
    }

    grid.innerHTML = HERO_ROSTER.map((h) => {
      const isBanned = state.bannedIds.includes(h.id);
      const isMine = state.myHeroId === h.id;
      const isOpp = state.oppHeroId === h.id;
      const isPreview = state.previewHeroId === h.id;
      const cls = ['bp-card', isBanned ? 'is-banned' : '', isMine ? 'is-mine' : '', isOpp ? 'is-opp' : '', isPreview ? 'is-preview' : ''].filter(Boolean).join(' ');
      const tag = isBanned ? '🚫 BỊ CẤM' : isMine ? '✓ BẠN CHỌN' : isOpp ? (state.onlineMode ? '⚔️ ĐỐI THỦ' : '🤖 ĐỐI THỦ') : h.roleTag;
      return `
        <button type="button" class="${cls}" data-hero-id="${h.id}" style="--h-accent:${h.accent}">
          <img src="${h.avatar}" alt="${h.name}" loading="lazy" />
          <span class="bp-card-badge">${tag}</span>
          <div class="bp-card-name">${h.name}</div>
        </button>
      `;
    }).join('');

    const prev = getHero(state.previewHeroId);
    const insp = document.getElementById('bp-inspector');
    if (insp && prev) {
      const ultCostTxt = prev.ult.costLabel || `${prev.ult.cost} NL`;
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
            <span class="bp-sk-cd">⚡ ${prev.skill1.cost} NL • Hồi ${prev.skill1.cd} lượt</span>
          </div>
          <strong>${prev.skill1.name}</strong>
          <p>${prev.skill1.desc}</p>
        </div>
        <div class="bp-skill-box is-ult">
          <div class="bp-skill-head">
            <span class="bp-sk-badge ult">SÁT CHIÊU • ⚡ ${ultCostTxt}</span>
          </div>
          <strong>💥 ${prev.ult.name}</strong>
          <p>${prev.ult.desc}</p>
        </div>
      `;
    }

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
        : `<div class="bp-slot-empty">${state.onlineMode ? '⚔️' : '🤖'} Đang chờ Ban/Pick</div>`;
    }

    const previewDisabled = state.bannedIds.includes(state.previewHeroId)
      || (state.onlineMode && state.draftPhase === 'ban' && state.onlineMyBanDone)
      || (state.onlineMode && state.draftPhase === 'pick' && (state.onlineMyPickDone || state.oppHeroId === state.previewHeroId));
    if (btnConfirm) {
      btnConfirm.classList.toggle('hidden', state.draftPhase === 'ready');
      btnConfirm.disabled = previewDisabled;
      if (state.onlineMode && state.draftPhase === 'ban' && state.onlineMyBanDone) {
        btnConfirm.textContent = '⏳ ĐANG CHỜ ĐỐI THỦ CẤM...';
      } else if (state.onlineMode && state.draftPhase === 'pick' && state.onlineMyPickDone) {
        btnConfirm.textContent = '⏳ ĐANG CHỜ ĐỐI THỦ CHỌN...';
      } else {
        btnConfirm.textContent = state.draftPhase === 'ban'
          ? `🚫 CẤM ${prev.name.toUpperCase()}`
          : `⚔️ CHỌN ${prev.name.toUpperCase()}`;
      }
    }
    if (btnLaunch) {
      btnLaunch.classList.toggle('hidden', state.draftPhase !== 'ready');
      btnLaunch.textContent = state.onlineMode ? '✅ XÁC NHẬN & CHỌN MÀU CỜ' : '⚔️ KHAI TRẬN CHIẾN THẦN';
    }
    const btnQuick = document.getElementById('btn-bp-quick');
    if (btnQuick) btnQuick.classList.toggle('hidden', state.onlineMode);
  }

  function openOnlineBanPickModal(isHostFlag, sendFn, onComplete) {
    onDraftLaunchCallback = onComplete;
    state.onlineMode = true;
    state.onlineIsHost = isHostFlag;
    state.onlineSendFn = sendFn;
    state.onlineMyBanDone = false;
    state.onlineOppBanDone = false;
    state.onlineMyPickDone = false;
    state.onlineOppPickDone = false;
    state.draftPhase = 'ban';
    state.bannedIds = [];
    state.myHeroId = '';
    state.oppHeroId = '';
    state.previewHeroId = HERO_ROSTER[0].id;
    renderDraftUI();
    document.getElementById('banpick-modal')?.classList.remove('hidden');
    startBanPickTurnTimer();
  }

  function handleRemoteBanPick(msg) {
    if (!state.onlineMode || !msg) return;
    if (msg.action === 'ban' && msg.heroId) {
      if (!state.bannedIds.includes(msg.heroId)) state.bannedIds.push(msg.heroId);
      state.onlineOppBanDone = true;
      if (state.onlineMyBanDone && state.onlineOppBanDone) {
        state.draftPhase = 'pick';
        const avail = HERO_ROSTER.find((h) => !state.bannedIds.includes(h.id));
        if (avail) state.previewHeroId = avail.id;
        renderDraftUI();
        startBanPickTurnTimer();
        return;
      }
      renderDraftUI();
    } else if (msg.action === 'pick' && msg.heroId) {
      state.oppHeroId = msg.heroId;
      state.onlineOppPickDone = true;
      if (state.onlineMyPickDone && state.onlineOppPickDone) {
        state.draftPhase = 'ready';
        renderDraftUI();
        startBanPickTurnTimer();
        return;
      }
      renderDraftUI();
    } else if (msg.action === 'launch') {
      clearBanPickTimer();
      state.enablePortals = msg.enablePortals !== false;
      state.enablePowerTiles = msg.enablePowerTiles !== false;
      state.enablePieceHp = msg.enablePieceHp !== false;
      state.enableFog = Boolean(msg.enableFog);
      state.enabled = true;
      closeBanPickModal();
      onDraftLaunchCallback?.();
    }
  }

  function executeBanPickConfirm() {
    if (state.bannedIds.includes(state.previewHeroId)) return;

    if (state.onlineMode) {
      if (state.draftPhase === 'ban' && !state.onlineMyBanDone) {
        clearBanPickTimer();
        if (!state.bannedIds.includes(state.previewHeroId)) state.bannedIds.push(state.previewHeroId);
        state.onlineMyBanDone = true;
        state.onlineSendFn?.({ type: 'bp_sync', action: 'ban', heroId: state.previewHeroId });
        if (state.onlineMyBanDone && state.onlineOppBanDone) {
          state.draftPhase = 'pick';
          const avail = HERO_ROSTER.find((h) => !state.bannedIds.includes(h.id));
          if (avail) state.previewHeroId = avail.id;
          renderDraftUI();
          startBanPickTurnTimer();
          return;
        }
        renderDraftUI();
      } else if (state.draftPhase === 'pick' && !state.onlineMyPickDone) {
        if (state.oppHeroId === state.previewHeroId) return;
        clearBanPickTimer();
        state.myHeroId = state.previewHeroId;
        state.onlineMyPickDone = true;
        state.onlineSendFn?.({ type: 'bp_sync', action: 'pick', heroId: state.previewHeroId });
        if (state.onlineMyPickDone && state.onlineOppPickDone) {
          state.draftPhase = 'ready';
          renderDraftUI();
          startBanPickTurnTimer();
          return;
        }
        renderDraftUI();
      }
      return;
    }

    if (state.draftPhase === 'ban') {
      clearBanPickTimer();
      state.bannedIds.push(state.previewHeroId);
      const rem = HERO_ROSTER.filter((h) => !state.bannedIds.includes(h.id));
      if (rem.length > 2) {
        const aiBan = rem[Math.floor(Math.random() * rem.length)];
        state.bannedIds.push(aiBan.id);
      }
      state.draftPhase = 'pick';
      const firstAvail = HERO_ROSTER.find((h) => !state.bannedIds.includes(h.id));
      if (firstAvail) state.previewHeroId = firstAvail.id;
      renderDraftUI();
      startBanPickTurnTimer();
    } else if (state.draftPhase === 'pick') {
      clearBanPickTimer();
      state.myHeroId = state.previewHeroId;
      const rem = HERO_ROSTER.filter((h) => !state.bannedIds.includes(h.id) && h.id !== state.myHeroId);
      const aiPick = rem[Math.floor(Math.random() * rem.length)] || HERO_ROSTER[0];
      state.oppHeroId = aiPick.id;
      state.draftPhase = 'ready';
      renderDraftUI();
    }
  }

  function bindBanPickEvents() {
    document.getElementById('bp-hero-grid')?.addEventListener('click', (e) => {
      const card = e.target.closest('[data-hero-id]');
      if (!card) return;
      state.previewHeroId = card.dataset.heroId;
      renderDraftUI();
    });

    document.getElementById('btn-bp-confirm')?.addEventListener('click', executeBanPickConfirm);

    document.getElementById('btn-bp-quick')?.addEventListener('click', () => {
      if (state.onlineMode) return;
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
      state.enablePieceHp = Boolean(document.getElementById('chk-bp-hp')?.checked ?? true);
      state.enableFog = Boolean(document.getElementById('chk-bp-fog')?.checked ?? false);
      state.enabled = true;
      if (state.onlineMode) {
        state.onlineSendFn?.({
          type: 'bp_sync',
          action: 'launch',
          enablePortals: state.enablePortals,
          enablePowerTiles: state.enablePowerTiles,
          enablePieceHp: state.enablePieceHp,
          enableFog: state.enableFog,
        });
      }
      closeBanPickModal();
      onDraftLaunchCallback?.();
    });

    document.getElementById('btn-bp-close')?.addEventListener('click', closeBanPickModal);

    // ==================== V12.10.0: HERO & SKILLS CODEX MODAL ====================
    let codexRole = 'all';
    let codexQuery = '';

    function heroMatchesRole(h, roleKey) {
      if (roleKey === 'all') return true;
      const rt = (h.roleTag || '') + ' ' + (h.role || '');
      if (roleKey === 'atk') return /Công|Hút Máu|Cuồng Nộ|Đấu Sĩ|Chúa Tể|Phản Đòn/i.test(rt);
      if (roleKey === 'magic') return /Phép|Thời Không|Tu Tiên|Kiếm Khách|Biến Hóa|Thế Cờ|Khắc Chế/i.test(rt);
      if (roleKey === 'def') return /Thủ|Hồi Máu|Hộ Vệ|Hỗ Trợ|Khống Chế|Địa Hình/i.test(rt);
      if (roleKey === 'trap') return /Bẫy|Độc|Sát Thủ|Sấm Sét|Pháp Sư/i.test(rt);
      return true;
    }

    function renderHeroCodex() {
      const grid = document.getElementById('hc-hero-grid');
      if (!grid) return;
      const q = codexQuery.trim().toLowerCase();
      const filtered = HERO_ROSTER.filter((h) => {
        if (!heroMatchesRole(h, codexRole)) return false;
        if (!q) return true;
        const hay = `${h.name} ${h.title} ${h.role} ${h.skill1.name} ${h.skill1.desc} ${h.ult.name} ${h.ult.desc}`.toLowerCase();
        return hay.includes(q);
      });
      if (!filtered.length) {
        grid.innerHTML = `<div class="hc-empty">Không tìm thấy Chiến Thần nào khớp với "<strong>${codexQuery}</strong>".</div>`;
        return;
      }
      grid.innerHTML = filtered.map((h) => {
        const s1Cost = h.skill1.costLabel || `${h.skill1.cost} NL`;
        const ultCost = h.ult.costLabel || `${h.ult.cost} NL`;
        return `
          <article class="hc-card" style="--h-accent:${h.accent}">
            <div class="hc-card-head">
              <img class="hc-card-avatar" src="${h.avatar}" alt="${h.name}" loading="lazy" />
              <div class="hc-card-meta">
                <div class="hc-card-top">
                  <h3>${h.name}</h3>
                  <span class="hc-role-pill">${h.roleTag} • ${h.role}</span>
                </div>
                <div class="hc-card-title">${h.title}</div>
                <p class="hc-card-quote">"${h.quote}"</p>
              </div>
            </div>
            <div class="hc-skill">
              <div class="hc-skill-head">
                <span class="hc-sk-tag">CHIÊU 1 • ${h.skill1.type}</span>
                <span class="hc-sk-cost">⚡ ${s1Cost} • Hồi ${h.skill1.cd || 3} lượt</span>
              </div>
              <strong>${h.skill1.name}</strong>
              <p>${h.skill1.desc}</p>
              <div class="hc-skill-foot">
                <button type="button" class="hc-demo-btn" data-demo-hero="${h.id}" data-demo-slot="skill1">▶ Xem minh họa</button>
              </div>
            </div>
            <div class="hc-skill is-ult">
              <div class="hc-skill-head">
                <span class="hc-sk-tag">💥 SÁT CHIÊU</span>
                <span class="hc-sk-cost">⚡ ${ultCost}</span>
              </div>
              <strong>${h.ult.name}</strong>
              <p>${h.ult.desc}</p>
              <div class="hc-skill-foot">
                <button type="button" class="hc-demo-btn" data-demo-hero="${h.id}" data-demo-slot="ult">▶ Xem minh họa</button>
              </div>
            </div>
          </article>
        `;
      }).join('');
    }

    // ==================== V13.1.0: INTERACTIVE SKILL VIDEO DEMO PLAYER (32 SKILLS) ====================
    const DEMO_DURATION = 4200;
    const WEB_SVG_HTML = `<svg class="fx-web-overlay" viewBox="0 0 100 100" aria-hidden="true"><g fill="none" stroke="rgba(241,245,249,0.92)" stroke-width="2.1" stroke-linecap="round"><line x1="50" y1="50" x2="50" y2="4"/><line x1="50" y1="50" x2="86" y2="18"/><line x1="50" y1="50" x2="96" y2="54"/><line x1="50" y1="50" x2="80" y2="88"/><line x1="50" y1="50" x2="46" y2="96"/><line x1="50" y1="50" x2="14" y2="82"/><line x1="50" y1="50" x2="4" y2="46"/><line x1="50" y1="50" x2="20" y2="14"/><polygon points="50,33 63,38 68,51 60,64 48,67 36,61 32,48 39,36" stroke-width="1.6" stroke="rgba(226,232,240,0.82)"/><polygon points="50,18 74,27 83,52 70,76 47,82 25,72 17,47 29,24" stroke-width="1.4" stroke="rgba(203,213,225,0.72)"/></g></svg>`;

    // Helper to build 3-frame scripted storyboard for every hero × skill
    function getSkillDemoFrames(heroId, slot) {
      const k = `${heroId}:${slot}`;
      const P = (r, c, sym, side, extra = {}) => ({ r, c, sym, side, ...extra });
      const T = (r, c, kind) => ({ r, c, kind });
      const F = (caption, pieces, tiles = []) => ({ caption, pieces, tiles });

      const map = {
        'lubu:skill1': [
          F('1/3 • Chọn 1 quân đồng minh bọc Chiến Hồn', [P(2, 1, '♖', 'ally', { hun: true, tag: 'CHIẾN HỒN', tagType: 'buff' }), P(0, 1, '兵', 'enemy'), P(0, 3, '馬', 'enemy')]),
          F('2/3 • Quân bọc Chiến Hồn ăn quân địch!', [P(0, 1, '♖', 'ally', { hun: true, burst: '⚔️', tag: 'ĂN QUÂN!', tagType: 'dmg' }), P(0, 3, '馬', 'enemy')]),
          F('3/3 • Kích hoạt +1 Lượt đi liên tiếp!', [P(0, 3, '♖', 'ally', { burst: '💥', tag: '+1 LƯỢT!', tagType: 'buff' })]),
        ],
        'lubu:ult': [
          F('1/3 • Kích hoạt Vô Song Loạn Vũ (120 NL)', [P(2, 1, '♖', 'ally', { hun: true }), P(2, 3, '♘', 'ally', { hun: true }), P(0, 1, '炮', 'enemy'), P(0, 4, '兵', 'enemy')]),
          F('2/3 • Nước đi thứ 1: Xe tiêu diệt Pháo địch!', [P(0, 1, '♖', 'ally', { burst: '⚔️', tag: 'NƯỚC 1/2', tagType: 'buff' }), P(2, 3, '♘', 'ally', { hun: true }), P(0, 4, '兵', 'enemy')]),
          F('3/3 • Nước đi thứ 2 liên tiếp: Mã nhảy ăn Tốt!', [P(0, 1, '♖', 'ally'), P(0, 4, '♘', 'ally', { burst: '💥', tag: 'NƯỚC 2/2!', tagType: 'buff' })]),
        ],
        'wukong:skill1': [
          F('1/3 • Chọn Mã (70 NL) — phạm vi dịch chuyển 2 ô', [P(2, 1, '♘', 'ally', { hp: 100 }), P(0, 3, '車', 'enemy')], [T(1, 3, 'highlight')]),
          F('2/3 • Tốn -20 HP & mở Xoáy Cân Đẩu Vân!', [P(2, 1, '♘', 'ally', { fx: 'teleport', hp: 86, tag: '-20 HP', tagType: 'dmg' }), P(0, 3, '車', 'enemy')], [T(1, 3, 'highlight')]),
          F('3/3 • Dịch chuyển tức thì qua ô đích!', [P(1, 3, '♘', 'ally', { fx: 'teleport', hp: 86, tag: 'DỊCH CHUYỂN!', tagType: 'cc' }), P(0, 3, '車', 'enemy')]),
        ],
        'wukong:ult': [
          F('1/3 • Chọn 1 quân Tốt (♙) đồng minh', [P(1, 2, '♙', 'ally', { tag: 'TỐT', tagType: 'buff' }), P(0, 4, '炮', 'enemy')], [T(1, 2, 'highlight')]),
          F('2/3 • 72 Phép Biến Hóa bùng sáng!', [P(1, 2, '♖', 'ally', { hun: true, burst: '✨', tag: 'HÓA XE!', tagType: 'buff' }), P(0, 4, '炮', 'enemy')]),
          F('3/3 • Chiến đấu như Xe trong 3 lượt rồi hoàn nguyên!', [P(1, 2, '♖', 'ally', { hun: true, tag: 'CÒN 3 LƯỢT', tagType: 'buff' }), P(0, 4, '炮', 'enemy')]),
        ],
        'shadow:skill1': [
          F('1/3 • Gài Bẫy Hắc Ám ẩn trên ô trống (45 NL)', [P(0, 2, '車', 'enemy'), P(2, 2, '♖', 'ally')], [T(1, 2, 'trap')]),
          F('2/3 • Xe địch bước vào ô có bẫy ẩn!', [P(1, 2, '車', 'enemy', { burst: '🕸️' }), P(2, 2, '♖', 'ally')], [T(1, 2, 'trap')]),
          F('3/3 • Màng nhện giăng kín — Trói Chân 1 lượt!', [P(1, 2, '車', 'enemy', { fx: 'web', tag: 'TRÓI CHÂN 1L', tagType: 'cc' }), P(2, 2, '♖', 'ally')]),
        ],
        'shadow:ult': [
          F('1/3 • Chọn 1 quân địch bất kỳ (trừ Vua/Tướng)', [P(0, 2, '車', 'enemy', { hp: 60, wounded: true }), P(2, 2, '♘', 'ally')], [T(0, 2, 'highlight')]),
          F('2/3 • Ảnh Bộ Xuyên Tâm gây -120 HP cố định!', [P(0, 2, '車', 'enemy', { hp: 0, burst: '🗡️', tag: '-120 HP!', tagType: 'dmg' }), P(2, 2, '♘', 'ally')]),
          F('3/3 • Địch mất máu/dính bẫy sẽ vỡ vụn thành tro!', [P(0, 2, '', 'enemy', { fx: 'shatter' }), P(2, 2, '♘', 'ally')]),
        ],
        'valkyrie:skill1': [
          F('1/3 • Bọc Khiên Thánh Quang cho quân Hậu', [P(1, 2, '♕', 'ally', { shield: true, tag: '+KHIÊN', tagType: 'cc' }), P(0, 2, '車', 'enemy')]),
          F('2/3 • Xe địch lao xuống tấn công Hậu!', [P(1, 2, '♕', 'ally', { shield: true, burst: '🛡️', tag: 'ĐỠ ĐÒN!', tagType: 'cc' }), P(0, 2, '車', 'enemy')]),
          F('3/3 • Miễn nhiễm 1 lần bị ăn — Hậu bình an!', [P(1, 2, '♕', 'ally', { tag: 'AN TOÀN!', tagType: 'heal' }), P(0, 2, '車', 'enemy')]),
        ],
        'valkyrie:ult': [
          F('1/3 • Chọn mục tiêu địch nguy hiểm nhất', [P(0, 2, '車', 'enemy'), P(2, 1, '♘', 'ally'), P(2, 3, '♗', 'ally')], [T(0, 2, 'highlight')]),
          F('2/3 • Thánh Kiếm giáng xuống đóng băng cục băng!', [P(0, 2, '車', 'enemy', { fx: 'ice', burst: '❄️', tag: 'ĐÓNG BĂNG 2L', tagType: 'cc' }), P(2, 1, '♘', 'ally', { shield: true }), P(2, 3, '♗', 'ally', { shield: true })]),
          F('3/3 • Địch bị đóng băng 2 lượt + 2 đồng minh bọc Khiên!', [P(0, 2, '車', 'enemy', { fx: 'ice', tag: '2 LƯỢT', tagType: 'cc' }), P(2, 1, '♘', 'ally', { shield: true, tag: '+KHIÊN', tagType: 'cc' }), P(2, 3, '♗', 'ally', { shield: true, tag: '+KHIÊN', tagType: 'cc' })]),
        ],
        'ronin:skill1': [
          F('1/3 • Chọn 2 quân đồng minh cần hoán đổi vị trí', [P(2, 1, '♖', 'ally'), P(0, 3, '♙', 'ally')], [T(2, 1, 'highlight'), T(0, 3, 'highlight')]),
          F('2/3 • Kích hoạt Xoáy Gió Hoán Ảnh!', [P(2, 1, '♖', 'ally', { fx: 'teleport' }), P(0, 3, '♙', 'ally', { fx: 'teleport' })]),
          F('3/3 • Hai quân đổi chỗ tức thì trong chớp mắt!', [P(2, 1, '♙', 'ally', { fx: 'teleport', tag: 'ĐỔI VỊ!', tagType: 'cc' }), P(0, 3, '♖', 'ally', { fx: 'teleport', tag: 'ĐỔI VỊ!', tagType: 'cc' })]),
        ],
        'ronin:ult': [
          F('1/3 • Mã đồng minh đang bị cản chân không thể nhảy', [P(2, 1, '♘', 'ally'), P(1, 1, '兵', 'enemy'), P(0, 2, '炮', 'enemy')]),
          F('2/3 • Kích hoạt Trảm Phong Nhất Kích (2 lượt)!', [P(2, 1, '♘', 'ally', { hun: true, burst: '🌪️', tag: 'BỎ CẢN CHÂN!', tagType: 'buff' }), P(1, 1, '兵', 'enemy'), P(0, 2, '炮', 'enemy')]),
          F('3/3 • Mã xuyên qua quân cản, ăn thẳng Pháo địch!', [P(0, 2, '♘', 'ally', { hun: true, burst: '⚔️', tag: 'XUYÊN CẢN!', tagType: 'buff' }), P(1, 1, '兵', 'enemy')]),
        ],
        'cultivator:skill1': [
          F('1/3 • Chọn 1 quân địch cần khóa chân', [P(0, 2, '車', 'enemy'), P(2, 2, '♖', 'ally')], [T(0, 2, 'highlight')]),
          F('2/3 • Tung Cấm Chế Ấn giăng lưới khóa chân!', [P(0, 2, '車', 'enemy', { fx: 'web', burst: '🕸️', tag: 'CẤM CHẾ!', tagType: 'cc' }), P(2, 2, '♖', 'ally')]),
          F('3/3 • Quân địch bị trói cứng 1 lượt không thể đi!', [P(0, 2, '車', 'enemy', { fx: 'web', tag: 'KHÓA 1 LƯỢT', tagType: 'cc' }), P(2, 2, '♖', 'ally')]),
        ],
        'cultivator:ult': [
          F('1/3 • Kích hoạt Hô Phong Hoán Vũ (120 NL)', [P(0, 1, '車', 'enemy'), P(0, 3, '炮', 'enemy'), P(2, 2, '♕', 'ally')]),
          F('2/3 • Màng nhện trói 2 quân địch mạnh nhất!', [P(0, 1, '車', 'enemy', { fx: 'web', tag: 'TRÓI 1L', tagType: 'cc' }), P(0, 3, '炮', 'enemy', { fx: 'web', tag: 'TRÓI 1L', tagType: 'cc' }), P(2, 2, '♕', 'ally')], [T(2, 2, 'power')]),
          F('3/3 • Tạo Ô Tăng Lực ×2 ngay dưới quân mạnh nhất của bạn!', [P(0, 1, '車', 'enemy', { fx: 'web' }), P(0, 3, '炮', 'enemy', { fx: 'web' }), P(2, 2, '♕', 'ally', { hun: true, tag: 'Ô ×2 LỰC!', tagType: 'buff' })], [T(2, 2, 'power')]),
        ],
        'empress:skill1': [
          F('1/3 • Chọn 1 ô trống trên đường tiến của địch', [P(0, 2, '車', 'enemy'), P(2, 2, '♖', 'ally')], [T(1, 2, 'highlight')]),
          F('2/3 • Đốt cháy ô thành Địa Ngục Hỏa Ấn (3 lượt)!', [P(0, 2, '車', 'enemy'), P(2, 2, '♖', 'ally')], [T(1, 2, 'fire')]),
          F('3/3 • Phong tỏa đường đi — địch không thể tiến vào!', [P(0, 2, '車', 'enemy', { tag: 'BỊ CHẶN!', tagType: 'dmg' }), P(2, 2, '♖', 'ally')], [T(1, 2, 'fire')]),
        ],
        'empress:ult': [
          F('1/3 • Chọn tối đa 2 quân địch gần sông', [P(1, 1, '車', 'enemy', { hp: 100 }), P(1, 3, '馬', 'enemy', { hp: 100 })], [T(1, 1, 'highlight'), T(1, 3, 'highlight')]),
          F('2/3 • Phượng Hoàng Liêu Nguyên đốt -45 HP & tạo Vệt Lửa!', [P(1, 1, '車', 'enemy', { fx: 'burn', hp: 72, burst: '🔥', tag: '-45 HP', tagType: 'dmg' }), P(1, 3, '馬', 'enemy', { fx: 'burn', hp: 65, burst: '🔥', tag: '-45 HP', tagType: 'dmg' })], [T(1, 1, 'fire'), T(1, 3, 'fire')]),
          F('3/3 • Đứng trong lửa cháy liên tục -40 HP mỗi lượt!', [P(1, 1, '車', 'enemy', { fx: 'burn', hp: 45, wounded: true, tag: '-40 HP/LƯỢT', tagType: 'dmg' }), P(1, 3, '馬', 'enemy', { fx: 'burn', hp: 35, wounded: true, tag: '-40 HP/LƯỢT', tagType: 'dmg' })], [T(1, 1, 'fire'), T(1, 3, 'fire')]),
        ],
        'dragonlord:skill1': [
          F('1/3 • Chọn quân địch đang áp sát sân mình', [P(1, 2, '車', 'enemy'), P(2, 2, '♖', 'ally')], [T(1, 2, 'highlight')]),
          F('2/3 • Long Uy Trấn Áp đẩy lùi quân địch về 1 ô!', [P(0, 2, '車', 'enemy', { burst: '🐉', tag: 'ĐẨY LÙI!', tagType: 'dmg' }), P(2, 2, '♖', 'ally')]),
          F('3/3 • Gây Choáng 1 lượt — mất thế tiến công!', [P(0, 2, '車', 'enemy', { fx: 'ice', tag: 'CHOÁNG 1L', tagType: 'cc' }), P(2, 2, '♖', 'ally')]),
        ],
        'dragonlord:ult': [
          F('1/3 • Quân địch xâm nhập nửa sân của bạn', [P(2, 2, '車', 'enemy'), P(2, 0, '♔', 'ally')], [T(2, 2, 'highlight')]),
          F('2/3 • Triệu hồi Hắc Long Thôn Thiên giáng đòn!', [P(2, 2, '車', 'enemy', { burst: '🐉', tag: 'THÔN THIÊN!', tagType: 'dmg' }), P(2, 0, '♔', 'ally')]),
          F('3/3 • Nuốt chửng làm mục tiêu vỡ vụn thành tro!', [P(2, 2, '', 'enemy', { fx: 'shatter' }), P(2, 0, '♔', 'ally')]),
        ],
        'frostqueen:skill1': [
          F('1/3 • Đặt Bẫy Băng ẩn trên 1 ô trống', [P(0, 2, '馬', 'enemy'), P(2, 2, '♗', 'ally')], [T(1, 2, 'trap')]),
          F('2/3 • Mã địch dẫm phải Bẫy Băng ẩn!', [P(1, 2, '馬', 'enemy', { burst: '❄️' }), P(2, 2, '♗', 'ally')], [T(1, 2, 'trap')]),
          F('3/3 • Đóng cục băng cứng ngắc 1 lượt!', [P(1, 2, '馬', 'enemy', { fx: 'ice', tag: 'ĐÓNG BĂNG 1L', tagType: 'cc' }), P(2, 2, '♗', 'ally')]),
        ],
        'frostqueen:ult': [
          F('1/3 • Địch áp sát Vua/Tướng của bạn!', [P(1, 1, '車', 'enemy'), P(1, 3, '炮', 'enemy'), P(2, 2, '♔', 'ally'), P(2, 0, '♘', 'ally')]),
          F('2/3 • Vĩnh Hằng Băng Giới đóng băng 2 địch gần nhất!', [P(1, 1, '車', 'enemy', { fx: 'ice', burst: '❄️', tag: 'ĐÓNG BĂNG', tagType: 'cc' }), P(1, 3, '炮', 'enemy', { fx: 'ice', burst: '❄️', tag: 'ĐÓNG BĂNG', tagType: 'cc' }), P(2, 2, '♔', 'ally'), P(2, 0, '♘', 'ally', { shield: true })]),
          F('3/3 • Địch bị đóng băng + đồng minh nhận Khiên Thánh!', [P(1, 1, '車', 'enemy', { fx: 'ice' }), P(1, 3, '炮', 'enemy', { fx: 'ice' }), P(2, 2, '♔', 'ally'), P(2, 0, '♘', 'ally', { shield: true, tag: '+KHIÊN', tagType: 'cc' })]),
        ],
        'thunderlord:skill1': [
          F('1/3 • Gài Lôi Trì Biến Hình ẩn trên ô trống', [P(0, 2, '車', 'enemy'), P(2, 2, '♖', 'ally')], [T(1, 2, 'trap')]),
          F('2/3 • Xe địch bước vào bị sét đánh suy yếu!', [P(1, 2, '車', 'enemy', { burst: '⚡', tag: 'SÉT ĐÁNH!', tagType: 'buff' }), P(2, 2, '♖', 'ally')]),
          F('3/3 • Biến thành Tốt (兵) trong 3 lượt!', [P(1, 2, '兵', 'enemy', { tag: 'HÓA TỐT 3L', tagType: 'dmg' }), P(2, 2, '♖', 'ally')]),
        ],
        'thunderlord:ult': [
          F('1/3 • Chọn mục tiêu địch (càng gần Vua tỉ lệ càng cao)', [P(1, 2, '車', 'enemy', { tag: 'TỈ LỆ 80%', tagType: 'buff' }), P(2, 2, '♔', 'ally')], [T(1, 2, 'highlight')]),
          F('2/3 • Mây giông Cửu Thiên Thần Lôi giáng thẳng xuống!', [P(1, 2, '車', 'enemy', { tag: 'THIÊN LÔI!', tagType: 'buff' }), P(2, 2, '♔', 'ally')]),
          F('3/3 • Mục tiêu vỡ vụn thành tro bốc khói!', [P(1, 2, '', 'enemy', { fx: 'shatter' }), P(2, 2, '♔', 'ally')]),
        ],
        'archmage:skill1': [
          F('1/3 • Tái tạo cặp Cổng Dịch Chuyển A ↔ B mới!', [P(2, 0, '♘', 'ally')], [T(2, 1, 'portal'), T(0, 4, 'portal')]),
          F('2/3 • Quân cờ đi vào Cổng A!', [P(2, 1, '♘', 'ally', { fx: 'teleport' })], [T(2, 1, 'portal'), T(0, 4, 'portal')]),
          F('3/3 • Xuyên không gian xuất hiện ngay tại Cổng B!', [P(0, 4, '♘', 'ally', { fx: 'teleport', tag: 'XUYÊN CỔNG!', tagType: 'cc' })], [T(2, 1, 'portal'), T(0, 4, 'portal')]),
        ],
        'archmage:ult': [
          F('1/3 • Kích hoạt Ngưng Đọng Thời Không (120 NL)', [P(2, 1, '♕', 'ally', { hun: true }), P(0, 3, '車', 'enemy')]),
          F('2/3 • Đóng băng thời gian đối thủ — đi nước 1!', [P(1, 2, '♕', 'ally', { burst: '⏳', tag: 'LƯỢT 1', tagType: 'cc' }), P(0, 3, '車', 'enemy', { fx: 'ice' })]),
          F('3/3 • Nhận ngay thêm 1 lượt đi liên tiếp ăn Xe!', [P(0, 3, '♕', 'ally', { burst: '💥', tag: '+1 LƯỢT!', tagType: 'buff' })]),
        ],
        'paladin:skill1': [
          F('1/3 • Chọn đồng minh bọc Hộ Thể Quang Minh', [P(1, 2, '♘', 'ally', { shield: true, tag: '+KHIÊN', tagType: 'cc' }), P(0, 2, '炮', 'enemy')]),
          F('2/3 • Pháo địch bắn trúng nhưng Khiên chặn hoàn toàn!', [P(1, 2, '♘', 'ally', { shield: true, burst: '🛡️', tag: 'MIỄN NHIỄM!', tagType: 'cc' }), P(0, 2, '炮', 'enemy')]),
          F('3/3 • Bảo toàn quân chủ lực an toàn!', [P(1, 2, '♘', 'ally', { tag: 'SỐNG SÓT', tagType: 'heal' }), P(0, 2, '炮', 'enemy')]),
        ],
        'paladin:ult': [
          F('1/3 • Mở bảng chọn tùy ý 1 quân đã bị hạ từ CẢ 2 BÊN!', [P(2, 2, '♔', 'ally')], [T(2, 3, 'highlight'), T(1, 2, 'highlight'), T(2, 1, 'highlight')]),
          F('2/3 • Ánh sáng Quang Minh hồi sinh quân đã chọn về phe bạn!', [P(2, 2, '♔', 'ally'), P(2, 3, '♕', 'ally', { fx: 'heal', burst: '✨', tag: 'PHỤC SINH!', tagType: 'buff' })]),
          F('3/3 • Xuất hiện ở ô trống ngẫu nhiên xung quanh Vua/Tướng!', [P(2, 2, '♔', 'ally'), P(2, 3, '♕', 'ally', { hun: true, tag: 'QUANH VUA!', tagType: 'heal' })]),
        ],
        'vampire:skill1': [
          F('1/3 • Chọn quân địch để hút sinh lực (45 NL)', [P(0, 3, '車', 'enemy', { hp: 100 }), P(2, 1, '♘', 'ally', { hp: 40, wounded: true })], [T(0, 3, 'highlight')]),
          F('2/3 • Gây -60 HP lên địch & truyền máu về đồng minh!', [P(0, 3, '車', 'enemy', { hp: 65, wounded: true, burst: '🩸', tag: '-60 HP', tagType: 'dmg' }), P(2, 1, '♘', 'ally', { hp: 85, fx: 'heal', tag: '+60 HP', tagType: 'heal' })]),
          F('3/3 • Đồng minh hồi máu sáng rực trở lại!', [P(0, 3, '車', 'enemy', { hp: 65, wounded: true }), P(2, 1, '♘', 'ally', { hp: 85, fx: 'heal' })]),
        ],
        'vampire:ult': [
          F('1/3 • Kích hoạt Huyết Nguyệt Trận (120 NL)', [P(0, 1, '車', 'enemy', { hp: 100 }), P(0, 2, '馬', 'enemy', { hp: 100 }), P(0, 3, '炮', 'enemy', { hp: 100 }), P(2, 1, '♖', 'ally', { hp: 45, wounded: true }), P(2, 3, '♕', 'ally', { hp: 50, wounded: true })]),
          F('2/3 • Rút -55 HP từ 3 quân địch gần sông!', [P(0, 1, '車', 'enemy', { hp: 65, wounded: true, burst: '🩸', tag: '-55 HP', tagType: 'dmg' }), P(0, 2, '馬', 'enemy', { hp: 55, wounded: true, burst: '🩸', tag: '-55 HP', tagType: 'dmg' }), P(0, 3, '炮', 'enemy', { hp: 55, wounded: true, burst: '🩸', tag: '-55 HP', tagType: 'dmg' }), P(2, 1, '♖', 'ally', { hp: 90, fx: 'heal', tag: '+HP', tagType: 'heal' }), P(2, 3, '♕', 'ally', { hp: 95, fx: 'heal', tag: '+HP', tagType: 'heal' })]),
          F('3/3 • Toàn quân đồng minh bị thương hồi phục mạnh mẽ!', [P(0, 1, '車', 'enemy', { hp: 65, wounded: true }), P(0, 2, '馬', 'enemy', { hp: 55, wounded: true }), P(0, 3, '炮', 'enemy', { hp: 55, wounded: true }), P(2, 1, '♖', 'ally', { hp: 100, fx: 'heal' }), P(2, 3, '♕', 'ally', { hp: 100, fx: 'heal' })]),
        ],
        'healer:skill1': [
          F('1/3 • Xe đồng minh đang bị thương & dính độc', [P(1, 2, '♖', 'ally', { hp: 35, wounded: true, fx: 'poison' })], [T(1, 2, 'highlight')]),
          F('2/3 • Cam Lộ Hồi Xuân hồi đầy 100% HP & giải độc!', [P(1, 2, '♖', 'ally', { hp: 100, fx: 'heal', tag: '+100% HP & GIẢI ĐỘC', tagType: 'heal' })]),
          F('3/3 • Quân đồng minh sáng rực hoàn hảo như mới!', [P(1, 2, '♖', 'ally', { hp: 100, fx: 'heal' })]),
        ],
        'healer:ult': [
          F('1/3 • Nhiều quân đồng minh bị mất máu nặng', [P(2, 1, '♖', 'ally', { hp: 25, wounded: true, fx: 'poison' }), P(2, 2, '♕', 'ally', { hp: 30, wounded: true }), P(2, 3, '♘', 'ally', { hp: 30, wounded: true })]),
          F('2/3 • Thánh Tuyền Phổ Độ hồi +65% Max HP toàn quân & giải độc!', [P(2, 1, '♖', 'ally', { hp: 90, fx: 'heal', tag: '+65% & +50 MAX', tagType: 'heal' }), P(2, 2, '♕', 'ally', { hp: 95, fx: 'heal', tag: '+65% & +50 MAX', tagType: 'heal' }), P(2, 3, '♘', 'ally', { hp: 95, fx: 'heal', tag: '+65% HP', tagType: 'heal' })]),
          F('3/3 • Toàn đội hồi phục mạnh mẽ & sạch độc!', [P(2, 1, '♖', 'ally', { hp: 90, fx: 'heal' }), P(2, 2, '♕', 'ally', { hp: 95, fx: 'heal' }), P(2, 3, '♘', 'ally', { hp: 95, fx: 'heal' })]),
        ],
        'berserker:skill1': [
          F('1/3 • Chọn 1 quân mình hóa Cuồng Nộ (-40% HP)', [P(1, 2, '♖', 'ally', { hp: 100 }), P(0, 2, '車', 'enemy', { hp: 100 }), P(1, 3, '馬', 'enemy', { hp: 100 }), P(0, 4, '炮', 'enemy', { hp: 100 })], [T(1, 2, 'highlight')]),
          F('2/3 • Hóa Super Saiyan — sóng xung kích nổ -45 HP quanh 1 ô!', [P(1, 2, '♖', 'ally', { hp: 60, fx: 'saiyan', tag: 'SUPER SAIYAN 2L', tagType: 'buff' }), P(0, 2, '車', 'enemy', { hp: 78, wounded: true, burst: '⚡', tag: '-45 HP', tagType: 'dmg' }), P(1, 3, '馬', 'enemy', { hp: 70, wounded: true, burst: '⚡', tag: '-45 HP', tagType: 'dmg' }), P(0, 4, '炮', 'enemy', { hp: 100 })]),
          F('3/3 • Ăn địch đánh lan -50 HP (1 ô, max 3) & -20 HP (2 ô, max 2)!', [P(0, 2, '♖', 'ally', { hp: 60, fx: 'saiyan', burst: '💥', tag: 'ĐÁNH LAN!', tagType: 'buff' }), P(1, 3, '馬', 'enemy', { hp: 36, wounded: true, burst: '⚡', tag: '-50 HP (1 Ô)', tagType: 'dmg' }), P(0, 4, '炮', 'enemy', { hp: 86, wounded: true, burst: '⚡', tag: '-20 HP (2 Ô)', tagType: 'dmg' })]),
        ],
        'berserker:ult': [
          F('1/3 • Địch đang có các quân bị mất máu (tối màu)', [P(0, 1, '馬', 'enemy', { hp: 45, wounded: true }), P(0, 3, '炮', 'enemy', { hp: 35, wounded: true }), P(0, 2, '車', 'enemy', { hp: 100 })]),
          F('2/3 • Địa Chấn Hủy Diệt giáng -100 HP chuẩn lên địch bị thương!', [P(0, 1, '馬', 'enemy', { hp: 0, burst: '💥', tag: '-100 HP!', tagType: 'dmg' }), P(0, 3, '炮', 'enemy', { hp: 0, burst: '💥', tag: '-100 HP!', tagType: 'dmg' }), P(0, 2, '車', 'enemy', { hp: 100, tag: 'ĐẦY MÁU', tagType: 'cc' })]),
          F('3/3 • Quét sạch toàn bộ quân địch yếu máu trên bàn cờ!', [P(0, 1, '馬', 'enemy', { dead: true }), P(0, 3, '炮', 'enemy', { dead: true }), P(0, 2, '車', 'enemy', { hp: 100 })]),
        ],
        'venom:skill1': [
          F('1/3 • Chọn 1 quân địch để gieo Cổ Độc (45 NL)', [P(0, 2, '車', 'enemy', { hp: 100 }), P(2, 2, '♘', 'ally')], [T(0, 2, 'highlight')]),
          F('2/3 • Khí độc tím-lục huyền bí bao phủ quân địch!', [P(0, 2, '車', 'enemy', { hp: 82, fx: 'poison', tag: 'TRÚNG ĐỘC 3L', tagType: 'dmg' }), P(2, 2, '♘', 'ally')]),
          F('3/3 • Mất dần -35 HP mỗi lượt trong 3 lượt liên tiếp!', [P(0, 2, '車', 'enemy', { hp: 48, wounded: true, fx: 'poison', tag: '-35 HP/LƯỢT', tagType: 'dmg' }), P(2, 2, '♘', 'ally')]),
        ],
        'venom:ult': [
          F('1/3 • Kích hoạt Vạn Độc Phệ Tâm (120 NL)', [P(0, 1, '車', 'enemy', { hp: 100 }), P(0, 2, '馬', 'enemy', { hp: 100 }), P(0, 3, '炮', 'enemy', { hp: 100 })]),
          F('2/3 • Gieo Cổ Độc lên 3 quân địch nhiều máu nhất!', [P(0, 1, '車', 'enemy', { hp: 80, fx: 'poison', tag: '-35 HP', tagType: 'dmg' }), P(0, 2, '馬', 'enemy', { hp: 75, fx: 'poison', tag: '-35 HP', tagType: 'dmg' }), P(0, 3, '炮', 'enemy', { hp: 75, fx: 'poison', tag: '-35 HP', tagType: 'dmg' })]),
          F('3/3 • Khí độc rút máu liên tục 3 lượt trên cả 3 mục tiêu!', [P(0, 1, '車', 'enemy', { hp: 48, wounded: true, fx: 'poison' }), P(0, 2, '馬', 'enemy', { hp: 42, wounded: true, fx: 'poison' }), P(0, 3, '炮', 'enemy', { hp: 42, wounded: true, fx: 'poison' })]),
        ],
        'wuchang:skill1': [
          F('1/3 • Xe địch đang bọc Khiên & Cuồng Nộ', [P(0, 2, '車', 'enemy', { shield: true, fx: 'saiyan' }), P(2, 2, '♖', 'ally')], [T(0, 2, 'highlight')]),
          F('2/3 • Câu Hồn Tác gỡ sạch mọi buff trên mục tiêu!', [P(0, 2, '車', 'enemy', { burst: '⚖️', tag: 'PHÁ BUFF!', tagType: 'dmg' }), P(2, 2, '♖', 'ally', { tag: '+20 NL HOÀN!', tagType: 'heal' })]),
          F('3/3 • Mục tiêu mất sạch Khiên/Buff & bạn được hoàn +20 NL!', [P(0, 2, '車', 'enemy'), P(2, 2, '♖', 'ally')]),
        ],
        'wuchang:ult': [
          F('1/3 • Địch gài bẫy ẩn & tích đầy năng lượng', [P(0, 2, '車', 'enemy'), P(2, 2, '♖', 'ally')], [T(1, 2, 'trap')]),
          F('2/3 • Quỷ Môn Tịch Diệt áp Khóa Chiêu 2L + Suy Kiệt NL!', [P(0, 2, '車', 'enemy', { fx: 'web', burst: '⚖️', tag: 'KHÓA CHIÊU & +6 NL', tagType: 'dmg' }), P(2, 2, '♖', 'ally', { tag: 'XÓA BẪY!', tagType: 'cc' })]),
          F('3/3 • Đối thủ bị câm lặng kỹ năng 2 lượt & sạch bẫy quanh quân mình!', [P(0, 2, '車', 'enemy', { fx: 'web' }), P(2, 2, '♖', 'ally')]),
        ],
        'oracle:skill1': [
          F('1/3 • Đánh dấu Khóa Lộ Ấn lộ thiên 2 lượt trên ô trống', [P(0, 2, '車', 'enemy'), P(2, 2, '♖', 'ally')], [T(1, 2, 'highlight')]),
          F('2/3 • Xe địch đi qua ô Khóa Lộ Ấn!', [P(1, 2, '車', 'enemy', { fx: 'web', burst: '🔮', tag: 'KHÓA CHÂN + CHẶN HỒI!', tagType: 'cc' }), P(2, 2, '♖', 'ally')]),
          F('3/3 • Địch bị khóa chân 1 lượt & Chặn Hồi +15 HP lượt kế!', [P(1, 2, '車', 'enemy', { fx: 'web' }), P(2, 2, '♖', 'ally')]),
        ],
        'oracle:ult': [
          F('1/3 • Chọn 2 quân địch cách nhau ≤ 3 ô', [P(0, 1, '車', 'enemy', { hp: 100 }), P(1, 3, '炮', 'enemy', { hp: 100 })], [T(0, 1, 'highlight'), T(1, 3, 'highlight')]),
          F('2/3 • Hoán Vị Thiên Cơ đổi chỗ 2 quân địch & gây -35 HP!', [P(0, 1, '炮', 'enemy', { fx: 'teleport', hp: 76, tag: '-35 HP', tagType: 'dmg' }), P(1, 3, '車', 'enemy', { fx: 'teleport', hp: 82, tag: '-35 HP', tagType: 'dmg' })]),
          F('3/3 • Thế cờ địch bị xáo trộn hoàn toàn!', [P(0, 1, '炮', 'enemy', { hp: 76, wounded: true }), P(1, 3, '車', 'enemy', { hp: 82, wounded: true })]),
        ],
        'stoneguard:skill1': [
          F('1/3 • Chọn 1 ô trống chặn đường Xe địch', [P(0, 2, '車', 'enemy'), P(2, 2, '♖', 'ally')], [T(1, 2, 'highlight')]),
          F('2/3 • Thạch Bích dựng tường đá 2 lượt!', [P(0, 2, '車', 'enemy', { tag: 'BỊ CHẶN!', tagType: 'dmg' }), P(2, 2, '♖', 'ally')], [T(1, 2, 'trap')]),
          F('3/3 • Chặn Xe/Hậu xuyên qua nhưng Pháo vẫn làm ngòi bắn được!', [P(0, 2, '車', 'enemy'), P(2, 2, '♖', 'ally')], [T(1, 2, 'trap')]),
        ],
        'stoneguard:ult': [
          F('1/3 • Chọn ô tâm giữa đội hình địch', [P(0, 2, '車', 'enemy', { hp: 100 }), P(1, 3, '馬', 'enemy', { hp: 100 })], [T(1, 2, 'highlight')]),
          F('2/3 • Địa Chấn Đẩy Lùi hất văng địch ra ngoài 1 ô!', [P(0, 2, '車', 'enemy', { hp: 67, wounded: true, burst: '🪨', tag: 'VA MÉP -65 HP!', tagType: 'dmg' }), P(1, 4, '馬', 'enemy', { hp: 100, tag: 'ĐẨY LÙI!', tagType: 'cc' })]),
          F('3/3 • Quân va mép/tường/quân khác chịu -65 HP & Chặn Hồi 2 lượt!', [P(0, 2, '車', 'enemy', { hp: 67, wounded: true }), P(1, 4, '馬', 'enemy', { hp: 100 })]),
        ],
        'ironcavalry:skill1': [
          F('1/3 • Chọn Tốt/Mã/Tượng có 2 ô phía trước trống', [P(2, 2, '♘', 'ally')], [T(1, 2, 'highlight'), T(0, 2, 'highlight')]),
          F('2/3 • Xung Phong Bộ lướt thẳng tiến 2 ô trống!', [P(0, 2, '♘', 'ally', { fx: 'teleport', burst: '⚔️', tag: 'XUNG PHONG 2 Ô!', tagType: 'buff' })]),
          F('3/3 • Áp sát tức thì (cấm ăn Vua/Tướng ngay nước này)!', [P(0, 2, '♘', 'ally')]),
        ],
        'ironcavalry:ult': [
          F('1/3 • Kích hoạt Quân Lệnh Phản Công (2 lượt, tối đa 2 lần)', [P(0, 2, '車', 'enemy', { hp: 100 }), P(1, 2, '♙', 'ally'), P(2, 3, '♖', 'ally', { hp: 50, wounded: true })]),
          F('2/3 • Xe địch ăn Tốt → bị phản đòn -70 HP & mất thưởng +24 NL!', [P(1, 2, '車', 'enemy', { hp: 65, wounded: true, burst: '⚔️', tag: '-70 HP PHẢN!', tagType: 'dmg' }), P(2, 3, '♖', 'ally', { hp: 85, fx: 'heal', tag: '+60 HP & +30 NL!', tagType: 'heal' })]),
          F('3/3 • Đồng minh gần nhất hồi +60 HP & phe bạn nhận +30 NL!', [P(1, 2, '車', 'enemy', { hp: 65, wounded: true }), P(2, 3, '♖', 'ally', { hp: 85, fx: 'heal' })]),
        ],
      };
      return map[k] || map['lubu:skill1'];
    }

    let demoRafId = null;
    let demoPaused = false;
    let demoElapsed = 0;
    let demoLastTs = 0;
    let demoActiveFrames = [];
    let demoLastFrameIdx = -1;

    function renderDemoFrame(frame) {
      const boardEl = document.getElementById('sdm-board');
      const capEl = document.getElementById('sdm-caption');
      if (!boardEl || !frame) return;
      if (capEl) capEl.textContent = frame.caption || '';

      const tileMap = new Map();
      (frame.tiles || []).forEach((t) => tileMap.set(`${t.r},${t.c}`, t.kind));
      const pieceMap = new Map();
      (frame.pieces || []).forEach((p) => pieceMap.set(`${p.r},${p.c}`, p));

      let html = '';
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 5; c++) {
          const isDark = (r + c) % 2 === 1;
          const tk = tileMap.get(`${r},${c}`);
          const tileCls = tk ? ` sdm-tile-${tk}` : '';
          const p = pieceMap.get(`${r},${c}`);
          let inner = '';
          if (p) {
            const pCls = [
              'sdm-piece',
              p.side === 'enemy' ? 'enemy' : 'ally',
              p.wounded ? 'is-wounded' : '',
              p.dead ? 'is-dead' : '',
              p.shield ? 'has-shield' : '',
              p.hun ? 'has-hun' : '',
              p.fx === 'burn' ? 'piece-burning' : '',
              p.fx === 'web' ? 'piece-webbed' : '',
              p.fx === 'ice' ? 'piece-frozen' : '',
              p.fx === 'poison' ? 'piece-poisoned' : '',
              p.fx === 'saiyan' ? 'piece-crit-buff' : '',
            ].filter(Boolean).join(' ');

            let fxOverlay = '';
            if (p.fx === 'burn') fxOverlay += `<span class="fx-burn-flames" aria-hidden="true">${SVG_FIRE_RING}</span>`;
            if (p.fx === 'web') fxOverlay += `<span class="fx-web-overlay" aria-hidden="true">${SVG_CHAIN_LOCK}</span>`;
            if (p.fx === 'ice') fxOverlay += `<span class="fx-ice-cube" aria-hidden="true">${SVG_ICE_CRYSTAL}</span>`;
            if (p.fx === 'poison') fxOverlay += `<span class="fx-poison-aura" aria-hidden="true">${SVG_POISON_SLIME}</span>`;
            if (p.fx === 'saiyan') fxOverlay += `<span class="fx-saiyan-aura" aria-hidden="true">${SVG_CRIMSON_AURA}</span>`;
            if (p.fx === 'heal') fxOverlay += `<span class="fx-heal-burst" aria-hidden="true">${SVG_HEAL_RINGS}</span>`;
            if (p.fx === 'teleport') fxOverlay += '<span class="fx-teleport-vortex" aria-hidden="true"></span>';

            const hpHtml = typeof p.hp === 'number'
              ? `<div class="sdm-hp-bar"><div class="sdm-hp-fill ${p.hp <= 45 ? 'low' : ''}" style="width:${Math.max(0, Math.min(100, p.hp))}%"></div></div>`
              : '';
            const burstHtml = p.burst ? `<div class="sdm-burst-icon">${p.burst}</div>` : '';
            const tagHtml = p.tag ? `<div class="sdm-float-tag ${p.tagType || ''}">${p.tag}</div>` : '';

            if (p.fx === 'shatter') {
              inner = `<span class="fx-shatter-ash" aria-hidden="true">${SVG_SHATTER_ASH}</span>${tagHtml}`;
            } else {
              inner = `<div class="${pCls}">${p.sym}${fxOverlay}</div>${hpHtml}${burstHtml}${tagHtml}`;
            }
          }
          html += `<div class="sdm-cell${isDark ? ' is-dark' : ''}${tileCls}">${inner}</div>`;
        }
      }
      boardEl.innerHTML = html;
    }

    function stopSkillDemo() {
      if (demoRafId) {
        cancelAnimationFrame(demoRafId);
        demoRafId = null;
      }
    }

    function tickSkillDemo(ts) {
      if (!demoLastTs) demoLastTs = ts;
      const dt = Math.min(100, ts - demoLastTs);
      demoLastTs = ts;
      if (!demoPaused) {
        demoElapsed = (demoElapsed + dt) % DEMO_DURATION;
      }
      const pct = (demoElapsed / DEMO_DURATION) * 100;
      const fillEl = document.getElementById('sdm-progress-fill');
      const timeEl = document.getElementById('sdm-timecode');
      if (fillEl) fillEl.style.width = `${pct.toFixed(1)}%`;
      if (timeEl) {
        const sec = Math.floor(demoElapsed / 1000);
        timeEl.textContent = `00:0${sec} / 00:04`;
      }
      const idx = demoElapsed < 1300 ? 0 : (demoElapsed < 2700 ? 1 : 2);
      if (idx !== demoLastFrameIdx && demoActiveFrames[idx]) {
        demoLastFrameIdx = idx;
        renderDemoFrame(demoActiveFrames[idx]);
        // Show weather + cinema + bespoke 40-Skill VFX burst ONLY during the cast moment (frame 2 / idx === 1)!
        renderWeatherFx(document.getElementById('sdm-weather-fx'), idx === 1 ? demoWeatherKind : null);
        const cinemaEl = document.getElementById('sdm-cinema-fx');
        if (cinemaEl) {
          if (idx === 0) {
            cinemaEl.innerHTML = '';
          } else if (idx === 1) {
            cinemaEl.innerHTML = '';
            const f1 = demoActiveFrames[0];
            const f2 = demoActiveFrames[1];
            const pieces = f2?.pieces || f1?.pieces || [];
            const enemies = pieces.filter((x) => x.side === 'enemy').map((x) => ({ r: x.r, c: x.c }));
            const allies = pieces.filter((x) => x.side !== 'enemy').map((x) => ({ r: x.r, c: x.c }));
            const p1 = (f1?.tiles?.[0] ? { r: f1.tiles[0].r, c: f1.tiles[0].c } : null) || enemies[0] || allies[0] || { r: 1, c: 2 };
            const p2 = (f1?.tiles?.[1] ? { r: f1.tiles[1].r, c: f1.tiles[1].c } : null) || (allies[0] && (allies[0].r !== p1.r || allies[0].c !== p1.c) ? allies[0] : enemies[1]) || null;
            window.HeroVFX40?.play(demoHeroId, demoSlot, {
              containerEl: cinemaEl,
              rows: 3,
              cols: 5,
              isFlipped: false,
              side: 'chess',
              p1,
              p2,
              targets: enemies,
              allies,
              refunded: demoHeroId === 'wuchang',
              isCounterProc: demoHeroId === 'ironcavalry' && demoSlot === 'ult',
            });
          }
        }
      }
      demoRafId = requestAnimationFrame(tickSkillDemo);
    }

    let demoWeatherKind = null;
    let demoCinemaKind = null;
    let demoHeroId = null;
    let demoSlot = null;

    function openSkillDemo(heroId, slot) {
      const hero = HERO_MAP[heroId];
      if (!hero) return;
      const sk = slot === 'ult' ? hero.ult : hero.skill1;
      const modal = document.getElementById('skill-demo-modal');
      if (!modal || !sk) return;

      const avatarEl = document.getElementById('sdm-avatar');
      const slotEl = document.getElementById('sdm-slot-badge');
      const costEl = document.getElementById('sdm-cost-badge');
      const nameEl = document.getElementById('sdm-skill-name');
      const heroNameEl = document.getElementById('sdm-hero-name');
      const descEl = document.getElementById('sdm-skill-desc');
      const ppBtn = document.getElementById('sdm-btn-playpause');

      if (avatarEl) {
        avatarEl.src = hero.avatar;
        avatarEl.style.setProperty('--sdm-accent', hero.accent);
      }
      if (slotEl) slotEl.textContent = slot === 'ult' ? '💥 SÁT CHIÊU' : `CHIÊU 1 • ${sk.type}`;
      if (costEl) costEl.textContent = `⚡ ${sk.costLabel || `${sk.cost} NL`}${slot === 'skill1' ? ` • Hồi ${sk.cd || 3} lượt` : ''}`;
      if (nameEl) nameEl.textContent = sk.name;
      if (heroNameEl) heroNameEl.textContent = `${hero.name} • ${hero.title}`;
      if (descEl) descEl.textContent = sk.desc;
      if (ppBtn) ppBtn.textContent = '⏸ Tạm dừng';

      stopSkillDemo();
      demoHeroId = heroId;
      demoSlot = slot;
      window.HeroVFX40?.preload(heroId);
      demoActiveFrames = getSkillDemoFrames(heroId, slot);
      demoWeatherKind = getHeroWeatherKind(heroId, slot);
      demoCinemaKind =
        heroId === 'thunderlord' ? 'thunder' :
        ((heroId === 'lubu' || (heroId === 'archmage' && slot === 'ult')) ? 'clock' : null);
      demoPaused = false;
      demoElapsed = 0;
      demoLastTs = 0;
      demoLastFrameIdx = -1;
      renderWeatherFx(document.getElementById('sdm-weather-fx'), null);
      const cinemaEl = document.getElementById('sdm-cinema-fx');
      if (cinemaEl) cinemaEl.innerHTML = '';
      modal.classList.remove('hidden');
      demoRafId = requestAnimationFrame(tickSkillDemo);
    }

    function closeSkillDemo() {
      stopSkillDemo();
      renderWeatherFx(document.getElementById('sdm-weather-fx'), null);
      const cinemaEl = document.getElementById('sdm-cinema-fx');
      if (cinemaEl) cinemaEl.innerHTML = '';
      document.getElementById('skill-demo-modal')?.classList.add('hidden');
    }

    document.getElementById('hc-hero-grid')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.hc-demo-btn');
      if (!btn) return;
      openSkillDemo(btn.dataset.demoHero, btn.dataset.demoSlot);
    });
    document.getElementById('btn-close-skill-demo')?.addEventListener('click', closeSkillDemo);
    document.getElementById('skill-demo-modal')?.addEventListener('click', (e) => {
      if (e.target.id === 'skill-demo-modal') closeSkillDemo();
    });
    document.getElementById('sdm-btn-playpause')?.addEventListener('click', (e) => {
      demoPaused = !demoPaused;
      e.currentTarget.textContent = demoPaused ? '▶ Tiếp tục' : '⏸ Tạm dừng';
    });
    document.getElementById('sdm-btn-replay')?.addEventListener('click', () => {
      demoElapsed = 0;
      demoLastFrameIdx = -1;
      demoPaused = false;
      const ppBtn = document.getElementById('sdm-btn-playpause');
      if (ppBtn) ppBtn.textContent = '⏸ Tạm dừng';
    });

    function openHeroCodexModal() {
      const modal = document.getElementById('hero-codex-modal');
      if (!modal) return;
      document.getElementById('rules-modal')?.classList.add('hidden');
      renderHeroCodex();
      modal.classList.remove('hidden');
    }

    document.getElementById('lobby-btn-hero-codex')?.addEventListener('click', openHeroCodexModal);
    document.getElementById('guide-btn-hero-codex')?.addEventListener('click', openHeroCodexModal);
    document.getElementById('rules-btn-hero-codex')?.addEventListener('click', openHeroCodexModal);
    document.getElementById('btn-close-hero-codex')?.addEventListener('click', () => {
      document.getElementById('hero-codex-modal')?.classList.add('hidden');
    });
    document.getElementById('hero-codex-modal')?.addEventListener('click', (e) => {
      if (e.target.id === 'hero-codex-modal') e.target.classList.add('hidden');
    });
    document.getElementById('hc-filters')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-hc-role]');
      if (!btn) return;
      codexRole = btn.dataset.hcRole || 'all';
      document.querySelectorAll('#hc-filters .hc-filter-btn').forEach((b) => b.classList.toggle('active', b === btn));
      renderHeroCodex();
    });
    document.getElementById('hc-search-input')?.addEventListener('input', (e) => {
      codexQuery = e.target.value || '';
      renderHeroCodex();
    });
  }

  document.addEventListener('DOMContentLoaded', bindBanPickEvents);

  window.HeroArena = {
    ROSTER: HERO_ROSTER,
    MAX_ENERGY,
    state,
    getHero,
    getHeroForSide,
    getDynamicPieceEnergyCost,
    getThunderHitChance,
    openBanPickModal,
    openOnlineBanPickModal,
    handleRemoteBanPick,
    closeBanPickModal,
    resetMatchState,
    augmentLegalMoves,
    tryBlockCaptureWithShield,
    resolveAttackWithHp,
    onAfterMove,
    handleSkillTargetClick,
    triggerSkill,
    triggerCopySkill,
    copyEnemySkill,
    maybeAiCastSkill,
    decorateBoardCells,
    updateSkillHUD,
    createSnapshot,
    restoreSnapshot,
    isFrozenAt,
    showToastBanner,
  };

  // ==================== GATO ELO RATING & HERO STATS PROFILE SYSTEM (v9.0.0) ====================
  const GATO_KEY = 'dtdq_gato_profile_v1';

  function loadGatoData() {
    const fallback = {
      gato: 1000,
      wins: 0,
      losses: 0,
      draws: 0,
      heroStats: {},       // { [heroId]: { played, wins, losses, draws } }
    };
    try {
      const raw = localStorage.getItem(GATO_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return {
        ...fallback,
        ...parsed,
        heroStats: parsed.heroStats && typeof parsed.heroStats === 'object' ? parsed.heroStats : {},
      };
    } catch (e) {
      return fallback;
    }
  }

  let gatoData = loadGatoData();

  function saveGatoData() {
    try { localStorage.setItem(GATO_KEY, JSON.stringify(gatoData)); } catch (e) { /* ignore */ }
  }

  function getGatoRank(score = gatoData.gato) {
    if (score >= 1700) return '👑 Chiến Thần GATO';
    if (score >= 1450) return '💎 Đại Sư GATO';
    if (score >= 1200) return '🥇 Cao Thủ GATO';
    if (score >= 1000) return '🥈 Kỳ Sĩ GATO';
    return '🥉 Tập Sự GATO';
  }

  // Chess.com-style Elo formula (K=32), branded GATO!
  function recordMatchOutcome(result /* 'win'|'loss'|'draw' */, oppGato = 1000, heroId = null, oppPeerId = null) {
    const actual = result === 'win' ? 1 : (result === 'draw' ? 0.5 : 0);
    const expected = 1 / (1 + Math.pow(10, (oppGato - gatoData.gato) / 400));
    const delta = Math.round(32 * (actual - expected));
    gatoData.gato = Math.max(400, gatoData.gato + delta);

    if (result === 'win') gatoData.wins++;
    else if (result === 'loss') gatoData.losses++;
    else gatoData.draws++;

    if (heroId && HERO_MAP[heroId]) {
      const hs = gatoData.heroStats[heroId] || { played: 0, wins: 0, losses: 0, draws: 0 };
      hs.played++;
      if (result === 'win') hs.wins++;
      else if (result === 'loss') hs.losses++;
      else hs.draws++;
      gatoData.heroStats[heroId] = hs;
    }

    saveGatoData();
    renderGatoProfileUI();
    // v12.0.0: Sync match outcome to Supabase server-side anti-cheat RPC when logged in!
    if (window.AccountSystem?.isLoggedIn()) {
      window.AccountSystem.recordCloudMatch(result, oppGato, heroId);
    }
    return { delta, newGato: gatoData.gato };
  }

  function renderGatoProfileUI() {
    const gatoValEl = document.getElementById('p-stat-gato');
    const gatoModalVal = document.getElementById('gato-modal-score');
    const gatoModalRank = document.getElementById('gato-modal-rank');
    const gatoSummaryEl = document.getElementById('gato-modal-summary');
    const heroStatsList = document.getElementById('gato-hero-stats-grid');

    if (gatoValEl) gatoValEl.textContent = String(gatoData.gato);
    if (gatoModalVal) gatoModalVal.textContent = String(gatoData.gato);
    if (gatoModalRank) gatoModalRank.textContent = getGatoRank(gatoData.gato);

    const total = gatoData.wins + gatoData.losses + gatoData.draws;
    const wr = total > 0 ? Math.round((gatoData.wins / total) * 100) : 0;
    if (gatoSummaryEl) {
      gatoSummaryEl.innerHTML = `
        <div class="gato-kpi"><span>Tổng trận</span><strong>${total}</strong></div>
        <div class="gato-kpi"><span>Thắng / Thua / Hòa</span><strong>${gatoData.wins}W - ${gatoData.losses}L - ${gatoData.draws}D</strong></div>
        <div class="gato-kpi"><span>Tỉ lệ thắng</span><strong>${total > 0 ? `${wr}%` : '—'}</strong></div>
      `;
    }

    if (heroStatsList) {
      heroStatsList.innerHTML = HERO_ROSTER.map((h) => {
        const hs = gatoData.heroStats[h.id] || { played: 0, wins: 0, losses: 0, draws: 0 };
        const hwr = hs.played > 0 ? Math.round((hs.wins / hs.played) * 100) : null;
        return `
          <div class="gato-hero-row ${hs.played > 0 ? 'has-games' : ''}">
            <img src="${h.avatar}" alt="${h.name}" />
            <div class="gato-hero-info">
              <strong>${h.name}</strong>
              <small>${hs.played} trận • ${hs.wins}T - ${hs.losses}B</small>
            </div>
            <span class="gato-hero-wr">${hwr !== null ? `${hwr}%` : '—'}</span>
          </div>
        `;
      }).join('');
    }
  }

  document.addEventListener('DOMContentLoaded', renderGatoProfileUI);

  window.GatoProfile = {
    get data() { return gatoData; },
    getGatoRank,
    recordMatchOutcome,
    renderGatoProfileUI,
    reloadFromStorage() {
      gatoData = loadGatoData();
      renderGatoProfileUI();
    },
    applyCloudProfile(row) {
      if (!row || typeof row !== 'object') return;
      gatoData = {
        gato: Number(row.gato) || 1000,
        wins: Number(row.wins) || 0,
        losses: Number(row.losses) || 0,
        draws: Number(row.draws) || 0,
        heroStats: row.hero_stats && typeof row.hero_stats === 'object' ? row.hero_stats : {},
      };
      saveGatoData();
      renderGatoProfileUI();
    },
  };
})();
