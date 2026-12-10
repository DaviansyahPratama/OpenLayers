import './style.css';

import { Map, View } from 'ol';
import { supabase } from './supabaseClient.js';
import TileLayer from 'ol/layer/Tile';
import VectorLayer from 'ol/layer/Vector';
import OSM from 'ol/source/OSM';
import XYZ from 'ol/source/XYZ';
import VectorSource from 'ol/source/Vector';
import GeoJSON from 'ol/format/GeoJSON.js';
import KML from 'ol/format/KML.js';
import shp from 'shpjs';
import { fromLonLat, transformExtent } from 'ol/proj';
import Feature from 'ol/Feature.js';
import Point from 'ol/geom/Point.js';
import Overlay from 'ol/Overlay.js';
import {
  Icon,
  Style,
  Stroke,
  Fill,
} from 'ol/style.js';

// ============================================================
// ASSET URLS (RESOLVED BY VITE)
// ============================================================
const gisLogo = {
  '#style1': new URL('./icon/jalan-bagus.svg', import.meta.url).href,
  '#style2': new URL('./icon/jalan-rusak.svg', import.meta.url).href,
  '#style3': new URL('./icon/sampah.svg', import.meta.url).href,
  '#style4': new URL('./icon/drainase.svg', import.meta.url).href,
  '#style5': new URL('./icon/pohon.svg', import.meta.url).href,
};

const surveyAreasUrl = new URL('./data/survey_areas.kml', import.meta.url).href;
const roadsUrl = new URL('./data/roads_kelurahan.geojson', import.meta.url).href;
const gisDataUrl = new URL('./data/gis_data.json', import.meta.url).href;
const shapefileUrl = `${import.meta.env.BASE_URL}map-pku.zip`;

// ============================================================
// 1. BASEMAP LAYER & SOURCES
// ============================================================
const CARTO_API_KEY = 'cb1_5lw0_1_b056f2e58924b897722800a5';

const basemapSources = {
  osm: new OSM(),
  'carto-light': new XYZ({
    url: `https://basemaps.cartocdn.com/rastertiles/light_all/{z}/{x}/{y}.png?key=${CARTO_API_KEY}`,
    attributions: '&copy; CARTO &copy; OpenStreetMap contributors'
  }),
  'carto-dark': new XYZ({
    url: `https://basemaps.cartocdn.com/rastertiles/dark_all/{z}/{x}/{y}.png?key=${CARTO_API_KEY}`,
    attributions: '&copy; CARTO &copy; OpenStreetMap contributors'
  }),
  'carto-voyager': new XYZ({
    url: `https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png?key=${CARTO_API_KEY}`,
    attributions: '&copy; CARTO &copy; OpenStreetMap contributors'
  }),
  satellite: new XYZ({
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attributions: 'Tiles &copy; Esri — Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community'
  })
};

const basemapLayer = new TileLayer({
  source: basemapSources.satellite
});

// ============================================================
// 2. LAYER 1: PETA PEKANBARU DARI SHAPEFILE (SHP)
// ============================================================
const shapefileSource = new VectorSource();
const shapefileLayer = new VectorLayer({
  source: shapefileSource,
  visible: true,
  style: new Style({
    fill: new Fill({ color: 'rgba(13, 110, 253, 0.12)' }),
    stroke: new Stroke({ color: '#0d6efd', width: 2.5 })
  })
});

fetch(shapefileUrl)
  .then(response => {
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.arrayBuffer();
  })
  .then(shapefileZip => shp(shapefileZip))
  .then(geojson => {
    const featureCollections = Array.isArray(geojson) ? geojson : [geojson];
    const features = featureCollections.flatMap(featureCollection =>
      new GeoJSON().readFeatures(featureCollection, {
        dataProjection: 'EPSG:4326',
        featureProjection: 'EPSG:3857'
      })
    );
    if (features.length === 0) {
      throw new Error('Shapefile tidak berisi fitur yang dapat ditampilkan.');
    }
    shapefileSource.addFeatures(features);
  })
  .catch(error => console.error('Gagal memuat shapefile Pekanbaru:', error));

const surveyAreasSource = new VectorSource();
const surveyAreaStyles = new globalThis.Map([
  ['Kelurahan suka maju', new Style({
    fill: new Fill({ color: 'rgba(78, 121, 167, 0.5)' }),
    stroke: new Stroke({ color: '#4e79a7', width: 2 })
  })],
  ['Kelurahan sukaramai', new Style({
    fill: new Fill({ color: 'rgba(242, 142, 43, 0.5)' }),
    stroke: new Stroke({ color: '#f28e2b', width: 2 })
  })],
  ['Kelurahan Tangkerang Utara', new Style({
    fill: new Fill({ color: 'rgba(89, 161, 79, 0.5)' }),
    stroke: new Stroke({ color: '#59a14f', width: 2 })
  })],
  ['Kelurahan Sail', new Style({
    fill: new Fill({ color: 'rgba(225, 87, 89, 0.5)' }),
    stroke: new Stroke({ color: '#e15759', width: 2 })
  })],
  ['Kelurahan Rintis', new Style({
    fill: new Fill({ color: 'rgba(176, 122, 161, 0.5)' }),
    stroke: new Stroke({ color: '#b07aa1', width: 2 })
  })]
]);
const surveyAreasLayer = new VectorLayer({
  source: surveyAreasSource,
  visible: true,
  style: feature => surveyAreaStyles.get(feature.get('zoneName'))
});

// ============================================================
// 5B. LAYER JARINGAN JALAN KELURAHAN (POLYLINE - OSM CLIPPED)
// ============================================================
const roadsSource = new VectorSource();
let allRoadFeatures = [];
const roadStyleCache = new globalThis.Map();

