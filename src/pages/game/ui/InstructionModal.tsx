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

          <section className="instruction-block">
            <h3>5. Chế độ Bản đồ 2D Pixel — Trại giam Việt Nam (Beta)</h3>
            <ul>
              <li><strong>Điều khiển:</strong> Di chuyển bằng <code>WASD</code> / mũi tên hoặc click vào bản đồ / bản đồ nhỏ (A* 8 hướng). Bấm <code>E</code> (hoặc chạm NPC / đồ vật) để nói chuyện, đọc bảng tin nội quy, giường buồng hoặc song sắt biệt giam; bấm <code>M</code> mở bản đồ tổng; bấm <code>Space</code> để mở hoạt động tương tác ngắn của khu vực; nút <strong>🔊 Âm / 🔇 Tắt</strong> bật/tắt âm thanh nền theo khu vực.</li>
              <li><strong>8 tòa nhà tách rời, Sân chung &amp; Sương mù (Fog of War):</strong> Map v2 (<code>60×44</code>) gồm 8 tòa nhà tách rời nối qua Sân chung; mái nhà tự ẩn khi bạn bước vào và che lại khi ra ngoài. Dọc các hành lang biên sau tường nhà có thể xuất hiện vật phẩm ẩn (<strong>Discovery Spots</strong>) chứa tư liệu/tin đồn. Thanh bên phải gồm Minimap, tab <strong>Chỉ số</strong>, <strong>Nhật ký</strong> và <strong>Khu vực</strong> (<strong>Fast Travel</strong> + đối chiếu 3 NPC quốc gia khác). Trên màn hình nhỏ có nút <strong>Di chuyển nhanh</strong> mở danh sách chọn khu.</li>
              <li><strong>Đồng hồ 1 tháng = 60 giây &amp; 4 hoạt động ngắn:</strong> Đồng hồ <strong>tự trôi</strong> ở tốc độ <code>1×</code> (có nút <code>Pause / 1× / 2× / 4×</code> và <strong>Qua tháng</strong>; tự dừng khi mở hộp thoại hoặc ẩn tab). Thời gian tự trôi <strong>không</strong> cộng stance — chỉ 4 hoạt động tương tác ngắn quyết định <strong>Stance chính tháng này</strong> (nếu không làm gì mặc định <em>Nằm im giữ mình</em>): <strong>Xưởng</strong> (canh nhịp có vùng <code>PERFECT</code>, tăng ca/kẹt máy, thưởng <code>+15s..+30s</code>), <strong>Thư viện</strong> (ghép 3 cặp thẻ theo 3 nhóm tư liệu, <code>+25s</code> nếu đúng hết không sai trong <code>10s</code> mềm — không giới hạn cứng), <strong>Giao du</strong> (chip tâm trạng NPC, tin đồn gợi ý hướng vật phẩm ẩn, bóng thoại ngắn trên map), và <strong>Nằm im</strong> (<code>+20s</code>, hồi tưởng hoặc tình huống kiểm buồng nhẹ ở Buồng giam A).</li>
              <li><strong>Biệt giam &amp; Mãn hạn:</strong> Khi bị biệt giam, cửa khu Biệt giam khóa lại — bạn vẫn có thể chọn <em>Viết đơn khiếu nại / Giữ bình tĩnh</em>, bấm <strong>Gọi luật sư</strong>, hoặc <strong>Nghe gọi sự kiện</strong> nếu có biến cố đang chờ. Với ván Việt Nam đang trong trại, bạn có thể chuyển qua lại hai chiều bằng nút <strong>Sang Cổ điển</strong> (trong 2D) và <strong>Bản đồ 2D</strong> (trong Cổ điển). Khi mãn hạn (<code>RELEASED</code>), game tự chuyển phần hậu phóng thích về chế độ Cổ điển.</li>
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
