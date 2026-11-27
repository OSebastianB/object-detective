# Object Detective

Aplikasi web untuk pengenalan objek real-time. Fase 3 menambah engine deteksi COCO-SSD pada Scanner (hasil sementara masih daftar teks; overlay bounding box menyusul).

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

## Scanner (Fase 3)

Kontrol: Start Scanning, Pause, Resume, Stop Camera, Switch Camera, confidence slider (0.30–0.90, default 0.55, tersimpan).

Alur Start: kamera dan model dimuat paralel. Deteksi mulai setelah keduanya siap. Inference memakai `detect(video, 10, threshold)`, single-flight, throttle ±10 FPS, daftar UI ±4 Hz.

Bobot model diunduh sekali dari `storage.googleapis.com` (butuh internet). Opsional: set `VITE_MODEL_URL` ke `model.json` self-host beserta shard-nya.

Frame kamera tidak dikirim ke jaringan. Belum ada bounding box overlay pada fase ini.
