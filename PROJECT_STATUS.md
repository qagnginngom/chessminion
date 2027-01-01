# Đông Tây Đối Quyết (`chessminion`) — Trạng Thái Dự Án (`v12.10.0`)

- **Thư mục dự án:** `c:\Users\bohie\.gemini\antigravity\scratch\chess-xiangqi-hybrid`
- **GitHub Repo:** `https://github.com/qagnginngom/chessminion` (nhánh `main`, commit mới nhất `8700b2a`)
- **GitHub Pages:** `https://qagnginngom.github.io/chessminion/`
- **Supabase Cloud Auth:** Project `chessminion-auth` (`ap-southeast-1`, URL `https://shpntegnbwejnjkwmfjg.supabase.co`, gói Free)
- **Công nghệ:** Pure HTML / CSS / Vanilla JS + PeerJS (WebRTC P2P) + Supabase Auth/PostgreSQL RLS + Web Audio API (EDM/Synthwave/Lo-Fi BGM & SFX).

---

## 1. Cấu Trúc File Chính
| File / Thư mục | Vai trò chính |
|---|---|
| `index.html` | Giao diện Sảnh Kỳ Đạo (Persona 5 slanted split-screen), Bàn đấu 2P (Centerpiece + 2 khay quân ăn dọc), Bàn Cờ Vua 4P (`14×14`), các modal (Ban/Pick, Hồ sơ GATO, Tài khoản Auth, Cài đặt vát chéo, Luật chơi, Kết trận P3R, Rời phòng/Đối thủ thoát). |
| `style.css` | Toàn bộ CSS giao diện: 6 chủ đề màu, 6 hiệu ứng nền tương tác, bố cục Zero-Scroll desktop (`1366×720`–`1920×1080`), bố cục **3 cột điện thoại xoay ngang** (`844×390`), bố cục 2 cột Cờ Vua 4P, lớp phủ Sẵn Sàng / Ghép Trận 1 phút. |
| `engine.js` | Luật di chuyển, chiếu/chiếu bí và AI Tu Tiên (21 cảnh giới) cho Cờ Lai `9×10`, Cờ Vua `8×8`, Cờ Tướng `9×10`. |
| `game.js` | Điều phối luồng game chính, render bàn cờ (có xoay góc nhìn MOBA), PeerJS Solo Online (Ghép trận 1p, Tạo phòng Công khai/Riêng tư, Sẵn sàng → Ban/Pick → Chọn màu tự Random, Mời Tái Đấu, Xác nhận Rời phòng/Đầu hàng), `AccountSystem` (Supabase Cloud Auth), SFX/BGM Web Audio, FX canvas. |
| `heroes.js` | Hệ thống **Chiến Thần**: 16 Tướng × (Chiêu 1 + Chiêu 2 Sao Chép + Sát Chiêu), Max 120 NL, cơ chế Máu Sáng/Tối (`ATK / HP`, hồi `+15 HP/lượt`), địa hình biến dị (Cổng dịch chuyển, Ô năng lượng, Vệt lửa Hỏa Đế), Ban/Pick 6 giây tự chọn ngẫu nhiên, và `GatoProfile` (Elo `K=32`). |
| `chess4p.js` | Chế độ Cờ Vua 4 Người (`14×14`, 4 phe Đỏ/Lam/Vàng/Lục, Bot Tu Tiên & Online 4P) với cách ly `body.in-4p`. |
| `version.json` | Manifest kiểm tra phiên bản (`12.3.0`). |
| `assets/avatars/` | 16 ảnh chân dung tướng `512×512` (`.jpg`). |
| `undercover-ops/` | Thư mục dự án khác — **không đụng vào**. |

---

