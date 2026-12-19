# BALANCE_ANALYSIS.md — Chẩn đoán Monte Carlo (`v2.4-alpha`)

> **Trạng thái:** Chỉ chẩn đoán và đối chiếu số liệu. **Không sửa `gameplayTuning` và chưa deploy lên VPS.**

---

## 1. Bot Event Choice Policy (Câu hỏi #1)

Trong `monte-carlo.test.ts`, bot chọn phương án sự kiện theo quy tắc:
- Lấy **phương án đầu tiên đủ điều kiện `funds`** (`ev.choices.findIndex(c => !c.dynamicCost || funds >= actualCost)`), tức mặc định là **`choice[0]`** cho mọi sự kiện không bị khóa chi phí.
- Trong **`EVT_POST_02`**, cấu trúc 2 lựa chọn hiện tại là:
  - `choice[0]`: *"Nhắm mắt làm liều để giải quyết cảnh túng quẫn"* → `special: { triggerRecidivism: true }`
  - `choice[1]`: *"Quyết liệt từ chối, giữ trọn nhân phẩm"* → không kích hoạt tái phạm.
- **Kết luận:** Vì bot luôn chọn `choice[0]`, hễ nhân vật nào sống sót qua trại giam và bước tới tháng 18+ hậu mãn hạn gặp `EVT_POST_02` thì bị ép thành **`RECIDIVIST` 100%**. Đây là lý do **Na Uy (`NO`, EASY)** có tỷ lệ sống sót 100% nhưng lại dính **88–100% `RECIDIVIST`** ở lần chạy đầu (`MC-old`).

---

## 2. Sample Trace 1 lượt `RECIDIVIST` (Câu hỏi #2)

- **Seed:** `mc-NO-LAY_LOW-0` | **Quốc gia:** `NO` | **Stance:** `LAY_LOW`
- **Tóm tắt:** Sống sót khỏe mạnh suốt thời gian thụ án và hậu mãn hạn (`Health = 99`, `Sanity = 100`, `Funds = 1391`, `debtMonths = 0`), có tags `[REFORM_EDUCATED, GOOD_CONDUCT]`.
- **Log 6 tháng cuối:**
  - `M100 (RELEASED)` | `LAY_LOW` | `H=99 S=100 F=1391 debt=0` | `ev=none`
  - `M101 (RELEASED)` | `LAY_LOW` | `H=99 S=100 F=1391 debt=0` | `ev=none`
  - `M102 (RELEASED)` | `LAY_LOW` | `H=99 S=100 F=1391 debt=0` | `ev=none`
  - `M103 (RELEASED)` | `LAY_LOW` | `H=99 S=100 F=1391 debt=0` | `ev=EVT_POST_05[0]`
  - `M104 (RELEASED)` | `LAY_LOW` | `H=99 S=100 F=1391 debt=0` | `ev=none`
  - `M105 (RECIDIVIST)` | `LAY_LOW` | `H=99 S=100 F=1391 debt=0` | `ev=EVT_POST_02[0]` → **`RECIDIVIST`**
- **Xác nhận:** 100% do bot chọn `EVT_POST_02[0]` (`triggerRecidivism: true`), **không phải** do nợ 3 tháng (`debt = 0`, `Funds = 1391`).

---

## 3. Sample Trace 1 lượt `DECEASED` (Câu hỏi #3)

- **Seed:** `mc-SV-HARD_LABOR-0` | **Quốc gia:** `SV` (NIGHTMARE) | **Stance:** `HARD_LABOR`
- **Nguyên nhân tử vong ở tháng 22:** Cộng dồn giữa **suy giảm tự nhiên** (`SV monthlyDecay.health = -2` + `HARD_LABOR = -2` = **`-4 Health/tháng`**) và **sự kiện mất máu**:
  - `M1`: `EVT_CELL_SV_01[0]` (`H=68, S=64`)
  - `M4`: `EVT_SV_LOCKDOWN[0]` (`H=36, S=48`)
  - `M11`: `EVT_EMERGENCY_01[0]` (cứu lên `H=44`, `F=450`)
  - `M17`: `EVT_EMERGENCY_01[0]` (cứu lên `H=38`, `F=440`)
  - `M20`: `H=20, S=23`
  - `M21`: `EVT_WORK_01[0]` (tụt xuống `H=6, S=21`)
  - `M22`: `-4 Health` + `EVT_SANITY_01[0]` → **`H=0 → DECEASED`**
- **Nhận xét:** Tỷ lệ `DECEASED = 30.9%` toàn cục chủ yếu tập trung ở **`SV` (196/250 = 78.4% chết)** đúng tính chất chế độ NIGHTMARE (`US` chỉ chết 25.6%, `VN` 19.6%, `NO` **0%**).

---

## 4. Technical Clarify (#4 & #5)

- **#4 `ENDING_PRIORITY` — `"DECEASED"` vs `"PERISHED"`:**
  - Trong `types.ts`, `catalog.ts`, `endings.json` và `storage.ts` từ `v2.3` đến nay, cả `Actor.status` và `Ending` ID đều dùng thống nhất **`"DECEASED"`** (tiêu đề tiếng Việt `"Qua đời"` trong `endings.json`), không có ID `"PERISHED"` trong codebase nên không bị trộn 2 enum.