const roadStyleConfig = {
  trunk: { color: '#ea580c', width: 3.5 },
  primary: { color: '#f97316', width: 3.2 },
  secondary: { color: '#f59e0b', width: 2.6 },
  tertiary: { color: '#06b6d4', width: 2.1 },
  unclassified: { color: '#3b82f6', width: 1.5 },
  residential: { color: '#2563eb', width: 1.3 }
};

function getRoadStyle(highway) {
  const key = roadStyleConfig[highway] ? highway : 'residential';
  if (!roadStyleCache.has(key)) {
    const cfg = roadStyleConfig[key];
    roadStyleCache.set(key, [
      new Style({
        stroke: new Stroke({
          color: 'rgba(255, 255, 255, 0.7)',
          width: cfg.width + 1.4,
          lineCap: 'round',
          lineJoin: 'round'
        })
      }),
      new Style({
        stroke: new Stroke({
          color: cfg.color,
          width: cfg.width,
          lineCap: 'round',
          lineJoin: 'round'
        })
      })
    ]);
  }
  return roadStyleCache.get(key);
}

const roadsLayer = new VectorLayer({
  source: roadsSource,
  visible: true,
  style: feature => getRoadStyle(feature.get('highway'))
});

fetch(roadsUrl)
  .then(res => {
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  })
  .then(geojson => {
    allRoadFeatures = new GeoJSON().readFeatures(geojson, {
      featureProjection: 'EPSG:3857'
    });
    roadsSource.addFeatures(allRoadFeatures);
  })
  .catch(err => console.error('Gagal memuat data jalan kelurahan:', err));

// ============================================================
// 6. LAYER 5: TITIK SURVEI GIS LAPANGAN (POINT - CUSTOM SVG ICON)
// Visualisasi: Ikon pin SVG berbeda untuk 5 jenis kategori
// ============================================================
const gisDataSource = new VectorSource();
let allGisFeatures = [];
let surveyAreaFeatures = [];
const gisStyleCache = new globalThis.Map();
const pointInPolygonTableBody = document.getElementById('point-in-polygon-results');
const pointInPolygonStatus = document.getElementById('point-in-polygon-status');
const surveyAreaAnalysisByFeature = new globalThis.Map();
const interventionCategories = new Set(['jalan_rusak', 'sampah', 'drainase']);

const surveyCategories = [
  { code: 'jalan_bagus', label: 'Jalan Bagus' },
  { code: 'jalan_rusak', label: 'Jalan Rusak' },
  { code: 'sampah', label: 'Sampah' },
  { code: 'drainase', label: 'Drainase' },
  { code: 'pohon', label: 'Pohon / RTH' }
];

function populateSurveyAreaSelect() {
  const select = document.getElementById('select-survey-area');
  if (!select) return;

  select.replaceChildren();
  const placeholder = document.createElement('option');
  placeholder.value = '';
  placeholder.textContent = 'Pilih kelurahan...';
  placeholder.disabled = true;
  placeholder.selected = true;
  select.appendChild(placeholder);

  surveyAreaFeatures.forEach(areaFeature => {
    const option = document.createElement('option');
    option.value = areaFeature.get('zoneName');
    option.textContent = areaFeature.get('zoneName');
    select.appendChild(option);
  });
}

function computePolygonAnalysis(areaFeature) {
  const areaGeometry = areaFeature.getGeometry();
  const counts = Object.fromEntries(surveyCategories.map(category => [category.code, 0]));
  const roadFeatures = [];

  allGisFeatures.forEach(pointFeature => {
    const pointGeometry = pointFeature.getGeometry();
    const categoryCode = pointFeature.get('kategoriCode');
    if (
      pointGeometry &&
      areaGeometry.intersectsCoordinate(pointGeometry.getCoordinates()) &&
      Object.prototype.hasOwnProperty.call(counts, categoryCode)
    ) {
      counts[categoryCode] += 1;
      if (Number.isFinite(pointFeature.get('panjangJalanKm'))) {
        roadFeatures.push(pointFeature);
      }
    }
  });

  const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
  const interventionCount = Array.from(interventionCategories)
    .reduce((sum, categoryCode) => sum + counts[categoryCode], 0);
  const handlingStatus = interventionCount > 0 ? 'critical' : 'normal';

  const panjangJalanKm = roadFeatures.length > 0
    ? Math.round(roadFeatures.reduce((sum, f) => sum + f.get('panjangJalanKm'), 0) * 100) / 100
    : null;
  const lebarRoadFeatures = roadFeatures.filter(f => Number.isFinite(f.get('lebarJalanM')));
  const lebarJalanM = lebarRoadFeatures.length > 0
    ? Math.round((lebarRoadFeatures.reduce((sum, f) => sum + f.get('lebarJalanM'), 0) / lebarRoadFeatures.length) * 10) / 10
    : null;
  const ukuranJalan = roadFeatures.map(f => f.get('ukuranJalan')).find(Boolean) || '-';
  const kondisiFeatures = roadFeatures.filter(f => Number.isFinite(f.get('kondisiPersen')));
  const kondisiPersen = kondisiFeatures.length > 0
    ? Math.round(kondisiFeatures.reduce((sum, f) => sum + f.get('kondisiPersen'), 0) / kondisiFeatures.length)
    : (counts.jalan_rusak > 0 ? 50 : 80);
  const kondisiLabel = roadFeatures.map(f => f.get('kondisiLabel')).find(Boolean)
    || (kondisiPersen >= 75 ? 'Baik' : kondisiPersen >= 50 ? 'Cukup' : 'Perlu Perbaikan');

  const pohonCount = counts.pohon;
  const adaPohon = pohonCount > 0;
  const treeBonus = adaPohon ? 5 : -10;
  const penalty = (counts.sampah * 4) + (counts.drainase * 3) + (counts.jalan_rusak * 10);
  const score = Math.max(0, Math.min(100, Math.round(kondisiPersen + treeBonus - penalty)));
  const rating = Math.max(1, Math.min(5, Math.round((score / 20) * 10) / 10));

  let ratingLabel = 'Perlu Perbaikan';
  let ratingBadgeClass = 'bg-danger';
  if (score >= 85) {
    ratingLabel = 'Sangat Baik';
    ratingBadgeClass = 'bg-success';
  } else if (score >= 70) {
    ratingLabel = 'Baik';
    ratingBadgeClass = 'bg-primary';
  } else if (score >= 50) {
    ratingLabel = 'Cukup';
    ratingBadgeClass = 'bg-warning text-dark';
  }

  return {
    counts,
    total,
    interventionCount,
    handlingStatus,
    panjangJalanKm,
    lebarJalanM,
    ukuranJalan,
    kondisiPersen,
    kondisiLabel,
    pohonCount,
    adaPohon,
    score,
    rating,
    ratingLabel,
    ratingBadgeClass
  };
}

