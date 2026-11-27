# Object Detective

Aplikasi web untuk pengenalan objek real-time. Fase 4 menambah overlay bounding box, hit-testing, dan capture snapshot PNG.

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
| `npm run dev:phone` | HTTPS + `--host`, untuk uji kamera di ponsel |
| `npm run lint` | oxlint |
| `npm run test` | unit test |
| `npm run build` | produksi ke `dist` |
| `npm run preview` | pratinjau hasil build |

## Uji kamera di smartphone

1. Laptop dan HP di Wi-Fi yang sama.
2. Jalankan `npm run dev:phone`.
3. Buka `https://<IP-laptop>:5173` di Chrome (Android) atau Safari (iPhone).
4. Terima peringatan sertifikat self-signed.
5. `http://<IP>` tidak bisa mengakses kamera — harus HTTPS.

## Scanner (Fase 4)

Kontrol: Start Scanning, Pause, Resume, Stop Camera, Switch Camera, Capture Snapshot, confidence slider (0.30–0.90, default 0.55, tersimpan).

Overlay canvas memakai resolusi video asli, `object-fit` sama dengan preview (`cover` mobile / `contain` desktop). Kamera depan: preview di-mirror dengan CSS; koordinat box dibalik secara matematis; canvas tidak di-flip. Label box mengikuti bahasa ID/EN di pengaturan.

Snapshot: salin frame → satu inference lewat antrean yang sama → gambar box → pratinjau → Download PNG / Share bila `navigator.canShare` mendukung file. Tidak diunggah dan tidak disimpan otomatis.

Frame kamera tidak dikirim ke jaringan.
