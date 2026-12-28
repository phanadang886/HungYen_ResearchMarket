import { useEffect, useState } from 'react'
import Icon from './Icon.jsx'
import { OPPORTUNITY_PRESETS } from '../map/analysis.js'

const fmt = (n) => new Intl.NumberFormat('vi-VN').format(n)

const LAYER_META = {
  province: { source: 'NQ 202/2025/QH15 & NQ 1666/NQ-UBTVQH15', note: 'Đường bao hành chính tỉnh Hưng Yên sau sáp nhập 01/07/2025.' },
  wards: { source: 'NQ 1666 · Thống kê 2025', note: '104 xã/phường (11 phường, 93 xã) kèm diện tích, dân số, mật độ.' },
  roads: { source: 'OpenStreetMap (ODbL 1.0)', note: 'Mạng lưới đường quốc lộ, tỉnh lộ, phố, ngõ ngách.' },
  pois: { source: 'OpenStreetMap (ODbL 1.0)', note: '8 nhóm tiện ích gồm giáo dục (294 trường, 28 ĐH/CĐ/nghề), y tế, ăn uống, bán lẻ, cơ quan, giao thông, du lịch, khác.' },
  companies: { source: 'CSDL DN công khai (đã gán tọa độ)', note: 'Hỗ trợ gán đa lĩnh vực (1 doanh nghiệp có thể thuộc nhiều ngành), phủ 104/104 xã/phường.' },
}

const TOC_ITEMS = [
  ['tong-quan', 'Tổng quan & 3 trụ cột'],
  ['ban-do-lop', 'Bản đồ 6 lớp & Bộ lọc'],
  ['tim-kiem', 'Tìm kiếm thông minh'],
  ['kham-pha', 'Khám phá & Điểm cơ hội'],
  ['tro-ly-ai', 'Trợ lý AI (Chiến lược & Hỏi đáp)'],
  ['thong-ke', 'Thống kê & Toàn trang'],
  ['du-lieu-nguon', 'Nguồn dữ liệu & Minh bạch'],
]