function updatePointInPolygonResults() {
  if (!pointInPolygonTableBody || surveyAreaFeatures.length === 0 || allGisFeatures.length === 0) return;

  pointInPolygonTableBody.innerHTML = '';
  surveyAreaAnalysisByFeature.clear();

  surveyAreaFeatures.forEach((areaFeature, areaIndex) => {
    const analysis = computePolygonAnalysis(areaFeature);
    surveyAreaAnalysisByFeature.set(areaFeature, analysis);
    areaFeature.set('handlingStatus', analysis.handlingStatus);

    const row = document.createElement('tr');
    const areaCell = document.createElement('th');
    areaCell.scope = 'row';
    areaCell.textContent = areaFeature.get('zoneName');
    row.appendChild(areaCell);

    surveyCategories.forEach(category => {
      const cell = document.createElement('td');
      cell.textContent = analysis.counts[category.code];
      row.appendChild(cell);
    });

    const roadCell = document.createElement('td');
    roadCell.textContent = analysis.panjangJalanKm !== null
      ? `${analysis.panjangJalanKm} km (${analysis.lebarJalanM ?? '-'} m · ${analysis.ukuranJalan})`
      : '-';
    row.appendChild(roadCell);

    const conditionCell = document.createElement('td');
    conditionCell.textContent = `${analysis.kondisiPersen}% (${analysis.kondisiLabel})`;
    row.appendChild(conditionCell);

    const totalCell = document.createElement('td');
    totalCell.className = 'fw-bold';
    totalCell.textContent = analysis.total;
    row.appendChild(totalCell);

    const ratingCell = document.createElement('td');
    const ratingBadge = document.createElement('span');
    ratingBadge.className = `badge ${analysis.ratingBadgeClass}`;
    ratingBadge.textContent = `★ ${analysis.rating.toFixed(1)} (${analysis.score})`;
    ratingCell.appendChild(ratingBadge);
    row.appendChild(ratingCell);

    const statusCell = document.createElement('td');
    const statusBadge = document.createElement('span');
    statusBadge.className = `badge ${analysis.handlingStatus === 'critical' ? 'bg-danger' : 'bg-success'}`;
    statusBadge.textContent = analysis.handlingStatus === 'critical' ? 'Kritis' : 'Normal';
    statusCell.appendChild(statusBadge);
    row.appendChild(statusCell);

    const actionCell = document.createElement('td');
    const focusButton = document.createElement('button');
    focusButton.type = 'button';
    focusButton.className = 'btn btn-sm btn-outline-primary btn-focus-survey-area';
    focusButton.dataset.areaIndex = String(areaIndex);
    focusButton.textContent = 'Lihat peta';
    actionCell.appendChild(focusButton);
    row.appendChild(actionCell);

    pointInPolygonTableBody.appendChild(row);
  });

  if (pointInPolygonStatus) {
    pointInPolygonStatus.textContent =
      `${allGisFeatures.length} titik diperiksa pada ${surveyAreaFeatures.length} poligon. ` +
      'Status Kritis berarti ada minimal satu titik jalan rusak, sampah, atau drainase. ' +
      'Titik di poligon yang bertumpang tindih dapat dihitung pada lebih dari satu wilayah.';
  }

  applySpatialFilters();
}

fetch(surveyAreasUrl)
  .then(response => {
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.text();
  })
  .then(kmlText => {
    const features = new KML({ extractStyles: false }).readFeatures(kmlText, {
      featureProjection: 'EPSG:3857'
    });
    surveyAreaFeatures = features.filter(feature => {
      const geometry = feature.getGeometry();
      if (!geometry || !['Polygon', 'MultiPolygon'].includes(geometry.getType())) return false;
      feature.set('zoneName', feature.get('name') || 'Wilayah tanpa nama');
      return true;
    });

    if (surveyAreaFeatures.length === 0) {
      throw new Error('KML tidak berisi poligon wilayah yang dapat dianalisis.');
    }

    surveyAreasSource.addFeatures(surveyAreaFeatures);
    populateSurveyAreaSelect();
    updatePointInPolygonResults();
  })
  .catch(error => {
    if (pointInPolygonStatus) {
      pointInPolygonStatus.textContent = 'Gagal memuat poligon wilayah. Periksa file KML dan coba muat ulang aplikasi.';
    }
    console.error('Gagal memuat poligon analisis:', error);
  });

function getGisStyle(styleUrl) {
  const logo = gisLogo[styleUrl] || gisLogo['#style1'];
  if (!gisStyleCache.has(logo)) {
    gisStyleCache.set(logo, new Style({
      image: new Icon({
        src: logo,
        anchor: [0.5, 1],
        anchorXUnits: 'fraction',
        anchorYUnits: 'fraction',
        scale: 0.8,
        crossOrigin: 'anonymous'
      })
    }));
  }
  return gisStyleCache.get(logo);
}

const gisDataLayer = new VectorLayer({
  source: gisDataSource,
  visible: true,
  declutter: true,
  style: feature => getGisStyle(feature.get('styleUrl'))
});

