# Object Detective: Aturan untuk AI Agent

Aplikasi web multimedia (proyek mata kuliah Multimedia) untuk deteksi objek real-time dengan kamera smartphone. Spesifikasi lengkap ada di `docs/SPEC.md`. Baca bagian yang relevan sebelum menulis kode.

## Aturan kerja
- Kerjakan **hanya fase yang diminta**. Setelah selesai, berhenti dan tunggu konfirmasi.
- Periksa isi repository dulu. Jangan menghapus atau menimpa file dan konfigurasi yang sudah ada tanpa menjelaskan alasannya.
- Tidak boleh ada mock, data deteksi palsu, tombol tanpa fungsi, `TODO`, atau placeholder pada fitur yang dinyatakan selesai.
- Jika sesuatu tidak didukung browser atau perangkat, tampilkan error state yang jelas. Jangan mensimulasikan keberhasilan.
- Jangan mengklaim sudah menguji hal yang tidak bisa kamu uji (kamera fisik, iPhone, Android, suara). Tulis sebagai "perlu diuji manual".
- Jika spesifikasi ambigu atau bertentangan dengan perilaku library, jelaskan dan tanyakan. Cek API di `node_modules`, jangan menebak.
- Jangan menambah dependency di luar daftar SPEC tanpa persetujuan.

## Standar kode
- TypeScript `strict`. Tanpa `any` dan tanpa `@ts-ignore`.
- Business logic di `services/`, `hooks/`, dan `lib/`. Komponen hanya mengurus UI.
- Fungsi murni (geometri, agregasi riwayat, skor) wajib punya unit test.
- Semua efek (rAF, timer, event listener, MediaStream, speech) wajib punya cleanup dan aman di React StrictMode.
- Styling memakai Tailwind v4 dan token di `@theme`. Jangan hardcode warna di komponen.

## Privasi (tidak boleh dilanggar)
- Frame atau video kamera tidak pernah dikirim ke jaringan.
- Foto dan video tidak disimpan otomatis. Snapshot hanya dibuat atas aksi pengguna.
- Tanpa login, analytics, atau pengumpulan data pribadi.

## Definition of Done per fase
1. `npm run lint`, `npm run test`, dan `npm run build` lulus.
2. Tidak ada error di browser console akibat kode aplikasi.
3. Laporkan: file yang diubah, cara menguji manual, dan keterbatasan yang tersisa.
