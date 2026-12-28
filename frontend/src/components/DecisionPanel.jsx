import Icon from './Icon.jsx'
import { OPPORTUNITY_PRESETS } from '../map/analysis.js'

const fmt = (n) => new Intl.NumberFormat('vi-VN').format(n)
const fmtPop = (n) => (n >= 1000 ? `${(n / 1000).toFixed(1).replace('.', ',')}k` : fmt(n))

const RADIUS_OPTIONS = [1, 3, 5, 10]

export default function DecisionPanel({
  wardsGeo,
  opportunityPreset,
  setOpportunityPreset,
  opportunityData,
  metric,
  setMetric,
  compareWardCodes,
  onToggleCompareWard,
  onSelectWard,
  pickMode,
  setPickMode,
  radiusKm,
  setRadiusKm,
  radiusAnalysis,
  onClearRadius,
}) {
  const top10 = opportunityData?.rows?.slice(0, 10) ?? []
  const byCode = new Map((opportunityData?.rows ?? []).map((w) => [w.ward_code, w]))
  const compared = compareWardCodes.map((code) => byCode.get(code)).filter(Boolean)
  const addableWards = (opportunityData?.rows ?? [])
    .filter((w) => !compareWardCodes.includes(w.ward_code))
    .sort((a, b) => a.name.localeCompare(b.name, 'vi'))
  const presetInfo = OPPORTUNITY_PRESETS[opportunityPreset] ?? OPPORTUNITY_PRESETS.retail
  const isOpportunityColored = metric === 'opportunity'

  if (!wardsGeo) {
    return <p role="status">Đang tải dữ liệu phân tích…</p>
  }

  return (
    <div className="decision-panel">
      {/* 1. Xếp hạng cơ hội */}
      <section className="dp-section">
        <div className="dp-title-row">
          <h3><Icon name="compass" />Xếp hạng cơ hội</h3>
          <small>{opportunityData?.rows?.length ?? 0} xã/phường</small>
        </div>

        <div className="pill-row" role="group" aria-label="Kịch bản chấm điểm">
          {Object.values(OPPORTUNITY_PRESETS).map((preset) => (
            <button
              key={preset.id}
              type="button"
              className={`pill ${opportunityPreset === preset.id ? 'active' : ''}`}
              aria-pressed={opportunityPreset === preset.id}
              onClick={() => setOpportunityPreset(preset.id)}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <p className="hint-line">{presetInfo.shortDesc}</p>

        <button
          type="button"
          className={`color-toggle-btn ${isOpportunityColored ? 'active' : ''}`}
          aria-pressed={isOpportunityColored}
          onClick={() => setMetric(isOpportunityColored ? 'density' : 'opportunity')}
        >
          <span className="dot-swatch" />
          {isOpportunityColored ? 'Đang tô màu điểm cơ hội' : 'Tô màu điểm cơ hội'}
        </button>

        <div className="rank-list" role="list">
          {top10.map((w, idx) => {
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
                      <span className="score-pill">{w.score}/100</span>
                    </div>
                    <small>{fmtPop(w.population)} dân · {w.companyCount} DN · {w.poiCount} PoI</small>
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
      </section>

      {/* 2. Phân tích bán kính */}
      <section className="dp-section">
        <div className="dp-title-row">
          <h3><Icon name="target" />Phân tích bán kính</h3>
        </div>

        <button
          type="button"
          className={`pick-btn ${pickMode ? 'active' : ''}`}
          aria-pressed={pickMode}
          onClick={() => setPickMode((v) => !v)}
        >
          <Icon name="target" />
          {pickMode ? 'Đang chọn điểm trên bản đồ… (Hủy)' : 'Chọn điểm trên bản đồ'}
        </button>

        <div className="pill-row radius-pills" role="group" aria-label="Bán kính phân tích">
          {RADIUS_OPTIONS.map((km) => (
            <button
              key={km}
              type="button"
              className={`pill ${radiusKm === km ? 'active' : ''}`}
              aria-pressed={radiusKm === km}
              onClick={() => setRadiusKm(km)}
            >
              {km} km
            </button>
          ))}
        </div>

        {!radiusAnalysis ? (
          <p className="hint-line">Bấm bản đồ hoặc chọn từ popup để phân tích vùng bán kính.</p>
        ) : (
          <div className="radius-result">
            <div className="kpi-row-3">
              <div className="kpi-mini">
                <span>Doanh nghiệp</span>
                <strong>{fmt(radiusAnalysis.companiesCount)}</strong>
              </div>
              <div className="kpi-mini">
                <span>Điểm PoI</span>
                <strong>{fmt(radiusAnalysis.poisCount)}</strong>
              </div>
              <div className="kpi-mini">
                <span>Xã lân cận</span>
                <strong>{fmt(radiusAnalysis.nearbyWards.length)}</strong>
              </div>
            </div>
            {radiusAnalysis.poisByCategory.length > 0 && (
              <div className="chip-block">
                <small>PoI nổi bật</small>
                <div className="chip-list">
                  {radiusAnalysis.poisByCategory.slice(0, 5).map((item) => (
                    <span className="chip" key={item.category}>{item.label}: {fmt(item.count)}</span>
                  ))}
                </div>
              </div>
            )}
            {radiusAnalysis.companiesBySector.length > 0 && (
              <div className="chip-block">
                <small>Ngành DN</small>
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
      </section>

      {/* 3. So sánh địa bàn */}
      <section className="dp-section">
        <div className="dp-title-row">
          <h3><Icon name="compare" />So sánh địa bàn</h3>
          <small>{compared.length}/3</small>
        </div>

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

        {compared.length > 0 && (
          <>
            <div className="chip-list compare-chips">
              {compared.map((w) => (
                <button
                  key={w.ward_code}
                  type="button"
                  className="chip removable"
                  onClick={() => onToggleCompareWard(w.ward_code)}
                >
                  {w.name} <span>×</span>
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
                    <td>Diện tích</td>
                    {compared.map((w) => <td key={w.ward_code}>{w.area_km2.toFixed(1)} km²</td>)}
                  </tr>
                  <tr>
                    <td>Doanh nghiệp</td>
                    {compared.map((w) => <td key={w.ward_code}>{fmt(w.companyCount)}</td>)}
                  </tr>
                  <tr>
                    <td>Điểm PoI</td>
                    {compared.map((w) => <td key={w.ward_code}>{fmt(w.poiCount)}</td>)}
                  </tr>
                  <tr className="score-row">
                    <td>Điểm cơ hội</td>
                    {compared.map((w) => <td key={w.ward_code}><strong>{w.score}/100</strong></td>)}
                  </tr>
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  )
}
