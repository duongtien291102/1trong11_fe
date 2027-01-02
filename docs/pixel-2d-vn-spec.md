# Spec Thiết kế & Triển khai — Chế độ Bản đồ 2D Pixel (Trại giam Việt Nam) — v2.10

> **Trạng thái:** Đã triển khai hoàn chỉnh **Phases 1–6**, **Polish v2.7**, **Map v2 (`60 × 44` nhà tách rời, mái nhà ẩn/hiện & vật phẩm ẩn hành lang biên)** và đợt **hardening v2.10** trên nhánh `duc` của `1trong11_fe` (11 file test `pixel-world-*.test.ts`, **42/42 pass**, `54/54` khi chạy kèm `session.test.ts`, `npm run build` pass). Đã hoàn tất toàn bộ các mục Critical/Required/Optional (con trỏ `HARD_LABOR` mượt 60 FPS qua `rAF` cục bộ, khóa `Space` khi `missDelaySec > 0`, đếm giờ `TRAIN_STUDY` `0.1s`, migration save `VN_PRISON_V1 → VN_PRISON_V2`, hồi tưởng `LAY_LOW` đúng bối cảnh VN, cổng xác nhận 18+ trên nút `Tiếp tục` của `EntryScreen`, đóng băng đồng hồ/phím khi mở modal ngoài & không cướp `Space` trên nút focus, `SOCIALIZE` chọn NPC thực tế trong khu + fallback bong bóng, `ResizeObserver`/`useMemo`/lazy `FullMapModal`, `audio.unlock()` sau reload, không reroll bằng `Esc`, và nút chuyển hai chiều **Sang Cổ điển ↔ Bản đồ 2D** kèm guard `onPopState`). Các hạng mục effort cao hoặc đụng BE giữ nguyên ở Mục 12.

Tài liệu đặc tả hợp nhất cho chế độ chơi tùy chọn **2D Pixel — Việt Nam (Beta)** trong `1trong11_fe`:
- Tương thích ngược 100% với chế độ Cổ điển và **không sửa bất kỳ API / dữ liệu / CSDL nào của `1trong11_be`**.
- Mọi tính năng mới chỉ mở rộng tầng hiển thị/âm thanh FE, `world2d` optional hoặc `localStorage` riêng — tuyệt đối không thay đổi `effects`, `relationships`, `microEventLog` hay cân bằng mô phỏng.

---

## 1. Mục tiêu, Phạm vi & Quyết định thiết kế đã chốt

- **Chế độ tùy chọn trên màn hình chính (`EntryScreen`)**:
  - `Cổ điển (Văn bản)`: giữ nguyên luồng `SessionScreen` hiện tại.
  - `Bản đồ 2D Pixel — VN (Beta)`: chỉ mở cho quốc gia `VN`, dùng chung `gameSession` store, toàn bộ sự kiện ván VN có thể gặp (~119 sự kiện trong trại + 21 sự kiện sau mãn hạn), `EventModal`, `ReflectionModal`, modal kết quả lựa chọn (`lastOutcome`), `CanteenActions`, `SummaryCard`, `localStorage` và cloud save `/api/saves/:id`.
- **Ép quốc gia VN & xử lý ván dở**:
  - Thêm tham số `forceCountry?: boolean` vào `spawn()` / `start()`. Chế độ 2D gọi `start(name, 'VN', undefined, { forceCountry: true })` và **không** sửa `meta.unlockedCountries`.
  - Khi người chơi chọn 2D mà đang có `run`:
    - `run.player.countryId === 'VN'` và `run.player.status === 'IN_PRISON'` → resume vào 2D.
    - Ván nước khác hoặc đã mãn hạn (`RELEASED`) → hiện hộp thoại *"Ván hiện tại không chơi được ở chế độ 2D: Tiếp tục ở Cổ điển / Bỏ ván và bắt đầu ván VN mới"* (bỏ ván qua `abandonRun()`).
- **Chuyển đổi chế độ hai chiều & resume tự động**:
  - Trên thanh topbar của `PixelWorldPage` luôn có nút **`Sang Cổ điển`** để chuyển về `SessionScreen` (lưu `UI_MODE_KEY = 'classic'`; riêng auto-exit do `RELEASED` giữ nguyên lựa chọn `'pixel2d'` cho ván sau).
  - Trên thanh toolbar của `SessionScreen` (cả màn nhập trại tháng 0 và màn chơi chính) có nút **`Bản đồ 2D`** (tạm dừng ván, lưu `UI_MODE_KEY = 'pixel2d'`, chỉ bật khi ván `VN` chưa kết thúc và đang `IN_PRISON`).
  - Trong `onPopState` (nút Back trình duyệt), nếu lịch sử trỏ về `'pixel2d'` nhưng ván hiện tại đã kết thúc, không phải `VN`, hoặc không còn `IN_PRISON` thì tự fallback về `'session'`.
  - Khi tải lại trang, `GamePage` tự vào lại màn `'pixel2d'` nếu `prison_sim_ui_mode_v1 === 'pixel2d'` và `run` hiện tại chưa kết thúc, thuộc `VN`, ở trạng thái `IN_PRISON`.
  - `GamePage` giữ `InstructionModal` dùng chung, truyền `onOpenInstructions` và `instructionsOpen` xuống màn 2D.
- **Sau mãn hạn (`player.status === 'RELEASED'`)**:
  - Bản đồ 2D chỉ dùng cho giai đoạn **trong trại**. Ngay sau `stepMonth()` / `choose()` nếu `run.player.status === 'RELEASED'`: dừng vòng lặp 2D, lưu `world2d`, gọi `setClockOwner('classic')` và chuyển `screen` sang `'session'` (Cổ điển) kèm toast: *"Bạn đã mãn hạn — phần hậu phóng thích tiếp tục ở chế độ Cổ điển."* `ReflectionModal` mốc `RELEASE` hiển thị ở màn Cổ điển.
- **Giữ nguyên 1 quyết định chính (`run.pending`) & 1 stance chính (`dominantStance`) / tháng**:
  - Không sửa công thức engine. HUD ghi rõ **"Stance chính tháng này: …"** kèm thanh tỉ lệ 4 stance để người chơi hiểu stance chiếm nhiều giây nhất được tính.
- **Giá trị riêng của chế độ 2D (100% FE-only, không đụng BE)**:
  - **Phase 3–5 (đã triển khai)**: NPC Schedule 2 ca + nội suy đi bộ mượt `30s..33s`, Fast Travel theo zone đã khám phá (+ Bottom Sheet mobile & Full Map phím `M`), Ambient audio procedural + debounce `500ms`, Day/night tint, Weather tất định, Interactive props, First-entry zone toasts, Local badges, Emote bubbles, Mandatory camera pulse/vignette, đồng hồ `60s/tháng` tự trôi (`Pause / 1x / 2x / 4x / Qua tháng`), 4 hoạt động tương tác ngắn (`+20s`), và `2–3` `Discovery Spots` mỗi tháng (Map v2).
  - **Polish v2.7 & Map v2 (đã triển khai)**: tách riêng panel **Căng-tin** và **Bạn tù & Chợ đen**, cố định chiều cao `.pw-bottom-bar`, chặn chuột phải trong `.pw-canvas-wrap`, vẽ chữ HiDPI tách lớp `sceneBuffer`, mở rộng bản đồ lên **`60 × 44`** với 8 khu nhà tách rời, sân chung len lỏi trước cửa từng khu, mái nhà che nội thất khi ở ngoài, và vật phẩm ẩn ở hành lang biên.
  - **Phase 6 (đã triển khai — v2.9/v2.10, 100% FE-only)**: nâng cấp độ hấp dẫn của đúng 4 hoạt động hiện có (vùng Perfect + combo + tăng ca/kẹt máy ở Xưởng; chủ đề thẻ + chuỗi đúng `+25s` + đếm giờ mềm `10s` ở Thư viện; tâm trạng NPC + gợi ý vật phẩm ẩn + bong bóng thoại trên map ở Giao du; tối→sáng + hồi tưởng bối cảnh VN `CELL_REFLECTIONS` / `SOLITARY_REFLECTIONS` + tình huống kiểm buồng nhẹ ở Nằm im) kèm lớp Juice dùng chung (số nổi `+20s`/`PERFECT!`, rung nhẹ 1–2px, âm thanh feedback tăng cao độ theo combo).

---

## 2. Bản đồ liền mạch Trại giam Việt Nam (`60 × 44` tiles, `16×16 px/tile` — Map v2)

### 2.1. Sơ đồ phân khu (8 tòa nhà tách rời + Sân chung len lỏi xung quanh)
Kích thước thế giới: `960 × 704 px` gốc (tốc độ đi bộ `4.5 tile/s`, đi hết chiều ngang mất ~13–15 giây).

- **Cấu trúc tường, sân & mái nhà (`mapVn.ts`, `renderer.ts`)**:
  - Tường bao ngoài dày 2 ô (`x <= 1 || x >= 58 || y <= 1 || y >= 42`).
  - **8 tòa nhà tách rời hoàn toàn** (`BUILDING_ZONES`), mỗi nhà có tường bao riêng dày 1 ô, **không dính chung tường**.
  - **Sân chung (`COURTYARD`)** phủ toàn bộ khoảng trống ngoài nhà (`x = 2..57, y = 2..41` trừ 8 nhà): tạo sân trung tâm `24 × 12`, đường nối rộng **4 ô** giữa các tòa nhà (chạy ngang trước cửa từng khu) và hành lang biên rộng **2 ô** chạy vòng sau lưng các tòa nhà.
  - **Cửa mở rộng 2 ô** (`OPEN_DOORS`, mã `0`) quay thẳng ra sân: Hàng Bắc mở hướng Nam (`y = 11`), Hàng Giữa mở vào sân trung tâm (`x = 17` và `x = 42`), Hàng Nam mở hướng Bắc (`y = 32`); cửa `SOLITARY` (`(10..11, 32)`) dùng mã `TILE_SOLITARY_DOOR = 2` (khóa khi `solitaryMonths > 0`).
  - **Mái nhà ẩn/hiện (`ROOF_COLORS`)**: khi người chơi đứng ngoài trời hoặc trong tòa nhà khác, các tòa nhà còn lại được phủ mái pixel riêng theo khu (ẩn đồ đạc, `Discovery Spots` và NPC thường bên trong; riêng NPC có `pending` vẫn giữ dấu `!`/`?` trên mái); khi bước vào trong nhà, mái tự ẩn đi.
- **Tọa độ neo cố định (`mapVn.ts`)**:
  - `PLAYER_SPAWN = (10, 21)`, `PLAYER_BED = (7, 21)`, `SOLITARY_SPAWN = (10, 35)`, `SOLITARY_EVENT_STAND = (10, 33)`.
  - Ô neo Fast Travel 9 khu: `WARD_NORTH (10, 8)`, `VISITATION (29, 8)`, `LIBRARY (48, 8)`, `CELL_BLOCK (10, 21)`, `COURTYARD (29, 21)`, `WORKSHOP (48, 21)`, `SOLITARY (10, 35)`, `CANTEEN (29, 35)`, `INFIRMARY_ALLEY (48, 35)`.
- **Vùng mở sương ban đầu**: toàn bộ `CELL_BLOCK` (`x = 4..17, y = 16..27`), cửa Đông `(17, 21..22)` và phần Tây Sân chung (`x = 18..23, y = 16..27`).

| Khu (`ZoneId`) | Tọa độ ô (`x1..x2, y1..y2`) | Hoạt động / Chức năng | NPC chính | Ghi chú |
|---|---|---|---|---|
| `WARD_NORTH` (Nhà quản giáo & Hỏi cung) | `4..17, 4..11` | Sự kiện kỷ luật, đặc xá, hỏi cung | `guard` (Quản giáo) | Nhà tách rời, cửa Nam `(10..11, 11)` |
| `VISITATION` (Phòng thăm gặp) | `22..37, 4..11` | Thăm nuôi gia đình, gặp luật sư | `visitor` (khi có event) + 2 NPC trang trí | Nhà tách rời, cửa Nam `(29..30, 11)` |
| `LIBRARY` (Thư viện & Lớp học nghề) | `42..55, 4..11` | **`TRAIN_STUDY`** (Tập luyện & Học nghề) | `instructor` (Cán bộ dạy nghề) | Nhà tách rời, cửa Nam `(48..49, 11)` |
| `CELL_BLOCK` (Dãy buồng giam A) | `4..17, 16..27` | **`LAY_LOW`** (Giường) & **`SOCIALIZE`** (Giao du buồng) | `cellmate` (Bạn cùng buồng) | Mở sẵn lúc spawn; cửa Đông `(17, 21..22)` |
| `COURTYARD` (Sân chung & Hành lang sân) | `2..57, 2..41` *(trừ 8 nhà)* | **`SOCIALIZE`** (Giao du sân), Bảng tin nội quy, vật phẩm ẩn biên | `cellBoss` (Cầm đầu khu) | Len lỏi trước cửa mọi khu & vòng sau nhà |
| `WORKSHOP` (Xưởng may / Đan mây tre) | `42..55, 16..27` | **`HARD_LABOR`** (Lao động chăm chỉ) | `foreman` (Quản đốc xưởng) | Nhà tách rời, cửa Tây `(42, 21..22)` |
| `SOLITARY` (Khu biệt giam) | `4..17, 32..39` | **`LAY_LOW`** (*Viết đơn / Chờ hết tháng*) + **Gọi luật sư** | NPC sự kiện đứng `(10, 33)` khi có `pending` | Cửa Bắc khóa `(10..11, 32)` khi `solitaryMonths > 0` |
| `CANTEEN` (Căng-tin & Nhà ăn) | `22..37, 32..39` | Mở `CanteenActions` (`canteen`) | `canteen_staff` (Nhân viên căng-tin) | Nhà tách rời, cửa Bắc `(29..30, 32)` |
| `INFIRMARY_ALLEY` (Bệnh xá & Góc khuất sau bếp) | `42..55, 32..39` | Sức khỏe + `Bạn tù & Chợ đen` (`inmate`, `black_market`) | `medic` (Y tá), `cellBoss` (ca chiều) | Nhà tách rời, cửa Bắc `(48..49, 32)` |

