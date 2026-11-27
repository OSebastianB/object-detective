# Object Detective

Aplikasi web multimedia untuk pengenalan objek real-time lewat kamera smartphone. Deteksi berjalan di browser (TensorFlow.js + COCO-SSD); frame kamera tidak dikirim ke server.

Proyek mata kuliah Multimedia. Spesifikasi: [`docs/SPEC.md`](docs/SPEC.md).

## Persyaratan

- Node.js **22.22** atau lebih baru (disarankan 24 LTS)
- Browser modern dengan dukungan kamera: Chrome (Android) atau Safari (iPhone)
- Akses kamera hanya lewat **HTTPS** atau `localhost`

## Instalasi

```bash
npm install
```

## Menjalankan

```bash
npm run dev
```

Buka `http://localhost:5173`.

| Script | Fungsi |
|---|---|
| `npm run dev` | Server pengembangan |
| `npm run dev:phone` | HTTPS + `--host`, untuk uji kamera di ponsel |
| `npm run lint` | oxlint |
| `npm run test` | unit test (Vitest) |
| `npm run build` | build produksi ke folder `dist` |
| `npm run preview` | pratinjau hasil build |

## Uji di smartphone

1. Laptop dan HP di Wi-Fi yang sama.
2. Jalankan `npm run dev:phone`.
3. Buka `https://<IP-laptop>:5173` di Chrome (Android) atau Safari (iPhone).
4. Terima peringatan sertifikat self-signed.
5. Alamat `http://<IP>` **tidak** bisa mengakses kamera — harus HTTPS.
6. Jika sertifikat ditolak, gunakan URL hasil deploy HTTPS (lihat bagian Deploy).

## Struktur proyek

```
src/
  components/   UI: kamera, overlay, history, challenge, About, navigasi
  hooks/        useCamera, useObjectDetection, useSpeech, useLocalStorage, …
  services/     deteksi, kamera, audio, riwayat, challenge, snapshot, storage
  lib/          geometri overlay, loop deteksi, drawing
  data/         objects.json, kategori COCO, data challenge
  pages/        Dashboard, Scanner, History, Challenge, About, NotFound
  types/        tipe Detection, ObjectInfo, History, Challenge
docs/SPEC.md    spesifikasi produk & teknis
public/         aset statis + SPA fallback Netlify (`_redirects`)
vercel.json     SPA rewrite untuk Vercel
```

## Teknologi

| Kebutuhan | Pilihan |
|---|---|
| Framework | React 19 + Vite 8 + TypeScript |
| Styling | Tailwind CSS v4 |
| Routing | react-router |
| AI | `@tensorflow-models/coco-ssd` (SSDLite MobileNet v2) |
| TensorFlow.js | core / converter / backend-webgl / backend-cpu **4.22.0** |
| Browser API | MediaDevices, Canvas, SpeechSynthesis, LocalStorage |

## Cara kerja deteksi

1. Pengguna menekan **Start Scanning** (kamera belum aktif sebelumnya).
2. Izin kamera dan model dimuat secara paralel.
3. Frame video → tensor → model SSD → filtering (NMS) → bounding box di overlay → UI / narasi audio.
4. Inference dijadwalkan dengan `requestAnimationFrame`, jarak minimal ±100 ms, single-flight (tidak paralel dengan snapshot).
5. Label bounding box mengikuti bahasa ID/EN di pengaturan.

Diagram alur ada di halaman **About** (`/about`).

## Fitur utama

- **Dashboard** — ringkasan sesi, objek terakhir, ilustrasi CV
- **AI Live Scanner** — deteksi live, confidence slider, switch camera, pause/resume/stop, ObjectInfoCard + Listen
- **Scan Snapshot** — tangkap frame beku, unduh/share PNG (tidak diunggah otomatis)
- **Scan History** — pencatatan setelah 3 inference berturut-turut + jeda 5 detik; search/filter/sort; data di LocalStorage
- **Find It!** — tantangan berlevel; skor disimpan terpisah dari history. Jika tab disembunyikan/layar dikunci: sisa waktu ditahan, kamera dilepas, lanjut dengan Continue/Start
- **About** — penjelasan teknologi, diagram pipeline SVG, daftar 80 kelas, privasi & keterbatasan

## Unsur multimedia

| Unsur | Implementasi |
|---|---|
| Video | Live camera feed |
| Image | Snapshot PNG, ilustrasi, visual kategori |
| Graphics | Bounding box dan overlay |
| Animation | Scan line, transisi, animasi sukses Find It! |
| Audio | Narasi informasi objek (SpeechSynthesis) |
| Interactivity | Kontrol scanner, filter history, challenge |
| AI | Deteksi real-time dengan model pretrained |

## Privasi

- Frame / video kamera **tidak pernah** dikirim ke jaringan untuk deteksi.
- Foto snapshot hanya dibuat atas aksi pengguna; tidak disimpan otomatis di server.
- Tanpa login, analytics, atau pengumpulan data pribadi.
- Riwayat, statistik, progress Find It!, dan pengaturan disimpan lokal (`od:v1:*` di LocalStorage).

Bobot model COCO-SSD diunduh dari `storage.googleapis.com` saat pertama dimuat (butuh internet). Opsional: set `VITE_MODEL_URL` ke `model.json` yang di-host sendiri beserta shard-nya.

## Keterbatasan

- Hanya **80 kategori** COCO yang dikenali.
- Hasil dipengaruhi cahaya, jarak, ukuran objek, dan oklusi.
- Model bisa salah deteksi; skor confidence **bukan** jaminan kebenaran.
- Butuh konteks aman (HTTPS / localhost) dan browser yang mendukung `getUserMedia`.
- Di luar cakupan: backend, login, database server, training model, face recognition, perekaman video, PWA/offline.

## Deploy HTTPS (Vercel / Netlify)

Build: `npm run build` → output folder `dist`.

SPA fallback sudah disiapkan agar refresh pada rute seperti `/scanner` tidak 404:

- **Vercel:** `vercel.json` (rewrite ke `index.html`)
- **Netlify:** `public/_redirects` (disalin ke `dist` saat build)

Contoh alur:

1. Hubungkan repositori ke Vercel atau Netlify.
2. Build command: `npm run build`
3. Publish directory: `dist`
4. Setelah deploy, buka URL HTTPS di ponsel untuk uji kamera tanpa sertifikat self-signed.

Jangan deploy tanpa persetujuan pemilik proyek jika bekerja dalam tim/agen AI.

## Troubleshooting

| Masalah | Saran |
|---|---|
| Kamera tidak muncul / izin ditolak | Izinkan kamera di pengaturan situs; Retry; pastikan bukan HTTP biasa di IP LAN |
| `NotReadableError` | Tutup aplikasi lain yang memakai kamera, lalu Retry |
| Model gagal dimuat | Periksa koneksi internet; Retry; atau host model lewat `VITE_MODEL_URL` |
| Performa lambat | Backend jatuh ke CPU jika WebGL gagal — normal, tapi lebih lambat |
| Refresh `/scanner` 404 di hosting | Pastikan `vercel.json` atau `_redirects` ikut ter-deploy |
| Sertifikat `dev:phone` ditolak | Terima peringatan self-signed, atau pakai URL deploy HTTPS |
| Suara tidak jalan | Pastikan ketukan Play pertama dari pengguna; cek voice bahasa ID/EN di sistem |
| Data hilang setelah clear site data | LocalStorage dihapus browser; tidak ada backup cloud |

## Lisensi / catatan akademik

Proyek tugas kuliah. Model COCO-SSD dan TensorFlow.js mengikuti lisensi masing-masing upstream.
