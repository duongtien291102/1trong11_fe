# BALANCE_REPORT.md — Monte Carlo 1.000 lượt (`v2.4-alpha`)

> **Lưu ý:** Báo cáo này ghi nhận số liệu thực đo từ mô phỏng Monte Carlo trên bộ `gameplayTuning` hiện tại (`v2.3-FROZEN` / `v2.4`). **Không chỉnh sửa `gameplayTuning` trong code** — mọi quyết định cân bằng thuộc về Designer.

## Setup
- **Tổng số lượt:** **1.000 lượt** = 4 quốc gia (`US`, `VN`, `SV`, `NO`) × 250 lượt/nước (50 lượt cho mỗi trong 5 chiến lược = 20 tổ hợp).
- **5 chiến lược bot:**
  - `HARD_LABOR`: luôn chọn `HARD_LABOR`.
  - `TRAIN_STUDY`: luôn chọn `TRAIN_STUDY`.
  - `SOCIALIZE`: luôn chọn `SOCIALIZE`.
  - `LAY_LOW`: luôn chọn `LAY_LOW`.
  - `ADAPTIVE`: `health < 50 → TRAIN_STUDY`, `funds < 40 → HARD_LABOR`, mặc định `LAY_LOW`.
- **Cách chọn sự kiện:** chọn phương án đầu tiên đủ điều kiện `funds` (`choiceIndex = 0` hoặc phương án hợp lệ đầu tiên), chạy tối đa 300 tháng tới khi đạt `ending`.

---

## Kết quả (20 tổ hợp)

| Quốc gia | Chiến lược | REHAB | EXON | KINGPIN | ESCAPED | RECIDIVIST | DECEASED | Sống sót TB | Health TB | Funds TB |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| US | HARD_LABOR | 4% (2) | 0% (0) | 0% (0) | 8% (4) | 38% (19) | 50% (25) | 50.0% | 16.0 | 993 |
| US | TRAIN_STUDY | 4% (2) | 2% (1) | 8% (4) | 24% (12) | 62% (31) | 0% (0) | 100.0% | 78.8 | 694 |
| US | SOCIALIZE | 2% (1) | 2% (1) | 10% (5) | 6% (3) | 58% (29) | 22% (11) | 78.0% | 33.9 | 923 |
| US | LAY_LOW | 2% (1) | 0% (0) | 0% (0) | 16% (8) | 44% (22) | 38% (19) | 62.0% | 25.2 | 479 |
| US | ADAPTIVE | 0% (0) | 0% (0) | 0% (0) | 18% (9) | 64% (32) | 18% (9) | 82.0% | 39.3 | 440 |
| VN | HARD_LABOR | 0% (0) | 0% (0) | 0% (0) | 12% (6) | 42% (21) | 46% (23) | 54.0% | 19.6 | 953 |
| VN | TRAIN_STUDY | 2% (1) | 2% (1) | 0% (0) | 18% (9) | 78% (39) | 0% (0) | 100.0% | 81.1 | 429 |
| VN | SOCIALIZE | 6% (3) | 0% (0) | 0% (0) | 16% (8) | 66% (33) | 12% (6) | 88.0% | 39.8 | -253 |
| VN | LAY_LOW | 4% (2) | 2% (1) | 0% (0) | 6% (3) | 58% (29) | 30% (15) | 70.0% | 30.3 | 466 |
| VN | ADAPTIVE | 0% (0) | 2% (1) | 0% (0) | 6% (3) | 82% (41) | 10% (5) | 90.0% | 42.4 | 455 |
| SV | HARD_LABOR | 0% (0) | 0% (0) | 0% (0) | 0% (0) | 0% (0) | 100% (50) | 0.0% | 0.0 | 390 |
| SV | TRAIN_STUDY | 0% (0) | 0% (0) | 2% (1) | 20% (10) | 20% (10) | 58% (29) | 42.0% | 16.9 | 19 |
| SV | SOCIALIZE | 0% (0) | 0% (0) | 0% (0) | 14% (7) | 14% (7) | 72% (36) | 28.0% | 7.2 | -230 |
| SV | LAY_LOW | 0% (0) | 0% (0) | 0% (0) | 8% (4) | 2% (1) | 90% (45) | 10.0% | 2.6 | -286 |
| SV | ADAPTIVE | 0% (0) | 0% (0) | 0% (0) | 4% (2) | 24% (12) | 72% (36) | 28.0% | 9.7 | -162 |
| NO | HARD_LABOR | 12% (6) | 0% (0) | 0% (0) | 0% (0) | 88% (44) | 0% (0) | 100.0% | 54.5 | 2441 |
| NO | TRAIN_STUDY | 6% (3) | 0% (0) | 0% (0) | 0% (0) | 94% (47) | 0% (0) | 100.0% | 99.9 | 845 |
| NO | SOCIALIZE | 0% (0) | 0% (0) | 0% (0) | 0% (0) | 100% (50) | 0% (0) | 100.0% | 99.9 | 252 |
| NO | LAY_LOW | 6% (3) | 0% (0) | 0% (0) | 0% (0) | 94% (47) | 0% (0) | 100.0% | 98.4 | 1220 |
| NO | ADAPTIVE | 4% (2) | 2% (1) | 0% (0) | 0% (0) | 94% (47) | 0% (0) | 100.0% | 98.5 | 1200 |

