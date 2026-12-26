import { useEffect, useMemo, useRef } from 'react';
import * as echarts from 'echarts/core';
import { BarChart } from 'echarts/charts';
import { GridComponent, TooltipComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import { LegacyGridContainLabel } from 'echarts/features';

echarts.use([BarChart, GridComponent, TooltipComponent, CanvasRenderer, LegacyGridContainLabel]);

const fmt = (n) => new Intl.NumberFormat('vi-VN').format(n);

// Lấy top N theo dân số; bỏ xã có population = null
export function getTopPopulation(geojson, n = 10) {
  const features = geojson?.features ?? [];
  const valid = features
    .map((f) => f.properties)
    .filter((p) => typeof p?.population === 'number');
  const top = valid
    .sort((a, b) => b.population - a.population)
    .slice(0, n);
  return {
    top,
    total: features.length,
    missing: features.length - valid.length,
    year: top[0]?.population_year ?? null,
    source: top[0]?.source_population ?? null,
  };
}

export function TopPopulationChart({ wardsGeojson, topN = 10, height = 320 }) {
  const elRef = useRef(null);
  const { top, total, missing, year, source } = useMemo(
    () => getTopPopulation(wardsGeojson, topN),
    [wardsGeojson, topN]
  );

  useEffect(() => {
    if (!elRef.current || top.length === 0) return;
    const chart = echarts.init(elRef.current);
    // ECharts vẽ category từ dưới lên, nên đảo mảng để xã đông nhất nằm trên cùng
    const rows = [...top].reverse();
    chart.setOption({
      grid: { left: 8, right: 56, top: 8, bottom: 8, containLabel: true },
      tooltip: {
        trigger: 'axis',
        confine: true,
        axisPointer: { type: 'shadow' },
        formatter: (items) => {
          const p = rows[items[0].dataIndex];
          return `<b>${p.name}</b><br/>Dân số: ${fmt(p.population)} người` +
            (p.density != null ? `<br/>Mật độ: ${fmt(p.density)} người/km²` : '');
        },
      },
      xAxis: { type: 'value', splitNumber: 3, axisLabel: { formatter: (v) => `${v / 1000}k`, hideOverlap: true } },
      yAxis: { type: 'category', data: rows.map((p) => p.name) },
      series: [{
        type: 'bar',
        data: rows.map((p) => p.population),
        itemStyle: { color: '#2563eb' },
        label: { show: true, position: 'right', formatter: ({ value }) => fmt(value), fontSize: 10 },
      }],
    });
    const ro = new ResizeObserver(() => chart.resize());
    ro.observe(elRef.current);
    return () => { ro.disconnect(); chart.dispose(); };
  }, [top]);

  if (!wardsGeojson) return <p className="chart-note">Đang tải dữ liệu dân số…</p>;
  if (top.length === 0) return <p className="chart-note">Chưa có số liệu dân số để vẽ biểu đồ.</p>;

  return (
    <section>
      <h3>Top {top.length} xã/phường đông dân nhất</h3>
      <div ref={elRef} style={{ width: '100%', height }} />
      <p className="chart-note" style={{ fontSize: 12, color: '#666' }}>
        Nguồn: {source ?? 'chưa rõ'}{year ? `, năm ${year}` : ''}.
        {missing > 0 && ` ${missing}/${total} xã/phường chưa có số liệu, không được tính.`}
      </p>
    </section>
  );
}

const POI_LABELS = {
  education: 'Giáo dục',
  health: 'Y tế',
  food: 'Ăn uống',
  retail: 'Bán lẻ',
  government: 'Cơ quan hành chính',
  transport: 'Giao thông',
  tourism: 'Du lịch',
  other: 'Khác',
};

function groupFeatures(geojson, getLabel, lastLabel = null) {
  const features = geojson?.features ?? [];
  const counts = new Map();
  const sources = new Set();
  for (const f of features) {
    const p = f?.properties ?? {};
    const label = getLabel(p);
    counts.set(label, (counts.get(label) ?? 0) + 1);
    if (typeof p.source === 'string' && p.source.trim()) sources.add(p.source.trim());
  }
  const rows = [...counts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => {
      if (lastLabel && a.label === lastLabel && b.label !== lastLabel) return 1;
      if (lastLabel && b.label === lastLabel && a.label !== lastLabel) return -1;
      return b.count - a.count;
    });
  return { rows, total: features.length, sources: [...sources] };
}

export function getCompanyBySector(companiesGeo) {
  return groupFeatures(
    companiesGeo,
    (p) => (typeof p.sector === 'string' && p.sector.trim() ? p.sector.trim() : 'Chưa phân loại'),
    'Chưa phân loại'
  );
}

export function getPoiByCategory(poisGeo) {
  return groupFeatures(poisGeo, (p) => {
    const raw = typeof p.category === 'string' ? p.category.trim() : '';
    return raw ? (POI_LABELS[raw] ?? raw) : 'Khác';
  });
}

function HorizontalBarSection({ title, data, color, emptyText, loadingText, geojson, height }) {
  const elRef = useRef(null);
  const { rows, total, sources } = data;

  useEffect(() => {
    if (!elRef.current || rows.length === 0) return;
    const chart = echarts.init(elRef.current);
    const reversed = [...rows].reverse();
    chart.setOption({
      grid: { left: 8, right: 44, top: 8, bottom: 8, containLabel: true },
      tooltip: {
        trigger: 'axis',
        confine: true,
        axisPointer: { type: 'shadow' },
        formatter: (items) => {
          const r = reversed[items[0].dataIndex];
          const pct = total > 0 ? ((r.count / total) * 100).toFixed(1) : '0.0';
          return `<b>${r.label}</b><br/>Số lượng: ${fmt(r.count)} (${pct}%)`;
        },
      },
      xAxis: { type: 'value', splitNumber: 3, axisLabel: { formatter: (v) => fmt(v), hideOverlap: true } },
      yAxis: { type: 'category', data: reversed.map((r) => r.label) },
      series: [{
        type: 'bar',
        data: reversed.map((r) => r.count),
        itemStyle: { color },
        label: { show: true, position: 'right', formatter: ({ value }) => fmt(value), fontSize: 10 },
      }],
    });
    const ro = new ResizeObserver(() => chart.resize());
    ro.observe(elRef.current);
    return () => { ro.disconnect(); chart.dispose(); };
  }, [rows, total, color]);

  if (!geojson) return <p className="chart-note">{loadingText}</p>;
  if (rows.length === 0) return <p className="chart-note">{emptyText}</p>;

  const chartHeight = height ?? Math.max(160, rows.length * 28 + 32);

  return (
    <section>
      <h3>{title}</h3>
      <div ref={elRef} style={{ width: '100%', height: chartHeight }} />
      <table style={{ width: '100%', fontSize: 12, borderCollapse: 'collapse', marginTop: 6 }}>
        <thead>
          <tr>
            <th style={{ textAlign: 'left', borderBottom: '1px solid #ddd', padding: '3px 4px' }}>Nhóm</th>
            <th style={{ textAlign: 'right', borderBottom: '1px solid #ddd', padding: '3px 4px' }}>Số lượng</th>
            <th style={{ textAlign: 'right', borderBottom: '1px solid #ddd', padding: '3px 4px' }}>Tỷ lệ (%)</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label}>
              <td style={{ padding: '2px 4px' }}>{r.label}</td>
              <td style={{ textAlign: 'right', padding: '2px 4px' }}>{fmt(r.count)}</td>
              <td style={{ textAlign: 'right', padding: '2px 4px' }}>{total > 0 ? ((r.count / total) * 100).toFixed(1) : '0.0'}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td style={{ borderTop: '1px solid #ddd', padding: '3px 4px', fontWeight: 600 }}>Tổng</td>
            <td style={{ borderTop: '1px solid #ddd', padding: '3px 4px', textAlign: 'right', fontWeight: 600 }}>{fmt(total)}</td>
            <td style={{ borderTop: '1px solid #ddd', padding: '3px 4px', textAlign: 'right', fontWeight: 600 }}>100.0</td>
          </tr>
        </tfoot>
      </table>
      <p className="chart-note" style={{ fontSize: 12, color: '#666' }}>
        Nguồn: {sources.length ? sources.join(', ') : 'chưa rõ'}.
      </p>
    </section>
  );
}

export function CompanySectorChart({ companiesGeo, height }) {
  const data = useMemo(() => getCompanyBySector(companiesGeo), [companiesGeo]);
  return (
    <HorizontalBarSection
      title={`Công ty theo ngành (mẫu ${fmt(data.total)} công ty)`}
      data={data}
      color="#0f766e"
      loadingText="Đang tải dữ liệu công ty…"
      emptyText="Chưa có số liệu công ty để vẽ biểu đồ."
      geojson={companiesGeo}
      height={height}
    />
  );
}

export function PoiCategoryChart({ poisGeo, height }) {
  const data = useMemo(() => getPoiByCategory(poisGeo), [poisGeo]);
  return (
    <HorizontalBarSection
      title={`PoI theo nhóm (${fmt(data.total)} điểm)`}
      data={data}
      color="#d97706"
      loadingText="Đang tải dữ liệu điểm tiện ích…"
      emptyText="Chưa có số liệu điểm tiện ích để vẽ biểu đồ."
      geojson={poisGeo}
      height={height}
    />
  );
}