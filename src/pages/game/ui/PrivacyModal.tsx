import { useEffect, useRef } from 'react'

export const PRIVACY_POLICY_VERSION = '1.0'
export const PRIVACY_CONSENT_KEY = 'prison_sim_mp_consent_v1'

export function recordMpConsent(purpose: 'create_room' | 'join_room') {
  try {
    if (typeof window === 'undefined') return
    const payload = {
      purpose,
      granted: true,
      policyVersion: PRIVACY_POLICY_VERSION,
      consentAt: new Date().toISOString(),
    }
    window.localStorage.setItem(PRIVACY_CONSENT_KEY, JSON.stringify(payload))
  } catch {
    // Ignore storage quota/privacy mode errors
  }
}

interface Props {
  open: boolean
  onClose: () => void
}

export function PrivacyModal({ open, onClose }: Props) {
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
        aria-labelledby="privacy-modal-title"
        onClick={e => e.stopPropagation()}
      >
        <header className="instruction-head">
          <span className="instruction-kicker">
            CHÍNH SÁCH BẢO VỆ DỮ LIỆU CÁ NHÂN · PHIÊN BẢN {PRIVACY_POLICY_VERSION} (28/12/2026)
          </span>
          <h2 id="privacy-modal-title">Chính sách bảo mật</h2>
        </header>

        <div className="instruction-body">
          <section className="instruction-block">
            <h3>1. Dữ liệu thu thập &amp; mục đích</h3>
            <ul>
              <li><strong>Chế độ chơi đơn (Solo):</strong> Tiến trình và ghi chú trong ván được lưu cục bộ trên trình duyệt (<code>localStorage</code>) của thiết bị bạn, không gửi về máy chủ.</li>
              <li><strong>Chế độ nhiều người chơi (Đồng phạm):</strong> Khi bạn tự nguyện tạo hoặc vào phòng, hệ thống chỉ thu <strong>tên hiển thị (nickname)</strong>, mã phòng và token phiên để định danh bạn trong phòng chơi. Khuyến nghị dùng tên giả/biệt danh, không nhập họ tên đầy đủ hoặc thông tin nhạy cảm.</li>
              <li><strong>Không thu thập:</strong> Email, số điện thoại, số CCCD, vị trí địa lý, dữ liệu thanh toán.</li>
              <li><strong>Không theo dõi quảng cáo:</strong> Website không gắn Google Analytics, Facebook Pixel, TikTok Pixel hay công cụ theo dõi hành vi bên thứ ba.</li>
            </ul>
          </section>

          <section className="instruction-block">
            <h3>2. Lưu trữ &amp; chia sẻ dữ liệu</h3>
            <ul>
              <li>Dữ liệu phòng chơi được lưu trên máy chủ đặt tại <strong>Việt Nam</strong> phục vụ việc vận hành ván chơi và tự động kết thúc khi rời phòng/kết thúc ván.</li>
              <li>Chúng tôi <strong>không bán, không trao đổi và không chia sẻ</strong> dữ liệu người dùng cho bên thứ ba vì mục đích thương mại hoặc quảng cáo.</li>
            </ul>
          </section>

          <section className="instruction-block">
            <h3>3. Quyền của bạn &amp; thời hạn xử lý</h3>
            <p>
              Theo khoản 1 Điều 4 <strong>Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15</strong> và Điều 5{' '}
              <strong>Nghị định 356/2025/NĐ-CP</strong>, bạn có quyền được biết, xem, chỉnh sửa, yêu cầu xóa, hạn chế xử lý,
              rút lại sự đồng ý và khiếu nại liên quan đến dữ liệu của mình.
            </p>
            <ul>
              <li>Phản hồi và hướng dẫn thủ tục: tối đa <strong>2 ngày làm việc</strong>.</li>
              <li>Xem, chỉnh sửa hoặc cung cấp dữ liệu: <strong>10 ngày</strong> (15 ngày nếu cần bên thứ ba).</li>
              <li>Rút lại đồng ý hoặc hạn chế xử lý: <strong>15 ngày</strong> (20 ngày nếu cần bên thứ ba).</li>
              <li>Xóa dữ liệu: <strong>20 ngày</strong> (30 ngày nếu cần bên thứ ba).</li>
            </ul>
          </section>

          <section className="instruction-block">
            <h3>4. Rút đồng ý &amp; liên hệ</h3>
            <ul>
              <li>Bạn có thể xóa dữ liệu cục bộ bất kỳ lúc nào bằng cách xóa dữ liệu trang web (<code>localStorage</code>) trên trình duyệt, hoặc bấm rời phòng trong sảnh chờ multiplayer.</li>
              <li>Kênh liên hệ tiếp nhận yêu cầu về dữ liệu cá nhân: <code>contact@hoangvien.io.vn</code> (vui lòng ghi rõ mã phòng và tên hiển thị nếu yêu cầu liên quan đến phiên multiplayer).</li>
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