// Muat data survei GIS dari Supabase (tabel survey_points)
async function loadSurveyPoints() {
  try {
    let data;
    if (supabase) {
      const { data: surveyPoints, error } = await supabase
        .from('survey_points')
        .select('*')
        .order('id', { ascending: true });

      if (error) throw error;
      data = surveyPoints;
    } else {
      const response = await fetch(gisDataUrl);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      data = await response.json();
    }

    if (!Array.isArray(data)) throw new Error('Data survei GIS harus berupa array.');

    allGisFeatures = data.flatMap(item => {
      const coordinates = item?.coordinates || item;
      const lon = Number(coordinates?.longitude);
      const lat = Number(coordinates?.latitude);
      if (!Number.isFinite(lon) || !Number.isFinite(lat)) return [];

      const styleUrl = item.style_url || item.styleUrl || '';
      let kategoriCode = 'jalan_bagus';
      if (styleUrl === '#style1') kategoriCode = 'jalan_bagus';
      else if (styleUrl === '#style2') kategoriCode = 'jalan_rusak';
      else if (styleUrl === '#style3') kategoriCode = 'sampah';
      else if (styleUrl === '#style4') kategoriCode = 'drainase';
      else if (styleUrl === '#style5') kategoriCode = 'pohon';

      const panjangJalanKm = item.panjang_jalan_km ?? item.panjangJalanKm;
      const lebarJalanM = item.lebar_jalan_m ?? item.lebarJalanM;
      const kondisiPersen = item.kondisi_persen ?? item.kondisiPersen;

      return [new Feature({
        geometry: new Point(fromLonLat([lon, lat])),
        name: item.name || '-',
        description: item.description || '-',
        timestamp: item.timestamp || '-',
        altitude: coordinates.altitude !== null && Number.isFinite(Number(coordinates.altitude))
          ? Number(coordinates.altitude)
          : null,
        panjangJalanKm: panjangJalanKm !== null && Number.isFinite(Number(panjangJalanKm))
          ? Number(panjangJalanKm)
          : null,
        lebarJalanM: lebarJalanM !== null && Number.isFinite(Number(lebarJalanM))
          ? Number(lebarJalanM)
          : null,
        ukuranJalan: item.ukuran_jalan || item.ukuranJalan || '',
        kondisiPersen: kondisiPersen !== null && Number.isFinite(Number(kondisiPersen))
          ? Number(kondisiPersen)
          : null,
        kondisiLabel: item.kondisi_label || item.kondisiLabel || '',
        styleUrl: styleUrl,
        kategoriCode: kategoriCode,
        foto: item.foto ? import.meta.env.BASE_URL + item.foto : ''
      })];
    });

    gisDataSource.addFeatures(allGisFeatures);
    updateSurveyCounter();
    updatePointInPolygonResults();
  } catch (err) {
    console.error('Gagal memuat data GIS dari Supabase:', err);
  }
}

loadSurveyPoints();

// ============================================================
// 7. HIGHLIGHT OVERLAY LAYER
// ============================================================
const highlightOverlay = new VectorLayer({
  source: new VectorSource(),
  style: new Style({
    stroke: new Stroke({
      color: '#00d2ff',
      width: 3.5
    }),
    fill: new Fill({
      color: 'rgba(0, 210, 255, 0.25)'
    })
  })
});

// ============================================================
// 8. INISIALISASI PETA UTAMA OPENLAYERS
// ============================================================
const pekanbaruExtent = transformExtent([101.28, 0.38, 101.64, 0.72], 'EPSG:4326', 'EPSG:3857');

const map = new Map({
  target: 'map',
  layers: [
    basemapLayer,
    shapefileLayer,
    surveyAreasLayer,
    roadsLayer,
    gisDataLayer,
    highlightOverlay
  ],
  view: new View({
    center: fromLonLat([101.455, 0.520]), // Fokus Kota Pekanbaru
    zoom: 12.8,
    minZoom: 11,
    maxZoom: 19,
    extent: pekanbaruExtent
  })
});

// ============================================================
// 9. OVERLAY POPUP
// ============================================================
const popupElement = document.getElementById('popup');
const popupContent = document.getElementById('popup-content');
const popupCloser = document.getElementById('popup-closer');

const popupOverlay = new Overlay({
  element: popupElement,
  positioning: 'bottom-center',
  stopEvent: true,
  offset: [0, -10]
});
map.addOverlay(popupOverlay);

popupCloser.addEventListener('click', function (e) {
  e.preventDefault();
  popupOverlay.setPosition(undefined);
});

// Hover info badge
const hoverBadge = document.getElementById('hover-info-badge');

function getFeatureAtPixel(pixel, hitTolerance) {
  const surveyFeature = map.forEachFeatureAtPixel(pixel, feature => feature, {
    hitTolerance,
    layerFilter: layer => layer === gisDataLayer
  });

  if (surveyFeature) return surveyFeature;

  const roadFeature = map.forEachFeatureAtPixel(pixel, feature => feature, {
    hitTolerance,
    layerFilter: layer => layer === roadsLayer
  });

  if (roadFeature) return roadFeature;

  return map.forEachFeatureAtPixel(pixel, feature => feature, {
    hitTolerance,
    layerFilter: layer => layer !== gisDataLayer && layer !== roadsLayer && layer !== highlightOverlay
  });
}

// ============================================================
// 9B. PANEL RATING & DETAIL POLIGON (SEBELAH KANAN)
// ============================================================
const mapStageEl = document.getElementById('map-stage');
const polygonRatingPanel = document.getElementById('polygon-rating-panel');
const ratingPolygonNameEl = document.getElementById('rating-polygon-name');
const polygonRatingBodyEl = document.getElementById('polygon-rating-body');
const closeRatingPanelBtn = document.getElementById('btn-close-rating-panel');
const floatingLegendCard = document.getElementById('floating-legend-card');
const toggleLegendBtn = document.getElementById('btn-toggle-legend');

