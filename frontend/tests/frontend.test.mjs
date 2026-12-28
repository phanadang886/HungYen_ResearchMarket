import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { CULTURE_ITEMS } from '../src/data/cultureData.js'

import {
  POI_LABELS,
  POI_COLORS,
  SIZE_TIER_LABELS,
  NO_DATA_LABEL,
  wardColor,
  paintFor,
  buildFeaturePopupData,
} from '../src/map/layers.js'
import {
  getTopPopulation,
  getCompanyBySector,
  getPoiByCategory,
} from '../src/map/stats.js'
import {
  normalizeVi,
  haversineKm,
  makeCircleGeoJson,
  searchFeatures,
  computeWardMetrics,
  scoreWardOpportunities,
  computeSectorMetrics,
  buildCsvContent,
  analyzeRadius,
} from '../src/map/analysis.js'

const REQUIRED_POI_CATS = [
  'education',
  'health',
  'food',
  'retail',
  'government',
  'transport',
  'tourism',
  'other',
]

test('POI_LABELS and POI_COLORS cover all 8 schema categories', () => {
  for (const cat of REQUIRED_POI_CATS) {
    assert.ok(POI_LABELS[cat], `Missing Vietnamese label for ${cat}`)
    assert.match(POI_COLORS[cat], /^#[0-9a-f]{6}$/i, `Invalid hex color for ${cat}`)
  }
})

test('wardColor supports basic, density, and population with null fallback', () => {
  assert.equal(wardColor('basic'), '#57bdb4')
  const densityExpr = wardColor('density')
  assert.equal(densityExpr[0], 'case')
  assert.equal(densityExpr[3], '#969da7')
  const popExpr = wardColor('population')
  assert.equal(popExpr[0], 'case')
})

test('paintFor uses zoom interpolation for roads, pois, companies and subtle fill for province', () => {
  assert.equal(paintFor('province')['fill-opacity'], 0.04)
  assert.equal(paintFor('roads')['line-width'][0], 'interpolate')
  assert.equal(paintFor('roads')['line-opacity'][0], 'interpolate')
  assert.equal(paintFor('pois')['circle-radius'][0], 'interpolate')
  assert.equal(paintFor('pois')['circle-color'][0], 'match')
  assert.equal(paintFor('companies')['circle-radius'][0], 'interpolate')
})

test('buildFeaturePopupData handles null population, unnamed roads, pois, and companies', () => {
  const nullWard = buildFeaturePopupData('wards', {
    name: 'Xã Thử Nghiệm',
    ward_code: '99999',
    population: null,
    density: null,
    area_km2: 12.5,
    population_year: 2025,
    source_population: 'Nguồn test',
  })
  assert.equal(nullWard.title, 'Xã Thử Nghiệm')
  assert.equal(nullWard.rows.find(([k]) => k === 'Dân số')[1], NO_DATA_LABEL)
  assert.equal(nullWard.rows.find(([k]) => k === 'Mật độ')[1], NO_DATA_LABEL)

  const unnamedAlley = buildFeaturePopupData('roads', {
    is_alley: true,
    name: '',
    highway: 'residential',
    source: 'OSM',
  })
  assert.equal(unnamedAlley.badge, 'Ngõ / Ngách')
  assert.equal(unnamedAlley.title, 'Đường chưa đặt tên')
  assert.match(unnamedAlley.source, /OpenStreetMap contributors, ODbL 1\.0/)

  const poi = buildFeaturePopupData('pois', {
    category: 'tourism',
    name: 'Đền Mẫu',
    raw_type: 'attraction',
    source: 'OSM',
  })
  assert.equal(poi.badge, 'Du lịch')

  const comp = buildFeaturePopupData('companies', {
    name: 'Công ty ABC',
    sector: '',
    size_tier: '1_large_fdi_or_major_plant',
    public_employees: '~5.000 lao động',
    public_revenue_or_capital: 'Vốn đầu tư: 1 tỷ USD',
    tax_code: '0900000001',
    geocode_status: 'manual',
    ward_name: 'Phường Phố Hiến',
    source: 'Ban Quản lý các KCN',
  })
  assert.equal(comp.rows.find(([k]) => k === 'Ngành chính')[1], 'Chưa xác định')
  assert.equal(comp.rows.find(([k]) => k === 'Quy mô')[1], SIZE_TIER_LABELS['1_large_fdi_or_major_plant'])
  assert.equal(comp.rows.find(([k]) => k === 'Nhân sự công khai')[1], '~5.000 lao động')
  assert.equal(comp.rows.find(([k]) => k === 'Doanh thu / Vốn')[1], 'Vốn đầu tư: 1 tỷ USD')
  assert.equal(comp.rows.find(([k]) => k === 'Định vị')[1], 'Chỉnh tay')

  const cult = buildFeaturePopupData('culture', CULTURE_ITEMS[0])
  assert.equal(cult.badge, 'Danh lam thắng cảnh')
  assert.ok(cult.image.startsWith('/culture/'))
})

test('cultureData items have valid local images and valid coordinates', () => {
  assert.ok(CULTURE_ITEMS.length >= 12)
  const publicRoot = resolve(import.meta.dirname, '../public')
  for (const item of CULTURE_ITEMS) {
    assert.ok(item.title && item.summary && item.marketInsight)
    const imgPath = resolve(publicRoot, item.image.replace(/^\//, ''))
    assert.ok(existsSync(imgPath), `Missing image asset: ${imgPath}`)
    if (item.coords) {
      assert.equal(item.coords.length, 2)
      assert.ok(item.coords[0] > 105 && item.coords[0] < 107)
      assert.ok(item.coords[1] > 20 && item.coords[1] < 21.5)
    }
  }
})

test('stats helpers match real data/processed GeoJSON files and handle null population', () => {
  const dataRoot = resolve(import.meta.dirname, '../../data/processed')
  const wards = JSON.parse(readFileSync(resolve(dataRoot, 'wards.geojson'), 'utf8'))
  const pois = JSON.parse(readFileSync(resolve(dataRoot, 'pois.geojson'), 'utf8'))
  const companies = JSON.parse(readFileSync(resolve(dataRoot, 'companies.geojson'), 'utf8'))

  const withNull = {
    type: 'FeatureCollection',
    features: [
      ...wards.features,
      { type: 'Feature', properties: { name: 'Xã Null', population: null, density: null }, geometry: null },
    ],
  }
  const popStats = getTopPopulation(withNull, 10)
  assert.equal(popStats.total, 105)
  assert.equal(popStats.missing, 1)
  assert.equal(popStats.top.length, 10)
  assert.equal(popStats.top[0].name, 'Phường Trần Lãm')

  const poiStats = getPoiByCategory(pois)
  assert.ok(poiStats.total >= 3400, `Expected enriched PoIs >= 3400, got ${poiStats.total}`)
  assert.equal(poiStats.rows.length, 8)
  assert.equal(poiStats.rows.reduce((s, r) => s + r.count, 0), poiStats.total)
  let eduCount = 0
  let higherEdCount = 0
  for (const f of pois.features) {
    assert.ok(f.properties.ward_code, `Missing ward_code on ${f.properties.osm_id}`)
    assert.ok(f.properties.ward_name, `Missing ward_name on ${f.properties.osm_id}`)
    assert.ok(f.properties.address, `Missing address on ${f.properties.osm_id}`)
    assert.ok(f.properties.subtype_vi, `Missing subtype_vi on ${f.properties.osm_id}`)
    if (f.properties.category === 'education') {
      eduCount += 1
      assert.ok(f.properties.edu_level, `Missing edu_level on ${f.properties.osm_id}`)
      if (f.properties.edu_level === 'higher_ed') higherEdCount += 1
    }
  }
  assert.ok(eduCount >= 280, `Expected education PoIs >= 280, got ${eduCount}`)
  assert.ok(higherEdCount >= 20, `Expected higher_ed PoIs >= 20, got ${higherEdCount}`)

  const compStats = getCompanyBySector(companies)
  assert.ok(compStats.total >= 1500, `Expected expanded companies >= 1500, got ${compStats.total}`)
  assert.equal(compStats.isMultiSector, true)
  const wardSet = new Set(companies.features.map((f) => f.properties.ward_code))
  assert.ok(wardSet.size >= 100, `Expected >= 100 wards covered, got ${wardSet.size}`)
  for (const f of companies.features) {
    assert.ok(Array.isArray(f.properties.sectors) && f.properties.sectors.length >= 1)
  }
  assert.equal(compStats.rows.at(-1).label, 'Chưa xác định')
})

test('analysis helpers: normalizeVi, search, radius, and opportunity scoring', () => {
  assert.equal(normalizeVi('Phường Trần Lãm'), 'phuong tran lam')
  assert.equal(normalizeVi('Đông Hưng · ĐB'), 'dong hung · db')

  const dist = haversineKm(106.0511, 20.6464, 106.0511, 20.6554)
  assert.ok(dist > 0.9 && dist < 1.1, `Expected ~1 km, got ${dist}`)

  const circle = makeCircleGeoJson([106.0511, 20.6464], 3)
  assert.equal(circle.geometry.type, 'Polygon')
  const ring = circle.geometry.coordinates[0]
  assert.deepEqual(ring[0], ring.at(-1))

  const dataRoot = resolve(import.meta.dirname, '../../data/processed')
  const wards = JSON.parse(readFileSync(resolve(dataRoot, 'wards.geojson'), 'utf8'))
  const pois = JSON.parse(readFileSync(resolve(dataRoot, 'pois.geojson'), 'utf8'))
  const companies = JSON.parse(readFileSync(resolve(dataRoot, 'companies.geojson'), 'utf8'))
  const geoData = { wards, pois, companies }

  const wardHits = searchFeatures(geoData, 'tran lam', 'wards', 5)
  assert.ok(wardHits.length >= 1)
  assert.equal(wardHits[0].name, 'Phường Trần Lãm')

  const metrics = computeWardMetrics(wards, companies, pois)
  assert.equal(metrics.length, 104)
  assert.ok(metrics.some((w) => w.schoolCount > 0), 'Expected wards with schoolCount > 0')
  assert.ok(metrics.some((w) => w.higherEdCount > 0), 'Expected wards with higherEdCount > 0')
  for (const preset of ['retail', 'industrial', 'service']) {
    const scored = scoreWardOpportunities(metrics, preset)
    assert.equal(scored.rows.length, 104)
    assert.ok(scored.rows[0].score >= scored.rows.at(-1).score)
    assert.ok(scored.rows[0].score <= 100 && scored.rows.at(-1).score >= 0)
  }

  const radius = analyzeRadius([106.0511, 20.6464], 5, geoData)
  assert.ok(radius.poisCount > 0)
  assert.ok(radius.schoolsCount >= 0)
  assert.ok(radius.nearbyWards.length >= 1)
  assert.equal(radius.circleFeature.geometry.type, 'Polygon')

  // Verify 500m area-proportional catchment estimate is realistic
  const radius500 = analyzeRadius([106.0511, 20.6464], 0.5, geoData)
  assert.ok(radius500.estimatedPopulation > 500 && radius500.estimatedPopulation < 25000,
    `Expected realistic 500m pop, got ${radius500.estimatedPopulation}`)

  // Verify OSM road metrics exist on all 104 wards
  for (const f of wards.features) {
    assert.equal(typeof f.properties.road_main_km, 'number')
    assert.equal(typeof f.properties.road_alley_km, 'number')
    assert.equal(typeof f.properties.road_main_ratio, 'number')
  }

  // Verify sector saturation & white space detection
  const scoredRetail = scoreWardOpportunities(metrics, 'retail')
  const secStats = computeSectorMetrics(scoredRetail.rows, 'Thương mại')
  assert.equal(secStats.rows.length, 104)
  assert.ok(secStats.totalSectorCompanies > 0)
  assert.ok(secStats.avgPer10k > 0)
  assert.ok(secStats.whiteSpaceWard?.ward_code)

  // Verify enriched ward popup dossier
  const enrichedPopup = buildFeaturePopupData('wards', wards.features[0].properties, {
    ...scoredRetail.rows[0],
    rank: 1,
    totalWards: 104,
  })
  assert.ok(enrichedPopup.rows.some(([k]) => k === 'Điểm cơ hội'))
  assert.ok(enrichedPopup.rows.some(([k]) => k === 'Mạng lưới đường'))

  // Verify UTF-8 BOM + RFC 4180 CSV escaping
  const csv = buildCsvContent(['Tên, xã', 'Ghi chú'], [['Phường "A"', 'line1, line2']])
  assert.ok(csv.startsWith('\uFEFF'))
  assert.ok(csv.includes('"Tên, xã"'))
  assert.ok(csv.includes('"Phường ""A"""'))
})
