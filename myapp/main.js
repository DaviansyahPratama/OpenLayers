import './style.css';

import { Map, View } from 'ol';
import TileLayer from 'ol/layer/Tile';
import VectorLayer from 'ol/layer/Vector';
import OSM from 'ol/source/OSM';
import XYZ from 'ol/source/XYZ';
import VectorSource from 'ol/source/Vector';
import GeoJSON from 'ol/format/GeoJSON.js';
import { fromLonLat } from 'ol/proj';
import Feature from 'ol/Feature.js';
import Point from 'ol/geom/Point.js';
import Overlay from 'ol/Overlay.js';
import {
  Icon,
  Style,
  Stroke,
  Fill,
  Circle as CircleStyle,
  Text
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

const floodIconUrl = new URL('./icon/flood.png', import.meta.url).href;
const kabRiauUrl = new URL('./data/kab_riau.json', import.meta.url).href;
const banjirUrl = new URL('./data/banjir.json', import.meta.url).href;
const gisDataUrl = new URL('./data/gis_data.json', import.meta.url).href;
const surveyPolylineUrl = new URL('./data/survey_polyline.json', import.meta.url).href;
const analisisSpasialUrl = new URL('./data/analisis_spasial.json', import.meta.url).href;

// ============================================================
// 1. BASEMAP LAYER & SOURCES
// ============================================================
const basemapSources = {
  osm: new OSM(),
  'carto-light': new XYZ({
    url: 'https://{a-d}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png',
    attributions: '&copy; CartoDB &copy; OpenStreetMap'
  }),
  'carto-dark': new XYZ({
    url: 'https://{a-d}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png',
    attributions: '&copy; CartoDB &copy; OpenStreetMap'
  })
};

const basemapLayer = new TileLayer({
  source: basemapSources.osm
});

// ============================================================
// 2. LAYER 1: BATAS KABUPATEN RIAU (POLYGON)
// Visualisasi: Choropleth tematik warna elegan per wilayah
// ============================================================
const kabPalette = [
  'rgba(41, 128, 185, 0.4)',
  'rgba(39, 174, 96, 0.4)',
  'rgba(142, 68, 173, 0.4)',
  'rgba(243, 156, 18, 0.4)',
  'rgba(211, 84, 0, 0.4)',
  'rgba(22, 160, 133, 0.4)',
  'rgba(44, 62, 80, 0.4)',
  'rgba(192, 57, 43, 0.4)',
  'rgba(52, 152, 219, 0.4)',
  'rgba(46, 204, 113, 0.4)',
  'rgba(155, 89, 182, 0.4)',
  'rgba(241, 196, 15, 0.4)'
];

const kabRiauSource = new VectorSource({
  url: kabRiauUrl,
  format: new GeoJSON()
});

const kabRiauLayer = new VectorLayer({
  source: kabRiauSource,
  visible: true,
  style: function (feature) {
    const fid = Number(feature.get('FID') || 0);
    const color = kabPalette[fid % kabPalette.length];
    return new Style({
      fill: new Fill({ color: color }),
      stroke: new Stroke({
        color: '#ffffff',
        width: 1.5
      })
    });
  }
});

// ============================================================
// 3. LAYER 2: BUFFER ANALISIS SPASIAL (POLYGON BUFFER)
// Visualisasi: Poligon semi-transparan berdasarkan tingkat risiko
// ============================================================
const bufferAnalysisSource = new VectorSource();
fetch(analisisSpasialUrl)
  .then(res => res.json())
  .then(geojson => {
    const format = new GeoJSON();
    const features = format.readFeatures(geojson, {
      featureProjection: 'EPSG:3857'
    });
    bufferAnalysisSource.addFeatures(features);
  })
  .catch(err => console.error('Gagal memuat buffer analisis:', err));

const bufferAnalysisLayer = new VectorLayer({
  source: bufferAnalysisSource,
  visible: true,
  style: function (feature) {
    const risk = feature.get('tingkat_risiko');
    let fillColor = 'rgba(255, 193, 7, 0.3)';
    let strokeColor = '#ffc107';

    if (risk === 'Tinggi') {
      fillColor = 'rgba(220, 53, 69, 0.35)';
      strokeColor = '#dc3545';
    } else if (risk === 'Rendah (Aman)') {
      fillColor = 'rgba(25, 135, 84, 0.3)';
      strokeColor = '#198754';
    }

    return new Style({
      fill: new Fill({ color: fillColor }),
      stroke: new Stroke({
        color: strokeColor,
        width: 2,
        lineDash: [6, 4]
      })
    });
  }
});

// ============================================================
// 4. LAYER 3: RUTE SURVEI & DRAINASE (POLYLINE)
// Visualisasi: Garis kontras (Jalan, Drainase, Evakuasi)
// ============================================================
const polylineSource = new VectorSource();
fetch(surveyPolylineUrl)
  .then(res => res.json())
  .then(geojson => {
    const format = new GeoJSON();
    const features = format.readFeatures(geojson, {
      featureProjection: 'EPSG:3857'
    });
    polylineSource.addFeatures(features);
  })
  .catch(err => console.error('Gagal memuat rute polyline:', err));

const polylineLayer = new VectorLayer({
  source: polylineSource,
  visible: true,
  style: function (feature) {
    const kat = feature.get('kategori');
    if (kat === 'Drainase') {
      return new Style({
        stroke: new Stroke({
          color: '#00b4d8',
          width: 4,
          lineDash: [8, 6],
          lineCap: 'round'
        })
      });
    } else if (kat === 'Evakuasi') {
      return new Style({
        stroke: new Stroke({
          color: '#20c997',
          width: 4.5,
          lineCap: 'round'
        })
      });
    }
    // Default: Rute Jalan Utama
    return new Style({
      stroke: new Stroke({
        color: '#ff8800',
        width: 4.5,
        lineCap: 'round'
      })
    });
  }
});

// ============================================================
// 5. LAYER 4: TITIK SEBARAN BANJIR (POINT - GRADUATED SYMBOL)
// Visualisasi: Perbedaan ukuran lingkaran & warna berdasarkan Jumlah Korban
// ============================================================
const banjirSource = new VectorSource();
let allBanjirFeatures = [];

const banjirLayer = new VectorLayer({
  source: banjirSource,
  visible: true,
  style: function (feature) {
    const korban = Number(feature.get('Jumlah_Korban') || 0);

    let radius = 7.5;
    let fillColor = 'rgba(251, 192, 45, 0.9)'; // Kuning emas (< 100)
    let strokeColor = '#333333';
    let strokeWidth = 1.5;

    if (korban >= 200) {
      radius = 16;
      fillColor = 'rgba(183, 28, 28, 0.88)'; // Merah marun tebal
      strokeColor = '#ffffff';
      strokeWidth = 2.5;
    } else if (korban >= 100) {
      radius = 11.5;
      fillColor = 'rgba(245, 124, 0, 0.88)'; // Oranye terang
      strokeColor = '#ffffff';
      strokeWidth = 2;
    }

    return new Style({
      image: new CircleStyle({
        radius: radius,
        fill: new Fill({ color: fillColor }),
        stroke: new Stroke({ color: strokeColor, width: strokeWidth })
      }),
      text: korban >= 100 ? new Text({
        text: String(korban),
        font: 'bold 10px sans-serif',
        fill: new Fill({ color: '#ffffff' }),
        offsetY: 0
      }) : undefined
    });
  }
});

// Muat data banjir dari JSON
fetch(banjirUrl)
  .then(res => res.json())
  .then(geojson => {
    const format = new GeoJSON();
    allBanjirFeatures = format.readFeatures(geojson, {
      featureProjection: 'EPSG:3857'
    });
    banjirSource.addFeatures(allBanjirFeatures);
    updateFloodCounter();
  })
  .catch(err => console.error('Gagal memuat data banjir:', err));

// ============================================================
// 6. LAYER 5: TITIK SURVEI GIS LAPANGAN (POINT - CUSTOM SVG ICON)
// Visualisasi: Ikon pin SVG berbeda untuk 5 jenis kategori
// ============================================================
const gisDataSource = new VectorSource();
let allGisFeatures = [];
const gisStyleCache = new globalThis.Map();

function getGisStyle(styleUrl) {
  const logo = gisLogo[styleUrl] || floodIconUrl;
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

// Muat data survei GIS dari JSON
fetch(gisDataUrl)
  .then(res => res.json())
  .then(data => {
    if (!Array.isArray(data)) return;

    allGisFeatures = data.flatMap(item => {
      const lon = Number(item?.coordinates?.longitude);
      const lat = Number(item?.coordinates?.latitude);
      if (!Number.isFinite(lon) || !Number.isFinite(lat)) return [];

      let kategoriCode = 'jalan_bagus';
      if (item.styleUrl === '#style1') kategoriCode = 'jalan_bagus';
      else if (item.styleUrl === '#style2') kategoriCode = 'jalan_rusak';
      else if (item.styleUrl === '#style3') kategoriCode = 'sampah';
      else if (item.styleUrl === '#style4') kategoriCode = 'drainase';
      else if (item.styleUrl === '#style5') kategoriCode = 'pohon';

      return [new Feature({
        geometry: new Point(fromLonLat([lon, lat])),
        name: item.name || '-',
        description: item.description || '-',
        timestamp: item.timestamp || '-',
        altitude: Number.isFinite(Number(item.coordinates.altitude))
          ? Number(item.coordinates.altitude)
          : null,
        styleUrl: item.styleUrl || '',
        kategoriCode: kategoriCode
      })];
    });

    gisDataSource.addFeatures(allGisFeatures);
    updateSurveyCounter();
  })
  .catch(err => console.error('Gagal memuat data GIS:', err));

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
const map = new Map({
  target: 'map',
  layers: [
    basemapLayer,
    kabRiauLayer,
    bufferAnalysisLayer,
    polylineLayer,
    banjirLayer,
    gisDataLayer,
    highlightOverlay
  ],
  view: new View({
    center: fromLonLat([101.4477, 0.5070]), // Pusat Pekanbaru & Riau
    zoom: 12.5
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

// ============================================================
// 10. EVENT INTERAKSI KLIK & HOVER PETA
// ============================================================
map.on('singleclick', function (evt) {
  const feature = map.forEachFeatureAtPixel(evt.pixel, feat => feat, { hitTolerance: 10 });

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
      const iconSrc = gisLogo[styleUrl] || floodIconUrl;

      contentHtml = `
        <div class="d-flex align-items-center gap-2 mb-2 pb-2 border-bottom">
          <img src="${iconSrc}" width="28" height="28" alt="icon" />
          <div>
            <h6 class="mb-0 fw-bold">Survei: ${nama}</h6>
            <small class="text-primary fw-semibold">${deskripsi}</small>
          </div>
        </div>
        <p class="mb-1"><strong>Waktu Survei:</strong> ${time ? time.replace('T', ' ') : '-'}</p>
        <p class="mb-1"><strong>Ketinggian:</strong> ${alt !== null ? alt + ' mdpl' : '-'}</p>
        <div class="mt-2 pt-2 border-top">
          <span class="badge ${['#style2','#style3','#style4'].includes(styleUrl) ? 'bg-danger' : 'bg-success'}">
            ${['#style2','#style3','#style4'].includes(styleUrl) ? 'Perlu Intervensi / Perbaikan' : 'Kondisi Aman / Baik'}
          </span>
        </div>
      `;
    }
    // B. DATA TITIK BANJIR
    else if (feature.get('Nama_Pemetaan') || feature.get('Jumlah_Korban') !== undefined) {
      const nama = feature.get('Nama_Pemetaan') || 'Lokasi Banjir';
      const korban = Number(feature.get('Jumlah_Korban') || 0);

      let badgeRisk = 'bg-warning text-dark';
      let statusRisk = 'Risiko Sedang';
      if (korban >= 200) {
        badgeRisk = 'bg-danger text-white';
        statusRisk = 'Bahaya Kritis (Prioritas 1)';
      } else if (korban < 100) {
        badgeRisk = 'bg-secondary text-white';
        statusRisk = 'Risiko Rendah';
      }

      contentHtml = `
        <div class="mb-2 pb-2 border-bottom">
          <span class="badge ${badgeRisk} mb-1">${statusRisk}</span>
          <h6 class="mb-0 fw-bold"><i class="bi bi-water text-danger me-1"></i> ${nama}</h6>
        </div>
        <p class="mb-1"><strong>Jumlah Korban Terdampak:</strong> <span class="badge bg-danger fs-6">${korban} Jiwa</span></p>
        <p class="mb-1"><strong>Koordinat:</strong> ${feature.get('Y')}, ${feature.get('X')}</p>
        <div class="alert alert-light border small mt-2 mb-0 py-2">
          <strong>Rekomendasi Spasial:</strong> ${korban >= 150 ? 'Pembangunan tanggul & siaga logistik evakuasi darurat.' : 'Pemantauan debit air musiman.'}
        </div>
      `;
    }
    // C. DATA POLYLINE RUTE SURVEI & DRAINASE
    else if (feature.get('nama') && feature.get('tipe')) {
      contentHtml = `
        <div class="mb-2 pb-2 border-bottom">
          <span class="badge bg-warning text-dark mb-1">${feature.get('tipe')}</span>
          <h6 class="mb-0 fw-bold">${feature.get('nama')}</h6>
        </div>
        <p class="mb-1"><strong>Panjang Jalur:</strong> ${feature.get('panjang_km')} km</p>
        <p class="mb-1"><strong>Kondisi Fisik:</strong> ${feature.get('kondisi')}</p>
        <p class="mb-1"><strong>Status:</strong> ${feature.get('status_kelayakan')}</p>
      `;
    }
    // D. DATA BUFFER ANALISIS SPASIAL
    else if (feature.get('nama_zona')) {
      const risk = feature.get('tingkat_risiko');
      const badge = risk === 'Tinggi' ? 'bg-danger' : (risk === 'Sedang' ? 'bg-warning text-dark' : 'bg-success');
      contentHtml = `
        <div class="mb-2 pb-2 border-bottom">
          <span class="badge ${badge} mb-1">Zona Buffer: ${risk}</span>
          <h6 class="mb-0 fw-bold">${feature.get('nama_zona')}</h6>
        </div>
        <p class="mb-1"><strong>Radius Buffer:</strong> ${feature.get('radius_analisis')}</p>
        <p class="mb-1"><strong>Skor Kerentanan:</strong> ${feature.get('skor_kerentanan')}/100</p>
        <div class="alert alert-info border small mt-2 mb-0 py-2">
          <strong>Arahan Keputusan:</strong><br>${feature.get('rekomendasi_keputusan')}
        </div>
      `;
    }
    // E. BATAS KABUPATEN
    else if (feature.get('Kabupaten')) {
      contentHtml = `
        <h6 class="mb-1 fw-bold"><i class="bi bi-geo-alt-fill text-primary"></i> ${feature.get('Kabupaten')}</h6>
        <p class="mb-1 text-muted">Provinsi Riau, Indonesia</p>
        <p class="mb-0 small">Kode Wilayah: ${feature.get('FID')}</p>
      `;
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
  const feature = map.forEachFeatureAtPixel(pixel, feat => feat, { hitTolerance: 6 });

  // Update hover badge
  if (feature) {
    map.getTargetElement().style.cursor = 'pointer';
    const label = feature.get('name') || feature.get('Nama_Pemetaan') || feature.get('Kabupaten') || feature.get('nama_zona') || feature.get('nama');
    if (label) {
      hoverBadge.style.display = 'block';
      hoverBadge.innerHTML = `<i class="bi bi-geo-alt-fill me-1"></i> ${label}`;
    } else {
      hoverBadge.style.display = 'none';
    }

    // Highlight polygon kabupaten jika disentuh kursor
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
// Checkbox & List Box Filter Kategori Survei, Status, Banjir
// ============================================================
const filterSurveyAllCheckbox = document.getElementById('filter-survey-all');
const surveyCategoryCheckboxes = document.querySelectorAll('.filter-survey-category');
const urgencySelect = document.getElementById('select-urgency-filter');
const floodSeverityCheckboxes = document.querySelectorAll('.filter-flood-severity');
const searchInput = document.getElementById('search-input');
const clearSearchBtn = document.getElementById('btn-clear-search');
const resetFiltersBtn = document.getElementById('btn-reset-filters');

const counterSurveyEl = document.getElementById('counter-survey');
const counterFloodEl = document.getElementById('counter-flood');

function updateSurveyCounter() {
  const currentCount = gisDataSource.getFeatures().length;
  const totalCount = allGisFeatures.length;
  if (counterSurveyEl) counterSurveyEl.textContent = `${currentCount} / ${totalCount}`;
}

function updateFloodCounter() {
  const currentCount = banjirSource.getFeatures().length;
  const totalCount = allBanjirFeatures.length;
  if (counterFloodEl) counterFloodEl.textContent = `${currentCount} / ${totalCount}`;
}

function applySpatialFilters() {
  const query = (searchInput.value || '').trim().toLowerCase();

  // 1. FILTER DATA SURVEI GIS
  const selectedCategories = Array.from(surveyCategoryCheckboxes)
    .filter(cb => cb.checked)
    .map(cb => cb.value);

  const urgencyVal = urgencySelect.value; // 'all', 'critical', 'normal'

  const filteredGis = allGisFeatures.filter(feature => {
    const kat = feature.get('kategoriCode');
    const name = (feature.get('name') || '').toLowerCase();
    const desc = (feature.get('description') || '').toLowerCase();

    // Cek kategori checkbox
    if (!selectedCategories.includes(kat)) return false;

    // Cek urgensi analisis list box
    if (urgencyVal === 'critical') {
      if (!['jalan_rusak', 'sampah', 'drainase'].includes(kat)) return false;
    } else if (urgencyVal === 'normal') {
      if (!['jalan_bagus', 'pohon'].includes(kat)) return false;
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

  // 2. FILTER DATA BANJIR (BERDASARKAN TINGKAT KORBAN / ANALISIS DATA)
  const selectedSeverities = Array.from(floodSeverityCheckboxes)
    .filter(cb => cb.checked)
    .map(cb => cb.value);

  const filteredFlood = allBanjirFeatures.filter(feature => {
    const korban = Number(feature.get('Jumlah_Korban') || 0);
    const nama = (feature.get('Nama_Pemetaan') || '').toLowerCase();

    let sev = 'low';
    if (korban >= 200) sev = 'high';
    else if (korban >= 100) sev = 'medium';

    if (!selectedSeverities.includes(sev)) return false;

    if (query) {
      if (!nama.includes(query)) return false;
    }

    return true;
  });

  banjirSource.clear();
  banjirSource.addFeatures(filteredFlood);
  updateFloodCounter();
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

urgencySelect.addEventListener('change', applySpatialFilters);

floodSeverityCheckboxes.forEach(cb => {
  cb.addEventListener('change', applySpatialFilters);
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
  urgencySelect.value = 'all';
  floodSeverityCheckboxes.forEach(cb => (cb.checked = true));
  applySpatialFilters();
});

// ============================================================
// 12. KONTROL VISIBILITAS 5 LAYER (REQUIREMENT #5)
// ============================================================
document.getElementById('layer-kab-riau').addEventListener('change', function () {
  kabRiauLayer.setVisible(this.checked);
});

// Opsi kontrol visibilitas layer banjir disembunyikan
/*
document.getElementById('layer-banjir').addEventListener('change', function () {
  banjirLayer.setVisible(this.checked);
});
*/

document.getElementById('layer-gis-survey').addEventListener('change', function () {
  gisDataLayer.setVisible(this.checked);
});

document.getElementById('layer-polyline').addEventListener('change', function () {
  polylineLayer.setVisible(this.checked);
});

document.getElementById('layer-buffer-analysis').addEventListener('change', function () {
  bufferAnalysisLayer.setVisible(this.checked);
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
document.getElementById('btn-zoom-riau').addEventListener('click', () => {
  map.getView().animate({
    center: fromLonLat([101.55, 0.50]),
    zoom: 8,
    duration: 800
  });
});

document.getElementById('btn-zoom-pku').addEventListener('click', () => {
  map.getView().animate({
    center: fromLonLat([101.455, 0.528]),
    zoom: 14,
    duration: 800
  });
});

document.getElementById('btn-reset-map-view').addEventListener('click', () => {
  map.getView().animate({
    center: fromLonLat([101.4477, 0.5070]),
    zoom: 12.5,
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
        <p class="small text-muted mb-0">Lokasi prioritas penanganan mitigasi banjir & infrastruktur.</p>
      `;
      popupOverlay.setPosition(fromLonLat([lon, lat]));
    }, 200);
  });
});
