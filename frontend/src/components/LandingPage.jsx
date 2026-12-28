import Icon from './Icon.jsx'
import { RevealPhrase, RevealBlock } from './RevealPhrase.jsx'

const fmt = (n) => new Intl.NumberFormat('vi-VN').format(n)

function getLayerCount(manifest, geoData, id, fallback) {
  const fromGeo = geoData?.[id]?.features?.length
  if (Number.isFinite(fromGeo) && fromGeo > 0) return fromGeo
  const fromManifest = manifest?.layers?.find((l) => l.id === id)?.featureCount
  if (Number.isFinite(fromManifest) && fromManifest > 0) return fromManifest
  return fallback
}

function getEducationCounts(geoData) {
  const pois = geoData?.pois?.features
  if (!Array.isArray(pois) || !pois.length) {
    return { schools: 294, higherEd: 28 }
  }
  let schools = 0
  let higherEd = 0
  for (const f of pois) {
    const p = f.properties || {}
    if (p.category === 'education') {
      schools += 1
      if (p.edu_level === 'higher_ed') higherEd += 1
    }
  }
  return { schools: schools || 294, higherEd: higherEd || 28 }
}

function getMultiSectorCount(geoData) {
  const comps = geoData?.companies?.features
  if (!Array.isArray(comps) || !comps.length) return 719
  let n = 0
  for (const f of comps) {
    if (Array.isArray(f.properties?.sectors) && f.properties.sectors.length > 1) n += 1
  }
  return n || 719
}

