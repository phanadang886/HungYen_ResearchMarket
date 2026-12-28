import { POI_LABELS, formatSource } from './layers.js'

// Lấy top N theo dân số; bỏ xã có population = null
export function getTopPopulation(geojson, n = 10) {
  const features = geojson?.features ?? []
  const valid = features
    .map((f) => f.properties)
    .filter((p) => typeof p?.population === 'number' && Number.isFinite(p.population))
  const top = [...valid]
    .sort((a, b) => b.population - a.population)
    .slice(0, n)
  return {
    top,
    total: features.length,
    missing: features.length - valid.length,
    year: top[0]?.population_year ?? null,
    source: top[0]?.source_population ?? null,
  }
}

function groupFeatures(geojson, getLabel, lastLabel = null) {
  const features = geojson?.features ?? []
  const counts = new Map()
  const sources = new Set()
  for (const f of features) {
    const p = f?.properties ?? {}
    const label = getLabel(p)
    counts.set(label, (counts.get(label) ?? 0) + 1)
    if (typeof p.source === 'string' && p.source.trim()) {
      sources.add(formatSource(p.source))
    }
  }
  const rows = [...counts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => {
      if (lastLabel && a.label === lastLabel && b.label !== lastLabel) return 1
      if (lastLabel && b.label === lastLabel && a.label !== lastLabel) return -1
      return b.count - a.count
    })
  return { rows, total: features.length, sources: [...sources] }
}

export function getCompanyBySector(companiesGeo) {
  return groupFeatures(
    companiesGeo,
    (p) => (typeof p.sector === 'string' && p.sector.trim() ? p.sector.trim() : 'Chưa xác định'),
    'Chưa xác định'
  )
}

export function getPoiByCategory(poisGeo) {
  return groupFeatures(poisGeo, (p) => {
    const raw = typeof p.category === 'string' ? p.category.trim() : ''
    return raw ? (POI_LABELS[raw] ?? raw) : 'Khác'
  })
}
