import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import {
  POI_LABELS,
  POI_COLORS,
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
    tax_code: '0900000001',
    geocode_status: 'manual',
    ward_name: 'Phường Phố Hiến',
    source: 'Ban Quản lý các KCN',
  })
  assert.equal(comp.rows.find(([k]) => k === 'Ngành nghề')[1], 'Chưa xác định')
  assert.equal(comp.rows.find(([k]) => k === 'Định vị')[1], 'Chỉnh tay')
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
  assert.ok(poiStats.total >= 3345, `Expected enriched PoIs >= 3345, got ${poiStats.total}`)
  assert.equal(poiStats.rows.length, 8)
  assert.equal(poiStats.rows.reduce((s, r) => s + r.count, 0), poiStats.total)
  for (const f of pois.features) {
    assert.ok(f.properties.ward_code, `Missing ward_code on ${f.properties.osm_id}`)
    assert.ok(f.properties.ward_name, `Missing ward_name on ${f.properties.osm_id}`)
    assert.ok(f.properties.address, `Missing address on ${f.properties.osm_id}`)
    assert.ok(f.properties.subtype_vi, `Missing subtype_vi on ${f.properties.osm_id}`)
  }

  const compStats = getCompanyBySector(companies)
  assert.equal(compStats.total, 240)
  assert.equal(compStats.rows.reduce((s, r) => s + r.count, 0), 240)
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
  for (const preset of ['retail', 'industrial', 'service']) {
    const scored = scoreWardOpportunities(metrics, preset)
    assert.equal(scored.rows.length, 104)
    assert.ok(scored.rows[0].score >= scored.rows.at(-1).score)
    assert.ok(scored.rows[0].score <= 100 && scored.rows.at(-1).score >= 0)
  }

  const radius = analyzeRadius([106.0511, 20.6464], 5, geoData)
  assert.ok(radius.poisCount > 0)
  assert.ok(radius.nearbyWards.length >= 1)
  assert.equal(radius.circleFeature.geometry.type, 'Polygon')
})
