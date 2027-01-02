# PROJECT_STATUS.md — Đông Tây Đối Quyết (`chessminion`)

- **Cập nhật:** 2027-01-02
- **Thư mục local:** `c:\Users\bohie\.gemini\antigravity\scratch\chess-xiangqi-hybrid` *(không đụng `undercover-ops/`)*
- **GitHub / Pages:** `https://github.com/qagnginngom/chessminion` (branch `main`) • `https://qagnginngom.github.io/chessminion/`
- **Bản đang chạy trên web:** `v17.0.0`
- **Bản mới nhất ở local (chưa up lên GitHub):** `v18.6.0`

## 1. Trạng thái code hiện tại (`v18.6.0` — đã kiểm tra xanh)
- **Độ phủ tướng/chiêu:** **20/20 tướng / 40/40 chiêu thức** đều chạy qua `HeroVFX5` (`vfx5.js?v=18.6.0`), thiếu **0/40** chiêu.
- **Giới hạn khiên:** `MAX_SHIELDS_PER_SIDE = 2` áp dụng cho toàn bộ 4 chiêu tạo khiên (`valkyrie:skill1`, `valkyrie:ult`, `frostqueen:ult`, `paladin:skill1`).
- **Đã đạt điểm OK từ Gemini:** Toàn bộ 20/20 tướng (`8.0–9.6/10 OK`), sửa sạch lỗi lặp silhouette (`shadow:skill1` vs `wuchang`, `cultivator` vs `oracle`), nâng cấp `vampire:ult` (`drawBloodSiphon`), `berserker:ult` (hố nứt đá bazan xoay góc riêng), `valkyrie:ult` (kiếm trắng-vàng, khiên `-12%`), `paladin:ult` (value dip `0.30`, cánh sau `♔`).
- **Bộ sprite WebP:** **48 file `.webp`** trong `assets/vfx5/` (True-Alpha WebP, không dùng `mix-blend-mode: screen`).
- **Nước đi cuối:** Đã bỏ hiệu ứng galaxy, thay bằng highlight vàng nhẹ gọn gàng.
- **Kiểm tra:** `40/40` chiêu khớp mô tả/cost/CD, cân bằng ngoặc `heroes.js` & `vfx5.js` = `+0/+0/+0`, `0` lỗi console.

## 2. Việc còn tồn / làm tiếp
1. **Upload `v18.0.0` lên GitHub `main`** *(máy chưa có `git`/`gh` CLI; subagent trình duyệt trước đó đang dính quota `429`)*:
   - 7 file gốc: `vfx5.js`, `vfx40.js`, `heroes.js`, `style.css`, `index.html`, `game.js`, `version.json` *(kèm `PROJECT_STATUS.md` nếu muốn đồng bộ)*
   - Thư mục ảnh mới: `assets/vfx5/` (16 file `.webp`)
   - Commit message: `v18.0.0: Replace 5 hero skills with WebP VFX pack (Lu Bu, Dragonlord 3D, Wukong, Shadow, Thunderlord)`
2. **Nâng cấp đồ họa 2D + 3D nhẹ (đang bàn dở):**
   - Người dùng muốn thử dựng chiêu **Hắc Long Thôn Thiên 3D** bằng **Blender**.
   - Plugin **Blender** đã thêm trên Antigravity nhưng chưa kết nối được: cần mở **Blender** trên máy + cài/bật & Start add-on chính thức **Blender Lab MCP** (`https://www.blender.org/lab/mcp-server/`).
   - Phương án dự phòng không cần Blender: phối **bàn cờ 2.5D + lớp Three.js WebGL nhẹ** bật theo chiêu + WebP sprite (`vfx5.js`).

## 3. Ràng buộc cần giữ
- Trả lời tiếng Việt ngắn gọn, kèm link `file://`.
- Ưu tiên chạy mượt trên cả điện thoại yếu (iPhone 7 Plus).
- Tuyệt đối không ghi thông tin nhạy cảm về cơ chế ghép trận vào `version.json`, `PROJECT_STATUS.md`, hay commit message.
