# Object Detective

Aplikasi web untuk pengenalan objek. Fase ini berisi kerangka aplikasi, navigasi, penyimpanan lokal, Dashboard, dan kontrol kamera pada Scanner (belum ada deteksi AI).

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

## Scanner (Fase 2)

Kontrol: Start Scanning, Pause, Resume, Stop Camera, Switch Camera. Kamera tidak aktif sebelum Start. Saat tab disembunyikan / layar dikunci / pindah halaman, semua track dihentikan.

Belum ada model AI pada fase ini. Frame tidak dikirim ke jaringan.
