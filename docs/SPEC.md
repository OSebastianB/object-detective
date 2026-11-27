# Object Detective: Product & Technical Specification

> Real-Time AI Object Recognition Web Application. Proyek mata kuliah Multimedia.

## 1. Tujuan
Pengguna mengarahkan kamera smartphone ke benda di sekitar, lalu aplikasi mendeteksinya secara real-time, menampilkan bounding box dan informasi, membacakan narasi, menyimpan riwayat, dan menyediakan tantangan "Find It!". Semua fitur harus benar-benar berfungsi.

**Di luar cakupan:** backend, login, database server, training model, face recognition, perekaman video, PWA/offline.

## 2. Tech stack
| Kebutuhan | Pilihan |
|---|---|
| Runtime | Node.js 24 LTS (minimal 22.22) |
| Framework | React 19 + Vite 8, template `react-ts` dari `create-vite` |
| Bahasa & lint | TypeScript dan oxlint bawaan template. Jangan tambahkan typescript-eslint |
| Styling | Tailwind CSS v4 via `@tailwindcss/vite`, `@import "tailwindcss"` dan `@theme`. Tanpa konfigurasi PostCSS |
| Routing | `react-router` (import dari `react-router`) |
| AI | `@tensorflow-models/coco-ssd@2.2.3` |
| TensorFlow.js | `@tensorflow/tfjs-core`, `tfjs-converter`, `tfjs-backend-webgl`, `tfjs-backend-cpu`, semuanya **dipin ke 4.22.0** |
| Ikon | `lucide-react` |
| Test | `vitest` |
| HTTPS lokal | `@vitejs/plugin-basic-ssl`, hanya aktif pada mode khusus (`npm run dev:phone`) |
| Browser API | MediaDevices, Canvas, SpeechSynthesis, LocalStorage |

Jangan install paket payung `@tensorflow/tfjs`; paket modular di atas sudah cukup dan lebih ringan.

Scripts yang wajib ada: `dev`, `dev:phone` (HTTPS + `--host`), `build`, `preview`, `lint`, `test` (`vitest run`).

## 3. Struktur project
```
src/
  components/   CameraScanner/ DetectionOverlay/ ObjectInfoCard/ AudioPlayer/
                Navbar/ Dashboard/ ScanHistory/ Challenge/ ui/
  hooks/        useCamera.ts useObjectDetection.ts useSpeech.ts useLocalStorage.ts
  services/     detectionService.ts cameraService.ts audioService.ts
                historyService.ts challengeService.ts snapshotService.ts storageService.ts
  lib/          geometry.ts drawDetections.ts
  data/         objects.json objectDatabase.ts categories.ts challengeData.ts
  pages/        Dashboard.tsx Scanner.tsx History.tsx Challenge.tsx About.tsx NotFound.tsx
  types/        detection.ts object.ts history.ts challenge.ts
  App.tsx  main.tsx  index.css
```

## 4. Tipe data inti
```ts
type Lang = 'id' | 'en';
type Localized = Record<Lang, string>;

interface Detection {
  className: CocoClass;                    // union 80 kelas
  score: number;                           // 0..1
  bbox: [x: number, y: number, w: number, h: number]; // piksel video asli
}
interface ObjectInfo {
  className: CocoClass;
  category: Category;
  name: Localized; description: Localized; uses: Localized; funFact?: Localized;
  isGeneric: boolean;
}
interface HistoryEntry {
  className: CocoClass;
  firstSeenAt: string; lastSeenAt: string; // ISO 8601
  lastScore: number; bestScore: number;
  count: number;                           // jumlah kemunculan, bukan jumlah frame
  recent: { at: string; score: number }[]; // maksimal 20
}
interface Stats { sessions: number; totalDetections: number }
interface ChallengeProgress { score: number; completed: Record<string, number>; unlockedLevel: 1 | 2 | 3 }
```

## 5. Desain
Modern, minimalis, premium, futuristik: gaya Apple-like dan AI tool.

| Token | Nilai |
|---|---|
| background | `#101110` |
| surface | `#191B19` |
| accent | `#C6F36A` |
| text primary | `#F2F3EE` |
| text secondary | `#9A9F96` |
| danger | `#FF7A70` |

