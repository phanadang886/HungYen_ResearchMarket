import { useState } from 'react'
import Icon from './Icon.jsx'
import DecisionPanel from './DecisionPanel.jsx'
import AiPanel from './AiPanel.jsx'
import { SummaryKpis, TopPopulationChart, CompanySectorChart, PoiCategoryChart } from './Charts.jsx'
import { POI_LABELS, SIZE_TIER_LABELS } from '../map/layers.js'

const TABS = [
  ['map', 'layers', 'Bản đồ'],
  ['decision', 'compass', 'Khám phá'],
  ['ai', 'sparkle', 'AI'],
  ['stats', 'stats', 'Thống kê'],
]

const METRIC_OPTIONS = [
  ['density', 'Mật độ'],
  ['population', 'Dân số'],
  ['opportunity', 'Cơ hội'],
  ['basic', 'Cơ bản'],
]

const STAT_TABS = [
  ['pop', 'Dân số'],
  ['company', 'Doanh nghiệp'],
  ['poi', 'PoI'],
]

export default function SidePanel({
  collapsed, expanded, onToggleExpanded,
  activeTab, setActiveTab,
  decisionSubTab, setDecisionSubTab,
  samples, manifest, geoData, loading, errors, retry,
  visibleIds, toggleLayer, metric, setMetric, filter, setFilter,
  opportunityPreset, setOpportunityPreset, opportunityData,
  compareWardCodes, onToggleCompareWard, onSelectWard,
  pickMode, onTogglePickMode, radiusKm, setRadiusKm, radiusAnalysis, onClearRadius,
  onSelectSectorChart, onSelectCategoryChart,
  apiBase, selectedFeature, onExecuteAiAction, onOpenMarket,
}) {
  const [statTab, setStatTab] = useState('pop')
  const layers = manifest?.layers ?? []
  const isActive = (id) => visibleIds?.has(id) && !!geoData[id]
  const activeFilterCount = Object.values(filter || {}).filter(Boolean).length

  const sortedWards = (geoData.wards?.features ?? [])
    .map((f) => ({ code: String(f.properties?.ward_code || ''), name: f.properties?.name || '' }))
    .filter((w) => w.code && w.name)
    .sort((a, b) => a.name.localeCompare(b.name, 'vi'))

  const poiOptions = geoData.pois
    ? [...new Set(geoData.pois.features.map((f) => f.properties?.category).filter(Boolean))]
      .sort((a, b) => (POI_LABELS[a] || a).localeCompare(POI_LABELS[b] || b, 'vi'))
    : []

  const sectorOptions = geoData.companies
    ? [
        ...new Set(
          geoData.companies.features.flatMap((f) => {
            const p = f.properties || {}
            if (Array.isArray(p.sectors) && p.sectors.length) return p.sectors.filter(Boolean)
            return p.sector ? [p.sector] : []
          })
        ),
      ].sort((a, b) => a.localeCompare(b, 'vi'))
    : []

  const sizeTierCounts = geoData.companies
    ? geoData.companies.features.reduce((acc, f) => {
        const p = f.properties || {}
        const key = p.size_tier || 'unclassified'
        acc[key] = (acc[key] || 0) + 1
        if (p.public_employees || p.public_revenue_or_capital) {
          acc.has_public_scale = (acc.has_public_scale || 0) + 1
        }
        return acc
      }, {})
    : {}

  return (
    <aside aria-label="Bảng điều khiển Market Research" hidden={collapsed}>
      <div className="panel-inner">
        <div className="panel-top">
          <nav className="tab-nav cols-4" role="tablist" aria-label="Chức năng chính">
            {TABS.map(([id, icon, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={activeTab === id}
                aria-pressed={activeTab === id}
                className={id === 'ai' ? 'ai-tab-btn' : ''}
                onClick={() => setActiveTab(id)}
              >
                <Icon name={icon} />
                <span>{label}</span>
              </button>
            ))}
          </nav>

          <button
            type="button"
            className={`panel-expand-btn ${expanded ? 'active' : ''}`}
            aria-label={expanded ? 'Đóng toàn trang, mở bản đồ' : 'Phóng to toàn màn hình (đóng bản đồ)'}
            aria-pressed={expanded}
            title={expanded ? 'Mở lại bản đồ' : 'Phóng to thành giao diện web đầy đủ (đóng bản đồ)'}
            onClick={onToggleExpanded}
          >
            {expanded ? (
              <>
                <Icon name="map" />
                <span>Mở bản đồ</span>
              </>
            ) : (
              <Icon name="expand" />
            )}
          </button>
        </div>

        {loading && <p className="status-msg" role="status">Đang tải {manifest ? 'dữ liệu…' : 'danh mục…'}</p>}
        {!!Object.keys(errors).length && (
          <p className="status-msg" role="alert">Không tải được {Object.values(errors).join(', ')}. <button type="button" onClick={retry}>Thử lại</button></p>
        )}
        {manifest && !layers.length && (
          <p className="status-msg">Chưa có lớp dữ liệu. <button type="button" onClick={retry}>Tải lại</button></p>
        )}

        {/* TAB 1: BẢN ĐỒ */}
        {activeTab === 'map' && (
          <div className={`map-tab ${expanded ? 'expanded-grid' : ''}`}>
            <div className="layers-card">
              {layers.map(({ id, name, featureCount }) => (
                <div className="layer compact" key={id}>
                  <div className="row">
                    <span className={'icon sm ' + id}><Icon name={id} /></span>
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
                    <div className="metric-pills" role="group" aria-label="Tô màu theo">
                      {METRIC_OPTIONS.map(([val, lbl]) => (
                        <button
                          key={val}
                          type="button"
                          className={`pill xs ${metric === val ? 'active' : ''}`}
                          aria-pressed={metric === val}
                          onClick={() => setMetric(val)}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {(geoData.pois || geoData.companies || sortedWards.length > 0) && (
              <section className="compact-section">
                <div className="dp-title-row">
                  <h3><Icon name="filter" />Bộ lọc</h3>
                  {activeFilterCount > 0 && (
                    <button type="button" className="clear-chip" onClick={() => setFilter({})}>
                      Đặt lại ({activeFilterCount}) ×
                    </button>
                  )}
                </div>

                <div className="filter-grid">
                  {geoData.pois && (
                    <select
                      id="filter-pois"
                      name="filter-pois"
                      aria-label="Loại tiện ích PoI"
                      value={filter.pois || ''}
                      onChange={(e) => setFilter({ ...filter, pois: e.target.value })}
                    >
                      <option value="">Tất cả PoI</option>
                      {poiOptions.map((value) => (
                        <option key={value} value={value}>{POI_LABELS[value] || value}</option>
                      ))}
                    </select>
                  )}
                  {geoData.companies && (
                    <select
                      id="filter-companies"
                      name="filter-companies"
                      aria-label="Ngành nghề doanh nghiệp"
                      value={filter.companies || ''}
                      onChange={(e) => setFilter({ ...filter, companies: e.target.value })}
                    >
                      <option value="">Tất cả ngành</option>
                      {sectorOptions.map((value) => (
                        <option key={value} value={value}>{value}</option>
                      ))}
                    </select>
                  )}
                </div>

                {sortedWards.length > 0 && (
                  <select
                    id="filter-ward"
                    name="filter-ward"
                    aria-label="Lọc theo Xã / Phường"
                    className="filter-ward-select"
                    value={filter.ward_code || ''}
                    onChange={(e) => setFilter({ ...filter, ward_code: e.target.value })}
                  >
                    <option value="">Toàn tỉnh ({sortedWards.length} xã/phường)</option>
                    {sortedWards.map((w) => (
                      <option key={w.code} value={w.code}>{w.name}</option>
                    ))}
                  </select>
                )}

                {geoData.companies && (
                  <select
                    id="filter-company-size"
                    name="filter-company-size"
                    aria-label="Quy mô doanh nghiệp"
                    className="filter-ward-select"
                    value={filter.companySize || ''}
                    onChange={(e) => setFilter({ ...filter, companySize: e.target.value })}
                  >
                    <option value="">Tất cả quy mô DN</option>
                    <option value="has_public_scale">
                      Có nhân sự / doanh thu công khai ({(sizeTierCounts.has_public_scale || 0).toLocaleString('vi-VN')})
                    </option>
                    {Object.entries(SIZE_TIER_LABELS).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label} ({(sizeTierCounts[key] || 0).toLocaleString('vi-VN')})
                      </option>
                    ))}
                    <option value="unclassified">
                      Chưa công khai quy mô ({(sizeTierCounts.unclassified || 0).toLocaleString('vi-VN')})
                    </option>
                  </select>
                )}
              </section>
            )}
            {samples && <p className="hint-line">Chế độ dữ liệu minh họa.</p>}
          </div>
        )}

        {/* TAB 2: KHÁM PHÁ */}
        {activeTab === 'decision' && (
          <DecisionPanel
            wardsGeo={geoData.wards}
            expanded={expanded}
            subTab={decisionSubTab}
            setSubTab={setDecisionSubTab}
            opportunityPreset={opportunityPreset}
            setOpportunityPreset={setOpportunityPreset}
            opportunityData={opportunityData}
            metric={metric}
            setMetric={setMetric}
            compareWardCodes={compareWardCodes}
            onToggleCompareWard={onToggleCompareWard}
            onSelectWard={onSelectWard}
            pickMode={pickMode}
            onTogglePickMode={onTogglePickMode}
            radiusKm={radiusKm}
            setRadiusKm={setRadiusKm}
            radiusAnalysis={radiusAnalysis}
            onClearRadius={onClearRadius}
            onOpenMarket={onOpenMarket}
          />
        )}

        {/* TAB 3: AI (CHIẾN LƯỢC + HỎI ĐÁP) */}
        {activeTab === 'ai' && (
          <AiPanel
            apiBase={apiBase}
            expanded={expanded}
            opportunityPreset={opportunityPreset}
            sectorOptions={sectorOptions}
            compareWardCodes={compareWardCodes}
            selectedFeature={selectedFeature}
            radiusAnalysis={radiusAnalysis}
            onSelectWard={onSelectWard}
            onExecuteAiAction={onExecuteAiAction}
          />
        )}

        {/* TAB 4: THỐNG KÊ */}
        {activeTab === 'stats' && (
          <div className="stats-tab">
            <SummaryKpis wardsGeo={geoData.wards} companiesGeo={geoData.companies} poisGeo={geoData.pois} />

            {expanded ? (
              <div className="stats-full-grid">
                <div className="stats-card">
                  <TopPopulationChart wardsGeojson={geoData.wards} height={310} onSelectWard={onSelectWard} />
                </div>
                <div className="stats-card">
                  <CompanySectorChart
                    companiesGeo={geoData.companies}
                    activeSector={filter.companies || ''}
                    onSelectSector={onSelectSectorChart}
                    height={310}
                  />
                </div>
                <div className="stats-card">
                  <PoiCategoryChart
                    poisGeo={geoData.pois}
                    activeCategory={filter.pois || ''}
                    onSelectCategory={onSelectCategoryChart}
                    height={280}
                  />
                </div>
              </div>
            ) : (
              <>
                <div className="sub-tabs" role="tablist" aria-label="Chọn biểu đồ">
                  {STAT_TABS.map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={statTab === id}
                      className={statTab === id ? 'active' : ''}
                      onClick={() => setStatTab(id)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <p className="interactive-badge">Bấm cột để lọc / định vị</p>
                {statTab === 'pop' && (
                  <TopPopulationChart wardsGeojson={geoData.wards} height={270} onSelectWard={onSelectWard} />
                )}
                {statTab === 'company' && (
                  <CompanySectorChart
                    companiesGeo={geoData.companies}
                    activeSector={filter.companies || ''}
                    onSelectSector={onSelectSectorChart}
                    height={270}
                  />
                )}
                {statTab === 'poi' && (
                  <PoiCategoryChart
                    poisGeo={geoData.pois}
                    activeCategory={filter.pois || ''}
                    onSelectCategory={onSelectCategoryChart}
                    height={250}
                  />
                )}
              </>
            )}
          </div>
        )}
        {expanded && (
          <div className="mobile-back-map-bar">
            <button type="button" className="mobile-back-map-btn" onClick={onToggleExpanded}>
              <Icon name="map" />
              <span>Mở bản đồ</span>
            </button>
          </div>
        )}
      </div>
    </aside>
  )
}