function setLegendCollapsed(collapsed) {
  if (!floatingLegendCard || !toggleLegendBtn) return;
  floatingLegendCard.classList.toggle('collapsed', collapsed);
  toggleLegendBtn.setAttribute('aria-expanded', String(!collapsed));
  const icon = toggleLegendBtn.querySelector('i');
  if (icon) {
    icon.className = collapsed ? 'bi bi-chevron-up' : 'bi bi-chevron-down';
  }
}

if (toggleLegendBtn) {
  toggleLegendBtn.addEventListener('click', () => {
    const isCurrentlyCollapsed = floatingLegendCard?.classList.contains('collapsed');
    setLegendCollapsed(!isCurrentlyCollapsed);
  });
}

function renderStarIconsHtml(rating) {
  let html = '';
  for (let i = 1; i <= 5; i += 1) {
    if (rating >= i - 0.2) {
      html += '<i class="bi bi-star-fill"></i>';
    } else if (rating >= i - 0.7) {
      html += '<i class="bi bi-star-half"></i>';
    } else {
      html += '<i class="bi bi-star"></i>';
    }
  }
  return html;
}

function closePolygonRatingPanel() {
  if (!polygonRatingPanel) return;
  polygonRatingPanel.classList.remove('open');
  polygonRatingPanel.setAttribute('aria-hidden', 'true');
}

if (closeRatingPanelBtn) {
  closeRatingPanelBtn.addEventListener('click', closePolygonRatingPanel);
}

function showPolygonRatingPanel(areaFeature) {
  if (!polygonRatingPanel || !ratingPolygonNameEl || !polygonRatingBodyEl || !areaFeature) return;

  const analysis = surveyAreaAnalysisByFeature.get(areaFeature) || computePolygonAnalysis(areaFeature);
  const zoneName = areaFeature.get('zoneName') || 'Poligon Survei';
  ratingPolygonNameEl.textContent = zoneName;

  const conditionBarColor = analysis.kondisiPersen >= 75
    ? 'bg-success'
    : analysis.kondisiPersen >= 50
      ? 'bg-warning'
      : 'bg-danger';

  const panjangText = analysis.panjangJalanKm !== null
    ? `${analysis.panjangJalanKm} km`
    : 'Belum terukur';
  const panjangSub = analysis.panjangJalanKm !== null
    ? `${Math.round(analysis.panjangJalanKm * 1000).toLocaleString('id-ID')} meter ruas survei`
    : 'Tidak ada segmen jalan';

  const ukuranText = analysis.lebarJalanM !== null
    ? `${analysis.lebarJalanM} meter`
    : '-';
  const ukuranSub = analysis.ukuranJalan !== '-' ? analysis.ukuranJalan : 'Ukuran jalan belum tercatat';

  const pohonText = analysis.adaPohon ? `Ada (${analysis.pohonCount} pohon)` : 'Tidak Ada';
  const pohonSub = analysis.adaPohon
    ? 'Tersedia vegetasi / RTH di poligon ini'
    : 'Belum ada titik pohon / RTH tercatat';

  polygonRatingBodyEl.innerHTML = `
    <div class="rating-summary-box">
      <div class="d-flex align-items-center justify-content-between mb-1">
        <div class="rating-stars">${renderStarIconsHtml(analysis.rating)}</div>
        <span class="badge ${analysis.ratingBadgeClass}">${analysis.ratingLabel}</span>
      </div>
      <div class="d-flex align-items-baseline justify-content-between">
        <div>
          <span class="fs-4 fw-bold text-dark">${analysis.rating.toFixed(1)}</span>
          <span class="text-muted small">/ 5.0</span>
        </div>
        <div class="text-end">
          <span class="small fw-semibold text-dark">Skor ${analysis.score}/100</span>
          <div>
            <span class="badge ${analysis.handlingStatus === 'critical' ? 'bg-danger' : 'bg-success'}" style="font-size:0.68rem;">
              Status: ${analysis.handlingStatus === 'critical' ? 'Kritis' : 'Normal'}
            </span>
          </div>
        </div>
      </div>
    </div>

    <div class="rating-metric-grid">
      <div class="rating-metric-item">
        <div class="rating-metric-label"><i class="bi bi-rulers text-primary me-1"></i>Panjang Jalan</div>
        <div class="rating-metric-value">${panjangText}</div>
        <div class="rating-metric-sub">${panjangSub}</div>
      </div>

      <div class="rating-metric-item">
        <div class="rating-metric-label"><i class="bi bi-arrows-expand-vertical text-info me-1"></i>Ukuran Jalan</div>
        <div class="rating-metric-value">${ukuranText}</div>
        <div class="rating-metric-sub">${ukuranSub}</div>
      </div>

      <div class="rating-metric-item full-span">
        <div class="d-flex justify-content-between align-items-center mb-1">
          <div class="rating-metric-label mb-0"><i class="bi bi-speedometer2 text-warning me-1"></i>Kondisi Jalan</div>
          <span class="fw-bold small">${analysis.kondisiPersen}% · ${analysis.kondisiLabel}</span>
        </div>
        <div class="progress" style="height: 7px;">
          <div
            class="progress-bar ${conditionBarColor}"
            role="progressbar"
            style="width: ${analysis.kondisiPersen}%"
            aria-valuenow="${analysis.kondisiPersen}"
            aria-valuemin="0"
            aria-valuemax="100"
          ></div>
        </div>
      </div>

      <div class="rating-metric-item full-span">
        <div class="d-flex align-items-center justify-content-between">
          <div>
            <div class="rating-metric-label"><i class="bi bi-tree-fill text-success me-1"></i>Keberadaan Pohon / RTH</div>
            <div class="rating-metric-value ${analysis.adaPohon ? 'text-success' : 'text-danger'}">${pohonText}</div>
            <div class="rating-metric-sub">${pohonSub}</div>
          </div>
          <span class="badge ${analysis.adaPohon ? 'bg-success-subtle text-success border border-success-subtle' : 'bg-secondary-subtle text-secondary'}">
            ${analysis.adaPohon ? 'Ada Pohon' : 'Tidak Ada'}
          </span>
        </div>
      </div>
    </div>

    <div class="border-top pt-2">
      <div class="rating-metric-label mb-2">Sebaran Titik Survei (${analysis.total} titik)</div>
      <div class="d-flex flex-wrap gap-1">
        <span class="badge bg-light text-dark border">Jalan Bagus: ${analysis.counts.jalan_bagus}</span>
        <span class="badge bg-light text-dark border">Jalan Rusak: ${analysis.counts.jalan_rusak}</span>
        <span class="badge bg-light text-dark border">Sampah: ${analysis.counts.sampah}</span>
        <span class="badge bg-light text-dark border">Drainase: ${analysis.counts.drainase}</span>
        <span class="badge bg-light text-dark border">Pohon: ${analysis.counts.pohon}</span>
      </div>
    </div>
  `;

  if (mapStageEl && mapStageEl.clientWidth < 580) {
    setLegendCollapsed(true);
  }

  polygonRatingPanel.classList.add('open');
  polygonRatingPanel.setAttribute('aria-hidden', 'false');
}