### 2.2. Đồ vật tương tác (`Interactive Props` — Phase 4A, 100% FE-only)
Cho phép click trực tiếp (hoặc bấm `E` khi đứng sát `<= 1.8 tile`) vào 3 nhóm đồ vật tĩnh đặc trưng — **chỉ mở `InstructionModal` hoặc `DialogueBubble` flavor text, không đổi chỉ số/engine**:
- **Bảng tin ở `COURTYARD`** (`board` tại `(29..30, 17)`): mở `InstructionModal` (nội quy & hướng dẫn trại).
- **Giường người chơi ở `CELL_BLOCK`** (`bed` tại `(6..7, 21)`): mở `DialogueBubble` flavor text tĩnh (*"Bạn ngồi xuống mép giường gỗ cứng, trần buồng giam ám mùi ẩm mốc..."*).
- **Song sắt biệt giam trong `SOLITARY`** (`(10..11, 32)`): hiện micro-flavor text tĩnh về không khí biệt giam.

### 2.2b. Điểm nhặt thông tin & Vật phẩm ẩn hành lang biên (`Discovery Spots` — Phase 5 + Map v2, 100% FE-only)
Tạo động lực đi dạo, mở sương mù và lục tìm phía sau các tòa nhà mà không phá cân bằng chỉ số:
- **Sinh tất định mỗi tháng**: dùng FNV-1a 32-bit / Mulberry32 trên `(run.seed, run.currentMonth)`:
  - **Khi không biệt giam**: sinh **`2–3` điểm sáng**, luôn **đảm bảo ít nhất `1–2` vật phẩm ẩn** thuộc `HIDDEN_PERIMETER_POOL` (10 tọa độ ở hành lang biên rộng 2 ô phía sau tường nhà: `y = 2`, `y = 41`, `x = 2`, `x = 57`; nhãn *“Vật phẩm ẩn sau tường”* / *“Vật phẩm ẩn · Tư liệu (VN)”*) + **`1` điểm thường** thuộc `NORMAL_SPOT_POOL` (12 tọa độ trong các khu).
  - **Khi biệt giam (`solitaryMonths > 0`)**: loại trừ hoàn toàn các khu ngoài, chỉ sinh `1–2` điểm tại 3 vị trí an toàn trong `SOLITARY`: **`(6, 34)`, `(14, 34)`, `(14, 37)`**.
- **Quy tắc hiển thị**: chỉ vẽ đốm sáng pixel khi ô ở trạng thái **`VISIBLE (2)`** và **không bị mái nhà che** (không hiện trên Minimap; tắt nhấp nháy khi `prefers-reduced-motion`).
- **Tương tác & lưu trữ**: đứng sát `<= 1.8 tile` bấm `E` hoặc click → đánh dấu `collectedSpotIds.push(spot.id)` (**lưu ngay `world2d`**) → mở `DialogueBubble` đọc `facts.json` VN hoặc `micro_events.json` (`item.text` tiếng Việt, bỏ qua `effects`). Sang tháng mới reset `collectedSpotIds = []` và sinh điểm mới theo `nextRun.currentMonth`.

### 2.3. Sương mù (Fog of War — 3 trạng thái)
Lưu bằng `Uint8Array(60 * 44)` (`2640` ô):
- `0` — **`UNEXPLORED`**: phủ tối đặc (`rgba(8, 11, 16, 0.97)` trên map chính, bỏ qua khi vẽ minimap).
- `1` — **`EXPLORED`**: thấy địa hình tĩnh phủ lớp tối nhẹ (`rgba(10, 15, 22, 0.56)`). **Ẩn toàn bộ NPC và bong bóng thoại trên map chính** (lọc trước Y-sort). Riêng trên **Minimap** (và mũi tên chỉ hướng), vẫn hiển thị chấm `!`/`?` của NPC đang giữ `run.pending` để người chơi không bị lạc.
- `2` — **`VISIBLE`**: sáng rõ trong bán kính `R = 6` tiles (`dx*dx + dy*dy <= 36`), luôn gọi `updateFogVisibility()` khi nhân vật đổi ô tile, dùng **Fast Travel**, dịch chuyển vào `SOLITARY`, hoặc khôi phục save.

**Quy chuẩn mã hóa `exploredMaskB64` (Map v2)**:
- Lưu bit `EXPLORED` (`fog[i] > 0`, 1 bit/ô) theo thứ tự hàng ngang (`i = y * 60 + x`, `0 <= i < 2640`), little-endian trong từng byte.
- Tổng đúng `2640 / 8 = 330 bytes` (chia hết cho 3 → chuỗi Base64 chuẩn dài đúng **`440` ký tự, không padding `=`**).
- Save cũ (dài `288` ký tự từ map `48×36`) hoặc dữ liệu lỗi tự fallback về vùng mở ban đầu trong `restoreFogFromMask()`, không làm hỏng `run`.

---

## 3. Nhân vật NPC, Thoại cố định, Ánh xạ Sự kiện & Lịch trình

### 3.1. Danh sách NPC & Ngưỡng thoại theo `relationships`
- Tên 3 vai nòng cốt lấy trực tiếp từ `run.player.cast` (`cellmate`, `cellBoss`, `guard`).
- **Kiểu & ngưỡng `relationships` (khớp `types.ts` và `causality.ts`)**:
  - `run.player.relationships` có kiểu `{ cellBoss: number; cellmate: number; guard: number }`, miền giá trị **`-10..+10`** (mặc định `0` nếu `undefined`).
  - Tái dùng trực tiếp `relationshipStatus(score)` trong `src/entities/game-session/model/causality.ts`:
    - **Tích cực / Tin cậy (`score >= 2`)**: `>= 5` (*Tin cậy*) và `2..4` (*Nợ ân tình*).
    - **Xã giao (`-1 <= score <= 1`)**: (*Xã giao*).
    - **Thù hằn / Dè chừng (`score <= -2`)**: `-4..-2` (*Dè chừng*) và `<= -5` (*Thù hằn*).

| `npcId` | Vai / Tên hiển thị | Khu vực mặc định | Thoại cố định (khi không có `pending`) |
|---|---|---|---|
| `cellmate` | Bạn cùng buồng (`cast.cellmate`) | `CELL_BLOCK` | `>= 2`: "Có gì khó cứ nói tao, anh em chung buồng lo cho nhau."<br>`-1..1`: "Chiều nay đến phiên quét buồng đấy, nhớ giữ sức."<br>`<= -2`: "Mạnh ai nấy sống đi, đừng lại gần giường tao." |
| `cellBoss` | Cầm đầu khu (`cast.cellBoss`) | `COURTYARD` | `>= 2`: "Mày biết điều đấy. Cần đồ gì cứ ra sau bếp nhắn một câu."<br>`-1..1`: "Ở đây muốn yên thân thì phải hiểu luật buồng trước."<br>`<= -2`: "Mặt mày dạo này lấc cấc lắm, coi chừng đấy." |
| `guard` | Quản giáo (`cast.guard`) | `WARD_NORTH` | `>= 2`: "Thái độ cải tạo tốt, cố giữ đều đến kỳ xét giảm án."<br>`-1..1`: "Chấp hành đúng nội quy, không tụ tập gây rối."<br>`<= -2`: "Tôi đang để mắt đến hồ sơ của anh đấy." |
| `foreman` | Quản đốc Xưởng | `WORKSHOP` | "Định mức hôm nay còn dày lắm, vào bàn máy làm đi." |
| `instructor` | Cán bộ Dạy nghề | `LIBRARY` | "Tranh thủ đọc sách học nghề, ra ngoài còn có cái mà làm ăn." |
| `canteen_staff` | Nhân viên Căng-tin | `CANTEEN` | "Mở sổ lưu ký mua gì thì báo sớm, mỗi tháng chỉ chốt một lượt." *(kèm nút mở Căng-tin)* |
| `medic` | Y tá Bệnh xá | `INFIRMARY_ALLEY` | "Thấy người mệt thì nghỉ hoặc mua thuốc bổ sớm, đừng để suy kiệt." |
| `visitor` | Thân nhân / Luật sư | `VISITATION` | *Chỉ hiện khi `run.pending` thuộc nhóm `FAMILY_VISIT`/`FAMILY_REUNION`/`LEGAL`/`LEGAL_APPEAL`.* |
| `visitation_guard` *(trang trí)* | Cán bộ trực thăm gặp | `VISITATION` | "Giữ trật tự trong phòng thăm gặp, hết giờ là về buồng ngay." |
| `waiting_inmate` *(trang trí)* | Phạm nhân chờ thăm | `VISITATION` | "Sáng giờ chưa thấy nhà gửi giấy vào, chắc kẹt xe ngoài quốc lộ..." |

### 3.2. Quy tắc ánh xạ `run.pending` → NPC (`resolveEventNpc`, không sửa `events.json`)
Hàm thuần `resolveEventNpc(event: GameEvent): NpcId` chạy theo thứ tự ưu tiên sau (đã kiểm chứng trên ~119 sự kiện trong trại của VN, không NPC nào quá 40%):
1. **Gán cứng theo `event.id` (`NPC_OVERRIDES`)**:
   - `EVT_CELL_VN_01`, `EVT_CELL_VN_02`, `EVT_CELL_VN_03` → `cellmate`
   - `EVT_VN_EARLY_02` → `canteen_staff`
   - `EVT_VN_EARLY_05`, `EVT_ILLNESS_01`, `EVT_EMERGENCY_01` → `medic`
   - `EVT_SNITCH_01`, `EVT_VN_AMNESTY_INFO`, `EVT_VN_AMNESTY` → `guard`
2. Tag `FAMILY_VISIT` / `FAMILY_REUNION` / `LEGAL` / `LEGAL_APPEAL` → **`visitor`** (`VISITATION`)
3. Tag `LABOR` / `PRISON_STRIKE` → **`foreman`** (`WORKSHOP`)
4. Tag `EDUCATION` / `VOCATIONAL_TRAINING` → **`instructor`** (`LIBRARY`)
5. Tag `CONTRABAND` / `GANG` / `GANG_PRESSURE` / `GANG_WAR` / `VIOLENCE` / `VIOLENT_OUTBREAK` → **`cellBoss`** (`COURTYARD` / `INFIRMARY_ALLEY`)
6. Tag `STATE_AMNESTY` / `MILITARY_CONTROL` → **`guard`** (`WARD_NORTH`)
7. Tag `HUMANE_CARE` → **`medic`** (`INFIRMARY_ALLEY`)
8. Tag `DISCIPLINE_REHAB` *(tag yếu, xếp thấp)* → **`guard`** (`WARD_NORTH`)
9. Mặc định (`SURVIVAL`, `EXTREME_ISOLATION`, `PROGRESSION`, ...) → **`cellmate`** (`CELL_BLOCK`)

### 3.3. Tương tác NPC, Pending Auto-Open, `onDeferPending` & Dấu hiệu định vị
- **Nút hành động nhanh trong `DialogueBubble.tsx`**:
  - `canteen_staff` → nút **`Mở Căng-tin`** (tab `canteen`).
  - `cellBoss` → nút **`Trao đổi bạn tù / Chợ đen`** (tab `inmate` nếu `hasInmateContact`) hoặc **`Mở Chợ đen`** (tab `black_market`).
- **Biểu tượng**:
  - `run.pending` có `priority === 'MANDATORY'` → icon **`!` đỏ** nhấp nháy trên đầu NPC + chấm đỏ trên Minimap + hiện trên bảng **Theo dõi** góc trên trái.
  - `run.pending` có `priority !== 'MANDATORY'` → icon **`?` vàng** trên đầu NPC + chấm vàng trên Minimap + hiện trên bảng **Theo dõi**.
  - Không có `pending`: lại gần (`distance <= 1.8 tile`) hiện gợi ý `[E] Nói chuyện` (mobile: chạm vào NPC).
- **Pending Auto-Open (`distance <= 1.8 tile`) & hợp đồng `pendingOpen` / `onDeferPending`**:
  - `EventModal` nhận prop `pendingOpen={hud.eventModalOpen}` và `onDeferPending={() => controller.closeEventModal()}`:
    - Khi `pendingOpen === false`, `EventModal` **không** render modal sự kiện và **không** có effect nội bộ tự mở lại khi `run.pending` đổi; tuy nhiên `lastOutcome` được kiểm tra **trước** `pendingOpen` nên modal kết quả lựa chọn luôn hiện ngay sau `choose()`.
    - Khi người chơi tới gần NPC đang giữ `run.pending` (`distance <= 1.8 tile`): controller đặt `eventModalOpen = true` và đánh dấu `autoOpenedPendingKey = `${run.currentMonth}:${run.pending}``.
    - **Ngữ nghĩa `onDeferPending`** (khi bấm nút *"Tạm gác lại ▾"* trên `EventModal`): gọi `controller.closeEventModal()` để đặt `eventModalOpen = false` và **giữ nguyên `autoOpenedPendingKey`** (không reset), tránh vòng lặp vừa đóng modal đã bị auto-open lại ngay do vẫn đang đứng cạnh NPC. Muốn mở lại sự kiện, người chơi bấm `E`, click NPC hoặc bấm nút trên bảng Theo dõi.
    - Khi `run.pending` được giải quyết (`choose()` xong) → controller tự đóng `eventModalOpen = false`; khi qua tháng mới (`completeMonth()`), `autoOpenedPendingKey` được reset về `null`.
- **Mũi tên chỉ hướng trên mép camera**:
  - Do camera hiển thị `480 × 270 px` (`30 × 16.875` tiles) trên map `60 × 44`, khi NPC giữ `run.pending` nằm ngoài viewport camera → vẽ **mũi tên chỉ hướng** (đỏ cho `MANDATORY`, vàng cho `HIGH`/`NORMAL`, kèm tên khu đích) ghim dọc mép khung nhìn.
- **Emote bubbles cho NPC idle (Phase 4B)**:
  - Các NPC đang ở trong vùng `VISIBLE`, không giữ `pending` và không đang đi bộ sẽ thỉnh thoảng bật bóng cảm xúc pixel nhỏ (`💤`, `💭`, `👀`) theo chu kỳ tất định/nhẹ, tự ẩn khi `prefers-reduced-motion`.