## 2. Các Tính Năng Đã Hoàn Thành
- **4 Thể loại cờ:** Cờ Lai Đông Tây (`9×10`), Cờ Vua (`8×8`), Cờ Tướng (`9×10`), Cờ Vua 4 Người (`14×14`).
- **4 Bản đồ (tích hợp trực tiếp trong cả Đấu Máy & Solo Online):**
  - `🗺️ Cổ Điển` & `⚡ Chiến Thần`: hoạt động trên **cả 3 thể loại bàn cờ** (`Cờ Lai`, `Cờ Vua`, `Cờ Tướng`) và hỗ trợ **Ghép trận Online**.
  - `🔥 Tử Chiến` (Bo Lôi Kiếp + Đọc Tâm Thuật) & `🎭 Cờ Bịp` (úp & xáo toàn bàn): dành cho `Cờ Lai`; ở Online chỉ hỗ trợ **Tạo phòng / Vào mã**.
- **Chiến Thần (16 Tướng):**
  - 3 kỹ năng/tướng: **Chiêu 1** (`≤ 60 NL`), **Chiêu 2 Sao Chép** (`60 NL`, copy Chiêu 1 địch giữ 2 lượt hoặc Sát Chiêu địch giữ 4 lượt, hồi 7 nước), **Sát Chiêu** (`80–120 NL`).
  - Max `120 NL`, Máu Sáng/Tối theo `% HP` (`⚔️ ATK / ❤️ HP`), tự hồi `+15 HP/lượt` (bị chặn bởi Độc/Lửa), ẩn năng lượng & phí chiêu của đối thủ, Hoàn tác (Undo) khôi phục đủ chiêu/NL.
  - **Ban/Pick 6 giây** mỗi bước (hết 6s tự chọn ngẫu nhiên).
- **Solo Online (PeerJS WebRTC):**
  - **Ghép trận 1 phút (`00:01` → `01:00`)** nổi giữa Sảnh Chính (gộp chung hàng chờ theo thể loại + bản đồ, không giới hạn khoảng cách GATO, chống kẹt slot ghost, hỗ trợ ghép nhanh cân trình sau `13–20s + 3–7s` khi hàng chờ vắng và đồng bộ tên/avatar/GATO đối thủ).
  - **Tạo phòng tại Sảnh** với quyền riêng tư (`🌍 Mọi người` hiện trong bảng Phòng Công Khai liên trình duyệt / `🔒 Riêng tư` chỉ vào bằng mã), ẩn hoàn toàn thanh Online khi vào trận.
  - Luồng vào trận: Lớp phủ **`✅ SẴN SÀNG`** siêu to giữa màn hình → Ban/Pick (nếu map Chiến Thần) → Chọn màu cờ (trùng màu tự Random) → Khai trận (ẩn Hoàn tác & Ván mới).
  - **Tổng kết trận Online:** Chủ phòng đổi bản đồ ván sau + **Mời Tái Đấu** (tự hiện thông báo nổi trên Sảnh đối thủ nếu đối thủ đã thoát ra sảnh).
  - **Rời phòng / Đầu hàng & Chống AFK 45s:** Xác nhận 1 lần → tự tính thua cho người thoát; trong trận Online có đồng hồ **45 giây/lượt** (nhắc nhẹ khi còn **10 giây**, quá 45 giây không đi quân tự xử thua AFK).
- **Tài Khoản Đám Mây Bảo Mật (Supabase) & Hồ Sơ GATO:**
  - **Đăng Ký / Đăng Nhập** đồng bộ xuyên mọi thiết bị (mật khẩu `≥ 6` ký tự, mã hóa `bcrypt`), nút **🚪 Đăng xuất** nhanh ngoài Sảnh, **Tài Khoản Khách** lưu theo trình duyệt (chỉ Đấu Máy, khóa Solo Online).
  - **Bảo mật PostgreSQL RLS:** Thu hồi quyền đọc/sửa trực tiếp lên `player_profiles` (F12 gọi đọc lén bị chặn `401`, sửa `gato` bị chặn `403`); mọi cập nhật chỉ đi qua 3 Server RPC (`init_my_profile`, `update_my_cosmetics`, `record_my_match` có rate-limit 10s & tự tính Elo trên server).
