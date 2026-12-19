# BALANCE_ANALYSIS_v2.md — So sánh Trước & Sau khi Tune `SV` (`-1.5 / -1.5`) & Fix `EVT_POST_02`

> **Thay đổi theo sign-off của Designer:**
> 1. `SV.gameplayTuning.monthlyDecay` từ `{ health: -2, sanity: -2 }` → `{ health: -1.5, sanity: -1.5 }` (kèm tooltip cảnh báo UX khi hover `Nằm im giữ mình` ở El Salvador).
> 2. `NO` giữ nguyên (`recidivismGameplayChance: 0.12`, `violenceRate: 0.03`).
> 3. `EVT_POST_02.conditions` đổi từ `anyOf` sang `allOf: [{ minPostReleaseMonths: 18 }, { maxFunds: 100 }]` (loại bỏ `maxSanity: 30` để sửa narrative bug; giữ nguyên choice text và `triggerRecidivism`).

---

## 1. So sánh `SV` Diagnostic (100 lượt/stance, MC-safe)

| Stance tại `SV` | Trước (`-2/-2`) | Sau (`-1.5/-1.5`) | Đánh giá mục tiêu |
| --- | ---: | ---: | --- |
| **`LAY_LOW`** | `9.0%` sống sót (`0` REHAB) | **`19.0%`** sống sót (`11` ESCAPED, `8` RECIDIVIST, `81` DECEASED) | Gần `~20%`, gấp đôi trước đây |
| **`HARD_LABOR`** | `0.0%` sống sót (`100` DECEASED) | **`2.0%`** sống sót (`1` REHAB, `1` ESCAPED, `98` DECEASED) | Đạt `<= 10%` (khó nhưng không còn 0% tuyệt đối) |
| **`TRAIN_STUDY`** | `55.0%` sống sót (`9` REHAB) | **`53.0%`** sống sót (`14` REHAB, `5` KINGPIN, `18` ESCAPED, `16` RECIDIVIST) | Tăng `REHAB` (`9 → 14`), vẫn giữ độ khó NIGHTMARE |

**Breakdown nguyên nhân tử vong ở `SV + LAY_LOW` (81 ca):**
- Decay thuần (`-1.5 Health/tháng`): **32 ca (39.5%)**
- Sự kiện (`EVT_ESC_01`, `EVT_SANITY_01`, `EVT_SNITCH_EXPOSED`, `EVT_SV_LOCKDOWN`...): **30 ca (37.0%)**
- Combo (decay + sự kiện): **19 ca (23.5%)**

---

## 2. So sánh `MC-safe` 1.000 lượt (4 quốc gia × 5 chiến lược × 50 lượt)

### Tổng cục (1.000 lượt)

| Kết cục | Trước (`SV -2/-2`) | Sau (`SV -1.5/-1.5` + `EVT_POST_02`) | Chênh lệch |
| --- | ---: | ---: | ---: |
| `REHABILITATED` | 53.4% (534) | **54.1%** (541) | +0.7% |
| `DECEASED` | 30.9% (309) | **28.7%** (287) | -2.2% |
| `ESCAPED` | 8.8% (88) | **9.5%** (95) | +0.7% |
| `RECIDIVIST` | 5.3% (53) | **6.1%** (61) | +0.8% |
| `KINGPIN` | 1.0% (10) | **1.0%** (10) | 0% |
| `EXONERATED` | 0.6% (6) | **0.6%** (6) | 0% |

### Theo từng quốc gia (`REHABILITATED` & `DECEASED`)

| Quốc gia | `REHAB` trước → sau | `DECEASED` trước → sau | Sống sót TB sau | Thứ tự độ khó |
| --- | ---: | ---: | ---: | --- |
| **Na Uy (`NO`, EASY)** | 98.8% → **98.8%** *(247/250)* | 0.0% → **0.0%** | **100.0%** | #1 (EASY) |
| **Việt Nam (`VN`, NORMAL)** | 58.4% → **58.0%** *(145/250)* | 19.6% → **19.6%** | **80.4%** | #2 (NORMAL) |
| **Mỹ (`US`, HARD)** | 54.4% → **53.6%** *(134/250)* | 25.6% → **25.6%** | **74.4%** | #3 (HARD) |
| **El Salvador (`SV`, NIGHTMARE)** | 2.0% → **6.0%** *(15/250)* | 78.4% → **69.6%** *(174/250)* | **30.4%** | #4 (NIGHTMARE) |

- **Country Ordering:** **`NO` (98.8%) > `VN` (58.0%) > `US` (53.6%) > `SV` (6.0%)** — giữ nguyên hoàn toàn thứ tự thiết kế.
- **Mục tiêu `SV` sau tune:** `REHAB` tăng từ `2.0% → 6.0%` (đạt `~5–10%`), `DECEASED` giảm từ `78.4% → 69.6%` (đạt `~65–70%`), không còn stance nào 0% sống sót.

---

## 3. So sánh `MC-old` 1.000 lượt (Always first affordable choice)

| Kết cục | Trước (`anyOf`) | Sau (`allOf: minPostReleaseMonths: 18, maxFunds: 100`) | Chênh lệch |
| --- | ---: | ---: | ---: |
| `REHABILITATED` | 2.6% (26) | **51.3%** (513) | +48.7% |
| `RECIDIVIST` | 56.1% (561) | **8.9%** (89) | -47.2% |
| `DECEASED` | 30.9% (309) | **28.7%** (287) | -2.2% |
| `ESCAPED` | 8.8% (88) | **9.5%** (95) | +0.7% |
| `KINGPIN` | 1.0% (10) | **1.0%** (10) | 0% |
| `EXONERATED` | 0.6% (6) | **0.6%** (6) | 0% |

- `RECIDIVIST` ở `MC-old` giảm từ **56.1% → 8.9%** (vượt kỳ vọng `~20–30%`), không còn quốc gia nào vượt `80%` (tại `NO`, chỉ `SOCIALIZE` có `10/50 = 20%`, 4 chiến lược còn lại `0/50`).
