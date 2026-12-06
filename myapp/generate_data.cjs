const fs = require('fs');
const path = require('path');

const surveyPolyline = {
  type: 'FeatureCollection',
  crs: {
    type: 'name',
    properties: { name: 'EPSG:4326' }
  },
  features: [
    {
      type: 'Feature',
      id: 'polyline-road-1',
      properties: {
        id: 'PL-01',
        nama: 'Rute Koridor Survei Jalan Utama (A1 - A5 - A3 - A4 - A6)',
        tipe: 'Jalur Survei Jalan & Jembatan',
        kategori: 'Jalan',
        kondisi: 'Campuran (Bagus & Sebagian Bergelombang)',
        panjang_km: 3.42,
        keterangan: 'Jalur penghubung survei fasilitas publik dan Jembatan Siak IV',
        status_kelayakan: 'Perlu Perbaikan Segmen A3-A4'
      },
      geometry: {
        type: 'LineString',
        coordinates: [
          [101.44218359664, 0.525127076823263],
          [101.447722890532, 0.525997676005161],
          [101.456583995644, 0.531705259577411],
          [101.462170540639, 0.525222418019213],
          [101.447669548247, 0.539574927536714]
        ]
      }
    },
    {
      type: 'Feature',
      id: 'polyline-drainase-1',
      properties: {
        id: 'PL-02',
        nama: 'Jaringan Saluran Drainase Primer Pekanbaru (T21 - T22 - T28 - T29)',
        tipe: 'Saluran Drainase Primer',
        kategori: 'Drainase',
        kondisi: 'Tersumbat Sebagian Sedimen & Sampah',
        panjang_km: 2.85,
        keterangan: 'Saluran pembuangan air utama menuju anak sungai Siak',
        status_kelayakan: 'Prioritas Normalisasi & Pengerukan'
      },
      geometry: {
        type: 'LineString',
        coordinates: [
          [101.445143049722, 0.532308713970409],
          [101.448232887479, 0.536723605706254],
          [101.464637485558, 0.519799041155466],
          [101.466446522171, 0.515807250778748],
          [101.466623552586, 0.510823742966084]
        ]
      }
    },
    {
      type: 'Feature',
      id: 'polyline-evakuasi-1',
      properties: {
        id: 'PL-03',
        nama: 'Rute Alternatif Jalur Evakuasi Cepat (Siak Bypass)',
        tipe: 'Jalur Alternatif Survei',
        kategori: 'Evakuasi',
        kondisi: 'Bagus & Aspal Mulus',
        panjang_km: 4.15,
        keterangan: 'Rute alternatif untuk menghubungkan beberapa lokasi survei',
        status_kelayakan: 'Layak'
      },
      geometry: {
        type: 'LineString',
        coordinates: [
          [101.44218359664, 0.525127076823263],
          [101.447669548247, 0.539574927536714],
          [101.456583995644, 0.531705259577411],
          [101.470025123318, 0.510324722793619],
          [101.480235747843, 0.498970177438245]
        ]
      }
    }
  ]
};

fs.writeFileSync(path.join(__dirname, 'data', 'survey_polyline.json'), JSON.stringify(surveyPolyline, null, 2));
console.log('Created survey_polyline.json');