### Tổng hợp toàn bộ 1.000 lượt
- `RECIDIVIST`: **561 / 1.000 (56.1%)**
- `DECEASED`: **309 / 1.000 (30.9%)**
- `ESCAPED`: **88 / 1.000 (8.8%)**
- `REHABILITATED`: **26 / 1.000 (2.6%)**
- `KINGPIN`: **10 / 1.000 (1.0%)**
- `EXONERATED`: **6 / 1.000 (0.6%)**

---

## Phân tích

1. **Stance dominance (`> 70%` ending ở 1 nước):**
   - **Có xuất hiện** ở cả 4 chiến lược tại **Na Uy (`NO`)** (`RECIDIVIST` chiếm 88%–100%), **Việt Nam (`VN`)** với `TRAIN_STUDY` (78% `RECIDIVIST`) & `ADAPTIVE` (82% `RECIDIVIST`), và **El Salvador (`SV`)** với `HARD_LABOR` (100% `DECEASED`), `LAY_LOW` (90% `DECEASED`), `SOCIALIZE` (72% `DECEASED`), `ADAPTIVE` (72% `DECEASED`).
   - Về sinh tồn: `TRAIN_STUDY` đạt **100% sống sót** ở cả `US`, `VN`, `NO` (và cao nhất ở `SV`: 42%), vượt trội rõ rệt so với `HARD_LABOR` (50% ở `US`, 54% ở `VN`, 0% ở `SV`).
2. **Quốc gia outlier (`SV > 20%` hoặc `NO < 80%`):**
   - **`SV` (El Salvador):** Tỷ lệ sống sót trung bình **21.6%** (54/250 — nhỉnh nhẹ trên 20% chủ yếu nhờ `TRAIN_STUDY` 42% và vượt ngục `ESCAPED` 8.8%), nhưng **`REHABILITATED` = 0%**.
   - **`NO` (Na Uy):** Tỷ lệ sống sót **100%** (không dưới 80%), nhưng tỷ lệ hoàn lương **`REHABILITATED` chỉ đạt 5.6%** (14/250) do tới **94% rơi vào `RECIDIVIST`**.
3. **Ending không bao giờ đạt được (`0%`):**
   - Toàn cục không có ending nào 0% (`EXONERATED` thấp nhất: 0.6%). Tuy nhiên theo từng nước: `SV` có **0% `REHABILITATED` & 0% `EXONERATED`**; `NO` có **0% `KINGPIN`, 0% `ESCAPED`, 0% `DECEASED`**.
4. **Ending đạt `> 50%` toàn bộ:**
   - **`RECIDIVIST` đạt 56.1% toàn bộ** (561/1.000 lượt). Nguyên nhân chính là khi bot chọn luôn phương án `choiceIndex = 0` trong các sự kiện hậu mãn hạn (`POST_RELEASE`) hoặc tiêu hao hết `funds` trong 36 tháng ngoài xã hội mà không có nguồn thu ổn định (hoặc kích hoạt `triggerRecidivism`).

---

## Đề xuất (chỉ gợi ý cho Designer, chưa chỉnh code)
1. **Kiểm tra lại các sự kiện `POST_RELEASE` (`EVT_POST_*`):** Xem xét lý do bot chọn phương án `0` lại dẫn tới `RECIDIVIST` tới 94% ở Na Uy dù `funds` trung bình cuối lượt của `NO` đạt 845–2441 (có thể `choice[0]` ở một sự kiện `POST_RELEASE` có `triggerRecidivism: true` hoặc trừ `funds` mạnh).
2. **Cân bằng `TRAIN_STUDY` vs `HARD_LABOR`:** Hiện `TRAIN_STUDY` vừa hồi máu/tinh thần vừa cộng cải tạo nên áp đảo hoàn toàn về tỷ lệ sống sót (100% ở US/VN/NO, 42% ở SV so với 0% của `HARD_LABOR` ở SV).
3. **Cân nhắc giảm nhẹ `monthlyDecay` hoặc sự kiện hồi phục ở `SV`:** Nếu muốn `SV` có cơ hội nhỏ đạt `REHABILITATED` (> 0%) khi chơi tối ưu.
