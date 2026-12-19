# Release Notes — `v2.4-alpha` (1 Trong 11 Triệu)

**Ngày phát hành:** 2026-12-17  
**Trạng thái:** `ALPHA READY` (nội bộ / chuẩn bị playtest 3–5 người, chưa public launch)

---

## 1. Tính năng & thay đổi chính

### Lõi mô phỏng (`Simulation Engine`)
- **State Machine 8 trạng thái & `resolveMonth()` pure**: Tách toàn bộ luồng xử lý tháng thành hàm thuần khiết tại `apps/web/src/entities/game-session/model/simulation.ts`, giữ Zustand `session.ts` làm adapter `advance()` / `choose()` tương thích UI.
- **Seeded RNG `{ seed, counter }` & Migration**: Chuyển `actor.rng` sang `rngState: { seed, counter }` (`counter` chỉ phục vụ audit, giữ nguyên chuỗi số ngẫu nhiên cũ), hỗ trợ `migrateSaveGame_v2_3_to_v2_4` từ cả `v2.1` / `v2.2` / `v2.3` / `v2.4-draft` sang `"2.4"`.
- **10 Consequence Tags (`consequence-tags.json`)**: Hệ thống tag ảnh hưởng sự kiện theo thứ tự ưu tiên `lock > accelerate > unlock`, tự dọn tag hết hạn đầu tháng, `GOOD_CONDUCT` tự gỡ khi `strikes` tăng; đã gắn tag vào các sự kiện tương ứng trong `events.json`.
- **3 Chặng Chào Buồng & Character Archetype**: 12 sự kiện chào buồng (`3 chặng × 4 quốc gia`, tổng `49` main events) + 4 hướng tính cách (`DISCIPLINED`, `PRAGMATIC_SURVIVOR`, `DEFIANT`, `CALCULATING`) với `logByArchetype`.
- **208 Environment Events**: Tích hợp đầy đủ `80` micro + `80` ambient + `32` passive + `16` seasonal vào vòng lặp tháng.
- **Cân bằng & Sửa lỗi Alpha (`BALANCE_ANALYSIS_v2.md`)**:
  - `SV.gameplayTuning.monthlyDecay` điều chỉnh từ `-2/-2` → `-1.5/-1.5` kèm tooltip cảnh báo khi hover `Nằm im giữ mình` ở `SV`.
  - `EVT_POST_02.conditions` đổi sang `allOf: [{ minPostReleaseMonths: 18 }, { maxFunds: 100 }]` (sửa narrative bug, giảm `MC-old` `RECIDIVIST` từ `56.1%` → `8.9%`).
  - Bổ sung `apps/web/public/favicon.ico` để khắc phục lỗi `404 /favicon.ico`.

---

## 2. Kiểm thử (`Test Count`)

- **Tổng test tự động:** **`58 / 58 PASS`**
  - `@game/api`: **`3 / 3 PASS`** (`tsx --test`)
  - `@game/web`: **`55 / 55 PASS`** (`node --test`), bao gồm **`15 / 15` BUG tests**, RNG equivalence, migration idempotency, Vertical Slice `VN` (`GOOD_CONDUCT → SNITCH_KNOWN → BETRAYER → EVT_GANG_02 locked`), và **`1.000` lượt Monte Carlo** (`MC-safe`: `REHABILITATED 54.1%`, `RECIDIVIST 6.1%`, `DECEASED 28.7%`; thứ tự độ khó `NO 98.8% > VN 58.0% > US 53.6% > SV 6.0%`).
- **`npm run validate:data`**: **PASS** (`4` countries, `30` crimes, `49` main events, `80` micro, `80` ambient, `32` passive, `16` seasonal, `48` facts, `18` sources).
- **`npm run check:arch`**: **PASS** (`0` vi phạm FSD / Hexagonal qua `depcruise`).

---

## 3. Trạng thái Deploy

- **Backend VPS (`103.82.26.60:2222`)**: **LIVE** (`PM2: 1trong11-be`, user `app1trong11`). Đã xác nhận `GET /api/health` (`status: "ok", version: "2.4"`) và `GET /api/catalog` (`version: "2.4"`, `49` events, `48` facts, `SV -1.5/-1.5`).
- **Frontend Vercel (`https://1trong11.vercel.app/`)**: **LIVE** (đã test trực tiếp qua Playwright MCP: đọc `/api/catalog` v2.4 `200 OK`, chơi 2 tháng tại `SV`, kiểm tra tooltip `LAY_LOW`, 0 JS runtime error).
- **GitHub**:
  - `duongtien291102/1trong11_be` (`main`)
  - `duongtien291102/1trong11_fe` (`main`)

---

## 4. Known Issues

- **`EVT_POST_02` chưa test live trực tiếp trên UI trình duyệt**: Sự kiện chỉ kích hoạt ở giai đoạn hậu mãn hạn (`minPostReleaseMonths: 18` & `maxFunds: 100`), chưa chạy hết vòng đời trên trình duyệt live; đã được kiểm chứng qua `MC-safe`, `MC-old` và test engine.
- **`favicon.ico` 404**: Đã khắc phục bằng `apps/web/public/favicon.ico` (cần Vercel rebuild từ commit mới nhất để có hiệu lực trên production).
