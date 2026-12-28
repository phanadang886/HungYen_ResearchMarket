import { useEffect, useMemo, useState } from 'react'
import MapView from './components/MapView.jsx'
import Icon from './components/Icon.jsx'
import BrandLogo from './components/BrandLogo.jsx'
import LandingPage from './components/LandingPage.jsx'
import MarketPanel from './components/MarketPanel.jsx'
import CulturePanel from './components/CulturePanel.jsx'
import DocsPanel from './components/DocsPanel.jsx'
import SidePanel from './components/SidePanel.jsx'
import {
  searchFeatures,
  computeWardMetrics,
  scoreWardOpportunities,
  analyzeRadius,
} from './map/analysis.js'

const samples = import.meta.env.MODE === 'samples'
const preview = new URLSearchParams(window.location.search).get('preview')
const boundaries = preview === 'boundaries' || preview === 'm1'
const previewLabel = preview === 'm1' ? 'Demo M1 · Dân số' : 'Xem trước · Địa giới'
const base = samples ? '' : (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000').replace(/\/$/, '')

const DEFAULT_OFF_LAYERS = new Set(['pois', 'companies'])

const SEARCH_TYPES = [
  ['all', 'Tất cả'],
  ['wards', 'Xã'],
  ['companies', 'DN'],
  ['pois', 'PoI'],
  ['roads', 'Đường'],
]

async function fetchJson(path, signal) {
  const response = await fetch(base + path, { signal })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return response.json()
}

export function useLayers() {
  const [attempt, setAttempt] = useState(0)
  const [manifest, setManifest] = useState(null)
  const [visibleIds, setVisibleIds] = useState(null)
  const [geoData, setGeoData] = useState({})
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    async function load() {
      setLoading(true)
      setErrors({})
      setManifest(null)
      setGeoData({})
      try {
        const catalog = await fetchJson('/api/layers', signal)
        if (!Array.isArray(catalog?.layers)) throw new Error('Danh mục không hợp lệ')
        if (signal.aborted) return
        const layers = boundaries ? catalog.layers.filter((l) => ['province', 'wards'].includes(l.id)) : catalog.layers
        setManifest({ ...catalog, layers })
        setVisibleIds(
          (current) =>
            current ??
            new Set(layers.map((layer) => layer.id).filter((id) => !DEFAULT_OFF_LAYERS.has(id)))
        )
        await Promise.all(layers.map(async ({ id, url, name }) => {
          try {
            const data = await fetchJson(url, signal)
            if (data?.type !== 'FeatureCollection' || !Array.isArray(data.features)) {
              throw new Error('GeoJSON không hợp lệ')
            }
            if (!signal.aborted) setGeoData((prev) => ({ ...prev, [id]: data }))
          } catch {
            if (!signal.aborted) setErrors((prev) => ({ ...prev, [id]: name }))
          }
        }))
      } catch {
        if (!signal.aborted) setErrors({ manifest: 'danh mục lớp' })
      } finally {
        if (!signal.aborted) setLoading(false)
      }
    }
    load()
    return () => controller.abort()
  }, [attempt])

  function toggleLayer(id) {
    setVisibleIds((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function ensureLayerVisible(id) {
    setVisibleIds((current) => {
      const next = new Set(current)
      next.add(id)
      return next
    })
  }

  return {
    manifest, geoData, visibleIds, toggleLayer, ensureLayerVisible,
    loading, errors, retry: () => setAttempt((n) => n + 1),
  }
}

function resolveInitialView() {
  if (boundaries) return 'map'
  const v = new URLSearchParams(window.location.search).get('view')
  if (v === 'map' || v === 'docs' || v === 'culture' || v === 'market') return v
  return 'home'
}

export default function App() {
  const {
    manifest, geoData, visibleIds, toggleLayer, ensureLayerVisible, loading, errors, retry,
  } = useLayers()

  const [view, setView] = useState(resolveInitialView)
  const [marketSubTab, setMarketSubTab] = useState('screening')
  const [activeTab, setActiveTab] = useState('map')
  const [decisionSubTab, setDecisionSubTab] = useState('rank')
  const [metric, setMetric] = useState(preview === 'boundaries' ? 'basic' : 'density')
  const [filter, setFilter] = useState({})
  const [collapsed, setCollapsed] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [query, setQuery] = useState('')
  const [searchType, setSearchType] = useState('all')
  const [searchIdx, setSearchIdx] = useState(0)
  const [target, setTarget] = useState(null)
  const [selectedFeature, setSelectedFeature] = useState(null)

  const [opportunityPreset, setOpportunityPreset] = useState('retail')
  const [compareWardCodes, setCompareWardCodes] = useState([])
  const [pickMode, setPickMode] = useState(false)
  const [radiusCenter, setRadiusCenter] = useState(null)
  const [radiusKm, setRadiusKm] = useState(3)

  const layers = manifest?.layers ?? []

  const wardMetrics = useMemo(
    () => computeWardMetrics(geoData.wards, geoData.companies, geoData.pois),
    [geoData.wards, geoData.companies, geoData.pois]
  )

  const opportunityData = useMemo(
    () => scoreWardOpportunities(wardMetrics, opportunityPreset),
    [wardMetrics, opportunityPreset]
  )

  const wardSummaryByCode = useMemo(() => {
    const map = {}
    const totalWards = opportunityData.rows.length
    opportunityData.rows.forEach((w, idx) => {
      map[String(w.ward_code)] = { ...w, rank: idx + 1, totalWards }
    })
    return map
  }, [opportunityData.rows])

  const sectorOptions = useMemo(() => {
    const feats = geoData.companies?.features
    if (!Array.isArray(feats)) return []
    return [
      ...new Set(
        feats.flatMap((f) => {
          const p = f.properties || {}
          if (Array.isArray(p.sectors) && p.sectors.length) return p.sectors.filter(Boolean)
          return p.sector ? [p.sector] : []
        })
      ),
    ].sort((a, b) => a.localeCompare(b, 'vi'))
  }, [geoData.companies])

  const radiusAnalysis = useMemo(
    () => (radiusCenter ? analyzeRadius(radiusCenter, radiusKm, geoData) : null),
    [radiusCenter, radiusKm, geoData]
  )

  const searchResults = useMemo(
    () => searchFeatures(geoData, query, searchType, 10),
    [geoData, query, searchType]
  )

  function selectResult(item) {
    setQuery('')
    setSearchIdx(0)
    setExpanded(false)
    ensureLayerVisible(item.type)
    setSelectedFeature({ type: item.type, feature: item.feature })
    setTarget({ type: item.type, feature: item.feature, ts: Date.now() })
  }

  function handleSelectWard(wardCode) {
    const f = geoData.wards?.features?.find((feat) => String(feat.properties?.ward_code) === String(wardCode))
    if (!f) return
    setExpanded(false)
    ensureLayerVisible('wards')
    setSelectedFeature({ type: 'wards', feature: f })
    setTarget({ type: 'wards', feature: f, ts: Date.now() })
  }

  function handleToggleCompareWard(wardCode) {
    const code = String(wardCode)
    setCompareWardCodes((prev) => {
      if (prev.includes(code)) return prev.filter((c) => c !== code)
      if (prev.length >= 3) return prev
      return [...prev, code]
    })
  }

  function handleStartRadiusAt(center) {
    setPickMode(false)
    setExpanded(false)
    setRadiusCenter(center)
    setActiveTab('decision')
    setDecisionSubTab('radius')
    setCollapsed(false)
  }

  function handleTogglePickMode() {
    setPickMode((v) => {
      const next = !v
      if (next) setExpanded(false)
      return next
    })
  }

  function handlePickPoint(center) {
    setPickMode(false)
    setRadiusCenter(center)
  }

  function handleSetFilter(nextFilter) {
    if (
      (nextFilter.companies && nextFilter.companies !== filter.companies) ||
      (nextFilter.companySize && nextFilter.companySize !== filter.companySize)
    ) {
      ensureLayerVisible('companies')
    }
    if (nextFilter.pois && nextFilter.pois !== filter.pois) {
      ensureLayerVisible('pois')
    }
    setFilter(nextFilter)
  }

  function handleSelectSectorChart(sector) {
    if (sector) ensureLayerVisible('companies')
    setFilter((prev) => ({
      ...prev,
      companies: !sector || prev.companies === sector ? '' : sector,
    }))
  }

  function handleSelectCategoryChart(cat) {
    if (cat) ensureLayerVisible('pois')
    setFilter((prev) => ({
      ...prev,
      pois: !cat || prev.pois === cat ? '' : cat,
    }))
  }

  function handleExecuteAiAction(action) {
    if (!action) return
    if (action.type === 'color_opportunity') {
      if (action.preset) setOpportunityPreset(action.preset)
      ensureLayerVisible('wards')
      setMetric('opportunity')
      setExpanded(false)
    } else if (action.type === 'compare_wards' && Array.isArray(action.ward_codes)) {
      setCompareWardCodes(action.ward_codes.map(String).slice(0, 3))
      setActiveTab('decision')
      setDecisionSubTab('compare')
    } else if (action.type === 'filter_sector' && action.sector) {
      ensureLayerVisible('companies')
      setFilter((prev) => ({ ...prev, companies: action.sector }))
      setExpanded(false)
    } else if (action.type === 'fly_ward' && action.ward_code) {
      handleSelectWard(action.ward_code)
    }
  }

  useEffect(() => {
    const onPopState = () => {
      setTarget(null)
      setSelectedFeature(null)
      setView(resolveInitialView())
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  function navigateView(nextView, targetTab) {
    setTarget(null)
    setSelectedFeature(null)
    setView(nextView)
    if (targetTab) {
      setActiveTab(targetTab)
      setCollapsed(false)
      setExpanded(false)
    }
    if (nextView === 'home' || nextView === 'docs' || nextView === 'culture' || nextView === 'market') {
      window.scrollTo({ top: 0, behavior: 'auto' })
    }
    const url = new URL(window.location.href)
    if (nextView === 'home') url.searchParams.delete('view')
    else url.searchParams.set('view', nextView)
    window.history.pushState({ view: nextView }, '', url.pathname + url.search + url.hash)
  }

  function handleOpenMarket(sub = 'screening') {
    setMarketSubTab(sub)
    navigateView('market')
  }

  function handleLocateWardFromMarket(wardCode) {
    const f = geoData.wards?.features?.find((feat) => String(feat.properties?.ward_code) === String(wardCode))
    if (!f) return
    setView('map')
    setExpanded(false)
    setCollapsed(typeof window !== 'undefined' && window.innerWidth <= 680)
    ensureLayerVisible('wards')
    setSelectedFeature({ type: 'wards', feature: f })
    setTarget({ type: 'wards', feature: f, ts: Date.now() })
    const url = new URL(window.location.href)
    url.searchParams.set('view', 'map')
    window.history.pushState({ view: 'map' }, '', url.pathname + url.search + url.hash)
  }

  function handleOpenMapWithFilter({ sector, colorOpportunity } = {}) {
    if (colorOpportunity) {
      ensureLayerVisible('wards')
      setMetric('opportunity')
    }
    if (sector) {
      ensureLayerVisible('companies')
      setFilter((prev) => ({ ...prev, companies: sector }))
    }
    navigateView('map', 'map')
  }

  function handleLocateCulture(item) {
    if (!item?.coords) return
    const feature = {
      type: 'Feature',
      geometry: { type: 'Point', coordinates: item.coords },
      properties: { ...item },
    }
    setView('map')
    setExpanded(false)
    if (typeof window !== 'undefined' && window.innerWidth <= 680) {
      setCollapsed(true)
    } else {
      setCollapsed(false)
    }
    setSelectedFeature({ type: 'culture', feature })
    setTarget({ type: 'culture', feature, ts: Date.now() })
    const url = new URL(window.location.href)
    url.searchParams.set('view', 'map')
    window.history.pushState({ view: 'map' }, '', url.pathname + url.search + url.hash)
  }

  const mainClass = [collapsed && !expanded ? 'collapsed' : '', expanded ? 'expanded' : ''].filter(Boolean).join(' ')

  return (
    <div className={`app ${view === 'map' ? 'view-map' : 'view-editorial'}`}>
      <header className="site-header">
        <div className="header-left">
          <button
            type="button"
            className="brand-home"
            aria-label="Về trang chủ Hưng Yên như thế mới là Hưng Yên"
            aria-current={view === 'home' ? 'page' : undefined}
            onClick={() => navigateView('home')}
          >
            <BrandLogo size={34} />
            <div className="brand-text">
              <span className="brand-title">Hưng Yên như thế mới là Hưng Yên</span>
              <small>MARKET RESEARCH</small>
            </div>
          </button>

          <nav className="header-nav" aria-label="Điều hướng chính">
            <button
              type="button"
              className={`nav-docs-btn ${view === 'market' ? 'active' : ''}`}
              aria-current={view === 'market' ? 'page' : undefined}
              onClick={() => handleOpenMarket('screening')}
            >
              <Icon name="market" />
              <span>Thị trường</span>
            </button>

            <button
              type="button"
              className={`nav-docs-btn ${view === 'culture' ? 'active' : ''}`}
              aria-current={view === 'culture' ? 'page' : undefined}
              onClick={() => navigateView('culture')}
            >
              <Icon name="landmark" />
              <span>Văn hóa</span>
            </button>

            <button
              type="button"
              className={`nav-docs-btn ${view === 'docs' ? 'active' : ''}`}
              aria-current={view === 'docs' ? 'page' : undefined}
              onClick={() => navigateView('docs')}
            >
              <Icon name="docs" />
              <span>Docs</span>
            </button>
          </nav>
        </div>

        {view === 'map' && (
          <div className="search">
            <Icon name="search" />
            <input
              id="map-search-input"
              name="map-search"
              type="search"
              aria-label="Tìm trên bản đồ"
              placeholder="Tìm xã, công ty, PoI, đường…"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setSearchIdx(0)
              }}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  setQuery('')
                  setSearchIdx(0)
                } else if (event.key === 'ArrowDown' && searchResults.length) {
                  event.preventDefault()
                  setSearchIdx((i) => (i + 1) % searchResults.length)
                } else if (event.key === 'ArrowUp' && searchResults.length) {
                  event.preventDefault()
                  setSearchIdx((i) => (i - 1 + searchResults.length) % searchResults.length)
                } else if (event.key === 'Enter' && searchResults.length) {
                  event.preventDefault()
                  selectResult(searchResults[Math.min(searchIdx, searchResults.length - 1)])
                }
              }}
            />
            {query.trim() && (
              <div className="results" role="listbox" aria-label="Kết quả tìm kiếm">
                <div className="search-pills">
                  {SEARCH_TYPES.map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      className={`pill sm ${searchType === id ? 'active' : ''}`}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => { setSearchType(id); setSearchIdx(0) }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {searchResults.map((item, index) => (
                  <button
                    key={item.id}
                    type="button"
                    role="option"
                    aria-selected={index === searchIdx}
                    className={`result-item ${index === searchIdx ? 'active' : ''}`}
                    onMouseEnter={() => setSearchIdx(index)}
                    onClick={() => selectResult(item)}
                  >
                    <strong>{item.name}</strong>
                    <small>{item.subtitle}</small>
                  </button>
                ))}
                {!searchResults.length && <p className="empty-result">Không có kết quả phù hợp</p>}
              </div>
            )}
          </div>
        )}

        <div className="header-right">
          {view !== 'map' ? (
            <button
              type="button"
              className="header-cta-map"
              aria-label="Mở bản đồ"
              title="Mở bản đồ"
              onClick={() => navigateView('map')}
            >
              <Icon name="map" />
              <span>Mở bản đồ</span>
            </button>
          ) : (
            <span className="dataset">{boundaries ? previewLabel : samples ? 'Hưng Yên · Demo' : manifest?.province?.name || 'Tỉnh Hưng Yên'}</span>
          )}
        </div>
      </header>

      {view === 'home' && (
        <LandingPage
          manifest={manifest}
          geoData={geoData}
          onOpenMap={(tab = 'map') => navigateView('map', tab)}
          onOpenCulture={() => navigateView('culture')}
          onOpenDocs={() => navigateView('docs')}
        />
      )}

      {view === 'market' && (
        <MarketPanel
          geoData={geoData}
          loading={loading}
          subTab={marketSubTab}
          setSubTab={setMarketSubTab}
          opportunityPreset={opportunityPreset}
          setOpportunityPreset={setOpportunityPreset}
          opportunityData={opportunityData}
          sectorOptions={sectorOptions}
          compareWardCodes={compareWardCodes}
          onToggleCompareWard={handleToggleCompareWard}
          onSetCompareWards={setCompareWardCodes}
          onLocateWard={handleLocateWardFromMarket}
          onOpenMapWithFilter={handleOpenMapWithFilter}
          onSelectSectorChart={handleSelectSectorChart}
          onSelectCategoryChart={(cat) => {
            handleSelectCategoryChart(cat)
            if (cat) navigateView('map', 'map')
          }}
        />
      )}

      {view === 'culture' && (
        <CulturePanel
          onLocateOnMap={handleLocateCulture}
          onOpenMap={(tab = 'map') => navigateView('map', tab)}
        />
      )}

      {view === 'docs' && (
        <DocsPanel
          manifest={manifest}
          geoData={geoData}
          onOpenMap={(tab = 'map') => navigateView('map', tab)}
        />
      )}

      {view === 'map' && (
        <main className={mainClass}>
          <SidePanel
            collapsed={collapsed && !expanded}
            expanded={expanded}
            onToggleExpanded={() => {
              setCollapsed(false)
              setExpanded((v) => !v)
            }}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            decisionSubTab={decisionSubTab}
            setDecisionSubTab={setDecisionSubTab}
            samples={samples}
            manifest={manifest}
            geoData={geoData}
            loading={loading}
            errors={errors}
            retry={retry}
            visibleIds={visibleIds}
            toggleLayer={toggleLayer}
            metric={metric}
            setMetric={setMetric}
            filter={filter}
            setFilter={handleSetFilter}
            opportunityPreset={opportunityPreset}
            setOpportunityPreset={setOpportunityPreset}
            opportunityData={opportunityData}
            compareWardCodes={compareWardCodes}
            onToggleCompareWard={handleToggleCompareWard}
            onSelectWard={handleSelectWard}
            pickMode={pickMode}
            onTogglePickMode={handleTogglePickMode}
            radiusKm={radiusKm}
            setRadiusKm={setRadiusKm}
            radiusAnalysis={radiusAnalysis}
            onClearRadius={() => setRadiusCenter(null)}
            onSelectSectorChart={handleSelectSectorChart}
            onSelectCategoryChart={handleSelectCategoryChart}
            apiBase={base}
            selectedFeature={selectedFeature}
            onExecuteAiAction={handleExecuteAiAction}
            onOpenMarket={handleOpenMarket}
          />
          <div className="map-wrap" hidden={expanded}>
            <button
              type="button"
              className="collapse"
              aria-label={collapsed ? 'Mở bảng điều khiển' : 'Thu gọn bảng điều khiển'}
              onClick={() => setCollapsed(!collapsed)}
            >
              <span className="collapse-desktop" aria-hidden="true">{collapsed ? '›' : '‹'}</span>
              <span className="collapse-mobile" aria-hidden="true">{collapsed ? '▼ Mở bảng' : '▲ Ẩn bảng'}</span>
            </button>
            <MapView
              layers={layers}
              geoData={geoData}
              visibleIds={visibleIds}
              metric={metric}
              filter={filter}
              opportunityScores={opportunityData.byCode}
              wardSummaryByCode={wardSummaryByCode}
              target={target}
              selectedFeature={selectedFeature}
              radiusAnalysis={radiusAnalysis}
              pickMode={pickMode}
              onCancelPick={() => setPickMode(false)}
              onPickPoint={handlePickPoint}
              onSelectFeature={setSelectedFeature}
              onStartRadiusAt={handleStartRadiusAt}
              onToggleCompareWard={handleToggleCompareWard}
              compareWardCodes={compareWardCodes}
              activePoiFilter={filter.pois || ''}
              onQuickFilterPoi={handleSelectCategoryChart}
              boundaries={boundaries}
              onConsumeTarget={() => setTarget(null)}
              onResetTarget={() => {
                setTarget(null)
                setSelectedFeature(null)
              }}
            />
          </div>
        </main>
      )}
    </div>
  )
}
