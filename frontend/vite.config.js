import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { readFile } from 'node:fs/promises'

// Chỉ dùng cho dev:samples. Không trộn các tọa độ mẫu ở Hà Nội vào bản đồ Hưng Yên.
function demoLayers(wards) {
  const centers = {
    '11953': [106.0681, 20.6602], // Phố Hiến
    '12019': [105.9271, 20.9298], // Văn Giang
    '12103': [106.0838, 20.9523], // Mỹ Hào
    '12142': [106.0955, 20.8192], // Ân Thi
    '12472': [106.3321, 20.6544], // Quỳnh Phụ
    '12586': [106.2334, 20.5814], // Hưng Hà
    '12970': [106.4989, 20.4229], // Tiền Hải
    '13225': [106.3115, 20.4880], // Thái Bình
  }
  // Tách vị trí doanh nghiệp khỏi điểm tiện ích để các ký hiệu không che nhau khi xem toàn tỉnh.
  const businessSites = {
    '12073': [106.0471, 20.872], // Yên Mỹ
    '12205': [105.9686, 20.8155], // Khoái Châu
    '12694': [106.3973, 20.5773], // Bắc Đông Hưng
    '13075': [106.439, 20.382], // Kiến Xương
    '13192': [106.2585, 20.4494], // Vũ Thư
  }
  const roads = [], pois = [], companies = []
  const feature = (type, coordinates, properties) => ({
    type: 'Feature', geometry: { type, coordinates }, properties: { ...properties, demo: true },
  })
  for (const { properties: { ward_code, name } } of wards.features) {
    const address = name + ', Hưng Yên'
    const area = name.replace(/^(Xã|Phường) /, '')
    if (businessSites[ward_code]) {
      const sector = ['Thương mại', 'Sản xuất', 'Dịch vụ'][companies.length % 3]
      companies.push(feature('Point', businessSites[ward_code], {
        name: 'Doanh nghiệp minh họa · ' + area, company_id: 'demo-' + ward_code,
        address, ward_code, sector, geocode_status: 'approximate',
      }))
    }
    const point = centers[ward_code]
    if (!point) continue
    const [x, y] = point
    const school = roads.length % 2 === 0
    roads.push(feature('LineString', [[x - 0.009, y - 0.004], point, [x + 0.009, y + 0.002]], {
      name: 'Tuyến minh họa · ' + area, osm_id: 'demo-road-' + ward_code, is_alley: false, highway: 'residential',
    }))
    pois.push(feature('Point', [x - 0.007, y + 0.007], {
      name: (school ? 'Trường học' : 'Trạm y tế') + ' minh họa · ' + area,
      osm_id: 'demo-poi-' + ward_code, category: school ? 'education' : 'health', address, ward_code,
    }))
  }
  const collection = features => ({ type: 'FeatureCollection', features })
  return { roads: collection(roads), pois: collection(pois), companies: collection(companies) }
}

const sampleApi = {
  name: 'sample-layers',
  async configureServer(server) {
    const read = async path => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'))
    const manifest = await read('../data/samples/layers.json')
    const province = await read('../data/processed/province.geojson')
    const wards = await read('../data/processed/wards.geojson')
    const data = { province, wards, ...demoLayers(wards) }
    const { province_code: code, name } = province.features[0].properties
    manifest.province = { code, name }
    manifest.updatedAt = null
    const routes = new Map()
    for (const layer of manifest.layers) {
      const collection = data[layer.id]
      layer.featureCount = collection.features.length
      layer.geometryTypes = [...new Set(collection.features.map(f => f.geometry.type))]
      layer.fields = Object.keys(collection.features[0].properties)
      routes.set(layer.url, JSON.stringify(collection))
    }
    routes.set('/api/layers', JSON.stringify(manifest))
    server.middlewares.use((req, res, next) => {
      const body = routes.get(req.url.split('?')[0])
      if (!body || req.method !== 'GET') return next()
      res.setHeader('Content-Type', 'application/json; charset=utf-8')
      res.end(body)
    })
  },
}

export default defineConfig(({ mode }) => ({
  // Cho phép đổi thư mục cache khi node_modules được tạo bởi user khác.
  // Mặc định vẫn giữ hành vi chuẩn của Vite.
  cacheDir: process.env.VITE_CACHE_DIR || 'node_modules/.vite',
  plugins: [react(), mode === 'samples' && sampleApi],
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
}))
