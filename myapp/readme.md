# WebGIS Riau - Pemetaan Kerentanan Banjir & Survei Spasial Infrastruktur Lingkungan

Aplikasi Sistem Informasi Geografis (SIG) berbasis web menggunakan **OpenLayers**, **Vite**, dan **Bootstrap 5** yang dikembangkan untuk memenuhi tugas **Progres Proyek 2**.

Aplikasi ini mengintegrasikan data titik persebaran bencana banjir Provinsi Riau dengan data hasil survei lapangan kondisi infrastruktur di Kota Pekanbaru (jalan, drainase, persampahan, dan vegetasi pohon).

---

## 📌 Ringkasan Pemenuhan Persyaratan Tugas

| No | Persyaratan Tugas | Implementasi dalam WebGIS |
|---|---|---|
| **2** | **Filterisasi Data Spasial Survey** menggunakan check box atau list box berdasarkan kategori atau analisis data | • Filter Checkbox Kategori Survei (Jalan Bagus, Jalan Rusak, Tempat Sampah, Saluran Drainase, Pohon).<br>• Filter List Box / Dropdown Analisis Status Urgensi Penanganan (Prioritas 1: Kritis vs Prioritas 2: Normal/Aman).<br>• Filter Checkbox Tingkat Korban Banjir (Tinggi >200 jiwa, Sedang 100-199 jiwa, Rendah <100 jiwa).<br>• Live Search box pencarian nama titik & counter statistik real-time. |
| **3** | **Halaman Home (Profil Web)** yang berisi penjelasan profil web (tidak langsung menampilkan peta) | • Tampilan awal (landing page) saat web pertama kali diakses adalah **Halaman Beranda (Profil Web)**.<br>• Memuat latar belakang studi kasus, tujuan sistem, ringkasan 5 layer data spasial, metodologi analisis spasial, kartu statistik, dan profil tim pengembang.<br>• Tombol CTA "Buka Peta Spasial" & "Lihat Hasil Analisis & Rekomendasi" untuk beralih secara mulus ke tampilan peta interaktif. |
| **4** | **Visualisasi Data** (perbedaan warna, symbol/icon, ukuran point, dll) | • **Perbedaan Ukuran Point (Graduated Symbol)**: Titik banjir memiliki ukuran lingkaran dan warna proporsional berdasarkan korban terdampak (merah tebal radius 16px untuk korban >200, oranye radius 11.5px untuk korban 100-199, kuning radius 7.5px untuk korban <100).<br>• **Perbedaan Symbol/Icon**: Titik survei lapangan menggunakan icon pin SVG custom berkualitas tinggi untuk masing-masing kategori.<br>• **Perbedaan Warna (Choropleth)**: Poligon 12 Kabupaten/Kota Riau diwarnai secara tematik dengan stroke putih tegas dan efek highlight kursor mouse.<br>• **Styling Polyline**: Garis rute jalan (oranye solid), saluran drainase (biru toska putus-putus), dan jalur evakuasi (hijau solid).<br>• **Visualisasi Buffer**: Poligon semi-transparan dengan garis batas putus-putus untuk zonasi bahaya banjir. |
| **5** | **Minimal Menampilkan 3 Buah Layer Data** (mencakup point, polyline, polygon, dan hasil analisis) | Menyediakan **5 Layer Spasial**: <br>1. *Layer Batas Kabupaten Riau* (Polygon)<br>2. *Layer Titik Sebaran Banjir* (Point Graduated)<br>3. *Layer Titik Survei GIS Lapangan* (Point Custom SVG Icon)<br>4. *Layer Jaringan Rute & Drainase* (Polyline)<br>5. *Layer Zona Buffer Analisis Spasial* (Polygon Buffer) |
| **6** | **Penerapan Analisis Spasial untuk Pengambilan Keputusan** sesuai topik / studi kasus | • **Metode Buffer Spasial**: Zonasi bahaya dampak banjir radius 1.5 km (Zona Kritis) dan 3.0 km (Zona Penyangga) dari konsentrasi titik banjir terparah.<br>• **Analisis Kedekatan (Proximity)**: Evaluasi korelasi penumpukan sampah liar di dekat saluran drainase primer Pekanbaru.<br>• **Spatial Decision Support System (SDSS)**: Halaman khusus matriks rekomendasi kebijakan penanganan banjir dan infrastruktur dengan tombol interaktif "Lihat Peta" untuk fokus langsung ke lokasi terkait. |

---

## 🗂️ Struktur File Proyek

```text
myapp/
├── data/
│   ├── kab_riau.json             # Data Poligon Batas Kabupaten Provinsi Riau
│   ├── banjir.json               # Data Point Titik Sebaran Banjir & Korban
│   ├── gis_data.json             # Data Point Hasil Survei Lapangan Fasilitas
│   ├── survey_polyline.json      # Data Polyline Jaringan Rute & Saluran Drainase
│   └── analisis_spasial.json     # Data Poligon Buffer Hasil Analisis Spasial
├── icon/
│   ├── jalan-bagus.svg           # Simbol SVG Jalan Bagus & Jembatan
│   ├── jalan-rusak.svg           # Simbol SVG Jalan Bergelombang / Rusak
│   ├── sampah.svg                # Simbol SVG Tempat Pembuangan Sampah (TPS)
│   ├── drainase.svg              # Simbol SVG Saluran Pembuangan Air
│   ├── pohon.svg                 # Simbol SVG Pohon & Ruang Terbuka Hijau
│   └── flood.png                 # Icon Marker Banjir
├── index.html                    # Halaman Utama (SPA: Home, Map, Analisis, Profil)
├── main.js                       # Logika OpenLayers, Layer, Filtering, Popups, SPA Navigation
├── style.css                     # Desain UI Modern, Responsif & Map Styling
├── package.json                  # Konfigurasi Dependency & Script
└── vite.config.js                # Konfigurasi Build Vite
```

---

## 🚀 Panduan Menjalankan Aplikasi

1. Buka terminal pada folder `myapp`:
   ```bash
   cd myapp
   ```

2. Jalankan server pengembangan (Development Server):
   ```bash
   npm start
   ```
   Aplikasi akan berjalan pada: **http://localhost:5173/**

3. Untuk membuat build siap produksi:
   ```bash
   npm run build
   ```
   Hasil build akan disimpan di folder `dist/`.

4. Untuk menjalankan pratinjau hasil build (Preview):
   ```bash
   npm run serve
   ```
