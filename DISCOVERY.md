# Discovery Audit: `v2.4-draft` → `v2.4-alpha`

**Ngày kiểm tra:** 2026-12-17  
**Mục tiêu:** Đối chiếu codebase hiện tại (`d:\1trong11`, đang chạy `v2.4-draft`) với đặc tả **`v2.4-alpha`** (Simulation Engine 8 states + `resolveMonth`, 10 Consequence Tags, 15 BUG tests + Monte Carlo) trước khi refactor/code.

---

## 1. Đã có gì trong `v2.4-draft` hiện tại

| Hạng mục | File & vị trí hiện tại | Chi tiết đã triển khai |
| --- | --- | --- |
| **Test framework & Build** | `apps/web/package.json` (L7–8), `apps/api/package.json`, `package.json` | FE dùng **`node --test "test/**/*.test.ts"`** (Node 24 native TS), `tsc --noEmit && vite build`; BE dùng `tsx --test`; gốc repo có `npm run check` (`depcruise` + `test` + `build`). **Không dùng Jest/Vitest.** |
| **Kiến trúc & Dependency Rules** | `.dependency-cruiser.cjs` (L1–46), `AGENTS.md` | FSD: `app → pages → widgets → features → entities → shared`. `entities/game-session` không được import layer trên hoặc `apps/api`. |
| **Types & Schema** | `apps/web/src/entities/game-session/model/types.ts` (L1–57) | Có `Actor`, `Run` (`version: '2.4-draft'`), `Archetype`, `ArchetypeScores`, `ReflectionMilestone`, `Choice` (`archetypeDelta`, `logByArchetype`), `GameEvent` (`tags?: string[]`). |
| **Seeded RNG** | `apps/web/src/entities/game-session/model/random.ts` (L1–18) | Dùng LCG 32-bit `seedValue(seed)` + `random({ rng })` + `weighted(...)` lưu trạng thái trên `actor.rng` (uint32). |
| **Archetype & Tie-Break** | `apps/web/src/entities/game-session/model/rules.ts` (L3–19) | `getDominantArchetype(scores)` trả `null` nếu `max < 2`, phá hòa cố định: `DISCIPLINED > PRAGMATIC_SURVIVOR > DEFIANT > CALCULATING`. |
| **Event Engine & 12 Chào Buồng** | `apps/web/src/entities/game-session/model/events.ts`, `data/events.json` | Đủ **49** sự kiện chính (12 `EVT_CELL_*` trọng số `110/100/90` đặt trước `EVT_SANITY_01`/`EVT_EMERGENCY_01`), lọc MANDATORY 3 bước xác định + `choiceActualCost` + `resolveChoice`. |
| **208 Sự kiện môi trường** | `apps/web/src/entities/game-session/data/{micro,ambient,passive,seasonal}_events.json`, `model/monthlyEvents.ts` | Đủ `80 micro + 80 ambient + 32 passive + 16 seasonal` (tổng 208), `applyMonthlyEvents` giới hạn tối đa 1 dòng/tháng. |
| **48 Facts `DONE` & 18 Sources** | `apps/web/src/entities/game-session/data/{facts,sources}.json` | 48/48 facts `DONE`, 18 sources `VERIFIED`. |
| **Engine & Adapter Store** | `apps/web/src/entities/game-session/model/engine.ts`, `model/session.ts` | `advance(run)` và `choose(run, id, index, month)` trong `engine.ts`; `session.ts` là Zustand store + localStorage persistence + `autoSpeed`. |
| **Migration & BE Validation** | `apps/web/src/entities/game-session/model/storage.ts`, `apps/api/src/domain/gameData.ts`, `apps/api/src/adapters/in/http.ts` | `migrateSaveGame_v2_3_to_v2_4` (save key `prison_sim_save_v2_4`); BE `validateSavePayload` đang nhận `'2.4-draft' | '2.3'`; `/api/catalog` & `/api/health` trả `version: '2.4-draft'`. |
| **Unit Tests hiện có** | `apps/web/test/engine.test.ts` (21 tests), `apps/web/test/session.test.ts` (8 tests), `apps/api/test/http.test.ts` (3 tests) | Tổng **32 tests** đang PASS. |