### 3.4. NPC Schedule 2 ca & Hoạt ảnh đi bộ mượt (Phase 3 → nâng cấp Phase 4A)
Chia chu kỳ 60 giây mỗi tháng thành 2 ca: **Ca sáng (`elapsedSec < 30`)** và **Ca chiều/tối (`elapsedSec >= 30`)**:
- `cellmate`: Ca sáng ở `COURTYARD (23, 20)`, Ca chiều/tối về `CELL_BLOCK (13, 21)`.
- `cellBoss`: Ca sáng ở `COURTYARD (33, 22)`, Ca chiều/tối chuyển ra góc khuất `INFIRMARY_ALLEY (46, 36)`.
- `guard`: Ca sáng ở `WARD_NORTH (10, 8)`, Ca chiều/tối ra cổng bắc `COURTYARD (29, 14)`.
- Khi biệt giam (`solitaryMonths > 0`), NPC đang giữ `run.pending` tạm đứng tại `SOLITARY_EVENT_STAND (10, 33)`.
- **Nâng cấp Phase 4A (sửa mục `d` & `j`)**:
  - Thay vì dịch chuyển tức thời tại đúng `elapsedSec === 30`, nội suy mượt vị trí NPC từ tọa độ ca sáng → tọa độ ca chiều trong **`NPC_SHIFT_WALK_SEC = 3.0s`** (`30s..33s`, dùng lerp thẳng theo tọa độ thực vì NPC là non-blocking, kèm nhún bước đi `walkBob` nếu không `reducedMotion`).
  - **Đồng bộ Minimap bắt buộc (sửa bug `d`)**: `PixelWorldController.tick()` phải theo dõi chuyển trạng thái ca (`elapsedSec >= 30`) và toàn bộ khoảng nội suy `30s..33s`; bất cứ khi nào có NPC đổi tọa độ (kể cả khi người chơi đang đứng yên làm hoạt động), bắt buộc đặt **`this.minimapDirty = true`** để chấm `!`/`?` trên Minimap và mũi tên mép camera luôn bám chính xác vị trí hiện tại của NPC.

---

## 4. Cơ chế Thời gian 1 Tháng = 60 Giây, Hoạt động & Chống Soft-Lock

### 4.1. Đồng bộ quyền điều khiển đồng hồ với `gameSession`
- **Tắt đồng hồ Cổ điển bằng `clockOwner`**:
  - `gameSession` có trường `clockOwner: 'classic' | 'pixel2d'` (mặc định `'classic'`, không lưu vào save) và action `setClockOwner()`.
  - `useSessionClock.ts` chỉ chạy `setInterval` khi `state.status === 'running' && state.clockOwner === 'classic'` (re-schedule khi `clockOwner` đổi).
  - `PixelWorldScreen` gọi `setClockOwner('pixel2d')` khi mount (đặt `status = 'paused'` nếu đang `'running'`) và `setClockOwner('classic')` khi unmount.
  - **Lưu ý khi reload trang (đã xác minh mục `k`)**: `loadSession()` luôn khởi tạo `status = initial.run ? 'paused' : 'ready'` (`status` không bao giờ được lưu vào `localStorage`), nên không xảy ra tick thừa của đồng hồ Cổ điển giữa lúc tải trang và lúc `PixelWorldScreen` mount.
  - **Phạm vi chặn trong `session.ts` (làm rõ mục `b`)**: khi `clockOwner === 'pixel2d'`, chỉ chặn **phần tự chuyển `status` sang `'running'` (resume đồng hồ Cổ điển)** và chặn `advanceMonth()`; các hành động `choose()`, `submitReflection()` và `dismissOutcome()` **vẫn chạy đầy đủ logic nghiệp vụ** (chốt lựa chọn, lưu reflection, xóa `lastOutcome` để đóng modal kết quả).
- **Prop tùy chọn tương thích ngược cho UI dùng chung**:
  - `EventModal`: `pendingOpen?: boolean` (mặc định `true`) và `onDeferPending?: () => void`; `lastOutcome` vẫn hiện ngay lập tức.
  - `CanteenActions`: thêm 3 prop tùy chọn `initialTab?: PurchaseCategory`, `onlyAction?: Purchase` và `allowedCategories?: PurchaseCategory[]` (chế độ Cổ điển gọi không prop giữ nguyên 100%). Trong chế độ 2D, `HudSnapshot.canteenCategories` tách rõ theo khu:
    - Mở tại `CANTEEN` / `canteen_staff`: `allowedCategories = ['canteen']`, tiêu đề **`Căng-tin`**, chỉ hiện tab `Căng-tin` và giữ mục **`Tự động chi`**.
    - Mở tại `INFIRMARY_ALLEY` / `cellBoss` (nút thống nhất nhãn **`Bạn tù & Chợ đen`**): `allowedCategories = ['inmate', 'black_market']`, tiêu đề **`Bạn tù & Chợ đen`**, ẩn mục `Tự động chi`; nếu `!p.flags.hasInmateContact`, tab **`Bạn tù`** vẫn hiển thị ở trạng thái `disabled` kèm tooltip `"Mở khóa khi Uy tín ≥ 45 hoặc có nhãn Bạn tù tin cậy"` và tự chọn tab **`Chợ đen`**.
    - Mở từ nút **Gọi luật sư** trong biệt giam (`onlyAction = 'lawyer'`): ẩn tab và ẩn mục `Tự động chi`, tiêu đề hiện tên món.
- **Action qua tháng riêng cho 2D (`stepMonth`) — xác minh Solitary stance (mục `a`)**:
  ```ts
  stepMonth(stance: Stance) {
    update(r => {
      if (r.ending || r.pending || r.pendingReflection) return false
      if (r.player.flags.solitaryMonths === 0) r.currentStance = stance
      advance(r)
    }, 'pause')
  }
  ```
  - **Đã xác minh trên engine thật (`rules.ts` & `simulation.ts`)**: khi `a.flags.solitaryMonths > 0`, `prisonMonth()` đi nhánh `if (confined)` (trừ `solitaryMonths`, `-4 sanity`, `-2 health`) và **bỏ qua hoàn toàn `applyStance(a, stance)`**; `applyMonthlyEvents()` cũng truyền `undefined` thay cho `stance`. Do đó giữ nguyên `r.currentStance` trong thời gian biệt giam **không gây lỗi hưởng stance cũ**, đồng thời khớp 100% hành vi chế độ Cổ điển (tự khôi phục stance cũ sau khi mãn hạn biệt giam).

### 4.2. Điều kiện chạy & đóng băng đồng hồ `60s/tháng` và 4 Hoạt động tương tác

> **Ghi chú:** Mục này mô tả baseline Phase 5 (đã triển khai); **Phase 6** (Mục 9 — 6.1–6.5) nâng cấp thêm vùng `PERFECT`, biến thể, combo và lớp Juice trên đúng 4 hoạt động này (không thêm hoạt động phụ mới).

- **Quỹ thời gian mỗi tháng**: `MONTH_DURATION_SEC = 60`.
- **Trạng thái hiện tại (Phases 1–3 — đã triển khai)**: đồng hồ đang đóng băng (`0x`) khi đi bộ tự do và chỉ chạy khi bật `activeActivity` tại khu (`1x` / `4x` / `Tua hết tháng`).
- **Nâng cấp Phase 5 (đã chốt ở v2.4) — Thời gian tự trôi `1x` + 4 Hoạt động tương tác ngắn**:
  - **Tự trôi mặc định (`1x`) & Quy tắc tính `stanceSec` (Phương án C)**:
    - Khi đi bộ khám phá, mở sương mù hay đứng ngắm map, đồng hồ **vẫn tự trôi ở tốc độ `1x` (`60 giây thực = 1 tháng`)**.
    - **Thời gian tự trôi `1x` chỉ cộng vào `elapsedSec`, KHÔNG cộng vào `stanceSec` nào.** Stance chính của tháng chỉ đến từ 4 hoạt động tương tác (và nút `Qua tháng` fallback). Nếu cả tháng người chơi không làm hoạt động nào (`stanceSec` toàn `0`), cuối tháng tự fallback về **`LAY_LOW`** ("không chủ động làm gì", không kế thừa `currentStance` tháng trước).
  - **Thanh điều khiển tốc độ trên Topbar**: **`Pause (0x)`**, **`1x`**, **`2x`**, **`4x`**, và **`Qua tháng / Tua hết tháng`**.
  - **Chỉ tự đóng băng (`0x`)** khi xảy ra một trong các điều kiện:
    - Người chơi đang bật `Pause` thủ công (`isPaused === true`).
    - Đang mở `EventModal`, `ReflectionModal` (`pendingReflection`), modal kết quả (`lastOutcome`), `DialogueBubble`, `CanteenActions`, `FullMapModal`, hoặc `ActivityOverlay`.
    - Tab bị ẩn (`document.hidden === true`).
  - **Modal stacking, tương tác với `Pause` / Topbar & State machine phím `Space`**:
    - `ActivityOverlay` **chỉ mở được khi không có modal/overlay nào khác đang mở** (`!eventModalOpen && !pendingReflection && !lastOutcome && !canteenOpen && !dialogueOpen && !fullMapOpen`).
    - `ActivityOverlay` **mở được khi đang `Pause`** (`Pause` chỉ dừng đồng hồ tự trôi `1x`, không chặn làm hoạt động tương tác).
    - Khi `ActivityOverlay` đang mở → **disable** các nút `Qua tháng`, `Pause`, `1x / 2x / 4x` trên Topbar (tránh conflict state) và **queue toast** phát sinh trong lúc overlay mở (hiển thị ngay sau khi overlay đóng).
    - Phím `Esc` khi đang mở `ActivityOverlay` chỉ đóng/hủy overlay đó (không ảnh hưởng modal khác vì không có modal nào khác mở cùng lúc).
    - **Phím `Space` & điều hướng trong overlay**:
      - Không có overlay nào mở + đứng trong khu hợp lệ → mở `ActivityOverlay` cho khu đó.
      - Đang mở `ActivityOverlay` → `Space` kích hoạt thao tác chính / nút đang highlight (mặc định là nút đầu tiên); trong overlay nhiều lựa chọn (`LAY_LOW`, `TRAIN_STUDY`, `SOCIALIZE`), dùng `Tab` / `←→` để đổi highlight, hoặc click/chạm trực tiếp không cần highlight.
      - Sau khi áp dụng `+20s` (kể cả `Chợp mắt` / `Viết đơn` instant), `ActivityOverlay` **đóng ngay** (hiệu ứng tối dịu `0.5s` chạy trên canvas nếu còn trong tháng, hoặc đóng ngay khi `tryStepMonth()` chuyển tháng); muốn làm lượt tiếp, bấm `Space` mở lại.
  - **4 Hoạt động tương tác ngắn tại khu (thay cho "bấm Space đứng im")**:
    Mỗi lượt hoạt động tốn **~5–8 giây tương tác trực tiếp** và khi hoàn thành sẽ gọi `advanceClock(20)` (cộng `+20s` vào `elapsedSec`, kẹp `59.9s` nếu còn `run.pending`), cộng `+20s` vào `stanceSec[stance]`, cập nhật **`lastStance = stance`**, rồi gọi **`tryStepMonth()`**:
    1. **`WORKSHOP` — `HARD_LABOR` (Canh nhịp máy may / đan mây tre)**:
       - Hiện thanh **Timing Bar** nhỏ phía trên nhân vật / bottom bar; vạch chạy qua lại (~1.6s/chu kỳ) **dùng `dt` đã clamp `<= 0.05s` từ `requestAnimationFrame`** (không dùng `performance.now()` để tránh nhảy vạch khi ẩn tab), mục tiêu hoàn thành **3 nhịp**.
       - Bấm `Space` / chạm đúng vùng xanh → hoàn tất nhanh 1 kiện hàng (`+20s` vào `HARD_LABOR`, âm máy may nhẹ — tuân theo nút Mute chung); bấm lệch nhịp chỉ làm thanh chạy thêm ~0.8s, **không phạt chỉ số**.
       - **Timeout mềm `15s`**: nếu sau `15s` (tính bằng `dt`) chưa đủ 3 nhịp → tự động hoàn thành lượt với `+20s` kèm nhãn *"Hoàn thành tự động do hết giờ"* (tránh kẹt vô hạn).
       - Khi `prefers-reduced-motion`: tự động đổi sang **3 nút bấm tuần tự không giới hạn thời gian** (không con trỏ chạy nhanh, không ép giờ).
    2. **`LIBRARY` — `TRAIN_STUDY` (Ghép 3 cặp từ khóa ↔ định nghĩa từ `facts.json` — Phương án B)**:
       - Pool tối thiểu **`QUIZ_POOL_MIN = 12` cặp** `(từ khóa ↔ mô tả ngắn)` trích từ `facts.json` (kèm bảng ánh xạ/fallback tĩnh trong `activities.ts`, 100% FE-only, không sửa `facts.json` của BE). Mỗi lượt rút tất định 3 cặp theo `hash(run.seed, run.currentMonth, attemptIndex)` để không bị lặp nhàm chán.
       - Người chơi chọn ghép đúng 3 cặp (~5–8s, ghép sai chỉ nháy nhẹ cho chọn lại, không phạt chỉ số; **không có timeout**, người chơi có thể bấm `Esc` để hủy lượt mà không cộng `+20s`) → hoàn thành bài học, cộng **`+20s`** vào `TRAIN_STUDY`.
    3. **`COURTYARD` / `CELL_BLOCK` — `SOCIALIZE` (Giao du theo chủ đề)**:
       - Chọn nhanh **1 trong 3 chủ đề nói chuyện** (*Hỏi thăm gia đình*, *Nghe tin khu giam*, *Bàn chuyện sinh hoạt*) với `cellmate` (`CELL_BLOCK`) hoặc `cellBoss` (`COURTYARD`).
       - Bộ **18 câu thoại phản hồi tĩnh** (`3 chủ đề × 3 ngưỡng relationships × 2 NPC`, đặt trong `activities.ts`) đổi sắc thái theo `relationships` (`>= 2` / `-1..1` / `<= -2`), không tự cộng/trừ `relationships` ngoài engine → cộng **`+20s`** vào `SOCIALIZE`.
    4. **`CELL_BLOCK` (giường) / `SOLITARY` — `LAY_LOW` (Nghỉ ngơi / Chợp mắt / Viết đơn)**:
       - Không ép minigame khi muốn nghỉ. Hiện 2 lựa chọn nhanh:
         - **`Chợp mắt (+20s)`** *(instant)*: bấm là cộng ngay `+20s` vào `LAY_LOW`, đặt `lastStance = 'LAY_LOW'`, đóng overlay ngay kèm hiệu ứng tối dịu `0.5s` trên canvas, rồi gọi `tryStepMonth()`.
         - **`Ngủ tới hết tháng`** *(nhãn trung thực, không gắn `(LAY_LOW)` để tránh hiểu nhầm khi đã có stance khác nhiều giây hơn)*: gọi animation tua `0.6s` với `forcedStance = 'LAY_LOW'` (điền phần giây còn lại vào `stanceSec.LAY_LOW` và đặt `lastStance = 'LAY_LOW'`, sau đó `tryStepMonth()` vẫn tính `dominantStance` bình thường từ `stanceSec`; tự chặn nếu còn `run.pending`).
       - Trong `SOLITARY`, nhãn đổi thành **"Viết đơn khiếu nại (+20s)"** *(instant, cộng `+20s` vào `LAY_LOW`, đặt `lastStance = 'LAY_LOW'`, đóng overlay ngay)* và **"Chờ hết tháng"** *(tương tự `Ngủ tới hết tháng`, kèm nút **Gọi luật sư**)*.
  - **Luồng hủy & tương thích**:
    - Bấm `Esc` hoặc di chuyển `WASD`/click ra ngoài sẽ hủy lượt hoạt động đang làm dở (không cộng `+20s`).
    - Trong `CELL_BLOCK` vẫn hiển thị rõ cả 2 nút **`LAY_LOW`** và **`SOCIALIZE`** (phím `Space` kích hoạt nút đang highlight: `LAY_LOW` trong bán kính `2.5 tile` quanh giường, còn lại `SOCIALIZE`).
    - Nút **`Qua tháng`** và tốc độ **`4x`** vẫn luôn sẵn sàng cho người chơi muốn lướt nhanh mà không cần lặp lại minigame.