export default function LandingPage({ manifest, geoData, onOpenMap, onOpenCulture, onOpenDocs }) {
  const wardsCount = getLayerCount(manifest, geoData, 'wards', 104)
  const roadsCount = getLayerCount(manifest, geoData, 'roads', 85655)
  const poisCount = getLayerCount(manifest, geoData, 'pois', 3457)
  const companiesCount = getLayerCount(manifest, geoData, 'companies', 1901)
  const multiSectorCount = getMultiSectorCount(geoData)
  const { schools, higherEd } = getEducationCounts(geoData)

  const featureCards = [
    {
      index: '01',
      tab: 'map',
      icon: 'layers',
      title: 'Bản đồ WeMap 6 lớp',
      desc: `Địa giới tỉnh, ${fmt(wardsCount)} xã/phường, ${fmt(roadsCount)} tuyến đường ngõ, ${fmt(poisCount)} PoI và ${fmt(companiesCount)} doanh nghiệp đa lĩnh vực. Tô màu mật độ, dân số, cơ hội và lọc nhanh trên bản đồ.`,
      meta: 'Tương tác trực tiếp · Mặc định gọn mắt',
    },
    {
      index: '02',
      tab: 'decision',
      icon: 'compass',
      title: 'Khám phá & Ra quyết định',
      desc: `Xếp hạng cơ hội ${fmt(wardsCount)} xã theo 3 kịch bản (Bán lẻ · Sản xuất · Dịch vụ), quét bán kính 1–10 km tại bất kỳ điểm nào và so sánh song song tối đa 3 xã/phường.`,
      meta: 'Chấm điểm minh bạch · Có trọng số ĐH/CĐ',
    },
    {
      index: '03',
      tab: 'ai',
      icon: 'sparkle',
      title: 'Trợ lý AI Chiến lược & Hỏi đáp',
      desc: 'Tách riêng hai không gian: AI lập chiến lược mở rộng gắn nút thao tác bản đồ + Hỏi đáp tự do trong phạm vi Hưng Yên bằng Gemini 2.5 Flash bám sát dữ liệu thật.',
      meta: 'Gemini 2.5 Flash · Dự phòng Local',
    },
    {
      index: '04',
      tab: 'stats',
      icon: 'stats',
      title: 'Thống kê & Toàn màn hình',
      desc: 'KPI tổng hợp cùng 3 biểu đồ tương tác (Dân số, Ngành doanh nghiệp, Tiện ích PoI). Bấm cột để lọc/định vị ngay và mở rộng toàn trang (⤢) đóng bản đồ khi phân tích sâu.',
      meta: 'ECharts tương tác · Chế độ không bản đồ',
    },
  ]

  return (
    <div className="lp-page">
      {/* HERO */}
      <section className="lp-hero" aria-label="Giới thiệu Hưng Yên">
        <div className="lp-shell lp-hero-grid">
          <div className="lp-hero-copy">
            <RevealBlock as="p" immediate delay={40} className="lp-kicker">
              <span className="lp-kicker-dot" aria-hidden="true" />
              TỈNH HƯNG YÊN · SAU HỢP NHẤT 01/07/2025 · MARKET RESEARCH
            </RevealBlock>

            <RevealPhrase
              as="h1"
              immediate
              baseDelay={90}
              stepDelay={95}
              className="lp-hero-title"
              lines={[
                { text: 'Hưng Yên —' },
                { text: 'như thế mới là', accent: true },
                { text: 'Hưng Yên.' },
              ]}
            />

            <RevealBlock as="p" immediate delay={380} className="lp-hero-lead">
              Từ miền di sản Phố Hiến giáp Thủ đô vươn thẳng ra cửa biển — cực tăng trưởng mới của
              đồng bằng sông Hồng, nay được trực quan hóa phục vụ nghiên cứu thị trường và chọn địa điểm đầu tư.
            </RevealBlock>

            <RevealBlock as="div" immediate delay={480} className="lp-hero-actions">
              <button
                type="button"
                className="lp-btn-primary"
                onClick={() => onOpenMap('map')}
              >
                <Icon name="map" />
                <span>Mở bản đồ</span>
                <Icon name="arrowRight" />
              </button>
              <button
                type="button"
                className="lp-btn-outline"
                onClick={onOpenDocs}
              >
                <Icon name="docs" />
                <span>Xem tài liệu Docs</span>
              </button>
            </RevealBlock>
          </div>

          <RevealBlock as="aside" immediate delay={260} className="lp-hero-sheet" aria-label="Hồ sơ địa bàn Hưng Yên">
            <div className="lp-sheet-head">
              <span>HỒ SƠ ĐỊA BÀN 2025–2026</span>
              <span className="lp-sheet-tag">NQ 202/2025</span>
            </div>

            <div className="lp-sheet-group">
              <span className="lp-sheet-group-label">Quy mô sau sáp nhập (Hưng Yên + Thái Bình)</span>
              <dl className="lp-sheet-dl">
                <div><dt>Diện tích tự nhiên</dt><dd>2.514,81 km²</dd></div>
                <div><dt>Đơn vị hành chính</dt><dd>{fmt(wardsCount)} xã, phường</dd></div>
                <div><dt>Dân số (2025)</dt><dd>3.567.943 người</dd></div>
                <div><dt>Mật độ bình quân</dt><dd>1.418,8 người/km²</dd></div>
              </dl>
            </div>

            <div className="lp-sheet-divider" />

            <div className="lp-sheet-group">
              <span className="lp-sheet-group-label">Dữ liệu tương tác trên bản đồ</span>
              <dl className="lp-sheet-dl">
                <div><dt>Doanh nghiệp định vị</dt><dd>{fmt(companiesCount)} DN ({fmt(multiSectorCount)} đa ngành)</dd></div>
                <div><dt>Tiện ích PoI</dt><dd>{fmt(poisCount)} điểm</dd></div>
                <div><dt>Nguồn nhân lực</dt><dd>{fmt(schools)} trường ({fmt(higherEd)} ĐH/CĐ)</dd></div>
              </dl>
            </div>
          </RevealBlock>
        </div>

        <div className="lp-shell">
          <RevealBlock as="div" immediate delay={580} className="lp-kpi-strip" aria-label="Chỉ số nổi bật 2026">
            <div className="lp-kpi-cell">
              <span className="lp-kpi-label">GRDP 2026 (ước)</span>
              <strong className="lp-kpi-num accent">+11,56%</strong>
              <small>Top 5 cả nước</small>
            </div>
            <div className="lp-kpi-cell">
              <span className="lp-kpi-label">FDI lũy kế 2026</span>
              <strong className="lp-kpi-num">&gt; 19 tỷ USD</strong>
              <small>&gt; 1.010 dự án hiệu lực</small>
            </div>
            <div className="lp-kpi-cell">
              <span className="lp-kpi-label">Doanh nghiệp (TĐTKT 2026)</span>
              <strong className="lp-kpi-num">17.650</strong>
              <small>519.396 lao động</small>
            </div>
            <div className="lp-kpi-cell">
              <span className="lp-kpi-label">Quy mô dân số (2025)</span>
              <strong className="lp-kpi-num">3,57 triệu</strong>
              <small>11 phường · 93 xã</small>
            </div>
          </RevealBlock>
        </div>
      </section>

      {/* SECTION 01: TIỀM NĂNG KINH TẾ & DỰ ÁN TRỌNG ĐIỂM (ẢNH TRÁI · CHỮ PHẢI) */}
      <section className="lp-section" id="kinh-te">
        <div className="lp-shell">
          <div className="lp-zigzag">
            <RevealBlock as="figure" delay={60} className="lp-zigzag-media">
              <div className="lp-zigzag-frame">
                <img
                  src="/home/do-thi-hung-yen.jpg"
                  alt="Đô thị mới phía Tây Bắc Hưng Yên kết nối Vành đai 4 Thủ đô"
                  loading="lazy"
                />
                <figcaption className="lp-zigzag-caption">
                  <strong>FIG. 01</strong>
                  <span>Đô thị mới phía Tây Bắc Hưng Yên · Cửa ngõ Vành đai 4</span>
                </figcaption>
              </div>
            </RevealBlock>

            <div className="lp-zigzag-copy">
              <p className="lp-section-index">01 / KINH TẾ &amp; HẠ TẦNG 2025–2026</p>
              <RevealPhrase
                as="h2"
                stepDelay={85}
                className="lp-section-title"
                lines={[
                  { text: 'Không gian mới,' },
                  { text: 'từ Vành đai 4 Thủ đô' },
                  { text: 'vươn thẳng ra biển.', accent: true },
                ]}
              />
              <RevealBlock as="p" delay={240} className="lp-section-lead">
                Hợp nhất Hưng Yên và Thái Bình từ 01/07/2025 (NQ 202/2025/QH15 &amp; NQ 1666/NQ-UBTVQH15)
                tạo ra hành lang công nghiệp – đô thị – cảng biển liên hoàn. Quy mô GRDP 2026 ước đạt
                <strong> 379.545 tỷ đồng</strong>, hướng tới mục tiêu 2027 đạt 429.000 tỷ đồng (≥10,5%).
              </RevealBlock>
            </div>
          </div>

          <div className="lp-ruled-grid">
            {[
              {
                tag: 'GRDP 379.545 tỷ · +11,56%',
                title: 'Cơ cấu công nghiệp – xây dựng vượt 56%',
                desc: 'Thu ngân sách năm 2026 ước đạt 92.777 tỷ đồng (110,1% dự toán), cho thấy tốc độ mở rộng sản xuất và giải ngân đầu tư công bền vững.',
              },
              {
                tag: 'Vành đai 4 · 19,3 km',
                title: 'Kết nối trực tiếp Hà Nội – Hưng Yên – Bắc Ninh',
                desc: 'Tuyến vành đai Vùng Thủ đô rút ngắn thời gian vận chuyển giữa các cụm công nghiệp phía Bắc với sân bay Nội Bài và trung tâm tiêu dùng Thủ đô.',
              },
              {
                tag: 'Trục sân bay & biển',
                title: 'Hành lang logistics kết nối Gia Bình – hướng biển',
                desc: 'Không gian biển sau sáp nhập mở ra dư địa mới cho cảng biển, năng lượng, logistics xuất nhập khẩu và khu công nghiệp sinh thái.',
              },
              {
                tag: 'KCN thế hệ mới 2026',
                title: 'Khởi công loạt phân khu công nghiệp quy mô lớn',
                desc: 'Tiêu biểu gồm KCN Liên Hà Thái – Phân khu Nam (Green iP-3), KCN Thổ Hoàng, KCN số 10, KCN số 15 song hành cùng Phố Nối A, Yên Mỹ II và KCN Sạch.',
              },
            ].map((row, idx) => (
              <RevealBlock as="article" key={row.tag} delay={idx * 70} className="lp-ruled-item">
                <span className="lp-ruled-tag">{row.tag}</span>
                <h3>{row.title}</h3>
                <p>{row.desc}</p>
              </RevealBlock>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 02: HIỆN TRẠNG FDI & DOANH NGHIỆP (CHỮ TRÁI · ẢNH PHẢI) */}
      <section className="lp-band-dark" id="fdi">
        <div className="lp-shell">
          <div className="lp-zigzag reverse">
            <div className="lp-zigzag-copy">
              <p className="lp-section-index dark">02 / HIỆN TRẠNG FDI &amp; DOANH NGHIỆP</p>
              <RevealPhrase
                as="h2"
                stepDelay={85}
                className="lp-section-title dark"
                lines={[
                  { text: 'Hơn 19 tỷ USD vốn FDI.' },
                  { text: 'Tâm điểm mới của' },
                  { text: 'chuỗi cung ứng công nghệ.', accent: true },
                ]}
              />
              <RevealBlock as="p" delay={240} className="lp-section-lead dark">
                Tâm điểm nổi bật là nhà máy Molex 1 tỷ USD tại KCN Thăng Long II (09/2026) cùng chuỗi
                cung ứng Nhật – Hàn – Trung mở rộng mạnh ở Phố Nối A, Yên Mỹ II, KCN Sạch và Green iP-3.
              </RevealBlock>
            </div>

            <RevealBlock as="figure" delay={100} className="lp-zigzag-media">
              <div className="lp-zigzag-frame dark">
                <img
                  src="/home/kcn-hung-yen.jpg"
                  alt="Hạ tầng khu công nghiệp công nghệ cao và chuỗi cung ứng FDI"
                  loading="lazy"
                />
                <figcaption className="lp-zigzag-caption dark">
                  <strong>FIG. 02</strong>
                  <span>Hạ tầng khu công nghiệp công nghệ cao · Chuỗi cung ứng FDI</span>
                </figcaption>
              </div>
            </RevealBlock>
          </div>

          <RevealBlock as="div" delay={140} className="lp-dark-metrics">
            <div>
              <strong>&gt; 1.010</strong>
              <span>dự án FDI còn hiệu lực đến cuối năm 2026</span>
            </div>
            <div>
              <strong>~ 2,4 tỷ USD</strong>
              <span>thu hút vào KCN 10 tháng đầu 2026 (vượt 60% KH)</span>
            </div>
            <div>
              <strong>35,8%</strong>
              <span>tỷ trọng FDI dẫn đầu bởi Nhật Bản; kế đến Trung Quốc, Hàn Quốc</span>
            </div>
            <div>
              <strong>~ 5.000</strong>
              <span>doanh nghiệp thành lập mới năm 2026 (tổng 17.650 DN)</span>
            </div>
          </RevealBlock>

          <div className="lp-dark-grid">
            <RevealBlock as="article" delay={80} className="lp-dark-card">
              <div className="lp-dark-card-top">
                <Icon name="building" />
                <span>DỰ ÁN TIÊU BIỂU 09/2026</span>
              </div>
              <h3>Nhà máy Molex Hưng Yên · 1 tỷ USD</h3>
              <p>
                Khánh thành tháng 09/2026 tại KCN Thăng Long II, đánh dấu bước chuyển mạnh sang
                sản xuất linh kiện điện tử và kết nối công nghệ cao tại địa bàn.
              </p>
            </RevealBlock>

            <RevealBlock as="article" delay={160} className="lp-dark-card">
              <div className="lp-dark-card-top">
                <Icon name="globe" />
                <span>HỆ SINH THÁI KCN</span>
              </div>
              <h3>Cụm công nghiệp đa quốc gia</h3>
              <p>
                Thăng Long II, Phố Nối A, Yên Mỹ II, KCN Sạch và Green iP-3 quy tụ các tên tuổi lớn
                như Nestlé Bông Sen cùng mạng lưới nhà cung ứng Nhật – Hàn – Trung.
              </p>
            </RevealBlock>

            <RevealBlock as="article" delay={240} className="lp-dark-card">
              <div className="lp-dark-card-top">
                <Icon name="compass" />
                <span>MẪU DỮ LIỆU BẢN ĐỒ</span>
              </div>
              <h3>{fmt(companiesCount)} doanh nghiệp tương tác</h3>
              <p>
                Hệ thống gán tọa độ {fmt(companiesCount)} DN ({fmt(multiSectorCount)} DN đa lĩnh vực) phủ
                kín {fmt(wardsCount)}/{fmt(wardsCount)} xã/phường — hỗ trợ soi mật độ ngành và đối chiếu
                với quy mô 17.650 DN (TĐTKT 2026).
              </p>
            </RevealBlock>
          </div>
        </div>
      </section>

      {/* SECTION 03: VĂN HÓA, DI SẢN & CON NGƯỜI (ẢNH TRÁI · CHỮ PHẢI) */}
      <section className="lp-section" id="van-hoa">
        <div className="lp-shell">
          <div className="lp-zigzag lp-zigzag-spacious">
            <RevealBlock as="figure" delay={60} className="lp-zigzag-media">
              <div className="lp-zigzag-frame">
                <img
                  src="/culture/pho-hien-chua-chuong.jpg"
                  alt="Quần thể di tích Phố Hiến và Chùa Chuông, Hưng Yên"
                  loading="lazy"
                />
                <figcaption className="lp-zigzag-caption">
                  <strong>FIG. 03</strong>
                  <span>Quần thể Phố Hiến &amp; Chùa Chuông · Di tích Quốc gia đặc biệt</span>
                </figcaption>
              </div>
            </RevealBlock>

            <div className="lp-zigzag-copy">
              <p className="lp-section-index">03 / VĂN HÓA, DI SẢN &amp; CON NGƯỜI</p>
              <RevealPhrase
                as="h2"
                stepDelay={80}
                className="lp-section-title"
                lines={[
                  { text: 'Thứ nhất Kinh Kỳ,' },
                  { text: 'thứ nhì Phố Hiến.' },
                  { text: 'Di sản nghìn năm' },
                  { text: 'gặp nguồn nhân lực trẻ.', accent: true },
                ]}
              />
              <RevealBlock as="p" delay={240} className="lp-section-lead">
                Sức hấp dẫn của một thị trường không chỉ nằm ở nhà xưởng hay tuyến đường, mà ở nền tảng
                văn hóa hiếu học, bản sắc cộng đồng và mạng lưới {fmt(schools)} trường học ({fmt(higherEd)} cơ sở ĐH/CĐ/nghề) tại chỗ.
              </RevealBlock>
            </div>
          </div>

          <div className="lp-culture-grid">
            {[
              {
                num: '01',
                title: 'Khu di tích Phố Hiến',
                body: 'Di tích Quốc gia đặc biệt với 17 công trình tiêu biểu (Chùa Chuông, Đền Mẫu, Đền Mây) và hệ thống Văn bia Phố Hiến — Di sản tư liệu UNESCO khu vực Châu Á – TBD.',
              },
              {
                num: '02',
                title: 'Văn Miếu Xích Đằng & Chùa Keo',
                body: 'Văn Miếu xây năm 1701 biểu trưng truyền thống khoa bảng; Chùa Keo (Di tích QG đặc biệt) cùng Lễ hội Chùa Keo là di sản văn hóa phi vật thể quốc gia.',
              },
              {
                num: '03',
                title: 'Bản sắc & Di sản số',
                body: 'Nhãn lồng Phố Hiến (cây nhãn tổ chùa Hiến), gà Đông Tảo, tương Bần song hành cùng chuyển đổi số di sản VR360 và Festival “Hương sắc miền di sản”.',
              },
              {
                num: '04',
                title: 'Nguồn nhân lực đào tạo',
                body: `${fmt(schools)} cơ sở giáo dục được định vị trên bản đồ, gồm ${fmt(higherEd)} trường ĐH/CĐ/nghề: ĐH SPKT Hưng Yên, ĐH Tài chính – QTKD, ĐH Y khoa Tokyo VN, ĐH Y Dược Thái Bình, ĐH Thái Bình…`,
              },
            ].map((item, idx) => (
              <RevealBlock as="article" key={item.num} delay={idx * 75} className="lp-culture-card">
                <span className="lp-culture-num">{item.num}</span>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </RevealBlock>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 04: KHÔNG GIAN BIỂN, ẨM THỰC & LÀNG NGHỀ (CHỮ TRÁI · ẢNH PHẢI) */}
      <section className="lp-section lp-section-alt" id="ban-sac">
        <div className="lp-shell">
          <div className="lp-zigzag reverse">
            <div className="lp-zigzag-copy">
              <p className="lp-section-index">04 / KHÔNG GIAN BIỂN, ẨM THỰC &amp; LÀNG NGHỀ</p>
              <RevealPhrase
                as="h2"
                stepDelay={80}
                className="lp-section-title"
                lines={[
                  { text: 'Từ nhãn lồng Phố Hiến,' },
                  { text: 'làng nghề 400 năm đến' },
                  { text: 'bình minh Cồn Vành.', accent: true },
                ]}
              />
              <RevealBlock as="p" delay={220} className="lp-section-lead">
                Mở rộng ra không gian biển sau sáp nhập cùng 19 dấu ấn văn hóa – xã hội: Nhãn lồng (Tân Hưng), Bún thang lươn (Phố Hiến),
                Gà Đông Tảo (Hoàn Long), Tương Bần (Mỹ Hào), Bánh cáy (Đông Hưng), Canh cá (Quỳnh Phụ),
                Chạm bạc Đồng Xâm (Trà Giang) và Dệt đũi Nam Cao (Lê Lợi).
              </RevealBlock>
              {onOpenCulture && (
                <RevealBlock as="div" delay={300} className="lp-culture-cta">
                  <button type="button" className="lp-btn-outline" onClick={onOpenCulture}>
                    <Icon name="landmark" />
                    <span>Khám phá Văn hóa – Xã hội</span>
                    <Icon name="arrowRight" />
                  </button>
                </RevealBlock>
              )}
            </div>

            <RevealBlock as="figure" delay={100} className="lp-zigzag-media">
              <div className="lp-zigzag-frame">
                <img
                  src="/culture/con-vanh.jpg"
                  alt="Khu du lịch sinh thái biển Cồn Vành, Hưng Yên"
                  loading="lazy"
                />
                <figcaption className="lp-zigzag-caption">
                  <strong>FIG. 04</strong>
                  <span>Biển sinh thái Cồn Vành · Không gian biển mới sau sáp nhập</span>
                </figcaption>
              </div>
            </RevealBlock>
          </div>
        </div>
      </section>

      {/* SECTION 05: NỀN TẢNG MARKET RESEARCH */}
      <section className="lp-section" id="chuc-nang">
        <div className="lp-shell">
          <div className="lp-features-head">
            <p className="lp-section-index">05 / NỀN TẢNG PHÂN TÍCH THỊ TRƯỜNG</p>
            <RevealPhrase
              as="h2"
              stepDelay={80}
              className="lp-section-title"
              lines={[
                { text: 'Bốn công cụ cốt lõi.' },
                { text: 'Trực quan hóa, tra cứu' },
                { text: 'và hỗ trợ ra quyết định.', accent: true },
              ]}
            />
            <RevealBlock as="p" delay={240} className="lp-section-lead narrow">
              Mỗi thẻ bên dưới mở thẳng vào tab chức năng tương ứng trên bản đồ WeMap.
            </RevealBlock>
          </div>

          <div className="lp-feature-grid">
            {featureCards.map((card, idx) => (
              <RevealBlock as="div" key={card.tab} delay={idx * 65} className="lp-feature-wrap">
                <button
                  type="button"
                  className="lp-feature-card"
                  onClick={() => onOpenMap(card.tab)}
                >
                  <div className="lp-feature-top">
                    <span className="lp-feature-idx">{card.index}</span>
                    <span className="lp-feature-icon"><Icon name={card.icon} /></span>
                  </div>
                  <h3>{card.title}</h3>
                  <p>{card.desc}</p>
                  <div className="lp-feature-foot">
                    <span>{card.meta}</span>
                    <span className="lp-feature-go">
                      Mở ngay <Icon name="arrowRight" />
                    </span>
                  </div>
                </button>
              </RevealBlock>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 05: CLOSING CTA */}
      <section className="lp-cta-finale">
        <div className="lp-shell lp-cta-inner">
          <p className="lp-section-index dark">KHỞI ĐẦU PHÂN TÍCH</p>
          <RevealPhrase
            as="h2"
            stepDelay={85}
            className="lp-cta-title"
            lines={[
              { text: 'Sẵn sàng khảo sát' },
              { text: `${fmt(wardsCount)} xã, phường` },
              { text: 'tỉnh Hưng Yên?', accent: true },
            ]}
          />
          <RevealBlock as="div" delay={260} className="lp-hero-actions center">
            <button
              type="button"
              className="lp-btn-primary lg"
              onClick={() => onOpenMap('map')}
            >
              <Icon name="map" />
              <span>Mở bản đồ</span>
              <Icon name="arrowRight" />
            </button>
            <button
              type="button"
              className="lp-btn-ghost-dark"
              onClick={onOpenDocs}
            >
              <Icon name="bookOpen" />
              <span>Đọc tài liệu Docs</span>
            </button>
          </RevealBlock>
        </div>

        <footer className="lp-footer">
          <div className="lp-shell lp-footer-row">
            <strong>Hưng Yên như thế mới là Hưng Yên · Market Research</strong>
            <span>
              Nguồn: NQ 202/2025/QH15 · NQ 1666/NQ-UBTVQH15 · Cổng TTĐT tỉnh Hưng Yên (TĐTKT 2026) · OpenStreetMap (ODbL 1.0) · WeMap SDK
            </span>
          </div>
        </footer>
      </section>
    </div>
  )
}
