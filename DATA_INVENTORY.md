# Danh mục Dữ liệu Hiện có (`events.json` & `facts.json`)

> Xuất tự động từ `apps/api/data/events.json` (**249** sự kiện) và `apps/api/data/facts.json` (**48** dữ kiện thực tế).

## 1. Thống kê nhanh

- **Sự kiện chính theo giai đoạn (`phase`):** `EARLY`: 36 · `ANY`: 39 · `MID`: 91 · `LATE`: 55 · `POST_RELEASE`: 28
- **Sự kiện chính theo quốc gia:** `ALL`: 60 · `US`: 50 · `VN`: 50 · `SV`: 49 · `NO`: 47
- **Facts (`48` mục):** mỗi quốc gia (`US`, `VN`, `SV`, `NO`) có `12` fact (`3` fact × `4` nhóm `POPULATION`, `PRISON_LIFE`, `REINTEGRATION`, `LEGAL`).

---

## 2. Bảng tổng quan Sự kiện chính (`events.json` — 249 sự kiện)

| # | ID | Phase | Priority | Quốc gia | Tiêu đề | Lựa chọn | Tags / Archetype |
| ---: | --- | --- | --- | --- | --- | ---: | --- |
| 1 | `EVT_CELL_US_01` | `EARLY` | `MANDATORY` | US | Tháng 1 — Cửa sắt khép lại & ánh mắt dò xét | 3 | Archetype · +VIOLENT_REPUTATION |
| 2 | `EVT_CELL_US_02` | `EARLY` | `MANDATORY` | US | Tháng 2 — Luật bất thành văn của khu giam | 3 | Archetype |
| 3 | `EVT_CELL_US_03` | `EARLY` | `MANDATORY` | US | Tháng 3 — Ngã rẽ đầu tiên sau cú sốc nhập trại | 2 | Archetype |
| 4 | `EVT_CELL_VN_01` | `EARLY` | `MANDATORY` | VN | Tháng 1 — Nhận chỗ nằm & làm quen buồng giam | 3 | Archetype |
| 5 | `EVT_CELL_VN_02` | `EARLY` | `MANDATORY` | VN | Tháng 2 — Phân công trực buồng & chia sẻ khẩu phần | 2 | Archetype |
| 6 | `EVT_CELL_VN_03` | `EARLY` | `MANDATORY` | VN | Tháng 3 — Định hình nếp cải tạo ban đầu | 2 | Archetype |
| 7 | `EVT_CELL_SV_01` | `EARLY` | `MANDATORY` | SV | Tháng 1 — Không khí ngột ngạt dưới chế độ khẩn cấp | 3 | Archetype · +VIOLENT_REPUTATION |
| 8 | `EVT_CELL_SV_02` | `EARLY` | `MANDATORY` | SV | Tháng 2 — Tranh giành nguồn lực tối thiểu | 2 | Archetype |
| 9 | `EVT_CELL_SV_03` | `EARLY` | `MANDATORY` | SV | Tháng 3 — Vượt qua quý đầu khắc nghiệt | 2 | Archetype |
| 10 | `EVT_CELL_NO_01` | `EARLY` | `MANDATORY` | NO | Tháng 1 — Chìa khóa phòng riêng & nhịp sống mới | 3 | Archetype |
| 11 | `EVT_CELL_NO_02` | `EARLY` | `MANDATORY` | NO | Tháng 2 — Sinh hoạt đơn vị & không gian đối thoại | 2 | Archetype |
| 12 | `EVT_CELL_NO_03` | `EARLY` | `MANDATORY` | NO | Tháng 3 — Xác lập hướng đi cho chặng thụ án | 2 | Archetype |
| 13 | `EVT_NO_EARLY_01` | `EARLY` | `HIGH` | NO | Ngày đầu tại nhà tù mở | 2 | — |
| 14 | `EVT_NO_EARLY_02` | `EARLY` | `NORMAL` | NO | Định hướng nghề nghiệp cùng quản giáo | 2 | — |
| 15 | `EVT_VN_EARLY_01` | `EARLY` | `HIGH` | VN | Học tập nội quy & cải tạo đầu khóa | 2 | +GOOD_CONDUCT |
| 16 | `EVT_FOOD_01` | `ANY` | `NORMAL` | SV,US | Bữa ăn ôi thiu | 3 | — |
| 17 | `EVT_MED_01` | `ANY` | `HIGH` | Chung (4 nước) | Đợt khám y tế & cấp phát thuốc định kỳ | 2 | — |
| 18 | `EVT_WORK_01` | `MID` | `NORMAL` | Chung (4 nước) | Sự cố máy móc tại xưởng | 2 | — |
| 19 | `EVT_VN_MID_01` | `MID` | `NORMAL` | VN | Tăng ca xưởng may / đan lát | 2 | — |
| 20 | `EVT_VN_MID_02` | `MID` | `HIGH` | VN | Ngày thăm nuôi gia đình | 2 | — |
| 21 | `EVT_FAM_01` | `MID` | `HIGH` | Chung (4 nước) | Bức thư đoạn tuyệt | 2 | +FAMILY_ALIENATED, +FAMILY_ALIENATED |
| 22 | `EVT_GANG_01` | `MID` | `HIGH` | US,SV | Lời mời gia nhập băng đảng | 2 | +GANG_MEMBER |
| 23 | `EVT_GANG_02` | `MID` | `HIGH` | US,SV | Thử thách lên hàng tay chân | 2 | +GANG_MEMBER |
| 24 | `EVT_GANG_03` | `LATE` | `HIGH` | US,SV | Tranh ngôi đầu sỏ khu giam | 2 | +GANG_MEMBER, +FORMER_GANG_MEMBER, -GANG_MEMBER |
| 25 | `EVT_CONTRA_01` | `MID` | `NORMAL` | US,VN | Đường dây tuồn điện thoại di động | 2 | — |
| 26 | `EVT_RIOT_01` | `LATE` | `HIGH` | US,SV | Bạo loạn toàn trại bùng nổ | 2 | +VIOLENT_REPUTATION, +RIOT_LEADER |
| 27 | `EVT_VN_AMNESTY_INFO` | `LATE` | `NORMAL` | VN | Thông báo đợt xét đặc xá sắp tới | 1 | — |
| 28 | `EVT_VN_AMNESTY` | `LATE` | `MANDATORY` | VN | Đặc xá dịp Quốc lễ | 1 | — |
| 29 | `EVT_NO_DEGREE` | `ANY` | `NORMAL` | NO | Học bổng đại học & đào tạo nghề | 2 | +REFORM_EDUCATED |
| 30 | `EVT_SV_LOCKDOWN` | `ANY` | `HIGH` | SV | Thiết quân luật toàn trung tâm giam giữ | 1 | — |
| 31 | `EVT_SNITCH_01` | `MID` | `NORMAL` | VN | Lời đề nghị của sĩ quan điều tra | 2 | +SNITCH_KNOWN |
| 32 | `EVT_SNITCH_EXPOSED` | `ANY` | `MANDATORY` | Chung (4 nước) | Bị phát hiện là kẻ chỉ điểm | 2 | +BETRAYER, +SNITCH_KNOWN, +BETRAYER, +SNITCH_KNOWN |
| 33 | `EVT_LEGAL_01` | `LATE` | `HIGH` | Chung (4 nước) | Tia hy vọng từ luật sư công lý | 2 | — |
| 34 | `EVT_ESC_01` | `LATE` | `NORMAL` | Chung (4 nước) | Bản vẽ hệ thống thông gió | 2 | — |
| 35 | `EVT_POST_01` | `POST_RELEASE` | `HIGH` | Chung (4 nước) | Cánh cửa tuyển dụng đóng sập | 2 | — |
| 36 | `EVT_POST_02` | `POST_RELEASE` | `HIGH` | Chung (4 nước) | Cám dỗ từ người cũ | 2 | — |
| 37 | `EVT_POST_03` | `POST_RELEASE` | `NORMAL` | Chung (4 nước) | Tìm thuê phòng trọ | 2 | — |
| 38 | `EVT_POST_04` | `POST_RELEASE` | `NORMAL` | Chung (4 nước) | Bữa cơm đoàn tụ gia đình | 2 | — |
| 39 | `EVT_POST_05` | `POST_RELEASE` | `NORMAL` | Chung (4 nước) | Cán bộ quản chế kiểm tra đột xuất | 2 | — |
| 40 | `EVT_POST_06` | `POST_RELEASE` | `NORMAL` | Chung (4 nước) | Đồng nghiệp phát hiện tiền án | 2 | — |
| 41 | `EVT_POST_07` | `POST_RELEASE` | `NORMAL` | Chung (4 nước) | Chương trình vay vốn & học nghề tái hòa nhập | 2 | — |
| 42 | `EVT_SANITY_01` | `ANY` | `MANDATORY` | Chung (4 nước) | Ảo giác & Khủng hoảng tâm lý | 2 | — |
| 43 | `EVT_EMERGENCY_01` | `ANY` | `MANDATORY` | Chung (4 nước) | Nhập bệnh xá cấp cứu | 2 | — |
| 44 | `EVT_BULLY_01` | `EARLY` | `HIGH` | Chung (4 nước) | Bị bắt nạt trong buồng giam | 2 | — |
| 45 | `EVT_VISIT_01` | `MID` | `NORMAL` | US,NO | Ngày thăm nuôi gia đình | 1 | — |
| 46 | `EVT_ILLNESS_01` | `ANY` | `NORMAL` | Chung (4 nước) | Bệnh truyền nhiễm trong khu giam | 2 | — |
| 47 | `EVT_RELIGION_01` | `MID` | `NORMAL` | Chung (4 nước) | Nhóm cầu nguyện / Thiền định trong trại | 2 | +GOOD_CONDUCT |
| 48 | `EVT_PRERELEASE_01` | `LATE` | `MANDATORY` | Chung (4 nước) | Lớp chuẩn bị tái hòa nhập trước mãn hạn | 1 | — |
| 49 | `EVT_POST_00` | `POST_RELEASE` | `MANDATORY` | Chung (4 nước) | Ngày đầu tự do | 2 | — |
| 50 | `EVT_VN_EARLY_02` | `EARLY` | `NORMAL` | VN | Mở sổ lưu ký & mua đồ căng-tin | 3 | Archetype |
| 51 | `EVT_VN_EARLY_03` | `EARLY` | `HIGH` | VN | Phân đội lao động ban đầu | 3 | Archetype |
| 52 | `EVT_VN_EARLY_04` | `EARLY` | `NORMAL` | VN | Họp tổ tự quản buồng giam | 3 | Archetype |
| 53 | `EVT_VN_EARLY_05` | `EARLY` | `NORMAL` | VN | Khám sức khỏe định kỳ đầu khóa | 2 | Archetype |
| 54 | `EVT_VN_MID_03` | `MID` | `HIGH` | VN | Đánh giá xếp loại cải tạo quý | 2 | Archetype · +GOOD_CONDUCT |
| 55 | `EVT_VN_MID_04` | `MID` | `NORMAL` | VN | Đăng ký lớp học nghề cơ khí / điện dân dụng | 2 | Archetype · +REFORM_EDUCATED |
| 56 | `EVT_VN_MID_05` | `MID` | `HIGH` | VN | Tiêu chuẩn gặp thân nhân kéo dài 3 giờ | 2 | Archetype |
| 57 | `EVT_VN_MID_06` | `MID` | `HIGH` | VN | Xét duyệt phòng thăm gặp riêng 24 giờ | 2 | Archetype |
| 58 | `EVT_VN_MID_07` | `MID` | `NORMAL` | VN | Nhận thùng quà tiếp tế vượt định mức | 2 | Archetype |
| 59 | `EVT_VN_MID_08` | `MID` | `NORMAL` | VN | Sự cố hụt định mức sản lượng xưởng mây tre | 2 | Archetype |
| 60 | `EVT_VN_MID_09` | `MID` | `HIGH` | VN | Nguy cơ giam buồng kỷ luật 10 ngày | 2 | Archetype |
| 61 | `EVT_VN_MID_10` | `MID` | `NORMAL` | VN | Hội thao & văn nghệ dịp lễ lớn trong trại | 2 | Archetype |
| 62 | `EVT_VN_MID_11` | `MID` | `NORMAL` | VN | Dạy chữ cho bạn tù lớn tuổi | 2 | Archetype |
| 63 | `EVT_VN_MID_12` | `MID` | `NORMAL` | VN | Tranh chấp chỗ phơi quần áo ngoài sân | 2 | Archetype |
| 64 | `EVT_VN_MID_13` | `MID` | `NORMAL` | VN | Đợt phát động viết thư "Gửi lời xin lỗi" | 2 | Archetype |
| 65 | `EVT_VN_MID_14` | `MID` | `NORMAL` | VN | Bạn tù rủ góp tiền mua trà, thuốc lào chui | 2 | Archetype |
| 66 | `EVT_VN_MID_15` | `MID` | `NORMAL` | VN | Làm việc ngoài trời giữa đợt nắng nóng đỉnh điểm | 2 | Archetype |
| 67 | `EVT_VN_MID_16` | `MID` | `NORMAL` | VN | Cán bộ hỏi thăm tình hình tư tưởng buồng giam | 2 | Archetype |
| 68 | `EVT_VN_MID_17` | `MID` | `NORMAL` | VN | Thư nhà báo tin người thân ốm nặng | 2 | Archetype |
| 69 | `EVT_VN_MID_18` | `MID` | `NORMAL` | VN | Đổi tổ lao động sang phân xưởng mới | 2 | Archetype |
| 70 | `EVT_VN_LATE_01` | `LATE` | `HIGH` | VN | Đủ mốc xét giảm án — Hoàn thiện hồ sơ lần đầu | 2 | Archetype |
| 71 | `EVT_VN_LATE_02` | `LATE` | `NORMAL` | VN | Thi đua lập công giai đoạn nước rút | 2 | Archetype |
| 72 | `EVT_VN_LATE_03` | `LATE` | `NORMAL` | VN | Cán bộ rà soát hồ sơ đề nghị đặc xá | 2 | Archetype |
| 73 | `EVT_VN_LATE_04` | `LATE` | `NORMAL` | VN | Đàn em mới vào xin kinh nghiệm sống trong trại | 2 | Archetype |
| 74 | `EVT_VN_LATE_05` | `LATE` | `NORMAL` | VN | Mất ngủ triền miên trước ngày mãn hạn | 2 | Archetype |
| 75 | `EVT_VN_LATE_06` | `LATE` | `HIGH` | VN | Bị bạn tù ghen ghét gài bẫy trước đợt xét giảm án | 2 | Archetype |
| 76 | `EVT_VN_LATE_07` | `LATE` | `NORMAL` | VN | Thanh toán tiền công lao động tích lũy | 2 | Archetype |
| 77 | `EVT_VN_LATE_08` | `LATE` | `NORMAL` | VN | Cấp lại giấy tờ tùy thân trước ngày ra trại | 2 | Archetype |
| 78 | `EVT_VN_LATE_09` | `LATE` | `NORMAL` | VN | Buổi chia tay tổ lao động | 2 | Archetype |
| 79 | `EVT_VN_LATE_10` | `LATE` | `NORMAL` | VN | Hội đồng đánh giá nguy cơ tái phạm | 2 | Archetype |
| 80 | `EVT_VN_ANY_01` | `ANY` | `NORMAL` | VN | Kiểm tra đột xuất tư trang buồng giam | 2 | Archetype |
| 81 | `EVT_VN_ANY_02` | `ANY` | `NORMAL` | VN | Mưa bão làm ngập khu vực lao động | 2 | Archetype |
| 82 | `EVT_VN_ANY_03` | `ANY` | `NORMAL` | VN | Chia sẻ bữa ăn ngày Tết trong trại | 2 | Archetype |
| 83 | `EVT_VN_ANY_04` | `ANY` | `NORMAL` | VN | Bạn cùng phòng lên cơn sốt đêm khuya | 2 | Archetype |
| 84 | `EVT_VN_ANY_05` | `ANY` | `NORMAL` | VN | Cắt giảm giờ điện do bảo trì lưới điện | 2 | Archetype |
| 85 | `EVT_VN_ANY_06` | `ANY` | `NORMAL` | VN | Đọc sách báo tại thư viện phân trại | 2 | Archetype |
| 86 | `EVT_VN_POST_01` | `POST_RELEASE` | `HIGH` | VN | Trình diện công an xã/phường sau khi ra tù | 2 | Archetype |
| 87 | `EVT_VN_POST_02` | `POST_RELEASE` | `HIGH` | VN | Vay vốn ưu đãi Ngân hàng CSXH (QĐ 22/2023) | 2 | Archetype |
| 88 | `EVT_VN_POST_03` | `POST_RELEASE` | `NORMAL` | VN | Lời xì xào của hàng xóm trong khu phố | 2 | Archetype |
| 89 | `EVT_VN_POST_04` | `POST_RELEASE` | `NORMAL` | VN | Đủ thời hạn đương nhiên xóa án tích | 2 | Archetype |
| 90 | `EVT_US_EARLY_01` | `EARLY` | `HIGH` | US | Đơn hàng commissary đầu tiên | 3 | Archetype |
| 91 | `EVT_US_EARLY_02` | `EARLY` | `HIGH` | US | Quy tắc phân chia sân tập theo sắc tộc | 2 | Archetype |
| 92 | `EVT_US_EARLY_03` | `EARLY` | `NORMAL` | US | Nhận việc bếp với mức lương $0,23/giờ | 2 | Archetype |
| 93 | `EVT_US_EARLY_04` | `EARLY` | `NORMAL` | US | Cước gọi điện thoại đắt đỏ về nhà | 2 | Archetype |
| 94 | `EVT_US_MID_01` | `MID` | `HIGH` | US | Phí đồng chi trả khám bệnh (Medical Co-pay) | 2 | Archetype |
| 95 | `EVT_US_MID_02` | `MID` | `NORMAL` | US | Chợ đen mì gói và thuốc lá trong khu giam | 2 | Archetype |
| 96 | `EVT_US_MID_03` | `MID` | `HIGH` | US | Bị đẩy vào phòng biệt giam (SHU) | 2 | Archetype |
| 97 | `EVT_US_MID_04` | `MID` | `NORMAL` | US | Lớp học lấy bằng GED trong trại | 2 | Archetype · +REFORM_EDUCATED |
| 98 | `EVT_US_MID_05` | `MID` | `NORMAL` | US | Tranh chấp bàn tập tạ ngoài sân | 2 | Archetype |
| 99 | `EVT_US_MID_06` | `MID` | `HIGH` | US | Bị nghi giấu vũ khí tự chế (Shank) khi lục soát | 2 | Archetype |
| 100 | `EVT_US_MID_07` | `MID` | `NORMAL` | US | Chương trình lao động chữa cháy rừng / công ích | 2 | Archetype |
| 101 | `EVT_US_MID_08` | `MID` | `NORMAL` | US | Căng thẳng với quản giáo ca đêm | 2 | Archetype |
| 102 | `EVT_US_MID_09` | `MID` | `NORMAL` | US | Rủi ro bị ép nộp "thuế bảo kê" hàng tuần | 2 | Archetype |
| 103 | `EVT_US_MID_10` | `MID` | `NORMAL` | US | Dùng máy tính bảng (tablet) thuê theo phút | 2 | Archetype |
| 104 | `EVT_US_MID_11` | `MID` | `NORMAL` | US | Khóa cai nghiện & kiểm soát cơn giận | 2 | Archetype |
| 105 | `EVT_US_MID_12` | `MID` | `NORMAL` | US | Thư viện luật (Law Library) tự nghiên cứu hồ sơ | 2 | Archetype |
| 106 | `EVT_US_MID_13` | `MID` | `NORMAL` | US | Hư hỏng điều hòa giữa mùa hè đổ lửa | 2 | Archetype |
| 107 | `EVT_US_MID_14` | `MID` | `HIGH` | US | Xung đột giữa hai băng đảng trong nhà ăn | 2 | Archetype |
| 108 | `EVT_US_MID_15` | `MID` | `NORMAL` | US | Đổi bạn cùng phòng mới mang tâm lý bất ổn | 2 | Archetype |
| 109 | `EVT_US_MID_16` | `MID` | `NORMAL` | US | Cắt giảm khẩu phần cuối tuần | 2 | Archetype |
| 110 | `EVT_US_LATE_01` | `LATE` | `HIGH` | US | Phiên điều trần xin ân xá (Parole Board) | 2 | Archetype |
| 111 | `EVT_US_LATE_02` | `LATE` | `NORMAL` | US | Chuyển xuống trại an ninh tối thiểu (Minimum Security) | 2 | Archetype |
| 112 | `EVT_US_LATE_03` | `LATE` | `NORMAL` | US | Chuẩn bị hồ sơ giám sát hậu chấp hành án | 2 | Archetype |
| 113 | `EVT_US_LATE_04` | `LATE` | `NORMAL` | US | Hội chứng sợ xã hội (Institutionalization) | 2 | Archetype |
| 114 | `EVT_US_LATE_05` | `LATE` | `HIGH` | US | Bị kích động đánh nhau ngay sát ngày ra trại | 2 | Archetype |
| 115 | `EVT_US_LATE_06` | `LATE` | `NORMAL` | US | Đăng ký chương trình nhà trung chuyển (Halfway House) | 2 | Archetype |
| 116 | `EVT_US_LATE_07` | `LATE` | `NORMAL` | US | Nhận khoản tiền hỗ trợ ngày ra trại (Gate Money) | 2 | Archetype |
| 117 | `EVT_US_LATE_08` | `LATE` | `NORMAL` | US | Kiểm tra lại khoản nợ án phí & bồi thường | 2 | Archetype |
| 118 | `EVT_US_LATE_09` | `LATE` | `NORMAL` | US | Luật sư công hỗ trợ xóa các vi phạm cũ | 2 | Archetype |
| 119 | `EVT_US_LATE_10` | `LATE` | `NORMAL` | US | Lời nhắn cuối của bạn tù lâu năm | 2 | Archetype |
| 120 | `EVT_US_ANY_01` | `ANY` | `NORMAL` | US | Quá tải cục bộ tại khu chuyển trại | 2 | Archetype |
| 121 | `EVT_US_ANY_02` | `ANY` | `HIGH` | US | Bệnh mãn tính tái phát cần thuốc dài hạn | 2 | Archetype |
| 122 | `EVT_US_ANY_03` | `ANY` | `NORMAL` | US | Phong tỏa toàn khu (Lockdown) 48 giờ | 2 | Archetype |
| 123 | `EVT_US_ANY_04` | `ANY` | `NORMAL` | US | Mất đồ trong tủ cá nhân | 3 | Archetype |
| 124 | `EVT_US_ANY_05` | `ANY` | `NORMAL` | US | Nhóm tình nguyện viên bên ngoài đến giao lưu | 2 | Archetype |
| 125 | `EVT_US_ANY_06` | `ANY` | `NORMAL` | US | Trận bóng rổ căng thẳng ngoài sân | 2 | Archetype |
| 126 | `EVT_US_POST_01` | `POST_RELEASE` | `HIGH` | US | Trượt vòng kiểm tra lý lịch (Background Check) | 2 | Archetype |
| 127 | `EVT_US_POST_02` | `POST_RELEASE` | `HIGH` | US | Đóng phí giám sát quản chế hàng tháng | 2 | Archetype |
| 128 | `EVT_US_POST_03` | `POST_RELEASE` | `HIGH` | US | Nguy cơ vi phạm kỹ thuật (Technical Violation) | 2 | Archetype |
| 129 | `EVT_US_POST_04` | `POST_RELEASE` | `NORMAL` | US | Bị từ chối thuê căn hộ vì án tích | 2 | Archetype |
| 130 | `EVT_SV_EARLY_01` | `EARLY` | `HIGH` | SV | Quá tải cực độ tại trại giam thông thường | 2 | Archetype |
| 131 | `EVT_SV_EARLY_02` | `EARLY` | `HIGH` | SV | Thẩm vấn phân loại nghi vấn băng đảng | 2 | Archetype |
| 132 | `EVT_SV_EARLY_03` | `EARLY` | `NORMAL` | SV | Thiếu nước sinh hoạt trong buồng giam kín | 2 | Archetype |
| 133 | `EVT_SV_EARLY_04` | `EARLY` | `NORMAL` | SV | Cạo trọc đầu & tịch thu toàn bộ đồ cá nhân | 2 | Archetype |
| 134 | `EVT_SV_MID_01` | `MID` | `HIGH` | SV | Đình chỉ liên lạc thân nhân kéo dài | 2 | Archetype |
| 135 | `EVT_SV_MID_02` | `MID` | `HIGH` | SV | Không thể tiếp cận luật sư bào chữa | 2 | Archetype |
| 136 | `EVT_SV_MID_03` | `MID` | `HIGH` | SV | Suy dinh dưỡng do khẩu phần tối thiểu | 2 | Archetype |
| 137 | `EVT_SV_MID_04` | `MID` | `HIGH` | SV | Dịch bệnh ngoài da & hô hấp lan rộng | 2 | Archetype |
| 138 | `EVT_SV_MID_05` | `MID` | `NORMAL` | SV | Chiến dịch truy quét hình xăm & tín hiệu ngầm | 2 | Archetype |
| 139 | `EVT_SV_MID_06` | `MID` | `NORMAL` | SV | Gói nhu yếu phẩm ngoài cổng bị giữ lại | 2 | Archetype |
| 140 | `EVT_SV_MID_07` | `MID` | `NORMAL` | SV | Đèn cao áp bật sáng 24/24 gây mất ngủ | 2 | Archetype |
| 141 | `EVT_SV_MID_08` | `MID` | `NORMAL` | SV | Nhiệt độ ngột ngạt trong buồng giam bê tông | 2 | Archetype |
| 142 | `EVT_SV_MID_09` | `MID` | `NORMAL` | SV | Một phạm nhân ngất xỉu không được cấp cứu kịp | 2 | Archetype |
| 143 | `EVT_SV_MID_10` | `MID` | `NORMAL` | SV | Lệnh cấm trò chuyện giữa các buồng | 2 | Archetype |
| 144 | `EVT_SV_MID_11` | `MID` | `NORMAL` | SV | Phân công dọn dẹp khu giam dưới họng súng | 2 | Archetype |
| 145 | `EVT_SV_MID_12` | `MID` | `NORMAL` | SV | Tin đồn về việc gia hạn tình trạng khẩn cấp | 2 | Archetype |
| 146 | `EVT_SV_MID_13` | `MID` | `NORMAL` | SV | Căng thẳng giữa nhóm bị bắt oan và thành viên băng đảng | 2 | Archetype |
| 147 | `EVT_SV_MID_14` | `MID` | `NORMAL` | SV | Đợt kiểm đếm quân số lúc nửa đêm | 2 | Archetype |
| 148 | `EVT_SV_MID_15` | `MID` | `NORMAL` | SV | Xin thuốc hạ sốt tại trạm xá quá tải | 2 | Archetype |
| 149 | `EVT_SV_MID_16` | `MID` | `NORMAL` | SV | Chuyển khu giam đột ngột không báo trước | 2 | Archetype |
| 150 | `EVT_SV_LATE_01` | `LATE` | `HIGH` | SV | Phiên tòa xét xử tập thể hàng trăm bị cáo | 2 | Archetype |
| 151 | `EVT_SV_LATE_02` | `LATE` | `HIGH` | SV | Lệnh điều chuyển sang cơ sở an ninh tối đa | 2 | Archetype |
| 152 | `EVT_SV_LATE_03` | `LATE` | `NORMAL` | SV | Chờ đợi vô định kéo dài thời gian giam giữ | 2 | Archetype |
| 153 | `EVT_SV_LATE_04` | `LATE` | `HIGH` | SV | Đợt rà soát hồ sơ cho nhóm không có tiền án băng đảng | 2 | Archetype |
| 154 | `EVT_SV_LATE_05` | `LATE` | `NORMAL` | SV | Tổ chức nhân quyền đến ghi nhận tình hình | 2 | Archetype |
| 155 | `EVT_SV_LATE_06` | `LATE` | `NORMAL` | SV | Kiệt sức thể chất sau nhiều năm giam giữ | 2 | Archetype |
| 156 | `EVT_SV_LATE_07` | `LATE` | `NORMAL` | SV | Lần đầu nhận lại bức thư ngắn từ gia đình | 2 | Archetype |
| 157 | `EVT_SV_LATE_08` | `LATE` | `NORMAL` | SV | Chuẩn bị giấy tờ thả tự do có điều kiện | 2 | Archetype |
| 158 | `EVT_SV_LATE_09` | `LATE` | `NORMAL` | SV | Bạn tù nhờ nhắn tin cho gia đình bên ngoài | 2 | Archetype |
| 159 | `EVT_SV_LATE_10` | `LATE` | `NORMAL` | SV | Đêm cuối cùng trên sàn xi măng | 2 | Archetype |
| 160 | `EVT_SV_ANY_01` | `ANY` | `HIGH` | SV | Cắt nước toàn khu giam suốt 2 ngày | 2 | Archetype |
| 161 | `EVT_SV_ANY_02` | `ANY` | `NORMAL` | SV | Kiểm tra quân sự đột xuất lúc rạng sáng | 2 | Archetype |
| 162 | `EVT_SV_ANY_03` | `ANY` | `NORMAL` | SV | Mất điện diện rộng trong đêm oi bức | 2 | Archetype |
| 163 | `EVT_SV_ANY_04` | `ANY` | `NORMAL` | SV | Tin đồn sai lệch về đợt ân xá | 2 | Archetype |
| 164 | `EVT_SV_ANY_05` | `ANY` | `NORMAL` | SV | Khẩu phần chỉ còn cơm trắng và đậu | 2 | Archetype |
| 165 | `EVT_SV_ANY_06` | `ANY` | `NORMAL` | SV | Đồng cảm thầm lặng giữa những người cùng buồng | 2 | Archetype |
| 166 | `EVT_SV_POST_01` | `POST_RELEASE` | `HIGH` | SV | Trạm kiểm soát quân sự giữa phố | 2 | Archetype |
| 167 | `EVT_SV_POST_02` | `POST_RELEASE` | `HIGH` | SV | Rào cản hồ sơ lý lịch khi xin việc phổ thông | 2 | Archetype |
| 168 | `EVT_SV_POST_03` | `POST_RELEASE` | `NORMAL` | SV | Gia đình kiệt quệ kinh tế sau thời gian lo án phí | 2 | Archetype |
| 169 | `EVT_SV_POST_04` | `POST_RELEASE` | `NORMAL` | SV | Cân nhắc rời quê hương tìm cuộc sống mới | 2 | Archetype |
| 170 | `EVT_NO_EARLY_03` | `EARLY` | `NORMAL` | NO | Nhận khoản phụ cấp ngày (dagpenger) đầu tiên | 2 | Archetype |
| 171 | `EVT_NO_EARLY_04` | `EARLY` | `NORMAL` | NO | Khám y tế qua Mô hình Nhập khẩu (bác sĩ cộng đồng) | 2 | Archetype |
| 172 | `EVT_NO_EARLY_05` | `EARLY` | `NORMAL` | NO | Buổi đi siêu thị nội bộ tự chọn thực phẩm | 2 | Archetype |
| 173 | `EVT_NO_EARLY_06` | `EARLY` | `NORMAL` | NO | Cán bộ liên lạc (Contact Officer) lập kế hoạch cá nhân | 2 | Archetype |
| 174 | `EVT_NO_MID_01` | `MID` | `NORMAL` | NO | Va chạm văn hóa với bạn tù quốc tịch nước ngoài | 2 | Archetype |
| 175 | `EVT_NO_MID_02` | `MID` | `NORMAL` | NO | Phiên tham vấn tâm lý định kỳ | 2 | Archetype |
| 176 | `EVT_NO_MID_03` | `MID` | `NORMAL` | NO | Bữa tối tự nấu cùng các thành viên trong đơn vị | 2 | Archetype |
| 177 | `EVT_NO_MID_04` | `MID` | `NORMAL` | NO | Phòng thu âm & câu lạc bộ nghệ thuật trong trại | 2 | Archetype |
| 178 | `EVT_NO_MID_05` | `MID` | `HIGH` | NO | Kỳ thăm gia đình tại nhà khách riêng (Family House) | 2 | Archetype |
| 179 | `EVT_NO_MID_06` | `MID` | `NORMAL` | NO | Lớp học tiếng Na Uy / Ngoại ngữ nâng cao | 2 | Archetype · +REFORM_EDUCATED |
| 180 | `EVT_NO_MID_07` | `MID` | `NORMAL` | NO | Làm việc tại nông trại & chăm sóc gia súc | 2 | Archetype |
| 181 | `EVT_NO_MID_08` | `MID` | `NORMAL` | NO | Tranh luận về lịch sử dụng phòng bếp chung | 2 | Archetype |
| 182 | `EVT_NO_MID_09` | `MID` | `NORMAL` | NO | Mùa đông Bắc Âu tối sớm gây trầm cảm nhẹ | 2 | Archetype |
| 183 | `EVT_NO_MID_10` | `MID` | `NORMAL` | NO | Hội thảo đối thoại phục hồi (Restorative Justice) | 2 | Archetype |
| 184 | `EVT_NO_MID_11` | `MID` | `NORMAL` | NO | Lỗi kỷ luật nhỏ trong xưởng mộc | 2 | Archetype |
| 185 | `EVT_NO_MID_12` | `MID` | `NORMAL` | NO | Thi lấy chứng chỉ nghề quốc gia | 2 | Archetype · +REFORM_EDUCATED |
| 186 | `EVT_NO_MID_13` | `MID` | `NORMAL` | NO | Tham gia giải chạy bộ quanh khuôn viên trại | 2 | Archetype |
| 187 | `EVT_NO_MID_14` | `MID` | `NORMAL` | NO | Hỗ trợ bạn tù mới bị sốc tâm lý | 2 | Archetype |
| 188 | `EVT_NO_MID_15` | `MID` | `NORMAL` | NO | Rà soát tiến độ cải huấn giữa kỳ | 2 | Archetype |
| 189 | `EVT_NO_MID_16` | `MID` | `HIGH` | NO | Đề xuất chuyển từ khu an ninh cao sang an ninh thấp | 2 | Archetype |
| 190 | `EVT_NO_LATE_01` | `LATE` | `HIGH` | NO | Đủ mốc 2/3 bản án — Xét thả sớm có điều kiện | 2 | Archetype |
| 191 | `EVT_NO_LATE_02` | `LATE` | `HIGH` | NO | Chuyển sang nhà trung chuyển (Halfway House) | 2 | Archetype |
| 192 | `EVT_NO_LATE_03` | `LATE` | `NORMAL` | NO | Đeo vòng giám sát điện tử thi hành án cộng đồng | 2 | Archetype |
| 193 | `EVT_NO_LATE_04` | `LATE` | `HIGH` | NO | Buổi làm việc đầu tiên với cố vấn phúc lợi NAV | 2 | Archetype |
| 194 | `EVT_NO_LATE_05` | `LATE` | `NORMAL` | NO | Kỳ nghỉ phép ngắn ngày (Permisjon) về thăm nhà | 2 | Archetype |
| 195 | `EVT_NO_LATE_06` | `LATE` | `NORMAL` | NO | Hoàn tất dự án tốt nghiệp khóa học nghề | 2 | Archetype |
| 196 | `EVT_NO_LATE_07` | `LATE` | `NORMAL` | NO | Quản lý tài chính cá nhân chuẩn bị ra trại | 2 | Archetype |
| 197 | `EVT_NO_LATE_08` | `LATE` | `NORMAL` | NO | Phỏng vấn thử với doanh nghiệp đối tác | 2 | Archetype |
| 198 | `EVT_NO_LATE_09` | `LATE` | `NORMAL` | NO | Đánh giá tâm lý chống tái phạm trước mãn hạn | 2 | Archetype |
| 199 | `EVT_NO_LATE_10` | `LATE` | `NORMAL` | NO | Trả chìa khóa phòng riêng & chia tay cán bộ | 2 | Archetype |
| 200 | `EVT_NO_ANY_01` | `ANY` | `NORMAL` | NO | Sự cố nhỏ trong phòng giặt chung | 2 | Archetype |
| 201 | `EVT_NO_ANY_02` | `ANY` | `NORMAL` | NO | Cảm giác cô lập dù điều kiện vật chất tốt | 2 | Archetype |
| 202 | `EVT_NO_ANY_03` | `ANY` | `NORMAL` | NO | Đợt kiểm tra ngẫu nhiên chất kích thích | 2 | Archetype |
| 203 | `EVT_NO_ANY_04` | `ANY` | `NORMAL` | NO | Mượn sách chuyên ngành từ thư viện thành phố | 2 | Archetype |
| 204 | `EVT_NO_ANY_05` | `ANY` | `NORMAL` | NO | Lỡ tay làm hỏng dụng cụ trong xưởng thực hành | 2 | Archetype |
| 205 | `EVT_NO_ANY_06` | `ANY` | `NORMAL` | NO | Ngày tuyết rơi dày hủy hoạt động ngoài trời | 2 | Archetype |
| 206 | `EVT_NO_POST_01` | `POST_RELEASE` | `HIGH` | NO | Nhận căn hộ hỗ trợ chuyển tiếp từ NAV | 2 | Archetype |
| 207 | `EVT_NO_POST_02` | `POST_RELEASE` | `NORMAL` | NO | Ngày đầu đi làm chính thức sau đào tạo nghề | 2 | Archetype |
| 208 | `EVT_NO_POST_03` | `POST_RELEASE` | `NORMAL` | NO | Duy trì buổi gặp nhóm hỗ trợ cộng đồng | 2 | Archetype |
| 209 | `EVT_NO_POST_04` | `POST_RELEASE` | `NORMAL` | NO | Tự chủ tài chính sau 1 năm tự do | 2 | Archetype |
| 210 | `EVT_ALL_EARLY_01` | `EARLY` | `NORMAL` | Chung (4 nước) | Đêm đầu tiên nghe tiếng còi báo động xa xa | 2 | Archetype |
| 211 | `EVT_ALL_EARLY_02` | `EARLY` | `NORMAL` | Chung (4 nước) | Lập danh sách đồ dùng cần mua dài hạn | 2 | Archetype |
| 212 | `EVT_ALL_EARLY_03` | `EARLY` | `NORMAL` | Chung (4 nước) | Lời khuyên từ một phạm nhân sắp mãn hạn | 2 | Archetype |
| 213 | `EVT_ALL_EARLY_04` | `EARLY` | `NORMAL` | Chung (4 nước) | Bắt đầu thói quen viết nhật ký thụ án | 2 | Archetype |
| 214 | `EVT_ALL_TAG_01` | `MID` | `HIGH` | Chung (4 nước) | Bị quản giáo đưa vào diện theo dõi đặc biệt | 2 | Archetype |
| 215 | `EVT_ALL_TAG_02` | `MID` | `HIGH` | Chung (4 nước) | Đàn anh máu mặt tìm đến thử lửa | 2 | Archetype |
| 216 | `EVT_ALL_TAG_03` | `LATE` | `HIGH` | Chung (4 nước) | Hồ sơ giảm án bị soi kỹ vì tiền sử bạo lực | 2 | Archetype |
| 217 | `EVT_ALL_TAG_04` | `MID` | `NORMAL` | Chung (4 nước) | Được giao làm phụ trách thư viện / kho đồ | 2 | Archetype · +TRUSTED_INMATE |
| 218 | `EVT_ALL_TAG_05` | `MID` | `NORMAL` | Chung (4 nước) | Được ưu tiên suất khám y tế & nghỉ ngơi | 2 | Archetype |
| 219 | `EVT_ALL_TAG_06` | `LATE` | `HIGH` | Chung (4 nước) | Tên bạn xuất hiện trong danh sách gương cải tạo | 2 | Archetype |
| 220 | `EVT_ALL_TAG_07` | `MID` | `HIGH` | Chung (4 nước) | Băng đảng yêu cầu đóng góp quỹ hoạt động | 2 | Archetype |
| 221 | `EVT_ALL_TAG_08` | `LATE` | `HIGH` | Chung (4 nước) | Phe đối địch phục kích ngoài hành lang | 2 | Archetype |
| 222 | `EVT_ALL_TAG_09` | `LATE` | `HIGH` | Chung (4 nước) | Đàn em cũ tìm đến lôi kéo quay lại băng | 2 | Archetype · -DEBT_TO_GANG, +GANG_PROTECTION, -DEBT_TO_GANG |
| 223 | `EVT_ALL_TAG_10` | `MID` | `HIGH` | Chung (4 nước) | Bị cô lập hoàn toàn trong nhà ăn | 2 | Archetype |
| 224 | `EVT_ALL_TAG_11` | `LATE` | `HIGH` | Chung (4 nước) | Lời đe dọa ngầm trước ngày ra trại | 2 | Archetype |
| 225 | `EVT_ALL_TAG_12` | `MID` | `NORMAL` | Chung (4 nước) | Nỗi trống trải vào ngày lễ không có người thăm | 2 | Archetype |
| 226 | `EVT_ALL_TAG_13` | `LATE` | `NORMAL` | Chung (4 nước) | Bức thư bất ngờ xin hàn gắn từ người thân cũ | 2 | Archetype |
| 227 | `EVT_ALL_TAG_14` | `MID` | `NORMAL` | Chung (4 nước) | Bạn tù nhờ viết đơn khiếu nại & đọc tài liệu | 2 | Archetype |
| 228 | `EVT_ALL_TAG_15` | `LATE` | `NORMAL` | Chung (4 nước) | Chứng chỉ học tập mở ra cơ hội việc làm sớm | 2 | Archetype |
| 229 | `EVT_ALL_TAG_16` | `LATE` | `HIGH` | Chung (4 nước) | Bị biệt lập an ninh sau vụ bạo loạn năm xưa | 2 | Archetype |
| 230 | `EVT_ALL_STANCE_01` | `MID` | `NORMAL` | Chung (4 nước) | Vượt chỉ tiêu lao động nặng nhận thưởng nóng | 2 | Archetype |
| 231 | `EVT_ALL_STANCE_02` | `MID` | `NORMAL` | Chung (4 nước) | Đau lưng mãn tính do bê vác quá sức | 2 | Archetype |
| 232 | `EVT_ALL_STANCE_03` | `MID` | `NORMAL` | Chung (4 nước) | Đồng đội lao động gặp khó khăn cần phụ giúp | 2 | Archetype |
| 233 | `EVT_ALL_STANCE_04` | `MID` | `NORMAL` | Chung (4 nước) | Tránh được một vụ xô xát nhờ sống kín tiếng | 2 | Archetype |
| 234 | `EVT_ALL_STANCE_05` | `MID` | `NORMAL` | Chung (4 nước) | Bị hiểu nhầm là yếu thế do quá im lặng | 2 | Archetype |
| 235 | `EVT_ALL_STANCE_06` | `ANY` | `NORMAL` | Chung (4 nước) | Tìm thấy góc yên tĩnh hiếm hoi trong trại | 2 | Archetype |
| 236 | `EVT_ALL_STANCE_07` | `MID` | `NORMAL` | Chung (4 nước) | Nắm được tin nội bộ sớm nhờ quan hệ rộng | 2 | Archetype |
| 237 | `EVT_ALL_STANCE_08` | `MID` | `NORMAL` | Chung (4 nước) | Bị kéo vào cuộc tranh cãi giữa hai người quen | 2 | Archetype |
| 238 | `EVT_ALL_STANCE_09` | `ANY` | `NORMAL` | Chung (4 nước) | Nhận quà nhỏ cảm ơn từ mạng lưới bạn tù | 2 | Archetype |
| 239 | `EVT_ALL_STANCE_10` | `MID` | `NORMAL` | Chung (4 nước) | Đạt điểm cao trong kỳ kiểm tra kiến thức | 2 | Archetype |
| 240 | `EVT_ALL_STANCE_11` | `MID` | `NORMAL` | Chung (4 nước) | Bị chê cười là "mọt sách" trong buồng giam | 2 | Archetype |
| 241 | `EVT_ALL_STANCE_12` | `ANY` | `NORMAL` | Chung (4 nước) | Cơ hội tham gia dự án đọc sách & viết bài | 2 | Archetype |
| 242 | `EVT_ALL_STAT_01` | `ANY` | `HIGH` | Chung (4 nước) | Tài khoản lưu ký cạn sạch không còn một xu | 2 | Archetype |
| 243 | `EVT_ALL_STAT_02` | `ANY` | `NORMAL` | Chung (4 nước) | Dư dả tiền lưu ký — Tầm ngắm của kẻ xấu | 2 | Archetype |
| 244 | `EVT_ALL_STAT_03` | `ANY` | `NORMAL` | Chung (4 nước) | Uy tín cao — Được mời đứng ra phân xử mâu thuẫn | 2 | Archetype |
| 245 | `EVT_ALL_STAT_04` | `ANY` | `NORMAL` | Chung (4 nước) | Thể lực sung mãn sau thời gian rèn luyện bền bỉ | 2 | Archetype |
| 246 | `EVT_ALL_POST_01` | `POST_RELEASE` | `NORMAL` | Chung (4 nước) | Mối quan hệ tình cảm mới sau ngày tự do | 2 | Archetype |
| 247 | `EVT_ALL_POST_02` | `POST_RELEASE` | `NORMAL` | Chung (4 nước) | Cơn ác mộng nửa đêm tưởng vẫn còn trong xà lim | 2 | Archetype |
| 248 | `EVT_ALL_POST_03` | `POST_RELEASE` | `NORMAL` | Chung (4 nước) | Gặp lại bạn tù cũ tình cờ trên phố | 2 | Archetype |
| 249 | `EVT_ALL_POST_04` | `POST_RELEASE` | `HIGH` | Chung (4 nước) | Kỷ niệm tròn 1 năm tự do không tái phạm | 2 | Archetype |