### 4.3. Nút "Tua hết tháng" / "Qua tháng" & Nhắc nhở
- **Khi `run.pending !== null || run.pendingReflection !== null || lastOutcome !== null || run.ending !== null || isAdvancing || elapsedSec >= 60 || activityOverlayOpen`**:
  - Nút **"Tua hết tháng / Qua tháng"** bị **disable** (khi `isAdvancing || elapsedSec >= 60` hiện spinner nhỏ; khi có `pending` hiện nhãn *"Xử lý sự kiện hiện tại trước khi qua tháng"*).
  - Mọi phép cộng `elapsedSec` (tự trôi `1x/2x/4x`, animation tua `0.6s`, hoặc `+20s` từ hoạt động) đều đi qua hàm chung `advanceClock(delta)` — nếu phát sinh trạng thái chặn thì kẹp `elapsedSec = Math.min(elapsedSec, 59.9)`, hủy tua, hiện cảnh báo trỏ tới NPC giữ sự kiện.
- **Khi không có trạng thái chặn (`run.pending === null`)**:
  - Xác định `targetStance` cho nút **"Qua tháng"** trên Topbar giống hệt công thức `dominantStance`: lấy stance đang có `stanceSec` lớn nhất (nếu bằng nhau lấy `lastStance`; nếu tất cả bằng `0` → dùng **`LAY_LOW`**; trong biệt giam luôn là `LAY_LOW`). *(Riêng nút `Ngủ tới hết tháng` / `Chờ hết tháng` trong `ActivityOverlay` truyền `forcedStance = 'LAY_LOW'` để điền giây còn lại vào `LAY_LOW`.)*
  - Bấm **"Qua tháng"** sẽ chạy animation tua **cố định `0.6s` thời gian thực (không nhân theo `speedMultiplier`)** để lấp `(60 - elapsedSec)` vào `stanceSec[targetStance]`, cập nhật `lastStance = targetStance`, rồi gọi `tryStepMonth()`.
  - Nhãn nút ghi rõ **"Qua tháng (`<tên stance>`)"** để người chơi luôn biết stance nào sẽ được tính.
- **Nhắc nhở Idle**:
  - **Phase 5 thay thế hoàn toàn idle reminder 15s cũ** (do đồng hồ đã tự trôi `1x`, không còn trạng thái "đứng yên vô hạn" như Phases 1–3): chỉ phát nhịp nhắc nhẹ khi đồng hồ bị kẹt ở `59.9s` do còn `run.pending`, hoặc khi người chơi bật `Pause` thủ công quá `20s` (tắt hiệu ứng nếu `prefers-reduced-motion`).

### 4.4. Kiến trúc `advanceClock()` + `tryStepMonth()` & Quy trình chốt tháng
- **Tách rạch ròi 2 hàm trong `PixelWorldController`**:
  - `advanceClock(deltaSec: number)`: **chỉ** cộng `deltaSec` vào `elapsedSec` và kẹp `Math.min(elapsedSec, 59.9)` nếu có trạng thái chặn (`run.pending || run.pendingReflection || lastOutcome || run.ending`). **Không** tự gọi `stepMonth()`.
  - `tryStepMonth(source?: 'tick' | 'activity' | 'skip')` *(public, idempotent nhờ cờ `isAdvancing`)*: **không kiểm tra `isPaused`** (vì `Pause` chỉ dừng auto-flow, không dừng activity hay chốt tháng) — chỉ kiểm tra `elapsedSec >= 60` và không có trạng thái chặn rồi chạy quy trình chốt tháng. Được gọi từ đúng 3 chỗ: **(1)** cuối `controller.tick()` (`'tick'`), **(2)** ngay sau khi hoàn thành 1 hoạt động tương tác (`'activity'`), và **(3)** khi kết thúc animation tua `0.6s` (`'skip'`).
- **Quy trình bên trong `tryStepMonth(source)`**:
  1. Kiểm tra `elapsedSec >= 60` và đọc lại `const latestRun = gameSession.getState().run` (tuyệt đối không dùng snapshot cũ).
  2. Nếu `!latestRun || latestRun.ending || latestRun.pending || latestRun.pendingReflection || gameSession.getState().lastOutcome` → kẹp `elapsedSec = 59.9`, dừng `activeActivity`/tua, phát tín hiệu nhắc lên HUD và **return**.
  3. Chống gọi trùng giữa các frame: nếu `this.isAdvancing === true` → **return**.
  4. Bọc `try { this.isAdvancing = true; ... } finally { this.isAdvancing = false }`:
     - Ghi nhận `const wasPaused = this.isPaused`.
     - Tính `dominantStance` = stance có `stanceSec` lớn nhất; bằng nhau lấy **`lastStance`** (field `lastStance: Stance | null` lưu trong controller, cập nhật mỗi khi hoàn thành hoạt động hoặc bấm "Qua tháng"); **nếu tất cả `stanceSec` bằng `0` → lấy `'LAY_LOW'`** (tháng không chủ động làm hoạt động).
     - Gọi `gameSession.stepMonth(dominantStance)`.
     - Đọc lại `const nextRun = gameSession.getState().run` mới nhất ngay sau `stepMonth()`.
     - Reset `elapsedSec = 0`, `stanceSec = { HARD_LABOR: 0, TRAIN_STUDY: 0, SOCIALIZE: 0, LAY_LOW: 0 }`, `activeActivity = null`, `lastStance = null`, `isPaused = false`, `autoOpenedPendingKey = null`, `collectedSpotIds = []`.
     - Nếu `wasPaused && source !== 'skip'` → bắn toast *"Tháng mới — đồng hồ chạy 1x"* (không bắn toast nếu người chơi chủ động bấm `Qua tháng`).
     - Nếu `nextRun.pauseReason` khác rỗng → hiện toast trên HUD.
     - **Kiểm tra `RELEASED` trước khi sinh `Discovery Spots`**: nếu `nextRun.player.status === 'RELEASED'` → lưu `world2d`, gọi `setClockOwner('classic')`, báo `exitToClassic = true` và **bỏ qua** bước sinh spots mới.
     - Nếu vẫn `IN_PRISON`: sinh lại 2–3 `Discovery Spots` (gồm 1–2 vật phẩm ẩn hành lang biên + 1 điểm thường) theo **`nextRun.currentMonth`** (Phase 5 + Map v2) và kiểm tra thay đổi biệt giam (`solitaryMonths`) theo quy tắc Mục 4.5.
- **Vignette / Camera Pulse `MANDATORY` (mọi nguồn)**: kích hoạt khi `prevPendingPriority !== 'MANDATORY' && nextPendingPriority === 'MANDATORY'` (theo dõi trong subscription `gameSession` / `controller.tick()` để bắt đủ mọi nguồn: `stepMonth`, `choose`, `submitReflection`, không chỉ riêng `stepMonth`; tắt nếu `prefers-reduced-motion`).

### 4.5. Quy tắc Biệt giam (`SOLITARY`) — Chống Soft-Lock & Teleport an toàn
- **Điều kiện teleport vào `SOLITARY`**:
  - Chỉ thực hiện khi `solitaryMonths` tăng từ `0` lên `> 0` **và không có modal nào đang mở** (nếu đang mở `EventModal`/`lastOutcome`, đặt cờ `pendingSolitaryTeleport = true` và thực hiện ngay khi modal đóng).
  - Thứ tự dọn state trước khi đặt tọa độ vào ô spawn `SOLITARY`:
    1. Hủy `path = []`, hủy `fastForwarding = false`.
    2. Dừng `activeActivity = null`.
    3. Đóng `DialogueBubble` / `CanteenActions`.
    4. Khóa ô cửa `SOLITARY` (`tile = 2`), dịch chuyển nhân vật vào ô spawn trong `SOLITARY`, cập nhật `fogOfWar` + `minimapDirty = true`.
- **Hành động khả dụng trong `SOLITARY`**:
  - Hoạt động **`LAY_LOW`** ("Viết đơn khiếu nại / Giữ bình tĩnh") + nút **Qua tháng** để chạy hết các tháng biệt giam (các stance khác bị khóa).
  - Nút **"Gọi luật sư"** ngay trên HUD/thanh hành động → mở `CanteenActions` lọc mục `lawyer` (khớp luật `purchaseAllowed()` trong `rules.ts`: khi `solitaryMonths > 0` chỉ cho phép `lawyer`; hiện lý do rõ nếu thiếu tiền hoặc đã đạt trần `lawyerBonus >= 0.15` / `totalReductionsCount >= 2`).
  - **Nếu có `run.pending` trong lúc biệt giam**: NPC giữ sự kiện (hoặc quản giáo truyền lời) xuất hiện ngay sát cửa phòng biệt giam + nút **"Nghe gọi sự kiện"** trên HUD mở thẳng `EventModal` → tuyệt đối không kẹt ở `59.9s`.
- **Hết biệt giam (`solitaryMonths` về `0`)**: mở khóa cửa `SOLITARY`, cho phép đi ra bình thường.

---

## 5. Di chuyển, Va chạm, A\* & Fast Travel

### 5.1. Lưới va chạm & Quy tắc va chạm NPC
- `collisionGrid: Uint8Array` kích thước `60 × 44` (`2640` ô): `0` = đi được, `1` = tường/vật cản, `2` = cửa biệt giam (chặn khi `solitaryMonths > 0`, đi qua khi `solitaryMonths === 0`).
- **Quyết định va chạm NPC**: NPC là **non-blocking (đi xuyên qua được)** cho cả WASD và A\*. Không cần A\* động, tránh kẹt tại cửa rộng 2 ô khi NPC di chuyển theo lịch; vẫn giữ Y-sort để tạo chiều sâu thị giác.

### 5.2. Điều khiển phím (`WASD` / Mũi tên)
- Nhấn bất kỳ phím hướng nào → hủy ngay `path` A\* và dừng `activeActivity`.
- Di chuyển theo vector chuẩn hóa với **axis-separated collision** (kiểm tra trượt trục X trước, trục Y sau bằng bounding box nhỏ quanh chân nhân vật để trượt mượt dọc tường, không dính góc).

### 5.3. Click-to-Walk A\* 8 hướng
- Click vào map chính hoặc Minimap `180×132` → quy đổi sang ô `(tx, ty)` → chạy **A\* 8 hướng** có **no corner-cutting** (chỉ đi chéo `(dx, dy)` khi cả `(x+dx, y)` và `(x, y+dy)` đều đi được).
- Giữ chuột kéo liên tục: throttle tính lại A\* mỗi `120ms`.
- Click trực tiếp vào NPC (hoặc đồ vật tương tác ở Phase 4A): tìm ô đi được gần nhất sát cạnh mục tiêu (`distance <= 1.5`) → chạy tới → mở `EventModal` / `CanteenActions` / `DialogueBubble` / `InstructionModal`.
- **Re-path khi sương mù lộ tường (chống vòng lặp vô hạn)**:
  - A\* coi ô `UNEXPLORED` là đi được. Khi nhân vật tiến tới làm tan sương mà ô tiếp theo trong `path` lộ ra là tường (`1`) hoặc cửa khóa (`2`) → tính lại A\*.
  - Giới hạn an toàn: tối đa **`MAX_REPATHS_PER_GOAL = 3`** lần cho cùng một đích và cooldown tối thiểu **`250ms`** giữa 2 lần re-path. Nếu vượt ngưỡng hoặc không tìm được đường → dừng nhân vật, xóa `path`, hiện thông báo nhẹ *"Đường bị chặn"*.

### 5.4. Fast Travel giữa các khu đã khám phá & UX Desktop / Mobile (làm rõ mục `g`)
- Mỗi zone có 1 **ô neo (`anchorTile`)** cố định trong `mapVn.ts`.
- Zone được coi là **đã mở khóa Fast Travel** khi ô neo của zone đã có bit `EXPLORED` trong `fogOfWar` (suy ra trực tiếp từ `exploredMaskB64`, **không cần thêm field mới vào save**).
- **Tách rạch ròi thao tác để tránh bấm nhầm trên màn nhỏ**:
  - **Minimap `180×132` chỉ dùng cho click-to-walk** (không đặt 9 nhãn zone đè lên minimap vì mỗi ô dưới ngưỡng cảm ứng `44px`).
  - **Desktop (`>= 60rem`)**: lưới 3×3 nút Fast Travel trong tab **`Khu vực`** bên thanh phải (và có thể bấm trực tiếp trên **Full Map Overlay** phím `M` ở Phase 4B).
  - **Mobile (`< 60rem`, Phase 4A)**: thêm nút **"Di chuyển nhanh"** ngay trên thanh điều khiển mở **bottom sheet** liệt kê dọc 9 zone (mỗi nút cao tối thiểu `2.75rem` / `44px`, hiển thị rõ trạng thái Đã mở / Chưa khám phá).
- **Bị khóa** khi `solitaryMonths > 0` (đang biệt giam), khi đang mở modal, hoặc khi zone chưa từng khám phá.

---

## 6. Kiến trúc Đồ họa 2D, Âm thanh, Hiệu năng & Trợ năng

