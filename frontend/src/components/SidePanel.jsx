import Icon from './Icon.jsx'
import DecisionPanel from './DecisionPanel.jsx'
import DocsPanel from './DocsPanel.jsx'
import { SummaryKpis, TopPopulationChart, CompanySectorChart, PoiCategoryChart } from './Charts.jsx'
import { POI_LABELS } from '../map/layers.js'

const TABS = [
  ['map', 'layers', 'Bản đồ'],
  ['decision', 'compass', 'Khám phá'],
  ['stats', 'stats', 'Thống kê'],
  ['docs', 'docs', 'Docs'],
]

const FILTERS = [
  ['pois', 'category', 'Loại tiện ích', 'Tất cả tiện ích'],
  ['companies', 'sector', 'Ngành nghề', 'Tất cả ngành nghề'],
]

export default function SidePanel({
  collapsed, wide, onToggleWide,
  activeTab, setActiveTab,
  samples, manifest, geoData, loading, errors, retry,
  visibleIds, toggleLayer, metric, setMetric, filter, setFilter,
  opportunityPreset, setOpportunityPreset, opportunityData,
  compareWardCodes, onToggleCompareWard, onSelectWard,
  pickMode, setPickMode, radiusKm, setRadiusKm, radiusAnalysis, onClearRadius,
  onSelectSectorChart, onSelectCategoryChart,
}) {
  const layers = manifest?.layers ?? []
  const isActive = (id) => visibleIds?.has(id) && !!geoData[id]
  const activeLayers = layers.filter(({ id }) => isActive(id))
  const activeFilterCount = Object.values(filter || {}).filter(Boolean).length
  const sortedWards = (geoData.wards?.features ?? [])
    .map((f) => ({ code: String(f.properties?.ward_code || ''), name: f.properties?.name || '' }))
    .filter((w) => w.code && w.name)
    .sort((a, b) => a.name.localeCompare(b.name, 'vi'))

  return (
    <aside aria-label="Bảng điều khiển Market Research" hidden={collapsed}>
      <nav className="tab-nav" role="tablist" aria-label="Chức năng chính">
        {TABS.map(([id, icon, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={activeTab === id}
            aria-pressed={activeTab === id}
            onClick={() => setActiveTab(id)}
          >
            <Icon name={icon} />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      <div className="heading">
        <h2>
          {activeTab === 'map' && 'Lớp dữ liệu'}
          {activeTab === 'decision' && 'Hỗ trợ quyết định'}
          {activeTab === 'stats' && 'Thống kê tương tác'}
          {activeTab === 'docs' && 'Hướng dẫn nhanh'}
        </h2>
        <div className="heading-actions">
          {activeTab === 'map' && !!layers.length && (
            <small>{activeLayers.length}/{layers.length} bật</small>
          )}
          {onToggleWide && (
            <button
              type="button"
              className="panel-width-btn"
              aria-label={wide ? 'Thu hẹp bảng' : 'Mở rộng bảng'}
              aria-pressed={wide}
              title={wide ? 'Thu hẹp bảng điều khiển' : 'Mở rộng bảng điều khiển'}
              onClick={onToggleWide}
            >
              {wide ? '⤡' : '⤢'}
            </button>
          )}
        </div>
      </div>

      {loading && <p role="status">Đang tải {manifest ? 'dữ liệu bản đồ' : 'danh mục lớp'}…</p>}
      {!!Object.keys(errors).length && (
        <p role="alert">Không tải được {Object.values(errors).join(', ')}. <button type="button" onClick={retry}>Thử lại</button></p>
      )}
      {manifest && !layers.length && (
        <p>Danh mục chưa có lớp dữ liệu. <button type="button" onClick={retry}>Tải lại</button></p>
      )}

      {/* TAB 1: BẢN ĐỒ */}
      {activeTab === 'map' && (
        <>
          {layers.map(({ id, name, featureCount }) => (
            <div className="layer" key={id}>
              <div className="row">
                <span className={'icon ' + id}><Icon name={id} /></span>
                <span className="layer-name">
                  {name}
                  <small className="count-pill">{featureCount?.toLocaleString('vi-VN') ?? '–'}</small>
                </span>
                <input
                  id={`layer-toggle-${id}`}
                  name={`layer-toggle-${id}`}
                  type="checkbox"
                  role="switch"
                  aria-label={name}
                  disabled={!geoData[id]}
                  checked={isActive(id)}
                  onChange={() => toggleLayer(id)}
                />
              </div>
              {id === 'wards' && (
                <select
                  id="wards-metric-select"
                  name="wards-metric"
                  aria-label="Tô màu theo"
                  value={metric}
                  onChange={(e) => setMetric(e.target.value)}
                >
                  <option value="density">Tô màu: Mật độ dân số</option>
                  <option value="population">Tô màu: Dân số</option>
                  <option value="opportunity">Tô màu: Điểm cơ hội</option>
                  <option value="basic">Tô màu: Cơ bản</option>
                </select>
              )}
            </div>
          ))}

          {(FILTERS.some(([id]) => geoData[id]) || sortedWards.length > 0) && (
            <section>
              <div className="dp-title-row">
                <h3><Icon name="filter" />Bộ lọc</h3>
                {activeFilterCount > 0 && <span className="active-pill">{activeFilterCount} đang lọc</span>}
              </div>

              {FILTERS.map(([id, key, title, all]) => geoData[id] && (
                <label key={id} htmlFor={`filter-${id}`}>{title}
                  <select
                    id={`filter-${id}`}
                    name={`filter-${id}`}
                    value={filter[id] || ''}
                    onChange={(e) => setFilter({ ...filter, [id]: e.target.value })}
                  >
                    <option value="">{all}</option>
                    {[...new Set(geoData[id].features.map((f) => f.properties?.[key]).filter(Boolean))]
                      .sort((a, b) =>
                        (id === 'pois' ? (POI_LABELS[a] || a) : a).localeCompare(
                          id === 'pois' ? (POI_LABELS[b] || b) : b,
                          'vi'
                        )
                      )
                      .map((value) => (
                        <option key={value} value={value}>
                          {id === 'pois' ? (POI_LABELS[value] || value) : value}
                        </option>
                      ))}
                  </select>
                </label>
              ))}

              {sortedWards.length > 0 && (
                <label htmlFor="filter-ward">Xã / Phường
                  <select
                    id="filter-ward"
                    name="filter-ward"
                    value={filter.ward_code || ''}
                    onChange={(e) => setFilter({ ...filter, ward_code: e.target.value })}
                  >
                    <option value="">Toàn tỉnh ({sortedWards.length} xã/phường)</option>
                    {sortedWards.map((w) => (
                      <option key={w.code} value={w.code}>{w.name}</option>
                    ))}
                  </select>
                </label>
              )}

              {activeFilterCount > 0 && (
                <button type="button" className="reset" onClick={() => setFilter({})}>
                  <Icon name="reset" />Đặt lại bộ lọc
                </button>
              )}
            </section>
          )}
          {samples && <p className="hint-line" style={{ marginTop: 12 }}>Dữ liệu minh họa (chế độ demo).</p>}
        </>
      )}

      {/* TAB 2: KHÁM PHÁ (DECISION SUPPORT) */}
      {activeTab === 'decision' && (
        <DecisionPanel
          wardsGeo={geoData.wards}
          opportunityPreset={opportunityPreset}
          setOpportunityPreset={setOpportunityPreset}
          opportunityData={opportunityData}
          metric={metric}
          setMetric={setMetric}
          compareWardCodes={compareWardCodes}
          onToggleCompareWard={onToggleCompareWard}
          onSelectWard={onSelectWard}
          pickMode={pickMode}
          setPickMode={setPickMode}
          radiusKm={radiusKm}
          setRadiusKm={setRadiusKm}
          radiusAnalysis={radiusAnalysis}
          onClearRadius={onClearRadius}
        />
      )}

      {/* TAB 3: THỐNG KÊ TƯƠNG TÁC */}
      {activeTab === 'stats' && (
        <div className="stats-tab">
          <SummaryKpis wardsGeo={geoData.wards} companiesGeo={geoData.companies} poisGeo={geoData.pois} />
          <p className="interactive-badge">Bấm vào cột để lọc lớp / định vị xã</p>
          <TopPopulationChart wardsGeojson={geoData.wards} onSelectWard={onSelectWard} />
          <CompanySectorChart
            companiesGeo={geoData.companies}
            activeSector={filter.companies || ''}
            onSelectSector={onSelectSectorChart}
          />
          <PoiCategoryChart
            poisGeo={geoData.pois}
            activeCategory={filter.pois || ''}
            onSelectCategory={onSelectCategoryChart}
          />
        </div>
      )}

      {/* TAB 4: DOCS */}
      {activeTab === 'docs' && <DocsPanel manifest={manifest} />}
    </aside>
  )
}