export default function DocsPanel({ manifest, geoData, onOpenMap }) {
  const [activeId, setActiveId] = useState('tong-quan')
  const layers = manifest?.layers ?? []

  useEffect(() => {
    const sections = TOC_ITEMS.map(([id]) => document.getElementById(id)).filter(Boolean)
    if (!sections.length || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (visible[0]?.target?.id) setActiveId(visible[0].target.id)
      },
      { rootMargin: '-18% 0px -65% 0px', threshold: 0.01 }
    )
    sections.forEach((s) => observer.observe(s))
    return () => observer.disconnect()
  }, [])

  function jumpTo(id) {
    setActiveId(id)
    const el = document.getElementById(id)
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const companiesCount = geoData?.companies?.features?.length
    ?? manifest?.layers?.find((l) => l.id === 'companies')?.featureCount
    ?? 1901
  const poisCount = geoData?.pois?.features?.length
    ?? manifest?.layers?.find((l) => l.id === 'pois')?.featureCount
    ?? 3457
  const wardsCount = geoData?.wards?.features?.length
    ?? manifest?.layers?.find((l) => l.id === 'wards')?.featureCount
    ?? 104

  return (
    <div className="docs-page">
      <div className="docs-shell">
        <aside className="docs-sidebar" aria-label="Mục lục tài liệu">
          <p className="docs-toc-label">MỤC LỤC HƯỚNG DẪN</p>
          <nav className="docs-toc">
            {TOC_ITEMS.map(([id, label], idx) => (
              <button
                key={id}
                type="button"
                className={`docs-toc-btn ${activeId === id ? 'active' : ''}`}
                aria-current={activeId === id ? 'true' : undefined}
                onClick={() => jumpTo(id)}
              >
                <span>{String(idx + 1).padStart(2, '0')}</span>
                <span>{label}</span>
              </button>
            ))}
          </nav>

          <div className="docs-sidebar-cta">
            <p>Cần thực hành trực tiếp trên dữ liệu Hưng Yên?</p>
            <button type="button" className="lp-btn-primary sm" onClick={() => onOpenMap('map')}>
              <Icon name="map" />
              <span>Mở bản đồ</span>
            </button>
          </div>
        </aside>

        <article className="docs-content">
          <header className="docs-hero-head">
            <p className="lp-section-index">TÀI LIỆU CHÍNH THỨC · HỆ THỐNG MARKET RESEARCH</p>
            <h1>Tài liệu hướng dẫn sử dụng</h1>
            <p className="docs-lead">
              Hướng dẫn chi tiết từng chức năng, lớp dữ liệu, công thức chấm điểm cơ hội và cơ chế
              trợ lý AI trên nền tảng <strong>“Hưng Yên như thế mới là Hưng Yên”</strong>.
            </p>
            <div className="docs-head-actions">
              <button type="button" className="lp-btn-primary" onClick={() => onOpenMap('map')}>
                <Icon name="map" />
                <span>Mở bản đồ tương tác</span>
                <Icon name="arrowRight" />
              </button>
            </div>
          </header>

          {/* 1. TỔNG QUAN */}
          <section id="tong-quan" className="docs-section">
            <div className="docs-sec-head">
              <span className="docs-sec-num">01</span>
              <h2>Tổng quan &amp; 3 trụ cột Market Research</h2>
            </div>
            <p>
              Hệ thống phục vụ nghiên cứu thị trường và hỗ trợ lựa chọn địa điểm kinh doanh/đầu tư
              trên toàn tỉnh Hưng Yên (sau sáp nhập với Thái Bình từ 01/07/2025). Giao diện chỉ có
              <strong> một nút Docs duy nhất</strong> nằm ở thanh trên cùng cạnh logo Trang chủ để
              không gian bản đồ luôn gọn và tập trung.
            </p>
            <div className="docs-pillar-grid">
              <div className="docs-pillar-card">
                <strong>Visualization</strong>
                <p>Trực quan hóa 6 lớp dữ liệu không gian trên WeMap SDK kèm tô màu mật độ, dân số và điểm cơ hội.</p>
              </div>
              <div className="docs-pillar-card">
                <strong>Search</strong>
                <p>Tìm kiếm tiếng Việt không dấu xuyên suốt {fmt(wardsCount)} xã/phường, doanh nghiệp, tiện ích PoI và tuyến đường.</p>
              </div>
              <div className="docs-pillar-card">
                <strong>Decision Support</strong>
                <p>Xếp hạng cơ hội, quét bán kính 1–10 km, so sánh 3 xã, biểu đồ tương tác và trợ lý AI Gemini.</p>
              </div>
            </div>
          </section>

          {/* 2. BẢN ĐỒ 6 LỚP */}
          <section id="ban-do-lop" className="docs-section">
            <div className="docs-sec-head">
              <span className="docs-sec-num">02</span>
              <h2>Bản đồ 6 lớp &amp; Bộ lọc đa lĩnh vực</h2>
            </div>
            <p>
              Khi mở bản đồ, hai lớp điểm <strong>Tiện ích (PoI)</strong> và <strong>Doanh nghiệp</strong> được
              đặt <strong>mặc định TẮT</strong> để bản đồ thoáng và dễ đọc ranh giới xã/phường cùng mạng lưới đường.
              Người dùng bật lại bất kỳ lúc nào bằng công tắc ở tab <strong>Bản đồ</strong>.
            </p>
            <ol className="docs-steps">
              <li><strong>Bật / tắt lớp dữ liệu:</strong> gạt công tắc từng lớp (Tỉnh, Xã/phường, Đường, PoI, Doanh nghiệp).</li>
              <li><strong>Đổi kiểu tô màu xã/phường:</strong> chọn nhanh <code>Mật độ</code>, <code>Dân số</code>, <code>Cơ hội</code> hoặc <code>Cơ bản</code>.</li>
              <li><strong>Lọc đa điều kiện:</strong> kết hợp lọc theo loại PoI, ngành nghề doanh nghiệp (hỗ trợ lọc DN đa ngành) và từng xã/phường cụ thể.</li>
              <li><strong>Xem chi tiết &amp; thao tác nhanh:</strong> bấm vào đối tượng trên bản đồ để mở popup; từ popup có thể bấm <em>Phân tích bán kính</em> hoặc <em>+ So sánh</em>.</li>
            </ol>
            <div className="docs-jump-row">
              <button type="button" className="btn-soft" onClick={() => onOpenMap('map')}>
                Mở tab Bản đồ →
              </button>
            </div>
          </section>

          {/* 3. TÌM KIẾM */}
          <section id="tim-kiem" className="docs-section">
            <div className="docs-sec-head">
              <span className="docs-sec-num">03</span>
              <h2>Tìm kiếm thông minh (không dấu)</h2>
            </div>
            <p>
              Thanh tìm kiếm nằm ở giữa header khi mở bản đồ, hỗ trợ chuẩn hóa tiếng Việt không dấu
              (ví dụ gõ <code>pho hien</code>, <code>tran lam</code>, <code>dai hoc spkt</code>, <code>molex</code>).
            </p>
            <ul className="docs-bullets">
              <li><strong>Lọc theo loại:</strong> chọn nhanh thẻ <code>Tất cả</code>, <code>Xã</code>, <code>DN</code>, <code>PoI</code> hoặc <code>Đường</code> ngay trong hộp gợi ý.</li>
              <li><strong>Điều hướng bằng bàn phím:</strong> dùng <code>↑</code> / <code>↓</code> để chọn kết quả, <code>Enter</code> để bay thẳng tới tọa độ và mở popup, <code>Esc</code> để đóng.</li>
              <li><strong>Tự động bật lớp:</strong> nếu bạn tìm một doanh nghiệp hoặc PoI khi lớp đó đang tắt, hệ thống sẽ tự bật lớp tương ứng.</li>
            </ul>
          </section>

          {/* 4. KHÁM PHÁ */}
          <section id="kham-pha" className="docs-section">
            <div className="docs-sec-head">
              <span className="docs-sec-num">04</span>
              <h2>Khám phá: Xếp hạng, Bán kính &amp; So sánh</h2>
            </div>
            <p>
              Tab <strong>Khám phá</strong> gom 3 công cụ hỗ trợ ra quyết định thành 3 tab con gọn nhẹ:
            </p>

            <h3 className="docs-subhead">4.1. Công thức chấm điểm cơ hội (thang 0–100)</h3>
            <p>
              Mỗi xã/phường được chuẩn hóa min-max trên dữ liệu thật của toàn tỉnh theo kịch bản bạn chọn:
            </p>
            <div className="docs-table-wrap">
              <table className="docs-table">
                <thead>
                  <tr>
                    <th>Kịch bản</th>
                    <th>Trọng số &amp; yếu tố đánh giá</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.values(OPPORTUNITY_PRESETS).map((p) => (
                    <tr key={p.id}>
                      <td><strong>{p.label}</strong></td>
                      <td>{p.shortDesc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="docs-note">
              Bấm <strong>Tô màu điểm cơ hội</strong> để phản ánh trực tiếp thang điểm lên 104 xã/phường trên bản đồ, hoặc bấm dấu <code>+</code> bên cạnh tên xã để đưa vào bảng So sánh.
            </p>

            <h3 className="docs-subhead">4.2. Phân tích bán kính (1 / 3 / 5 / 10 km)</h3>
            <p>
              Chọn <strong>Bán kính</strong> → bấm <em>Chọn điểm trên bản đồ</em> (hoặc bấm nút <em>Phân tích bán kính</em> ngay trong popup một địa điểm).
              Hệ thống đếm tức thì số doanh nghiệp, tiện ích PoI, trường học (ĐH/CĐ), ngành chủ đạo và các xã giao cắt theo công thức khoảng cách Haversine.
            </p>

            <h3 className="docs-subhead">4.3. So sánh song song tối đa 3 xã/phường</h3>
            <p>
              Đưa tối đa 3 xã/phường vào bảng để đối chiếu dân số, mật độ, số doanh nghiệp mẫu, tiện ích PoI, số trường học (ĐH/CĐ) và điểm cơ hội trên cùng một khung nhìn.
            </p>
            <div className="docs-jump-row">
              <button type="button" className="btn-soft" onClick={() => onOpenMap('decision')}>
                Mở tab Khám phá →
              </button>
            </div>
          </section>

          {/* 5. TRỢ LÝ AI */}
          <section id="tro-ly-ai" className="docs-section">
            <div className="docs-sec-head">
              <span className="docs-sec-num">05</span>
              <h2>Trợ lý AI: Chiến lược &amp; Hỏi đáp trong domain</h2>
            </div>
            <p>
              Tab <strong>AI</strong> tách rõ hai không gian độc lập (hiển thị song song 2 cột khi phóng to toàn màn hình <code>⤢</code>):
            </p>
            <div className="docs-pillar-grid cols-2">
              <div className="docs-pillar-card">
                <strong>AI Chiến lược (<code>POST /api/ai/strategy</code>)</strong>
                <p>
                  Chọn kịch bản (Bán lẻ / Sản xuất / Dịch vụ), ngành mục tiêu và tùy chọn ưu tiên nhân lực ĐH/CĐ.
                  AI tổng hợp Top 3 xã/phường đề xuất, luận điểm trọng tâm kèm nút hành động trực tiếp (tô điểm cơ hội, so sánh Top 3, lọc ngành).
                </p>
              </div>
              <div className="docs-pillar-card">
                <strong>Hỏi đáp AI (<code>POST /api/ai/chat</code>)</strong>
                <p>
                  Tra cứu tự do về xã/phường, doanh nghiệp, PoI và trường học tại Hưng Yên (đã cập nhật bối cảnh sáp nhập 2025).
                  Câu hỏi ngoài phạm vi sẽ được từ chối lịch sự và kèm câu hỏi gợi ý trong domain.
                </p>
              </div>
            </div>
            <div className="docs-callout">
              <strong>Cơ chế mô hình AI kép:</strong> Backend tự động sử dụng <code>gemini-2.5-flash</code> khi máy chủ có cấu hình
              <code>GEMINI_API_KEY</code> trong <code>backend/.env</code> (có retry khi 429/503), và tự động dự phòng bằng
              <code>local_grounded</code> (Python rule-based tính trực tiếp từ GeoJSON thật) nếu chưa có key hoặc mất mạng.
            </div>
            <div className="docs-jump-row">
              <button type="button" className="btn-soft" onClick={() => onOpenMap('ai')}>
                Mở tab AI →
              </button>
            </div>
          </section>

          {/* 6. THỐNG KÊ & TOÀN TRANG */}
          <section id="thong-ke" className="docs-section">
            <div className="docs-sec-head">
              <span className="docs-sec-num">06</span>
              <h2>Thống kê tương tác &amp; Chế độ toàn trang (⤢)</h2>
            </div>
            <ul className="docs-bullets">
              <li><strong>Biểu đồ bấm được:</strong> bấm vào cột xã ở biểu đồ <em>Dân số</em> để bay tới xã đó; bấm cột ngành hoặc loại PoI để lọc trực tiếp trên bản đồ.</li>
              <li><strong>Chế độ toàn trang (⤢):</strong> bấm nút phóng to ở góc trên bảng điều khiển để tạm ẩn bản đồ, mở rộng không gian phân tích (AI 2 cột, 3 biểu đồ song song, bảng xếp hạng 2 cột) như một ứng dụng web phân tích chuyên biệt. Bấm <em>Mở bản đồ</em> để quay lại bản đồ ngay.</li>
              <li><strong>Điều hướng nhanh:</strong> bấm <strong>logo “Hưng Yên như thế mới là Hưng Yên”</strong> ở góc trên trái để quay về Trang chủ giới thiệu; bấm <strong>Docs</strong> ngay cạnh logo để đọc lại tài liệu bất kỳ lúc nào.</li>
            </ul>
            <div className="docs-jump-row">
              <button type="button" className="btn-soft" onClick={() => onOpenMap('stats')}>
                Mở tab Thống kê →
              </button>
            </div>
          </section>

          {/* 7. NGUỒN DỮ LIỆU */}
          <section id="du-lieu-nguon" className="docs-section">
            <div className="docs-sec-head">
              <span className="docs-sec-num">07</span>
              <h2>Nguồn dữ liệu &amp; Giới hạn minh bạch</h2>
            </div>
            <div className="docs-table-wrap">
              <table className="docs-table">
                <thead>
                  <tr>
                    <th>Lớp dữ liệu</th>
                    <th style={{ textAlign: 'right' }}>Số lượng</th>
                    <th>Nguồn &amp; Ghi chú</th>
                  </tr>
                </thead>
                <tbody>
                  {layers.map((l) => (
                    <tr key={l.id}>
                      <td><strong>{l.name}</strong></td>
                      <td style={{ textAlign: 'right' }} className="tabular">
                        {l.featureCount != null ? fmt(l.featureCount) : '–'}
                      </td>
                      <td>
                        <strong>{LAYER_META[l.id]?.source || 'Dữ liệu dự án'}</strong>
                        <div className="docs-cell-sub">{LAYER_META[l.id]?.note || ''}</div>
                      </td>
                    </tr>
                  ))}
                  {!layers.length && (
                    <tr>
                      <td colSpan={3}>Danh mục lớp sẽ hiển thị trực tiếp khi backend hoạt động tại cổng 8000.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="docs-callout subtle">
              <strong>Lưu ý về số lượng doanh nghiệp:</strong> Theo Tổng điều tra kinh tế 2026 (Cổng TTĐT tỉnh Hưng Yên),
              toàn tỉnh sau hợp nhất có <strong>17.650 doanh nghiệp</strong> (519.396 lao động), 657 HTX và 197.064 cơ sở SXKD cá thể.
              Bộ dữ liệu bản đồ hiện định vị mẫu tương tác gồm <strong>{fmt(companiesCount)} doanh nghiệp đa lĩnh vực</strong> và <strong>{fmt(poisCount)} PoI</strong> đã gán tọa độ kiểm chứng,
              dùng để phân tích phân bố không gian tương đối — không thay thế sổ đăng ký doanh nghiệp chính thức.
            </div>
            <div className="docs-callout subtle">
              <strong>Về quy mô nhân sự &amp; doanh thu doanh nghiệp:</strong> CSDL đăng ký doanh nghiệp công khai tại Việt Nam
              không công bố doanh thu và số lao động của từng doanh nghiệp tư nhân.
              Trên bản đồ, nhóm <strong>240 doanh nghiệp cốt lõi</strong> đã được phân tầng 3 mức quy mô
              (<strong>89</strong> Lớn/FDI &amp; nhà máy trọng điểm, <strong>78</strong> Vừa trong KCN, <strong>73</strong> SME ngoài KCN),
              và <strong>14 doanh nghiệp tiêu biểu niêm yết / FDI lớn</strong> (Hòa Phát, Damsan, May Hưng Yên, Molex, Greenworks, Kyocera, Panasonic, Ohsung Vina, Bitexco Nam Long…)
              đã bổ sung số liệu nhân sự &amp; doanh thu/vốn công khai kèm nguồn; bình quân toàn tỉnh theo TĐTKT 2026 là <strong>29,4 lao động/DN</strong>.
            </div>
            <div className="docs-callout subtle">
              <strong>Tab Văn hóa – Xã hội (PESTEL):</strong> Đặt cạnh nút Docs trên thanh điều hướng, tổng hợp 16 mục về
              <em> Danh lam thắng cảnh, Lễ hội, Ẩm thực &amp; Đặc sản, Phong tục &amp; Làng nghề</em> kèm hình ảnh, góc nhìn Market Research
              và nút <strong>Vị trí</strong> để bay thẳng tới điểm đánh dấu trên bản đồ &amp; chạy phân tích bán kính.
            </div>
          </section>
        </article>
      </div>
    </div>
  )
}
