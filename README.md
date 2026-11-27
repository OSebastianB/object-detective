# Object Detective

Aplikasi web untuk pengenalan objek. Fase ini berisi kerangka aplikasi, navigasi, penyimpanan lokal, dan Dashboard. Halaman Scanner, History, Find It!, dan About belum dikerjakan.

## Menjalankan

Perlu Node.js 22.22 atau lebih baru.

```bash
npm install
npm run dev
```

Buka `http://localhost:5173`.

| Script | Fungsi |
|---|---|
| `npm run dev` | Server pengembangan |
| `npm run dev:phone` | HTTPS dan `--host`, untuk uji di ponsel nanti |
| `npm run lint` | oxlint |
| `npm run test` | unit test |
| `npm run build` | produksi ke `dist` |
| `npm run preview` | pratinjau hasil build |

## Dashboard

Total deteksi, jumlah sesi, dan enam objek terakhir dibaca dari LocalStorage (`od:v1:history`, `od:v1:stats`). Jika belum ada data, yang tampil adalah keadaan kosong. Pilihan bahasa objek EN/ID disimpan di `od:v1:settings`.

Belum ada kamera pada fase ini. Frame tidak dikirim ke jaringan.
