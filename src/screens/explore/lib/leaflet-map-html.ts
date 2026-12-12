/** Một căn trên bản đồ: toạ độ lấy từ địa chỉ (`query`) qua Nominatim của OpenStreetMap. */
export interface LeafletMarker {
  id: string
  label: string
  query: string
}

export interface LeafletMapData {
  center: { latitude: number; longitude: number }
  markers: LeafletMarker[]
}

/** Tin nhắn WebView gửi về cho app React Native. */
export type LeafletMapMessage =
  | { type: 'select'; id: string }
  | { type: 'ready' }
  | { type: 'tile_error' }
  | { type: 'error'; reason?: string }

export function parseLeafletMapMessage(raw: string): LeafletMapMessage | null {
  try {
    const value = JSON.parse(raw) as {
      type?: unknown
      id?: unknown
      reason?: unknown
    }
    if (value.type === 'select' && typeof value.id === 'string') {
      return { type: 'select', id: value.id }
    }
    if (value.type === 'ready' || value.type === 'tile_error') {
      return { type: value.type }
    }
    if (value.type === 'error') {
      return typeof value.reason === 'string'
        ? { type: 'error', reason: value.reason }
        : { type: 'error' }
    }
    return null
  } catch {
    return null
  }
}

/** JSON nhúng vào <script>: chặn `</script>` trong dữ liệu người dùng. */
export function toScriptJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}

const LEAFLET_VERSION = '1.9.4'

/**
 * Trang bản đồ Leaflet + OpenStreetMap chạy trong WebView: miễn phí, không cần API key.
 * Địa chỉ được đổi ra toạ độ bằng Nominatim, tuần tự ~1 yêu cầu/giây theo chính sách
 * sử dụng của OSM, và lưu cache trong localStorage của WebView để lần sau không gọi lại.
 */
export function buildLeafletMapHtml(data: LeafletMapData): string {
  return `<!doctype html>
<html><head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
<link rel="stylesheet" href="https://unpkg.com/leaflet@${LEAFLET_VERSION}/dist/leaflet.css" />
<script src="https://unpkg.com/leaflet@${LEAFLET_VERSION}/dist/leaflet.js"></script>
<style>
  html, body, #map { height: 100%; margin: 0; background: #E5E9F0; }
  .price { background: #C65A3A; color: #fff; border: 1px solid #fff; border-radius: 999px;
    padding: 2px 8px; font: 700 10px system-ui, sans-serif; white-space: nowrap;
    box-shadow: 0 2px 6px rgba(0,0,0,.25); transform: translate(-50%, -50%); display: inline-block; }
</style>
</head><body>
<div id="map"></div>
<script>
(function () {
  function post(msg) {
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(msg));
  }
  if (typeof window.L === 'undefined') {
    post({ type: 'error', reason: 'leaflet_unavailable' });
    return;
  }
  var map = L.map('map', { zoomControl: false }).setView([0, 0], 12);
  // Gạch CARTO (dữ liệu OpenStreetMap): không chặn WebView thiếu Referer như máy chủ gạch chính của OSM.
  var tiles = L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
    subdomains: 'abcd',
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors &copy; CARTO'
  }).addTo(map);
  var tileErrors = 0;
  var tileLoaded = false;
  tiles.on('tileload', function () {
    if (!tileLoaded) { tileLoaded = true; post({ type: 'ready' }); }
  });
  tiles.on('tileerror', function () {
    tileErrors++;
    if (!tileLoaded && tileErrors >= 2) { post({ type: 'tile_error' }); }
  });
  var layer = L.layerGroup().addTo(map);
  var generation = 0;
  function cached(query) {
    try { var v = localStorage.getItem('geo:' + query); return v ? JSON.parse(v) : undefined; }
    catch (e) { return undefined; }
  }
  function remember(query, point) {
    try { localStorage.setItem('geo:' + query, JSON.stringify(point)); } catch (e) {}
  }
  function geocode(query) {
    var hit = cached(query);
    if (hit !== undefined) return Promise.resolve({ point: hit, fromCache: true });
    var url = 'https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=vn&q='
      + encodeURIComponent(query);
    return fetch(url, { headers: { 'Accept-Language': 'vi' } })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (rows) {
        var point = rows && rows[0] ? [Number(rows[0].lat), Number(rows[0].lon)] : null;
        remember(query, point);
        return { point: point, fromCache: false };
      })
      .catch(function () { return { point: null, fromCache: false }; });
  }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function addMarker(m, point) {
    var icon = L.divIcon({ className: '', html: '<span class="price"></span>', iconSize: null });
    var marker = L.marker(point, { icon: icon }).addTo(layer);
    marker.getElement().querySelector('.price').textContent = m.label;
    marker.on('click', function () { post({ type: 'select', id: m.id }); });
  }
  async function render(data) {
    var mine = ++generation;
    layer.clearLayers();
    map.setView([data.center.latitude, data.center.longitude], 12);
    var bounds = [];
    for (var i = 0; i < data.markers.length; i++) {
      if (mine !== generation) return;
      var m = data.markers[i];
      var result = await geocode(m.query);
      if (mine !== generation) return;
      if (result.point) { addMarker(m, result.point); bounds.push(result.point); }
      if (!result.fromCache) await wait(1100);
    }
    if (bounds.length > 1) map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 });
    else if (bounds.length === 1) map.setView(bounds[0], 15);
  }
  window.__renderExploreMap = render;
  render(${toScriptJson(data)});
})();
</script>
</body></html>`
}