- System font stack, tanpa font eksternal. Rounded card (16–24px), border tipis, subtle glow hanya pada elemen aktif.
- Micro-interaction dan transisi 150–300ms. Hormati `prefers-reduced-motion`.
- Mobile-first, mulai lebar 360px tanpa horizontal overflow. Gunakan `100dvh`, `viewport-fit=cover`, dan safe-area inset.
- Target sentuh minimal 44px. Fokus keyboard terlihat, tombol ikon punya `aria-label`, status penting memakai `aria-live`.
- Navigasi: bottom bar di mobile, top bar di desktop. Menu: Dashboard, Scanner, Find It!, History, About.
- Bahasa UI: Inggris. Pilihan ID/EN (tersimpan di LocalStorage) mengatur informasi objek dan narasi.

## 6. Halaman dan fitur

### 6.1 Dashboard (`/`)
- Logo Object Detective (SVG buatan sendiri), headline **"Discover the World Around You."**, subtitle tentang AI object recognition.
- Tombol utama **Start Scanning** menuju `/scanner`.
- Hero dengan ilustrasi computer vision buatan sendiri (SVG/CSS): grid, garis scan, bounding box beranimasi. Beri tanda bahwa ini ilustrasi, bukan hasil deteksi.
- Total deteksi, jumlah sesi, dan 6 objek terakhir (diurutkan `lastSeenAt`), dengan empty state.

### 6.2 AI Live Scanner (`/scanner`), fitur utama
**Alur:** halaman terbuka dalam keadaan idle → pengguna menekan **Start Scanning** → izin kamera diminta dan model dimuat secara paralel → deteksi mulai saat keduanya siap. Kamera tidak boleh aktif sebelum tombol ditekan.

**Tampilan:** preview fullscreen/hampir fullscreen di mobile, kontrol di bawah, panel hasil berupa bottom sheet (mobile) atau sidebar (desktop).

**Status:** simpan `cameraStatus` (`idle | requesting | initializing | live | paused | error`) dan `modelStatus` (`idle | loading | ready | error`) secara terpisah. Label UI diturunkan dari keduanya: *AI Model Loading, Camera Initializing, AI Ready, Scanning, Object Detected, Paused, Error*.

**Kontrol** (hanya tampil/aktif jika relevan):
- **Start Scanning**: mulai kamera, model, dan loop.
- **Pause**: hentikan loop dan bekukan preview; stream tetap hidup.
- **Resume**: lanjutkan.
- **Stop Camera**: hentikan loop dan semua track, bersihkan canvas.
- **Switch Camera**: hentikan stream lama, buka kamera lain. Nonaktif jika hanya ada satu kamera atau sedang berpindah.
- **Capture Snapshot**: lihat 6.7.
- **Confidence slider**: 0.30–0.90, default **0.55**, tersimpan, berlaku tanpa restart.

### 6.3 Object Information
- Dibuka dengan mengetuk bounding box atau item di daftar hasil. Jika box bertumpuk, pilih yang luasnya paling kecil.
- Panel menyimpan salinan (kelas + skor saat dipilih), sehingga tidak berkedip atau hilang saat objek keluar frame.
- Isi: nama, kategori, confidence, deskripsi singkat, kegunaan, fakta menarik, tombol **Listen**.
- Data di `objects.json` (ID dan EN), diakses lewat `objectDatabase.ts`.
- Konten lengkap wajib untuk 20 kelas: `person, bottle, cup, fork, spoon, banana, apple, chair, couch, potted plant, dining table, tv, laptop, mouse, remote, keyboard, cell phone, book, clock, backpack`.
- Kelas lain: template generik dari nama kelas dan kategori, tanpa fakta karangan, dengan label "Generic information". Semua 80 kelas tetap punya nama ID dan EN.
- Cantumkan bahwa informasi berasal dari database lokal, bukan analisis AI terhadap benda tersebut. Fakta harus umum dan dapat diverifikasi.
- Untuk `person`: hanya info umum, tanpa menebak identitas, usia, gender, atau emosi.