---

## 2. Còn thiếu gì so với đặc tả `v2.4-alpha`

| Thành phần `v2.4-alpha` | Trạng thái hiện tại | Cần bổ sung |
| --- | --- | --- |
| **State Machine 8 states (`SimulationPhase`)** | Chưa có (`Run` chỉ dùng `pending` + `ending`) | Thêm `SimulationPhase` (`WAITING_FOR_STANCE`, `MONTH_STARTED`, `SIMULATION_PROCESSING`, `WAITING_FOR_EVENT_CHOICE`, `APPLYING_CONSEQUENCES`, `MONTH_SUMMARY`, `CHECKING_END_CONDITION`, `ENDING`), `currentPhase`, `pendingEventId`, `pendingChoiceId`, `pendingEffects`. |
| **Pure `resolveMonth(state, action, content)`** | Chưa có (hiện là `advance(run)` & `choose(run, ...)` mutate trực tiếp `run`) | Viết `resolveMonth()` pure function chạy 10 bước có kiểm tra `currentMonth` (chống resolve trùng tháng — `BUG-14`) và kiểm tra ending ở mỗi bước (`BUG-09`). |
| **`RNGState { seed, counter }`** | Hiện dùng `actor.rng` (uint32) | Bổ sung `rngState: { seed: number; counter: number }` + `nextRNG`, `rollChance`, `weightedRandom` (giữ đồng bộ hoặc thay thế dần trong `resolveMonth`). |
| **10 Consequence Tags (Definition + State)** | Chưa có | Tạo `data/consequence-tags.json` (10 tag chính thức) + `tag-engine.ts` (`decay`, `add`, `remove`, `hasTag`/`notHasTag`, ưu tiên `lock > accelerate > unlock`, giữ log khi hết hạn). Thêm `tags` (`PlayerTagState[]`) trên `Player`/`Actor`, `Choice.tags`, `Clause.hasTag/notHasTag`. |
| **Migration lên `"2.4"`** | Hiện dừng ở `"2.4-draft"` | Thêm `migrateSaveGame_v2_3_to_v2_4` / `v2.4` nâng `2.1`, `2.2`, `2.3`, `2.4-draft` → **`"2.4"`**, giữ nguyên toàn bộ field cũ (`BUG-08`), khởi tạo `tags: []`, `currentPhase`, `rngState`, `pendingEffects: []`. |
| **15 BUG Test Cases + Monte Carlo + Vertical Slice** | Mới có test cơ bản (`engine.test.ts`, `session.test.ts`) | Bổ sung đủ `BUG-01` → `BUG-15`, `monte-carlo.test.ts` (1000 lượt kiểm tra phân bố ending giữa 4 stance <= 70%), và Vertical Slice VN 24 tháng. |

---

## 3. Audit `Math.random()`, `Date.now()`, `localStorage`, `window` trong `game-session/model/`

Kết quả quét toàn bộ `apps/web/src/entities/game-session/model/*.ts`:
- **`Math.random()`:** **0 chỗ** (toàn bộ engine đã sạch `Math.random()`).
- **`Date.now()`:** **1 chỗ** tại `storage.ts:94` (chỉ dùng đặt tên key backup `prison_sim_save_backup_${rawVersion}_${Date.now()}` trong hàm migration `Storage`, **không nằm trong simulation engine**).
- **`window` / `localStorage`:** Chỉ nằm ở ranh giới persistence trong `session.ts:100` (`browserStorage()`) và `storage.ts:106,161` (default parameter `storage` cho `migrateSaveGame` / `loadSession`).

---

## 4. Xung đột (Conflicts) giữa codebase hiện tại & spec `v2.4-alpha`