### Chi tiết nội dung & lựa chọn từng sự kiện

#### 1. `EVT_CELL_US_01` — Tháng 1 — Cửa sắt khép lại & ánh mắt dò xét (`EARLY` · `MANDATORY`)
- **Mô tả:** Tiếng khóa sập vang dội. Trong dãy buồng giam ồn ào của Mỹ, người đàn ông bặm trợn nằm giường tầng dưới hất hàm hỏi bạn có thuốc lá, tiền mặt hay 'hàng' gì mang theo không.
- **Điều kiện:** `{"allOf":[{"countries":["US"]},{"minServedMonths":1},{"maxServedMonths":1}]}`
  - **[0]** Giữ im lặng, quan sát xung quanh và không vội trả lời — effects: `{"stats":{"sanity":-3,"respect":-2}}` | archetype: `{"PRAGMATIC_SURVIVOR":2,"CALCULATING":1}`
  - **[1]** Bật lại thẳng thừng, tuyên bố không nộp thứ gì — effects: `{"stats":{"health":-10,"respect":8,"sanity":2}}` | tags: `{"add":["VIOLENT_REPUTATION"]}` | archetype: `{"DEFIANT":2}`
  - **[2]** Chủ động chia một ít funds/đồ nhỏ để đổi lấy chỗ ngủ yên ổn — effects: `{"stats":{"funds":-20,"sanity":4,"respect":2}}` | archetype: `{"CALCULATING":2,"PRAGMATIC_SURVIVOR":1}`

