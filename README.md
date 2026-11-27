# Object Detective

Aplikasi web untuk pengenalan objek real-time. Fase 6 menambah Scan History (aturan 3 frame + jeda 5 detik), statistik sesi, dan halaman History dengan search/filter/sort.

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

## Scanner & History (Fase 6)

Kontrol: Start Scanning, Pause, Resume, Stop Camera, Switch Camera, Capture Snapshot, confidence slider (0.30–0.90, default 0.55, tersimpan).

Overlay canvas memakai resolusi video asli, `object-fit` sama dengan preview (`cover` mobile / `contain` desktop). Label box dan info objek mengikuti bahasa ID/EN di pengaturan.

Ketuk box atau baris hasil untuk membuka ObjectInfoCard (nama, kategori, confidence, deskripsi, kegunaan, fakta, Listen). Listen memakai `SpeechSynthesis` dengan Play, Pause, Resume, Stop.

**Riwayat:** kelas dihitung setelah 3 inference berturut-turut; kelas yang sama baru dihitung lagi setelah hilang ≥ 5 detik; beberapa box kelas sama = satu. Sesi bertambah saat Start Scanning mencapai deteksi hidup (Pause/Resume/Switch tidak menambah). Data di LocalStorage (`od:v1:history`, `od:v1:stats`). Clear history menghapus riwayat + statistik, bukan progress Find It!.

Halaman History: search nama ID/EN, filter kategori, urutan terbaru/terbanyak, detail 20 sighting terakhir. Dashboard menampilkan total deteksi, sesi, dan 6 objek terakhir dari data yang sama.

Frame kamera tidak dikirim ke jaringan.