1. **Cấu trúc thư mục (Greenfield Next.js vs FSD Vite):**
   - Spec gợi ý `src/engine/`, `src/types/`, `src/migrations/`, `src/__tests__/`.
   - Repo thực tế là `apps/web/src/entities/game-session/{model,data}` + `apps/web/test/` và chạy `node --test`.
   - **Xử lý theo xác nhận #1:** Đặt toàn bộ code mới trong `apps/web/src/entities/game-session/{model,data}` và test trong `apps/web/test/`, export qua `entities/game-session/index.ts`.
2. **Version `"2.4-draft"` vs `"2.4"`:**
   - FE (`gameApi.ts`, `spawn.ts`, `storage.ts`) và BE (`gameData.ts`, `fileCatalogStore.ts`, `http.ts`) đang dùng `"2.4-draft"`.
   - **Xử lý theo xác nhận #3:** Nâng `Run.version` lên `"2.4"`, migrate từ `2.1 | 2.2 | 2.3 | 2.4-draft → 2.4`; BE `validateSavePayload` chấp nhận `"2.4"`, `"2.4-draft"`, `"2.3"`; `/api/catalog` & `/api/health` đồng bộ `"2.4"`.
3. **`BUG-01` (`MIXED` vs Fixed Tie-Break):**
   - Spec ghi `MIXED hoặc theo tie-break rõ ràng`. Code hiện tại dùng `DISCIPLINED > PRAGMATIC_SURVIVOR > DEFIANT > CALCULATING`.
   - **Xử lý theo xác nhận #2:** Giữ fixed order hiện tại và viết test `BUG-01` kiểm chứng.
4. **`BUG-11` (Monte Carlo balance):**
   - Nếu chạy 1000 lượt trên 4 stance với bộ số hiện tại mà một stance thắng > 70% thì cần kiểm tra lại công thức hoặc thông số `gameplayTuning` (sẽ chạy test thực đo ở bước Monte Carlo rồi báo nếu phát hiện lệch).
5. **10 Consequence Tags vs `events.json` hiện có:**
   - Hiện chưa có event nào trong `events.json` gắn `Choice.tags` (`add`/`remove`) hay `hasTag`/`notHasTag`, nên nếu chưa gán thử vào một số event liên quan (ví dụ `EVT_RIOT_01`, `EVT_GANG_01..03`, `EVT_SNITCH_EXPOSED`) thì trong ván thực 10 tag sẽ chỉ chạy qua unit test mà chưa nổ tự nhiên ở Vertical Slice.
   - *Đề xuất khi code:* nối 10 tag vào các sự kiện tương ứng sẵn có trong `events.json` (không thêm/sửa số lượng 49 event).

---

## 5. Xác nhận tính tương thích của 4 quyết định đã chốt

| Quyết định | Tương thích với code hiện tại? | Ghi chú triển khai |
| --- | --- | --- |
| **1. FSD Integration** | **Hoàn toàn tương thích** | Đặt `rng-alpha.ts`/`tag-engine.ts`/`simulation.ts` (hoặc tích hợp trong `model/`) và `consequence-tags.json` trong `entities/game-session/`. Không vi phạm `depcruise`. |
| **2. `BUG-01` Fixed Order** | **Hoàn toàn tương thích** | Đã có sẵn `ARCHETYPE_TIE_BREAK_ORDER` trong `rules.ts`. |
| **3. Version Bump `2.4`** | **Hoàn toàn tương thích** | Cần đồng bộ cả `apps/web` và `apps/api` (`gameData.ts`, `fileCatalogStore.ts`, `http.ts`, `gameApi.ts`, `storage.ts`). |
| **4. Adapter Layer (`session.ts`)** | **Hoàn toàn tương thích** | `session.ts` bọc `resolveMonth()`, giữ nguyên toàn bộ React components (`SessionScreen`, `EntryScreen`, `EventModal`, `ReflectionModal`, `SummaryCard`). |
