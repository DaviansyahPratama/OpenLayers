
import './style.css';

import { Map, View } from 'ol';
import TileLayer from 'ol/layer/Tile';
import VectorLayer from 'ol/layer/Vector';
import OSM from 'ol/source/OSM';
import VectorSource from 'ol/source/Vector';
import GeoJSON from 'ol/format/GeoJSON.js';
import { fromLonLat } from 'ol/proj';

import Feature from 'ol/Feature.js';
import Point from 'ol/geom/Point.js';

import {
  Icon,
  Style,
  Stroke
} from 'ol/style.js';

import Overlay from 'ol/Overlay.js';


// =====================================================
// 1. LAYER DATA KABUPATEN RIAU
// =====================================================

const kabRiau = new VectorLayer({

  background: '#1a2b39',

  source: new VectorSource({
    url: 'data/kab_riau.json',
    format: new GeoJSON(),
  }),

  style: {
    'fill-color': [
      'interpolate',
      ['linear'],
      ['get', 'FID'],
      1,
      '#ffff33',
      13,
      '#3358ff',
    ],
  },

});


// =====================================================
// 2. LAYER DATA BANJIR
// =====================================================

const banjir = new VectorLayer({

  source: new VectorSource({
    format: new GeoJSON(),
    url: 'data/banjir.json',
  }),

  style: new Style({

    image: new Icon({
      anchor: [0.5, 0.5],
      anchorXUnits: 'fraction',
      anchorYUnits: 'fraction',
      src: 'icon/flood.png',
      scale: 0.08,
    }),

  }),

});


// =====================================================
// 3. LAYER DATA GIS
// =====================================================

// Source GIS
const gisDataSource = new VectorSource();


// Pemetaan logo berdasarkan styleUrl
const gisLogo = {

  '#style1': new URL('./icon/jalan-bagus.svg', import.meta.url).href,

  '#style2': new URL('./icon/jalan-rusak.svg', import.meta.url).href,

  '#style3': new URL('./icon/sampah.svg', import.meta.url).href,

  '#style4': new URL('./icon/drainase.svg', import.meta.url).href,

  '#style5': new URL('./icon/pohon.svg', import.meta.url).href,

};

const defaultGisLogo = new URL('./icon/flood.png', import.meta.url).href;
const gisStyles = new globalThis.Map();

function getGisStyle(styleUrl) {
  const logo = gisLogo[styleUrl] || defaultGisLogo;

  if (!gisStyles.has(logo)) {
    gisStyles.set(logo, new Style({
      image: new Icon({
        src: logo,
        anchor: [0.5, 1],
        anchorXUnits: 'fraction',
        anchorYUnits: 'fraction',
        scale: 0.75,
        crossOrigin: 'anonymous',
      }),
    }));
  }

  return gisStyles.get(logo);
}


// Layer GIS
const gisDataLayer = new VectorLayer({

  source: gisDataSource,

  visible: true,

  declutter: true,

  style: feature => getGisStyle(feature.get('styleUrl')),

});


// =====================================================
// 4. MEMUAT DATA GIS DARI JSON
// =====================================================

fetch(new URL('./data/gis_data.json', import.meta.url))

  .then(response => {

    if (!response.ok) {

      throw new Error(
        'Gagal memuat GIS: ' + response.status
      );

    }

    return response.json();

  })

  .then(data => {
    if (!Array.isArray(data)) {
      throw new Error('Format GIS harus berupa array data.');
    }

    const features = data.flatMap(item => {
      const longitude = Number(item?.coordinates?.longitude);
      const latitude = Number(item?.coordinates?.latitude);

      if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) {
        console.warn('Data GIS dilewati karena koordinat tidak valid:', item);
        return [];
      }

      return [new Feature({
        geometry: new Point(fromLonLat([longitude, latitude])),
        name: item.name || '-',
        description: item.description || '-',
        timestamp: item.timestamp || '-',
        altitude: Number.isFinite(Number(item.coordinates.altitude))
          ? Number(item.coordinates.altitude)
          : null,
        styleUrl: item.styleUrl || '',
      })];
    });

    gisDataSource.addFeatures(features);

    console.log(`GIS berhasil dimuat: ${features.length} fitur.`);

  })

  .catch(error => console.error('Error GIS:', error));


// =====================================================
// 5. INISIALISASI PETA UTAMA
// =====================================================