function findSurveyAreaForCoordinate(coordinate) {
  if (!coordinate) return null;
  return surveyAreaFeatures.find(areaFeature =>
    areaFeature.getGeometry().intersectsCoordinate(coordinate)
  ) || null;
}

// ============================================================
// 10. EVENT INTERAKSI KLIK & HOVER PETA
// ============================================================
map.on('singleclick', function (evt) {
  const feature = getFeatureAtPixel(evt.pixel, 16);

  if (feature) {
    const geometry = feature.getGeometry();
    let coordinates;
    if (geometry.getType() === 'Point') {
      coordinates = geometry.getCoordinates();
    } else {
      coordinates = evt.coordinate;
    }

    let contentHtml = '';

    // A. DATA SURVEI GIS
    if (feature.get('kategoriCode')) {
      const nama = feature.get('name');
      const deskripsi = feature.get('description');
      const time = feature.get('timestamp');
      const alt = feature.get('altitude');
      const styleUrl = feature.get('styleUrl');
      const iconSrc = gisLogo[styleUrl] || gisLogo['#style1'];
      const foto = feature.get('foto');
      const panjangJalanKm = feature.get('panjangJalanKm');
      const lebarJalanM = feature.get('lebarJalanM');
      const ukuranJalan = feature.get('ukuranJalan');
      const kondisiPersen = feature.get('kondisiPersen');
      const kondisiLabel = feature.get('kondisiLabel');
      const containingArea = findSurveyAreaForCoordinate(coordinates);
      const areaAnalysis = containingArea
        ? (surveyAreaAnalysisByFeature.get(containingArea) || computePolygonAnalysis(containingArea))
        : null;

      if (containingArea) {
        showPolygonRatingPanel(containingArea);
      }

      const roadDetailsHtml = panjangJalanKm !== null
        ? `
          <div class="bg-light border rounded p-2 mb-2 small">
            <div><strong>Panjang Jalan:</strong> ${panjangJalanKm} km (${Math.round(panjangJalanKm * 1000).toLocaleString('id-ID')} m)</div>
            <div><strong>Ukuran Jalan:</strong> ${lebarJalanM ?? '-'} m (${ukuranJalan || '-'})</div>
            <div><strong>Kondisi:</strong> ${kondisiPersen ?? '-'}% (${kondisiLabel || '-'})</div>
            ${areaAnalysis ? `<div><strong>Pohon di Poligon:</strong> ${areaAnalysis.adaPohon ? `Ada (${areaAnalysis.pohonCount} titik)` : 'Tidak Ada'}</div>` : ''}
          </div>
        `
        : '';

      contentHtml = `
        <div class="d-flex align-items-center gap-2 mb-2 pb-2 border-bottom">
          <img src="${iconSrc}" width="26" height="32" style="object-fit:contain;" alt="icon" />
          <div>
            <h6 class="mb-0 fw-bold">Survei: ${nama}</h6>
            <small class="text-primary fw-semibold">${deskripsi}</small>
          </div>
        </div>
        ${foto ? `<a href="${foto}" target="_blank" rel="noopener"><img src="${foto}" alt="Foto survei ${nama}" loading="lazy" onerror="this.closest('a').style.display='none'" class="d-block mx-auto mb-2 rounded" style="max-height:240px;width:auto;max-width:100%;" /></a>` : ''}
        ${roadDetailsHtml}
        <p class="mb-1"><strong>Waktu Survei:</strong> ${time ? time.replace('T', ' ') : '-'}</p>
        <p class="mb-1"><strong>Ketinggian:</strong> ${alt !== null ? alt + ' mdpl' : '-'}</p>
        <div class="mt-2 pt-2 border-top">
          <span class="badge ${['#style2','#style3','#style4'].includes(styleUrl) ? 'bg-danger' : 'bg-success'}">
            ${['#style2','#style3','#style4'].includes(styleUrl) ? 'Perlu Intervensi / Perbaikan' : 'Kondisi Aman / Baik'}
          </span>
        </div>
      `;
    }
    // B. DATA POLYLINE JALAN KELURAHAN
    else if (feature.get('nama') && feature.get('tipe')) {
      contentHtml = `
        <div class="mb-2 pb-2 border-bottom">
          <span class="badge bg-warning text-dark mb-1">${feature.get('tipe')}</span>
          <h6 class="mb-0 fw-bold">${feature.get('nama')}</h6>
        </div>
        <p class="mb-1"><strong>Wilayah:</strong> ${feature.get('kelurahan') || '-'}</p>
        <p class="mb-0"><strong>Panjang Ruas:</strong> ${feature.get('panjang_km')} km</p>
      `;
    }
    // C. WILAYAH ANALISIS KML -> TAMPILKAN PANEL RATING DI SEBELAH KANAN
    else if (feature.get('zoneName')) {
      showPolygonRatingPanel(feature);
      popupOverlay.setPosition(undefined);
      return;
    } else {
      contentHtml = `<p class="mb-0">Informasi spasial tidak tersedia.</p>`;
    }

    popupContent.innerHTML = contentHtml;
    popupOverlay.setPosition(coordinates);
  } else {
    popupOverlay.setPosition(undefined);
  }
});

