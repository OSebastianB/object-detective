# Object Detective

Aplikasi web untuk pengenalan objek real-time. Fase 5 menambah database info objek (ID/EN), panel ObjectInfoCard, dan narasi SpeechSynthesis.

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

## Scanner (Fase 5)

Kontrol: Start Scanning, Pause, Resume, Stop Camera, Switch Camera, Capture Snapshot, confidence slider (0.30–0.90, default 0.55, tersimpan).

Overlay canvas memakai resolusi video asli, `object-fit` sama dengan preview (`cover` mobile / `contain` desktop). Label box dan info objek mengikuti bahasa ID/EN di pengaturan.

Ketuk box atau baris hasil untuk membuka ObjectInfoCard (nama, kategori, confidence, deskripsi, kegunaan, fakta, Listen). 20 kelas punya konten lengkap; kelas lain memakai template generik berlabel "Generic information". Teks dari database lokal, bukan analisis AI terhadap benda di kamera.

Listen memakai `SpeechSynthesis` (`id-ID` / `en-US`) dengan Play, Pause (cancel + indeks kalimat), Resume, Stop. Audio berhenti saat panel ditutup, objek/bahasa diganti, atau pindah halaman.

Snapshot: salin frame → satu inference lewat antrean yang sama → gambar box → pratinjau → Download PNG / Share bila didukung. Tidak diunggah dan tidak disimpan otomatis.

Frame kamera tidak dikirim ke jaringan.
