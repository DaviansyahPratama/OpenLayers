# WebGIS Survei Spasial Infrastruktur

Aplikasi Sistem Informasi Geografis berbasis **OpenLayers**, **Vite**, dan **Bootstrap 5** untuk menampilkan batas wilayah, rute survei, dan titik lokasi survei infrastruktur di Pekanbaru.

Pengguna dapat mencari dan menyaring titik berdasarkan kategori dan status, melihat detail survei pada popup, serta mengganti peta dasar.

## Struktur Proyek

```text
myapp/
├── data/
│   ├── gis_data.json          # Data titik lokasi survei
│   ├── pekanbaru_boundary.json # Batas wilayah Kota Pekanbaru
│   ├── survey_areas.kml      # Wilayah analisis survei
│   └── survey_polyline.json   # Rute survei dan drainase
├── icon/                      # Ikon kategori titik survei
├── index.html                 # Halaman beranda, peta, dan profil
├── main.js                    # Peta, filter, popup, dan navigasi
├── style.css                  # Gaya antarmuka
├── generate_data.cjs          # Pembuat data rute survei
├── package.json               # Konfigurasi dependency dan script
└── vite.config.js             # Konfigurasi Vite
```

## Menjalankan Aplikasi

1. Jalankan `npm start` di folder `myapp`.
2. Buka `http://localhost:5173/`.
3. Jalankan `npm run build` untuk membuat build produksi di folder `dist/`.