let currentHighlightedFeature = null;

map.on('pointermove', function (evt) {
  if (evt.dragging) {
    popupOverlay.setPosition(undefined);
    return;
  }

  const pixel = map.getEventPixel(evt.originalEvent);
  const feature = getFeatureAtPixel(pixel, 10);

  // Update hover badge
  if (feature) {
    map.getTargetElement().style.cursor = 'pointer';
    const label = feature.get('name') || feature.get('zoneName') || feature.get('Nama_Pemetaan') || feature.get('Kabupaten') || feature.get('nama');
    if (label) {
      hoverBadge.style.display = 'block';
      hoverBadge.innerHTML = `<i class="bi bi-geo-alt-fill me-1"></i> ${label}`;
    } else {
      hoverBadge.style.display = 'none';
    }

    // Highlight batas administrasi Kota Pekanbaru saat disentuh kursor
    if (feature.get('Kabupaten') && feature !== currentHighlightedFeature) {
      highlightOverlay.getSource().clear();
      highlightOverlay.getSource().addFeature(feature);
      currentHighlightedFeature = feature;
    }
  } else {
    map.getTargetElement().style.cursor = '';
    hoverBadge.style.display = 'none';
    if (currentHighlightedFeature) {
      highlightOverlay.getSource().clear();
      currentHighlightedFeature = null;
    }
  }
});

// ============================================================
// 11. FILTERING DATA SPASIAL (REQUIREMENT #2)
// Checkbox & List Box Filter Kategori Survei dan Lokasi
// ============================================================
const filterSurveyAllCheckbox = document.getElementById('filter-survey-all');
const surveyCategoryCheckboxes = document.querySelectorAll('.filter-survey-category');
const surveyAreaSelect = document.getElementById('select-survey-area');
const searchInput = document.getElementById('search-input');
const clearSearchBtn = document.getElementById('btn-clear-search');
const resetFiltersBtn = document.getElementById('btn-reset-filters');

const counterSurveyEl = document.getElementById('counter-survey');
const statSurveyPointsEl = document.getElementById('stat-survey-points');

function updateSurveyCounter() {
  const currentCount = gisDataSource.getFeatures().length;
  const totalCount = allGisFeatures.length;
  if (counterSurveyEl) counterSurveyEl.textContent = `${currentCount} / ${totalCount}`;
  if (statSurveyPointsEl) statSurveyPointsEl.textContent = totalCount;
}

function applySpatialFilters() {
  const query = (searchInput.value || '').trim().toLowerCase();

  // 1. FILTER DATA SURVEI GIS
  const availableFilterCategories = new Set(
    Array.from(surveyCategoryCheckboxes).map(cb => cb.value)
  );
  const selectedCategories = Array.from(surveyCategoryCheckboxes)
    .filter(cb => cb.checked)
    .map(cb => cb.value);

  const selectedAreaName = surveyAreaSelect.value;

  const selectedSurveyAreas = surveyAreaFeatures.filter(areaFeature => {
    return selectedAreaName === '' || areaFeature.get('zoneName') === selectedAreaName;
  });

  surveyAreasSource.clear();
  surveyAreasSource.addFeatures(selectedSurveyAreas);

  const filteredRoads = selectedAreaName === ''
    ? allRoadFeatures
    : allRoadFeatures.filter(f => f.get('kelurahan') === selectedAreaName);
  roadsSource.clear();
  roadsSource.addFeatures(filteredRoads);

  const filteredGis = allGisFeatures.filter(feature => {
    const kat = feature.get('kategoriCode');
    const name = (feature.get('name') || '').toLowerCase();
    const desc = (feature.get('description') || '').toLowerCase();

    // Cek kategori checkbox (hanya untuk kategori yang ada di filter UI)
    if (availableFilterCategories.has(kat) && !selectedCategories.includes(kat)) return false;

    // Status ditentukan dari poligon yang mencakup titik survei.
    if (selectedAreaName !== '') {
      const pointGeometry = feature.getGeometry();
      if (!pointGeometry || !selectedSurveyAreas.some(areaFeature =>
        areaFeature.getGeometry().intersectsCoordinate(pointGeometry.getCoordinates())
      )) return false;
    }

    // Cek teks pencarian
    if (query) {
      if (!name.includes(query) && !desc.includes(query)) return false;
    }

    return true;
  });

  gisDataSource.clear();
  gisDataSource.addFeatures(filteredGis);
  updateSurveyCounter();

}

// Event Listeners Filter Survei
filterSurveyAllCheckbox.addEventListener('change', function () {
  surveyCategoryCheckboxes.forEach(cb => {
    cb.checked = this.checked;
  });
  applySpatialFilters();
});

surveyCategoryCheckboxes.forEach(cb => {
  cb.addEventListener('change', () => {
    const allChecked = Array.from(surveyCategoryCheckboxes).every(c => c.checked);
    filterSurveyAllCheckbox.checked = allChecked;
    applySpatialFilters();
  });
});

surveyAreaSelect.addEventListener('change', () => {
  if (surveyAreaSelect.value === '') {
    applySpatialFilters();
    return;
  }

  const selectedArea = surveyAreaFeatures.find(
    areaFeature => areaFeature.get('zoneName') === surveyAreaSelect.value
  );
  if (selectedArea) focusSurveyArea(selectedArea);
});

searchInput.addEventListener('input', applySpatialFilters);

