import { useState } from 'react'
import Icon from './Icon.jsx'
import { downloadCsv } from '../map/analysis.js'

const fmt = (n) => new Intl.NumberFormat('vi-VN').format(n)
const fmtPop = (n) => (n >= 1000 ? `${(n / 1000).toFixed(1).replace('.', ',')}k` : fmt(n))
const fmtKm = (km) => (km < 1 ? `${Math.round(km * 1000)}m` : `${km} km`)

const PRESET_SHORT = [
  ['retail', 'Bán lẻ'],
  ['industrial', 'Sản xuất'],
  ['service', 'Dịch vụ'],
]

const RADIUS_OPTIONS = [0.5, 1, 3, 5, 10]

export default function DecisionPanel({
  wardsGeo,
  expanded,
  subTab,
  setSubTab,
  opportunityPreset,
  setOpportunityPreset,
  opportunityData,
  metric,
  setMetric,
  compareWardCodes,
  onToggleCompareWard,
  onSelectWard,
  pickMode,
  onTogglePickMode,
  radiusKm,
  setRadiusKm,
  radiusAnalysis,
  onClearRadius,
  onOpenMarket,
}) {
  const [showAll, setShowAll] = useState(false)

  if (!wardsGeo) {
    return <p className="status-msg" role="status">Đang tải dữ liệu phân tích…</p>
  }

  const limit = expanded ? 10 : showAll ? 10 : 5
  const ranked = (opportunityData?.rows ?? []).slice(0, limit)
  const byCode = new Map((opportunityData?.rows ?? []).map((w) => [w.ward_code, w]))
  const compared = compareWardCodes.map((code) => byCode.get(code)).filter(Boolean)
  const addableWards = (opportunityData?.rows ?? [])
    .filter((w) => !compareWardCodes.includes(w.ward_code))
    .sort((a, b) => a.name.localeCompare(b.name, 'vi'))
  const isOpportunityColored = metric === 'opportunity'

  return (
    <div className={`decision-panel ${expanded ? 'expanded' : ''}`}>
      <div className="sub-tabs" role="tablist" aria-label="Công cụ hỗ trợ quyết định">
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'rank'}
          className={subTab === 'rank' ? 'active' : ''}
          onClick={() => setSubTab('rank')}
        >
          Xếp hạng
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'radius'}
          className={subTab === 'radius' ? 'active' : ''}
          onClick={() => setSubTab('radius')}
        >
          Bán kính
          {radiusAnalysis && <span className="mini-dot" aria-hidden="true" />}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'compare'}
          className={subTab === 'compare' ? 'active' : ''}
          onClick={() => setSubTab('compare')}
        >
          So sánh
          {compareWardCodes.length > 0 && (
            <span className="count-badge">{compareWardCodes.length}</span>
          )}
        </button>
      </div>

      {/* SUB-TAB 1: XẾP HẠNG */}
      {subTab === 'rank' && (
        <div className="dp-pane">
          <div className="rank-controls-wrap">
            <div className="pill-row cols-3" role="group" aria-label="Kịch bản chấm điểm">
              {PRESET_SHORT.map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={`pill ${opportunityPreset === id ? 'active' : ''}`}
                  aria-pressed={opportunityPreset === id}
                  onClick={() => setOpportunityPreset(id)}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="rank-toolbar">
              <button
                type="button"
                className={`color-toggle-btn inline ${isOpportunityColored ? 'active' : ''}`}
                aria-pressed={isOpportunityColored}
                onClick={() => setMetric(isOpportunityColored ? 'density' : 'opportunity')}
              >
                <span className="dot-swatch" />
                {isOpportunityColored ? 'Đang tô điểm cơ hội' : 'Tô màu điểm cơ hội'}
              </button>
              {!expanded && (
                <button type="button" className="pill xs" onClick={() => setShowAll((v) => !v)}>
                  {showAll ? 'Top 5' : 'Top 10'}
                </button>
              )}
            </div>
          </div>

          <div className={`rank-list ${expanded ? 'cols-2' : ''}`} role="list">
            {ranked.map((w, idx) => {
              const inCompare = compareWardCodes.includes(w.ward_code)
              return (
                <div className="rank-card" key={w.ward_code} role="listitem">
                  <button
                    type="button"
                    className="rank-main"
                    onClick={() => onSelectWard(w.ward_code)}
                  >
                    <span className="rank-num">#{idx + 1}</span>
                    <div className="rank-body">
                      <div className="rank-top">
                        <strong>{w.name}</strong>
                        <span className="score-pill">{w.score}</span>
                      </div>
                      <small>
                        {fmtPop(w.population)} dân · {w.companyCount} DN · {w.schoolCount} trường
                        {w.higherEdCount > 0 ? ` (${w.higherEdCount} ĐH/CĐ)` : ''}
                      </small>
                      <div className="score-bar"><i style={{ width: `${w.score}%` }} /></div>
                    </div>
                  </button>
                  <button
                    type="button"
                    className={`mini-compare-btn ${inCompare ? 'active' : ''}`}
                    aria-label={inCompare ? `Bỏ so sánh ${w.name}` : `So sánh ${w.name}`}
                    title={inCompare ? 'Đang so sánh' : 'Thêm vào so sánh'}
                    disabled={!inCompare && compareWardCodes.length >= 3}
                    onClick={() => onToggleCompareWard(w.ward_code)}
                  >
                    {inCompare ? '✓' : '+'}
                  </button>
                </div>
              )
            })}
          </div>
          {onOpenMarket && (
            <button type="button" className="btn-soft panel-market-link" onClick={() => onOpenMarket('screening')}>
              <span>Sàng lọc 104 xã &amp; cạnh tranh ngành →</span>
            </button>
          )}
        </div>
      )}

      {/* SUB-TAB 2: BÁN KÍNH */}
      {subTab === 'radius' && (
        <div className="dp-pane">
          <button
            type="button"
            className={`pick-btn ${pickMode ? 'active' : ''}`}
            aria-pressed={pickMode}
            onClick={onTogglePickMode}
          >
            <Icon name="target" />
            {pickMode ? 'Đang chọn… (Hủy)' : 'Chọn điểm trên bản đồ'}
          </button>

          <div className="pill-row radius-pills cols-5" role="group" aria-label="Bán kính phân tích">
            {RADIUS_OPTIONS.map((km) => (
              <button
                key={km}
                type="button"
                className={`pill ${radiusKm === km ? 'active' : ''}`}
                aria-pressed={radiusKm === km}
                onClick={() => setRadiusKm(km)}
              >
                {fmtKm(km)}
              </button>
            ))}
          </div>

          {!radiusAnalysis ? (
            <div className="empty-box">
              Bấm bản đồ hoặc nút <strong>Phân tích bán kính</strong> trong popup.
            </div>
          ) : (
            <div className="radius-result">
              <div className="kpi-grid-2x2">
                <div className="kpi-mini">
                  <span>Dân ước tính</span>
                  <strong>{fmtPop(radiusAnalysis.estimatedPopulation ?? 0)}</strong>
                </div>
                <div className="kpi-mini">
                  <span>DN</span>
                  <strong>{fmt(radiusAnalysis.companiesCount)}</strong>
                </div>
                <div className="kpi-mini">
                  <span>PoI</span>
                  <strong>{fmt(radiusAnalysis.poisCount)}</strong>
                </div>
                <div className="kpi-mini">
                  <span>Trường</span>
                  <strong>{fmt(radiusAnalysis.schoolsCount ?? 0)}</strong>
                </div>
              </div>
              <small className="macro-footnote">Dân ước tính nội suy theo tỷ lệ diện tích vùng giao cắt.</small>
              <div className="chip-block">
                <small>Nhân lực & khu vực</small>
                <div className="chip-list">
                  <span className="chip">{radiusAnalysis.nearbyWards.length} xã</span>
                  {(radiusAnalysis.higherEdCount ?? 0) > 0 && (
                    <span className="chip accent">{radiusAnalysis.higherEdCount} ĐH/CĐ</span>
                  )}
                  {radiusAnalysis.poisByCategory.slice(0, 4).map((item) => (
                    <span className="chip" key={item.category}>{item.label}: {fmt(item.count)}</span>
                  ))}
                </div>
              </div>
              {radiusAnalysis.companiesBySector.length > 0 && (
                <div className="chip-block">
                  <small>Ngành DN (đa lĩnh vực)</small>
                  <div className="chip-list">
                    {radiusAnalysis.companiesBySector.slice(0, 4).map((item) => (
                      <span className="chip sector" key={item.label}>{item.label}: {fmt(item.count)}</span>
                    ))}
                  </div>
                </div>
              )}
              <button type="button" className="reset subtle" onClick={onClearRadius}>
                <Icon name="close" />Xóa vòng chọn
              </button>
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 3: SO SÁNH */}
      {subTab === 'compare' && (
        <div className="dp-pane">
          <select
            id="compare-ward-select"
            name="compare-ward"
            aria-label="Thêm xã/phường để so sánh"
            value=""
            disabled={compareWardCodes.length >= 3}
            onChange={(e) => {
              if (e.target.value) onToggleCompareWard(e.target.value)
            }}
          >
            <option value="">
              {compareWardCodes.length >= 3 ? 'Đã đủ 3 địa bàn' : '+ Thêm xã để so sánh…'}
            </option>
            {addableWards.map((w) => (
              <option key={w.ward_code} value={w.ward_code}>{w.name}</option>
            ))}
          </select>

          {compared.length === 0 ? (
            <div className="empty-box">Chọn tối đa 3 xã để đối chiếu nhanh.</div>
          ) : (
            <>
              <div className="chip-list compare-chips">
                {compared.map((w) => (
                  <button
                    key={w.ward_code}
                    type="button"
                    className="chip removable"
                    onClick={() => onToggleCompareWard(w.ward_code)}
                  >
                    {w.name.replace(/^(Phường|Xã)\s+/, '')} <span>×</span>
                  </button>
                ))}
              </div>
              <div className="compare-table-wrap">
                <table className="compare-table">
                  <thead>
                    <tr>
                      <th>Chỉ tiêu</th>
                      {compared.map((w) => (
                        <th key={w.ward_code}>
                          <button type="button" className="th-link" onClick={() => onSelectWard(w.ward_code)}>
                            {w.name.replace(/^(Phường|Xã)\s+/, '')}
                          </button>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>Dân số</td>
                      {compared.map((w) => <td key={w.ward_code}>{fmt(w.population)}</td>)}
                    </tr>
                    <tr>
                      <td>Mật độ</td>
                      {compared.map((w) => <td key={w.ward_code}>{fmt(Math.round(w.density))}/km²</td>)}
                    </tr>
                    <tr>
                      <td>DN</td>
                      {compared.map((w) => <td key={w.ward_code}>{fmt(w.companyCount)}</td>)}
                    </tr>
                    <tr>
                      <td>PoI</td>
                      {compared.map((w) => <td key={w.ward_code}>{fmt(w.poiCount)}</td>)}
                    </tr>
                    <tr>
                      <td>Trường</td>
                      {compared.map((w) => (
                        <td key={w.ward_code}>
                          {fmt(w.schoolCount ?? 0)}
                          {(w.higherEdCount ?? 0) > 0 ? ` (${w.higherEdCount} ĐH)` : ''}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td>Trục chính</td>
                      {compared.map((w) => (
                        <td key={w.ward_code}>
                          {(w.roadMainKm ?? 0).toFixed(1).replace('.', ',')} km ({(w.roadMainRatio ?? 0).toFixed(0)}%)
                        </td>
                      ))}
                    </tr>
                    <tr className="score-row">
                      <td>Điểm</td>
                      {compared.map((w) => <td key={w.ward_code}><strong>{w.score}/100</strong></td>)}
                    </tr>
                  </tbody>
                </table>
              </div>
              <div className="compare-mini-actions">
                <button
                  type="button"
                  className="btn-soft"
                  onClick={() =>
                    downloadCsv(
                      `hung-yen-so-sanh-${opportunityPreset}.csv`,
                      ['Chi tieu', ...compared.map((w) => w.name)],
                      [
                        ['Dan so', ...compared.map((w) => w.population)],
                        ['Mat do (/km2)', ...compared.map((w) => Math.round(w.density))],
                        ['DN mau', ...compared.map((w) => w.companyCount)],
                        ['PoI', ...compared.map((w) => w.poiCount)],
                        ['Truong hoc', ...compared.map((w) => w.schoolCount ?? 0)],
                        ['Duong truc chinh (km)', ...compared.map((w) => w.roadMainKm ?? 0)],
                        ['Ty le truc chinh (%)', ...compared.map((w) => w.roadMainRatio ?? 0)],
                        ['Diem co hoi (/100)', ...compared.map((w) => w.score)],
                      ]
                    )
                  }
                >
                  <Icon name="download" />
                  <span>Xuất CSV</span>
                </button>
                {onOpenMarket && (
                  <button type="button" className="btn-soft" onClick={() => onOpenMarket('compare')}>
                    <span>Mở rộng →</span>
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