- **#5 `EVT_GANG_02` locked ở Vertical Slice VN:**
  - Là **(A) assertion unit test** kiểm tra `evaluateEventTags(player, 'EVT_GANG_02', 24).locked === true` (chứng minh tag `SNITCH_KNOWN` + `BETRAYER` khóa được `EVT_GANG_02` trong danh sách lock). Sự kiện `EVT_GANG_02` **không** fire ở VN (`VN` có `hasGangs: false`).

---

## 5. So sánh `MC-old (choice[0])` vs `MC-safe (tránh triggerRecidivism)`

| Kết cục | `MC-old` (1.000 lượt) | `MC-safe` (1.000 lượt) | Biến động |
| --- | ---: | ---: | --- |
| `REHABILITATED` | **2.6%** (26) | **53.4%** (534) | **+50.8%** |
| `RECIDIVIST` | **56.1%** (561) | **5.3%** (53) | **-50.8%** |
| `DECEASED` | 30.9% (309) | 30.9% (309) | 0% |
| `ESCAPED` | 8.8% (88) | 8.8% (88) | 0% |
| `KINGPIN` | 1.0% (10) | 1.0% (10) | 0% |
| `EXONERATED` | 0.6% (6) | 0.6% (6) | 0% |

### Phân tích theo quốc gia trong `MC-safe`
- **Na Uy (`NO`, EASY):** `98.8%` **`REHABILITATED`** (247/250), chỉ `0.8%` `RECIDIVIST` (2/250 ở `SOCIALIZE`), `0.4%` `EXONERATED` (1/250), `0%` `DECEASED`.
- **Việt Nam (`VN`, NORMAL):** `58.4%` `REHABILITATED` (146/250), `9.2%` `RECIDIVIST` (23/250), `19.6%` `DECEASED` (49/250).
- **Mỹ (`US`, HARD):** `54.4%` `REHABILITATED` (136/250), `1.2%` `RECIDIVIST` (3/250), `25.6%` `DECEASED` (64/250).
- **El Salvador (`SV`, NIGHTMARE):** `2.0%` `REHABILITATED` (5/250), `10.0%` `RECIDIVIST` (25/250), `78.4%` `DECEASED` (196/250).

### Kết luận chẩn đoán
1. **Nghịch lý `NO 88–100% RECIDIVIST` là 100% bot artifact** (do bot chọn `choice[0]` của `EVT_POST_02`). Khi dùng **Safe Choice Policy**, hệ thống cân bằng của 4 quốc gia khớp tự nhiên với độ khó thiết kế (`NO 98.8% > VN 58.4% > US 54.4% > SV 2.0%` `REHABILITATED`, và `RECIDIVIST` toàn cục chỉ còn **5.3%**).
2. **Gợi ý nhỏ cho Designer (không tự sửa):** Nếu muốn `EVT_POST_02` chỉ xuất hiện khi người chơi thực sự túng quẫn về tài chính, có thể cân nhắc chuyển điều kiện `maxFunds` vào `allOf` thay vì để `minPostReleaseMonths: 18` trong `anyOf`.

---

## 6. Kiểm tra riêng `SV` (`LAY_LOW` vs `HARD_LABOR` vs `TRAIN_STUDY`, 100 lượt/stance, MC-safe)

| Stance tại `SV` | Lượt | Tỷ lệ sống sót | `DECEASED` | Tháng chết TB | Breakdown nguyên nhân tử vong |
| --- | ---: | ---: | ---: | ---: | --- |
| **`LAY_LOW`** | 100 | **9.0%** (`< 10%`) | 91 | 53.8 | Decay thuần: **25** (27.5%) · Event: **34** (37.4%) · Combo: **32** (35.2%) |
| `HARD_LABOR` | 100 | **0.0%** | 100 | 26.6 | Decay thuần: **61** (61.0%) · Event: **10** (10.0%) · Combo: **29** (29.0%) |
| `TRAIN_STUDY` | 100 | **55.0%** | 45 | 65.5 | Decay thuần: **15** (33.3%) · Event: **21** (46.7%) · Combo: **9** (20.0%) |

- **Top tác nhân gây tử vong ở `SV + LAY_LOW` (91 ca):** `NATURAL_DECAY` (25), `EVT_ESC_01` [choice 0 vượt ngục thất bại -40 Health] (20), `EVT_SANITY_01` (20), `EVT_SNITCH_EXPOSED` (14), `EVT_SV_LOCKDOWN` (8), `EVT_FOOD_01` (2).
- **Nhận xét:** Vì `LAY_LOW` không cộng `Health` trong khi `SV` trừ `-2 Health/tháng` (`monthlyDecay`) nên người chơi thuần `LAY_LOW` không bù được máu (sống sót **9.0% < ngưỡng 10%**). Trong khi đó `TRAIN_STUDY` (+2 Health khi đủ `funds`) cân bằng được `monthlyDecay` và đạt **55.0%** sống sót (`9` `REHABILITATED`).

