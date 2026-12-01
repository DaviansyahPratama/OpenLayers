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
        tipe: 'Jalur Evakuasi Bebas Banjir',
        kategori: 'Evakuasi',
        kondisi: 'Bagus & Aspal Mulus',
        panjang_km: 4.15,
        keterangan: 'Rute evakuasi darurat menuju dataran lebih tinggi jika terjadi luapan sungai',
        status_kelayakan: 'Sangat Layak / Siaga 1'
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

function createCirclePolygon(centerLon, centerLat, radiusKm, pointsCount = 36) {
  const coords = [];
  const kmToDegLat = 1 / 110.574;
  const kmToDegLon = 1 / (111.320 * Math.cos(centerLat * Math.PI / 180));
  
  for (let i = 0; i <= pointsCount; i++) {
    const angle = (i * 360 / pointsCount) * (Math.PI / 180);
    const lon = centerLon + radiusKm * kmToDegLon * Math.cos(angle);
    const lat = centerLat + radiusKm * kmToDegLat * Math.sin(angle);
    coords.push([lon, lat]);
  }
  return [coords];
}

const banjirPath = path.join(__dirname, 'data', 'banjir.json');
const banjirData = JSON.parse(fs.readFileSync(banjirPath, 'utf8'));

// Ambil titik banjir dengan korban tertinggi
const highRiskSpots = banjirData.features
  .filter(f => f.properties && f.properties.Jumlah_Korban >= 180)
  .slice(0, 5);

const analysisFeatures = [];

highRiskSpots.forEach((spot, idx) => {
  const [lon, lat] = spot.geometry.coordinates;
  const korban = spot.properties.Jumlah_Korban;
  const nama = spot.properties.Nama_Pemetaan;

  // Buffer 1.5 km (Zona Merah - Bahaya Tinggi)
  analysisFeatures.push({
    type: 'Feature',
    id: 'analisis-merah-' + (idx + 1),
    properties: {
      id: 'AN-R0' + (idx + 1),
      nama_zona: 'Zona Bahaya Dampak Banjir Kritis: ' + nama,
      tingkat_risiko: 'Tinggi',
      kategori_analisis: 'Risiko Tinggi',
      radius_analisis: '1.5 km Buffer',
      jumlah_korban: korban,
      skor_kerentanan: 90 + idx * 2,
      rekomendasi_keputusan: 'Prioritas 1: Pembangunan tanggul darurat, pemasangan sirine EWS (Early Warning System), dan relokasi warga terdampak.',
      warna: '#dc3545'
    },
    geometry: {
      type: 'Polygon',
      coordinates: createCirclePolygon(lon, lat, 1.5)
    }
  });

  // Buffer 3.0 km (Zona Kuning - Waspada/Sedang)
  analysisFeatures.push({
    type: 'Feature',
    id: 'analisis-kuning-' + (idx + 1),
    properties: {
      id: 'AN-Y0' + (idx + 1),
      nama_zona: 'Zona Penyangga Dampak Banjir: ' + nama,
      tingkat_risiko: 'Sedang',
      kategori_analisis: 'Risiko Sedang',
      radius_analisis: '3.0 km Buffer',
      jumlah_korban: korban,
      skor_kerentanan: 65 + idx,
      rekomendasi_keputusan: 'Prioritas 2: Siaga logistik darurat, penyiapan tempat penampungan sementara, dan inspeksi tanggul sekunder.',
      warna: '#ffc107'
    },
    geometry: {
      type: 'Polygon',
      coordinates: createCirclePolygon(lon, lat, 3.0)
    }
  });
});

// Tambahkan zona analisis mitigasi kota Pekanbaru di area survei
analysisFeatures.push({
  type: 'Feature',
  id: 'analisis-pekanbaru-drainase',
  properties: {
    id: 'AN-PKU-01',
    nama_zona: 'Zona Intervensi Drainase & Penataan TPS Pekanbaru',
    tingkat_risiko: 'Tinggi',
    kategori_analisis: 'Infrastruktur Kritis',
    radius_analisis: '1.2 km Buffer Koridor Siak',
    jumlah_korban: 140,
    skor_kerentanan: 85,
    rekomendasi_keputusan: 'Prioritas 1: Normalisasi berkala drainase T21-T29, penertiban TPS liar di dekat aliran sungai, dan pelapisan aspal jalan bergelombang A3.',
    warna: '#dc3545'
  },
  geometry: {
    type: 'Polygon',
    coordinates: createCirclePolygon(101.455, 0.528, 1.2)
  }
});

analysisFeatures.push({
  type: 'Feature',
  id: 'analisis-pekanbaru-rth',
  properties: {
    id: 'AN-PKU-02',
    nama_zona: 'Zona Konservasi Ruang Terbuka Hijau & Resapan Alami',
    tingkat_risiko: 'Rendah (Aman)',
    kategori_analisis: 'Konservasi RTH',
    radius_analisis: '1.0 km Buffer Hijau',
    jumlah_korban: 0,
    skor_kerentanan: 20,
    rekomendasi_keputusan: 'Prioritas 3: Lindungi vegetasi pohon (T3, T10-T18) dari alih fungsi lahan sebagai kawasan resapan air pencegah limpasan permukaan.',
    warna: '#198754'
  },
  geometry: {
    type: 'Polygon',
    coordinates: createCirclePolygon(101.465, 0.505, 1.0)
  }
});

const spatialAnalysisGeoJSON = {
  type: 'FeatureCollection',
  crs: {
    type: 'name',
    properties: { name: 'EPSG:4326' }
  },
  features: analysisFeatures
};

fs.writeFileSync(path.join(__dirname, 'data', 'analisis_spasial.json'), JSON.stringify(spatialAnalysisGeoJSON, null, 2));
console.log('Created analisis_spasial.json with ' + analysisFeatures.length + ' features.');