const map = new Map({

  target: 'map',

  layers: [

    new TileLayer({

      source: new OSM()

    }),

    kabRiau,

    gisDataLayer,

    banjir

  ],

  view: new View({

    center: fromLonLat([

      101.447777,

      0.507068

    ]),

    zoom: 14,

  }),

});


// =====================================================
// 6. DEKLARASI POPUP
// =====================================================

const popup = new Overlay({

  element: document.getElementById('popup'),

  positioning: 'top-center',

  stopEvent: true,

  offset: [0, -15]

});

map.addOverlay(popup);


// Tombol tutup popup
document.getElementById('popup-closer').addEventListener(
  'click',
  function (event) {

    event.preventDefault();

    popup.setPosition(undefined);

  }
);


// =====================================================
// 7. EVENT KLIK PADA FITUR PETA
// =====================================================

map.on('singleclick', function (evt) {

  const feature = map.forEachFeatureAtPixel(

    evt.pixel,

    function (feat) {

      return feat;

    },

    {
      hitTolerance: 8
    }

  );

  if (feature) {

    const coordinates = feature.getGeometry().getCoordinates();

    let content = '<h3>Informasi Fitur</h3>';


    // INFORMASI DATA GIS

    if (feature.get('name')) {

      content = `

        <h3>Informasi Data GIS</h3>

        <p>
          <strong>Nama:</strong>
          ${feature.get('name')}
        </p>

        <p>
          <strong>Deskripsi:</strong>
          ${feature.get('description')}
        </p>

        <p>
          <strong>Timestamp:</strong>
          ${feature.get('timestamp')}
        </p>

        <p>
          <strong>Ketinggian:</strong>
          ${feature.get('altitude')} meter
        </p>

      `;

    }

    // INFORMASI DATA BANJIR / KABUPATEN

    else {

      content += `

        <p>
          Nama Daerah:
          <strong>
            ${feature.get('Nama_Pemetaan') || feature.get('Kabupaten') || '-'}
          </strong>
        </p>

        <p>
          Jumlah Korban:
          ${feature.get('Jumlah_Korban') ?? '-'}
        </p>

      `;

    }

    document.getElementById('popup-content').innerHTML = content;

    popup.setPosition(coordinates);

  } else {

    popup.setPosition(undefined);

  }

});


// =====================================================
// 8. HIGHLIGHT POLYGON
// =====================================================

const featureOverlay = new VectorLayer({

  source: new VectorSource(),

  map: map,

  style: {

    'stroke-color': 'rgba(255, 255, 255, 0.7)',

    'stroke-width': 2,

  },

});


let highlight;


const highlightFeature = function (pixel) {

  const feature = map.forEachFeatureAtPixel(

    pixel,

    function (feature) {

      return feature;

    }

  );

  if (feature !== highlight) {

    if (highlight) {

      featureOverlay.getSource().removeFeature(highlight);

    }

    if (feature) {

      featureOverlay.getSource().addFeature(feature);

    }

    highlight = feature;

  }

};


// =====================================================
// 9. MENAMPILKAN INFORMASI KABUPATEN
// =====================================================

const displayFeatureInfo = function (pixel) {

  const feature = map.forEachFeatureAtPixel(

    pixel,

    function (feat) {

      return feat;

    }

  );

  const info = document.getElementById('info');

  if (feature) {

    info.innerHTML = feature.get('Kabupaten') || ' ';

  } else {

    info.innerHTML = ' ';

  }

};


// =====================================================
// 10. EVENT POINTER MOUSE
// =====================================================

map.on('pointermove', function (evt) {

  if (evt.dragging) {

    popup.setPosition(undefined);

  }

  const pixel = map.getEventPixel(evt.originalEvent);

  highlightFeature(pixel);

  displayFeatureInfo(pixel);

});


// =====================================================
// 11. CHECKBOX VISIBILITAS LAYER
// =====================================================


// Layer Kabupaten

const polygonLayerCheckbox = document.getElementById('polygon');

polygonLayerCheckbox.addEventListener('change', function () {

  kabRiau.setVisible(this.checked);

});


// Layer Banjir

const pointLayerCheckbox = document.getElementById('point');

pointLayerCheckbox.addEventListener('change', function () {

  banjir.setVisible(this.checked);

});


// Layer GIS

const gisLayerCheckbox = document.getElementById('gis');

gisLayerCheckbox.addEventListener('change', function () {

  gisDataLayer.setVisible(this.checked);

});


// =====================================================
// 12. SELESAI
// =====================================================