### 6.4 Audio Recognition Guide
- `SpeechSynthesis`, membacakan nama, deskripsi, dan fakta menarik sesuai bahasa terpilih (`id-ID` / `en-US`).
- Kontrol Play, Pause, Resume, Stop. Pecah teks per kalimat. Implementasikan Pause sebagai `cancel()` dengan menyimpan indeks kalimat, lalu Resume mengulang dari kalimat itu, karena `pause()` bawaan tidak konsisten di sebagian browser mobile. Abaikan event `end`/`error` dari utterance yang sudah dibatalkan.
- Daftar voice dimuat asinkron (`voiceschanged`). Prioritaskan voice lokal (`localService`). Jika daftar voice tersedia tetapi tidak ada voice bahasa terpilih, tampilkan pesan. Jika daftar kosong, coba dengan `utterance.lang` dan tangani error.
- `speak()` pertama harus dipicu langsung oleh ketukan pengguna.
- Audio berhenti saat panel ditutup, objek atau bahasa diganti, atau pindah halaman.
- Browser tanpa dukungan: tombol nonaktif dengan penjelasan.

### 6.5 Scan History (`/history`)
- **Aturan pencatatan:** satu kemunculan dihitung jika suatu kelas terdeteksi pada 3 inference berturut-turut. Kelas itu baru dapat dihitung lagi setelah hilang minimal 5 detik. Beberapa box dengan kelas sama dihitung satu. Jangan menulis ke LocalStorage tiap frame.
- **Sesi:** bertambah satu ketika Start Scanning berhasil sampai deteksi berjalan. Pause, Resume, dan Switch Camera tidak menambah sesi. Sesi "Find It!" tidak menambah statistik maupun riwayat.
- Tampilan card/list: nama, waktu terakhir, confidence terakhir dan tertinggi, jumlah deteksi.
- Search (nama ID/EN), filter kategori, urutan terbaru/terbanyak, detail (termasuk 20 kemunculan terakhir), empty state.
- **Clear history** dengan dialog konfirmasi: menghapus riwayat dan statistik, tidak menghapus progress challenge.

### 6.6 Discovery Challenge "Find It!" (`/challenge`)
| Level | Target | Waktu | Confidence minimal | Poin dasar |
|---|---|---|---|---|
| 1 Easy | chair, bottle, cup | 60 dtk | 0.55 | 100 |
| 2 Medium | laptop, keyboard, mouse, cell phone, book | 45 dtk | 0.60 | 200 |
| 3 Hard | remote, backpack, potted plant, clock, spoon | 30 dtk | 0.65 | 300 |

- Alur: pilih level → tampil target "Find a bottle" → ketuk Start → kamera aktif → berhasil jika target memenuhi ambang pada 3 inference berturut-turut → animasi success → skor → Next / Quit.
- Skor = poin dasar + (sisa detik × 2). Satu ronde hanya memberi skor sekali.
- Level berikutnya terbuka setelah 3 keberhasilan pada level sebelumnya.
- Sediakan Skip (tanpa poin), Retry saat waktu habis, dan Reset progress dengan konfirmasi.
- Target tidak langsung berulang. Timer baru berjalan setelah kamera dan model siap, berhenti saat tab tersembunyi.
- Gunakan ulang hook kamera, hook deteksi, dan overlay dari Scanner. Jangan duplikasi.

### 6.7 Scan Snapshot
- Saat ditekan: salin frame video ke offscreen canvas pada resolusi asli, jalankan satu inference pada frame beku itu (melalui antrean yang sama, tidak paralel), lalu gambar box, label, dan skor dengan `drawDetections` yang sama. Ini menjamin box selaras dengan gambar.
- Kamera depan: snapshot di-mirror sama seperti preview, teks tetap terbaca.
- Tampilkan pratinjau, lalu **Download PNG** (`canvas.toBlob`) dengan nama `object-detective-YYYYMMDD-HHmmss.png`. Jika perangkat mendukung `navigator.canShare` untuk file, sediakan juga Share/Save (berguna di iOS).
- Revoke object URL setelah selesai. Tidak diunggah dan tidak disimpan otomatis.

### 6.8 About & Technology (`/about`)
Jelaskan computer vision, object detection, bounding box, pretrained model (COCO-SSD, SSDLite MobileNet v2, dataset COCO), akses kamera dan izin, privasi, serta keterbatasan: hanya **80 kategori**, dipengaruhi cahaya, jarak, ukuran, dan oklusi, bisa salah deteksi, dan confidence bukan jaminan kebenaran. Sertakan diagram SVG responsif: *Camera → Video frame → Tensor → SSD model → Filtering (NMS) → Bounding box → UI/Audio*, dan daftar 80 kelas.