#### 2. `EVT_CELL_US_02` — Tháng 2 — Luật bất thành văn của khu giam (`EARLY` · `MANDATORY`)
- **Mô tả:** Sang tháng thứ hai, nhóm cầm đầu phân chia khu vực ngồi sinh hoạt và ra hiệu bạn phải dọn dẹp khu rửa mặt chung mỗi sáng.
- **Điều kiện:** `{"allOf":[{"countries":["US"]},{"minServedMonths":2},{"maxServedMonths":2}]}`
  - **[0]** Chấp hành phần việc được giao và giữ nề nếp gọn gàng — effects: `{"stats":{"health":-3,"rehab":4,"sanity":-2}}` | archetype: `{"DISCIPLINED":2,"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Đàm phán chia ca công bằng với người cùng phòng mới vào — effects: `{"stats":{"funds":-10,"respect":4,"sanity":2}}` | archetype: `{"CALCULATING":2,"DISCIPLINED":1}`
  - **[2]** Phản đối công khai cách phân chia thiên vị — effects: `{"stats":{"health":-5,"respect":5,"sanity":-3}}` | archetype: `{"DEFIANT":2}`

#### 3. `EVT_CELL_US_03` — Tháng 3 — Ngã rẽ đầu tiên sau cú sốc nhập trại (`EARLY` · `MANDATORY`)
- **Mô tả:** Hết quý đầu tiên, ranh giới giữa các nhóm sinh hoạt trong khu giam lộ rõ. Một bạn tù lớn tuổi gợi ý bạn chọn hướng đi dài hơi.
- **Điều kiện:** `{"allOf":[{"countries":["US"]},{"minServedMonths":3},{"maxServedMonths":3}]}`
  - **[0]** Tập trung hồ sơ cải tạo, tránh xa mọi tranh chấp — effects: `{"stats":{"rehab":5,"sanity":4,"respect":-3}}` | archetype: `{"DISCIPLINED":2}`
  - **[1]** Giữ thế trung lập linh hoạt, tùy cơ ứng biến — effects: `{"stats":{"sanity":3,"respect":2}}` | archetype: `{"PRAGMATIC_SURVIVOR":2,"CALCULATING":1}`

#### 4. `EVT_CELL_VN_01` — Tháng 1 — Nhận chỗ nằm & làm quen buồng giam (`EARLY` · `MANDATORY`)
- **Mô tả:** Bước vào buồng giam tập thể tại Việt Nam, bạn được chỉ vị trí trên bệ gạch và nghe phổ biến các quy tắc sinh hoạt chung của phòng.
- **Điều kiện:** `{"allOf":[{"countries":["VN"]},{"minServedMonths":1},{"maxServedMonths":1}]}`
  - **[0]** Nghiêm túc lắng nghe, xếp gọn tư trang đúng quy định — effects: `{"stats":{"rehab":6,"sanity":2}}` | archetype: `{"DISCIPLINED":2}`
  - **[1]** Im lặng chào hỏi chừng mực, quan sát nếp phòng — effects: `{"stats":{"sanity":3,"respect":1}}` | archetype: `{"PRAGMATIC_SURVIVOR":2}`
  - **[2]** Tỏ vẻ bất mãn, gắt gỏng khi bị sắp xếp chỗ nằm chật chội — effects: `{"stats":{"health":-5,"respect":5,"rehab":-4}}` | archetype: `{"DEFIANT":2}`

#### 5. `EVT_CELL_VN_02` — Tháng 2 — Phân công trực buồng & chia sẻ khẩu phần (`EARLY` · `MANDATORY`)
- **Mô tả:** Sang tháng thứ hai, buồng giam luân phiên trực vệ sinh và chia sẻ đồ ăn tiếp tế/căn-tin giữa những người cùng phòng.
- **Điều kiện:** `{"allOf":[{"countries":["VN"]},{"minServedMonths":2},{"maxServedMonths":2}]}`
  - **[0]** Nhận phần trực khó và hỗ trợ người lớn tuổi trong phòng — effects: `{"stats":{"health":-4,"respect":7,"rehab":4}}` | archetype: `{"DISCIPLINED":1,"DEFIANT":1}`
  - **[1]** Trao đổi khéo léo để hoán đổi ca trực cho hợp lịch sinh hoạt — effects: `{"stats":{"funds":-10,"sanity":4,"rehab":2}}` | archetype: `{"CALCULATING":2,"PRAGMATIC_SURVIVOR":1}`

#### 6. `EVT_CELL_VN_03` — Tháng 3 — Định hình nếp cải tạo ban đầu (`EARLY` · `MANDATORY`)
- **Mô tả:** Ba tháng trôi qua, bạn đã quen tiếng kẻng báo thức và nhịp sinh hoạt tập thể. Đã đến lúc chọn cách đi đường dài.
- **Điều kiện:** `{"allOf":[{"countries":["VN"]},{"minServedMonths":3},{"maxServedMonths":3}]}`
  - **[0]** Kiên trì giữ kỷ luật, hướng tới xếp loại cải tạo tốt — effects: `{"stats":{"rehab":6,"sanity":3}}` | archetype: `{"DISCIPLINED":2}`
  - **[1]** Giữ thế cân bằng, vừa giữ sức vừa nắm bắt cơ hội — effects: `{"stats":{"health":2,"respect":3}}` | archetype: `{"CALCULATING":1,"PRAGMATIC_SURVIVOR":1}`

#### 7. `EVT_CELL_SV_01` — Tháng 1 — Không khí ngột ngạt dưới chế độ khẩn cấp (`EARLY` · `MANDATORY`)
- **Mô tả:** Trong không gian chật chội và căng thẳng cao độ tại El Salvador, mọi cử động đều bị giám sát gắt gao và áp lực từ các nhóm giam giữ đè nặng.
- **Điều kiện:** `{"allOf":[{"countries":["SV"]},{"minServedMonths":1},{"maxServedMonths":1}]}`
  - **[0]** Nép sát góc buồng, giữ im lặng tuyệt đối để tránh chú ý — effects: `{"stats":{"sanity":-4,"health":-3}}` | archetype: `{"PRAGMATIC_SURVIVOR":2}`
  - **[1]** Đáp trả cứng rắn khi bị chèn ép giành chỗ đứng — effects: `{"stats":{"health":-12,"respect":8,"sanity":-2}}` | tags: `{"add":["VIOLENT_REPUTATION"]}` | archetype: `{"DEFIANT":2}`
  - **[2]** Quan sát kỹ quy luật ngầm và tìm cách thích nghi nhanh — effects: `{"stats":{"sanity":-2,"rehab":2}}` | archetype: `{"CALCULATING":2,"PRAGMATIC_SURVIVOR":1}`

#### 8. `EVT_CELL_SV_02` — Tháng 2 — Tranh giành nguồn lực tối thiểu (`EARLY` · `MANDATORY`)
- **Mô tả:** Khẩu phần ít ỏi và không gian bí bách khiến mâu thuẫn dễ bùng phát chỉ vì một chút nước uống hay chỗ tựa lưng.
- **Điều kiện:** `{"allOf":[{"countries":["SV"]},{"minServedMonths":2},{"maxServedMonths":2}]}`
  - **[0]** Nhường phần nhỉnh hơn cho người kiệt sức để đổi sự bình yên — effects: `{"stats":{"health":-4,"respect":4,"sanity":2}}` | archetype: `{"PRAGMATIC_SURVIVOR":1,"CALCULATING":1}`
  - **[1]** Giữ chặt phần của mình, không nhân nhượng thêm — effects: `{"stats":{"health":-6,"funds":-10,"sanity":-3}}` | archetype: `{"DEFIANT":1,"PRAGMATIC_SURVIVOR":1}`

#### 9. `EVT_CELL_SV_03` — Tháng 3 — Vượt qua quý đầu khắc nghiệt (`EARLY` · `MANDATORY`)
- **Mô tả:** Ba tháng đầu tiên khép lại. Bạn đã phần nào làm quen với nhịp sống khắc nghiệt và sức ép liên tục của hệ thống.
- **Điều kiện:** `{"allOf":[{"countries":["SV"]},{"minServedMonths":3},{"maxServedMonths":3}]}`
  - **[0]** Giữ nhịp kỷ luật cá nhân, tập trung bảo toàn sức khỏe — effects: `{"stats":{"health":4,"sanity":3,"rehab":3}}` | archetype: `{"DISCIPLINED":2,"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Tập trung xoay xở mọi nguồn lực sẵn có để tồn tại — effects: `{"stats":{"funds":-10,"sanity":4,"respect":3}}` | archetype: `{"CALCULATING":2}`

#### 10. `EVT_CELL_NO_01` — Tháng 1 — Chìa khóa phòng riêng & nhịp sống mới (`EARLY` · `MANDATORY`)
- **Mô tả:** Khác với hình dung về nhà tù truyền thống, bạn nhận phòng riêng có cửa sổ và được cán bộ trao đổi cởi mở về nếp sinh hoạt tại Na Uy.
- **Điều kiện:** `{"allOf":[{"countries":["NO"]},{"minServedMonths":1},{"maxServedMonths":1}]}`
  - **[0]** Lập thời gian biểu sinh hoạt, đọc sách và rèn luyện đều đặn — effects: `{"stats":{"rehab":6,"sanity":6}}` | archetype: `{"DISCIPLINED":2}`
  - **[1]** Hỏi kỹ cán bộ về quyền lợi, học tập và hỗ trợ tái hòa nhập — effects: `{"stats":{"rehab":4,"sanity":5}}` | archetype: `{"CALCULATING":2,"DISCIPLINED":1}`
  - **[2]** Dành thời gian yên tĩnh trong phòng riêng để tự cân bằng — effects: `{"stats":{"sanity":7,"health":2}}` | archetype: `{"PRAGMATIC_SURVIVOR":2}`

#### 11. `EVT_CELL_NO_02` — Tháng 2 — Sinh hoạt đơn vị & không gian đối thoại (`EARLY` · `MANDATORY`)
- **Mô tả:** Trong các buổi sinh hoạt chung của đơn vị, mọi người tự nấu ăn và trao đổi ý kiến về việc giữ trật tự, tôn trọng ranh giới cá nhân.
- **Điều kiện:** `{"allOf":[{"countries":["NO"]},{"minServedMonths":2},{"maxServedMonths":2}]}`
  - **[0]** Góp ý thẳng thắn khi thấy cách phân chia chưa hợp lý — effects: `{"stats":{"sanity":4,"rehab":3}}` | archetype: `{"DEFIANT":1,"CALCULATING":1}`
  - **[1]** Hòa đồng vừa phải, cùng nấu ăn và giữ bầu không khí nhẹ nhàng — effects: `{"stats":{"sanity":6,"health":3}}` | archetype: `{"PRAGMATIC_SURVIVOR":1,"DISCIPLINED":1}`

#### 12. `EVT_CELL_NO_03` — Tháng 3 — Xác lập hướng đi cho chặng thụ án (`EARLY` · `MANDATORY`)
- **Mô tả:** Sau 3 tháng ổn định tại cơ sở cải huấn, bạn bắt đầu định hình rõ hơn việc mình muốn tập trung vào đâu trước khi bước sang giai đoạn tiếp theo.
- **Điều kiện:** `{"allOf":[{"countries":["NO"]},{"minServedMonths":3},{"maxServedMonths":3}]}`
  - **[0]** Theo đuổi mục tiêu học tập và cải thiện lý lịch dài hạn — effects: `{"stats":{"rehab":6,"sanity":5}}` | archetype: `{"DISCIPLINED":2,"CALCULATING":1}`
  - **[1]** Giữ nhịp sống chừng mực, lắng nghe thêm trước khi quyết định — effects: `{"stats":{"sanity":5,"rehab":3}}` | archetype: `{"PRAGMATIC_SURVIVOR":2}`

#### 13. `EVT_NO_EARLY_01` — Ngày đầu tại nhà tù mở (`EARLY` · `HIGH`)
- **Mô tả:** Phòng giam tiện nghi như ký túc xá với cửa sổ thoáng đãng và chìa khóa phòng riêng. Quản giáo mời bạn dùng cà phê và trao đổi về kế hoạch cải tạo.
- **Điều kiện:** `{"allOf":[{"countries":["NO"]},{"minServedMonths":4},{"maxServedMonths":6}]}`
  - **[0]** Làm quen không gian và sinh hoạt điều độ — effects: `{"stats":{"sanity":15,"health":5}}`
  - **[1]** Đăng ký thẻ thư viện và phòng máy tính — effects: `{"stats":{"rehab":15,"sanity":10}}`

#### 14. `EVT_NO_EARLY_02` — Định hướng nghề nghiệp cùng quản giáo (`EARLY` · `NORMAL`)
- **Mô tả:** Cán bộ hướng nghiệp đề xuất bạn chọn một phân xưởng thực hành chuyên sâu chuẩn bị cho ngày tái hòa nhập.
- **Điều kiện:** `{"allOf":[{"countries":["NO"]},{"minServedMonths":4},{"maxServedMonths":12}]}`
  - **[0]** Xưởng mộc nội thất cao cấp — effects: `{"stats":{"funds":80,"health":5,"rehab":10}}`
  - **[1]** Lớp lập trình và quản trị mạng — effects: `{"stats":{"rehab":20,"sanity":10}}`

#### 15. `EVT_VN_EARLY_01` — Học tập nội quy & cải tạo đầu khóa (`EARLY` · `HIGH`)
- **Mô tả:** Đợt sinh hoạt chính trị và học tập nội quy giam giữ kéo dài một tuần. Giám thị kiểm tra mức độ ghi nhớ quy chế và ý thức nhận tội.
- **Điều kiện:** `{"allOf":[{"countries":["VN"]},{"minServedMonths":4},{"maxServedMonths":6}]}`
  - **[0]** Tập trung học thuộc lòng và chấp hành nghiêm túc — effects: `{"stats":{"rehab":15,"sanity":-5}}` | tags: `{"add":["GOOD_CONDUCT"]}`
  - **[1]** Học đối phó, giữ sức làm quen nếp sống — effects: `{"stats":{"health":5,"respect":5}}`

#### 16. `EVT_FOOD_01` — Bữa ăn ôi thiu (`ANY` · `NORMAL`)
- **Mô tả:** Thức ăn hôm nay bốc mùi chua nồng và biến chất. Cơ thể cồn cào vì đói nhưng nếu nuốt vào sẽ nguy cơ ngộ độc nghiêm trọng.
- **Điều kiện:** `{"allOf":[{"countries":["SV","US"]}]}`
  - **[0]** Bỏ bữa, chấp nhận nhịn đói — effects: `{"stats":{"health":-5,"sanity":-5}}`
  - **[1]** Dùng Funds mua mì gói tại canteen — effects: `{"stats":{"funds":-15,"sanity":5}}`
  - **[2]** Cố nuốt hết khẩu phần để duy trì sức lực — effects: `{"stats":{"health":-20,"sanity":-10}}`

#### 17. `EVT_MED_01` — Đợt khám y tế & cấp phát thuốc định kỳ (`ANY` · `HIGH`)
- **Mô tả:** Bác sĩ trại giam đi kiểm tra các buồng có phạm nhân suy kiệt thể lực. Cơ hội để bạn xin thuốc đặc trị hoặc điều trị ngoại trú.
- **Điều kiện:** `{"allOf":[{"maxHealth":45}]}`
  - **[0]** Xin thuốc điều trị cơ bản của trại — effects: `{"stats":{"health":15,"sanity":5}}`
  - **[1]** Chi 60 Funds bồi dưỡng y tá để nhận phác đồ tốt — effects: `{"stats":{"funds":-60,"health":25,"sanity":10}}`

#### 18. `EVT_WORK_01` — Sự cố máy móc tại xưởng (`MID` · `NORMAL`)
- **Mô tả:** Dây chuyền cán gỗ rung lắc dữ dội. Một phạm nhân trẻ đứng cạnh bị kẹt tay áo vào bánh răng.
- **Điều kiện:** `{"allOf":[{"stance":"HARD_LABOR"}]}`
  - **[0]** Lao vào ngắt cầu dao cứu người — effects: `{"stats":{"health":-10,"respect":15,"rehab":10}}`
  - **[1]** Lùi lại bảo toàn bản thân — effects: `{"stats":{"sanity":-10,"respect":-5}}`

#### 19. `EVT_VN_MID_01` — Tăng ca xưởng may / đan lát (`MID` · `NORMAL`)
- **Mô tả:** Xưởng gia công nhận đơn hàng mây tre đan xuất khẩu lớn trước thời hạn, cần phạm nhân tình nguyện làm thêm ca tối.
- **Điều kiện:** `{"allOf":[{"countries":["VN"]},{"minServedMonths":13},{"maxServedMonths":48}]}`
  - **[0]** Đăng ký tăng ca cật lực — effects: `{"stats":{"rehab":10,"funds":50,"health":-8}}`
  - **[1]** Nghỉ ngơi theo tiêu chuẩn, từ chối làm thêm — effects: `{"stats":{"health":5,"sanity":5}}`

#### 20. `EVT_VN_MID_02` — Ngày thăm nuôi gia đình (`MID` · `HIGH`)
- **Mô tả:** Cán bộ gọi tên bạn ra nhà thăm gặp. Người thân vượt hàng trăm cây số mang theo giỏ đồ ăn tự nấu và thuốc men.
- **Điều kiện:** `{"allOf":[{"countries":["VN"]},{"minServedMonths":13},{"minFamilySupport":1}]}`
  - **[0]** Động viên người thân và nhận trọn tiếp tế — effects: `{"stats":{"sanity":20,"health":10,"funds":80}}`
  - **[1]** Chia bớt phần ăn cho bạn tù cùng buồng — effects: `{"stats":{"sanity":15,"respect":15,"funds":40}}`

#### 21. `EVT_FAM_01` — Bức thư đoạn tuyệt (`MID` · `HIGH`)
- **Mô tả:** Người thân gửi phong bì dán kín: lá thư thông báo họ không thể tiếp tục chờ đợi bạn và muốn chấm dứt mọi liên lạc.
- **Điều kiện:** `{"allOf":[{"minServedMonths":18},{"minFamilySupport":1}]}`
  - **[0]** Chấp nhận sự thật, tập trung cải tạo — effects: `{"stats":{"sanity":-15,"rehab":10},"flags":{"familySupport":-1}}` | tags: `{"add":["FAMILY_ALIENATED"]}`
  - **[1]** Suy sụp, buông thả bản thân — effects: `{"stats":{"sanity":-30,"health":-10,"rehab":-10},"flags":{"familySupport":-1}}` | tags: `{"add":["FAMILY_ALIENATED"]}`

#### 22. `EVT_GANG_01` — Lời mời gia nhập băng đảng (`MID` · `HIGH`)
- **Mô tả:** Đại diện băng nhóm quyền lực đặt bao thuốc lá ngoại lên bàn, đề nghị bạn nhập hội để nhận bảo kê tuyệt đối.
- **Điều kiện:** `{"allOf":[{"countries":["US","SV"]},{"gangTier":0},{"minRespect":25}]}`
  - **[0]** Đồng ý gia nhập và tuyên thệ bảo vệ băng — effects: `{"stats":{"respect":25,"rehab":-15},"flags":{"gangTier":1}}` | tags: `{"add":["GANG_MEMBER"],"intensity":1}`
  - **[1]** Từ chối lịch sự, giữ thế độc lập — effects: `{"stats":{"respect":-10,"sanity":5}}`

#### 23. `EVT_GANG_02` — Thử thách lên hàng tay chân (`MID` · `HIGH`)
- **Mô tả:** Trùm phân khu muốn bạn đứng ra xử lý kẻ nợ tiền lưu ký để thử thách lòng trung thành và thăng lên hàng ngũ cốt cán.
- **Điều kiện:** `{"allOf":[{"countries":["US","SV"]},{"gangTier":1},{"minRespect":60},{"minServedMonths":24}]}`
  - **[0]** Thẳng tay trừng phạt con nợ — effects: `{"stats":{"respect":20,"rehab":-20},"flags":{"gangTier":2,"strikes":1}}` | tags: `{"add":["GANG_MEMBER"],"intensity":2}`
  - **[1]** Tìm cách hòa giải ngầm, tránh bạo lực — effects: `{"stats":{"funds":-50,"sanity":5,"rehab":5}}`

#### 24. `EVT_GANG_03` — Tranh ngôi đầu sỏ khu giam (`LATE` · `HIGH`)
- **Mô tả:** Thủ lĩnh cũ bị chuyển trại, toàn bộ anh em hướng mắt về bạn để tiếp quản vị trí chỉ huy tối cao thế giới ngầm trong trại.
- **Điều kiện:** `{"allOf":[{"countries":["US","SV"]},{"gangTier":2},{"minRespect":85},{"minServedMonths":48}]}`
  - **[0]** Đăng quang thủ lĩnh tối cao khu giam — effects: `{"stats":{"respect":20,"funds":300,"rehab":-30},"flags":{"gangTier":3}}` | tags: `{"add":["GANG_MEMBER"],"intensity":3}`
  - **[1]** Nhường ngôi cho kẻ khác, chuẩn bị mãn hạn — effects: `{"stats":{"respect":-15,"sanity":10,"rehab":15}}` | tags: `{"add":["FORMER_GANG_MEMBER"],"remove":["GANG_MEMBER"]}`

#### 25. `EVT_CONTRA_01` — Đường dây tuồn điện thoại di động (`MID` · `NORMAL`)
- **Mô tả:** Bạn tù rủ bạn góp tiền chung để mua điện thoại mini và sim rác tuồn vào trại gọi về gia đình.
- **Điều kiện:** `{"allOf":[{"countries":["US","VN"]},{"minServedMonths":6}]}`
  - **[0]** Góp 150 Funds mua suất dùng chung — effects: `{"stats":{"funds":-150,"sanity":20,"respect":10}}`
  - **[1]** Từ chối, sợ dính bẫy thanh tra — effects: `{"stats":{"sanity":-5}}`

#### 26. `EVT_RIOT_01` — Bạo loạn toàn trại bùng nổ (`LATE` · `HIGH`)
- **Mô tả:** Xung đột sắc tộc châm ngòi bạo loạn. Còi báo động rú liên hồi, hơi cay mịt mù và các nhóm vũ trang đang lùng sục đối thủ.
- **Điều kiện:** `{"allOf":[{"countries":["US","SV"]},{"minServedMonths":12}]}`
  - **[0]** Cố thủ trong buồng, chèn then cửa — effects: `{"stats":{"health":-10,"sanity":-15}}`
  - **[1]** Lao ra hỗn chiến cùng băng nhóm — effects: `{"stats":{"health":-35,"respect":30},"flags":{"strikes":1}}` | tags: `{"add":["VIOLENT_REPUTATION","RIOT_LEADER"]}`

#### 27. `EVT_VN_AMNESTY_INFO` — Thông báo đợt xét đặc xá sắp tới (`LATE` · `NORMAL`)
- **Mô tả:** Bảng tin trại giam niêm yết tiêu chuẩn đề nghị đặc xá dịp Quốc lễ: phạm nhân cần xếp loại cải tạo tốt (Rehab >= 75) và không còn vi phạm kỷ luật (Strikes === 0).
- **Điều kiện:** `{"allOf":[{"countries":["VN"]},{"minServedMonths":36}]}`
  - **[0]** Ghi nhớ tiêu chuẩn và siết chặt kỷ luật cá nhân — effects: `{"stats":{"rehab":5,"sanity":5}}`

#### 28. `EVT_VN_AMNESTY` — Đặc xá dịp Quốc lễ (`LATE` · `MANDATORY`)
- **Mô tả:** Hội đồng xét duyệt công bố danh sách phạm nhân cải tạo tốt. Nhờ kỷ luật xuất sắc và lao động tích cực, bạn có tên đề xuất.
- **Điều kiện:** `{"allOf":[{"countries":["VN"]},{"minRehab":75},{"maxStrikes":0}]}`
  - **[0]** Viết đơn đề nghị và cam kết tái hòa nhập — effects: `{"stats":{"sanity":25,"rehab":10},"special":{"sentenceReductionPercent":25}}`

#### 29. `EVT_NO_DEGREE` — Học bổng đại học & đào tạo nghề (`ANY` · `NORMAL`)
- **Mô tả:** Chương trình Cử nhân Công nghệ Thông tin từ xa do trường đại học danh tiếng tài trợ toàn phần cho phạm nhân.
- **Điều kiện:** `{"allOf":[{"countries":["NO"]},{"minServedMonths":6}]}`
  - **[0]** Đăng ký khóa học và dùi mài kinh sử — effects: `{"stats":{"rehab":20,"sanity":15,"health":5}}` | tags: `{"add":["REFORM_EDUCATED"]}`
  - **[1]** Từ chối để tập trung làm mộc — effects: `{"stats":{"funds":100,"health":10}}`

#### 30. `EVT_SV_LOCKDOWN` — Thiết quân luật toàn trung tâm giam giữ (`ANY` · `HIGH`)
- **Mô tả:** Quân đội tiến hành trấn áp tổng lực. Toàn bộ phạm nhân bị tước khẩu phần thịt và dồn ép ngồi co cụm trần truồng trên sàn xi măng suốt 72 giờ.
- **Điều kiện:** `{"allOf":[{"countries":["SV"]}]}`
  - **[0]** Cắn răng chịu đựng nhục hình — effects: `{"stats":{"health":-20,"sanity":-15}}`

#### 31. `EVT_SNITCH_01` — Lời đề nghị của sĩ quan điều tra (`MID` · `NORMAL`)
- **Mô tả:** Sĩ quan đề nghị giảm án kèm bảo vệ an toàn nếu bạn đồng ý làm tai mắt báo cáo các lô ma túy tuồn vào trại.
- **Điều kiện:** `{"anyOf":[{"minGangTier":1,"minRehab":40},{"countries":["VN"],"minRehab":50}]}`
  - **[0]** Đồng ý làm chỉ điểm (Trở thành Snitch) — effects: `{"stats":{"rehab":20,"respect":-30,"funds":150},"flags":{"isSnitch":true}}` | tags: `{"add":["SNITCH_KNOWN"]}`
  - **[1]** Từ chối thẳng thừng, giữ luật giang hồ — effects: `{"stats":{"respect":15},"flags":{"strikes":1}}`

#### 32. `EVT_SNITCH_EXPOSED` — Bị phát hiện là kẻ chỉ điểm (`ANY` · `MANDATORY`)
- **Mô tả:** Tin đồn bạn làm tai mắt cho giám thị lan truyền khắp buồng giam. Đêm nay nhóm sát thủ buồng giam mang dao tự chế áp sát bạn.
- **Điều kiện:** `{"allOf":[{"isSnitch":true}]}`
  - **[0]** Chống trả quyết liệt rồi đập cửa cầu cứu — effects: `{"stats":{"health":-35,"sanity":-20,"respect":-30}}` | tags: `{"add":["BETRAYER","SNITCH_KNOWN"]}`
  - **[1]** Dùng toàn bộ tiền tích lũy xin chuyển sang buồng giam bảo vệ — effects: `{"stats":{"funds":-200,"respect":-40,"sanity":5}}` | tags: `{"add":["BETRAYER","SNITCH_KNOWN"]}`

#### 33. `EVT_LEGAL_01` — Tia hy vọng từ luật sư công lý (`LATE` · `HIGH`)
- **Mô tả:** Tổ chức nhân quyền tìm thấy sai phạm nghiêm trọng trong biên bản khám nghiệm hiện trường vụ án năm xưa của bạn.
- **Điều kiện:** `{"allOf":[{"minServedMonths":12}],"anyOf":[{"minFunds":200},{"isWrongful":true}]}`
  - **[0]** Chi trả án phí và ủy quyền nộp đơn kháng cáo — effects: `{"stats":{"funds":-200,"sanity":20},"special":{"sentenceReductionPercent":40,"wrongfulExonerateChance":0.45,"triggerEndingIfExonerated":"EXONERATED"}}`
  - **[1]** Bỏ qua, không tin vào hệ thống tư pháp — effects: `{"stats":{"sanity":-10}}`

#### 34. `EVT_ESC_01` — Bản vẽ hệ thống thông gió (`LATE` · `NORMAL`)
- **Mô tả:** Bản đồ phác thảo đường ống dẫn khí ngầm thoát ra khu rừng tiếp giáp hàng rào phía tây.
- **Điều kiện:** `{"allOf":[{"minSentenceRemaining":24},{"excludedCountries":["NO"]}]}`
  - **[0]** Tổ chức vượt ngục trong đêm mưa bão — effects: `{"special":{"useEscapeFormula":true,"triggerEndingIfSuccess":"ESCAPED","failEffects":{"health":-40,"strikes":2,"solitaryMonths":12,"addSentenceMonths":24}}}`
  - **[1]** Xé vụn tấm bản đồ, không đánh cược mạng sống — effects: `{"stats":{"rehab":10,"sanity":-5}}`

#### 35. `EVT_POST_01` — Cánh cửa tuyển dụng đóng sập (`POST_RELEASE` · `HIGH`)
- **Mô tả:** Bạn vượt qua bài thi tay nghề nhưng nhà tuyển dụng từ chối khi nhìn thấy phần án tích trong lý lịch tư pháp.
- **Điều kiện:** `{"allOf":[{"postReleaseMonth":1}]}`
  - **[0]** Chân thành giãi bày nỗ lực hoàn lương — effects: `{"stats":{"funds":50,"sanity":10}}`
  - **[1]** Bực tức bỏ về, chán chường thực tại — effects: `{"stats":{"sanity":-20,"funds":-20}}`

#### 36. `EVT_POST_02` — Cám dỗ từ người cũ (`POST_RELEASE` · `HIGH`)
- **Mô tả:** Tiền trọ quá hạn. Đàn anh cũ tìm đến rủ tham gia vận chuyển hàng cấm với tiền công hậu hĩnh trả ngay.
- **Điều kiện:** `{"allOf":[{"minPostReleaseMonths":18},{"maxFunds":100}]}`
  - **[0]** Nhắm mắt làm liều để giải quyết cảnh túng quẫn — effects: `{"special":{"triggerRecidivism":true}}`
  - **[1]** Quyết liệt từ chối, giữ trọn nhân phẩm — effects: `{"stats":{"funds":0,"sanity":15}}`

#### 37. `EVT_POST_03` — Tìm thuê phòng trọ (`POST_RELEASE` · `NORMAL`)
- **Mô tả:** Chủ nhà trọ yêu cầu xuất trình CCCD/ID để đăng ký tạm trú và phát hiện bạn vừa mãn hạn tù.
- **Điều kiện:** `{"allOf":[{"minPostReleaseMonths":2},{"maxPostReleaseMonths":6}]}`
  - **[0]** Đóng trước 3 tháng tiền cọc để tạo lòng tin — effects: `{"stats":{"funds":-90,"sanity":5}}`
  - **[1]** Chấp nhận dọn vào xóm trọ đen phức tạp — effects: `{"stats":{"funds":-20,"sanity":-10,"respect":10}}`

#### 38. `EVT_POST_04` — Bữa cơm đoàn tụ gia đình (`POST_RELEASE` · `NORMAL`)
- **Mô tả:** Gia đình tổ chức bữa cơm sum họp đầu tiên sau ngày bạn được tự do, xóa bỏ mọi mặc cảm quá khứ.
- **Điều kiện:** `{"allOf":[{"minFamilySupport":1},{"minPostReleaseMonths":3}]}`
  - **[0]** Chân thành tạ lỗi và chia sẻ dự định tương lai — effects: `{"stats":{"sanity":25,"funds":40},"flags":{"familySupport":1}}`
  - **[1]** Mặc cảm ngượng ngùng, ăn vội rồi rời đi — effects: `{"stats":{"sanity":5}}`

#### 39. `EVT_POST_05` — Cán bộ quản chế kiểm tra đột xuất (`POST_RELEASE` · `NORMAL`)
- **Mô tả:** Sĩ quan quản chế đến nơi làm việc kiểm tra việc chấp hành nghĩa vụ công dân và xét nghiệm chất kích thích.
- **Điều kiện:** `{"allOf":[{"minPostReleaseMonths":6}]}`
  - **[0]** Xuất trình giấy tờ và báo cáo minh bạch — effects: `{"stats":{"sanity":10,"rehab":10}}`
  - **[1]** Tỏ thái độ bức xúc vì bị soi mói — effects: `{"stats":{"sanity":-15},"flags":{"strikes":1}}`

#### 40. `EVT_POST_06` — Đồng nghiệp phát hiện tiền án (`POST_RELEASE` · `NORMAL`)
- **Mô tả:** Một đồng nghiệp tình cờ tra cứu tên bạn trên mạng và xì xào với cả cơ quan về quá khứ tù tội.
- **Điều kiện:** `{"allOf":[{"minPostReleaseMonths":9}]}`
  - **[0]** Đối diện bình tĩnh, chứng minh bằng năng lực lao động — effects: `{"stats":{"sanity":10,"rehab":10}}`
  - **[1]** Xin nghỉ việc vì không chịu nổi áp lực — effects: `{"stats":{"funds":-40,"sanity":-15}}`

#### 41. `EVT_POST_07` — Chương trình vay vốn & học nghề tái hòa nhập (`POST_RELEASE` · `NORMAL`)
- **Mô tả:** Quỹ hỗ trợ người hoàn lương xét duyệt khoản vay ưu đãi lãi suất 0% để bạn mở cửa hàng kinh doanh nhỏ.
- **Điều kiện:** `{"allOf":[{"minPostReleaseMonths":12},{"minRehab":60}]}`
  - **[0]** Nhận gói vay khởi nghiệp và mở tiệm sửa chữa — effects: `{"stats":{"funds":150,"sanity":20,"rehab":15}}`
  - **[1]** Từ chối vay vì ngại gánh nặng nợ nần — effects: `{"stats":{"sanity":5}}`

#### 42. `EVT_SANITY_01` — Ảo giác & Khủng hoảng tâm lý (`ANY` · `MANDATORY`)
- **Mô tả:** Sức khỏe tinh thần suy sụp nghiêm trọng. Đêm xuống, những bóng đen và tiếng thì thầm vô hình khiến bạn hoảng loạn tột độ.
- **Điều kiện:** `{"allOf":[{"maxSanity":19}]}`
  - **[0]** Ngồi thiền, cắn chặt răng tự trấn an bản thân — effects: `{"stats":{"sanity":10,"health":-5}}`
  - **[1]** Mất kiểm soát, đập phá cửa buồng giam gào thét — effects: `{"stats":{"sanity":-10,"health":-15},"flags":{"strikes":1}}`

#### 43. `EVT_EMERGENCY_01` — Nhập bệnh xá cấp cứu (`ANY` · `MANDATORY`)
- **Mô tả:** Thể lực chạm đáy nguy kịch. Cơn sốt cao co giật khiến bạn đổ gục xuống sàn buồng giam và được cáng đi cấp cứu.
- **Điều kiện:** `{"allOf":[{"maxHealth":24}]}`
  - **[0]** Dùng 100 Funds chi trả thuốc đặc trị hồi sức tích cực — effects: `{"stats":{"funds":-100,"health":20}}`
  - **[1]** Chỉ dùng thuốc trợ tim tối thiểu theo diện miễn phí — effects: `{"stats":{"health":10}}`

#### 44. `EVT_BULLY_01` — Bị bắt nạt trong buồng giam (`EARLY` · `HIGH`)
- **Mô tả:** Vì bạn chưa có vị thế, nhóm phạm nhân cũ bắt bạn phải giặt quần áo và dọn dẹp hố xí cho cả phòng.
- **Điều kiện:** `{"allOf":[{"maxRespect":19},{"excludedCountries":["NO"]}]}`
  - **[0]** Cắn răng làm theo để bảo toàn thân thể — effects: `{"stats":{"sanity":-10,"respect":-5}}`
  - **[1]** Chống trả quyết liệt, liều mạng phân tranh — effects: `{"stats":{"health":-20,"respect":15,"sanity":5}}`

#### 45. `EVT_VISIT_01` — Ngày thăm nuôi gia đình (`MID` · `NORMAL`)
- **Mô tả:** Gia đình đến phòng thăm gặp trực tiếp, mang theo lời động viên ấm áp và hỗ trợ tài chính cho tài khoản lưu ký.
- **Điều kiện:** `{"allOf":[{"countries":["US","NO"]},{"minFamilySupport":1}]}`
  - **[0]** Chia sẻ chân thành và nhận khoản tiếp tế — effects: `{"stats":{"sanity":15,"funds":50},"flags":{"familySupport":1}}`

#### 46. `EVT_ILLNESS_01` — Bệnh truyền nhiễm trong khu giam (`ANY` · `NORMAL`)
- **Mô tả:** Dịch cúm mùa và ghẻ lở bùng phát dữ dội khắp các dãy buồng giam thiếu ánh sáng.
- **Điều kiện:** `{"allOf":[{"maxHealth":45}]}`
  - **[0]** Mua thuốc kháng sinh và sát khuẩn đặc trị (80 Funds) — effects: `{"stats":{"funds":-80,"health":10}}`
  - **[1]** Chấp nhận tự điều trị bằng nước muối và sức đề kháng — effects: `{"stats":{"health":-15}}`

#### 47. `EVT_RELIGION_01` — Nhóm cầu nguyện / Thiền định trong trại (`MID` · `NORMAL`)
- **Mô tả:** Tổ chức thiện nguyện tôn giáo đến mở lớp cầu nguyện và hướng dẫn thiền định cho phạm nhân.
- **Điều kiện:** `{"allOf":[{"minServedMonths":12}]}`
  - **[0]** Tham gia thiền định và tìm kiếm sự tĩnh tâm — effects: `{"stats":{"sanity":12,"rehab":8,"respect":-5}}` | tags: `{"add":["GOOD_CONDUCT"]}`
  - **[1]** Từ chối tham gia, ở lại buồng giam nghỉ ngơi — effects: `{"stats":{"sanity":0}}`

#### 48. `EVT_PRERELEASE_01` — Lớp chuẩn bị tái hòa nhập trước mãn hạn (`LATE` · `MANDATORY`)
- **Mô tả:** Chỉ còn dưới 6 tháng thi hành án. Cán bộ hướng nghiệp mời bạn tham gia khóa trang bị kỹ năng sống và lập hồ sơ việc làm.
- **Điều kiện:** `{"allOf":[{"maxSentenceRemaining":6}]}`
  - **[0]** Nghiêm túc tham gia và chuẩn bị hành trang hoàn lương — effects: `{"stats":{"rehab":10,"funds":50,"sanity":10}}`

#### 49. `EVT_POST_00` — Ngày đầu tự do (`POST_RELEASE` · `MANDATORY`)
- **Mô tả:** Cánh cổng sắt trại giam mở ra sau lưng. Ánh nắng ban mai rọi xuống con đường lớn dẫn về thành phố.
- **Điều kiện:** `{"allOf":[{"postReleaseMonth":0}]}`
  - **[0]** Bắt chuyến xe buýt sớm về thẳng nhà gặp gia đình — effects: `{"stats":{"sanity":20},"flags":{"familySupport":1}}`
  - **[1]** Đi bộ lang thang ngắm phố xá, hít thở tự do — effects: `{"stats":{"sanity":15,"funds":-10}}`

#### 50. `EVT_VN_EARLY_02` — Mở sổ lưu ký & mua đồ căng-tin (`EARLY` · `NORMAL`)
- **Mô tả:** Phân trại mở đợt đăng ký sổ lưu ký và mua nhu yếu phẩm đầu tiên cho phạm nhân mới chuyển đội.
- **Điều kiện:** `{"allOf":[{"countries":["VN"]},{"minServedMonths":4},{"maxServedMonths":6}]}`
  - **[0]** Mua đồ vệ sinh và thuốc cơ bản thiết yếu — effects: `{"stats":{"funds":-25,"health":4,"sanity":3}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Tiết kiệm tối đa, chỉ lấy phần cấp phát của trại — effects: `{"stats":{"sanity":-2,"rehab":2}}` | archetype: `{"CALCULATING":1}`
  - **[2]** Mua thêm trà và mì gói chia sẻ với người cùng buồng — effects: `{"stats":{"funds":-45,"respect":6,"sanity":4}}` | archetype: `{"PRAGMATIC_SURVIVOR":1,"CALCULATING":1}`

#### 51. `EVT_VN_EARLY_03` — Phân đội lao động ban đầu (`EARLY` · `HIGH`)
- **Mô tả:** Ban giám thị gọi tên từng phạm nhân để phân về các đội lao động ổn định trong phân trại.
- **Điều kiện:** `{"allOf":[{"countries":["VN"]},{"minServedMonths":4},{"maxServedMonths":6}]}`
  - **[0]** Xin vào xưởng may mặc trong nhà — effects: `{"stats":{"rehab":4,"funds":15,"health":-2}}` | archetype: `{"CALCULATING":1}`
  - **[1]** Xin ra đội nông nghiệp trồng rau, chăn nuôi — effects: `{"stats":{"health":4,"rehab":3,"sanity":3}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[2]** Chấp nhận phân công của cán bộ không ý kiến — effects: `{"stats":{"rehab":6,"sanity":1}}` | archetype: `{"DISCIPLINED":2}`

#### 52. `EVT_VN_EARLY_04` — Họp tổ tự quản buồng giam (`EARLY` · `NORMAL`)
- **Mô tả:** Buối tối, tổ trưởng tự quản triệu tập cuộc họp phân công trực vệ sinh và kiểm điểm nề nếp phòng.
- **Điều kiện:** `{"allOf":[{"countries":["VN"]},{"minServedMonths":4},{"maxServedMonths":8}]}`
  - **[0]** Xung phong nhận ca trực vệ sinh đầu tuần — effects: `{"stats":{"rehab":5,"respect":3,"health":-2}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Ngồi nghe im lặng, làm đúng phần được giao — effects: `{"stats":{"sanity":2,"rehab":2}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[2]** Phản ứng gay gắt khi thấy bị chia việc nặng hơn — effects: `{"stats":{"respect":5,"rehab":-5,"sanity":-2}}` | archetype: `{"DEFIANT":2}`

#### 53. `EVT_VN_EARLY_05` — Khám sức khỏe định kỳ đầu khóa (`EARLY` · `NORMAL`)
- **Mô tả:** Bác sĩ phân trại tổ chức kiểm tra thể lực tổng quát để xếp loại sức khỏe lao động.
- **Điều kiện:** `{"allOf":[{"countries":["VN"]},{"minServedMonths":4},{"maxServedMonths":9}]}`
  - **[0]** Khai báo trung thực các bệnh nền và chấn thương cũ — effects: `{"stats":{"health":6,"sanity":3}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Giấu bệnh để không bị tách khỏi đội lao động hiện tại — effects: `{"stats":{"health":-5,"respect":3,"rehab":2}}` | archetype: `{"DEFIANT":1}`

#### 54. `EVT_VN_MID_03` — Đánh giá xếp loại cải tạo quý (`MID` · `HIGH`)
- **Mô tả:** Hội đồng cán bộ tiến hành chấm điểm thi đua, xếp loại cải tạo định kỳ cho từng phạm nhân.
- **Điều kiện:** `{"allOf":[{"countries":["VN"]},{"minServedMonths":12}]}`
  - **[0]** Nỗ lực hoàn thiện chỉ tiêu để giữ xếp loại Tốt — effects: `{"stats":{"rehab":8,"health":-4,"sanity":2}}` | tags: `{"add":["GOOD_CONDUCT"]}` | archetype: `{"DISCIPLINED":2}`
  - **[1]** Giữ nhịp vừa phải ở mức Trung bình để bảo toàn sức khỏe — effects: `{"stats":{"health":3,"sanity":2,"rehab":1}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 55. `EVT_VN_MID_04` — Đăng ký lớp học nghề cơ khí / điện dân dụng (`MID` · `NORMAL`)
- **Mô tả:** Trại phối hợp trung tâm giáo dục nghề nghiệp mở lớp đào tạo ngắn hạn cấp chứng chỉ sơ cấp.
- **Điều kiện:** `{"allOf":[{"countries":["VN"]},{"minServedMonths":12},{"maxServedMonths":36}]}`
  - **[0]** Theo học nghiêm túc các buổi tối sau giờ lao động — effects: `{"stats":{"rehab":10,"sanity":5,"health":-3}}` | tags: `{"add":["REFORM_EDUCATED"]}` | archetype: `{"DISCIPLINED":2}`
  - **[1]** Từ chối để tập trung tăng ca kiếm thêm tiền lưu ký — effects: `{"stats":{"funds":35,"health":-2}}` | archetype: `{"CALCULATING":1}`

#### 56. `EVT_VN_MID_05` — Tiêu chuẩn gặp thân nhân kéo dài 3 giờ (`MID` · `HIGH`)
- **Mô tả:** Nhờ xếp loại cải tạo tốt, bạn được xét duyệt suất gặp mặt thân nhân kéo dài gấp ba bình thường.
- **Điều kiện:** `{"allOf":[{"countries":["VN"]},{"minRehab":65},{"minFamilySupport":1}]}`
  - **[0]** Dùng trọn thời gian trò chuyện, động viên gia đình yên tâm — effects: `{"stats":{"sanity":14,"rehab":4}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Nhờ gia đình gửi thêm thuốc bổ và tiền lưu ký — effects: `{"stats":{"funds":60,"health":6,"sanity":6}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 57. `EVT_VN_MID_06` — Xét duyệt phòng thăm gặp riêng 24 giờ (`MID` · `HIGH`)
- **Mô tả:** Theo quy định thi hành án, thành tích cải tạo tốt giúp bạn đủ tiêu chuẩn đăng ký phòng thăm gặp riêng.
- **Điều kiện:** `{"allOf":[{"countries":["VN"]},{"hasTag":"GOOD_CONDUCT"},{"minFamilySupport":1}]}`
  - **[0]** Đăng ký suất gặp mặt riêng cùng người thân — effects: `{"stats":{"sanity":18,"health":4,"funds":-20}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Từ chối vì ngại đường xa và chi phí đi lại của gia đình — effects: `{"stats":{"sanity":-3,"rehab":4}}` | archetype: `{"DISCIPLINED":1}`

#### 58. `EVT_VN_MID_07` — Nhận thùng quà tiếp tế vượt định mức (`MID` · `NORMAL`)
- **Mô tả:** Bưu phẩm gia đình gửi vào nặng hơn giới hạn quy định 2 kg tại khâu kiểm tra.
- **Điều kiện:** `{"allOf":[{"countries":["VN"]},{"minFamilySupport":1}]}`
  - **[0]** Ký biên bản gửi trả phần dư đúng quy định trại — effects: `{"stats":{"rehab":5,"sanity":2}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Nhờ một bạn tù không có người thân nhận hộ rồi chia đôi — effects: `{"stats":{"funds":25,"respect":5,"rehab":-4}}` | archetype: `{"CALCULATING":2}`

#### 59. `EVT_VN_MID_08` — Sự cố hụt định mức sản lượng xưởng mây tre (`MID` · `NORMAL`)
- **Mô tả:** Lô nguyên liệu ẩm mốc khiến cả tổ không đạt sản lượng giao khoán trong tuần.
- **Điều kiện:** `{"allOf":[{"countries":["VN"]},{"minServedMonths":10},{"maxServedMonths":40}]}`
  - **[0]** Ở lại làm bù ca tối để cứu chỉ tiêu chung — effects: `{"stats":{"health":-6,"rehab":5,"respect":4}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Chấp nhận báo cáo thiếu hụt và bị hạ bậc thi đua — effects: `{"stats":{"health":2,"rehab":-5,"sanity":-2}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 60. `EVT_VN_MID_09` — Nguy cơ giam buồng kỷ luật 10 ngày (`MID` · `HIGH`)
- **Mô tả:** Sau vi phạm nội quy trước đó, hội đồng kỷ luật gọi bạn lên làm việc để xem xét hình thức xử lý.
- **Điều kiện:** `{"allOf":[{"countries":["VN"]},{"minStrikes":1}]}`
  - **[0]** Viết bản kiểm điểm thành khẩn nhận lỗi và cam kết sửa sai — effects: `{"stats":{"rehab":3,"sanity":-4,"respect":-3}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Cãi lại cán bộ quản giáo vì cho rằng xử phạt quá nặng — effects: `{"stats":{"respect":6,"rehab":-8,"sanity":-5},"flags":{"strikes":1}}` | archetype: `{"DEFIANT":2}`

#### 61. `EVT_VN_MID_10` — Hội thao & văn nghệ dịp lễ lớn trong trại (`MID` · `NORMAL`)
- **Mô tả:** Phân trại tổ chức giải bóng chuyền và đêm văn nghệ hướng về ngày lễ quốc gia.
- **Điều kiện:** `{"allOf":[{"countries":["VN"]},{"minServedMonths":12}]}`
  - **[0]** Đăng ký tham gia đội văn nghệ và bóng chuyền — effects: `{"stats":{"sanity":8,"rehab":5,"health":2}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Đứng ngoài cổ vũ để giữ sức cho tuần lao động mới — effects: `{"stats":{"health":3,"sanity":3}}` | archetype: `{"CALCULATING":1}`

#### 62. `EVT_VN_MID_11` — Dạy chữ cho bạn tù lớn tuổi (`MID` · `NORMAL`)
- **Mô tả:** Một phạm nhân ngoài 60 tuổi cùng buồng không biết đọc, nhờ bạn chỉ cách viết thư gửi về cho cháu.
- **Điều kiện:** `{"allOf":[{"countries":["VN"]},{"minRehab":50}]}`
  - **[0]** Nhận kèm đọc viết mỗi tối sau giờ điểm danh — effects: `{"stats":{"rehab":7,"respect":6,"sanity":5}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Từ chối khéo vì muốn dành thời gian nghỉ ngơi — effects: `{"stats":{"health":2,"sanity":-1}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 63. `EVT_VN_MID_12` — Tranh chấp chỗ phơi quần áo ngoài sân (`MID` · `NORMAL`)
- **Mô tả:** Trời sắp mưa, một phạm nhân phòng bên tự ý gạt đồ của bạn sang một góc để phơi chăn.
- **Điều kiện:** `{"allOf":[{"countries":["VN"]},{"minServedMonths":8}]}`
  - **[0]** Nhường nhịn thu đồ lại tránh to tiếng trước mặt trực ban — effects: `{"stats":{"rehab":3,"respect":-3,"sanity":-2}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Yêu cầu hắn treo lại đúng chỗ một cách cứng rắn — effects: `{"stats":{"respect":6,"health":-3,"rehab":-2}}` | archetype: `{"DEFIANT":1}`

#### 64. `EVT_VN_MID_13` — Đợt phát động viết thư "Gửi lời xin lỗi" (`MID` · `NORMAL`)
- **Mô tả:** Trại phát động phong trào viết thư tự sự nhìn lại lỗi lầm và gửi lời xin lỗi tới gia đình bị hại.
- **Điều kiện:** `{"allOf":[{"countries":["VN"]},{"minServedMonths":15}]}`
  - **[0]** Viết bức thư chân thành bằng tất cả sự day dứt của mình — effects: `{"stats":{"rehab":8,"sanity":6}}` | archetype: `{"DISCIPLINED":2}`
  - **[1]** Viết vài dòng khuôn mẫu cho đủ thủ tục phong trào — effects: `{"stats":{"rehab":1,"sanity":0}}` | archetype: `{"CALCULATING":1}`

#### 65. `EVT_VN_MID_14` — Bạn tù rủ góp tiền mua trà, thuốc lào chui (`MID` · `NORMAL`)
- **Mô tả:** Vài người trong buồng rỉ tai góp tiền nhờ mối quen ngoài khu tăng gia tuồn đồ vào.
- **Điều kiện:** `{"allOf":[{"countries":["VN"]},{"minServedMonths":10}]}`
  - **[0]** Góp chút tiền để giữ hòa khí với anh em trong phòng — effects: `{"stats":{"funds":-25,"respect":5,"rehab":-4}}` | archetype: `{"CALCULATING":1}`
  - **[1]** Từ chối thẳng để giữ hồ sơ cải tạo sạch — effects: `{"stats":{"rehab":5,"respect":-3}}` | archetype: `{"DISCIPLINED":2}`

#### 66. `EVT_VN_MID_15` — Làm việc ngoài trời giữa đợt nắng nóng đỉnh điểm (`MID` · `NORMAL`)
- **Mô tả:** Nhiệt độ ngoài bãi vượt 39 độ C, nhiều người trong đội bắt đầu hoa mắt chóng mặt.
- **Điều kiện:** `{"allOf":[{"countries":["VN"]},{"minServedMonths":10}]}`
  - **[0]** Cố hoàn thành đủ định mức trước khi nghỉ trưa — effects: `{"stats":{"health":-7,"rehab":5,"funds":15}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Xin cán bộ tạm nghỉ y tế, chấp nhận trừ điểm ngày công — effects: `{"stats":{"health":4,"rehab":-3,"sanity":2}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 67. `EVT_VN_MID_16` — Cán bộ hỏi thăm tình hình tư tưởng buồng giam (`MID` · `NORMAL`)
- **Mô tả:** Cán bộ quản giáo gọi riêng bạn ra phòng làm việc hỏi xem trong buồng có tình trạng ma cũ bắt nạt ma mới không.
- **Điều kiện:** `{"allOf":[{"countries":["VN"]},{"minServedMonths":14}]}`
  - **[0]** Trả lời chung chung rằng buồng sinh hoạt bình thường — effects: `{"stats":{"respect":3,"sanity":1}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Phản ánh thẳng thắn tình trạng chèn ép để cán bộ chấn chỉnh — effects: `{"stats":{"rehab":6,"respect":-5,"sanity":3}}` | archetype: `{"DISCIPLINED":1}`

#### 68. `EVT_VN_MID_17` — Thư nhà báo tin người thân ốm nặng (`MID` · `NORMAL`)
- **Mô tả:** Lá thư đóng dấu kiểm duyệt báo tin mẹ ở quê phải nhập viện, gia đình đang xoay xở viện phí.
- **Điều kiện:** `{"allOf":[{"countries":["VN"]},{"minFamilySupport":1}]}`
  - **[0]** Xin gửi lại phần tiền lưu ký tích cóp về phụ gia đình — effects: `{"stats":{"funds":-80,"sanity":6,"rehab":5}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Cắn răng chịu đựng, viết thư động viên và tập trung cải tạo để sớm về — effects: `{"stats":{"sanity":-8,"rehab":4}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 69. `EVT_VN_MID_18` — Đổi tổ lao động sang phân xưởng mới (`MID` · `NORMAL`)
- **Mô tả:** Trại mở rộng xưởng chế biến hạt điều và điều động một số phạm nhân có kinh nghiệm sang phụ trách.
- **Điều kiện:** `{"allOf":[{"countries":["VN"]},{"minServedMonths":18}]}`
  - **[0]** Chấp nhận chuyển sang phân xưởng mới thử sức — effects: `{"stats":{"funds":25,"rehab":4,"health":-3}}` | archetype: `{"CALCULATING":1}`
  - **[1]** Xin ở lại tổ cũ đã quen việc và quen anh em — effects: `{"stats":{"sanity":4,"respect":2}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 70. `EVT_VN_LATE_01` — Đủ mốc xét giảm án — Hoàn thiện hồ sơ lần đầu (`LATE` · `HIGH`)
- **Mô tả:** Hồ sơ thi đua của bạn đủ điều kiện đưa vào danh sách đề nghị xét giảm thời hạn chấp hành án đợt tới.
- **Điều kiện:** `{"allOf":[{"countries":["VN"]},{"minServedMonths":24},{"minRehab":65}]}`
  - **[0]** Nộp đầy đủ giấy xác nhận bồi thường và đơn đề nghị — effects: `{"stats":{"rehab":8,"sanity":8,"funds":-40},"special":{"reduceSentenceRatio":0.15}}` | archetype: `{"DISCIPLINED":2}`
  - **[1]** Chưa đủ tài chính bồi thường, tiếp tục phấn đấu chờ đợt sau — effects: `{"stats":{"rehab":3,"sanity":-4}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 71. `EVT_VN_LATE_02` — Thi đua lập công giai đoạn nước rút (`LATE` · `NORMAL`)
- **Mô tả:** Chỉ còn chưa đầy hai năm nữa là mãn hạn, phân trại phát động đợt thi đua cao điểm cuối năm.
- **Điều kiện:** `{"allOf":[{"countries":["VN"]},{"maxSentenceRemaining":24}]}`
  - **[0]** Đăng ký chỉ tiêu vượt mức để tạo ấn tượng tốt nhất — effects: `{"stats":{"rehab":8,"health":-5,"funds":20}}` | archetype: `{"DISCIPLINED":2}`
  - **[1]** Giữ nhịp đều đặn an toàn, tránh tai nạn lao động phút chót — effects: `{"stats":{"health":3,"sanity":3,"rehab":2}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 72. `EVT_VN_LATE_03` — Cán bộ rà soát hồ sơ đề nghị đặc xá (`LATE` · `NORMAL`)
- **Mô tả:** Nhân dịp lễ lớn, tiểu ban xét duyệt rà soát các phạm nhân không có kỷ luật và chấp hành xuất sắc.
- **Điều kiện:** `{"allOf":[{"countries":["VN"]},{"minRehab":70},{"maxStrikes":0}]}`
  - **[0]** Chủ động bổ sung đầy đủ giấy xác nhận khắc phục hậu quả — effects: `{"stats":{"funds":-50,"rehab":6,"sanity":7}}` | archetype: `{"CALCULATING":1,"DISCIPLINED":1}`
  - **[1]** Để xét theo diện giảm án thông thường, giữ tiền cho ngày về — effects: `{"stats":{"sanity":2,"rehab":2}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 73. `EVT_VN_LATE_04` — Đàn em mới vào xin kinh nghiệm sống trong trại (`LATE` · `NORMAL`)
- **Mô tả:** Một thanh niên trẻ mới nhập trại tỏ ra hoảng loạn, tìm đến bạn hỏi cách trụ vững trong những năm đầu.
- **Điều kiện:** `{"allOf":[{"countries":["VN"]},{"minServedMonths":30}]}`
  - **[0]** Chỉ dẫn cậu ta cách giữ kỷ luật và tránh xa va chạm — effects: `{"stats":{"rehab":5,"respect":5,"sanity":4}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Khuyên cậu ta cách sống thực dụng, đừng tin ai tuyệt đối — effects: `{"stats":{"respect":6,"sanity":1}}` | archetype: `{"CALCULATING":1}`

#### 74. `EVT_VN_LATE_05` — Mất ngủ triền miên trước ngày mãn hạn (`LATE` · `NORMAL`)
- **Mô tả:** Ngày trở về càng gần, bạn càng bồn chồn lo lắng không biết xã hội bên ngoài đã thay đổi ra sao.
- **Điều kiện:** `{"allOf":[{"countries":["VN"]},{"maxSentenceRemaining":12}]}`
  - **[0]** Xin trao đổi tâm lý với cán bộ giáo dục phân trại — effects: `{"stats":{"sanity":8,"rehab":3}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Tự giữ kín trong lòng, đếm từng ngày trôi qua — effects: `{"stats":{"sanity":-6,"health":-2}}` | archetype: `{"DEFIANT":1}`

#### 75. `EVT_VN_LATE_06` — Bị bạn tù ghen ghét gài bẫy trước đợt xét giảm án (`LATE` · `HIGH`)
- **Mô tả:** Một kẻ bất mãn lén nhét bật lửa vào gối của bạn ngay trước giờ kiểm tra buồng.
- **Điều kiện:** `{"allOf":[{"countries":["VN"]},{"hasTag":"GOOD_CONDUCT"},{"maxSentenceRemaining":18}]}`
  - **[0]** Bình tĩnh báo cáo sớm và đề nghị đối chất minh bạch — effects: `{"stats":{"rehab":5,"sanity":2,"respect":-2}}` | archetype: `{"CALCULATING":1,"DISCIPLINED":1}`
  - **[1]** Nóng nảy lao vào xô xát với kẻ gài bẫy — effects: `{"stats":{"health":-6,"respect":6,"rehab":-10},"flags":{"strikes":1}}` | archetype: `{"DEFIANT":2}`

#### 76. `EVT_VN_LATE_07` — Thanh toán tiền công lao động tích lũy (`LATE` · `NORMAL`)
- **Mô tả:** Kế toán phân trại chốt sổ tiền thưởng và phụ cấp lao động tích lũy suốt nhiều năm của bạn.
- **Điều kiện:** `{"allOf":[{"countries":["VN"]},{"maxSentenceRemaining":6}]}`
  - **[0]** Giữ trọn toàn bộ làm vốn liếng ngày bước ra cổng trại — effects: `{"stats":{"funds":90,"sanity":4}}` | archetype: `{"CALCULATING":1}`
  - **[1]** Trích một phần mua quà chia tay anh em cùng buồng — effects: `{"stats":{"funds":55,"respect":7,"sanity":6}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 77. `EVT_VN_LATE_08` — Cấp lại giấy tờ tùy thân trước ngày ra trại (`LATE` · `NORMAL`)
- **Mô tả:** Công an địa phương phối hợp trại giam làm thủ tục cấp căn cước công dân cho phạm nhân sắp mãn hạn.
- **Điều kiện:** `{"allOf":[{"countries":["VN"]},{"maxSentenceRemaining":6}]}`
  - **[0]** Hoàn tất sớm mọi tờ khai và đối chiếu hộ khẩu — effects: `{"stats":{"rehab":5,"sanity":6}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Chủ quan chờ ra ngoài tự làm sau — effects: `{"stats":{"sanity":-3}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 78. `EVT_VN_LATE_09` — Buổi chia tay tổ lao động (`LATE` · `NORMAL`)
- **Mô tả:** Ngày làm việc cuối cùng khép lại, cả tổ đứng quây quần dưới hiên xưởng trước khi bạn chuyển sang khu chờ thả.
- **Điều kiện:** `{"allOf":[{"countries":["VN"]},{"maxSentenceRemaining":3}]}`
  - **[0]** Cảm ơn cán bộ và nhắn anh em cố gắng cải tạo sớm về — effects: `{"stats":{"sanity":8,"respect":4,"rehab":4}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Lặng lẽ thu dọn đồ đạc, không muốn lưu luyến quá khứ — effects: `{"stats":{"sanity":4}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 79. `EVT_VN_LATE_10` — Hội đồng đánh giá nguy cơ tái phạm (`LATE` · `NORMAL`)
- **Mô tả:** Trước khi cấp giấy chứng nhận chấp hành xong án phạt tù, cán bộ phỏng vấn bạn về kế hoạch việc làm.
- **Điều kiện:** `{"allOf":[{"countries":["VN"]},{"maxSentenceRemaining":6}]}`
  - **[0]** Trình bày rõ kế hoạch làm ăn và địa chỉ cư trú ổn định — effects: `{"stats":{"rehab":6,"sanity":5}}` | archetype: `{"DISCIPLINED":1,"CALCULATING":1}`
  - **[1]** Trả lời mơ hồ vì bản thân cũng chưa biết bắt đầu từ đâu — effects: `{"stats":{"sanity":-4}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 80. `EVT_VN_ANY_01` — Kiểm tra đột xuất tư trang buồng giam (`ANY` · `NORMAL`)
- **Mô tả:** Tiếng còi tập trung vang lên bất ngờ, đội trực ban yêu cầu toàn buồng xếp hàng ngoài hành lang để kiểm tra.
- **Điều kiện:** `{"allOf":[{"countries":["VN"]}]}`
  - **[0]** Hợp tác mở tủ đồ gọn gàng, không giấu giếm — effects: `{"stats":{"rehab":4,"sanity":1}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Vội vàng nhét mảnh dao lam nhỏ vào khe gạch — effects: `{"stats":{"sanity":-3,"respect":2,"rehab":-3}}` | archetype: `{"CALCULATING":1}`

#### 81. `EVT_VN_ANY_02` — Mưa bão làm ngập khu vực lao động (`ANY` · `NORMAL`)
- **Mô tả:** Trận mưa lớn kéo dài khiến nước dâng ngập sân xưởng và đường thoát nước bị tắc.
- **Điều kiện:** `{"allOf":[{"countries":["VN"]}]}`
  - **[0]** Xung phong lội mưa khơi thông cống rãnh cùng đội — effects: `{"stats":{"rehab":6,"health":-4,"respect":4}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Ở yên trong buồng chờ nước rút — effects: `{"stats":{"health":2,"sanity":1}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 82. `EVT_VN_ANY_03` — Chia sẻ bữa ăn ngày Tết trong trại (`ANY` · `NORMAL`)
- **Mô tả:** Không khí cuối năm ùa về qua mùi lá dong và nồi bánh chưng nghi ngút khói ở bếp tập thể.
- **Điều kiện:** `{"allOf":[{"countries":["VN"]}]}`
  - **[0]** Quây quần gói bánh và hát vài câu cùng anh em trong buồng — effects: `{"stats":{"sanity":9,"respect":3}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Ngồi lặng một góc nhớ gia đình — effects: `{"stats":{"sanity":-4}}` | archetype: `{"DEFIANT":1}`

#### 83. `EVT_VN_ANY_04` — Bạn cùng phòng lên cơn sốt đêm khuya (`ANY` · `NORMAL`)
- **Mô tả:** Nửa đêm, người nằm cạnh bạn run cầm cập, trán nóng ran và thở dốc.
- **Điều kiện:** `{"allOf":[{"countries":["VN"]}]}`
  - **[0]** Lập tức gọi cửa báo cán bộ trực ban đưa đi trạm xá — effects: `{"stats":{"rehab":5,"respect":5,"sanity":3}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Chia thuốc hạ sốt cá nhân và thức chườm khăn cho đến sáng — effects: `{"stats":{"health":-3,"respect":7,"sanity":2}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 84. `EVT_VN_ANY_05` — Cắt giảm giờ điện do bảo trì lưới điện (`ANY` · `NORMAL`)
- **Mô tả:** Quạt trần ngừng quay giữa buổi trưa oi ả, không khí trong buồng tập thể trở nên đặc quánh.
- **Điều kiện:** `{"allOf":[{"countries":["VN"]}]}`
  - **[0]** Giữ trật tự, nằm yên tiết kiệm sức — effects: `{"stats":{"health":-2,"rehab":3}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Lớn tiếng phàn nàn khiến không khí buồng thêm căng thẳng — effects: `{"stats":{"sanity":-3,"rehab":-3,"respect":2}}` | archetype: `{"DEFIANT":1}`

#### 85. `EVT_VN_ANY_06` — Đọc sách báo tại thư viện phân trại (`ANY` · `NORMAL`)
- **Mô tả:** Chiều Chủ nhật, bạn được phép xuống tủ sách chung của phân trại.
- **Điều kiện:** `{"allOf":[{"countries":["VN"]}]}`
  - **[0]** Tìm đọc sách pháp luật và kỹ năng nghề nghiệp — effects: `{"stats":{"rehab":5,"sanity":4}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Đọc báo thể thao và truyện ngắn để giải tỏa đầu óc — effects: `{"stats":{"sanity":6}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 86. `EVT_VN_POST_01` — Trình diện công an xã/phường sau khi ra tù (`POST_RELEASE` · `HIGH`)
- **Mô tả:** Tuần đầu tiên trở về địa phương, bạn cần mang giấy chứng nhận chấp hành xong án phạt tù ra trình diện.
- **Điều kiện:** `{"allOf":[{"countries":["VN"]},{"postReleaseMonth":1}]}`
  - **[0]** Khai báo đầy đủ, xin hướng dẫn đăng ký lại cư trú — effects: `{"stats":{"rehab":6,"sanity":4}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Trì hoãn vì mặc cảm ánh nhìn của người xung quanh — effects: `{"stats":{"sanity":-5,"rehab":-4}}` | archetype: `{"DEFIANT":1}`

#### 87. `EVT_VN_POST_02` — Vay vốn ưu đãi Ngân hàng CSXH (QĐ 22/2023) (`POST_RELEASE` · `HIGH`)
- **Mô tả:** Chính quyền địa phương thông báo bạn đủ điều kiện tiếp cận gói vay tín dụng ưu đãi cho người chấp hành xong án phạt tù.
- **Điều kiện:** `{"allOf":[{"countries":["VN"]},{"minPostReleaseMonths":6},{"minRehab":55}]}`
  - **[0]** Lập phương án mở tiệm sửa chữa nhỏ và nộp hồ sơ vay — effects: `{"stats":{"funds":180,"sanity":8,"rehab":5}}` | archetype: `{"CALCULATING":1,"DISCIPLINED":1}`
  - **[1]** Ngại thủ tục giấy tờ và sợ gánh nợ nên bỏ qua — effects: `{"stats":{"sanity":-2}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 88. `EVT_VN_POST_03` — Lời xì xào của hàng xóm trong khu phố (`POST_RELEASE` · `NORMAL`)
- **Mô tả:** Đi ngang đầu ngõ, bạn vô tình nghe vài người bàn tán về quãng thời gian bạn từng đi trại.
- **Điều kiện:** `{"allOf":[{"countries":["VN"]},{"minPostReleaseMonths":3},{"maxPostReleaseMonths":12}]}`
  - **[0]** Chủ động gật đầu chào hỏi, chứng minh bằng lối sống tử tế — effects: `{"stats":{"sanity":6,"respect":4}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Cúi mặt đi nhanh về nhà và đóng kín cửa — effects: `{"stats":{"sanity":-7}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 89. `EVT_VN_POST_04` — Đủ thời hạn đương nhiên xóa án tích (`POST_RELEASE` · `NORMAL`)
- **Mô tả:** Sau thời gian dài không vi phạm pháp luật, bạn đủ điều kiện xin cấp Phiếu lý lịch tư pháp số 1 không còn án tích.
- **Điều kiện:** `{"allOf":[{"countries":["VN"]},{"minPostReleaseMonths":18}]}`
  - **[0]** Làm thủ tục xin cấp phiếu lý lịch sạch để ứng tuyển công ty lớn — effects: `{"stats":{"funds":100,"sanity":10,"rehab":5}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Tiếp tục làm công việc tự do quen thuộc hiện tại — effects: `{"stats":{"sanity":4,"funds":40}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 90. `EVT_US_EARLY_01` — Đơn hàng commissary đầu tiên (`EARLY` · `HIGH`)
- **Mô tả:** Tài khoản lưu ký của bạn đã được kích hoạt để đặt mua hàng từ danh mục commissary đắt đỏ của trại.
- **Điều kiện:** `{"allOf":[{"countries":["US"]},{"minServedMonths":4},{"maxServedMonths":6}]}`
  - **[0]** Mua thực phẩm bổ sung và mì gói phòng bữa ăn thiếu chất — effects: `{"stats":{"funds":-35,"health":5,"sanity":3}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Mua giày thể thao và đồ vệ sinh cá nhân tốt — effects: `{"stats":{"funds":-50,"health":4,"respect":4}}` | archetype: `{"CALCULATING":1}`
  - **[2]** Không mua gì, giữ nguyên tiền mặt trong tài khoản — effects: `{"stats":{"sanity":-3}}` | archetype: `{"DISCIPLINED":1}`

#### 91. `EVT_US_EARLY_02` — Quy tắc phân chia sân tập theo sắc tộc (`EARLY` · `HIGH`)
- **Mô tả:** Ra sân sinh hoạt, bạn nhận ra các dãy bàn ăn và ghế đá đều ngầm chia ranh giới giữa các nhóm sắc tộc.
- **Điều kiện:** `{"allOf":[{"countries":["US"]},{"minServedMonths":4},{"maxServedMonths":8}]}`
  - **[0]** Ngồi đúng khu vực nhóm quen thuộc để tránh hiểu lầm — effects: `{"stats":{"respect":4,"sanity":2,"rehab":-1}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Ngồi tách biệt một mình ở góc sân đọc sách — effects: `{"stats":{"rehab":3,"respect":-3,"sanity":-2}}` | archetype: `{"DISCIPLINED":1}`

#### 92. `EVT_US_EARLY_03` — Nhận việc bếp với mức lương $0,23/giờ (`EARLY` · `NORMAL`)
- **Mô tả:** Khu bếp trung tâm cần thêm người rửa khay và chia suất ăn từ 4 giờ sáng.
- **Điều kiện:** `{"allOf":[{"countries":["US"]},{"minServedMonths":4},{"maxServedMonths":9}]}`
  - **[0]** Nhận việc để có thu nhập nhỏ và thêm suất ăn nóng — effects: `{"stats":{"funds":20,"health":2,"rehab":4}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Từ chối vì mức lương quá bèo so với công sức bỏ ra — effects: `{"stats":{"sanity":2,"rehab":-2}}` | archetype: `{"DEFIANT":1}`

#### 93. `EVT_US_EARLY_04` — Cước gọi điện thoại đắt đỏ về nhà (`EARLY` · `NORMAL`)
- **Mô tả:** Hệ thống điện thoại viễn thông tư nhân trong trại tính cước rất cao cho mỗi phút gọi ra ngoài.
- **Điều kiện:** `{"allOf":[{"countries":["US"]},{"minServedMonths":4},{"maxServedMonths":10},{"minFamilySupport":1}]}`
  - **[0]** Chi Funds gọi 15 phút nghe giọng người thân — effects: `{"stats":{"funds":-30,"sanity":10}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Chuyển sang viết thư tay để tiết kiệm chi phí — effects: `{"stats":{"funds":-5,"sanity":4}}` | archetype: `{"CALCULATING":1}`

#### 94. `EVT_US_MID_01` — Phí đồng chi trả khám bệnh (Medical Co-pay) (`MID` · `HIGH`)
- **Mô tả:** Cơn ho kéo dài và sốt nhẹ hành hạ bạn nhiều ngày, nhưng trại yêu cầu đóng phí đồng chi trả mới được gặp bác sĩ.
- **Điều kiện:** `{"allOf":[{"countries":["US"]},{"maxHealth":60}]}`
  - **[0]** Chấp nhận trả co-pay để được khám và cấp thuốc — effects: `{"stats":{"funds":-25,"health":12,"sanity":3}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Cố chịu đau để giữ tiền lưu ký — effects: `{"stats":{"health":-8,"sanity":-4}}` | archetype: `{"CALCULATING":1}`

#### 95. `EVT_US_MID_02` — Chợ đen mì gói và thuốc lá trong khu giam (`MID` · `NORMAL`)
- **Mô tả:** Mì gói trở thành đơn vị tiền tệ ngầm trong dãy buồng, có người rủ bạn gom hàng bán chênh lệch.
- **Điều kiện:** `{"allOf":[{"countries":["US"]},{"minServedMonths":10}]}`
  - **[0]** Tham gia trao đổi kiếm lời nhanh — effects: `{"stats":{"funds":55,"respect":5,"rehab":-5}}` | archetype: `{"CALCULATING":2}`
  - **[1]** Đứng ngoài để tránh bị tịch thu toàn bộ đồ đạc — effects: `{"stats":{"rehab":4,"sanity":2}}` | archetype: `{"DISCIPLINED":1}`

#### 96. `EVT_US_MID_03` — Bị đẩy vào phòng biệt giam (SHU) (`MID` · `HIGH`)
- **Mô tả:** Sau sự cố kỷ luật, bạn bị còng tay đưa xuống khu biệt giam cách ly 23 giờ mỗi ngày.
- **Điều kiện:** `{"allOf":[{"countries":["US"]},{"minStrikes":1}]}`
  - **[0]** Lập lịch hít đất và đọc sách để giữ đầu óc tỉnh táo — effects: `{"stats":{"health":-3,"sanity":-4,"rehab":3}}` | archetype: `{"DISCIPLINED":2}`
  - **[1]** Hoảng loạn, đập cửa la hét trong tuyệt vọng — effects: `{"stats":{"sanity":-12,"health":-4,"rehab":-4}}` | archetype: `{"DEFIANT":1}`

#### 97. `EVT_US_MID_04` — Lớp học lấy bằng GED trong trại (`MID` · `NORMAL`)
- **Mô tả:** Khu giáo dục mở đợt ghi danh thi chứng chỉ tương đương trung học phổ thông (GED).
- **Điều kiện:** `{"allOf":[{"countries":["US"]},{"minServedMonths":12}]}`
  - **[0]** Đăng ký học và ôn thi nghiêm túc — effects: `{"stats":{"rehab":12,"sanity":6,"funds":-15}}` | tags: `{"add":["REFORM_EDUCATED"]}` | archetype: `{"DISCIPLINED":2}`
  - **[1]** Bỏ qua để dành thời gian tập tạ ngoài sân — effects: `{"stats":{"health":5,"respect":3}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 98. `EVT_US_MID_05` — Tranh chấp bàn tập tạ ngoài sân (`MID` · `NORMAL`)
- **Mô tả:** Một gã đô con tiến lại giành thanh đòn tạ khi bạn mới tập xong hiệp đầu.
- **Điều kiện:** `{"allOf":[{"countries":["US"]},{"minServedMonths":10}]}`
  - **[0]** Nhường lượt để tránh đụng độ không cần thiết — effects: `{"stats":{"respect":-4,"rehab":3,"sanity":1}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Cứng rắn giữ lượt, sẵn sàng va chạm — effects: `{"stats":{"respect":8,"health":-7,"rehab":-3}}` | archetype: `{"DEFIANT":2}`

#### 99. `EVT_US_MID_06` — Bị nghi giấu vũ khí tự chế (Shank) khi lục soát (`MID` · `HIGH`)
- **Mô tả:** Đội phản ứng nhanh lục soát dãy buồng và phát hiện thanh kim loại mài nhọn gần lỗ thông gió chung.
- **Điều kiện:** `{"allOf":[{"countries":["US"]},{"minServedMonths":12}]}`
  - **[0]** Hợp tác lấy lời khai, giữ thái độ bình tĩnh chứng minh vô tội — effects: `{"stats":{"sanity":-3,"rehab":4}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Phản ứng gay gắt tố quản giáo dàn dựng — effects: `{"stats":{"respect":5,"rehab":-7,"sanity":-4},"flags":{"strikes":1}}` | archetype: `{"DEFIANT":2}`

#### 100. `EVT_US_MID_07` — Chương trình lao động chữa cháy rừng / công ích (`MID` · `NORMAL`)
- **Mô tả:** Tiểu bang tuyển phạm nhân thể lực tốt tham gia đội dọn thực bì phòng cháy rừng với ưu đãi giảm án.
- **Điều kiện:** `{"allOf":[{"countries":["US"]},{"minHealth":65}]}`
  - **[0]** Đăng ký tham gia để có thêm tiền và điểm cải tạo — effects: `{"stats":{"funds":65,"rehab":9,"health":-8}}` | archetype: `{"DISCIPLINED":1,"CALCULATING":1}`
  - **[1]** Từ chối vì mức độ rủi ro thương tích quá cao — effects: `{"stats":{"health":3,"sanity":2}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 101. `EVT_US_MID_08` — Căng thẳng với quản giáo ca đêm (`MID` · `NORMAL`)
- **Mô tả:** Một quản giáo khó tính liên tục soi đèn pin vào mặt bạn lúc điểm danh đêm và buông lời khiêu khích.
- **Điều kiện:** `{"allOf":[{"countries":["US"]},{"minServedMonths":12}]}`
  - **[0]** Giữ thái độ chừng mực, không cho hắn cái cớ lập biên bản — effects: `{"stats":{"sanity":-3,"rehab":4}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Đáp trả trực diện bằng lời lẽ cứng rắn — effects: `{"stats":{"respect":6,"rehab":-6,"sanity":-2}}` | archetype: `{"DEFIANT":2}`

#### 102. `EVT_US_MID_09` — Rủi ro bị ép nộp "thuế bảo kê" hàng tuần (`MID` · `NORMAL`)
- **Mô tả:** Hai tên thuộc băng nhóm trong khu chặn bạn ở nhà tắm đòi chia 20% đồ commissary mỗi tuần.
- **Điều kiện:** `{"allOf":[{"countries":["US"]},{"gangTier":0}]}`
  - **[0]** Nộp tiền mua sự yên ổn tạm thời — effects: `{"stats":{"funds":-45,"respect":-6,"sanity":-3}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Đứng lên phản kháng thẳng thừng — effects: `{"stats":{"health":-10,"respect":10,"sanity":2}}` | archetype: `{"DEFIANT":2}`

#### 103. `EVT_US_MID_10` — Dùng máy tính bảng (tablet) thuê theo phút (`MID` · `NORMAL`)
- **Mô tả:** Trại triển khai dịch vụ cho thuê máy tính bảng đọc sách, nghe nhạc và gửi tin nhắn tính phí từng phút.
- **Điều kiện:** `{"allOf":[{"countries":["US"]},{"minServedMonths":10}]}`
  - **[0]** Chi tiền nghe nhạc và nhắn tin giải tỏa áp lực — effects: `{"stats":{"funds":-30,"sanity":9}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Không sử dụng vì cước phí quá cắt cổ — effects: `{"stats":{"funds":0,"sanity":-2}}` | archetype: `{"CALCULATING":1}`

#### 104. `EVT_US_MID_11` — Khóa cai nghiện & kiểm soát cơn giận (`MID` · `NORMAL`)
- **Mô tả:** Cố vấn tâm lý giới thiệu lớp kỹ năng kiểm soát cảm xúc kéo dài 8 tuần có cấp giấy chứng nhận.
- **Điều kiện:** `{"allOf":[{"countries":["US"]},{"minServedMonths":14}]}`
  - **[0]** Tham gia nghiêm túc và chia sẻ trung thực trong nhóm — effects: `{"stats":{"rehab":9,"sanity":7}}` | archetype: `{"DISCIPLINED":2}`
  - **[1]** Ngồi điểm danh cho đủ buổi lấy giấy chứng nhận — effects: `{"stats":{"rehab":3,"sanity":1}}` | archetype: `{"CALCULATING":1}`

#### 105. `EVT_US_MID_12` — Thư viện luật (Law Library) tự nghiên cứu hồ sơ (`MID` · `NORMAL`)
- **Mô tả:** Bạn có 2 giờ mỗi tuần tại thư viện luật để tự tra cứu án lệ và quy trình kháng cáo.
- **Điều kiện:** `{"allOf":[{"countries":["US"]},{"minServedMonths":15}]}`
  - **[0]** Tự tìm hiểu kỹ các lỗi tố tụng trong hồ sơ bản án — effects: `{"stats":{"rehab":5,"sanity":5}}` | archetype: `{"CALCULATING":2}`
  - **[1]** Trả tiền nhờ một bạn tù "luật sư trại" viết đơn hộ — effects: `{"stats":{"funds":-40,"sanity":3,"respect":3}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 106. `EVT_US_MID_13` — Hư hỏng điều hòa giữa mùa hè đổ lửa (`MID` · `NORMAL`)
- **Mô tả:** Hệ thống thông gió hỏng suốt 4 ngày trong đợt sóng nhiệt, buồng giam bê tông hầm hập như lò lửa.
- **Điều kiện:** `{"allOf":[{"countries":["US"]},{"minServedMonths":10}]}`
  - **[0]** Uống nhiều nước, nằm sát sàn bê tông giữ bình tĩnh — effects: `{"stats":{"health":-4,"sanity":-2,"rehab":2}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Tham gia đập cửa phản đối cùng cả dãy buồng — effects: `{"stats":{"respect":6,"rehab":-5,"sanity":-3}}` | archetype: `{"DEFIANT":2}`

#### 107. `EVT_US_MID_14` — Xung đột giữa hai băng đảng trong nhà ăn (`MID` · `HIGH`)
- **Mô tả:** Khay cơm bay loạn xạ, còi báo động hú vang khi hai nhóm đối địch lao vào nhau giữa nhà ăn.
- **Điều kiện:** `{"allOf":[{"countries":["US"]},{"minServedMonths":16}]}`
  - **[0]** Lập tức nằm rạp xuống sàn, hai tay đặt sau đầu theo lệnh — effects: `{"stats":{"rehab":5,"health":-1}}` | archetype: `{"DISCIPLINED":1,"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Tranh thủ che chắn cho người quen giữa hỗn loạn — effects: `{"stats":{"health":-9,"respect":9,"rehab":-5}}` | archetype: `{"DEFIANT":2}`

#### 108. `EVT_US_MID_15` — Đổi bạn cùng phòng mới mang tâm lý bất ổn (`MID` · `NORMAL`)
- **Mô tả:** Người mới chuyển vào giường trên thường xuyên lẩm bẩm một mình và giật mình giữa đêm.
- **Điều kiện:** `{"allOf":[{"countries":["US"]},{"minServedMonths":14}]}`
  - **[0]** Kiên nhẫn trò chuyện, xoa dịu để cùng sống yên ổn — effects: `{"stats":{"sanity":3,"rehab":4,"respect":3}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Viết đơn xin quản giáo đổi buồng ngay lập tức — effects: `{"stats":{"sanity":4,"respect":-2}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 109. `EVT_US_MID_16` — Cắt giảm khẩu phần cuối tuần (`MID` · `NORMAL`)
- **Mô tả:** Nhà thầu cung cấp suất ăn cắt giảm khẩu phần thịt và thay bằng bánh mì khô suốt hai ngày cuối tuần.
- **Điều kiện:** `{"allOf":[{"countries":["US"]},{"minServedMonths":12}]}`
  - **[0]** Dùng tiền mua đồ commissary bù dinh dưỡng — effects: `{"stats":{"funds":-25,"health":4,"sanity":3}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Chấp nhận ăn ít để bảo toàn số dư lưu ký — effects: `{"stats":{"health":-4,"sanity":-3}}` | archetype: `{"CALCULATING":1}`

#### 110. `EVT_US_LATE_01` — Phiên điều trần xin ân xá (Parole Board) (`LATE` · `HIGH`)
- **Mô tả:** Bạn ngồi trước hội đồng 3 thành viên để trình bày lý do xứng đáng được trả tự do có giám sát.
- **Điều kiện:** `{"allOf":[{"countries":["US"]},{"maxSentenceRemaining":24},{"minRehab":60}]}`
  - **[0]** Trình bày rõ kế hoạch việc làm, nơi ở và sự hối cải — effects: `{"stats":{"rehab":8,"sanity":8},"special":{"reduceSentenceRatio":0.15}}` | archetype: `{"DISCIPLINED":2}`
  - **[1]** Trả lời căng thẳng, lúng túng trước các câu hỏi xoáy — effects: `{"stats":{"sanity":-6}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 111. `EVT_US_LATE_02` — Chuyển xuống trại an ninh tối thiểu (Minimum Security) (`LATE` · `NORMAL`)
- **Mô tả:** Hồ sơ ít vi phạm giúp bạn đủ tiêu chuẩn chuyển sang khu trại mở hơn với ít rào chắn hơn.
- **Điều kiện:** `{"allOf":[{"countries":["US"]},{"hasTag":"GOOD_CONDUCT"},{"maxSentenceRemaining":18}]}`
  - **[0]** Chấp nhận chuyển trại để chuẩn bị tâm lý tái hòa nhập — effects: `{"stats":{"sanity":10,"health":4,"rehab":5}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Xin ở lại khu cũ vì ngại phải làm quen lại từ đầu — effects: `{"stats":{"respect":3,"sanity":-2}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 112. `EVT_US_LATE_03` — Chuẩn bị hồ sơ giám sát hậu chấp hành án (`LATE` · `NORMAL`)
- **Mô tả:** Sĩ quan quản chế gửi bộ điều kiện giám sát sau khi ra tù yêu cầu bạn xác nhận địa chỉ cư trú.
- **Điều kiện:** `{"allOf":[{"countries":["US"]},{"maxSentenceRemaining":12}]}`
  - **[0]** Chủ động liên hệ người thân xác nhận địa chỉ hợp lệ sớm — effects: `{"stats":{"rehab":5,"sanity":6}}` | archetype: `{"CALCULATING":1}`
  - **[1]** Chờ cơ quan quản chế tự phân bổ chỗ ở tạm — effects: `{"stats":{"sanity":-3}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 113. `EVT_US_LATE_04` — Hội chứng sợ xã hội (Institutionalization) (`LATE` · `NORMAL`)
- **Mô tả:** Sau nhiều năm sống theo tiếng còi và lịch cố định, ý nghĩ tự quyết định mọi thứ ngoài xã hội khiến bạn bất an.
- **Điều kiện:** `{"allOf":[{"countries":["US"]},{"minServedMonths":48}]}`
  - **[0]** Tham gia nhóm tâm lý chuẩn bị tiền mãn hạn — effects: `{"stats":{"sanity":10,"rehab":4}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Thu mình lại, tránh nói chuyện về ngày ra trại — effects: `{"stats":{"sanity":-7}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 114. `EVT_US_LATE_05` — Bị kích động đánh nhau ngay sát ngày ra trại (`LATE` · `HIGH`)
- **Mô tả:** Một kẻ án dài cố tình hất đổ khay ăn của bạn, thách thức ngay trước mặt cả khu.
- **Điều kiện:** `{"allOf":[{"countries":["US"]},{"maxSentenceRemaining":6}]}`
  - **[0]** Nhịn nhục bỏ đi để bảo vệ ngày tự do sắp tới — effects: `{"stats":{"respect":-6,"rehab":6,"sanity":4}}` | archetype: `{"DISCIPLINED":2}`
  - **[1]** Đáp trả bằng nắm đấm — effects: `{"stats":{"health":-8,"respect":8,"rehab":-10},"flags":{"strikes":1},"special":{"addSentenceMonths":6}}` | archetype: `{"DEFIANT":2}`

#### 115. `EVT_US_LATE_06` — Đăng ký chương trình nhà trung chuyển (Halfway House) (`LATE` · `NORMAL`)
- **Mô tả:** Bạn được đề xuất chuyển sang nhà trung chuyển 3 tháng cuối để vừa đi làm ban ngày vừa báo danh buổi tối.
- **Điều kiện:** `{"allOf":[{"countries":["US"]},{"maxSentenceRemaining":9}]}`
  - **[0]** Đăng ký tham gia để chuyển tiếp êm ái ra cộng đồng — effects: `{"stats":{"funds":50,"rehab":6,"sanity":5}}` | archetype: `{"CALCULATING":1,"DISCIPLINED":1}`
  - **[1]** Chọn ở lại trại cho đến đúng ngày trả tự do hoàn toàn — effects: `{"stats":{"sanity":2}}` | archetype: `{"DEFIANT":1}`

#### 116. `EVT_US_LATE_07` — Nhận khoản tiền hỗ trợ ngày ra trại (Gate Money) (`LATE` · `NORMAL`)
- **Mô tả:** Phòng tài chính thông báo khoản tiền trợ cấp ít ỏi cùng vé xe buýt bạn sẽ nhận khi bước qua cổng.
- **Điều kiện:** `{"allOf":[{"countries":["US"]},{"maxSentenceRemaining":3}]}`
  - **[0]** Lập kế hoạch chi tiêu tằn tiện cho hai tuần đầu tiên — effects: `{"stats":{"funds":50,"sanity":4}}` | archetype: `{"CALCULATING":1}`
  - **[1]** Mua bộ quần áo mới tươm tất để phỏng vấn xin việc — effects: `{"stats":{"funds":15,"sanity":7,"rehab":3}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 117. `EVT_US_LATE_08` — Kiểm tra lại khoản nợ án phí & bồi thường (`LATE` · `NORMAL`)
- **Mô tả:** Tòa án gửi bảng tổng hợp các khoản án phí và lệ phí giám sát còn tồn đọng bạn phải thanh toán.
- **Điều kiện:** `{"allOf":[{"countries":["US"]},{"maxSentenceRemaining":12}]}`
  - **[0]** Nộp đơn xin chia nhỏ thành lịch trả góp theo thu nhập — effects: `{"stats":{"funds":-30,"rehab":4,"sanity":4}}` | archetype: `{"CALCULATING":1}`
  - **[1]** Tạm gác lại, chờ ra ngoài có việc rồi tính — effects: `{"stats":{"sanity":-4}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 118. `EVT_US_LATE_09` — Luật sư công hỗ trợ xóa các vi phạm cũ (`LATE` · `NORMAL`)
- **Mô tả:** Văn phòng trợ giúp pháp lý liên hệ xem xét các khoản phạt hành chính cũ trước ngày bạn ra trại.
- **Điều kiện:** `{"allOf":[{"countries":["US"]},{"maxSentenceRemaining":15}]}`
  - **[0]** Hợp tác cung cấp toàn bộ hồ sơ để xử lý dứt điểm — effects: `{"stats":{"rehab":5,"sanity":6}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Bỏ qua vì ngại thủ tục rườm rà — effects: `{"stats":{"sanity":-2}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 119. `EVT_US_LATE_10` — Lời nhắn cuối của bạn tù lâu năm (`LATE` · `NORMAL`)
- **Mô tả:** Người bạn từng chia sẻ từng gói mì suốt nhiều năm gửi bạn tờ giấy ghi số điện thoại gia đình anh ấy.
- **Điều kiện:** `{"allOf":[{"countries":["US"]},{"maxSentenceRemaining":3}]}`
  - **[0]** Hứa sẽ nhắn tin báo bình an và sống thật tử tế — effects: `{"stats":{"sanity":7,"respect":4}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Cắt đứt hoàn toàn mọi liên hệ với thế giới trong trại — effects: `{"stats":{"rehab":4,"sanity":2}}` | archetype: `{"DISCIPLINED":1}`

#### 120. `EVT_US_ANY_01` — Quá tải cục bộ tại khu chuyển trại (`ANY` · `NORMAL`)
- **Mô tả:** Một đợt chuyển phạm nhân quy mô lớn khiến khu giam tạm phải kê thêm giường xếp dọc hành lang.
- **Điều kiện:** `{"allOf":[{"countries":["US"]}]}`
  - **[0]** Chấp nhận nằm giường gấp, giữ đồ đạc sát người — effects: `{"stats":{"health":-3,"sanity":-2,"rehab":2}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Gửi đơn khiếu nại lên giám thị về điều kiện giam giữ — effects: `{"stats":{"respect":4,"rehab":-2,"sanity":2}}` | archetype: `{"DEFIANT":1}`

#### 121. `EVT_US_ANY_02` — Bệnh mãn tính tái phát cần thuốc dài hạn (`ANY` · `HIGH`)
- **Mô tả:** Cơn đau khớp và khó thở quay lại giữa đêm khiến bạn không thể làm việc bình thường.
- **Điều kiện:** `{"allOf":[{"countries":["US"]},{"maxHealth":50}]}`
  - **[0]** Đóng co-pay xin bác sĩ kê đơn thuốc dài hạn — effects: `{"stats":{"funds":-35,"health":12,"sanity":3}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Tự điều chỉnh sinh hoạt và tập thở để tiết kiệm tiền — effects: `{"stats":{"health":-5,"sanity":-3}}` | archetype: `{"CALCULATING":1}`

#### 122. `EVT_US_ANY_03` — Phong tỏa toàn khu (Lockdown) 48 giờ (`ANY` · `NORMAL`)
- **Mô tả:** Một vụ ẩu đả ở cánh đối diện khiến toàn bộ nhà tù bị khóa cửa buồng suốt hai ngày liền.
- **Điều kiện:** `{"allOf":[{"countries":["US"]}]}`
  - **[0]** Đọc sách và tập hít đất chờ lệnh mở cửa — effects: `{"stats":{"sanity":2,"health":1,"rehab":2}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Bồn chồn, mất kiên nhẫn suốt 48 giờ kín mít — effects: `{"stats":{"sanity":-6,"health":-2}}` | archetype: `{"DEFIANT":1}`

#### 123. `EVT_US_ANY_04` — Mất đồ trong tủ cá nhân (`ANY` · `NORMAL`)
- **Mô tả:** Đi làm về, bạn phát hiện vài gói cà phê và đôi tất mới trong tủ đã biến mất.
- **Điều kiện:** `{"allOf":[{"countries":["US"]}]}`
  - **[0]** Tự dò hỏi và đòi lại thẳng mặt kẻ lấy trộm — effects: `{"stats":{"respect":7,"health":-4,"funds":15}}` | archetype: `{"DEFIANT":1}`
  - **[1]** Báo quản giáo kiểm tra — effects: `{"stats":{"rehab":3,"respect":-6}}` | archetype: `{"DISCIPLINED":1}`
  - **[2]** Cho qua để tránh rắc rối lớn hơn — effects: `{"stats":{"funds":-15,"respect":-3,"sanity":-2}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 124. `EVT_US_ANY_05` — Nhóm tình nguyện viên bên ngoài đến giao lưu (`ANY` · `NORMAL`)
- **Mô tả:** Một tổ chức cộng đồng đến tổ chức buổi đọc thơ và chia sẻ kỹ năng viết CV cho phạm nhân.
- **Điều kiện:** `{"allOf":[{"countries":["US"]}]}`
  - **[0]** Tham gia trò chuyện và lắng nghe câu chuyện bên ngoài — effects: `{"stats":{"sanity":8,"rehab":4}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Ở lại buồng ngủ bù — effects: `{"stats":{"health":3}}` | archetype: `{"CALCULATING":1}`

#### 125. `EVT_US_ANY_06` — Trận bóng rổ căng thẳng ngoài sân (`ANY` · `NORMAL`)
- **Mô tả:** Đội bóng rổ khu B thiếu một người và vẫy tay gọi bạn vào sân đấu.
- **Điều kiện:** `{"allOf":[{"countries":["US"]}]}`
  - **[0]** Vào sân chơi hết mình — effects: `{"stats":{"health":4,"respect":5,"sanity":5}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Ngồi xem ngoài vạch vôi tránh chấn thương — effects: `{"stats":{"sanity":3}}` | archetype: `{"CALCULATING":1}`

#### 126. `EVT_US_POST_01` — Trượt vòng kiểm tra lý lịch (Background Check) (`POST_RELEASE` · `HIGH`)
- **Mô tả:** Bạn vượt qua vòng phỏng vấn nhưng công ty rút lại thư mời ngay khi nhận kết quả kiểm tra tiền án.
- **Điều kiện:** `{"allOf":[{"countries":["US"]},{"minPostReleaseMonths":2},{"maxPostReleaseMonths":8}]}`
  - **[0]** Nộp đơn vào mạng lưới doanh nghiệp "Second Chance" — effects: `{"stats":{"funds":110,"sanity":5,"rehab":4}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Nản chí, tạm ngừng đi xin việc một thời gian — effects: `{"stats":{"sanity":-8,"funds":-40}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 127. `EVT_US_POST_02` — Đóng phí giám sát quản chế hàng tháng (`POST_RELEASE` · `HIGH`)
- **Mô tả:** Văn phòng quản chế gửi hóa đơn lệ phí giám sát định kỳ kèm thời hạn thanh toán cuối tuần này.
- **Điều kiện:** `{"allOf":[{"countries":["US"]},{"minPostReleaseMonths":3}]}`
  - **[0]** Nộp đúng hạn dù ví tiền đang mỏng dần — effects: `{"stats":{"funds":-55,"rehab":4}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Làm đơn xin miễn giảm do thu nhập thấp — effects: `{"stats":{"funds":-15,"sanity":-3}}` | archetype: `{"CALCULATING":1}`

#### 128. `EVT_US_POST_03` — Nguy cơ vi phạm kỹ thuật (Technical Violation) (`POST_RELEASE` · `HIGH`)
- **Mô tả:** Xe buýt hỏng giữa đường khiến bạn có nguy cơ về trễ giờ giới nghiêm quản chế 30 phút.
- **Điều kiện:** `{"allOf":[{"countries":["US"]},{"minPostReleaseMonths":6}]}`
  - **[0]** Gọi điện báo ngay cho sĩ quan quản chế và gửi ảnh hiện trường — effects: `{"stats":{"rehab":5,"sanity":2}}` | archetype: `{"DISCIPLINED":2}`
  - **[1]** Giấu nhẹm hy vọng thiết bị kiểm tra không ghi nhận — effects: `{"stats":{"sanity":-7,"rehab":-8}}` | archetype: `{"DEFIANT":1}`

#### 129. `EVT_US_POST_04` — Bị từ chối thuê căn hộ vì án tích (`POST_RELEASE` · `NORMAL`)
- **Mô tả:** Chủ nhà thẳng thừng từ chối hồ sơ thuê trọ khi thấy mục tiền án trên hệ thống.
- **Điều kiện:** `{"allOf":[{"countries":["US"]},{"minPostReleaseMonths":4},{"maxPostReleaseMonths":12}]}`
  - **[0]** Đăng ký ở nhà chuyển tiếp của tổ chức hỗ trợ cộng đồng — effects: `{"stats":{"funds":-40,"sanity":5,"rehab":3}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Nhờ người thân đứng tên thuê hộ căn phòng nhỏ — effects: `{"stats":{"funds":-70,"sanity":4}}` | archetype: `{"CALCULATING":1}`

#### 130. `EVT_SV_EARLY_01` — Quá tải cực độ tại trại giam thông thường (`EARLY` · `HIGH`)
- **Mô tả:** Buồng giam thiết kế cho 20 người nay nhồi nhét hơn 70 phạm nhân, không đủ chỗ để tất cả cùng nằm.
- **Điều kiện:** `{"allOf":[{"countries":["SV"]},{"minServedMonths":4},{"maxServedMonths":6}]}`
  - **[0]** Thỏa thuận thay phiên nhau đứng ngủ theo ca — effects: `{"stats":{"health":-4,"respect":4,"sanity":-2}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Tranh giành chỗ nằm sát tường bằng mọi giá — effects: `{"stats":{"health":-6,"respect":6,"sanity":-3}}` | archetype: `{"DEFIANT":2}`

#### 131. `EVT_SV_EARLY_02` — Thẩm vấn phân loại nghi vấn băng đảng (`EARLY` · `HIGH`)
- **Mô tả:** Nhóm điều tra viên rà soát từng người để tách biệt thành viên băng đảng với người bị bắt trong đợt truy quét.
- **Điều kiện:** `{"allOf":[{"countries":["SV"]},{"minServedMonths":4},{"maxServedMonths":8}]}`
  - **[0]** Trình bày mạch lạc nghề nghiệp và khẳng định không liên quan — effects: `{"stats":{"rehab":5,"sanity":2}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Giữ im lặng tuyệt đối vì sợ nói sai sẽ bị quy chụp — effects: `{"stats":{"sanity":-4,"respect":2}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 132. `EVT_SV_EARLY_03` — Thiếu nước sinh hoạt trong buồng giam kín (`EARLY` · `NORMAL`)
- **Mô tả:** Bồn nước chung cạn khô từ sáng sớm dưới cái nắng gay gắt vùng Trung Mỹ.
- **Điều kiện:** `{"allOf":[{"countries":["SV"]},{"minServedMonths":4},{"maxServedMonths":9}]}`
  - **[0]** Chia sẻ từng ngụm nước còn lại với người yếu nhất — effects: `{"stats":{"health":-4,"respect":6,"sanity":4}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Giữ chặt chai nước riêng của mình — effects: `{"stats":{"health":1,"respect":-4}}` | archetype: `{"CALCULATING":1}`

#### 133. `EVT_SV_EARLY_04` — Cạo trọc đầu & tịch thu toàn bộ đồ cá nhân (`EARLY` · `NORMAL`)
- **Mô tả:** Lính gác yêu cầu toàn bộ phạm nhân ngồi thành hàng, cạo trọc đầu và phát duy nhất bộ quần đùi trắng.
- **Điều kiện:** `{"allOf":[{"countries":["SV"]},{"minServedMonths":4},{"maxServedMonths":6}]}`
  - **[0]** Chấp hành im lặng, cúi đầu đúng khẩu lệnh — effects: `{"stats":{"sanity":-4,"rehab":3}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Tỏ thái độ phản kháng khi bị lấy mất kỷ vật gia đình — effects: `{"stats":{"health":-9,"respect":5,"sanity":-3}}` | archetype: `{"DEFIANT":2}`

#### 134. `EVT_SV_MID_01` — Đình chỉ liên lạc thân nhân kéo dài (`MID` · `HIGH`)
- **Mô tả:** Nhiều tháng trôi qua không một bức thư, không một lần thăm gặp — gia đình bạn thậm chí không rõ bạn đang ở trại nào.
- **Điều kiện:** `{"allOf":[{"countries":["SV"]},{"minServedMonths":10}]}`
  - **[0]** Cố giữ niềm tin và khắc tên người thân trong tâm trí — effects: `{"stats":{"sanity":-3,"rehab":3}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Tuyệt vọng, buông xuôi trước sự im lặng kéo dài — effects: `{"stats":{"sanity":-10,"health":-3}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 135. `EVT_SV_MID_02` — Không thể tiếp cận luật sư bào chữa (`MID` · `HIGH`)
- **Mô tả:** Yêu cầu gặp luật sư công của bạn bị gác lại vô thời hạn do lượng hồ sơ tồn đọng quá lớn.
- **Điều kiện:** `{"allOf":[{"countries":["SV"]},{"minServedMonths":12}]}`
  - **[0]** Gửi kiến nghị qua phái đoàn giám sát nhân quyền khi có dịp — effects: `{"stats":{"sanity":3,"rehab":3}}` | archetype: `{"CALCULATING":1}`
  - **[1]** Chấp nhận chờ đợi trong im lặng — effects: `{"stats":{"sanity":-6}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 136. `EVT_SV_MID_03` — Suy dinh dưỡng do khẩu phần tối thiểu (`MID` · `HIGH`)
- **Mô tả:** Khẩu phần chỉ gồm cơm nhạt và vài thìa đậu khiến cơ thể bạn gầy rộc đi trông thấy.
- **Điều kiện:** `{"allOf":[{"countries":["SV"]},{"maxHealth":55}]}`
  - **[0]** Ăn chậm nhai kỹ, hạn chế vận động thừa để giữ năng lượng — effects: `{"stats":{"health":3,"sanity":1}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Đổi suất đồ dùng lấy thêm khẩu phần ăn từ bạn tù — effects: `{"stats":{"funds":-30,"health":8}}` | archetype: `{"CALCULATING":1}`

#### 137. `EVT_SV_MID_04` — Dịch bệnh ngoài da & hô hấp lan rộng (`MID` · `HIGH`)
- **Mô tả:** Môi trường ẩm thấp và thiếu xà phòng khiến nấm da cùng cơn ho lan nhanh khắp buồng giam.
- **Điều kiện:** `{"allOf":[{"countries":["SV"]},{"minServedMonths":10}]}`
  - **[0]** Giữ khoảng cách ở góc buồng và lau rửa bằng nước sạch khi có — effects: `{"stats":{"health":-3,"sanity":1}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Cùng cả buồng kêu gọi lính gác mang thuốc sát trùng vào — effects: `{"stats":{"health":4,"respect":5,"rehab":-2}}` | archetype: `{"DEFIANT":1}`

#### 138. `EVT_SV_MID_05` — Chiến dịch truy quét hình xăm & tín hiệu ngầm (`MID` · `NORMAL`)
- **Mô tả:** Lực lượng đặc nhiệm kiểm tra từng tấc da trên cơ thể phạm nhân để tìm dấu vết băng đảng.
- **Điều kiện:** `{"allOf":[{"countries":["SV"]},{"minServedMonths":12}]}`
  - **[0]** Hợp tác kiểm tra đầy đủ không che giấu — effects: `{"stats":{"rehab":4,"sanity":-1}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Lúng túng che giấu một vết sẹo cũ trên cánh tay — effects: `{"stats":{"health":-5,"sanity":-4}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 139. `EVT_SV_MID_06` — Gói nhu yếu phẩm ngoài cổng bị giữ lại (`MID` · `NORMAL`)
- **Mô tả:** Tin truyền miệng cho biết nhiều gói xà phòng và quần áo gia đình gửi vào bị tồn kho ngoài cổng không phát.
- **Điều kiện:** `{"allOf":[{"countries":["SV"]},{"minServedMonths":14}]}`
  - **[0]** Kiên nhẫn chờ đợt phát bù, không phàn nàn — effects: `{"stats":{"sanity":-3,"rehab":2}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Đành chấp nhận mất trắng, tinh thần sa sút — effects: `{"stats":{"sanity":-7,"funds":-15}}` | archetype: `{"DEFIANT":1}`

#### 140. `EVT_SV_MID_07` — Đèn cao áp bật sáng 24/24 gây mất ngủ (`MID` · `NORMAL`)
- **Mô tả:** Ánh đèn neon trắng lóa không bao giờ tắt khiến khái niệm ngày và đêm hoàn toàn biến mất.
- **Điều kiện:** `{"allOf":[{"countries":["SV"]},{"minServedMonths":10}]}`
  - **[0]** Dùng mảnh vải che mắt và tập thở đều để chợp mắt — effects: `{"stats":{"sanity":-1,"health":2}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Trằn trọc liên miên đến suy nhược thần kinh — effects: `{"stats":{"sanity":-8,"health":-3}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 141. `EVT_SV_MID_08` — Nhiệt độ ngột ngạt trong buồng giam bê tông (`MID` · `NORMAL`)
- **Mô tả:** Mái tôn hấp nhiệt biến cả dãy buồng thành phòng xông hơi giữa buổi trưa không gió.
- **Điều kiện:** `{"allOf":[{"countries":["SV"]},{"minServedMonths":12}]}`
  - **[0]** Ngồi tựa lưng hít thở chậm để giữ nhịp tim ổn định — effects: `{"stats":{"health":-2,"sanity":1}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Xô xát giành chỗ gần ô thoáng duy nhất — effects: `{"stats":{"health":-6,"respect":5,"rehab":-3}}` | archetype: `{"DEFIANT":2}`

#### 142. `EVT_SV_MID_09` — Một phạm nhân ngất xỉu không được cấp cứu kịp (`MID` · `NORMAL`)
- **Mô tả:** Người đàn ông bên cạnh đột ngột đổ gục xuống sàn xi măng, hơi thở yếu ớt.
- **Điều kiện:** `{"allOf":[{"countries":["SV"]},{"minServedMonths":15}]}`
  - **[0]** Hô hoán gọi lính gác bất chấp lệnh giữ im lặng — effects: `{"stats":{"respect":7,"rehab":-2,"sanity":3}}` | archetype: `{"DEFIANT":1}`
  - **[1]** Đỡ bạn tù vào chỗ mát, quạt tay và lau mặt cho anh ấy — effects: `{"stats":{"health":-2,"respect":6,"sanity":4}}` | archetype: `{"DISCIPLINED":1}`

#### 143. `EVT_SV_MID_10` — Lệnh cấm trò chuyện giữa các buồng (`MID` · `NORMAL`)
- **Mô tả:** Loa phóng thanh phát lệnh cấm tuyệt đối mọi hành vi nói vọng qua song sắt giữa các phòng.
- **Điều kiện:** `{"allOf":[{"countries":["SV"]},{"minServedMonths":12}]}`
  - **[0]** Tuân thủ tuyệt đối để tránh bị phạt cả buồng — effects: `{"stats":{"rehab":3,"sanity":-2}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Dùng ký hiệu tay lén hỏi thăm tin tức phòng bên — effects: `{"stats":{"sanity":4,"respect":4,"rehab":-2}}` | archetype: `{"CALCULATING":1}`

#### 144. `EVT_SV_MID_11` — Phân công dọn dẹp khu giam dưới họng súng (`MID` · `NORMAL`)
- **Mô tả:** Đội quản giáo vũ trang gọi một nhóm ra lau dọn hành lang và khu vực sân chung.
- **Điều kiện:** `{"allOf":[{"countries":["SV"]},{"minServedMonths":14}]}`
  - **[0]** Làm nhanh, cúi mặt không nhìn ngang dọc — effects: `{"stats":{"health":-3,"rehab":4}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Cố tình làm chậm để hít thở thêm chút khí trời — effects: `{"stats":{"sanity":3,"health":-4,"rehab":-2}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 145. `EVT_SV_MID_12` — Tin đồn về việc gia hạn tình trạng khẩn cấp (`MID` · `NORMAL`)
- **Mô tả:** Cả buồng xôn xao khi nghe lính gác nói tình trạng khẩn cấp lại tiếp tục được gia hạn thêm.
- **Điều kiện:** `{"allOf":[{"countries":["SV"]},{"minServedMonths":18}]}`
  - **[0]** Tự trấn an, chỉ tập trung sống tốt từng ngày một — effects: `{"stats":{"sanity":2,"rehab":2}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Hoang mang cực độ trước viễn cảnh không lối thoát — effects: `{"stats":{"sanity":-8}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 146. `EVT_SV_MID_13` — Căng thẳng giữa nhóm bị bắt oan và thành viên băng đảng (`MID` · `NORMAL`)
- **Mô tả:** Một cuộc cãi vã nổ ra trong góc phòng khi nhóm băng đảng chèn ép những người mới bị bắt nhầm.
- **Điều kiện:** `{"allOf":[{"countries":["SV"]},{"minServedMonths":15}]}`
  - **[0]** Giữ khoảng cách an toàn, không can dự — effects: `{"stats":{"sanity":-1,"health":1}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Đứng ra bênh vực người yếu thế — effects: `{"stats":{"health":-6,"respect":8,"rehab":3}}` | archetype: `{"DEFIANT":2}`

#### 147. `EVT_SV_MID_14` — Đợt kiểm đếm quân số lúc nửa đêm (`MID` · `NORMAL`)
- **Mô tả:** Cửa sắt mở sầm lúc 2 giờ sáng, tiếng giày đinh vang dội yêu cầu mọi người quỳ thành hàng đếm số.
- **Điều kiện:** `{"allOf":[{"countries":["SV"]},{"minServedMonths":12}]}`
  - **[0]** Bật dậy ngồi ngay ngắn đúng tư thế tức thì — effects: `{"stats":{"health":-2,"rehab":3}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Mệt mỏi phản ứng chậm vài giây — effects: `{"stats":{"health":-6,"sanity":-4}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 148. `EVT_SV_MID_15` — Xin thuốc hạ sốt tại trạm xá quá tải (`MID` · `NORMAL`)
- **Mô tả:** Hàng dài phạm nhân ngồi chờ trước phòng y tế nhỏ bé với duy nhất một nhân viên trực.
- **Điều kiện:** `{"allOf":[{"countries":["SV"]},{"maxHealth":60}]}`
  - **[0]** Kiên nhẫn ngồi chờ nhiều giờ để nhận vài viên thuốc — effects: `{"stats":{"health":8,"sanity":-2}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Bỏ về buồng nằm nghỉ vì quá kiệt sức — effects: `{"stats":{"health":-5,"sanity":-2}}` | archetype: `{"DEFIANT":1}`

#### 149. `EVT_SV_MID_16` — Chuyển khu giam đột ngột không báo trước (`MID` · `NORMAL`)
- **Mô tả:** Sáng sớm, bạn bị gọi tên, bịt mắt và đưa lên xe thùng chuyển sang một phân khu khác hoàn toàn lạ lẫm.
- **Điều kiện:** `{"allOf":[{"countries":["SV"]},{"minServedMonths":18}]}`
  - **[0]** Nhanh chóng quan sát quy luật và thích nghi buồng mới — effects: `{"stats":{"sanity":1,"respect":3}}` | archetype: `{"CALCULATING":1}`
  - **[1]** Hoang mang, mất phương hướng giữa những gương mặt xa lạ — effects: `{"stats":{"sanity":-6,"health":-2}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 150. `EVT_SV_LATE_01` — Phiên tòa xét xử tập thể hàng trăm bị cáo (`LATE` · `HIGH`)
- **Mô tả:** Bạn xuất hiện qua màn hình trực tuyến cùng hàng trăm người khác trong một phiên xét xử tập thể vỏn vẹn vài chục phút.
- **Điều kiện:** `{"allOf":[{"countries":["SV"]},{"minServedMonths":24}]}`
  - **[0]** Cố gắng trình bày ngắn gọn chứng cứ ngoại phạm khi đến lượt — effects: `{"stats":{"rehab":6,"sanity":4}}` | archetype: `{"DISCIPLINED":1,"CALCULATING":1}`
  - **[1]** Im lặng chấp nhận bị cuốn theo phán quyết chung — effects: `{"stats":{"sanity":-7}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 151. `EVT_SV_LATE_02` — Lệnh điều chuyển sang cơ sở an ninh tối đa (`LATE` · `HIGH`)
- **Mô tả:** Danh sách điều chuyển sang khu giam giữ an ninh cấp cao nhất được đọc qua loa vào sáng sớm.
- **Điều kiện:** `{"allOf":[{"countries":["SV"]},{"minStrikes":1}]}`
  - **[0]** Chấp hành kỷ luật sắt, giữ bình tĩnh bước lên xe thùng — effects: `{"stats":{"health":-3,"sanity":-4,"rehab":3}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Chống cự tuyệt vọng trước khi bị còng tay — effects: `{"stats":{"health":-12,"respect":7,"sanity":-5}}` | archetype: `{"DEFIANT":2}`

#### 152. `EVT_SV_LATE_03` — Chờ đợi vô định kéo dài thời gian giam giữ (`LATE` · `NORMAL`)
- **Mô tả:** Lịch tái thẩm lại bị dời thêm nửa năm không rõ lý do.
- **Điều kiện:** `{"allOf":[{"countries":["SV"]},{"minServedMonths":30}]}`
  - **[0]** Giữ nếp kỷ luật cá nhân, tập thể dục nhẹ mỗi ngày — effects: `{"stats":{"health":3,"sanity":2,"rehab":3}}` | archetype: `{"DISCIPLINED":2}`
  - **[1]** Suy sụp tinh thần, nằm lỳ cả tuần — effects: `{"stats":{"sanity":-9,"health":-4}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 153. `EVT_SV_LATE_04` — Đợt rà soát hồ sơ cho nhóm không có tiền án băng đảng (`LATE` · `HIGH`)
- **Mô tả:** Cơ quan tư pháp mở đợt lọc hồ sơ các trường hợp không có tiền sử liên hệ băng nhóm.
- **Điều kiện:** `{"allOf":[{"countries":["SV"]},{"gangTier":0},{"maxSentenceRemaining":18}]}`
  - **[0]** Nộp đơn đề nghị xem xét rút ngắn thời hạn giam giữ — effects: `{"stats":{"rehab":6,"sanity":8},"special":{"reduceSentenceRatio":0.15}}` | archetype: `{"CALCULATING":1,"DISCIPLINED":1}`
  - **[1]** Thiếu giấy tờ xác nhận từ địa phương nên đành chờ tiếp — effects: `{"stats":{"sanity":-4}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 154. `EVT_SV_LATE_05` — Tổ chức nhân quyền đến ghi nhận tình hình (`LATE` · `NORMAL`)
- **Mô tả:** Một phái đoàn quan sát viên quốc tế được phép đi dọc hành lang và hỏi ngắn vài phạm nhân.
- **Điều kiện:** `{"allOf":[{"countries":["SV"]},{"maxSentenceRemaining":24}]}`
  - **[0]** Mạnh dạn kể sự thật về điều kiện ăn ở và thiếu thuốc men — effects: `{"stats":{"respect":6,"sanity":5,"rehab":-2}}` | archetype: `{"DEFIANT":1}`
  - **[1]** Im lặng lắc đầu vì sợ bị trả thù sau khi phái đoàn rời đi — effects: `{"stats":{"sanity":-3,"rehab":2}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 155. `EVT_SV_LATE_06` — Kiệt sức thể chất sau nhiều năm giam giữ (`LATE` · `NORMAL`)
- **Mô tả:** Nhiều năm ăn uống thiếu chất và nằm sàn cứng khiến lưng và khớp gối bạn đau nhức triền miên.
- **Điều kiện:** `{"allOf":[{"countries":["SV"]},{"minServedMonths":36}]}`
  - **[0]** Tập hít thở sâu và kéo giãn cơ nhẹ nhàng mỗi sáng — effects: `{"stats":{"health":5,"sanity":3}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Nằm bẹp một chỗ để tiết kiệm sức — effects: `{"stats":{"health":-4,"sanity":-4}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 156. `EVT_SV_LATE_07` — Lần đầu nhận lại bức thư ngắn từ gia đình (`LATE` · `NORMAL`)
- **Mô tả:** Sau nhiều năm bặt vô âm tín, một mẩu giấy kiểm duyệt từ gia đình cuối cùng cũng đến tay bạn.
- **Điều kiện:** `{"allOf":[{"countries":["SV"]},{"maxSentenceRemaining":12}]}`
  - **[0]** Đọc đi đọc lại từng chữ lấy động lực sống tiếp — effects: `{"stats":{"sanity":14,"health":3}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Lo lắng khôn nguôi khi biết gia đình đang chật vật kinh tế — effects: `{"stats":{"sanity":4}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 157. `EVT_SV_LATE_08` — Chuẩn bị giấy tờ thả tự do có điều kiện (`LATE` · `NORMAL`)
- **Mô tả:** Cán bộ hành chính đưa biên bản yêu cầu ký cam kết trình diện định kỳ tại đồn cảnh sát sau khi ra trại.
- **Điều kiện:** `{"allOf":[{"countries":["SV"]},{"maxSentenceRemaining":6}]}`
  - **[0]** Đọc kỹ từng điều khoản và ký cam kết nghiêm túc — effects: `{"stats":{"rehab":5,"sanity":5}}` | archetype: `{"CALCULATING":1}`
  - **[1]** Ký vội vì quá hồi hộp nhưng thấp thỏm sợ bị gọi lại bất cứ lúc nào — effects: `{"stats":{"sanity":-2}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 158. `EVT_SV_LATE_09` — Bạn tù nhờ nhắn tin cho gia đình bên ngoài (`LATE` · `NORMAL`)
- **Mô tả:** Một người cùng buồng không rõ ngày về khẽ đọc địa chỉ nhà, nhờ bạn báo giúp vợ anh ấy rằng anh vẫn còn sống.
- **Điều kiện:** `{"allOf":[{"countries":["SV"]},{"maxSentenceRemaining":3}]}`
  - **[0]** Ghi nhớ kỹ địa chỉ và hứa sẽ tìm cách nhắn giúp — effects: `{"stats":{"respect":6,"sanity":5}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Từ chối khéo vì sợ liên lụy khi ra ngoài — effects: `{"stats":{"sanity":-3}}` | archetype: `{"CALCULATING":1}`

#### 159. `EVT_SV_LATE_10` — Đêm cuối cùng trên sàn xi măng (`LATE` · `NORMAL`)
- **Mô tả:** Ánh đèn neon vẫn sáng trắng, nhưng lần này bạn biết sáng mai cánh cổng thép sẽ mở ra cho mình.
- **Điều kiện:** `{"allOf":[{"countries":["SV"]},{"maxSentenceRemaining":2}]}`
  - **[0]** Cầu nguyện bình an và tự hứa không bao giờ quay lại nơi này — effects: `{"stats":{"sanity":9,"rehab":4}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Thức trắng cả đêm vì hồi hộp lẫn lo sợ — effects: `{"stats":{"sanity":3,"health":-2}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 160. `EVT_SV_ANY_01` — Cắt nước toàn khu giam suốt 2 ngày (`ANY` · `HIGH`)
- **Mô tả:** Đường ống cấp nước chính vỡ khiến cả dãy buồng không có lấy một giọt nước sinh hoạt suốt 48 giờ.
- **Điều kiện:** `{"allOf":[{"countries":["SV"]}]}`
  - **[0]** Chia nhỏ từng ngụm nước dự trữ và giữ bình tĩnh — effects: `{"stats":{"health":-4,"sanity":-2}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Hoảng loạn, kiệt sức vì mất nước — effects: `{"stats":{"health":-9,"sanity":-6}}` | archetype: `{"DEFIANT":1}`

#### 161. `EVT_SV_ANY_02` — Kiểm tra quân sự đột xuất lúc rạng sáng (`ANY` · `NORMAL`)
- **Mô tả:** Tiếng loa và bước chân dồn dập đánh thức cả khu giam khi trời còn tối mịt.
- **Điều kiện:** `{"allOf":[{"countries":["SV"]}]}`
  - **[0]** Tuân thủ mọi khẩu lệnh nhanh gọn — effects: `{"stats":{"rehab":3,"health":-1}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Phản ứng chậm vì chưa kịp tỉnh ngủ — effects: `{"stats":{"health":-7,"sanity":-3}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 162. `EVT_SV_ANY_03` — Mất điện diện rộng trong đêm oi bức (`ANY` · `NORMAL`)
- **Mô tả:** Toàn bộ khu giam chìm vào bóng tối đặc quánh lần hiếm hoi trong nhiều tháng.
- **Điều kiện:** `{"allOf":[{"countries":["SV"]}]}`
  - **[0]** Giữ yên lặng tuyệt đối và tranh thủ chợp mắt trong bóng tối — effects: `{"stats":{"sanity":4,"health":2}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Bồn chồn cảnh giác đề phòng bạo loạn trong bóng tối — effects: `{"stats":{"sanity":-4,"respect":2}}` | archetype: `{"CALCULATING":1}`

#### 163. `EVT_SV_ANY_04` — Tin đồn sai lệch về đợt ân xá (`ANY` · `NORMAL`)
- **Mô tả:** Tin đồn sắp có đợt thả diện rộng lan khắp buồng nhưng nhanh chóng bị dập tắt vào hôm sau.
- **Điều kiện:** `{"allOf":[{"countries":["SV"]}]}`
  - **[0]** Giữ cái đầu lạnh, không đặt kỳ vọng vào tin đồn — effects: `{"stats":{"sanity":1,"rehab":2}}` | archetype: `{"CALCULATING":1}`
  - **[1]** Tin theo rồi rơi vào thất vọng nặng nề — effects: `{"stats":{"sanity":-7}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 164. `EVT_SV_ANY_05` — Khẩu phần chỉ còn cơm trắng và đậu (`ANY` · `NORMAL`)
- **Mô tả:** Suất ăn hôm nay ít hơn thường lệ và nguội ngắt.
- **Điều kiện:** `{"allOf":[{"countries":["SV"]}]}`
  - **[0]** Cố ăn hết từng hạt để duy trì sự sống — effects: `{"stats":{"health":1,"sanity":-1}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Bỏ dở vì quá ngán và mệt mỏi — effects: `{"stats":{"health":-5,"sanity":-2}}` | archetype: `{"DEFIANT":1}`

#### 165. `EVT_SV_ANY_06` — Đồng cảm thầm lặng giữa những người cùng buồng (`ANY` · `NORMAL`)
- **Mô tả:** Giữa chuỗi ngày khắc nghiệt, một bạn tù khẽ nhường bạn chỗ dựa lưng thoáng hơn gần cửa sắt.
- **Điều kiện:** `{"allOf":[{"countries":["SV"]}]}`
  - **[0]** Gật đầu cảm ơn và chia sẻ chút động viên thầm lặng — effects: `{"stats":{"sanity":7,"respect":4}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Khép kín từ chối vì sợ mắc nợ ân tình trong trại — effects: `{"stats":{"sanity":-1,"respect":-2}}` | archetype: `{"CALCULATING":1}`

#### 166. `EVT_SV_POST_01` — Trạm kiểm soát quân sự giữa phố (`POST_RELEASE` · `HIGH`)
- **Mô tả:** Đội tuần tra liên ngành chặn xe buýt kiểm tra giấy tờ toàn bộ hành khách nam.
- **Điều kiện:** `{"allOf":[{"countries":["SV"]},{"minPostReleaseMonths":2},{"maxPostReleaseMonths":12}]}`
  - **[0]** Bình tĩnh xuất trình giấy trả tự do và trả lời rành mạch — effects: `{"stats":{"sanity":3,"rehab":4}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Hoang mang, toát mồ hôi và nói lắp bắp — effects: `{"stats":{"sanity":-9,"health":-2}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 167. `EVT_SV_POST_02` — Rào cản hồ sơ lý lịch khi xin việc phổ thông (`POST_RELEASE` · `HIGH`)
- **Mô tả:** Nhiều xưởng sản xuất yêu cầu giấy xác nhận không tiền án khiến đơn xin việc của bạn liên tiếp bị trả lại.
- **Điều kiện:** `{"allOf":[{"countries":["SV"]},{"minPostReleaseMonths":3},{"maxPostReleaseMonths":10}]}`
  - **[0]** Nhận làm nghề tự do, sửa xe và giao hàng tự nuôi thân — effects: `{"stats":{"funds":90,"sanity":5}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Nhờ người thân quen giới thiệu vào tiệm nhỏ của gia đình — effects: `{"stats":{"funds":110,"sanity":7}}` | archetype: `{"CALCULATING":1}`

#### 168. `EVT_SV_POST_03` — Gia đình kiệt quệ kinh tế sau thời gian lo án phí (`POST_RELEASE` · `NORMAL`)
- **Mô tả:** Trở về nhà, bạn mới biết gia đình đã phải bán bớt tài sản để chạy vạy thủ tục trong lúc bạn bị giam.
- **Điều kiện:** `{"allOf":[{"countries":["SV"]},{"minPostReleaseMonths":4}]}`
  - **[0]** Làm thêm hai ca mỗi ngày để phụ gia đình trả nợ — effects: `{"stats":{"funds":120,"health":-6,"sanity":5}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Chìm trong mặc cảm tội lỗi, khó tập trung làm việc — effects: `{"stats":{"sanity":-8}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 169. `EVT_SV_POST_04` — Cân nhắc rời quê hương tìm cuộc sống mới (`POST_RELEASE` · `NORMAL`)
- **Mô tả:** Một người họ hàng rủ bạn chuyển sang thành phố khác để bắt đầu lại nơi không ai biết quá khứ.
- **Điều kiện:** `{"allOf":[{"countries":["SV"]},{"minPostReleaseMonths":12}]}`
  - **[0]** Ở lại quê nhà, kiên trì xây dựng lại uy tín từ đầu — effects: `{"stats":{"sanity":7,"respect":5,"rehab":4}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Thu xếp hành trang chuyển đến vùng đất mới — effects: `{"stats":{"funds":-50,"sanity":9}}` | archetype: `{"CALCULATING":1}`

#### 170. `EVT_NO_EARLY_03` — Nhận khoản phụ cấp ngày (dagpenger) đầu tiên (`EARLY` · `NORMAL`)
- **Mô tả:** Hệ thống cải huấn Na Uy chuyển khoản phụ cấp sinh hoạt hằng ngày vào tài khoản mua thực phẩm của bạn.
- **Điều kiện:** `{"allOf":[{"countries":["NO"]},{"minServedMonths":4},{"maxServedMonths":6}]}`
  - **[0]** Mua rau củ, cá hồi tươi về tự nấu ăn tại bếp đơn vị — effects: `{"stats":{"funds":20,"health":6,"sanity":6}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Chi tiêu tối giản để dành tiền tích lũy cho ngày ra trại — effects: `{"stats":{"funds":45,"rehab":3}}` | archetype: `{"CALCULATING":1}`

#### 171. `EVT_NO_EARLY_04` — Khám y tế qua Mô hình Nhập khẩu (bác sĩ cộng đồng) (`EARLY` · `NORMAL`)
- **Mô tả:** Bác sĩ từ trạm y tế thành phố trực tiếp đến thăm khám — tách biệt hoàn toàn với quản lý trại giam.
- **Điều kiện:** `{"allOf":[{"countries":["NO"]},{"minServedMonths":4},{"maxServedMonths":8}]}`
  - **[0]** Trao đổi cởi mở cả về thể chất lẫn áp lực tâm lý — effects: `{"stats":{"health":8,"sanity":8}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Chỉ khám sơ qua rồi quay về phòng — effects: `{"stats":{"health":3}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 172. `EVT_NO_EARLY_05` — Buổi đi siêu thị nội bộ tự chọn thực phẩm (`EARLY` · `NORMAL`)
- **Mô tả:** Chiều thứ Năm, đơn vị bạn đến cửa hàng thực phẩm trong khuôn viên để tự mua đồ ăn cho cả tuần.
- **Điều kiện:** `{"allOf":[{"countries":["NO"]},{"minServedMonths":4},{"maxServedMonths":9}]}`
  - **[0]** Lên thực đơn cân bằng dinh dưỡng và đúng ngân sách — effects: `{"stats":{"health":5,"sanity":5,"funds":-15}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Mua đồ ăn nhanh cho tiện nghỉ ngơi — effects: `{"stats":{"sanity":4,"health":-2,"funds":-20}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 173. `EVT_NO_EARLY_06` — Cán bộ liên lạc (Contact Officer) lập kế hoạch cá nhân (`EARLY` · `NORMAL`)
- **Mô tả:** Cán bộ phụ trách riêng ngồi uống trà cùng bạn để phác thảo lộ trình học tập và tái hòa nhập dài hạn.
- **Điều kiện:** `{"allOf":[{"countries":["NO"]},{"minServedMonths":5},{"maxServedMonths":10}]}`
  - **[0]** Đặt mục tiêu hoàn thành chứng chỉ nghề và quản lý tài chính — effects: `{"stats":{"rehab":8,"sanity":6}}` | archetype: `{"DISCIPLINED":2}`
  - **[1]** Xin thêm thời gian để tự thích nghi trước khi cam kết — effects: `{"stats":{"sanity":4,"rehab":2}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 174. `EVT_NO_MID_01` — Va chạm văn hóa với bạn tù quốc tịch nước ngoài (`MID` · `NORMAL`)
- **Mô tả:** Khoảng một phần ba phạm nhân tại đây mang quốc tịch nước ngoài; sự khác biệt thói quen nấu nướng gây chút hiểu lầm trong bếp chung.
- **Điều kiện:** `{"allOf":[{"countries":["NO"]},{"minServedMonths":10}]}`
  - **[0]** Chủ động đối thoại cởi mở và tôn trọng khác biệt — effects: `{"stats":{"respect":5,"sanity":5,"rehab":4}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Giữ khoảng cách xã giao, tránh dùng bếp cùng giờ — effects: `{"stats":{"sanity":1}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 175. `EVT_NO_MID_02` — Phiên tham vấn tâm lý định kỳ (`MID` · `NORMAL`)
- **Mô tả:** Chuyên viên tâm lý mời bạn tham gia buổi trò chuyện chuyên sâu về nguyên nhân dẫn đến sai lầm quá khứ.
- **Điều kiện:** `{"allOf":[{"countries":["NO"]},{"minServedMonths":12}]}`
  - **[0]** Chia sẻ trung thực những nỗi ân hận và tổn thương sâu kín — effects: `{"stats":{"sanity":10,"rehab":8}}` | archetype: `{"DISCIPLINED":2}`
  - **[1]** Chỉ trả lời xã giao, giữ kín cảm xúc thật — effects: `{"stats":{"sanity":2,"rehab":2}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 176. `EVT_NO_MID_03` — Bữa tối tự nấu cùng các thành viên trong đơn vị (`MID` · `NORMAL`)
- **Mô tả:** Cuối tuần, đơn vị 8 người của bạn tổ chức nấu một bữa tối chung ấm cúng.
- **Điều kiện:** `{"allOf":[{"countries":["NO"]},{"minServedMonths":10}]}`
  - **[0]** Xung phong đứng bếp nấu món chính cho mọi người — effects: `{"stats":{"respect":6,"sanity":7,"funds":-15}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Phụ rửa bát và dọn dẹp bàn ăn — effects: `{"stats":{"rehab":4,"sanity":4}}` | archetype: `{"DISCIPLINED":1}`

#### 177. `EVT_NO_MID_04` — Phòng thu âm & câu lạc bộ nghệ thuật trong trại (`MID` · `NORMAL`)
- **Mô tả:** Trung tâm sinh hoạt mở cửa phòng nhạc cụ và lớp vẽ tranh cuối tuần.
- **Điều kiện:** `{"allOf":[{"countries":["NO"]},{"minServedMonths":12}]}`
  - **[0]** Tham gia học chơi guitar và viết nhạc giải tỏa cảm xúc — effects: `{"stats":{"sanity":10,"rehab":3}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Dành thời gian ôn bài cho khóa học nghề — effects: `{"stats":{"rehab":7,"sanity":2}}` | archetype: `{"DISCIPLINED":1}`

#### 178. `EVT_NO_MID_05` — Kỳ thăm gia đình tại nhà khách riêng (Family House) (`MID` · `HIGH`)
- **Mô tả:** Cơ sở cải huấn bố trí căn nhà gỗ nhỏ đầy đủ tiện nghi trong khuôn viên để bạn đón gia đình cuối tuần.
- **Điều kiện:** `{"allOf":[{"countries":["NO"]},{"minFamilySupport":1},{"minServedMonths":14}]}`
  - **[0]** Tận hưởng trọn vẹn cuối tuần ấm áp bên người thân — effects: `{"stats":{"sanity":16,"health":4,"rehab":4}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Cùng gia đình bàn bạc chi tiết kế hoạch tài chính hậu mãn hạn — effects: `{"stats":{"sanity":10,"rehab":6,"funds":40}}` | archetype: `{"CALCULATING":1}`

#### 179. `EVT_NO_MID_06` — Lớp học tiếng Na Uy / Ngoại ngữ nâng cao (`MID` · `NORMAL`)
- **Mô tả:** Giáo viên từ trường phổ thông địa phương mở khóa học ngoại ngữ và giao tiếp công sở.
- **Điều kiện:** `{"allOf":[{"countries":["NO"]},{"minServedMonths":12}]}`
  - **[0]** Theo học đều đặn và hoàn thành kỳ thi cuối khóa — effects: `{"stats":{"rehab":10,"sanity":6}}` | tags: `{"add":["REFORM_EDUCATED"]}` | archetype: `{"DISCIPLINED":2}`
  - **[1]** Bỏ giữa chừng vì thấy bài tập khá nặng — effects: `{"stats":{"sanity":1,"rehab":-2}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 180. `EVT_NO_MID_07` — Làm việc tại nông trại & chăm sóc gia súc (`MID` · `NORMAL`)
- **Mô tả:** Khu trại mở tuyển thêm người chăm sóc vườn cây và đàn cừu ngoài đảo.
- **Điều kiện:** `{"allOf":[{"countries":["NO"]},{"minServedMonths":14}]}`
  - **[0]** Đăng ký làm việc ngoài trời gần gũi thiên nhiên — effects: `{"stats":{"health":7,"sanity":8,"funds":35}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Chọn ở lại xưởng cơ khí trong nhà có phụ cấp cao hơn — effects: `{"stats":{"funds":55,"rehab":4}}` | archetype: `{"CALCULATING":1}`

#### 181. `EVT_NO_MID_08` — Tranh luận về lịch sử dụng phòng bếp chung (`MID` · `NORMAL`)
- **Mô tả:** Hai thành viên trong đơn vị bất đồng vì có người thường xuyên để chén bát qua đêm.
- **Điều kiện:** `{"allOf":[{"countries":["NO"]},{"minServedMonths":10}]}`
  - **[0]** Đề xuất bảng phân ca dọn bếp rõ ràng tại cuộc họp đơn vị — effects: `{"stats":{"rehab":5,"respect":4,"sanity":3}}` | archetype: `{"DISCIPLINED":1,"CALCULATING":1}`
  - **[1]** Lặng lẽ rửa giúp cho xong chuyện — effects: `{"stats":{"sanity":-2,"respect":2}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 182. `EVT_NO_MID_09` — Mùa đông Bắc Âu tối sớm gây trầm cảm nhẹ (`MID` · `NORMAL`)
- **Mô tả:** Mặt trời lặn từ 3 giờ chiều suốt nhiều tuần liền khiến tâm trạng nhiều người trong đơn vị chùng xuống.
- **Điều kiện:** `{"allOf":[{"countries":["NO"]},{"minServedMonths":12}]}`
  - **[0]** Tập gym đều đặn và dùng đèn trị liệu ánh sáng mỗi sáng — effects: `{"stats":{"health":5,"sanity":6}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Đóng cửa nằm dài trong phòng suốt cuối tuần — effects: `{"stats":{"sanity":-6,"health":-2}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 183. `EVT_NO_MID_10` — Hội thảo đối thoại phục hồi (Restorative Justice) (`MID` · `NORMAL`)
- **Mô tả:** Chuyên gia hòa giải mời bạn tham gia chương trình đối thoại giúp nhận thức sâu sắc tác động của hành vi phạm tội.
- **Điều kiện:** `{"allOf":[{"countries":["NO"]},{"minServedMonths":18}]}`
  - **[0]** Tham gia nghiêm túc và lắng nghe góc nhìn của cộng đồng — effects: `{"stats":{"rehab":12,"sanity":5}}` | archetype: `{"DISCIPLINED":2}`
  - **[1]** Từ chối vì chưa sẵn sàng đối mặt cảm xúc mạnh — effects: `{"stats":{"sanity":1}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 184. `EVT_NO_MID_11` — Lỗi kỷ luật nhỏ trong xưởng mộc (`MID` · `NORMAL`)
- **Mô tả:** Bạn sơ ý để quên máy bào chưa ngắt nguồn điện cuối giờ làm việc.
- **Điều kiện:** `{"allOf":[{"countries":["NO"]},{"minServedMonths":14}]}`
  - **[0]** Chủ động nhận trách nhiệm và kiểm tra lại quy trình an toàn — effects: `{"stats":{"rehab":4,"respect":3}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Đổ lỗi cho ca trước để né nhắc nhở — effects: `{"stats":{"rehab":-5,"respect":-4}}` | archetype: `{"CALCULATING":1}`

#### 185. `EVT_NO_MID_12` — Thi lấy chứng chỉ nghề quốc gia (`MID` · `NORMAL`)
- **Mô tả:** Hội đồng thi quốc gia tổ chức kỳ sát hạch cấp bằng nghề chính quy không ghi dấu nơi thụ án.
- **Điều kiện:** `{"allOf":[{"countries":["NO"]},{"minServedMonths":18}]}`
  - **[0]** Ôn tập chăm chỉ và vượt qua kỳ thi thực hành — effects: `{"stats":{"rehab":12,"funds":40,"sanity":8}}` | tags: `{"add":["REFORM_EDUCATED"]}` | archetype: `{"DISCIPLINED":2}`
  - **[1]** Hoãn sang kỳ thi năm sau vì chưa tự tin — effects: `{"stats":{"sanity":-2}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 186. `EVT_NO_MID_13` — Tham gia giải chạy bộ quanh khuôn viên trại (`MID` · `NORMAL`)
- **Mô tả:** Cán bộ và phạm nhân cùng tham gia giải chạy 5km gây quỹ từ thiện mùa thu.
- **Điều kiện:** `{"allOf":[{"countries":["NO"]},{"minServedMonths":12}]}`
  - **[0]** Hoàn thành trọn vẹn cự ly 5km — effects: `{"stats":{"health":6,"sanity":7,"rehab":3}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Đi bộ nhẹ nhàng cổ vũ mọi người — effects: `{"stats":{"health":2,"sanity":4}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 187. `EVT_NO_MID_14` — Hỗ trợ bạn tù mới bị sốc tâm lý (`MID` · `NORMAL`)
- **Mô tả:** Một người mới nhập trại ngồi thẫn thờ trong phòng sinh hoạt chung suốt cả tối.
- **Điều kiện:** `{"allOf":[{"countries":["NO"]},{"minServedMonths":16}]}`
  - **[0]** Pha hai tách cà phê và ngồi lắng nghe anh ấy tâm sự — effects: `{"stats":{"respect":6,"rehab":5,"sanity":4}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Báo nhẹ cho cán bộ liên lạc xuống hỗ trợ chuyên môn — effects: `{"stats":{"rehab":4,"sanity":2}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 188. `EVT_NO_MID_15` — Rà soát tiến độ cải huấn giữa kỳ (`MID` · `NORMAL`)
- **Mô tả:** Ban cố vấn họp cùng bạn đánh giá kết quả học tập, lao động và kế hoạch chuyển cấp an ninh.
- **Điều kiện:** `{"allOf":[{"countries":["NO"]},{"minServedMonths":20}]}`
  - **[0]** Đề xuất bổ sung khóa quản lý tài chính và kỹ năng phỏng vấn — effects: `{"stats":{"rehab":7,"sanity":5}}` | archetype: `{"CALCULATING":1,"DISCIPLINED":1}`
  - **[1]** Giữ nguyên lịch trình hiện tại đã ổn định — effects: `{"stats":{"sanity":3,"rehab":3}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 189. `EVT_NO_MID_16` — Đề xuất chuyển từ khu an ninh cao sang an ninh thấp (`MID` · `HIGH`)
- **Mô tả:** Nhờ tiến bộ rõ rệt, bạn đủ điều kiện chuyển sang cơ sở an ninh thấp không còn tường cao dây thép gai.
- **Điều kiện:** `{"allOf":[{"countries":["NO"]},{"minRehab":60}]}`
  - **[0]** Nộp đơn xin chuyển sang cơ sở an ninh thấp ngay — effects: `{"stats":{"sanity":12,"health":5,"rehab":6}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Xin ở lại thêm vài tháng để học xong khóa hiện tại — effects: `{"stats":{"rehab":8,"sanity":3}}` | archetype: `{"CALCULATING":1}`

#### 190. `EVT_NO_LATE_01` — Đủ mốc 2/3 bản án — Xét thả sớm có điều kiện (`LATE` · `HIGH`)
- **Mô tả:** Theo luật cải huấn Na Uy, bạn đủ điều kiện nộp đơn xin `prøveløslatelse` (thả sớm có điều kiện).
- **Điều kiện:** `{"allOf":[{"countries":["NO"]},{"minServedMonths":36},{"minRehab":60}]}`
  - **[0]** Nộp hồ sơ kèm kế hoạch nhà ở và việc làm chi tiết — effects: `{"stats":{"rehab":8,"sanity":10},"special":{"reduceSentenceRatio":0.15}}` | archetype: `{"DISCIPLINED":2}`
  - **[1]** Chọn tiếp tục hoàn tất khóa học nghề trong trại trước khi ra — effects: `{"stats":{"rehab":10,"sanity":4}}` | archetype: `{"CALCULATING":1}`

#### 191. `EVT_NO_LATE_02` — Chuyển sang nhà trung chuyển (Halfway House) (`LATE` · `HIGH`)
- **Mô tả:** Bạn được chấp thuận chuyển sang `overgangsbolig` — vừa đi làm ban ngày ngoài thành phố, vừa về ngủ buổi tối.
- **Điều kiện:** `{"allOf":[{"countries":["NO"]},{"maxSentenceRemaining":12},{"minRehab":65}]}`
  - **[0]** Chuyển sang nhà trung chuyển để làm quen nhịp sống xã hội — effects: `{"stats":{"funds":80,"sanity":10,"rehab":6}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Ở lại trại mở quen thuộc cho tới ngày mãn hạn — effects: `{"stats":{"sanity":4}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 192. `EVT_NO_LATE_03` — Đeo vòng giám sát điện tử thi hành án cộng đồng (`LATE` · `NORMAL`)
- **Mô tả:** Cơ quan cải huấn đề xuất cho bạn thi hành phần án cuối tại nhà với vòng định vị điện tử.
- **Điều kiện:** `{"allOf":[{"countries":["NO"]},{"maxSentenceRemaining":9}]}`
  - **[0]** Tuân thủ nghiêm ngặt khung giờ đi làm và ở nhà — effects: `{"stats":{"sanity":10,"rehab":7}}` | archetype: `{"DISCIPLINED":2}`
  - **[1]** Cảm thấy gò bó, áp lực dưới sự giám sát từng phút — effects: `{"stats":{"sanity":-3,"rehab":2}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 193. `EVT_NO_LATE_04` — Buổi làm việc đầu tiên với cố vấn phúc lợi NAV (`LATE` · `HIGH`)
- **Mô tả:** Cán bộ Cơ quan Lao động và Phúc lợi Na Uy (NAV) đến gặp bạn trước ngày mãn hạn để đảm bảo không ai bị đẩy ra đường.
- **Điều kiện:** `{"allOf":[{"countries":["NO"]},{"maxSentenceRemaining":6}]}`
  - **[0]** Lập hồ sơ xin hỗ trợ nhà ở chuyển tiếp và kết nối việc làm — effects: `{"stats":{"funds":90,"sanity":10,"rehab":5}}` | archetype: `{"CALCULATING":1,"DISCIPLINED":1}`
  - **[1]** Tự tìm việc độc lập không cần trợ cấp — effects: `{"stats":{"respect":5,"sanity":5}}` | archetype: `{"DEFIANT":1}`

#### 194. `EVT_NO_LATE_05` — Kỳ nghỉ phép ngắn ngày (Permisjon) về thăm nhà (`LATE` · `NORMAL`)
- **Mô tả:** Hồ sơ cải tạo tốt giúp bạn được duyệt 48 giờ nghỉ phép tự do về thăm gia đình.
- **Điều kiện:** `{"allOf":[{"countries":["NO"]},{"maxSentenceRemaining":12},{"hasTag":"GOOD_CONDUCT"}]}`
  - **[0]** Về thăm người thân và quay lại trại đúng từng phút — effects: `{"stats":{"sanity":14,"rehab":6}}` | archetype: `{"DISCIPLINED":2}`
  - **[1]** Hồi hộp trước ánh nhìn của phố xá nhưng vẫn hoàn thành chuyến đi — effects: `{"stats":{"sanity":6,"rehab":4}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 195. `EVT_NO_LATE_06` — Hoàn tất dự án tốt nghiệp khóa học nghề (`LATE` · `NORMAL`)
- **Mô tả:** Sản phẩm thực hành cuối khóa của bạn được trưng bày trước hội đồng doanh nghiệp đối tác.
- **Điều kiện:** `{"allOf":[{"countries":["NO"]},{"hasTag":"REFORM_EDUCATED"},{"maxSentenceRemaining":12}]}`
  - **[0]** Đầu tư công sức trình bày xuất sắc — effects: `{"stats":{"rehab":8,"funds":60,"sanity":8}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Hoàn thành ở mức đạt yêu cầu — effects: `{"stats":{"rehab":4,"sanity":4}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 196. `EVT_NO_LATE_07` — Quản lý tài chính cá nhân chuẩn bị ra trại (`LATE` · `NORMAL`)
- **Mô tả:** Cố vấn tài chính giúp bạn mở lại tài khoản ngân hàng và lập ngân sách 6 tháng đầu tự do.
- **Điều kiện:** `{"allOf":[{"countries":["NO"]},{"maxSentenceRemaining":6}]}`
  - **[0]** Lập bảng chi tiêu chặt chẽ ưu tiên tiền thuê nhà và tiết kiệm — effects: `{"stats":{"funds":40,"sanity":6}}` | archetype: `{"CALCULATING":2}`
  - **[1]** Mua sắm trước một số đồ gia dụng mới cho căn hộ sắp tới — effects: `{"stats":{"funds":-30,"sanity":8}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 197. `EVT_NO_LATE_08` — Phỏng vấn thử với doanh nghiệp đối tác (`LATE` · `NORMAL`)
- **Mô tả:** Một công ty địa phương đến tổ chức phỏng vấn tuyển dụng trực tiếp cho các phạm nhân sắp ra trại.
- **Điều kiện:** `{"allOf":[{"countries":["NO"]},{"maxSentenceRemaining":6}]}`
  - **[0]** Trung thực về quá khứ và chứng minh năng lực chuyên môn — effects: `{"stats":{"funds":50,"rehab":6,"sanity":7}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Ngại ngùng, thiếu tự tin khi nhắc tới bản án cũ — effects: `{"stats":{"sanity":-3}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 198. `EVT_NO_LATE_09` — Đánh giá tâm lý chống tái phạm trước mãn hạn (`LATE` · `NORMAL`)
- **Mô tả:** Chuyên viên tâm lý cùng bạn rà soát lại các tình huống dễ gây căng thẳng ngoài xã hội.
- **Điều kiện:** `{"allOf":[{"countries":["NO"]},{"maxSentenceRemaining":4}]}`
  - **[0]** Xác định rõ danh sách rủi ro và cách tìm kiếm hỗ trợ khi cần — effects: `{"stats":{"rehab":6,"sanity":7}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Trả lời nhanh cho xong thủ tục — effects: `{"stats":{"sanity":1}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 199. `EVT_NO_LATE_10` — Trả chìa khóa phòng riêng & chia tay cán bộ (`LATE` · `NORMAL`)
- **Mô tả:** Bạn dọn sạch căn phòng có cửa sổ nhìn ra hàng thông và trao lại chìa khóa cho cán bộ liên lạc.
- **Điều kiện:** `{"allOf":[{"countries":["NO"]},{"maxSentenceRemaining":2}]}`
  - **[0]** Cảm ơn sự tôn trọng và hỗ trợ suốt chặng đường cải huấn — effects: `{"stats":{"sanity":10,"rehab":5}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Lặng lẽ mỉm cười bước qua cánh cổng không rào chắn — effects: `{"stats":{"sanity":7}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 200. `EVT_NO_ANY_01` — Sự cố nhỏ trong phòng giặt chung (`ANY` · `NORMAL`)
- **Mô tả:** Máy sấy bị kẹt khiến quần áo của bạn bị ẩm ngay trước buổi học sáng.
- **Điều kiện:** `{"allOf":[{"countries":["NO"]}]}`
  - **[0]** Nhờ nhân viên kỹ thuật xử lý nhẹ nhàng và mượn tạm đồ sạch — effects: `{"stats":{"sanity":2,"rehab":2}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Cáu gắt phàn nàn làm mất hòa khí trong đơn vị — effects: `{"stats":{"sanity":-3,"respect":-2}}` | archetype: `{"DEFIANT":1}`

#### 201. `EVT_NO_ANY_02` — Cảm giác cô lập dù điều kiện vật chất tốt (`ANY` · `NORMAL`)
- **Mô tả:** Căn phòng ấm áp và đủ tiện nghi, nhưng sự tước đoạt quyền tự do đi lại vẫn khiến lòng bạn chùng xuống.
- **Điều kiện:** `{"allOf":[{"countries":["NO"]}]}`
  - **[0]** Chủ động ra phòng sinh hoạt chung trò chuyện cùng mọi người — effects: `{"stats":{"sanity":6,"respect":2}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Ngồi viết nhật ký đối thoại với chính mình — effects: `{"stats":{"sanity":5,"rehab":3}}` | archetype: `{"DISCIPLINED":1}`

#### 202. `EVT_NO_ANY_03` — Đợt kiểm tra ngẫu nhiên chất kích thích (`ANY` · `NORMAL`)
- **Mô tả:** Nhân viên y tế thông báo lấy mẫu xét nghiệm ngẫu nhiên định kỳ cho cả đơn vị.
- **Điều kiện:** `{"allOf":[{"countries":["NO"]}]}`
  - **[0]** Hợp tác vui vẻ, kết quả âm tính sạch sẽ — effects: `{"stats":{"rehab":5,"sanity":2}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Tỏ vẻ khó chịu vì thấy bị xâm phạm riêng tư — effects: `{"stats":{"rehab":-2,"sanity":-2}}` | archetype: `{"DEFIANT":1}`

#### 203. `EVT_NO_ANY_04` — Mượn sách chuyên ngành từ thư viện thành phố (`ANY` · `NORMAL`)
- **Mô tả:** Thủ thư mang vào thùng sách mới đặt từ hệ thống thư viện công cộng thành phố.
- **Điều kiện:** `{"allOf":[{"countries":["NO"]}]}`
  - **[0]** Mượn sách kỹ thuật và kinh doanh để nâng cao kiến thức — effects: `{"stats":{"rehab":6,"sanity":4}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Mượn tiểu thuyết trinh thám Bắc Âu đọc giải trí — effects: `{"stats":{"sanity":7}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 204. `EVT_NO_ANY_05` — Lỡ tay làm hỏng dụng cụ trong xưởng thực hành (`ANY` · `NORMAL`)
- **Mô tả:** Lưỡi cưa máy bị gãy trong lúc bạn đang cắt tấm gỗ dày.
- **Điều kiện:** `{"allOf":[{"countries":["NO"]}]}`
  - **[0]** Báo ngay cho hướng dẫn viên để thay lưỡi an toàn — effects: `{"stats":{"rehab":4,"sanity":2}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Tự tháo lắp sửa lại nhưng làm hỏng thêm trục giữ — effects: `{"stats":{"rehab":-4,"funds":-20}}` | archetype: `{"DEFIANT":1}`

#### 205. `EVT_NO_ANY_06` — Ngày tuyết rơi dày hủy hoạt động ngoài trời (`ANY` · `NORMAL`)
- **Mô tả:** Cơn bão tuyết phủ trắng sân tập khiến mọi hoạt động ngoài trời phải tạm hoãn.
- **Điều kiện:** `{"allOf":[{"countries":["NO"]}]}`
  - **[0]** Chơi cờ vua và trò chuyện cùng bạn cùng đơn vị trong phòng ấm — effects: `{"stats":{"sanity":6,"respect":3}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Tự tập thể lực trong phòng riêng giữ phong độ — effects: `{"stats":{"health":4,"rehab":2}}` | archetype: `{"DISCIPLINED":1}`

#### 206. `EVT_NO_POST_01` — Nhận căn hộ hỗ trợ chuyển tiếp từ NAV (`POST_RELEASE` · `HIGH`)
- **Mô tả:** Bạn nhận chìa khóa căn hộ nhỏ gọn sạch sẽ được hỗ trợ tiền thuê trong giai đoạn đầu tái hòa nhập.
- **Điều kiện:** `{"allOf":[{"countries":["NO"]},{"minPostReleaseMonths":1},{"maxPostReleaseMonths":3}]}`
  - **[0]** Dọn dẹp gọn gàng và thiết lập nhịp sống kỷ luật mới — effects: `{"stats":{"sanity":10,"health":4,"rehab":5}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Cảm thấy hơi trống trải khi lần đầu sống một mình hoàn toàn — effects: `{"stats":{"sanity":3}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 207. `EVT_NO_POST_02` — Ngày đầu đi làm chính thức sau đào tạo nghề (`POST_RELEASE` · `NORMAL`)
- **Mô tả:** Bạn khoác áo đồng phục xưởng kỹ thuật, bắt đầu ca làm chính thức đầu tiên ngoài xã hội.
- **Điều kiện:** `{"allOf":[{"countries":["NO"]},{"minPostReleaseMonths":3},{"maxPostReleaseMonths":9}]}`
  - **[0]** Làm việc đúng giờ, cầu thị và hòa đồng với đồng nghiệp — effects: `{"stats":{"funds":140,"sanity":8,"rehab":5}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Áp lực sợ đồng nghiệp biết quá khứ nên làm việc khép kín — effects: `{"stats":{"funds":110,"sanity":-2}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 208. `EVT_NO_POST_03` — Duy trì buổi gặp nhóm hỗ trợ cộng đồng (`POST_RELEASE` · `NORMAL`)
- **Mô tả:** Hội cựu phạm nhân tái hòa nhập mời bạn dự buổi cà phê chia sẻ kinh nghiệm cuối tháng.
- **Điều kiện:** `{"allOf":[{"countries":["NO"]},{"minPostReleaseMonths":6}]}`
  - **[0]** Tham gia đều đặn để giữ vững tinh thần và giúp người mới ra — effects: `{"stats":{"sanity":8,"respect":4,"rehab":4}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Ngừng tham gia vì công việc hiện tại đã rất bận rộn — effects: `{"stats":{"funds":40,"sanity":2}}` | archetype: `{"CALCULATING":1}`

#### 209. `EVT_NO_POST_04` — Tự chủ tài chính sau 1 năm tự do (`POST_RELEASE` · `NORMAL`)
- **Mô tả:** Bảng lương ổn định suốt 12 tháng giúp bạn không còn cần bất kỳ khoản trợ cấp chuyển tiếp nào.
- **Điều kiện:** `{"allOf":[{"countries":["NO"]},{"minPostReleaseMonths":12}]}`
  - **[0]** Trích một phần lập quỹ tiết kiệm dài hạn — effects: `{"stats":{"funds":120,"sanity":8}}` | archetype: `{"CALCULATING":1}`
  - **[1]** Tự thưởng một chuyến đi ngắn ngắm vịnh biển cuối tuần — effects: `{"stats":{"funds":-30,"sanity":14,"health":4}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 210. `EVT_ALL_EARLY_01` — Đêm đầu tiên nghe tiếng còi báo động xa xa (`EARLY` · `NORMAL`)
- **Mô tả:** Tiếng còi báo động từ một khu khác vang lên giữa đêm khuya khiến cả dãy buồng nín thở.
- **Điều kiện:** `{"allOf":[{"minServedMonths":4},{"maxServedMonths":6}]}`
  - **[0]** Giữ bình tĩnh, hít thở sâu và nằm yên tại chỗ — effects: `{"stats":{"sanity":3,"rehab":2}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Lo lắng thức trắng đêm lắng nghe mọi động tĩnh — effects: `{"stats":{"sanity":-5,"health":-2}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 211. `EVT_ALL_EARLY_02` — Lập danh sách đồ dùng cần mua dài hạn (`EARLY` · `NORMAL`)
- **Mô tả:** Sau vài tháng đầu, bạn hiểu rõ món đồ nào thực sự hữu ích và thứ gì chỉ gây tốn kém.
- **Điều kiện:** `{"allOf":[{"minServedMonths":4},{"maxServedMonths":6}]}`
  - **[0]** Ưu tiên thực phẩm bổ sung và đồ giữ gìn sức khỏe — effects: `{"stats":{"funds":-20,"health":5}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Ưu tiên tích trữ tiền mặt phòng biến cố bất ngờ — effects: `{"stats":{"sanity":2,"rehab":2}}` | archetype: `{"CALCULATING":2}`

#### 212. `EVT_ALL_EARLY_03` — Lời khuyên từ một phạm nhân sắp mãn hạn (`EARLY` · `NORMAL`)
- **Mô tả:** Một người đã thụ án gần 10 năm ngồi cạnh bạn ngoài sân, kể lại sai lầm lớn nhất của ông ở năm đầu.
- **Điều kiện:** `{"allOf":[{"minServedMonths":4},{"maxServedMonths":8}]}`
  - **[0]** Lắng nghe kỹ và ghi nhớ bài học giữ kỷ luật — effects: `{"stats":{"rehab":5,"sanity":4}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Cười xã giao rồi bỏ ngoài tai — effects: `{"stats":{"respect":2}}` | archetype: `{"DEFIANT":1}`

#### 213. `EVT_ALL_EARLY_04` — Bắt đầu thói quen viết nhật ký thụ án (`EARLY` · `NORMAL`)
- **Mô tả:** Bạn tìm được một cuốn sổ tay nhỏ và chiếc bút bi ngắn ở tủ đồ chung.
- **Điều kiện:** `{"allOf":[{"minServedMonths":4},{"maxServedMonths":9}]}`
  - **[0]** Viết nhật ký đều đặn mỗi tối để giữ đầu óc mạch lạc — effects: `{"stats":{"sanity":7,"rehab":3}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Ngại bị người khác đọc trộm nên không ghi chép gì — effects: `{"stats":{"sanity":0}}` | archetype: `{"CALCULATING":1}`

#### 214. `EVT_ALL_TAG_01` — Bị quản giáo đưa vào diện theo dõi đặc biệt (`MID` · `HIGH`)
- **Mô tả:** Tiếng xấu từ các lần va chạm trước khiến quản giáo thường xuyên kiểm tra riêng bạn.
- **Điều kiện:** `{"allOf":[{"minStrikes":2}]}`
  - **[0]** Giữ thái độ điềm đạm, chứng minh bạn đã biết kiềm chế — effects: `{"stats":{"rehab":6,"sanity":2,"respect":-2}}` | archetype: `{"DISCIPLINED":2}`
  - **[1]** Tỏ thái độ bất cần, nhìn thẳng thách thức — effects: `{"stats":{"respect":6,"rehab":-6,"sanity":-3}}` | archetype: `{"DEFIANT":2}`

#### 215. `EVT_ALL_TAG_02` — Đàn anh máu mặt tìm đến thử lửa (`MID` · `HIGH`)
- **Mô tả:** Nghe tiếng bạn không dễ bắt nạt, một tay anh chị khu khác cố tình va vai gây sự ngoài sân.
- **Điều kiện:** `{"allOf":[{"minRespect":65},{"minStrikes":1}]}`
  - **[0]** Nhận lời thách đấu để giữ vững tiếng nói — effects: `{"stats":{"health":-10,"respect":10,"rehab":-6}}` | archetype: `{"DEFIANT":2}`
  - **[1]** Nói chuyện cứng rắn nhưng khéo léo hạ nhiệt tránh đổ máu — effects: `{"stats":{"respect":4,"sanity":3,"rehab":3}}` | archetype: `{"CALCULATING":2}`

#### 216. `EVT_ALL_TAG_03` — Hồ sơ giảm án bị soi kỹ vì tiền sử bạo lực (`LATE` · `HIGH`)
- **Mô tả:** Hội đồng rà soát đặt dấu hỏi lớn về các ghi nhận xô xát trong hồ sơ cũ của bạn.
- **Điều kiện:** `{"allOf":[{"minStrikes":2}]}`
  - **[0]** Xin xác nhận tiến bộ gần đây từ cán bộ phụ trách — effects: `{"stats":{"rehab":6,"sanity":4}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Chấp nhận chờ kỳ xét tiếp theo mà không tranh cãi — effects: `{"stats":{"sanity":-5}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 217. `EVT_ALL_TAG_04` — Được giao làm phụ trách thư viện / kho đồ (`MID` · `NORMAL`)
- **Mô tả:** Nhờ chấp hành tốt nội quy, cán bộ tin tưởng giao bạn quản lý tủ sách và sổ cấp phát đồ dùng.
- **Điều kiện:** `{"allOf":[{"hasTag":"GOOD_CONDUCT"}]}`
  - **[0]** Nhận nhiệm vụ với tinh thần trách nhiệm cao — effects: `{"stats":{"rehab":8,"sanity":7,"funds":25}}` | tags: `{"add":["TRUSTED_INMATE"]}` | archetype: `{"DISCIPLINED":2}`
  - **[1]** Từ chối khéo vì ngại bị bạn tù nói là "người của trại" — effects: `{"stats":{"respect":4,"sanity":1}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 218. `EVT_ALL_TAG_05` — Được ưu tiên suất khám y tế & nghỉ ngơi (`MID` · `NORMAL`)
- **Mô tả:** Khu cải tạo tốt của bạn được ưu tiên lịch khám răng và kiểm tra sức khỏe định kỳ sớm.
- **Điều kiện:** `{"allOf":[{"hasTag":"GOOD_CONDUCT"}]}`
  - **[0]** Tận dụng lịch khám để hồi phục thể lực — effects: `{"stats":{"health":8,"sanity":4}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Nhường suất sớm cho một bạn tù lớn tuổi đang đau yếu — effects: `{"stats":{"respect":7,"rehab":5,"sanity":5}}` | archetype: `{"DISCIPLINED":1}`

#### 219. `EVT_ALL_TAG_06` — Tên bạn xuất hiện trong danh sách gương cải tạo (`LATE` · `HIGH`)
- **Mô tả:** Bảng tin phân trại tuyên dương bạn là một trong những phạm nhân giữ nề nếp ổn định nhất năm.
- **Điều kiện:** `{"allOf":[{"hasTag":"GOOD_CONDUCT"}]}`
  - **[0]** Khiêm tốn giữ vững phong độ cho tới ngày ra trại — effects: `{"stats":{"rehab":8,"sanity":6}}` | archetype: `{"DISCIPLINED":2}`
  - **[1]** Cảnh giác hơn vì biết nhóm quậy phá bắt đầu ganh ghét — effects: `{"stats":{"sanity":2,"respect":3}}` | archetype: `{"CALCULATING":1}`

#### 220. `EVT_ALL_TAG_07` — Băng đảng yêu cầu đóng góp quỹ hoạt động (`MID` · `HIGH`)
- **Mô tả:** Thủ lĩnh nhóm yêu cầu các thành viên trích một phần tiền lưu ký để lo hàng và hỗ trợ anh em đang bị biệt giam.
- **Điều kiện:** `{"allOf":[{"hasTag":"GANG_PROTECTION"}]}`
  - **[0]** Nộp tiền đầy đủ để giữ vững vị thế trong băng — effects: `{"stats":{"funds":-45,"respect":8,"rehab":-3}}` | archetype: `{"CALCULATING":1}`
  - **[1]** Khất lần với lý do tài khoản đang cạn — effects: `{"stats":{"respect":-7,"sanity":-3}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 221. `EVT_ALL_TAG_08` — Phe đối địch phục kích ngoài hành lang (`LATE` · `HIGH`)
- **Mô tả:** Hai tên thuộc băng đối thủ bất ngờ chặn đầu bạn ở góc khuất gần khu giặt là.
- **Điều kiện:** `{"allOf":[{"hasTag":"GANG_PROTECTION"}]}`
  - **[0]** Chiến đấu mở đường thoát thân — effects: `{"stats":{"health":-12,"respect":10,"rehab":-5}}` | archetype: `{"DEFIANT":2}`
  - **[1]** Chạy nhanh về phía chốt trực ban gọi bảo vệ — effects: `{"stats":{"health":-3,"respect":-8,"rehab":3}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 222. `EVT_ALL_TAG_09` — Đàn em cũ tìm đến lôi kéo quay lại băng (`LATE` · `HIGH`)
- **Mô tả:** Một thành viên cũ từng thân với bạn thì thầm mời bạn quay lại giữ vai trò cốt cán với nhiều quyền lợi.
- **Điều kiện:** `{"allOf":[{"hasTag":"DEBT_TO_GANG"}]}`
  - **[0]** Dứt khoát từ chối, khẳng định đã rửa tay gác kiếm — effects: `{"stats":{"rehab":10,"sanity":6,"respect":-4}}` | tags: `{"remove":["DEBT_TO_GANG"]}` | archetype: `{"DISCIPLINED":2}`
  - **[1]** Dao động, nhận lời giúp một việc nhỏ cuối cùng — effects: `{"stats":{"funds":50,"respect":7,"rehab":-8}}` | tags: `{"add":["GANG_PROTECTION"],"remove":["DEBT_TO_GANG"]}` | archetype: `{"CALCULATING":1}`

#### 223. `EVT_ALL_TAG_10` — Bị cô lập hoàn toàn trong nhà ăn (`MID` · `HIGH`)
- **Mô tả:** Vừa bê khay cơm tới bàn, tất cả những người ngồi xung quanh đều đứng dậy dạt sang dãy khác.
- **Điều kiện:** `{"allOf":[{"hasTag":"SNITCH_KNOWN"}]}`
  - **[0]** Ngồi ăn một mình thật bình tĩnh, không để lộ sự yếu đuối — effects: `{"stats":{"sanity":-4,"rehab":3}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Xin cán bộ cho nhận suất ăn riêng về buồng — effects: `{"stats":{"sanity":-2,"respect":-5,"health":2}}` | archetype: `{"CALCULATING":1}`

#### 224. `EVT_ALL_TAG_11` — Lời đe dọa ngầm trước ngày ra trại (`LATE` · `HIGH`)
- **Mô tả:** Một mẩu giấy gấp tư nhét dưới cửa buồng nhắc bạn rằng "món nợ phản bội không tự xóa khi ra cổng".
- **Điều kiện:** `{"allOf":[{"hasTag":"BETRAYER"}]}`
  - **[0]** Báo cáo ban an ninh để được bố trí lộ trình ra trại kín đáo — effects: `{"stats":{"sanity":4,"rehab":4}}` | archetype: `{"CALCULATING":1}`
  - **[1]** Xé nát tờ giấy, tự lên phương án cắt đuôi khi ra ngoài — effects: `{"stats":{"sanity":-5,"respect":4}}` | archetype: `{"DEFIANT":1}`

#### 225. `EVT_ALL_TAG_12` — Nỗi trống trải vào ngày lễ không có người thăm (`MID` · `NORMAL`)
- **Mô tả:** Nhìn từng tốp phạm nhân rạng rỡ ra phòng thăm gặp, bạn chỉ có một mình trong buồng trống.
- **Điều kiện:** `{"allOf":[{"maxFamilySupport":0}]}`
  - **[0]** Tập trung đọc sách và tập thể dục để lấp đầy khoảng trống — effects: `{"stats":{"health":4,"sanity":3,"rehab":3}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Nằm úp mặt xuống gối chìm trong tuyệt vọng — effects: `{"stats":{"sanity":-8}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 226. `EVT_ALL_TAG_13` — Bức thư bất ngờ xin hàn gắn từ người thân cũ (`LATE` · `NORMAL`)
- **Mô tả:** Sau nhiều năm cắt đứt, một người em họ gửi thư hỏi thăm và nói gia đình vẫn mong bạn làm lại.
- **Điều kiện:** `{"allOf":[{"maxFamilySupport":0}]}`
  - **[0]** Mở lòng hồi âm chân thành, trân trọng cơ hội hàn gắn — effects: `{"stats":{"sanity":12,"rehab":5},"flags":{"familySupport":1}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Từ chối hồi âm vì vết thương cũ quá sâu — effects: `{"stats":{"sanity":-3,"respect":2}}` | archetype: `{"DEFIANT":1}`

#### 227. `EVT_ALL_TAG_14` — Bạn tù nhờ viết đơn khiếu nại & đọc tài liệu (`MID` · `NORMAL`)
- **Mô tả:** Biết bạn có học thức và am hiểu văn bản, vài phạm nhân tìm đến nhờ soạn đơn trình bày hoàn cảnh.
- **Điều kiện:** `{"allOf":[{"hasTag":"REFORM_EDUCATED"}]}`
  - **[0]** Giúp đỡ miễn phí tận tình — effects: `{"stats":{"respect":7,"rehab":5,"sanity":4}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Nhận viết giúp kèm một chút phí lưu ký nhỏ — effects: `{"stats":{"funds":35,"respect":3}}` | archetype: `{"CALCULATING":2}`

#### 228. `EVT_ALL_TAG_15` — Chứng chỉ học tập mở ra cơ hội việc làm sớm (`LATE` · `NORMAL`)
- **Mô tả:** Trung tâm hướng nghiệp đánh giá cao bảng điểm và giới thiệu hồ sơ của bạn cho nhà tuyển dụng.
- **Điều kiện:** `{"allOf":[{"hasTag":"REFORM_EDUCATED"}]}`
  - **[0]** Gửi hồ sơ kết nối sớm để chốt việc làm sau mãn hạn — effects: `{"stats":{"funds":50,"sanity":9,"rehab":5}}` | archetype: `{"CALCULATING":1,"DISCIPLINED":1}`
  - **[1]** Giữ chứng chỉ làm hành trang tự lập khi ra ngoài — effects: `{"stats":{"sanity":5,"rehab":3}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 229. `EVT_ALL_TAG_16` — Bị biệt lập an ninh sau vụ bạo loạn năm xưa (`LATE` · `HIGH`)
- **Mô tả:** Dù thời gian đã trôi qua, hồ sơ "cầm đầu bạo loạn" khiến bạn vẫn bị giám sát ở mức cao nhất.
- **Điều kiện:** `{"allOf":[{"hasTag":"SOLITARY_TRAUMA"}]}`
  - **[0]** Chấp hành kỷ luật mẫu mực để sớm ra khỏi danh sách đen — effects: `{"stats":{"rehab":7,"sanity":2,"respect":-3}}` | archetype: `{"DISCIPLINED":2}`
  - **[1]** Giữ khí phách thủ lĩnh, không chịu cúi đầu — effects: `{"stats":{"respect":9,"rehab":-6,"sanity":-3}}` | archetype: `{"DEFIANT":2}`

#### 230. `EVT_ALL_STANCE_01` — Vượt chỉ tiêu lao động nặng nhận thưởng nóng (`MID` · `NORMAL`)
- **Mô tả:** Năng suất vượt trội cả tháng của bạn giúp xưởng giao hàng trước tiến độ.
- **Điều kiện:** `{"allOf":[{"stance":"HARD_LABOR"}]}`
  - **[0]** Nhận toàn bộ khoản thưởng vào sổ lưu ký — effects: `{"stats":{"funds":45,"rehab":4}}` | archetype: `{"CALCULATING":1}`
  - **[1]** Xin quy đổi thành hai ngày nghỉ hồi phục sức khỏe — effects: `{"stats":{"health":8,"sanity":6}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 231. `EVT_ALL_STANCE_02` — Đau lưng mãn tính do bê vác quá sức (`MID` · `NORMAL`)
- **Mô tả:** Cơn đau nhói vùng thắt lưng ập đến khi bạn nâng kiện hàng nặng cuối ca chiều.
- **Điều kiện:** `{"allOf":[{"stance":"HARD_LABOR"}]}`
  - **[0]** Xin nghỉ tạm vài ngày điều trị dứt điểm — effects: `{"stats":{"health":6,"funds":-15,"rehab":-2}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Cắn răng làm tiếp để giữ đủ ngày công — effects: `{"stats":{"health":-9,"funds":25,"rehab":3}}` | archetype: `{"DEFIANT":1}`

#### 232. `EVT_ALL_STANCE_03` — Đồng đội lao động gặp khó khăn cần phụ giúp (`MID` · `NORMAL`)
- **Mô tả:** Một bạn cùng đội bị trượt tay làm đổ kiện nguyên liệu ngay sát giờ nghiệm thu.
- **Điều kiện:** `{"allOf":[{"stance":"HARD_LABOR"}]}`
  - **[0]** Xắn tay phụ dọn và làm bù giúp anh ấy kịp giờ — effects: `{"stats":{"health":-3,"respect":7,"rehab":4}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Tập trung hoàn thành phần việc của mình trước đã — effects: `{"stats":{"funds":15,"respect":-3}}` | archetype: `{"CALCULATING":1}`

#### 233. `EVT_ALL_STANCE_04` — Tránh được một vụ xô xát nhờ sống kín tiếng (`MID` · `NORMAL`)
- **Mô tả:** Một cuộc ẩu đả lớn nổ ra ở khu sân chính đúng lúc bạn đang lặng lẽ ở góc đọc sách.
- **Điều kiện:** `{"allOf":[{"stance":"LAY_LOW"}]}`
  - **[0]** Tiếp tục giữ thế vô hình, không tò mò dính líu — effects: `{"stats":{"sanity":6,"rehab":4}}` | archetype: `{"PRAGMATIC_SURVIVOR":2}`
  - **[1]** Lặng lẽ quan sát ghi nhớ mặt các nhóm gây rối để phòng thân — effects: `{"stats":{"sanity":3,"respect":2}}` | archetype: `{"CALCULATING":1}`

#### 234. `EVT_ALL_STANCE_05` — Bị hiểu nhầm là yếu thế do quá im lặng (`MID` · `NORMAL`)
- **Mô tả:** Thấy bạn ít nói và không tụ tập, một kẻ mới nổi tìm cách ép bạn nhường suất ghế tốt.
- **Điều kiện:** `{"allOf":[{"stance":"LAY_LOW"}]}`
  - **[0]** Lên tiếng đặt ranh giới rõ ràng bằng giọng điềm tĩnh nhưng cứng rắn — effects: `{"stats":{"respect":6,"sanity":3}}` | archetype: `{"DEFIANT":1}`
  - **[1]** Lặng lẽ đổi chỗ để tránh leo thang căng thẳng — effects: `{"stats":{"respect":-4,"rehab":3}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 235. `EVT_ALL_STANCE_06` — Tìm thấy góc yên tĩnh hiếm hoi trong trại (`ANY` · `NORMAL`)
- **Mô tả:** Cuối hành lang thư viện có một khung cửa sổ nhỏ đón nắng chiều hầu như không ai qua lại.
- **Điều kiện:** `{"allOf":[{"stance":"LAY_LOW"}]}`
  - **[0]** Dành một giờ ngồi lặng yên suy ngẫm về cuộc đời — effects: `{"stats":{"sanity":8,"rehab":2}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Chia sẻ góc nhỏ ấy với một bạn tù hiền lành cùng chí hướng — effects: `{"stats":{"sanity":6,"respect":4}}` | archetype: `{"DISCIPLINED":1}`

#### 236. `EVT_ALL_STANCE_07` — Nắm được tin nội bộ sớm nhờ quan hệ rộng (`MID` · `NORMAL`)
- **Mô tả:** Nhờ quen biết khắp các tổ, bạn biết trước tin tuần tới sẽ có đợt kiểm tra gắt gao và điều chỉnh phân công.
- **Điều kiện:** `{"allOf":[{"stance":"SOCIALIZE"}]}`
  - **[0]** Tận dụng thông tin chuẩn bị trước và kiếm chút lợi ích — effects: `{"stats":{"funds":35,"sanity":5}}` | archetype: `{"CALCULATING":2}`
  - **[1]** Giữ kín cho bản thân và dọn dẹp buồng thật gọn — effects: `{"stats":{"rehab":4,"sanity":4}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 237. `EVT_ALL_STANCE_08` — Bị kéo vào cuộc tranh cãi giữa hai người quen (`MID` · `NORMAL`)
- **Mô tả:** Hai bạn tù bạn đều chơi thân xảy ra mâu thuẫn nợ nần và cùng đòi bạn đứng về phía họ.
- **Điều kiện:** `{"allOf":[{"stance":"SOCIALIZE"}]}`
  - **[0]** Đứng ra hòa giải khéo léo để cả hai giữ thể diện — effects: `{"stats":{"respect":7,"rehab":4,"sanity":3}}` | archetype: `{"CALCULATING":1,"DISCIPLINED":1}`
  - **[1]** Đứng hẳn về phía người có thế lực mạnh hơn — effects: `{"stats":{"respect":5,"sanity":-3}}` | archetype: `{"CALCULATING":1}`

#### 238. `EVT_ALL_STANCE_09` — Nhận quà nhỏ cảm ơn từ mạng lưới bạn tù (`ANY` · `NORMAL`)
- **Mô tả:** Một người bạn từng giúp đỡ gửi tặng bạn vài gói cà phê và đồ ăn vặt sau buổi thăm gặp.
- **Điều kiện:** `{"allOf":[{"stance":"SOCIALIZE"}]}`
  - **[0]** Vui vẻ nhận lấy và hẹn sẽ đáp lễ khi có dịp — effects: `{"stats":{"funds":25,"sanity":5,"respect":3}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Từ chối khéo để không bị ràng buộc nợ nần — effects: `{"stats":{"rehab":3,"respect":2}}` | archetype: `{"DISCIPLINED":1}`

#### 239. `EVT_ALL_STANCE_10` — Đạt điểm cao trong kỳ kiểm tra kiến thức (`MID` · `NORMAL`)
- **Mô tả:** Bài kiểm tra định kỳ của lớp học văn hóa/kỹ năng công bố kết quả — bạn đứng đầu cả nhóm.
- **Điều kiện:** `{"allOf":[{"stance":"TRAIN_STUDY"}]}`
  - **[0]** Tiếp tục mượn thêm sách nâng cao trình độ — effects: `{"stats":{"rehab":8,"sanity":6}}` | archetype: `{"DISCIPLINED":2}`
  - **[1]** Chia sẻ ghi chép ôn thi cho cả phòng cùng học — effects: `{"stats":{"rehab":5,"respect":6,"sanity":4}}` | archetype: `{"DISCIPLINED":1}`

#### 240. `EVT_ALL_STANCE_11` — Bị chê cười là "mọt sách" trong buồng giam (`MID` · `NORMAL`)
- **Mô tả:** Vài kẻ rảnh rỗi buông lời mỉa mai khi thấy bạn tối nào cũng cặm cụi đọc sách và tập thể dục.
- **Điều kiện:** `{"allOf":[{"stance":"TRAIN_STUDY"}]}`
  - **[0]** Bỏ ngoài tai, giữ vững kỷ luật của bản thân — effects: `{"stats":{"rehab":5,"sanity":4}}` | archetype: `{"DISCIPLINED":2}`
  - **[1]** Giải thích điềm tĩnh về giá trị của việc chuẩn bị cho ngày về — effects: `{"stats":{"respect":5,"rehab":3}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 241. `EVT_ALL_STANCE_12` — Cơ hội tham gia dự án đọc sách & viết bài (`ANY` · `NORMAL`)
- **Mô tả:** Tờ nội san của trại mở chuyên mục chia sẻ cảm nhận sách và hành trình hoàn lương.
- **Điều kiện:** `{"allOf":[{"stance":"TRAIN_STUDY"}]}`
  - **[0]** Gửi bài viết chân thành chia sẻ trải nghiệm của bản thân — effects: `{"stats":{"rehab":7,"sanity":7}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Chỉ viết riêng vào sổ tay cá nhân, không công khai — effects: `{"stats":{"sanity":5}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 242. `EVT_ALL_STAT_01` — Tài khoản lưu ký cạn sạch không còn một xu (`ANY` · `HIGH`)
- **Mô tả:** Số dư tài khoản chạm đáy, ngay cả một tuýp kem đánh răng hay cuộn giấy cũng trở thành thứ xa xỉ.
- **Điều kiện:** `{"allOf":[{"maxFunds":10}]}`
  - **[0]** Nhận giặt đồ và dọn dẹp vặt cho bạn tù kiếm tiền công — effects: `{"stats":{"funds":35,"health":-3,"respect":-2}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Sống tối giản hoàn toàn bằng đồ cấp phát của trại — effects: `{"stats":{"sanity":-4,"rehab":4}}` | archetype: `{"DISCIPLINED":1}`

#### 243. `EVT_ALL_STAT_02` — Dư dả tiền lưu ký — Tầm ngắm của kẻ xấu (`ANY` · `NORMAL`)
- **Mô tả:** Việc bạn thường xuyên mua đồ căng-tin khiến vài cặp mắt tham lam bắt đầu để ý.
- **Điều kiện:** `{"allOf":[{"minFunds":400}]}`
  - **[0]** Chia sẻ chút đồ ăn vặt cho người cùng buồng giữ hòa khí — effects: `{"stats":{"funds":-35,"respect":7,"sanity":4}}` | archetype: `{"CALCULATING":1}`
  - **[1]** Cất giữ kín đáo, giảm mua sắm phô trương và nâng cao cảnh giác — effects: `{"stats":{"sanity":2,"rehab":2}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 244. `EVT_ALL_STAT_03` — Uy tín cao — Được mời đứng ra phân xử mâu thuẫn (`ANY` · `NORMAL`)
- **Mô tả:** Hai nhóm trong khu xảy ra xích mích và cùng đề nghị bạn đứng ra làm trọng tài vì tin vào tiếng nói của bạn.
- **Điều kiện:** `{"allOf":[{"minRespect":80}]}`
  - **[0]** Phân xử công tâm, rõ ràng khiến cả hai bên tâm phục — effects: `{"stats":{"respect":6,"rehab":6,"sanity":5}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Từ chối can thiệp để giữ mình đứng ngoài tranh chấp — effects: `{"stats":{"sanity":2,"respect":-3}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 245. `EVT_ALL_STAT_04` — Thể lực sung mãn sau thời gian rèn luyện bền bỉ (`ANY` · `NORMAL`)
- **Mô tả:** Cơ thể dẻo dai và sức bền vượt trội của bạn khiến nhiều phạm nhân ngưỡng mộ.
- **Điều kiện:** `{"allOf":[{"minHealth":85}]}`
  - **[0]** Hướng dẫn vài bạn tù cùng tập luyện mỗi sáng — effects: `{"stats":{"respect":6,"sanity":6,"rehab":3}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Duy trì giáo án cá nhân tập trung tối đa cho bản thân — effects: `{"stats":{"health":4,"sanity":3}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 246. `EVT_ALL_POST_01` — Mối quan hệ tình cảm mới sau ngày tự do (`POST_RELEASE` · `NORMAL`)
- **Mô tả:** Bạn quen một người chân thành ngoài xã hội, nhưng đến lúc cần quyết định có nên kể về quá khứ tù tội hay không.
- **Điều kiện:** `{"allOf":[{"minPostReleaseMonths":6}]}`
  - **[0]** Trung thực kể hết quá khứ và những gì bạn đã thay đổi — effects: `{"stats":{"sanity":10,"rehab":5}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Giấu kín vì sợ đánh mất mối quan hệ vừa chớm nở — effects: `{"stats":{"sanity":-5}}` | archetype: `{"CALCULATING":1}`

#### 247. `EVT_ALL_POST_02` — Cơn ác mộng nửa đêm tưởng vẫn còn trong xà lim (`POST_RELEASE` · `NORMAL`)
- **Mô tả:** Bạn choàng tỉnh lúc 3 giờ sáng, mồ hôi đầm đìa vì tiếng khóa sắt vẫn vang vọng trong giấc mơ.
- **Điều kiện:** `{"allOf":[{"minPostReleaseMonths":2},{"maxPostReleaseMonths":10}]}`
  - **[0]** Tìm chuyên gia tâm lý cộng đồng hỗ trợ vượt qua sang chấn — effects: `{"stats":{"funds":-30,"sanity":10,"health":3}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Uống cốc nước ấm, tự trấn an mình đã tự do rồi ngủ tiếp — effects: `{"stats":{"sanity":2}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 248. `EVT_ALL_POST_03` — Gặp lại bạn tù cũ tình cờ trên phố (`POST_RELEASE` · `NORMAL`)
- **Mô tả:** Đang đi mua đồ, bạn chạm mặt một người từng ở chung buồng ngày trước.
- **Điều kiện:** `{"allOf":[{"minPostReleaseMonths":8}]}`
  - **[0]** Hỏi thăm vài câu chúc nhau sống tốt rồi giữ khoảng cách lành mạnh — effects: `{"stats":{"rehab":5,"sanity":5}}` | archetype: `{"DISCIPLINED":1}`
  - **[1]** Ngồi uống ly cà phê ôn chuyện cũ suốt một giờ — effects: `{"stats":{"sanity":6,"funds":-10,"respect":3}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`

#### 249. `EVT_ALL_POST_04` — Kỷ niệm tròn 1 năm tự do không tái phạm (`POST_RELEASE` · `HIGH`)
- **Mô tả:** Tròn 365 ngày kể từ khoảnh khắc bước ra khỏi cánh cổng trại giam — bạn đã đứng vững qua giai đoạn khó khăn nhất.
- **Điều kiện:** `{"allOf":[{"postReleaseMonth":12}]}`
  - **[0]** Tự thưởng một bữa ăn ấm cúng bên người thân yêu — effects: `{"stats":{"funds":-25,"sanity":14,"health":4}}` | archetype: `{"PRAGMATIC_SURVIVOR":1}`
  - **[1]** Đặt ra mục tiêu nghề nghiệp và tiết kiệm cho 5 năm tiếp theo — effects: `{"stats":{"rehab":8,"sanity":10}}` | archetype: `{"DISCIPLINED":2}`

---

## 3. Danh sách toàn bộ Dữ kiện thực tế (`facts.json` — 48 mục)

### Quốc gia `US` (12 mục)

| # | ID | Nhóm | Mốc thời gian | Trạng thái | Nguồn | Nội dung |
| ---: | --- | --- | --- | --- | --- | --- |
| 1 | `FACT_US_POP_01` | `POPULATION` | 2023 | `verified` | WPB | Năm 2023, Hoa Kỳ giam giữ khoảng 1.833.700 người (tỷ lệ 542/100.000 dân) trải rộng qua nhà tù liên bang, tiểu bang và local jails. |
| 2 | `FACT_US_LIFE_01` | `PRISON_LIFE` | 2023-2024 | `verified` | BJS_2025 | Báo cáo PREA công bố năm 2025 của BJS ghi nhận 4,1% phạm nhân tại nhà tù tiểu bang và liên bang báo cáo từng bị xâm hại tình dục giai đoạn 2023–2024. |
| 3 | `FACT_US_REINT_01` | `REINTEGRATION` | 2012-2017 | `verified` | BJS_2025 | Nghiên cứu theo dõi của BJS tại 34 bang chỉ ra 71% người được thả từ nhà tù tiểu bang bị bắt lại trong 5 năm, và 46% quay lại trại giam do vi phạm giám sát hoặc án mới. |
| 4 | `FACT_US_LEGAL_01` | `LEGAL` | 1987-11-01 | `verified` | BOP | Từ ngày 01/11/1987 theo Đạo luật Cải cách Tuyên án, hệ thống liên bang Mỹ đã bãi bỏ cơ chế parole truyền thống, chuyển sang giám sát hậu chấp hành án. |
| 5 | `FACT_US_LIFE_02` | `PRISON_LIFE` | 2023-2024 | `verified` | BOP, PPI_US | Lương lao động tù nhân tại Mỹ thường rất thấp (khoảng $0,12–$0,52/giờ ở trại liên bang, có bang $0), tạo áp lực lớn khi mua đồ commissary hoặc gọi điện. |
| 6 | `FACT_US_LIFE_03` | `PRISON_LIFE` | 2022-2024 | `verified` | BJS_MORTALITY, PPI_US | Bệnh lý mãn tính là nguyên nhân tử vong hàng đầu tại nhà tù Mỹ; nhiều bang vẫn thu phí đồng chi trả khám bệnh (co-pay) dù thu nhập trong trại rất thấp. |
| 7 | `FACT_US_LEGAL_02` | `LEGAL` | 2023 | `verified` | WPB | Hệ thống giam giữ Mỹ năm 2023 phân tách rõ: khoảng 1,01 triệu người ở nhà tù tiểu bang, 664.200 người ở local jails và 156.000 người ở nhà tù liên bang. |
| 8 | `FACT_US_REINT_02` | `REINTEGRATION` | 2018-2024 | `verified` | BJS_2025, PPI_US | Kiểm tra lý lịch tư pháp (background check) khi xin việc và thuê nhà là một trong những rào cản lớn nhất khiến tỷ lệ thất nghiệp của cựu phạm nhân Mỹ tăng cao. |
| 9 | `FACT_US_POP_02` | `POPULATION` | 2023 | `verified` | WPB | Năm 2023, người tạm giam chờ xét xử chiếm 25,5% tổng số người bị giam giữ tại Mỹ, còn phạm nhân nữ chiếm 9,8%. |
| 10 | `FACT_US_POP_03` | `POPULATION` | 2022 | `dated` | WPB | Công suất sử dụng trung bình tại Mỹ đạt 86,1% (mốc 2022), song tình trạng quá tải chênh lệch rất lớn giữa từng tiểu bang và trại tạm giam địa phương. |
| 11 | `FACT_US_LEGAL_03` | `LEGAL` | 2022-2024 | `verified` | BOP, PPI_US | Quy định biệt giam và parole tại Mỹ phân hóa mạnh theo bang: khoảng 16 bang thu hẹp hoặc bãi bỏ parole tùy nghi, còn New York giới hạn biệt giam 15 ngày. |
| 12 | `FACT_US_REINT_03` | `REINTEGRATION` | 2012-2017 | `verified` | BJS_2025 | Theo nghiên cứu BJS tại 34 bang, tỷ lệ bị bắt lại của người rời nhà tù tiểu bang đã đạt 62% chỉ sau 3 năm, trước khi tăng lên 71% ở mốc 5 năm. |

### Quốc gia `VN` (12 mục)

| # | ID | Nhóm | Mốc thời gian | Trạng thái | Nguồn | Nội dung |
| ---: | --- | --- | --- | --- | --- | --- |
| 1 | `FACT_VN_POP_01` | `POPULATION` | 2022-06-01 | `verified` | WPB | Tính đến tháng 06/2022, quy mô giam giữ tại Việt Nam đạt 133.986 người, tương đương 135 người/100.000 dân, tỷ lệ tạm giam 11,5%. |
| 2 | `FACT_VN_LIFE_01` | `PRISON_LIFE` | 2019-06-14 | `verified` | VN_LAW_41_2019 | Chế độ gặp thân nhân được luật hóa tại Điều 52 Luật Thi hành án hình sự 2019: gặp định kỳ 01 lần/tháng và có thể tăng quyền lợi nếu xếp loại cải tạo tốt. |
| 3 | `FACT_VN_REINT_01` | `REINTEGRATION` | 2019-06-14 | `verified` | VN_LAW_41_2019 | Quá trình giáo dục, lao động, học nghề và xếp loại chấp hành án gắn liền với công tác chuẩn bị tái hòa nhập cộng đồng trước ngày mãn hạn. |
| 4 | `FACT_VN_LEGAL_01` | `LEGAL` | 2019-06-14 | `verified` | VN_LAW_41_2019 | Pháp luật Việt Nam phân định rạch ròi giữa 'Giảm thời hạn chấp hành án phạt tù' (xét định kỳ theo xếp loại cải tạo) và 'Đặc xá' (đặc ân do Chủ tịch nước quyết định vào dịp lễ lớn). |
| 5 | `FACT_VN_LIFE_02` | `PRISON_LIFE` | 2019-06-14 | `verified` | VN_LAW_41_2019 | Theo Điều 52 Luật THAHS 2019, phạm nhân cải tạo tốt có thể được kéo dài thời gian gặp thân nhân tới 3 giờ hoặc gặp vợ/chồng tại phòng riêng tối đa 24 giờ. |
| 6 | `FACT_VN_LIFE_03` | `PRISON_LIFE` | 2020-11-09 | `verified` | VN_LAW_41_2019, VN_ND_133_2020 | Phạm nhân tại Việt Nam được xếp loại chấp hành án định kỳ (Tốt, Khá, Trung bình, Kém) và có quyền nhận quà tiếp tế, tiền lưu ký theo định mức pháp luật. |
| 7 | `FACT_VN_LEGAL_02` | `LEGAL` | 2015-11-27 | `verified` | VN_BLHS_2015 | Theo Điều 63 BLHS 2015 (sửa đổi 2017), phạm nhân án tù có thời hạn cần chấp hành tối thiểu 1/3 bản án và có nhiều tiến bộ mới đủ điều kiện xét giảm án lần đầu. |
| 8 | `FACT_VN_REINT_02` | `REINTEGRATION` | 2023-08-17 | `verified` | VN_QD_22_2023 | Quyết định 22/2023/QĐ-TTg mở chính sách vay vốn ưu đãi qua Ngân hàng Chính sách Xã hội hỗ trợ người chấp hành xong án phạt tù học nghề và sản xuất kinh doanh. |
| 9 | `FACT_VN_POP_02` | `POPULATION` | 2019 | `dated` | WPB | Theo thống kê World Prison Brief (mốc 2019), phạm nhân nữ chiếm 12,1% tổng số người bị giam giữ tại Việt Nam — tỷ lệ cao nhất trong 4 quốc gia đối chiếu. |
| 10 | `FACT_VN_POP_03` | `POPULATION` | 2022-06 | `verified` | WPB | Tỷ lệ tạm giam chờ xét xử tại Việt Nam ở mức 11,5% (WPB 06/2022), thấp hơn đáng kể so với Mỹ (25,5%, 2023) và Na Uy (29,8%, 10/2026). |
| 11 | `FACT_VN_LEGAL_03` | `LEGAL` | 2019-06-14 | `verified` | VN_LAW_41_2019 | Theo Điều 43 Luật Thi hành án hình sự 2019, hình thức kỷ luật giam tại buồng kỷ luật đối với phạm nhân vi phạm nội quy có thời hạn tối đa 10 ngày mỗi lần. |
| 12 | `FACT_VN_REINT_03` | `REINTEGRATION` | 2015-11-27 | `verified` | VN_BLHS_2015 | Theo Điều 70 Bộ luật Hình sự 2015, người chấp hành xong án phạt tù được đương nhiên xóa án tích sau thời hạn từ 1 đến 5 năm tùy mức án nếu không phạm tội mới. |

### Quốc gia `SV` (12 mục)

| # | ID | Nhóm | Mốc thời gian | Trạng thái | Nguồn | Nội dung |
| ---: | --- | --- | --- | --- | --- | --- |
| 1 | `FACT_SV_POP_01` | `POPULATION` | 2024-03 / 2025-11 | `verified` | WPB, SSPAS_2025 | World Prison Brief ghi nhận El Salvador có 109.519 người bị giam giữ (1.659/100.000 dân, công suất 162,8%) vào tháng 03/2024; báo cáo SSPAS 11/2025 ước tính tăng lên 1.894/100.000 dân. |
| 2 | `FACT_SV_LIFE_01` | `PRISON_LIFE` | 2025 | `verified` | IACHR_2025 | Báo cáo IACHR 2025 ghi nhận tình trạng khẩn cấp duy trì từ tháng 03/2022 kéo theo hạn chế nghiêm trọng liên lạc gia đình, khó tiếp cận luật sư và quá tải nặng tại các trại thông thường. |
| 3 | `FACT_SV_REINT_01` | `REINTEGRATION` | 2025 | `verified` | IACHR_2025 | Quy mô giam giữ mở rộng nhanh cùng thời gian tạm giam trước xét xử kéo dài tạo ra rào cản lớn cho khả năng tái hòa nhập cộng đồng. |
| 4 | `FACT_SV_LEGAL_01` | `LEGAL` | 2025 | `verified` | IACHR_2025 | Báo cáo IACHR 2025 lưu ý việc duy trì Điều 79-A dưới tình trạng khẩn cấp dẫn đến gia tăng tạm giam trước xét xử và nhiều quan ngại về bảo đảm tố tụng. |
| 5 | `FACT_SV_POP_02` | `POPULATION` | 2025-11-01 | `estimated` | SSPAS_2025 | Ước tính SSPAS tháng 11/2025 ghi nhận sự chênh lệch lớn tại El Salvador: các trại giam thông thường quá tải tới 387,5% trong khi CECOT đạt 36,4% công suất. |
| 6 | `FACT_SV_LIFE_02` | `PRISON_LIFE` | 2022-2025 | `verified` | IACHR_2025, CRISTOSAL_SV | Các báo cáo giám sát nhân quyền ghi nhận nhiều lo ngại về thiếu thuốc, suy dinh dưỡng và hàng trăm ca tử vong trong giam giữ từ khi áp dụng tình trạng khẩn cấp. |
| 7 | `FACT_SV_LEGAL_02` | `LEGAL` | 2023-2025 | `verified` | IACHR_2025 | Cải cách tố tụng dưới tình trạng khẩn cấp tại El Salvador cho phép xét xử tập thể hàng trăm bị cáo cùng lúc, làm dấy lên lo ngại từ IACHR về quyền bào chữa. |
| 8 | `FACT_SV_REINT_02` | `REINTEGRATION` | 2025 | `verified` | IACHR_2025, SSPAS_2025 | Việc hạn chế liên lạc gia đình kéo dài và khó tiếp cận thông tin pháp lý tạo rào cản nặng nề cho người bị giam giữ tại El Salvador khi trở lại cộng đồng. |
| 9 | `FACT_SV_POP_03` | `POPULATION` | 2021-03 | `dated` | WPB | Trước tình trạng khẩn cấp năm 2022, số liệu World Prison Brief (03/2021) ghi nhận El Salvador có 23,1% người tạm giam chờ xét xử và 7,4% phạm nhân nữ. |
| 10 | `FACT_SV_LIFE_03` | `PRISON_LIFE` | 2025 | `verified` | IACHR_2025 | Theo giám sát IACHR (2025), việc đình chỉ liên lạc với thân nhân và luật sư tại El Salvador áp dụng nghiêm ngặt nhất với nhóm bị bắt trong chiến dịch chống băng đảng. |
| 11 | `FACT_SV_LEGAL_03` | `LEGAL` | 2022-03 | `verified` | IACHR_2025 | Chế độ khẩn cấp (Régimen de Excepción) được El Salvador áp dụng từ tháng 03/2022 đã mở rộng mạnh quyền bắt giữ và kéo dài giam giữ trước xét xử. |
| 12 | `FACT_SV_REINT_03` | `REINTEGRATION` | 2025 | `verified` | IACHR_2025 | Theo báo cáo giám sát IACHR (2025), người được trả tự do có điều kiện tại El Salvador vẫn đối mặt với rào cản hồ sơ lý lịch và nguy cơ bị tái bắt giữ. |

### Quốc gia `NO` (12 mục)

| # | ID | Nhóm | Mốc thời gian | Trạng thái | Nguồn | Nội dung |
| ---: | --- | --- | --- | --- | --- | --- |
| 1 | `FACT_NO_POP_01` | `POPULATION` | 2026-10-31 | `verified` | WPB, NCS | Na Uy có 3.071 người bị giam giữ (tỷ lệ 54/100.000 dân) tại mốc 31/10/2026 và mức sử dụng công suất 81,1% tại mốc 31/01/2025. |
| 2 | `FACT_NO_LIFE_01` | `PRISON_LIFE` | 2026 | `verified` | NCS | Na Uy áp dụng Nguyên tắc Bình thường hóa và Mô hình Nhập khẩu (Import Model): dịch vụ y tế, giáo dục và thư viện trong trại do cơ quan cộng đồng cung cấp. |
| 3 | `FACT_NO_REINT_01` | `REINTEGRATION` | 2020-12-01 | `verified` | KRUS_2020 | Nghiên cứu KRUS (12/2020) trên 22.068 người được thả giai đoạn 2015–2018 ghi nhận tỷ lệ tái giam giữ với bản án mới sau 2 năm là 22,9% ở nam và 13,4% ở nữ. |
| 4 | `FACT_NO_LEGAL_01` | `LEGAL` | 2026 | `verified` | NCS | Mô hình Tiến trình Thụ án của Na Uy cho phép phạm nhân chuyển dần từ cơ sở an ninh cao sang cơ sở an ninh thấp, nhà trung chuyển (halfway house) và thi hành án cộng đồng. |
| 5 | `FACT_NO_POP_02` | `POPULATION` | 2026-10-31 | `verified` | WPB | Tại mốc 31/10/2026, 31,0% phạm nhân ở Na Uy mang quốc tịch nước ngoài và 29,8% đang trong diện tạm giam — hai thách thức lớn của hệ thống cải huấn nước này. |
| 6 | `FACT_NO_LIFE_02` | `PRISON_LIFE` | 2024-2025 | `verified` | NCS | Phạm nhân tham gia lao động hoặc học tập tại Na Uy nhận phụ cấp ngày (dagpenger) và tại nhiều cơ sở được tự mua thực phẩm nấu ăn để giữ kỹ năng sống độc lập. |
| 7 | `FACT_NO_LEGAL_02` | `LEGAL` | 2026 | `verified` | NCS | Lộ trình cải huấn tại Na Uy cho phép phạm nhân đủ điều kiện an ninh chuyển dần sang trại mở, nhà trung chuyển (halfway house) hoặc giám sát điện tử cộng đồng. |
| 8 | `FACT_NO_REINT_02` | `REINTEGRATION` | 2024 | `verified` | NCS, NAV_NO | Theo mô hình bảo lãnh tái hòa nhập tại Na Uy, cơ quan phúc lợi NAV phối hợp ngay trước ngày mãn hạn để hỗ trợ nhà ở, đào tạo nghề và việc làm cho công dân. |
| 9 | `FACT_NO_POP_03` | `POPULATION` | 2026-10-31 | `verified` | WPB | Tính đến 31/10/2026, Na Uy chỉ có 3.071 người bị giam giữ trên toàn quốc, trong đó phạm nhân nữ chiếm 5,5% — mức thấp nhất trong 4 nước đối chiếu. |
| 10 | `FACT_NO_LIFE_03` | `PRISON_LIFE` | 2026 | `verified` | NCS | Theo Nguyên tắc Bình thường hóa của Kriminalomsorgen, hình phạt chính là tước quyền tự do; việc hạn chế liên hệ gia đình chỉ áp dụng khi có căn cứ an ninh cụ thể. |
| 11 | `FACT_NO_LEGAL_03` | `LEGAL` | 2024 | `verified` | NCS | Theo Đạo luật Thi hành án Na Uy, phạm nhân thường có thể được xem xét thả sớm có điều kiện (prøveløslatelse) sau khi chấp hành 2/3 bản án (tối thiểu 60 ngày). |
| 12 | `FACT_NO_REINT_03` | `REINTEGRATION` | 2020-12 | `verified` | KRUS_2020 | Nghiên cứu KRUS (2020) cho thấy tỷ lệ tái giam giữ sau 2 năm ở Na Uy giảm dần theo từng năm thả: 31,1% (nhóm 2015), 26,7% (nhóm 2016) và 16,4% (nhóm 2017). |
