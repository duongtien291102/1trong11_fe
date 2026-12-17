import { useEffect, useRef } from 'react'

interface Props {
  open: boolean
  onClose: () => void
}

export function InstructionModal({ open, onClose }: Props) {
  const closeBtnRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    closeBtnRef.current?.focus()
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <section
        className="card instruction-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="instruction-modal-title"
        onClick={e => e.stopPropagation()}
      >
        <header className="instruction-head">
          <span className="instruction-kicker">CẨM NANG NHẬP TRẠI · HƯỚNG DẪN CƠ BẢN</span>
          <h2 id="instruction-modal-title">Khái niệm &amp; Cách chơi</h2>
        </header>

        <div className="instruction-body">
          <section className="instruction-block">
            <h3>1. Vòng lặp mô phỏng &amp; Đối chiếu 4 quốc gia</h3>
            <ul>
              <li>Khi bắt đầu, bạn được phân ngẫu nhiên vào 1 trong 4 hệ thống tư pháp (<strong>Hoa Kỳ, Việt Nam, El Salvador, Na Uy</strong>) cùng 3 nhân vật đối chứng ở 3 nước còn lại có cùng tội danh và mức án gốc.</li>
              <li>Mỗi bước thời gian là <strong>1 tháng</strong> (chọn tốc độ <code>1× – 16×</code>, có thể tạm dừng/tiếp tục bất cứ lúc nào).</li>
              <li>Khi gặp <strong>Quyết định lớn</strong>, game tự dừng chờ bạn chọn. Có thể bấm <strong>Tạm gác lại</strong> để kiểm tra chỉ số hoặc đổi chế độ sinh hoạt trước khi quyết định.</li>
            </ul>
          </section>

          <section className="instruction-block">
            <h3>2. Năm chỉ số cốt lõi</h3>
            <ul>
              <li><strong>Sức khỏe (0–100):</strong> Về <code>0</code> sẽ dẫn đến kết cục <em>Qua đời</em>; dưới <code>25</code> game tự tạm dừng cảnh báo.</li>
              <li><strong>Tinh thần (0–100):</strong> Chịu ảnh hưởng từ điều kiện giam giữ, biệt giam và thăm gặp gia đình; dưới <code>25</code> game tự dừng cảnh báo.</li>
              <li><strong>Cải tạo (0–100):</strong> Quyết định cơ hội được xét giảm án định kỳ mỗi 12 tháng.</li>
              <li><strong>Uy tín (0–100):</strong> Dưới <code>20</code> dễ bị bắt nạt; khi cả Uy tín và Cải tạo đạt <code>≥ 60</code> sẽ kích hoạt trạng thái <em>Hòa giải</em> giúp giảm rủi ro bạo lực.</li>
              <li><strong>Tiền lưu ký (Funds):</strong> Dùng để mua đồ ở Canteen hoặc chọn phương án tốn phí; âm tiền liên tiếp 3 tháng sau khi ra tù có nguy cơ <em>Tái phạm</em>.</li>
            </ul>
          </section>

          <section className="instruction-block">
            <h3>3. Chế độ sinh hoạt &amp; Canteen</h3>
            <ul>
              <li><strong>Lao động chăm chỉ:</strong> Tăng Cải tạo và Tiền lưu ký, hao Sức khỏe.</li>
              <li><strong>Tập luyện &amp; đọc sách:</strong> Tăng Sức khỏe, Tinh thần và Cải tạo (tốn ít phí nếu đủ tiền).</li>
              <li><strong>Giao du khu giam:</strong> Tăng Uy tín, giảm nhẹ Cải tạo và tốn ít tiền.</li>
              <li><strong>Nằm im giữ mình:</strong> Giữ Tinh thần/Cải tạo ổn định, giảm 50% rủi ro gặp biến cố bạo lực.</li>
              <li><strong>Canteen (tối đa 1 lần/tháng):</strong> Mua thuốc bổ, gửi thư giữ hậu phương, tư vấn luật tăng cơ hội giảm án hoặc chạy điểm xóa vi phạm (tùy quy định từng quốc gia). Bạn cũng có thể bật <strong>Tự động chi</strong> ở cuối bảng Canteen để hệ thống tự mua theo các điều kiện đã chọn (ưu tiên: Thuốc bổ → Chạy điểm → Gửi thư → Tư vấn luật).</li>
            </ul>
          </section>

          <section className="instruction-block">
            <h3>4. Kỷ luật, Hậu mãn hạn &amp; Kết cục</h3>
            <ul>
              <li><strong>Vi phạm (Strikes):</strong> Làm giảm xác suất xét giảm án; cứ tích lũy thêm 2 strikes sẽ bị phạt <strong>Biệt giam</strong> (khóa chế độ sinh hoạt). Đủ 12 tháng không vi phạm sẽ tự giảm 1 strike.</li>
              <li><strong>Tái hòa nhập:</strong> Sau khi hết án tù, bạn cần vượt qua <strong>36 tháng hậu mãn hạn</strong> để đạt kết cục <em>Hoàn lương</em> (ngoài ra còn các kết cục khác nếu bạn không muốn Hoàn lương: <em>Được minh oan, Ông trùm trong song sắt, Kẻ đào tẩu, Tái phạm, Qua đời</em>).</li>
            </ul>
          </section>
        </div>

        <footer className="instruction-actions">
          <button ref={closeBtnRef} type="button" className="instruction-close-btn" onClick={onClose}>
            Đóng
          </button>
        </footer>
      </section>
    </div>
  )
}
