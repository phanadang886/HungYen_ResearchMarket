import { useMemo, useState } from 'react'
import Icon from './Icon.jsx'
import { SummaryKpis, TopPopulationChart, CompanySectorChart, PoiCategoryChart } from './Charts.jsx'
import {
  OPPORTUNITY_PRESETS,
  computeSectorMetrics,
  downloadCsv,
  normalizeVi,
} from '../map/analysis.js'

const fmt = (n) => new Intl.NumberFormat('vi-VN').format(n)
const fmtDec = (n, d = 1) =>
  Number.isFinite(n) ? n.toFixed(d).replace('.', ',') : '0'

const PRESET_TABS = [
  ['retail', 'Bán lẻ & F&B'],
  ['industrial', 'Sản xuất & KCN'],
  ['service', 'Dịch vụ & YT/GD'],
]

const SUB_TABS = [
  ['screening', 'Sàng lọc & Cạnh tranh'],
  ['compare', 'So sánh A / B / C'],
  ['charts', 'Biểu đồ tổng quan'],
]

const SORT_COLS = [
  ['score', 'Điểm', 'desc'],
  ['population', 'Dân số', 'desc'],
  ['density', 'Mật độ', 'desc'],
  ['sectorCount', 'DN ngành', 'desc'],
  ['densityPer10k', 'DN/10k dân', 'asc'],
  ['poiCount', 'PoI', 'desc'],
  ['roadMainKm', 'Trục chính', 'desc'],
]

