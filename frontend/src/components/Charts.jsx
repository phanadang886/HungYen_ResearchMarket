import { useEffect, useMemo, useRef } from 'react'
import * as echarts from 'echarts/core'
import { BarChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import { LegacyGridContainLabel } from 'echarts/features'
import { getTopPopulation, getCompanyBySector, getPoiByCategory } from '../map/stats.js'

echarts.use([BarChart, GridComponent, TooltipComponent, CanvasRenderer, LegacyGridContainLabel])

export { getTopPopulation, getCompanyBySector, getPoiByCategory }

const fmt = (n) => new Intl.NumberFormat('vi-VN').format(n)

export function SummaryKpis({ wardsGeo, companiesGeo, poisGeo }) {
  const stats = useMemo(() => {
    const wards = wardsGeo?.features ?? []
    const totalPop = wards.reduce(
      (s, f) => s + (Number.isFinite(f.properties?.population) ? f.properties.population : 0),
      0
    )
    return {
      popLabel: totalPop >= 1_000_000 ? `${(totalPop / 1_000_000).toFixed(2).replace('.', ',')} tr` : fmt(totalPop),
      wardsCount: wards.length,
      companiesCount: companiesGeo?.features?.length ?? 0,
      poisCount: poisGeo?.features?.length ?? 0,
    }
  }, [wardsGeo, companiesGeo, poisGeo])

  return (
    <div className="kpi-grid" aria-label="Chỉ số tổng quan">
      <div className="kpi-card">
        <span>Dân số 2025</span>
        <strong>{stats.popLabel}</strong>
      </div>
      <div className="kpi-card">
        <span>Xã / Phường</span>
        <strong>{fmt(stats.wardsCount)}</strong>
      </div>
      <div className="kpi-card">
        <span>Doanh nghiệp</span>
        <strong>{fmt(stats.companiesCount)}</strong>
      </div>
      <div className="kpi-card">
        <span>Điểm PoI</span>
        <strong>{fmt(stats.poisCount)}</strong>
      </div>
    </div>
  )
}

export function TopPopulationChart({ wardsGeojson, topN = 10, height = 300, onSelectWard }) {
  const elRef = useRef(null)
  const { top, total, missing, year, source } = useMemo(
    () => getTopPopulation(wardsGeojson, topN),
    [wardsGeojson, topN]
  )

  useEffect(() => {
    if (!elRef.current || top.length === 0) return
    const chart = echarts.init(elRef.current)
    const rows = [...top].reverse()
    chart.setOption({
      grid: { left: 6, right: 56, top: 6, bottom: 6, containLabel: true },
      tooltip: {
        trigger: 'axis',
        confine: true,
        axisPointer: { type: 'shadow' },
        formatter: (items) => {
          const p = rows[items[0].dataIndex]
          return `<b>${p.name}</b><br/>Dân số: ${fmt(p.population)} người` +
            (p.density != null ? `<br/>Mật độ: ${fmt(p.density)} người/km²` : '')
        },
      },
      xAxis: { type: 'value', splitNumber: 3, axisLabel: { formatter: (v) => `${v / 1000}k`, hideOverlap: true } },
      yAxis: { type: 'category', data: rows.map((p) => p.name) },
      series: [{
        type: 'bar',
        cursor: onSelectWard ? 'pointer' : 'default',
        data: rows.map((p) => p.population),
        itemStyle: { color: '#2563eb', borderRadius: [0, 3, 3, 0] },
        label: { show: true, position: 'right', formatter: ({ value }) => fmt(value), fontSize: 10 },
      }],
    })
    if (onSelectWard) {
      chart.on('click', (params) => {
        const picked = rows[params.dataIndex]
        if (picked?.ward_code) onSelectWard(picked.ward_code)
      })
    }
    const ro = new ResizeObserver(() => chart.resize())
    ro.observe(elRef.current)
    return () => { ro.disconnect(); chart.dispose() }
  }, [top, onSelectWard])

  if (!wardsGeojson) return <p className="chart-note">Đang tải dữ liệu dân số…</p>
  if (top.length === 0) return <p className="chart-note">Chưa có số liệu dân số để vẽ biểu đồ.</p>

  return (
    <section>
      <h3>Top {top.length} xã/phường đông dân</h3>
      <div ref={elRef} style={{ width: '100%', height }} />
      <p className="chart-note">
        Nguồn: {source ?? 'chưa rõ'}{year ? `, năm ${year}` : ''}.
        {missing > 0 && ` ${missing}/${total} xã thiếu số liệu.`}
      </p>
    </section>
  )
}

function HorizontalBarSection({
  title, data, color, activeColor, activeKey, onSelectKey, emptyText, loadingText, geojson, height,
}) {
  const elRef = useRef(null)
  const { rows, total, sources } = data

  useEffect(() => {
    if (!elRef.current || rows.length === 0) return
    const chart = echarts.init(elRef.current)
    const reversed = [...rows].reverse()
    chart.setOption({
      grid: { left: 6, right: 46, top: 6, bottom: 6, containLabel: true },
      tooltip: {
        trigger: 'axis',
        confine: true,
        axisPointer: { type: 'shadow' },
        formatter: (items) => {
          const r = reversed[items[0].dataIndex]
          const pct = total > 0 ? ((r.count / total) * 100).toFixed(1) : '0.0'
          return `<b>${r.label}</b><br/>Số lượng: ${fmt(r.count)} (${pct}%)`
        },
      },
      xAxis: { type: 'value', splitNumber: 3, axisLabel: { formatter: (v) => fmt(v), hideOverlap: true } },
      yAxis: { type: 'category', data: reversed.map((r) => r.label) },
      series: [{
        type: 'bar',
        cursor: onSelectKey ? 'pointer' : 'default',
        data: reversed.map((r) => {
          const isSelected = activeKey && (r.key === activeKey || r.label === activeKey)
          return {
            value: r.count,
            itemStyle: {
              color: isSelected ? activeColor : color,
              opacity: activeKey && !isSelected ? 0.45 : 1,
              borderRadius: [0, 3, 3, 0],
            },
          }
        }),
        label: { show: true, position: 'right', formatter: ({ value }) => fmt(value), fontSize: 10 },
      }],
    })
    if (onSelectKey) {
      chart.on('click', (params) => {
        const picked = reversed[params.dataIndex]
        if (picked) onSelectKey(picked.key ?? picked.label)
      })
    }
    const ro = new ResizeObserver(() => chart.resize())
    ro.observe(elRef.current)
    return () => { ro.disconnect(); chart.dispose() }
  }, [rows, total, color, activeColor, activeKey, onSelectKey])

  if (!geojson) return <p className="chart-note">{loadingText}</p>
  if (rows.length === 0) return <p className="chart-note">{emptyText}</p>

  const chartHeight = height ?? Math.max(150, rows.length * 26 + 24)
  const sourceText = sources.length <= 2
    ? (sources.length ? sources.join('; ') : 'chưa rõ')
    : `${sources.slice(0, 2).join('; ')}; +${sources.length - 2} nguồn công khai`

  return (
    <section>
      <div className="chart-head">
        <h3>{title}</h3>
        {activeKey && onSelectKey && (
          <button type="button" className="clear-chip" onClick={() => onSelectKey('')}>Bỏ lọc ×</button>
        )}
      </div>
      <div ref={elRef} style={{ width: '100%', height: chartHeight }} />
      <details className="table-toggle">
        <summary>Xem bảng chi tiết</summary>
        <table className="doc-table">
          <thead>
            <tr>
              <th>Nhóm</th>
              <th style={{ textAlign: 'right' }}>SL</th>
              <th style={{ textAlign: 'right' }}>%</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label}>
                <td>{r.label}</td>
                <td style={{ textAlign: 'right' }}>{fmt(r.count)}</td>
                <td style={{ textAlign: 'right' }}>{total > 0 ? ((r.count / total) * 100).toFixed(1) : '0.0'}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td><strong>Tổng</strong></td>
              <td style={{ textAlign: 'right' }}><strong>{fmt(total)}</strong></td>
              <td style={{ textAlign: 'right' }}><strong>100,0</strong></td>
            </tr>
          </tfoot>
        </table>
      </details>
      <p className="chart-note">Nguồn: {sourceText}.</p>
    </section>
  )
}

