import { useState } from 'react'
import Icon from './Icon.jsx'

const fmt = (n) => new Intl.NumberFormat('vi-VN').format(n)
const fmtPop = (n) => (n >= 1000 ? `${(n / 1000).toFixed(1).replace('.', ',')}k` : fmt(n))

const PRESET_SHORT = [
  ['retail', 'Bán lẻ'],
  ['industrial', 'Sản xuất'],
  ['service', 'Dịch vụ'],
]

const RADIUS_OPTIONS = [1, 3, 5, 10]

const AI_QUICK_PROMPTS = [
  'Nên mở cửa hàng bán lẻ / F&B ở đâu?',
  'Đề xuất đặt nhà xưởng sản xuất gần trường ĐH/CĐ có nhân lực',
  'Đánh giá vùng chọn hiện tại cho kinh doanh',
]

export default function DecisionPanel({
  wardsGeo,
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
  setPickMode,
  radiusKm,
  setRadiusKm,
  radiusAnalysis,
  onClearRadius,
  apiBase,
  selectedFeature,
  onExecuteAiAction,
}) {
  const [showAll, setShowAll] = useState(false)
  const [aiQuestion, setAiQuestion] = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const [aiError, setAiError] = useState('')
  const [aiResult, setAiResult] = useState(null)

  if (!wardsGeo) {
    return <p className="status-msg" role="status">Đang tải dữ liệu phân tích…</p>
  }

  const ranked = (opportunityData?.rows ?? []).slice(0, showAll ? 10 : 5)
  const byCode = new Map((opportunityData?.rows ?? []).map((w) => [w.ward_code, w]))
  const compared = compareWardCodes.map((code) => byCode.get(code)).filter(Boolean)
  const addableWards = (opportunityData?.rows ?? [])
    .filter((w) => !compareWardCodes.includes(w.ward_code))
    .sort((a, b) => a.name.localeCompare(b.name, 'vi'))
  const isOpportunityColored = metric === 'opportunity'

  async function askAi(questionText) {
    const q = (questionText ?? aiQuestion).trim()
    if (!q || aiLoading) return
    setAiQuestion(q)
    setAiLoading(true)
    setAiError('')
    try {
      const selectedWardCode =
        selectedFeature?.type === 'wards'
          ? String(selectedFeature.feature?.properties?.ward_code || '')
          : selectedFeature?.feature?.properties?.ward_code
            ? String(selectedFeature.feature.properties.ward_code)
            : null
      const res = await fetch(`${apiBase}/api/ai/advise`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q,
          context: {
            preset: opportunityPreset,
            compareWardCodes,
            selectedWardCode,
            radius: radiusAnalysis
              ? { lng: radiusAnalysis.center[0], lat: radiusAnalysis.center[1], radiusKm: radiusAnalysis.radiusKm }
              : null,
          },
        }),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      setAiResult(data)
    } catch {
      setAiError('Không gọi được API AI. Kiểm tra backend đang chạy.')
    } finally {
      setAiLoading(false)
    }
  }

  return (
    <div className="decision-panel">
      <div className="sub-tabs cols-4" role="tablist" aria-label="Công cụ hỗ trợ quyết định">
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
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'ai'}
          className={subTab === 'ai' ? 'active' : ''}
          onClick={() => setSubTab('ai')}
        >
          AI
        </button>
      </div>

      {/* SUB-TAB 1: XẾP HẠNG */}
      {subTab === 'rank' && (
        <div className="dp-pane">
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
            <button
              type="button"
              className="pill xs"
              onClick={() => setShowAll((v) => !v)}
            >
              {showAll ? 'Top 5' : 'Top 10'}
            </button>
          </div>

          <div className="rank-list" role="list">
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
        </div>
      )}

      {/* SUB-TAB 2: BÁN KÍNH */}
      {subTab === 'radius' && (
        <div className="dp-pane">
          <button
            type="button"
            className={`pick-btn ${pickMode ? 'active' : ''}`}
            aria-pressed={pickMode}
            onClick={() => setPickMode((v) => !v)}
          >
            <Icon name="target" />
            {pickMode ? 'Đang chọn… (Hủy)' : 'Chọn điểm trên bản đồ'}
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
            <div className="empty-box">
              Bấm bản đồ hoặc nút <strong>Phân tích bán kính</strong> trong popup.
            </div>
          ) : (
            <div className="radius-result">
              <div className="kpi-row-3">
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
              <div className="chip-block">
                <small>Nhân lực & khu vực</small>
                <div className="chip-list">
                  <span className="chip">{radiusAnalysis.nearbyWards.length} xã</span>
                  {(radiusAnalysis.higherEdCount ?? 0) > 0 && (
                    <span className="chip accent">{radiusAnalysis.higherEdCount} ĐH/CĐ</span>
                  )}
                  {radiusAnalysis.poisByCategory.slice(0, 3).map((item) => (
                    <span className="chip" key={item.category}>{item.label}: {fmt(item.count)}</span>
                  ))}
                </div>
              </div>
              {radiusAnalysis.companiesBySector.length > 0 && (
                <div className="chip-block">
                  <small>Ngành DN (đa lĩnh vực)</small>
                  <div className="chip-list">
                    {radiusAnalysis.companiesBySector.slice(0, 3).map((item) => (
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
                    <tr className="score-row">
                      <td>Điểm</td>
                      {compared.map((w) => <td key={w.ward_code}><strong>{w.score}/100</strong></td>)}
                    </tr>
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* SUB-TAB 4: AI GỢI Ý */}
      {subTab === 'ai' && (
        <div className="dp-pane">
          <div className="pill-row ai-prompts">
            <button type="button" className="pill xs" onClick={() => askAi(AI_QUICK_PROMPTS[0])}>
              Bán lẻ / F&B
            </button>
            <button type="button" className="pill xs" onClick={() => askAi(AI_QUICK_PROMPTS[1])}>
              Nhà xưởng & nhân lực
            </button>
            <button type="button" className="pill xs" onClick={() => askAi(AI_QUICK_PROMPTS[2])}>
              Vùng chọn
            </button>
          </div>

          <form
            className="ai-form"
            onSubmit={(e) => {
              e.preventDefault()
              askAi(aiQuestion)
            }}
          >
            <input
              id="ai-question-input"
              name="ai-question"
              type="text"
              placeholder="Hỏi AI về điểm đặt, ngành, nhân lực…"
              value={aiQuestion}
              onChange={(e) => setAiQuestion(e.target.value)}
            />
            <button type="submit" disabled={aiLoading || !aiQuestion.trim()}>
              {aiLoading ? '…' : 'Hỏi'}
            </button>
          </form>

          {aiError && <p className="status-msg" role="alert">{aiError}</p>}

          {!aiResult && !aiLoading && !aiError && (
            <div className="empty-box">
              Bấm 1 gợi ý nhanh hoặc hỏi câu ngắn. AI phân tích trên <strong>dân số, DN đa ngành & trường học thật</strong>.
            </div>
          )}

          {aiResult && (
            <div className="ai-card">
              <div className="ai-head">
                <span className="ai-badge">
                  {aiResult.mode === 'gemini_grounded' ? 'Gemini · Grounded' : 'AI · Dữ liệu Hưng Yên'}
                </span>
                <small>{fmt(aiResult.meta?.sampleCompanies ?? 0)} DN mẫu</small>
              </div>
              <p className="ai-summary">{aiResult.summary}</p>

              <div className="ai-recs">
                {(aiResult.recommendations ?? []).map((r, i) => (
                  <button
                    key={r.ward_code}
                    type="button"
                    className="ai-rec"
                    onClick={() => onSelectWard(r.ward_code)}
                  >
                    <div className="rank-top">
                      <strong>#{i + 1} {r.name}</strong>
                      <span className="score-pill">{r.score}</span>
                    </div>
                    <small>{r.reason}</small>
                  </button>
                ))}
              </div>

              {aiResult.actions?.length > 0 && (
                <div className="ai-actions">
                  {aiResult.actions.map((act) => (
                    <button
                      key={act.type + act.label}
                      type="button"
                      className="pill xs active-soft"
                      onClick={() => onExecuteAiAction?.(act)}
                    >
                      {act.label}
                    </button>
                  ))}
                </div>
              )}

              {aiResult.risks?.length > 0 && (
                <details className="table-toggle">
                  <summary>Lưu ý & rủi ro</summary>
                  <ul className="doc-list note">
                    {aiResult.risks.map((t, i) => <li key={i}>{t}</li>)}
                  </ul>
                </details>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