- **Không cài thêm thư viện ngoài**: `<canvas>` 2D thuần + Web Audio API thuần + TypeScript, lazy-load toàn bộ.
- **Độ phân giải logic, tỉ lệ pixel & lớp chữ HiDPI (v2.7)**:
  - Buffer cảnh pixel art (`sceneBuffer`) có độ phân giải logic **`480 × 270 px`** (đúng tỉ lệ **`16:9`**, tương ứng **`30 × 16.875` tiles** ở `16 px/tile` — hàng tile thứ 17 ở mép dưới hiển thị 14px khi ở sát biên; camera clamp tính chính xác theo pixel `camX ∈ [0, 960 - 480 = 480]`, `camY ∈ [0, MAP_HEIGHT * 16 - 270 = 434]` để không bao giờ lộ khoảng trống hoặc cắt lệch NPC).
  - `<canvas>` hiển thị tự đồng bộ backing store theo kích thước thực × `min(devicePixelRatio, 3)`: trước hết phóng `sceneBuffer` lên toàn `<canvas>` với `imageSmoothingEnabled = false` (giữ pixel art sắc nét 100%), sau đó bật `imageSmoothingEnabled = true` để vẽ toàn bộ chữ ở độ phân giải gốc bằng font `system-ui` (tên khu vực trên sàn vẫn ẩn ở `UNEXPLORED` và làm mờ ở `EXPLORED`, dấu `!`/`?`, emote NPC, mũi tên & nhãn khu vực ngoài khung tự đo chiều rộng chữ). CSS `.pw-canvas` bỏ `image-rendering: pixelated` để chữ gốc không bị răng cưa (minimap & full map vẫn giữ `image-rendering: pixelated`).
  - **Desktop (`>= 60rem`)**: `.pw-screen` khớp gọn `height: 100dvh; max-height: 100dvh; overflow: hidden` (lưới 3 hàng `auto / minmax(0, 1fr) / auto`). `.pw-canvas-wrap` dùng CSS `container-type: size`, `.pw-canvas` đặt `width: min(100cqw, calc(100cqh * 16 / 9)); height: min(100cqh, calc(100cqw * 9 / 16))` để vừa khít mọi tỉ lệ cửa sổ trình duyệt và giữ ánh xạ chuột → ô tile chính xác `1:1`.
  - **Thanh đáy `.pw-bottom-bar` cố định chiều cao (v2.7)**: trên desktop cố định `height: calc(3.25rem + env(safe-area-inset-bottom))`, `flex-wrap: nowrap`, `.pw-activity-group` cuộn ngang ẩn thanh cuộn và `.pw-activity-btn` / `.pw-hint` giữ `white-space: nowrap` để khung hình 2D không đổi kích thước khi đi qua khu không có lựa chọn (`VISITATION`, `WARD_NORTH`) hay có nhiều nút; trên mobile (`< 60rem`) trả về `height: auto; min-height: calc(3.75rem + env(safe-area-inset-bottom)); flex-wrap: wrap` để nút cảm ứng `>= 2.75rem` không bị cắt.
  - **Chặn chuột phải riêng trong khung hình game (v2.7)**: `.pw-canvas-wrap` gắn `onContextMenu={e => e.preventDefault()}` và `onPointerDown` trên `<canvas>` bỏ qua nút không phải chuột trái (`if (e.button !== 0) return`), trong khi chuột phải bên ngoài khung game (topbar, sidebar, thanh đáy, modal) vẫn hoạt động bình thường.
  - **Mobile (`< 60rem`)**: cuộn dọc tự nhiên, nút bấm cảm ứng cao tối thiểu `2.75rem`.
- **Bố cục Topbar, Sân khấu & Thanh bên phải**:
  - **Topbar**: nút `‹ Trang chủ`, badge `2D Pixel · VN (Beta)`, nhãn `Tháng X · Còn Y/Z th`, đồng hồ `elapsedSec/60s` + progress bar + `Pause / 1× / 2× / 4×` (Phase 5 thêm `Pause` & `2×`) + nút `Tua hết tháng / Qua tháng`, nút **Bật/Tắt âm thanh** (Phase 4A), nút **`M` Bản đồ lớn** (Phase 4B), `Sang Cổ điển`, `? Hướng dẫn`, `A+`, `◐`.
  - **Stage**: lưới 2 cột `minmax(0, 1fr) 20.5rem` trên desktop (`>= 60rem`), khóa `100dvh`; trong `.pw-canvas-wrap` có overlay `.pw-tracker` (góc trên trái) và `.pw-toast` (đáy giữa).
  - **Thanh bên phải (`20.5rem`, cuộn nội bộ)**: trên cùng là **Minimap `180×132`** + tên khu hiện tại, bên dưới gồm 3 tab:
    - **`Chỉ số`**: 5 thanh chỉ số (`health`, `sanity`, `rehab`, `respect`, `funds`), cảnh báo áp lực (`pressureWarnings`), hồ sơ tóm tắt, quan hệ 3 NPC (`relationshipStatus`), và dải **Huy hiệu 2D** gọn (Phase 4B).
    - **`Nhật ký (N)`**: gộp `eventLog` + `microEventLog` mới nhất lên đầu + form ghi chú nhanh + nút bật/tắt dữ liệu thực tế.
    - **`Khu vực`**: lưới 3×3 gồm 9 nút Fast Travel + tái dùng `<ParallelSidebarList />` (bấm mở modal `<ParallelComparison />`).
- **Tương thích trình duyệt (`OffscreenCanvas` fallback)**: tạo buffer bản đồ tĩnh bằng helper `createBufferCanvas(w, h)` — dùng `OffscreenCanvas` nếu hỗ trợ, fallback sang `document.createElement('canvas')` (an toàn cho Safari < 16.4).
- **Pipeline vẽ 4 lớp + Hiệu ứng không khí (Phase 4)**:
  1. **Static Map Buffer (`960 × 704`)**: vẽ 1 lần duy nhất lúc khởi tạo.
  2. **Dynamic Layer + Y-Sort**:
     - Bước 1 — **Lọc theo Fog (tách biệt khỏi Y-sort)**: chỉ giữ các NPC và `Discovery Spots` (Phase 5) có ô đứng thuộc trạng thái **`VISIBLE (2)`** và nằm trong viewport camera.
     - Bước 2 — **Y-Sort**: sắp xếp player + các NPC nhìn thấy + điểm sáng `Discovery Spots` theo `y` tăng dần rồi vẽ (kèm bong bóng `!`/`?`, emote bubble `💤/💭/👀` ở Phase 4B, thanh timing bar / tiến độ hoạt động trên đầu).
  3. **Atmosphere & Fog of War Overlay**:
     - **Day/night tint (Phase 4A)**: phủ lớp màu nhẹ theo `elapsedSec` (`0..20s`: sáng ấm `rgba(255, 226, 175, 0.06)`, `20..40s`: trung tính `0`, `40..60s`: chiều tối xanh dịu `rgba(20, 40, 80, 0.14)`).
     - **Weather visual (Phase 4B)**: xác định tất định bằng hash thuần JS (**FNV-1a / Mulberry32**, không dùng `Math.random()` hay `crypto.getRandomValues()`) theo `(run.seed, run.currentMonth)` gồm `CLEAR | RAIN | MIST`; chỉ vẽ hạt mưa/lớp sương nhẹ trong khu ngoài trời `COURTYARD` (tắt hạt động khi `prefers-reduced-motion`).
     - **Fog of War (vẽ trực tiếp theo ô camera)**: duyệt đúng các ô giao viewport (`minTx..maxTx`, `minTy..maxTy`) vẽ thẳng từ `fog: Uint8Array`.
     - **Mandatory Pending Vignette & Camera Pulse (Phase 4B)**: khi `run.pending` có `priority === 'MANDATORY'` vừa xuất hiện, vẽ viền vignette đỏ nhạt mờ dần trong `0.5s` kèm camera shake nhẹ `1–2px` (bỏ qua nếu `prefers-reduced-motion`).
  4. **Minimap Canvas (`180 × 132`, 3px/tile)**: **không dùng `setInterval` riêng**; vẽ trong `requestAnimationFrame` khi `minimapDirty === true` (throttle `200ms`). Đặt `minimapDirty = true` khi player di chuyển, đổi zone/fog, đổi `pending`, hoặc **NPC đổi ca / đang nội suy vị trí (sửa bug `d`)**.
- **Ambient Audio Procedural (Phase 4A — Web Audio API, 0 file asset)**:
  - Module `ambientAudio.ts` tạo tiếng nền procedural bằng `AudioContext` + `GainNode` crossfade `~0.8s` khi đổi zone (**debounce `500ms`** — chỉ crossfade khi nhân vật ở trong zone mới `> 0.5s` để tránh chuyển âm liên tục khi đi qua lại cửa):
    - `WORKSHOP`: nhịp lách cách máy khâu nhẹ tần số thấp.
    - `COURTYARD`: gió lọc bandpass + nền tạp âm xa cực nhẹ.
    - `SOLITARY`: nền trầm tĩnh + tiếng kim loại/còng thưa.
    - `CANTEEN`: tiếng bát đũa/ồn nhẹ lọc mềm.
    - Các khu còn lại: nền phòng kín rất nhỏ.
  - Chỉ khởi tạo/resume `AudioContext` sau tương tác đầu tiên của người chơi (`audio.unlock()` gắn `pointerdown`/`keydown` một lần sau reload, và `playFeedback()` gọi `applyTarget()` khi vừa tạo graph mới); **nút Mute/Unmute tắt toàn bộ âm thanh (cả ambient lẫn feedback minigame)** (lưu key `prison_sim_2d_audio_v1` trong `localStorage`, mặc định tắt hoặc âm lượng thấp không gây giật mình). Tự tạm dừng khi `document.hidden === true`; khi tab quay lại `visible`, chỉ gọi `ctx.resume()` nếu trình duyệt cho phép (bắt lỗi im lặng và chờ user gesture tiếp theo nếu bị chính sách autoplay chặn).
- **Tách game loop 60 FPS khỏi React & Tối ưu render**:
  - Toàn bộ trạng thái mượt nằm trong `PixelWorldController` (clamp `dt <= 0.05s`).
  - React HUD chỉ nhận `HudSnapshot` rời rạc khi có thay đổi thực sự; con trỏ `HARD_LABOR` cập nhật trực tiếp qua `rAF` cục bộ (`cursorRef` + `getTimingPos`) ở 60 FPS mà không re-render toàn trang.
  - `renderer.ts` cache kích thước `<canvas>` bằng `ResizeObserver` (+ `dispose()`) thay vì gọi `getBoundingClientRect()` mỗi frame; `PixelWorldPage.tsx` bọc `combinedLogs` bằng `useMemo` và chỉ truyền `renderState` cho `<FullMapModal>` khi `hud.fullMapOpen === true`.
- **Mobile & Trợ năng (Accessibility)**:
  - Mobile: chạm NPC/prop = tương tác, chạm map/minimap = click-to-walk, nút Fast Travel mở bottom sheet, nút cảm ứng >= `2.75rem`.
  - Modal ngoài (`InstructionModal`, `ParallelComparison`, `FastTravelSheet`) đồng bộ qua `controller.setExternalModalOpen(bool)` để đóng băng đồng hồ 60s và chặn phím tắt `WASD`/Arrows/`E`/`Space` phía sau backdrop.
  - Hotkey `Space` bỏ qua khi focus đang nằm trên `BUTTON` hoặc `A` để giữ chuẩn tương tác bàn phím (`Tab` + `Space`).
  - Canvas có `role="img"` và `aria-label`; HUD & mọi nút bấm được bằng bàn phím (`Tab`, `Enter`, `M` mở Full Map, `Esc` đóng modal).
  - Vùng `aria-live="polite"` thông báo tên khu vực mới, sự kiện mới và huy hiệu mới.
  - Tôn trọng `prefers-reduced-motion`: tắt nhấp nháy `!`/`?`, HUD idle pulse, vòng ping, emote động, hạt mưa động và vignette shake.

---

## 7. Lưu trữ dữ liệu (`localStorage` + Cloud Save `/api/saves/:id`)

Mở rộng nhẹ `Run` trong `src/entities/game-session/model/types.ts` và `runSchema` trong `src/entities/game-session/model/storage.ts` (**bắt buộc khai báo vào `runSchema` vì Zod mặc định strip key lạ**):

```ts
export interface World2DState {
  mapId: 'VN_PRISON_V1' | 'VN_PRISON_V2'
  tx: number
  ty: number
  elapsedSec: number
  stanceSec: Record<Stance, number>
  /** Bitset 60*44 = 2640 bits (little-endian/byte) -> 330 bytes -> 440 chars Base64 */
  exploredMaskB64: string
  /** [Phase 4A] Các zone đã hiển thị toast hướng dẫn lần đầu trong ván */
  seenZoneToasts?: ZoneId[]
  /** [Phase 5] ID các Discovery Spots đã nhặt trong tháng hiện tại (reset mỗi đầu tháng) */
  collectedSpotIds?: string[]
}
```

- **Migration save cũ (`VN_PRISON_V1 → VN_PRISON_V2`)**: save mới luôn ghi `mapId: 'VN_PRISON_V2'`. Khi `restoreFromRun()` gặp save cũ `'VN_PRISON_V1'` (hoặc `exploredMaskB64.length !== FOG_B64_LENGTH`), giữ nguyên `elapsedSec` và `stanceSec`, còn `(tx, ty)` reset về `PLAYER_SPAWN`/`SOLITARY_SPAWN`, tạo lại fog 440 ký tự và xóa `seenZoneToasts`/`collectedSpotIds`.

- **Dung lượng thêm**: `~0.6–0.8 KB` (an toàn dưới ngưỡng 58KB của `compactRemoteSave` và 64KB `MAX_SAVE_BYTES` của BE).
- **Cloud Save & `compactRemoteSave` headroom (sửa mục `f`)**:
  - `compactRemoteSave` mặc định giữ nguyên `world2d` khi nén `microEventLog` và `eventLog`.
  - **Fallback an toàn bắt buộc (Phase 4A)**: nếu sau khi đã nén hết `microEventLog` và cắt `eventLog` về 40 ghi chú mà kích thước vẫn vượt `58_000` bytes → tự động bỏ key tùy chọn `world2d` ở bản gửi lên cloud để đảm bảo không bao giờ hỏng cloud save (vẫn giữ nguyên lõi `Run`).