export default function MarketPanel({
  geoData,
  loading,
  subTab,
  setSubTab,
  opportunityPreset,
  setOpportunityPreset,
  opportunityData,
  sectorOptions,
  compareWardCodes,
  onToggleCompareWard,
  onSetCompareWards,
  onLocateWard,
  onOpenMapWithFilter,
  onSelectSectorChart,
  onSelectCategoryChart,
}) {
  const [selectedSector, setSelectedSector] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState('score')
  const [sortDir, setSortDir] = useState('desc')
  const [showAllRows, setShowAllRows] = useState(false)

  const sectorStats = useMemo(
    () => computeSectorMetrics(opportunityData?.rows ?? [], selectedSector),
    [opportunityData?.rows, selectedSector]
  )

  const byCode = useMemo(
    () => new Map(sectorStats.rows.map((w) => [String(w.ward_code), w])),
    [sectorStats.rows]
  )

  const filteredRows = useMemo(() => {
    const qNorm = normalizeVi(searchQuery)
    const base = qNorm
      ? sectorStats.rows.filter(
          (w) => normalizeVi(w.name).includes(qNorm) || normalizeVi(w.ward_code).includes(qNorm)
        )
      : sectorStats.rows
    const sorted = [...base].sort((a, b) => {
      const av = a[sortBy] ?? 0
      const bv = b[sortBy] ?? 0
      if (av === bv) return (b.population ?? 0) - (a.population ?? 0)
      return sortDir === 'asc' ? av - bv : bv - av
    })
    return sorted
  }, [sectorStats.rows, searchQuery, sortBy, sortDir])

  const displayRows = showAllRows || searchQuery.trim() ? filteredRows : filteredRows.slice(0, 20)

  const compared = useMemo(
    () => compareWardCodes.map((code) => byCode.get(String(code))).filter(Boolean),
    [compareWardCodes, byCode]
  )

  const addableWards = useMemo(
    () =>
      sectorStats.rows
        .filter((w) => !compareWardCodes.includes(String(w.ward_code)))
        .sort((a, b) => a.name.localeCompare(b.name, 'vi')),
    [sectorStats.rows, compareWardCodes]
  )

  const totalSampleCompanies = geoData?.companies?.features?.length ?? 0
  const presetLabel = OPPORTUNITY_PRESETS[opportunityPreset]?.label || 'Bán lẻ & F&B'
  const sectorLabel = selectedSector || 'Tất cả ngành'

  function handleSort(colKey) {
    if (sortBy === colKey) {
      setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))
    } else {
      const meta = SORT_COLS.find(([k]) => k === colKey)
      setSortBy(colKey)
      setSortDir(meta?.[2] || 'desc')
    }
  }

  function handleExportScreeningCsv() {
    const headers = [
      'Hang',
      'Ma xa',
      'Xa / Phuong',
      'Dan so (2025)',
      'Dien tich (km2)',
      'Mat do (nguoi/km2)',
      'Tong DN mau',
      `DN nganh (${sectorLabel})`,
      'DN / 10.000 dan',
      'Muc do bao hoa',
      'Tong PoI',
      'Truong hoc',
      'DH / CD / Nghe',
      'Duong truc chinh (km)',
      'Duong ngo (km)',
      'Ty le truc chinh (%)',
      'Diem Cau dan cu',
      'Diem Ha tang',
      'Diem Du dia',
      'Diem Nhan luc',
      'Diem co hoi (0-100)',
    ]
    const rows = filteredRows.map((w) => [
      w.rank,
      w.ward_code,
      w.name,
      w.population,
      w.area_km2,
      Math.round(w.density),
      w.companyCount,
      w.sectorCount,
      w.densityPer10k,
      w.saturationLabel,
      w.poiCount,
      w.schoolCount,
      w.higherEdCount,
      w.roadMainKm,
      w.roadAlleyKm,
      w.roadMainRatio,
      w.breakdown?.demand ?? 0,
      w.breakdown?.infra ?? 0,
      w.breakdown?.headroom ?? 0,
      w.breakdown?.talent ?? 0,
      w.score,
    ])
    const slug = selectedSector ? normalizeVi(selectedSector).replace(/\s+/g, '-') : 'tat-ca'
    downloadCsv(`hung-yen-sang-loc-${opportunityPreset}-${slug}.csv`, headers, rows)
  }

  function handleExportCompareCsv() {
    if (!compared.length) return
    const headers = ['Chi tieu', ...compared.map((w) => w.name)]
    const rows = [
      ['Ma don vi', ...compared.map((w) => w.ward_code)],
      ['Hang co hoi (/104)', ...compared.map((w) => w.rank)],
      ['Diem co hoi (/100)', ...compared.map((w) => w.score)],
      ['Dan so (2025)', ...compared.map((w) => w.population)],
      ['Dien tich (km2)', ...compared.map((w) => w.area_km2)],
      ['Mat do (nguoi/km2)', ...compared.map((w) => Math.round(w.density))],
      ['Tong DN mau', ...compared.map((w) => w.companyCount)],
      [`DN nganh (${sectorLabel})`, ...compared.map((w) => w.sectorCount)],
      ['DN / 10.000 dan', ...compared.map((w) => w.densityPer10k)],
      ['Bao hoa canh tranh', ...compared.map((w) => w.saturationLabel)],
      ['Tien ich PoI', ...compared.map((w) => w.poiCount)],
      ['Truong hoc', ...compared.map((w) => w.schoolCount)],
      ['DH / CD / Nghe', ...compared.map((w) => w.higherEdCount)],
      ['Duong truc chinh (km)', ...compared.map((w) => w.roadMainKm)],
      ['Duong ngo / dan sinh (km)', ...compared.map((w) => w.roadAlleyKm)],
      ['Ty le truc chinh (%)', ...compared.map((w) => w.roadMainRatio)],
      ['Tru Cau dan cu (/100)', ...compared.map((w) => w.breakdown?.demand ?? 0)],
      ['Tru Ha tang (/100)', ...compared.map((w) => w.breakdown?.infra ?? 0)],
      ['Tru Du dia (/100)', ...compared.map((w) => w.breakdown?.headroom ?? 0)],
      ['Tru Nhan luc (/100)', ...compared.map((w) => w.breakdown?.talent ?? 0)],
    ]
    downloadCsv(`hung-yen-so-sanh-${opportunityPreset}.csv`, headers, rows)
  }

  function handleLoadTop3() {
    const top3 = sectorStats.rows.slice(0, 3).map((w) => String(w.ward_code))
    if (top3.length) onSetCompareWards?.(top3)
  }

  function bestIdxFor(values, mode = 'max') {
    if (values.length < 2) return -1
    const nums = values.map((v) => (Number.isFinite(v) ? v : mode === 'max' ? -Infinity : Infinity))
    const target = mode === 'max' ? Math.max(...nums) : Math.min(...nums)
    if (nums.every((n) => n === target)) return -1
    return nums.indexOf(target)
  }

  const compareRows = compared.length
    ? [
        { label: 'Dân số (2025)', vals: compared.map((w) => w.population), fmt: (v) => fmt(v), mode: 'max' },
        { label: 'Mật độ dân số', vals: compared.map((w) => Math.round(w.density)), fmt: (v) => `${fmt(v)} /km²`, mode: 'max' },
        { label: 'Diện tích tự nhiên', vals: compared.map((w) => w.area_km2), fmt: (v) => `${fmtDec(v, 1)} km²`, mode: 'max' },
        { label: 'Tổng DN mẫu', vals: compared.map((w) => w.companyCount), fmt: (v) => fmt(v), mode: 'max' },
        { label: `DN · ${sectorLabel}`, vals: compared.map((w) => w.sectorCount), fmt: (v) => fmt(v), mode: 'min' },
        { label: 'Mật độ cạnh tranh', vals: compared.map((w) => w.densityPer10k), fmt: (v) => `${fmtDec(v, 2)} DN/10k dân`, mode: 'min' },
        { label: 'Tiện ích PoI', vals: compared.map((w) => w.poiCount), fmt: (v) => fmt(v), mode: 'max' },
        { label: 'Trường học (ĐH/CĐ)', vals: compared.map((w) => w.schoolCount), fmt: (v, w) => `${fmt(v)}${w.higherEdCount > 0 ? ` (${w.higherEdCount} ĐH/CĐ)` : ''}`, mode: 'max' },
        { label: 'Đường trục chính (OSM)', vals: compared.map((w) => w.roadMainKm), fmt: (v, w) => `${fmtDec(v, 1)} km (${fmtDec(w.roadMainRatio, 1)}%)`, mode: 'max' },
        { label: 'Đường ngõ / dân sinh', vals: compared.map((w) => w.roadAlleyKm), fmt: (v) => `${fmtDec(v, 1)} km`, mode: 'max' },
        { label: 'Trụ Cầu dân cư', vals: compared.map((w) => w.breakdown?.demand ?? 0), fmt: (v) => `${v}/100`, mode: 'max' },
        { label: 'Trụ Hạ tầng & PoI', vals: compared.map((w) => w.breakdown?.infra ?? 0), fmt: (v) => `${v}/100`, mode: 'max' },
        { label: 'Trụ Dư địa cạnh tranh', vals: compared.map((w) => w.breakdown?.headroom ?? 0), fmt: (v) => `${v}/100`, mode: 'max' },
        { label: 'Trụ Nguồn nhân lực', vals: compared.map((w) => w.breakdown?.talent ?? 0), fmt: (v) => `${v}/100`, mode: 'max' },
        { label: 'Điểm cơ hội & Hạng', vals: compared.map((w) => w.score), fmt: (v, w) => `${v}/100 · #${w.rank}/${sectorStats.rows.length}`, mode: 'max', highlight: true },
      ]
    : []

  return (
    <div className="market-page">
      <div className="market-shell">
        <header className="market-hero">
          <div>
            <p className="lp-section-index">PHÂN TÍCH THỊ TRƯỜNG · HƯNG YÊN {sectorStats.rows.length || 104} XÃ / PHƯỜNG</p>
            <h1>Sàng lọc địa bàn &amp; So sánh quyết định</h1>
            <p className="market-lead">
              Đánh giá dung lượng cầu, mức độ bão hòa đối thủ theo từng ngành và hạ tầng đường trục chính
              trên toàn tỉnh từ dữ liệu thật NQ 1666 &amp; OpenStreetMap. Bấm <strong>Vị trí</strong> trên bất kỳ dòng nào để mở bản đồ.
            </p>
          </div>
        </header>

        <div className="market-subtabs" role="tablist" aria-label="Phân mục nghiên cứu thị trường">
          {SUB_TABS.map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={subTab === id}
              className={`market-subtab-btn ${subTab === id ? 'active' : ''}`}
              onClick={() => setSubTab(id)}
            >
              <span>{label}</span>
              {id === 'compare' && compared.length > 0 && (
                <small className="count-badge">{compared.length}</small>
              )}
            </button>
          ))}
        </div>

        {loading && !geoData?.wards && (
          <div className="empty-box" role="status">Đang tải dữ liệu thị trường tỉnh Hưng Yên…</div>
        )}

        {geoData?.wards && subTab === 'screening' && (
          <section className="market-section" aria-label="Sàng lọc 104 xã phường và cạnh tranh ngành">
            <div className="market-toolbar">
              <div className="market-preset-group" role="group" aria-label="Kịch bản kinh doanh">
                {PRESET_TABS.map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    className={`market-preset-btn ${opportunityPreset === id ? 'active' : ''}`}
                    aria-pressed={opportunityPreset === id}
                    onClick={() => setOpportunityPreset(id)}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="market-controls-right">
                <select
                  id="market-sector-select"
                  name="market-sector"
                  aria-label="Lọc theo ngành cạnh tranh"
                  value={selectedSector}
                  onChange={(e) => setSelectedSector(e.target.value)}
                >
                  <option value="">Tất cả ngành ({fmt(totalSampleCompanies)} DN)</option>
                  {(sectorOptions || []).map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>

                <input
                  id="market-ward-search"
                  name="market-ward-search"
                  type="search"
                  aria-label="Tìm xã hoặc phường"
                  placeholder="Tìm xã / phường…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />

                <button type="button" className="btn-soft market-action-btn" onClick={handleExportScreeningCsv}>
                  <Icon name="download" />
                  <span>Xuất CSV</span>
                </button>

                <button
                  type="button"
                  className="lp-btn-primary sm market-map-btn"
                  onClick={() => onOpenMapWithFilter?.({ sector: selectedSector, colorOpportunity: true })}
                >
                  <Icon name="map" />
                  <span>Xem trên bản đồ</span>
                </button>
              </div>
            </div>

            <div className="market-kpi-strip">
              <div className="market-kpi-cell">
                <span>DN mục tiêu ({sectorLabel})</span>
                <strong className="tabular">{fmt(sectorStats.totalSectorCompanies)}</strong>
                <small>
                  {totalSampleCompanies > 0
                    ? `${fmtDec((sectorStats.totalSectorCompanies / totalSampleCompanies) * 100, 1)}% mẫu DN định vị`
                    : 'Mẫu dữ liệu'}
                </small>
              </div>

              <div className="market-kpi-cell">
                <span>Mật độ cạnh tranh TB</span>
                <strong className="tabular">{fmtDec(sectorStats.avgPer10k, 2)}</strong>
                <small>DN / 10.000 dân toàn tỉnh</small>
              </div>

              <button
                type="button"
                className="market-kpi-cell clickable"
                onClick={() => sectorStats.topOpportunityWard && onLocateWard?.(sectorStats.topOpportunityWard.ward_code)}
              >
                <span>Dẫn đầu cơ hội ({presetLabel})</span>
                <strong>{sectorStats.topOpportunityWard?.name || '–'}</strong>
                <small className="accent">
                  Điểm {sectorStats.topOpportunityWard?.score ?? 0}/100 · Xem vị trí →
                </small>
              </button>

              <button
                type="button"
                className="market-kpi-cell clickable"
                onClick={() => sectorStats.whiteSpaceWard && onLocateWard?.(sectorStats.whiteSpaceWard.ward_code)}
              >
                <span>Khoảng trống thị trường</span>
                <strong>{sectorStats.whiteSpaceWard?.name || '–'}</strong>
                <small className="green">
                  {fmtDec(sectorStats.whiteSpaceWard?.densityPer10k ?? 0, 2)} DN/10k dân · {fmt(sectorStats.whiteSpaceWard?.population ?? 0)} dân →
                </small>
              </button>
            </div>

            <div className="market-table-wrap">
              <table className="market-table">
                <thead>
                  <tr>
                    <th className="num">#</th>
                    <th>Xã / Phường</th>
                    <th className="num">
                      <button type="button" className={`sort-th ${sortBy === 'population' ? 'active' : ''}`} onClick={() => handleSort('population')}>
                        Dân số {sortBy === 'population' ? (sortDir === 'desc' ? '↓' : '↑') : ''}
                      </button>
                    </th>
                    <th className="num">
                      <button type="button" className={`sort-th ${sortBy === 'sectorCount' ? 'active' : ''}`} onClick={() => handleSort('sectorCount')}>
                        DN ngành {sortBy === 'sectorCount' ? (sortDir === 'desc' ? '↓' : '↑') : ''}
                      </button>
                    </th>
                    <th className="num">
                      <button type="button" className={`sort-th ${sortBy === 'densityPer10k' ? 'active' : ''}`} onClick={() => handleSort('densityPer10k')}>
                        Bão hòa (DN/10k) {sortBy === 'densityPer10k' ? (sortDir === 'desc' ? '↓' : '↑') : ''}
                      </button>
                    </th>
                    <th className="num">
                      <button type="button" className={`sort-th ${sortBy === 'poiCount' ? 'active' : ''}`} onClick={() => handleSort('poiCount')}>
                        PoI · Trường {sortBy === 'poiCount' ? (sortDir === 'desc' ? '↓' : '↑') : ''}
                      </button>
                    </th>
                    <th className="num">
                      <button type="button" className={`sort-th ${sortBy === 'roadMainKm' ? 'active' : ''}`} onClick={() => handleSort('roadMainKm')}>
                        Trục chính {sortBy === 'roadMainKm' ? (sortDir === 'desc' ? '↓' : '↑') : ''}
                      </button>
                    </th>
                    <th className="num" title="Cầu dân cư · Hạ tầng · Dư địa · Nhân lực">4 trụ (C/H/D/N)</th>
                    <th className="num">
                      <button type="button" className={`sort-th ${sortBy === 'score' ? 'active' : ''}`} onClick={() => handleSort('score')}>
                        Điểm {sortBy === 'score' ? (sortDir === 'desc' ? '↓' : '↑') : ''}
                      </button>
                    </th>
                    <th className="actions-col">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {displayRows.map((w) => {
                    const inCompare = compareWardCodes.includes(String(w.ward_code))
                    return (
                      <tr key={w.ward_code}>
                        <td className="num tabular muted-cell">{w.rank}</td>
                        <td>
                          <strong className="ward-cell-name">{w.name}</strong>
                          <small className="cell-sub">{fmt(Math.round(w.density))} người/km² · {fmtDec(w.area_km2, 1)} km²</small>
                        </td>
                        <td className="num tabular">{fmt(w.population)}</td>
                        <td className="num tabular">
                          <strong>{fmt(w.sectorCount)}</strong>
                          {selectedSector && <small className="cell-sub">/ {fmt(w.companyCount)} DN</small>}
                        </td>
                        <td className="num tabular">
                          <div>{fmtDec(w.densityPer10k, 2)}</div>
                          <span className={`sat-tag ${w.saturationKey}`}>{w.saturationLabel}</span>
                        </td>
                        <td className="num tabular">
                          <div>{fmt(w.poiCount)}</div>
                          <small className="cell-sub">
                            {w.schoolCount} trường{w.higherEdCount > 0 ? ` (${w.higherEdCount} ĐH)` : ''}
                          </small>
                        </td>
                        <td className="num tabular">
                          <div>{fmtDec(w.roadMainKm, 1)} km</div>
                          <small className="cell-sub">{fmtDec(w.roadMainRatio, 1)}% mạng</small>
                        </td>
                        <td className="num tabular">
                          <span className="pillar-mini">
                            {w.breakdown?.demand ?? 0} · {w.breakdown?.infra ?? 0} · {w.breakdown?.headroom ?? 0} · {w.breakdown?.talent ?? 0}
                          </span>
                        </td>
                        <td className="num tabular">
                          <span className="score-calm">{w.score}</span>
                        </td>
                        <td className="actions-col">
                          <div className="row-actions">
                            <button
                              type="button"
                              className={`mini-compare-btn ${inCompare ? 'active' : ''}`}
                              disabled={!inCompare && compareWardCodes.length >= 3}
                              title={inCompare ? 'Bỏ khỏi so sánh' : 'Thêm vào So sánh A/B/C'}
                              onClick={() => onToggleCompareWard?.(w.ward_code)}
                            >
                              {inCompare ? '✓' : '+'}
                            </button>
                            <button
                              type="button"
                              className="table-locate-btn"
                              onClick={() => onLocateWard?.(w.ward_code)}
                            >
                              Vị trí →
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                  {displayRows.length === 0 && (
                    <tr>
                      <td colSpan={10} className="empty-table-cell">Không tìm thấy xã/phường khớp từ khóa.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {!searchQuery.trim() && filteredRows.length > 20 && (
              <div className="market-table-foot">
                <span>Đang hiển thị {displayRows.length} / {filteredRows.length} xã, phường</span>
                <button type="button" className="btn-soft" onClick={() => setShowAllRows((v) => !v)}>
                  {showAllRows ? 'Thu gọn Top 20' : `Xem tất cả ${filteredRows.length} xã, phường`}
                </button>
              </div>
            )}
          </section>
        )}

        {geoData?.wards && subTab === 'compare' && (
          <section className="market-section" aria-label="So sánh đối chiếu 3 xã phường">
            <div className="market-toolbar compare-toolbar">
              <div className="compare-picker-row">
                <select
                  id="market-compare-add"
                  name="market-compare-add"
                  aria-label="Thêm xã vào bảng so sánh"
                  value=""
                  disabled={compared.length >= 3}
                  onChange={(e) => {
                    if (e.target.value) onToggleCompareWard?.(e.target.value)
                  }}
                >
                  <option value="">
                    {compared.length >= 3 ? 'Đã chọn đủ 3 địa bàn' : '+ Thêm xã / phường (tối đa 3)…'}
                  </option>
                  {addableWards.map((w) => (
                    <option key={w.ward_code} value={w.ward_code}>{w.name} ({w.score}/100)</option>
                  ))}
                </select>
                <button type="button" className="btn-soft" onClick={handleLoadTop3}>
                  Nạp Top 3 ({presetLabel})
                </button>
              </div>

              <div className="market-controls-right">
                <select
                  id="market-compare-sector"
                  name="market-compare-sector"
                  aria-label="Ngành đối chiếu"
                  value={selectedSector}
                  onChange={(e) => setSelectedSector(e.target.value)}
                >
                  <option value="">Tất cả ngành</option>
                  {(sectorOptions || []).map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <button type="button" className="btn-soft market-action-btn" disabled={!compared.length} onClick={handleExportCompareCsv}>
                  <Icon name="download" />
                  <span>Xuất CSV</span>
                </button>
                <button type="button" className="lp-btn-primary sm market-map-btn" disabled={!compared.length} onClick={() => window.print()}>
                  <Icon name="printer" />
                  <span>In / Lưu PDF</span>
                </button>
              </div>
            </div>

            {compared.length > 0 && (
              <div className="chip-list compare-chips market-chips">
                {compared.map((w) => (
                  <button
                    key={w.ward_code}
                    type="button"
                    className="chip removable"
                    onClick={() => onToggleCompareWard?.(w.ward_code)}
                  >
                    {w.name} <span>×</span>
                  </button>
                ))}
              </div>
            )}

            {compared.length === 0 ? (
              <div className="market-empty-compare">
                <p>Chưa có xã/phường nào trong bảng so sánh. Chọn tối đa 3 địa bàn để đối chiếu chi tiết 15 chỉ tiêu.</p>
                <button type="button" className="lp-btn-primary sm" onClick={handleLoadTop3}>
                  Nạp Top 3 ({presetLabel})
                </button>
              </div>
            ) : (
              <div className="market-print-area">
                <div className="print-only-header">
                  <h2>Báo cáo So sánh Địa bàn — Tỉnh Hưng Yên</h2>
                  <p>
                    Kịch bản: {presetLabel} · Ngành: {sectorLabel} · Ngày xuất: {new Date().toLocaleDateString('vi-VN')}
                  </p>
                </div>
                <div className="market-table-wrap">
                  <table className="market-compare-table">
                    <thead>
                      <tr>
                        <th>Chỉ tiêu nghiên cứu thị trường</th>
                        {compared.map((w, idx) => (
                          <th key={w.ward_code}>
                            <div className="compare-col-head">
                              <span className="compare-slot-tag">{String.fromCharCode(65 + idx)}</span>
                              <strong>{w.name}</strong>
                              <button
                                type="button"
                                className="inline-ward-link no-print"
                                onClick={() => onLocateWard?.(w.ward_code)}
                              >
                                Vị trí →
                              </button>
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {compareRows.map((row) => {
                        const winIdx = bestIdxFor(row.vals, row.mode)
                        return (
                          <tr key={row.label} className={row.highlight ? 'score-row' : ''}>
                            <td>{row.label}</td>
                            {compared.map((w, idx) => (
                              <td
                                key={w.ward_code}
                                className={`tabular ${idx === winIdx ? 'best-cell' : ''}`}
                              >
                                {row.fmt(row.vals[idx], w)}
                              </td>
                            ))}
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
                <p className="market-footnote">
                  Nguồn: NQ 1666/NQ-UBTVQH15 (dân số 2025), OpenStreetMap ODbL 1.0 (PoI &amp; đường trục chính/ngõ), CSDL DN định vị mẫu.
                  Ô tô đậm màu xanh là chỉ tiêu tối ưu nhất trong nhóm so sánh (mật độ cạnh tranh ưu tiên thấp hơn).
                </p>
              </div>
            )}
          </section>
        )}

        {geoData?.wards && subTab === 'charts' && (
          <section className="market-section" aria-label="Biểu đồ tổng quan thị trường">
            <SummaryKpis wardsGeo={geoData.wards} companiesGeo={geoData.companies} poisGeo={geoData.pois} />
            <div className="market-charts-grid">
              <div className="stats-card">
                <TopPopulationChart
                  wardsGeojson={geoData.wards}
                  topN={12}
                  height={360}
                  onSelectWard={(code) => onLocateWard?.(code)}
                />
              </div>
              <div className="stats-card">
                <CompanySectorChart
                  companiesGeo={geoData.companies}
                  activeSector=""
                  height={360}
                  onSelectSector={(sector) => {
                    onSelectSectorChart?.(sector)
                    if (sector) onOpenMapWithFilter?.({ sector, colorOpportunity: false })
                  }}
                />
              </div>
              <div className="stats-card">
                <PoiCategoryChart
                  poisGeo={geoData.pois}
                  activeCategory=""
                  height={340}
                  onSelectCategory={(cat) => {
                    onSelectCategoryChart?.(cat)
                  }}
                />
              </div>
            </div>
            <p className="market-footnote">
              Bấm trực tiếp vào bất kỳ cột nào trên biểu đồ để nhảy sang bản đồ tương tác đúng xã, ngành hoặc nhóm tiện ích đó.
            </p>
          </section>
        )}
      </div>
    </div>
  )
}
