# Khung phát triển game

Monorepo TypeScript gồm frontend React + Vite theo Feature-Sliced Design và API Node.js theo Clean / Hexagonal Architecture.

## Chạy trên máy

Dùng Node.js 24 trở lên và chạy từ thư mục gốc.

```sh
npm ci
npm run dev
```

[Frontend](http://127.0.0.1:5173) mở màn hình ván chơi. Bấm **Bắt đầu ván** để sang tháng 1. Ở tốc độ 1×, mỗi tháng tiếp theo cách nhau 800 ms. Có thể đổi sang 4× hoặc 16×, tạm dừng và tiếp tục. Ván hiện tại nằm trong bộ nhớ của tab và bắt đầu lại khi tải trang.

Store Zustand ở `entities/game-session` quản lý tháng, tốc độ và trạng thái ván. Feature `session-playback` nhận thao tác người chơi và điều khiển đồng hồ. Widget `session-calendar` đọc trạng thái để hiển thị lịch. Công thức gameplay và dữ liệu nội dung sẽ được tích hợp theo đặc tả chính thức.

Vite chuyển tiếp request `/api` tới BE trên cổng 3001. HTTP adapter trả về 404 cho các đường dẫn chưa đăng ký. Dùng Ctrl+C để dừng hai tiến trình.

## Tổ chức mã nguồn

| Thư mục | Vai trò |
| --- | --- |
| `apps/web/src` | `app` là điểm khởi động. Đặt các slice trong `pages`, `widgets`, `features`, `entities`, và mã kỹ thuật dùng chung trong `shared`. |
| `apps/api/src` | `main.ts` nối các thành phần. Luật nghiệp vụ thuộc `domain`, use case và port thuộc `application`. Adapter đầu vào và đầu ra nằm trong `adapters/in` và `adapters/out`. |

Quy tắc phụ thuộc và hướng dẫn dùng năm skill FE nằm trong [AGENTS.md](./AGENTS.md). Các luật kiểm tra import nằm trong [.dependency-cruiser.cjs](./.dependency-cruiser.cjs).

## Kiểm tra

| Lệnh | Công dụng |
| --- | --- |
| `npm run check` | Kiểm tra kiến trúc, chạy test FE/BE, kiểm tra kiểu và build cả hai app |
| `npm run check:arch` | Kiểm tra ranh giới layer, slice, public API và vòng phụ thuộc |
| `npm test` | Chạy các file `*.test.ts` trong `apps/web/test` và `apps/api/test` |
| `npm run build` | Build API vào `apps/api/dist` và web vào `apps/web/dist` |