## 7. Detection engine

### 7.1 Model
- Import `tfjs-backend-webgl` dan `tfjs-backend-cpu`. Coba `await tf.setBackend('webgl')`; jika gagal, pakai `cpu` dan beri tahu pengguna bahwa performa akan lambat. Lalu `await tf.ready()`.
- `cocoSsd.load({ base: 'lite_mobilenet_v2' })`, dimuat lewat dynamic `import()` agar bundle Dashboard tetap kecil.
- Cache satu promise model (singleton). Reset cache jika gagal agar tombol **Retry** berfungsi.
- `load()` tidak menyediakan callback progress: tampilkan status bertahap (menyiapkan backend → mengunduh model → warming up/siap). **Jangan buat persentase palsu.** Warm-up sudah dilakukan di dalam `load()`.
- Bobot model diunduh dari `storage.googleapis.com` saat pertama dimuat, jadi butuh internet. Opsional: dukung `VITE_MODEL_URL` (diteruskan ke `modelUrl`) untuk self-host `model.json` beserta semua shard-nya.

### 7.2 Loop
- `model.detect(video, 10, threshold)`: maksimal 10 hasil. Default library adalah 20 hasil dan skor 0.5, jadi selalu kirim kedua argumen.
- Jadwalkan dengan `requestAnimationFrame`, dengan jarak minimal 100ms antar inference (maksimal ±10 per detik) dan diperlambat otomatis jika inference lama.
- **Single-flight:** tidak boleh ada inference baru sebelum yang lama selesai, termasuk antara loop, snapshot, dan komponen berbeda. Letakkan kuncinya di `detectionService`.
- Jalankan hanya jika `video.readyState >= 2`, `videoWidth > 0`, tidak paused, dan tab terlihat.
- Gunakan generation token: hasil yang selesai setelah pause, stop, switch camera, atau unmount harus dibuang.
- `cancelAnimationFrame` saat cleanup. Hasil per frame jangan memicu render ulang seluruh halaman; gambar overlay lewat ref, dan perbarui daftar UI maksimal ±4 kali per detik.
- Pastikan jumlah tensor (`tf.memory().numTensors`) stabil selama scanning.

## 8. Kamera
```ts
getUserMedia({ audio: false, video: {
  facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } })
```
- Elemen video: `autoPlay muted playsInline` (wajib untuk iOS). Tangani penolakan `video.play()`.
- Panggil `enumerateDevices()` setelah izin diberikan. Switch Camera memakai `facingMode` atau `deviceId`.
- Hentikan **semua track** saat Stop, pindah route, unmount, `pagehide`, dan saat tab tersembunyi (tampilkan tombol untuk memulai lagi).
- Jika komponen sudah unmount ketika `getUserMedia` baru resolve, langsung hentikan stream tersebut.
- Dengarkan event `ended` pada track.

| Kondisi | Pesan dan aksi |
|---|---|
| `NotAllowedError`, `SecurityError` | Izin ditolak; cara mengaktifkan di pengaturan browser; Retry |
| `NotFoundError` | Kamera tidak ditemukan |
| `NotReadableError` | Kamera sedang dipakai aplikasi lain; tutup lalu Retry |
| `OverconstrainedError` | Coba ulang otomatis sekali dengan `video: true` |
| `!window.isSecureContext` | Harus dibuka lewat HTTPS atau localhost |
| `mediaDevices` tidak tersedia | Browser tidak didukung (termasuk sebagian in-app browser); buka di Chrome/Safari |
| Model gagal dimuat | Periksa koneksi; Retry |
| Error lain | Pesan umum dan Retry |

## 9. Overlay dan geometri
- `canvas.width = video.videoWidth`, `canvas.height = video.videoHeight`. Perbarui pada `loadedmetadata` dan `resize` video (rotasi HP, ganti kamera).
- Video dan canvas ditumpuk dalam satu container dengan ukuran CSS dan `object-fit` **yang identik** (`cover` di mobile, `contain` di desktop).
- Ketebalan garis dan ukuran font dikompensasi terhadap skala tampilan agar tetap terbaca.
- Label (`Bottle — 92%`) dijaga tetap di area yang terlihat, termasuk saat `cover` memotong video.
- Mirror hanya jika `facingMode` bukan `environment`: video di-flip dengan CSS, sedangkan koordinat box dibalik secara matematis (`x' = videoWidth - x - w`). Canvas tidak di-flip dengan CSS.
- Fungsi murni di `geometry.ts` untuk mapping video ↔ layar (cover, contain, mirror), dipakai juga untuk hit-testing ketukan, dan diuji unit.