- **Dữ liệu thuần FE lưu riêng trong `localStorage` (không phình save BE)**:
  - `prison_sim_ui_mode_v1`: `'classic' | 'pixel2d'`.
  - `prison_sim_2d_audio_v1`: trạng thái bật/tắt ambient audio (`'0' | '1'`).
  - `prison_sim_2d_badges_v1` *(Phase 4B)*: danh sách huy hiệu 2D đã mở khóa (lưu bền `localStorage`-only, không sync chéo thiết bị). **Bộ đếm streak (`3 tháng liên tiếp HARD_LABOR`, `6 tháng không vi phạm`) tính trong 1 ván** — reset về `0` khi `abandonRun()` / bắt đầu ván mới hoặc khi 1 tháng bị đứt chuỗi (tất cả bọc `try/catch`).
- **Schema migration (`world2dSchema`)**: `world2dSchema` dùng `z.object(...)` (không `.strict()`), khai báo `seenZoneToasts` và `collectedSpotIds` là `.optional()` và chuẩn hóa về `[]` khi đọc save cũ để migration không lỗi.
- **Thời điểm lưu `world2d` vào `run` & `localStorage`**:
  - Đồng bộ ngay lập tức khi: **mở khóa zone mới**, **nhặt `Discovery Spot` (Phase 5)**, **chốt tháng**, **chuyển sang Cổ điển (`RELEASED`)**, hoặc sự kiện **`pagehide`**.
  - Khi chỉ di chuyển thường: debounce **`3000ms`** sau khi dừng di chuyển.

---

## 8. Cấu trúc thư mục triển khai & Ranh giới FSD (làm rõ mục `c`)

> **Quy ước cho `node --test`**: tất cả file trong `src/features/pixel-world/model/` (trừ `renderer.ts` và `ambientAudio.ts`) **không dùng DOM/Canvas/Web Audio**, import lẫn nhau kèm đuôi `.ts`, và import JSON bằng `with { type: 'json' }`.
>
> **Lưu ý ranh giới FSD & Lazy-load (mục `c` & điểm 16)**: Để tuân thủ FSD chuẩn trong `rule.md` (`pages/` > `widgets/` > `features/` > `entities/`), `GamePage.tsx` lazy-load **`PixelWorldPage.tsx`** qua `React.lazy(() => import('./PixelWorldPage'))`; bên trong `PixelWorldPage.tsx` import trực tiếp các module UI/controller từ `src/features/pixel-world` và lắp ghép các widget (`EventModal`, `ReflectionModal`, `ParallelComparison`, `SummaryCard`) nên giữ nguyên code-splitting mà `features/` không import ngược lên `widgets/`.

```text
src/
├── entities/game-session/
│   ├── index.ts                      # Re-export compactRemoteSave, ClockOwner, World2DState
│   ├── api/
│   │   └── gameApi.ts                # compactRemoteSave (+ fallback strip world2d khi > 58KB)
│   └── model/
│       ├── types.ts                  # World2DState optional trong Run (+ seenZoneToasts)
│       ├── spawn.ts                  # Option { forceCountry?: boolean }
│       ├── session.ts                # stepMonth(), clockOwner, setClockOwner(), syncWorld2D()
│       └── storage.ts                # world2dSchema optional trong runSchema
├── features/session-playback/
│   └── model/
│       └── useSessionClock.ts        # Chỉ tick khi status === 'running' && clockOwner === 'classic'
├── features/player-actions/
│   └── ui/
│       └── CanteenActions.tsx        # initialTab, onlyAction, allowedCategories (tách Căng-tin vs Bạn tù & Chợ đen)
├── features/pixel-world/             # Slice mới, lazy-load hoàn toàn
│   ├── index.ts                      # Barrel export
│   ├── model/
│   │   ├── mapVn.ts                  # Map 60x44, 8 nhà tách rời + sân chung len lỏi + mái nhà, cửa mở & cửa biệt giam, props tương tác
│   │   ├── collision.ts              # Axis-separated collision
│   │   ├── fogOfWar.ts               # Uint8Array(2640), R=6, Base64 bitset 440 chars thuần JS + fallback save cũ 288 chars
│   │   ├── pathfinding.ts            # A* 8 hướng no-corner-cutting + re-path giới hạn
│   │   ├── npcMapping.ts             # 10 NPC_OVERRIDES, resolveEventNpc 9 bậc, thoại, schedule + lerp
│   │   ├── atmosphere.ts             # [Phase 4] Day/night tint, weather tất định, local achievements
│   │   ├── ambientAudio.ts           # [Phase 4A] Web Audio procedural theo zone (crossfade + mute + unlock() sau reload)
│   │   ├── activities.ts             # [Phase 5–6] Logic 4 hoạt động (+15s..+30s), khóa Space khi miss, hồi tưởng VN
│   │   ├── activityCoordinator.ts    # [Phase 6 refactor] Điều phối 4 hoạt động (no-reroll Esc, NPC theo zone) & juice
│   │   ├── hudSnapshot.ts            # [Phase 6 refactor] Types HudSnapshot/RenderState, computeDominantStance & hudSnapshotKey
│   │   ├── discoverySpots.ts         # [Phase 5 + Map v2] Sinh tất định 2–3 điểm nhặt/tháng (gồm 1–2 vật phẩm ẩn hành lang biên) từ facts/micro_events
│   │   ├── controller.ts             # Vòng lặp 60s tự trôi, isAdvancing, externalModalOpen, migration V1→V2 (< 1.000 dòng)
│   │   └── renderer.ts               # sceneBuffer 480x270 + HiDPI text, ResizeObserver cache, fog trực tiếp, bubble fallback
│   └── ui/
│       ├── DialogueBubble.tsx        # Thoại NPC / prop flavor / discovery spot + nút Căng-tin / Bạn tù & Chợ đen
│       ├── ActivityOverlay.tsx       # [Phase 5–6] UI 4 hoạt động (rAF cursor 60 FPS, khóa Space khi missDelaySec > 0)
│       ├── FullMapModal.tsx          # [Phase 4B] Bản đồ tổng 60x44 (phím M) + Fast Travel
│       ├── FastTravelSheet.tsx       # [Phase 4A] Bottom sheet Fast Travel cho Mobile (< 60rem)
│       └── pixel-world.css           # container-type: size, fixed-height bottom bar, mobile/a11y
├── widgets/event-modal/
│   └── ui/
│       └── EventModal.tsx            # pendingOpen, onDeferPending
└── pages/game/ui/
    ├── EntryScreen.tsx               # Nút chọn Cổ điển / 2D Pixel (VN) + cổng 18+ đồng bộ nút Tiếp tục
    ├── SessionScreen.tsx             # Chế độ Cổ điển + nút Bản đồ 2D (bật khi ván VN đang IN_PRISON)
    ├── GamePage.tsx                  # Lazy PixelWorldPage, chuyển 2 chiều, instructionsOpen, guard onPopState
    ├── PixelWorldPage.tsx            # [Phase 4A refactor] Kết nối widgets đúng FSD, useMemo logs, lazy FullMap renderState
    ├── game.css                      # Style mode picker trên EntryScreen
    └── InstructionModal.tsx          # Hướng dẫn chế độ 2D Pixel (Map v2, Phase 6, chuyển 2 chiều)
```

---

## 9. Lộ trình Triển khai Chia 5 Phase

### Phase 1 — MVP có thể chơi trọn vẹn, đo retention & khóa chặt lõi *(Đã hoàn thành)*
- Nền tảng session/save (`stepMonth`, `clockOwner`, `forceCountry`, `world2dSchema`, thoát về Cổ điển khi `RELEASED`).
- Bản đồ lõi `48×36` *(đã nâng lên `60×44` ở Map v2)*, WASD + axis-separated collision, Fog of War 3 trạng thái + Base64 bitset (`288` chars cũ → `440` chars Map v2).
- Gameplay lõi 60s, `isAdvancing`, biệt giam an toàn (viết đơn + gọi luật sư + nghe gọi sự kiện), gắn đủ modal.

### Phase 2 — Đủ 9 Khu, 8 NPC, Toàn bộ Hoạt động, Minimap & A\* Click-to-Walk *(Đã hoàn thành)*
- Đủ 9 zone, 8 NPC + 2 NPC trang trí ở `VISITATION`, đủ 4 stance + Căng-tin/Chợ đen, bảng `resolveEventNpc()` 9 bậc.
- A\* 8 hướng (no corner-cutting, NPC non-blocking, re-path cap 3 lần / 250ms) + Minimap `144×108` *(đã nâng lên `180×132` ở Map v2)*.
- Pending auto-open `<= 1.8 tile`, mobile touch & a11y, cập nhật `InstructionModal.tsx`.

### Phase 3 — Bản đồ Sống động, Fast Travel & Polish cơ bản *(Đã hoàn thành)*
- NPC Schedule 2 ca (`0..30s` / `30..60s`), Fast Travel mở theo bit `EXPLORED`, mũi tên chỉ hướng mép camera, idle reminder 15s, hiệu ứng ping click.

### Phase 4 — Khắc phục điểm rà soát & Tăng độ hấp dẫn (100% FE-only, Effort thấp–trung bình) *(Đã hoàn thành)*

#### Phase 4A — Sửa lỗi rà soát & Nâng cấp Impact cao / Effort thấp
1. **Fix kỹ thuật (mục `d`, `f`, `g`, `c`)**:
   - Đánh dấu `minimapDirty = true` khi NPC đổi ca ở `30s` và xuyên suốt khoảng nội suy vị trí (sửa bug minimap stale khi player đứng yên).
   - Bổ sung fallback bỏ `world2d` trong `compactRemoteSave` nếu vẫn > `58_000` bytes sau khi cắt log.
   - Bổ sung **Fast Travel Bottom Sheet** trên mobile (`< 60rem`, nút cao >= `2.75rem`); giữ Minimap chỉ dùng cho click-to-walk.
   - Di chuyển container màn 2D lên `pages/game/ui/PixelWorldPage.tsx` (hoặc slot props từ `GamePage`) để sạch ranh giới FSD (`features/` không import `widgets/`).
2. **Nâng cấp trải nghiệm (5 mục Effort thấp, 100% FE-only)**:
   - **NPC walking animation giữa 2 ca** (`30s..33s`, lerp 3s + walk bob, ping & mũi tên bám tọa độ nội suy — xử lý luôn mục `j`).
   - **Day/night visual tint** theo `elapsedSec` (`0..20s` sáng ấm / `20..40s` trung tính / `40..60s` chiều tối).
   - **Ambient audio procedural (Web Audio API)** theo từng zone + crossfade + nút tắt/bật âm thanh.
   - **Interactive props**: Bảng tin `COURTYARD` mở `InstructionModal`, giường `CELL_BLOCK` và cửa sổ `SOLITARY` mở flavor text.
   - **First-entry zone toasts**: toast giải thích ngắn lần đầu vào từng zone (lưu `seenZoneToasts` trong `world2d`).

#### Phase 4B — Nâng cấp Impact trung bình / Effort trung bình (100% FE-only)
1. **Local achievements / badges** (`prison_sim_2d_badges_v1` trong `localStorage`): *"Vào đủ 9 khu"*, *"3 tháng liên tiếp HARD_LABOR"*, *"Nói chuyện đủ 10 NPC"*, *"6 tháng không vi phạm"* + toast + khu huy hiệu gọn trên sidebar.
2. **Emote bubbles cho NPC idle** (`💤`, `💭`, `👀` khi ở trong `VISIBLE`, tắt khi `prefers-reduced-motion`).
3. **Full map view (phím `M`)**: overlay toàn bản đồ `60×44` đã khám phá, highlight NPC đang giữ `pending` và hỗ trợ bấm Fast Travel trực tiếp.
4. **Weather visual (FE-only, tất định)**: nắng / mưa / sương sớm theo `(seed, currentMonth)`, chỉ vẽ tint + particle ở khu ngoài trời, không đụng engine.
5. **Camera pulse / vignette** (`0.5s`, rung nhẹ `1–2px`) khi `run.pending` có `priority === 'MANDATORY'` vừa xuất hiện (tắt khi `prefers-reduced-motion`).
6. Cập nhật đồng bộ `InstructionModal.tsx` (phím `M`, đồ vật tương tác, bật/tắt âm thanh).

### Phase 5 — Nâng cấp Gameplay Loop: Đồng hồ 60s tự trôi, 4 Hoạt động tương tác & Điểm nhặt thông tin *(Đã hoàn thành — 100% FE-only)*

#### Luồng hoạt động chi tiết trong 1 tháng (Phase 5)
1. **Đầu tháng (`elapsedSec = 0`, `isPaused = false`, `lastStance = null`)**:
   - Sinh tất định **2–3 `Discovery Spots` (gồm 1–2 vật phẩm ẩn hành lang biên + 1 điểm thường)** bằng FNV-1a/Mulberry32 theo `(run.seed, nextRun.currentMonth)` (loại trừ `SOLITARY` khi `solitaryMonths === 0`; khi biệt giam dùng 3 ô `(6, 34)`, `(14, 34)`, `(14, 37)`), reset `collectedSpotIds = []`.
   - Đồng hồ tự trôi ở tốc độ `1x` (chỉ gọi `advanceClock(dt * speed)`, không cộng `stanceSec`).
2. **Đi lại & Khám phá tự do (đồng hồ vẫn trôi `1x`)**:
   - Người chơi đi mở sương mù, gặp NPC đổi ca (`30s..33s`), nhìn thấy điểm sáng `Discovery Spots` trong vùng `VISIBLE (2)` → bấm `E`/chạm để đọc dữ kiện từ `facts.json` / `micro_events.json` (`item.text` tiếng Việt, bỏ qua `effects`) và lưu ngay `collectedSpotIds`.
   - Bấm `Pause` bất cứ lúc nào để dừng tự trôi; bấm `2x`/`4x` để tua nhanh.
