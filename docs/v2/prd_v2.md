# PRD v2 — Sheyla (UsagiBerry v2 Redesign)

## 1. Ringkasan Produk
**Sheyla** (*Sheyla-usagiberry*) adalah aplikasi web *static client-side* (di-hosting di Vercel) yang mengubah tabel jadwal shift Excel (`.xlsx`) resmi asisten klinik **Internis-Bedah, Dahlia, MCU & Family Care — RS Telogorejo Semarang** menjadi pengalaman mobile yang cepat dibaca, hangat, dan menggemaskan untuk penggunaan harian oleh **Afiz**.

## 2. Tujuan Perombakan v2
1. **Menyederhanakan alur upload menjadi 1 File Aktif (Replace Mode)** agar tidak ada kebingungan akibat penggabungan jadwal lama dan *overlap* tanggal antar file periode.
2. **Menaikkan kualitas visual ke level Gen-Z Kawaii Tactile** (tema **Usagi Berry Nurse**, awan, susu stroberi, stroberi, dan bintang dengan aset 3D clay/resin dari Blender serta Design System dari Figma).
3. **Menghadirkan interaksi emosional yang hidup di HP (60fps)** melalui maskot **Usagi Berry Nurse** yang interaktif saat disentuh.
4. **Menjaga antarmuka tetap ringan dan fokus baca cepat** tanpa elemen yang tidak terpakai (menghapus konsep *checklist* tugas).

## 3. Kebutuhan Fungsional Utama

### 3.1 Alur Upload & Manajemen Data (Single Active Schedule)
- **Replace Mode:** Mengunggah file `.xlsx` baru langsung menggantikan jadwal aktif sebelumnya di `localStorage`. Tidak ada fitur *merge* multi-file.
- **Auto-Select Tanggal:** Setelah file berhasil diparsing, aplikasi otomatis membuka tanggal **hari ini** jika tersedia di dalam file; jika file berisi jadwal periode mendatang, otomatis memilih **tanggal pertama** di file tersebut.
- **Info Periode Aktif:** Header menampilkan *pill badge* nama file & rentang tanggal aktif (misal: `DESEMBER MG 3 · 1–20 Des`) beserta akses cepat untuk mengganti file.

### 3.2 Layar Utama: Tab `Hari Ini` (Afiz)
Harus menjawab 3 pertanyaan inti dalam < 2 detik: **Jam masuk berapa**, **Dokternya siapa**, dan **Status hari ini apa**.
- **Header Langit Animasi:** Lapisan awan melayang pelan, bintang berkedip halus, garis pemisah gelombang susu stroberi (*SVG milk wave*), dan maskot **Usagi Berry Nurse** mengintip di atas kartu utama.
- **Horizontal 7-Day Week Strip:** Deretan 7 tanggal (*swipeable*) dengan titik warna indikator status shift di bawah setiap tanggal (kuning = Pagi, ungu = Sore, pink = Lembur 2 Slot, hijau = Cuti/LP).
- **Hero Card ("Klinik Pass / Cute Ticket"):**
  - **Bagian Atas:** Jam masuk efektif berukuran besar (`tabular-nums`), nama dokter utama, *status pill* shift, dan widget mini **Botol Susu Stroberi Countdown** (*"X hari lagi libur/cuti"* dihitung otomatis dari sisa tanggal pada file Excel aktif).
  - **Pemisah:** Garis putus-putus gaya sobekan tiket (*ticket perforation*).
  - **Bagian Bawah (Read-Only Info Tugas):** Rincian tugas pendamping slot dari Excel (TTV EMR, piket *stock* bedah, 5R1P, *ceklist* suhu, MCU, dll.) ditampilkan sebagai **pill/badge info pastel read-only** dengan aksen stroberi kecil (**tanpa checkbox / tanpa checklist interaktif**).
  - **Quick Share:** Tombol 1-klik **Copy/Share Jadwal Hari Ini** dalam format teks rapi siap kirim ke WhatsApp.

### 3.3 Interaktivitas Maskot Usagi Berry Nurse
- **4 Mood Otomatis:** Maskot berubah otomatis sesuai status hari terpilih (`sunny` untuk Pagi, `moon` untuk Sore, `lembur` untuk Lembur 2 Slot, `sleepy` untuk Cuti/LP).
- **Animasi Idle:** Napas/anggukan lembut dan gerakan halus agar terasa hidup.
- **Tap-to-Squish & Pesan Penyemangat:** Saat kelinci di-tap, jalankan animasi memantul (*spring squish*), efek pipi merona + percikan bintang, dan tampilkan *speech bubble* acak berisi pesan penyemangat berbahasa Indonesia yang kontekstual sesuai status shift (Pagi, Sore, Lembur 2 Slot, Cuti/LP).

### 3.4 Tab Pendukung (Dipertahankan & Diselaraskan ke UI v2)
- **Tab `Cek Dokter`:** Pencarian dokter seluruh klinik, klik nama perawat tetap mengarahkan ke jadwal terkait.
- **Tab `Intip Perawat`:** Melihat jadwal rekan perawat lain + filter cepat rekan yang satu shift / sama-sama lembur hari itu.
- **Tab `Upload & PIC`:** Unggah/ganti file `.xlsx` (mode *replace*), informasi PIC, dan simulasi tukar slot.

## 4. Non-Functional Requirements
- **Deployment:** 100% static SPA di Vercel (tanpa backend).
- **Mobile-First & PWA:** Optimal di lebar layar `360px–430px`, mendukung *Add to Home Screen* (`vite-plugin-pwa`).
- **Performa:** Animasi stabil 60fps di perangkat mobile kelas menengah, total aset kawaii di `public/assets/kawaii/` ringan (WebP transparan terkompresi).