- **UI/UX & Responsive:**
  - **Góc nhìn chuẩn MOBA:** Quân & thẻ người chơi của bạn luôn ở phía dưới, đối thủ luôn ở trên dù cầm Đỏ hay Trắng + nút `🔄 Xoay` thủ công.
  - Thanh người chơi 1 dòng siêu mỏng, 2 khay quân đã ăn xếp dọc 2 bên bàn cờ, bàn cờ tự phóng to tối đa Zero-Scroll (`1024×768`, `1366×720`, `1920×1080`).
  - **Điện thoại (xoay dọc `390×844` & xoay ngang `844×390`):** Sảnh Chính 2 cột chuẩn khi xoay ngang (sửa lỗi cắt nửa phải) & Drawer toàn màn hình khi xoay dọc; Bàn đấu full chiều rộng + HUD 3 chiêu 2 hàng cho xoay dọc và 3 cột cho xoay ngang; Chế độ hiệu năng Mobile (`body.is-mobile-perf`) tự tắt `shadowBlur`, giới hạn DPR=1, tắt hiệu ứng chuột/blur nặng/SVG xoay liên tục để chạy mượt không lag.
  - Cài đặt vát chéo 3 tab (Không gian / Âm thanh EDM / Hệ thống) + 1 nút `🏠 QUAY VỀ SẢNH CHÍNH` nổi góc trái trên.

---

## 3. Quy Ước & Quyết Định Quan Trọng
- **Không có `git`/`gh` CLI trên máy:** Khi đẩy lên GitHub `qagnginngom/chessminion` (nhánh `main`), cần tải các tệp đã sửa lên qua trình duyệt tại `https://github.com/qagnginngom/chessminion/upload/main`.
- **Giữ Zero-Scroll 100%** trên màn hình laptop `1366×720` và điện thoại xoay ngang `844×390`.
- **Bảo mật tuyệt đối:** Không bao giờ đưa `service_role` key vào frontend; chỉ dùng `anon` public key kết hợp PostgreSQL RLS & Server RPC.
- **Ẩn thông số địch:** Không hiển thị thanh Năng Lượng hay giá NL kỹ năng của đối thủ trên thanh trên.
- **Không đụng vào thư mục khác:** Giữ nguyên `undercover-ops/` và không tạo file demo rác.

---

## 4. Bug / Hạn Chế Đang Còn
- **Supabase Free tự tạm nghỉ sau 7 ngày không hoạt động:** Nếu 7 ngày không có ai đăng nhập, cần vào dashboard Supabase bấm *Restore* (dữ liệu không mất).
- **Cập nhật avatar/skin lên Cloud:** Hàm `update_my_cosmetics` đã sẵn sàng trong `game.js` (`AccountSystem.syncCurrentAccountSnapshot()`), nhưng hiện chủ yếu gọi sau trận đấu — có thể móc thêm vào nút **Lưu Hồ Sơ** & **Đổi Theme** để đồng bộ mỹ phẩm tức thì sang thiết bị khác.
- **PeerJS phòng công khai:** Quét tối đa 4–5 slot beacon (`dtdq-pubslot-v10-0..4`); nếu đông người tạo phòng công khai cùng lúc nên chuyển danh sách phòng công khai lên bảng Supabase Realtime để hiển thị không giới hạn.

---

## 5. Việc Có Thể Làm Tiếp (Đề Xuất)
1. Gọi `AccountSystem.syncCurrentAccountSnapshot()` ngay khi bấm **Lưu Hồ Sơ Cá Nhân** và khi đổi **Chủ đề bàn cờ** để đồng bộ avatar/tên/skin tức thì lên Supabase.
2. Chuyển **Bảng Phòng Công Khai** (và tùy chọn **Bảng Xếp Hạng GATO Top 20**) lên Supabase để nhiều người chơi cùng thấy phòng công khai theo thời gian thực và đua hạng GATO.
3. Thêm nút **Đổi Mật Khẩu** trong bảng Tài Khoản Kỳ Thủ.
4. Kiểm thử thêm chế độ điện thoại **xoay dọc** (`390×844`) cho cả 2P, Chiến Thần và 4P.