3. **Làm hoạt động tương tác tại khu (`activities.ts` + `ActivityOverlay.tsx`)**:
   - Đứng trong khu hợp lệ (`WORKSHOP`, `LIBRARY`, `COURTYARD`, `CELL_BLOCK`, `SOLITARY`) và không có modal nào khác đang mở (cho phép mở ngay cả khi đang `Pause`) → bấm nút hoạt động / `Space` → mở `ActivityOverlay` (disable `Qua tháng`, `Pause`, `1x/2x/4x`, queue toast):
     - `WORKSHOP`: Timing bar 3 nhịp (chạy bằng `dt <= 0.05s`, timeout mềm `15s`; `prefers-reduced-motion` đổi sang 3 nút bấm tuần tự không ép giờ) → xong gọi `advanceClock(20)`, cộng `stanceSec.HARD_LABOR += 20`, `lastStance = 'HARD_LABOR'`, rồi gọi `tryStepMonth()`.
     - `LIBRARY`: Ghép 3 cặp từ khóa ↔ định nghĩa rút từ pool `>= 12` cặp của `facts.json` (không timeout, `Esc` hủy) → xong gọi `advanceClock(20)`, cộng `stanceSec.TRAIN_STUDY += 20`, `lastStance = 'TRAIN_STUDY'`, rồi gọi `tryStepMonth()`.
     - `COURTYARD`/`CELL_BLOCK`: Chọn 1/3 chủ đề bắt chuyện (`cellmate`/`cellBoss`, 18 câu thoại phản hồi tĩnh theo `relationships`) → xong gọi `advanceClock(20)`, cộng `stanceSec.SOCIALIZE += 20`, `lastStance = 'SOCIALIZE'`, rồi gọi `tryStepMonth()`.
     - `CELL_BLOCK` (giường)/`SOLITARY`: **Chợp mắt (+20s)** *(instant, đặt `lastStance = 'LAY_LOW'`, đóng overlay ngay)* hoặc **Ngủ tới hết tháng** *(fill `LAY_LOW`, đặt `lastStance = 'LAY_LOW'`, animation cố định `0.6s` thực)*; trong biệt giam: **Viết đơn khiếu nại (+20s)** *(instant)* / **Chờ hết tháng**.
   - Bấm `Esc` hoặc di chuyển ra ngoài → hủy lượt đang làm dở (không cộng `+20s`).
4. **Chốt tháng (`tryStepMonth()` gọi từ `controller.tick()`, activity completion, hoặc kết thúc animation `0.6s`)**:
   - Kiểm tra `elapsedSec >= 60 && run.pending === null` + khóa `isAdvancing` → tính `dominantStance` (max `stanceSec`, hòa lấy `lastStance`, toàn `0` → **`LAY_LOW`**) → gọi `stepMonth(dominantStance)` → reset tháng mới (`isPaused = false`, toast nếu vừa thoát `Pause`, sinh spots mới theo `nextRun.currentMonth`).
5. **Cập nhật đồng bộ**:
   - Thêm `collectedSpotIds?: string[]` vào `World2DState` (`types.ts`) và `world2dSchema` (`storage.ts`, chuẩn hóa về `[]` khi đọc save cũ).
   - Cập nhật `InstructionModal.tsx` mô tả đồng hồ tự trôi `60s`, nút `Pause / 1x / 2x / 4x`, 4 hoạt động ngắn (`+20s`) và điểm nhặt thông tin trên bản đồ.

### Polish v2.7 & Map v2 — Tách Căng-tin / Chợ đen, Chữ HiDPI, Map `60×44`, Mái nhà & Vật phẩm ẩn *(Đã hoàn thành)*
- Tách `CanteenActions` trong chế độ 2D qua `allowedCategories` + `HudSnapshot.canteenCategories`: `CANTEEN` chỉ hiện `Căng-tin` + `Tự động chi`; `INFIRMARY_ALLEY` / `cellBoss` hiện `Bạn tù & Chợ đen` (ẩn `Tự động chi`, khóa tab `Bạn tù` kèm tooltip khi chưa mở `hasInmateContact`).
- Cố định chiều cao `.pw-bottom-bar` trên desktop (`calc(3.25rem + env(safe-area-inset-bottom))`, không wrap) để bản đồ 2D không đổi kích thước khi sang khu không có nút hành động.
- Chặn context menu chuột phải trong `.pw-canvas-wrap` và chỉ cho phép chuột trái (`e.button === 0`) di chuyển trên `<canvas>`.
- Vẽ pixel art qua `sceneBuffer` (`480×270`) rồi blit lên `<canvas>` HiDPI (`rect × min(dpr, 3)`) với `imageSmoothingEnabled = false`, sau đó vẽ toàn bộ chữ trong khung game ở độ phân giải gốc bằng font `system-ui`.
- **Map v2 (`60×44`)**: 8 tòa nhà tách rời có sân chung len lỏi trước cửa và hành lang biên 2 ô phía sau; mái nhà tự ẩn khi bước vào trong; `HIDDEN_PERIMETER_POOL` (10 ô hành lang biên) đảm bảo có 1–2 vật phẩm ẩn mỗi tháng; thời tiết ngoài trời dùng `clip('evenodd')` trừ nội thất 8 tòa nhà.

### Phase 6 — Nâng cấp độ hấp dẫn 4 Hoạt động hiện tại & Juice *(Đã hoàn thành — v2.9/v2.10, 100% FE-only)*

> **Nguyên tắc bất biến**: Giữ nguyên 100% FE-only — **không sửa BE, không thêm stat mới (`nghi ngờ` / `mệt mỏi`), không thay đổi `player.stats`, `relationships`, hay `sentenceRemaining` ngoài `stepMonth()` / `events.json` / `CanteenActions`**. Toàn bộ nâng cấp tập trung vào cảm giác tay, combo thời gian (`+15s` / `+20s` / `+25s` / `+30s`), biến thể nhỏ và phản hồi thị giác/âm thanh (không thêm Activity Pool ngoài 4 stance ở Phase 6).

#### 6.1. Xưởng may — `HARD_LABOR` (Timing bar có Perfect, nhịp tăng tốc & biến thể)
- **Vùng vàng `PERFECT`**: bên trong vùng xanh lá (`0.35..0.65`), thêm vùng lõi vàng **`0.46..0.54`**.
  - Bấm trúng vùng vàng → kích hoạt nhãn **`PERFECT!`** (tia sáng + âm thanh cao hơn).
  - **Bảng thưởng 1 tầng (không cộng dồn vượt trần `+30s`, tránh `-5s` ngược chiều)**:
    - **Lượt thường**: có ≥ 1 lần trượt → **`+15s`**; không trượt → **`+20s`** (+ nhãn `HOÀN THÀNH ĐẸP`); không trượt & đạt ≥ 2 `PERFECT` → **`+25s`**.
    - **Biến thể `overtime` (`1.3×`)**: có ≥ 1 lần trượt → **`+25s`**; không trượt (kể cả khi đạt ≥ 2 `PERFECT`) → **`+30s`** (trần tối đa).
- **Tốc độ tăng dần theo từng nhịp**: chu kỳ chạy vạch giảm dần **`1.6s` (nhịp 1) → `1.3s` (nhịp 2) → `1.1s` (nhịp 3)** để tạo cao trào ngắn trong 3–5 giây.
- **Điều khiển mượt & chống phạt kép**: con trỏ cập nhật trực tiếp ở 60 FPS qua `rAF` cục bộ trong `ActivityOverlay` (`cursorRef` + `getTimingPos`); `hudKey()` phát sự kiện khi `missDelaySec > 0` đổi trạng thái. Bấm `Space` trong lúc khóa phạt `0.8s` (`missDelaySec > 0`) là **no-op** (không cộng thêm `misses`, không reset timer). Hết `15s` tự động hoàn thành (`autoCompleted`) chỉ trả **`+20s` không badge** (không bao giờ trao `+30s` / `TĂNG CA ĐẸP!`).
- **2 biến thể tất định (~25% lượt theo `fnv1a32(seed + ':labor:' + month + ':' + attempt)`)**: hai biến thể `overtime` và `jammed` **loại trừ nhau** (mỗi lượt tối đa 1 biến thể); `laborAttempt` chỉ tăng khi hoàn thành lượt để không reroll miễn phí bằng `Esc`.
  - **Tăng ca (`overtime`, ~15%)**: tốc độ chạy vạch nhanh hơn `1.3×`, áp dụng dòng thưởng `overtime` ở trên.
  - **Kẹt máy (`jammed`, ~10%)**: nhịp số 2 xuất hiện trạng thái **kẹt kim (đèn đỏ)** → thanh tạm dừng, hiện nút **`Gỡ kim (Space)`** bấm 1 cái rồi mới tiếp tục nhịp 2–3; sau khi gỡ kim và hoàn thành, áp dụng bảng thưởng của **lượt thường** (`+15s / +20s / +25s`).
- **Trợ năng (`prefers-reduced-motion`)**: giữ 3 nút bấm tuần tự không con trỏ chạy; biến thể *Kẹt máy* chỉ hiện thêm 1 nút *Gỡ kim* tĩnh.

#### 6.2. Thư viện — `TRAIN_STUDY` (Chủ đề thẻ, chuỗi đúng `+25s` & đếm giờ mềm `10s`)
- **Phân loại 3 chủ đề thẻ** trong `QUIZ_POOL`: gắn badge màu cho từng cặp (**`⚖️ Luật`**, **`🛠️ Nghề & Cải tạo`**, **`🏥 Đời sống & Quy mô`**).
- **Bộ đếm học tập cục bộ**: lưu thêm `studiedFactsCount` vào `prison_sim_2d_badges_v1` (`localStorage`-only, không đụng save BE) để hiển thị dòng tiến độ *"Đã ôn X tư liệu VN"* trên header overlay Thư viện.
- **Chuỗi đúng (`Streak x2 / x3`) & mốc `10s` mềm**:
  - Ghép đúng liên tiếp → hiện badge `Combo x2` / `Combo x3`.
  - Ghép sai → rung đỏ nhẹ `1–2px` (tắt nếu `reducedMotion`) + reset combo về `0`.
  - Thanh nhỏ chạy từ `10s → 0s` bằng `dt <= 0.05s` tạo nhịp hồi hộp nhẹ — **hết `10s` không hủy lượt, vẫn cho ghép tiếp bình thường**. `hudKey()` dùng `Math.floor(elapsedSec * 10)` để số thập phân `0.1s` chạy mượt; `quizAttempt` chỉ tăng khi hoàn thành lượt.
  - **Quy tắc thưởng rõ ràng**: hoàn thành 3 cặp **không sai lần nào VÀ trong `<= 10s`** → **`+25s`**; **có sai hoặc quá `10s`** → **`+20s`**.

#### 6.3. Sân chung / Buồng giam — `SOCIALIZE` (Tâm trạng NPC, Gợi ý vật phẩm ẩn & Bong bóng trên map)
- **Hiển thị sắc thái NPC trước khi chọn chủ đề**: đọc trực tiếp `relationships[npcId]` hiện có để gắn chip trạng thái (**`😊 Thân thiện`** khi `>= 2`, **`😐 Dè chừng`** khi `-1..1`, **`😠 Căng thẳng`** khi `<= -2`).
- **Mở rộng chủ đề *“Nghe tin khu giam”* (`rumors`)**:
  - Nếu tháng hiện tại vẫn còn ít nhất 1 `Discovery Spot` ẩn ở hành lang biên chưa nhặt (`HIDDEN_PERIMETER_POOL`), dùng hash tất định (~40% lượt, tăng lên ~65% nếu `relationships >= 2`) trả thêm 1 câu gợi ý hướng (VD: *"Nghe bảo phía sau tường Bắc gần Nhà quản giáo có đồ ai đánh rơi..."*) — **không tự mở sương mù, không sửa chỉ số**, tạo cầu nối tự nhiên giữa Giao du và khám phá hành lang biên.
- **Chọn NPC theo vị trí ca trực thực tế**: `ActivityCoordinator.open()` chọn `cellmate`/`cellBoss` đang thực sự đứng trong zone (gần nhân vật nhất nếu cả hai cùng ở `COURTYARD`; fallback `COURTYARD → cellBoss`, `CELL_BLOCK → cellmate` nếu cả hai đang đi vắng); `socializeAttempt` chỉ tăng khi bấm Hoàn thành.
- **Bong bóng thoại trên map (`1.5s`)**: sau khi bấm Hoàn thành (`+20s`) và đóng `ActivityOverlay`, hiện 1 bong bóng thoại rút gọn ngay trên đầu NPC (hoặc **fallback trên đầu nhân vật** nếu NPC đang ở khu khác / dưới mái che) trong `1.5s` rồi tự mờ.

#### 6.4. Buồng giam / Biệt giam — `LAY_LOW` (Hồi tưởng không khí & Biến thể kiểm buồng nhẹ)
- **Hồi tưởng khi *Chợp mắt (+20s)* / *Viết đơn (+20s)***:
  - Giữ hiệu ứng tối → sáng dịu `0.5s` trên canvas (`napDimAgeSec`) và hiển thị 1 dòng hồi tưởng tất định đúng bối cảnh VN trên toast: `CELL_REFLECTIONS` (8 câu buồng giam VN) hoặc `SOLITARY_REFLECTIONS` (4 câu biệt giam / viết đơn khiếu nại), tuyệt đối không lẫn cảnh nước khác hay gợi ý mất `Funds`/sức khỏe.
- **Biến thể nhẹ (~20% lượt khi chọn *Chợp mắt* ở `CELL_BLOCK`, không xảy ra trong `SOLITARY`)**:
  - Hiện tình huống 1 bước: **“Tiếng bước chân kiểm buồng ngoài hành lang”** → chọn nhanh **`Giả vờ ngủ`** hoặc **`Lắng nghe`** → hiện 1 câu phản hồi không khí ngắn rồi vẫn đóng overlay và cộng **`+20s`** vào `LAY_LOW` (không phạt chỉ số).
  - `doInstantLayLow()` trả về `boolean` (`true` khi thực sự hoàn thành lượt, `false` khi vừa mở câu hỏi kiểm buồng) để UI chỉ phát âm thanh `'complete'` đúng lúc.

#### 6.5. Lớp “Juice” dùng chung cho cả 4 Hoạt động (Canvas + Audio)
- **Số nổi bay trên canvas (`FloatingFeedback`)**: khi hoàn thành hoạt động hoặc nhặt vật phẩm ẩn, sinh 1–2 dòng chữ HiDPI nổi từ đầu nhân vật bay lên `18px` và mờ dần trong `0.9s` (VD: **`+20s`**, **`+25s`**, **`PERFECT!`**, **`COMBO x3!`**). Khi `prefers-reduced-motion` bật: giữ chữ đứng yên `0.7s` rồi ẩn (không bay).
- **Rung nhẹ `1–2px`**: áp dụng CSS shake ngắn `180ms` trên `.pw-activity-overlay` khi bấm trượt timing bar hoặc ghép sai cặp (tự tắt khi `prefers-reduced-motion`).
- **Âm thanh feedback phân tầng (`ambientAudio.ts`)**:
  - Mở rộng `playFeedback(kind: 'hit' | 'perfect' | 'miss' | 'complete', comboStep?: number)`:
    - `hit`: *tách* giòn (`520Hz + comboStep * 90Hz`, cao dần theo chuỗi `x1 → x2 → x3`).
    - `perfect` / `complete`: hợp âm *ting* 2 nốt sáng (`660Hz → 880Hz`).
    - `miss`: *cạch* trầm ngắn (`180Hz`).
  - Toàn bộ tuân theo nút **Mute** chung (`prison_sim_2d_audio_v1`).