export function CompanySectorChart({ companiesGeo, activeSector, onSelectSector, height }) {
  const data = useMemo(() => getCompanyBySector(companiesGeo), [companiesGeo])
  return (
    <HorizontalBarSection
      title={`Doanh nghiệp (${fmt(data.total)})`}
      data={data}
      color="#0f766e"
      activeColor="#115e59"
      activeKey={activeSector}
      onSelectKey={onSelectSector}
      loadingText="Đang tải dữ liệu công ty…"
      emptyText="Chưa có số liệu công ty để vẽ biểu đồ."
      geojson={companiesGeo}
      height={height}
    />
  )
}

export function PoiCategoryChart({ poisGeo, activeCategory, onSelectCategory, height }) {
  const data = useMemo(() => getPoiByCategory(poisGeo), [poisGeo])
  return (
    <HorizontalBarSection
      title={`PoI theo nhóm (${fmt(data.total)})`}
      data={data}
      color="#d97706"
      activeColor="#b45309"
      activeKey={activeCategory}
      onSelectKey={onSelectCategory}
      loadingText="Đang tải dữ liệu điểm tiện ích…"
      emptyText="Chưa có số liệu điểm tiện ích để vẽ biểu đồ."
      geojson={poisGeo}
      height={height}
    />
  )
}
