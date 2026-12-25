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