clearSearchBtn.addEventListener('click', () => {
  searchInput.value = '';
  applySpatialFilters();
});

resetFiltersBtn.addEventListener('click', () => {
  searchInput.value = '';
  filterSurveyAllCheckbox.checked = true;
  surveyCategoryCheckboxes.forEach(cb => (cb.checked = true));
  surveyAreaSelect.value = '';
  applySpatialFilters();
  closePolygonRatingPanel();
});

// ============================================================
// 12. KONTROL VISIBILITAS LAYER
// ============================================================
document.getElementById('layer-map-shp').addEventListener('change', function () {
  shapefileLayer.setVisible(this.checked);
});

document.getElementById('layer-survey-areas').addEventListener('change', function () {
  surveyAreasLayer.setVisible(this.checked);
});

document.getElementById('layer-roads').addEventListener('change', function () {
  roadsLayer.setVisible(this.checked);
});

document.getElementById('layer-gis-survey').addEventListener('change', function () {
  gisDataLayer.setVisible(this.checked);
});

// Basemap Switcher
document.querySelectorAll('input[name="basemap-choice"]').forEach(radio => {
  radio.addEventListener('change', function () {
    if (this.checked && basemapSources[this.value]) {
      basemapLayer.setSource(basemapSources[this.value]);
    }
  });
});

// ============================================================
// 13. QUICK MAP TOOLS
// ============================================================
document.getElementById('btn-zoom-pku').addEventListener('click', () => {
  map.getView().animate({
    center: fromLonLat([101.455, 0.520]),
    zoom: 13.8,
    duration: 800
  });
});

document.getElementById('btn-reset-map-view').addEventListener('click', () => {
  map.getView().animate({
    center: fromLonLat([101.455, 0.520]),
    zoom: 12.8,
    duration: 800
  });
});

// Sidebar Toggle
const sidebar = document.getElementById('map-sidebar');
document.getElementById('btn-toggle-sidebar').addEventListener('click', () => {
  sidebar.classList.toggle('open');
});
document.getElementById('btn-close-sidebar').addEventListener('click', () => {
  sidebar.classList.remove('open');
});

// ============================================================
// 14. SPA VIEW NAVIGATION (HOME, MAP, ANALYSIS, ABOUT)
// REQUIREMENT #3: Default Home Profile View (Not map immediately)
// ============================================================
const navLinks = document.querySelectorAll('.navbar-nav .nav-link');
const views = document.querySelectorAll('.app-view');

function switchView(targetViewId) {
  views.forEach(v => {
    v.classList.remove('active-view');
  });

  const activeView = document.getElementById(targetViewId);
  if (activeView) {
    activeView.classList.add('active-view');
  }

  navLinks.forEach(link => {
    if (link.getAttribute('data-target') === targetViewId) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });

  // Jika berpindah ke peta, perbarui ukuran canvas OpenLayers
  if (targetViewId === 'view-map') {
    setTimeout(() => {
      map.updateSize();
    }, 60);
  }

  // Scroll to top
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

navLinks.forEach(link => {
  link.addEventListener('click', e => {
    e.preventDefault();
    const target = link.getAttribute('data-target');
    if (target) switchView(target);
  });
});

document.getElementById('brand-link').addEventListener('click', e => {
  e.preventDefault();
  switchView('view-home');
});

document.getElementById('btn-hero-open-map').addEventListener('click', () => {
  switchView('view-map');
});

document.getElementById('btn-hero-open-analysis').addEventListener('click', () => {
  switchView('view-analysis');
});

document.getElementById('btn-goto-map-from-analysis').addEventListener('click', () => {
  switchView('view-map');
});

document.getElementById('btn-back-to-home').addEventListener('click', () => {
  switchView('view-home');
});

function focusSurveyArea(areaFeature) {
  const analysis = surveyAreaAnalysisByFeature.get(areaFeature);
  if (!areaFeature || !analysis) return;

  surveyAreaSelect.value = areaFeature.get('zoneName');
  applySpatialFilters();
  surveyAreasLayer.setVisible(true);
  document.getElementById('layer-survey-areas').checked = true;
  gisDataLayer.setVisible(true);
  document.getElementById('layer-gis-survey').checked = true;
  switchView('view-map');

  setTimeout(() => {
    const geometry = areaFeature.getGeometry();
    map.updateSize();
    map.getView().fit(geometry.getExtent(), {
      padding: [64, 64, 64, 64],
      maxZoom: 16,
      duration: 700
    });

    popupOverlay.setPosition(undefined);
    showPolygonRatingPanel(areaFeature);
  }, 100);
}

pointInPolygonTableBody.addEventListener('click', event => {
  const target = event.target instanceof Element
    ? event.target.closest('.btn-focus-survey-area')
    : null;
  if (!target) return;

  const areaIndex = Number(target.dataset.areaIndex);
  const areaFeature = surveyAreaFeatures[areaIndex];
  if (areaFeature) focusSurveyArea(areaFeature);
});

// Tombol zoom to feature dari tabel matriks keputusan
document.querySelectorAll('.btn-zoom-feature').forEach(btn => {
  btn.addEventListener('click', function () {
    const lon = parseFloat(this.getAttribute('data-lon'));
    const lat = parseFloat(this.getAttribute('data-lat'));
    const title = this.getAttribute('data-title');

    switchView('view-map');

    setTimeout(() => {
      map.getView().animate({
        center: fromLonLat([lon, lat]),
        zoom: 14.5,
        duration: 900
      });

      // Buka popup info keputusan
      popupContent.innerHTML = `
        <div class="mb-1">
          <span class="badge bg-danger mb-1">Fokus Keputusan Spasial</span>
          <h6 class="fw-bold mb-1">${title}</h6>
        </div>
        <p class="small text-muted mb-0">Lokasi rekomendasi penanganan infrastruktur.</p>
      `;
      popupOverlay.setPosition(fromLonLat([lon, lat]));
    }, 200);
  });
});
