# Quy tắc phát triển game

## Đặc tả và nguồn cảm hứng

- Bản thiết kế chính thức do chủ dự án gửi quyết định phạm vi MVP, công thức và dữ liệu. Khi hai phiên bản cho kết quả khác nhau, ghi rõ tình huống cụ thể và chốt theo bản chính thức trước khi triển khai phần bị ảnh hưởng.
- Màn mở đầu và màn trong ván của **1 trong 11 triệu** bám theo bố cục, phân cấp chữ, màu sắc và thanh điều khiển của game tham khảo. Viết nội dung và xây bộ dữ liệu riêng cho bối cảnh trại giam. Các cơ chế gameplay theo đặc tả của dự án. [Game tham khảo](https://1in8b.life/vi/)
- Mô tả nhân vật qua hoàn cảnh, lựa chọn và hệ quả. Khi so sánh bốn nhân vật, gọi đây là kết quả của ván mô phỏng. Mọi nhận định về người thật hoặc hệ thống giam giữ thực tế cần căn cứ vào dữ liệu nghiên cứu phù hợp.

## Engine và dữ liệu ván chơi

- Mỗi ván có một engine quyết định trạng thái. Chọn nơi chạy engine theo đặc tả chính thức. Với phương án client-first, trình duyệt xử lý tick, lựa chọn và kết quả. Component gửi hành động và hiển thị state. Chỉ bổ sung trách nhiệm cho BE khi có use case cụ thể.
- Với cùng phiên bản luật và dữ liệu, cùng seed và cùng chuỗi lựa chọn theo tháng, engine phải cho cùng kết quả. Truyền nguồn ngẫu nhiên vào engine. Tốc độ phát chỉ thay đổi thời gian chờ giữa các tick.
- Xác định thứ tự xử lý trong một tháng, nhất là khi sự kiện bắt buộc, mãn hạn và kết cục cùng đủ điều kiện. Khi đang chờ lựa chọn, giữ nguyên tháng và lý do dừng. Mỗi lựa chọn chỉ áp dụng hiệu ứng một lần, kể cả sau khi tải lại.
- Khởi tạo người chơi và ba NPC từ cùng hồ sơ tham chiếu, sau đó áp dụng quy tắc quốc gia và chính sách lựa chọn tương ứng. Cho cả bốn dùng chung cách tính tác động của một hành động.
- Tách dữ liệu nghiên cứu (`realityBaseline`) khỏi hệ số cân bằng (`gameplayTuning`). Khi hiển thị một số liệu thực, giữ nguồn, mốc thống kê và phạm vi áp dụng. Dùng `null` cho giá trị thiếu. Với bộ JSON, kiểm tra ID duy nhất, tham chiếu tồn tại và trường điều kiện, hiệu ứng, tag mà engine thực sự hỗ trợ.
- Save ghi phiên bản schema và đủ trạng thái để tiếp tục đúng thời điểm, gồm tiến trình ngẫu nhiên và lựa chọn đang chờ. Kiểm thử tình huống lưu giữa sự kiện, tải lại rồi chọn tiếp. Khi hỗ trợ migration, dùng mẫu save của phiên bản cũ và giữ được bản gốc nếu chuyển đổi lỗi.

## Frontend theo Feature-Sliced Design

- Đặt mã trong `apps/web/src`. Chiều import từ trên xuống là `app → pages → widgets → features → entities → shared`. Một layer có thể bỏ qua các layer trung gian.
- `app` khởi động React và nạp theme. `pages` ghép màn hình. `widgets` ghép các khối tương tác. `features` xử lý hành động của người chơi. `entities` giữ model và UI của đối tượng trong game. `shared` cung cấp mã kỹ thuật dùng chung.
- Chia `pages`, `widgets`, `features`, `entities` theo slice nghiệp vụ. Trong slice, tạo các segment `ui`, `model`, `api` khi cần. Hai slice cùng layer phải độc lập. Khi cần phối hợp hai feature, ghép chúng ở widget hoặc page.
- Từ ngoài slice, import qua `index.ts` của slice. Với `shared`, import qua public API của segment, ví dụ `shared/api`. Từ trong slice, import trực tiếp file nội bộ để tránh vòng phụ thuộc qua public API.
- State giao diện của một thao tác nằm gần feature sử dụng nó. Feature kiểm tra cấu trúc JSON ở biên HTTP trước khi đưa dữ liệu vào state.
- FE và BE trao đổi qua giao thức đã thống nhất. Hai app không import source của nhau.

### Năm skill FE

Khi tạo hoặc sửa giao diện, đọc năm skill cài trên máy và áp dụng các hướng dẫn phù hợp với màn hình.

| Skill | Áp dụng trong dự án |
| --- | --- |
| `design-taste-frontend` | Xác định mục tiêu của màn hình và đặt nhãn cụ thể cho hành động chính. |
| `high-end-visual-design` | Chọn bố cục, tỷ lệ và khoảng cách theo nội dung và kích thước màn hình. |
| `minimalist-ui` | Dùng kiểu chữ và khoảng trống để người chơi phân biệt thông tin với điều khiển. |
| `apple-design` | Phản hồi khi người chơi thao tác, hỗ trợ tăng cỡ chữ và tùy chọn giảm chuyển động. |
| `ui-ux-pro-max` | Kiểm tra vùng nhấn, focus bàn phím, độ tương phản và thông báo trạng thái. |

Khi gợi ý thẩm mỹ của các skill khác nhau, chọn cách giúp người chơi đọc trạng thái và thực hiện thao tác rõ nhất. Giữ màu và font dùng chung trong `apps/web/src/app/theme.css`.

## Backend theo Clean / Hexagonal Architecture

- `domain` chứa kiểu giá trị và luật nghiệp vụ thuộc trách nhiệm của BE. Các phép tính phải kiểm tra được bằng đầu vào xác định. Domain chỉ phụ thuộc mã domain.
- `application` điều phối use case, kiểm tra luật thông qua domain và định nghĩa các port cần cho tác vụ bên ngoài. Application chỉ phụ thuộc domain và application.
- `adapters/in` nhận request, ánh xạ tham số, gọi use case và chuyển kết quả/lỗi thành phản hồi giao thức. `adapters/out` hiện thực port cho lưu trữ, đồng hồ hoặc nguồn ngẫu nhiên. Hai phía adapter độc lập.
- `main.ts` là composition root. Khởi tạo adapter cụ thể và nối chúng với use case tại đây.
- Khi BE phụ trách lưu ván, khai báo port lưu trữ ở application và hiện thực bằng adapter đầu ra.

## Kiểm tra thay đổi

- Chạy `npm run check` từ gốc repo. Lệnh kiểm tra import tĩnh, chạy test FE/BE, kiểm tra kiểu và build hai app.
- Với luật game mới, viết test cho trường hợp hợp lệ, giá trị biên và đầu vào sai. Khi đổi hợp đồng HTTP, cập nhật test HTTP và bộ đọc dữ liệu ở FE trong cùng thay đổi.
- Khi sửa UI, kiểm tra thao tác bằng bàn phím, chiều rộng điện thoại, trạng thái chờ, thành công, lỗi và thử lại.