---

## 10. Kế hoạch Kiểm thử (`test/`, chạy bằng `node --test`)

> **Trạng thái hiện tại (Phases 1–6 + v2.7 + Map v2 + v2.10):** 11 file test `test/pixel-world-*.test.ts` (**42/42 pass**, `54/54` kèm `session.test.ts`), `npm run build` pass.

- **Phase 1–3 & v2.7 (đã có)**:
  - `test/pixel-world-session.test.ts`: `stepMonth` (gồm xác minh solitary giữ stance cũ và `prisonMonth` bỏ qua stance), `clockOwner` (xác minh `dismissOutcome`/`choose` vẫn chạy nghiệp vụ và chỉ không resume đồng hồ Cổ điển), `forceCountry`.
  - `test/pixel-world-controller.test.ts`: đồng hồ 60s, double-trigger `stepMonth`, collision axis-separated, solitary teleport, Fast Forward, `RELEASED`, `onDeferPending` không gây vòng lặp auto-open, tách `canteenCategories` giữa `canteen` và `inmate`/`black_market`.
  - `test/pixel-world-fog.test.ts`: `R = 6`, 3 trạng thái, đi trong `EXPLORED`, Base64 `440` chars roundtrip & fallback save cũ (`288` chars).
  - `test/pixel-world-save.test.ts`: Zod `runSchema` roundtrip `world2d` (`VN_PRISON_V2`), migration save cũ `VN_PRISON_V1` (reset vị trí/fog/toasts/spots, giữ `elapsedSec`/`stanceSec`) & `compactRemoteSave`.
  - `test/pixel-world-pathfinding.test.ts`: A\* tới đủ 9 zone anchors (`60×44`), no corner-cutting, re-path cap.
  - `test/pixel-world-npc.test.ts`: ~119 sự kiện VN, 10 `NPC_OVERRIDES`, <= 40%, 3 ngưỡng thoại.
  - `test/pixel-world-solitary.test.ts`: pending trong biệt giam, chỉ mua `lawyer`, mở cửa khi về `0`.
  - `test/pixel-world-phase3.test.ts`: schedule mốc 30s, Fast Travel & cập nhật fog.
- **Phase 4 *(đã triển khai & pass trong 10 file test / 35 test cases)***:
  - `test/pixel-world-phase4.test.ts`:
    - **Minimap dirty khi NPC đổi ca (bug `d`)**: player đứng yên làm hoạt động, khi `elapsedSec` đi qua `30s..33s`, `minimapDirty` bật `true` và tọa độ NPC nội suy mượt từ điểm sáng sang điểm chiều.
    - **`compactRemoteSave` headroom (mục `f`)**: payload vượt `58_000` bytes sau khi cắt log tự fallback loại bỏ `world2d` nhưng vẫn giữ nguyên dữ liệu `Run` cốt lõi.
    - **First-entry zone toasts**: mỗi zone chỉ bắn toast hướng dẫn đúng 1 lần và không lặp lại sau save/load `seenZoneToasts`.
    - **Interactive props**: click/tương tác bảng tin gọi callback mở hướng dẫn, giường/cửa sổ biệt giam trả đúng flavor text, không làm thay đổi chỉ số `player.stats`.
    - **Local achievements & Weather tất định**: mở khóa đúng 4 mốc huy hiệu khi đạt điều kiện; cùng `(seed, currentMonth)` luôn cho cùng 1 kiểu thời tiết.
- **Phase 5 & Map v2 *(đã triển khai & pass trong 10 file test / 35 test cases)***:
  - `test/pixel-world-phase5.test.ts`:
    - **Đồng hồ 60s tự trôi, `advanceClock()` & `tryStepMonth()`**: `elapsedSec` tự tăng ở `1x` (không cộng vào `stanceSec`); `stanceSec` toàn `0` → `dominantStance === 'LAY_LOW'`; hòa lấy `lastStance`; `Ngủ tới hết tháng` force `LAY_LOW` kể cả khi đã làm `HARD_LABOR`; animation `Qua tháng` cố định `0.6s` không nhân `speedMultiplier`; sau `stepMonth()` reset `isPaused = false`; kẹp `59.9s` khi còn `run.pending`; vignette `MANDATORY` kích hoạt từ mọi nguồn (`stepMonth`, `choose`, `submitReflection`).
    - **4 Hoạt động tương tác (`activities.ts`)**: mở được khi `Pause`, disable nút Topbar khi mở; hoàn thành mỗi hoạt động gọi `advanceClock(20)` + `tryStepMonth()` và cập nhật `lastStance`; timing bar dùng `dt` + timeout mềm `15s`; pool ghép cặp `>= 12` cặp `facts.json`; `Viết đơn` & `Chợp mắt` instant; 18 câu thoại `SOCIALIZE`; không mở khi có modal khác; hủy bằng `Esc` không cộng `+20s`; không đổi trực tiếp `player.stats`/`relationships`.
    - **Discovery Spots (`discoverySpots.ts`) & Map v2**: sinh tất định 2–3 điểm (gồm 1–2 vật phẩm ẩn `HIDDEN_PERIMETER_POOL` + 1 điểm thường) theo `(run.seed, nextRun.currentMonth)` bằng FNV-1a/Mulberry32 (loại `SOLITARY` khi `solitaryMonths === 0`, dùng 3 ô `(6,34)/(14,34)/(14,37)` khi biệt giam); chỉ hiện khi `VISIBLE (2)` và không bị mái che; đọc `item.text` tiếng Việt từ `micro_events.json` / `facts.json`; lưu ngay `collectedSpotIds` và reset `[]` sang tháng mới.
  - **Map v2 coverage đã gộp**: `pixel-world-fog.test.ts` (440 chars Base64 + fallback 288 chars), `pixel-world-pathfinding.test.ts` (9 zone anchors `60×44`), `pixel-world-phase5.test.ts` (`HIDDEN_PERIMETER_POOL` + 3 ô `SOLITARY` mới).
- **Phase 6 *(đã triển khai & pass trong 11 file test / 42 test cases — `test/pixel-world-phase6.test.ts`)***:
  - **Xưởng (`HARD_LABOR`)**: bảng thưởng 1 tầng (`+15s` có trượt, `+20s` không trượt, `+25s` không trượt & ≥ 2 Perfect; `overtime` `+25s` có trượt / `+30s` không trượt, AFK timeout luôn `+20s` không badge); tốc độ tăng dần `1.6s → 1.3s → 1.1s`; biến thể `overtime` (`1.3×`) và `jammed` (nhịp 2 đòi `Gỡ kim`); `Space` khi `missDelaySec > 0` trả `ignored: true`.
  - **Thư viện (`TRAIN_STUDY`)**: đủ 3 nhóm chủ đề thẻ; hoàn thành 3 cặp **không sai & `<= 10s`** trả `+25s`, **có sai hoặc `> 10s`** trả `+20s`; hết `10s` mềm không hủy lượt; tăng `studiedFactsCount` trong `localStorage` mà không sửa `player.stats`.
  - **Giao du (`SOCIALIZE`)**: chip tâm trạng khớp `relationships`; chủ đề `rumors` trả gợi ý hướng của `Discovery Spot` ẩn chưa nhặt khi có sẵn (không mở sương mù); chọn NPC thực tế trong khu; tạo bong bóng thoại `1.5s` và tự xóa về `null`.
  - **Nằm im (`LAY_LOW`)**: hồi tưởng đúng bối cảnh VN (`CELL_REFLECTIONS` / `SOLITARY_REFLECTIONS`, không lẫn `Funds`/Na Uy/lao động); biến thể kiểm buồng chỉ xảy ra ở `CELL_BLOCK` (không ở `SOLITARY`), trả `false` khi mở prompt và `true` + toast phản hồi khi hoàn tất `+20s`.
  - **Regression & Juice**: sinh `FloatingFeedback` (`+20s` / `+25s` / `PERFECT!`) đúng thời hạn `0.9s`; `onHudChange` phát khi hết `missDelaySec` và mỗi `0.1s` quiz; `Esc` không reroll biến thể `HARD_LABOR` / `SOCIALIZE` / `TRAIN_STUDY`; `setExternalModalOpen(true)` đóng băng đồng hồ và chặn mở hoạt động; mọi hoạt động tuyệt đối không mutate `player.stats` hay `relationships` ngoài `stepMonth()`.

---

## 11. Danh mục Rủi ro Kỹ thuật & Biện pháp Kiểm soát

| Khu vực | Mức rủi ro | Trạng thái & Biện pháp kiểm soát |
|---|---|---|
| Đồng hồ 60s vs `stepMonth()` | Cao | **Đã khóa**: `isAdvancing` + đọc `run` mới nhất + `clockOwner = 'pixel2d'`; `dismissOutcome()`/`choose()` vẫn xử lý nghiệp vụ, chỉ chặn resume clock |
| Solitary + `currentStance` | Cao | **Đã xác minh an toàn**: `prisonMonth()` bỏ qua `applyStance()` khi `solitaryMonths > 0`, giữ stance cũ khớp Classic |
| Minimap stale khi NPC đổi ca (`30s`) | Cao | **Đã khóa (Phase 4A)**: đặt `minimapDirty = true` khi vượt mốc `30s` và trong suốt pha nội suy đi bộ `30..33s` |
| Ranh giới FSD (`features → widgets`) | Trung bình | **Đã khóa (Phase 4A)**: nâng màn hình cấp trang lên `pages/game/ui/PixelWorldPage.tsx` |
| A\* re-path khi fog lộ tường | Cao | **Đã khóa**: giới hạn `MAX_REPATHS_PER_GOAL = 3`, cooldown `250ms`, NPC non-blocking |
| Fog Base64 bitset | Trung bình | **Đã khóa**: little-endian/byte, `330` bytes (`440` chars Base64), bảng Base64 thuần JS; save cũ `VN_PRISON_V1` tự reset vị trí/fog về `VN_PRISON_V2` |
| `compactRemoteSave` sát ngưỡng 58KB | Trung bình | **Đã khóa (Phase 4A)**: tự động fallback bỏ `world2d` nếu vẫn vượt `58_000` bytes sau khi cắt log |
| `solitaryMonths` teleport | Trung bình | **Đã khóa**: trì hoãn khi đang mở modal; xóa `path`/`activeActivity`/`dialogue` trước khi dịch chuyển |
| Y-sort + Fog of War | Trung bình | **Đã khóa**: lọc `fog[npcTile] === VISIBLE` trước Y-sort; Layer 3 vẽ thẳng từng ô từ `fog: Uint8Array` |
| Viewport `480×270` vs `16px/tile` | Thấp | **Đã làm rõ**: `30 × 16.875` tiles giữ đúng `16:9`; camera clamp theo pixel `camX ∈ [0, 480]`, `camY ∈ [0, MAP_HEIGHT*16 - 270 = 434px]` |
| Reload với `clockOwner` mặc định | Thấp | **Đã xác minh an toàn**: `loadSession()` luôn đặt `status = 'paused'`, không tick trước khi mount 2D |
| `OffscreenCanvas` (Safari < 16.4) | Thấp | **Đã khóa**: fallback tự động sang `document.createElement('canvas')` |
| Đồng hồ tự trôi + minigame cộng `+20s` vượt 60s khi còn `pending` | Trung bình | **Kiểm soát (Phase 5)**: tách `advanceClock()` (chỉ cộng + kẹp `59.9s`) khỏi `tryStepMonth()` (idempotent nhờ `isAdvancing`, gọi từ `tick()`, activity completion và kết thúc tua `0.6s`) |
| Timing bar gây khó chịu trên `prefers-reduced-motion` | Thấp | **Kiểm soát (Phase 5)**: tự động chuyển sang 3 nút bấm tuần tự không ép giờ khi `prefers-reduced-motion` bật; timing bar dùng `dt <= 0.05s` (không dùng `performance.now()`) tránh jump khi ẩn tab |
| Ambient audio "phạch phạch" khi đi qua lại cửa | Thấp | **Kiểm soát**: debounce `500ms` khi đổi zone trước khi crossfade |

---

## 12. Backlog Tạm hoãn sau Phase 6

### 12.1. Tính năng FE-only nhưng Effort cao *(chưa làm ở Phase 6 — để sau)*
1. **Bộ Sprite Atlas `.png` (`16×16`)**: thay đồ họa procedural bằng sprite vẽ tay (player, 10 NPC, props, biến thể gạch sàn) — chỉ đổi tầng `renderer.ts`, giữ nguyên logic.
2. **Replay / Ghost Path tháng trước**: lưu ~50–100 điểm tọa độ đường đi tháng trước trong `world2d` (~0.2KB) để vẽ vệt mờ gợi nhớ hành trình tháng cũ.
3. **Mini-quest / Mục tiêu tháng (FE-only)**: đầu mỗi tháng tạo 1 mục tiêu nhỏ (ví dụ *"Ghé thăm Thư viện ít nhất 1 lần"*) → hoàn thành hiện toast + dòng log flavor (lưu trong `world2d`, không thay đổi chỉ số engine).
4. **Mở rộng số lượng hoạt động (Activity Pool / Hoạt động phụ theo khu)**: thêm hoạt động ngắn tại `INFIRMARY_ALLEY`, `CANTEEN`, `VISITATION`, `WARD_NORTH` hoặc pool nhiều mini-game/khu (tách riêng khỏi Phase 6 vốn chỉ nâng cấp 4 hoạt động hiện có).

### 12.2. Tính năng cần sửa BE / `events.json` / Engine *(tạm hoãn)*
1. **3–5 sự kiện độc quyền chế độ 2D** (gắn với khám phá góc khuất `INFIRMARY_ALLEY` ban đêm, `SOLITARY`, ...): cần mở rộng `1trong11_be/data/events.json`, cơ chế lọc event theo UI mode và kiểm thử lại xác suất cân bằng.
2. **Vị trí hiện tại ảnh hưởng kết quả sự kiện** (ví dụ bonus điểm cải tạo khi đang ở `WORKSHOP` lúc gặp `LABOR`, tăng rủi ro khi ở `COURTYARD` lúc gặp `GANG`): cần sửa engine xử lý `effects` và đánh giá lại công bằng đối chứng với 3 NPC quốc gia khác & chế độ Cổ điển.