## 10. Penyimpanan
- Key berawalan `od:v1:` (history, stats, challenge, settings).
- Satu `storageService` dengan validasi bentuk data, `try/catch`, fallback ke default jika data rusak, dan penanganan quota/private mode (aplikasi tetap jalan, beri tahu bahwa data tidak tersimpan).

## 11. Kategori (semua 80 kelas, gunakan nama persis ini)
| Category | Classes |
|---|---|
| People | person |
| Vehicle | bicycle, car, motorcycle, airplane, bus, train, truck, boat |
| Outdoor | traffic light, fire hydrant, stop sign, parking meter, bench |
| Animal | bird, cat, dog, horse, sheep, cow, elephant, bear, zebra, giraffe |
| Accessory | backpack, umbrella, handbag, tie, suitcase |
| Sports | frisbee, skis, snowboard, sports ball, kite, baseball bat, baseball glove, skateboard, surfboard, tennis racket |
| Kitchen | bottle, wine glass, cup, fork, knife, spoon, bowl |
| Food | banana, apple, sandwich, orange, broccoli, carrot, hot dog, pizza, donut, cake |
| Furniture | chair, couch, potted plant, bed, dining table, toilet |
| Electronics | tv, laptop, mouse, remote, keyboard, cell phone |
| Appliance | microwave, oven, toaster, sink, refrigerator |
| Indoor | book, clock, vase, scissors, teddy bear, hair drier, toothbrush |

## 12. Unsur multimedia (untuk penilaian)
| Unsur | Implementasi |
|---|---|
| Video | Live camera feed |
| Image | Snapshot PNG, ilustrasi, visual objek per kategori (ikon/SVG) |
| Graphics | Bounding box dan overlay |
| Animation | Scan line, transisi, success animation |
| Audio | Narasi informasi objek |
| Interactivity | Kontrol scanner, filter, challenge |
| AI | Deteksi real-time dengan pretrained model |

## 13. Pengujian

**Unit test:** mapping geometri (cover, contain, mirror, portrait/landscape), hit-testing, aturan pencatatan riwayat, skor dan unlock challenge, storage dengan data rusak, kelengkapan 80 kelas pada kategori dan nama.

**Manual (Android Chrome dan iPhone Safari):**
- [ ] Izin diterima dan ditolak menghasilkan UI yang benar
- [ ] Kamera belakang menjadi default; switch camera berfungsi
- [ ] Box menempel pada objek saat portrait, landscape, kamera depan, dan kamera belakang
- [ ] Pause, Resume, Stop berfungsi; indikator kamera mati setelah Stop atau pindah halaman
- [ ] Pindah tab / kunci layar tidak membuat aplikasi macet
- [ ] Snapshot selaras dan dapat diunduh atau disimpan
- [ ] Audio ID dan EN: play, pause, resume, stop
- [ ] History tetap ada setelah refresh; search, filter, clear berfungsi
- [ ] Challenge: sukses, timeout, skip, skor tersimpan
- [ ] Scanning 5 menit tanpa crash atau memori terus naik
- [ ] Tidak ada horizontal overflow pada lebar 360px

## 14. README dan deployment
README (bahasa Indonesia): instalasi, cara menjalankan, struktur, teknologi, cara kerja deteksi, privasi, keterbatasan, troubleshooting, dan:
- **Uji di smartphone:** `npm run dev:phone`, buka alamat `https://<IP-laptop>:5173` pada Wi-Fi yang sama dan terima peringatan sertifikat self-signed. Alamat `http://<IP>` tidak bisa mengakses kamera. Jika sertifikat ditolak, pakai URL hasil deploy.
- **Deploy HTTPS:** Vercel atau Netlify, build `npm run build`, output `dist`, dengan SPA fallback (`vercel.json` rewrites atau `public/_redirects`) agar refresh pada `/scanner` tidak 404.
