# SDD v2 — Software Design Document (`Sheyla / UsagiBerry v2`)

## 1. Arsitektur Sistem (100% Static Client-Side SPA)
- **Runtime & Build:** React + TypeScript + Vite + Tailwind CSS v4, di-deploy sebagai static bundle ke **Vercel** (`npm run build` -> `dist/`).
- **Zero Backend:** Seluruh pemrosesan file `.xlsx` dijalankan di sisi klien menggunakan `xlsx` (SheetJS) melalui `src/utils/excelParser.ts`.
- **Persistensi Lokal:** Jadwal aktif disimpan di `localStorage` dengan skema versi baru (misal `sheyla_active_schedule_v2`). Tidak menyimpan daftar multi-file yang digabung dan tidak menyimpan state *checklist*.

## 2. Perubahan Model Data (`useScheduleStore`)
```ts
export interface ActiveScheduleState {
  fileName: string;          // contoh: "DESEMBER MG 3 2026 (1).xlsx"
  uploadedAt: string;        // ISO timestamp
  dateRange: {
    start: string;           // "YYYY-MM-DD"
    end: string;             // "YYYY-MM-DD"
  };
  book: ParsedScheduleBook;  // hasil parsing 1 file tunggal
}
```
- **Fungsi `uploadFile(file: File)`:** Menerima 1 file `.xlsx`, mem-parsing dengan `excelParser.ts`, langsung menimpa `ActiveScheduleState` sebelumnya (*replace mode*), lalu memanggil helper `resolveInitialDate(book, today)` untuk memilih hari ini (jika ada) atau tanggal pertama yang tersedia.
- **Helper `getNextDayOffCountdown(book, nurseName, currentDate)`:** Menghitung jumlah hari menuju status `CUTI_LP` berikutnya dalam rentang file aktif untuk ditampilkan pada widget **Botol Susu Stroberi**.

## 3. Struktur Direktori & Komponen Target
```text
public/
  assets/kawaii/
    usagi-sunny.webp
    usagi-moon.webp
    usagi-lembur.webp
    usagi-sleepy.webp
    milk-bottle.webp
    cloud-soft.webp
    strawberry-glossy.webp
    star-chubby.webp
  icons/                     # ikon PWA (192x192, 512x512)
src/
  components/
    layout/
      SkyHeader.tsx          # langit gradien per shift, awan parallax, bintang, milk wave SVG
      FloatingDock.tsx       # floating frosted-glass bottom nav 4 tab (spring active pill)
    kawaii/
      UsagiNurseMascot.tsx   # maskot 3D interaktif (idle + tap-to-squish + speech bubble)
      MilkCountdownWidget.tsx# widget botol susu stroberi countdown libur
      WeekStrip.tsx          # kalender 7 hari horizontal dengan dot status warna
      KlinikPassCard.tsx     # kartu utama model tiket (jam, dokter, status, pill tugas read-only)
    tabs/
      TabHariIniAfiz.tsx
      TabCekDokter.tsx
      TabIntipPerawat.tsx
      TabUploadPic.tsx
    UploadWelcomeScreen.tsx
  data/
    usagiQuotes.ts           # kumpulan pesan penyemangat per shift mood
  theme/
    shiftThemes.ts           # token warna, gradien langit, dan shadow untuk 4 tema shift
```

## 4. Library & Konfigurasi Animasi (Mobile 60fps)
- **Dependensi Baru:** `motion` (Framer Motion), `canvas-confetti`, `lucide-react`, `vite-plugin-pwa`.
- **Aturan Performa Animasi:**
  - Awan (`SkyHeader`): CSS `@keyframes` hanya memakai `transform: translate3d(...)`, durasi lambat `18s–26s`, `will-change: transform`.
  - Bintang: CSS `@keyframes` hanya memakai `opacity` dan `transform: scale(...)` dengan *staggered delay*.
  - Kelinci (`UsagiNurseMascot`): `motion.button` dengan `whileTap={{ scaleX: 1.12, scaleY: 0.88 }}`, transisi *spring* `{ type: "spring", stiffness: 300, damping: 20 }`, plus `AnimatePresence` untuk *speech bubble* (auto-hide setelah 4 detik).
  - Hormati `@media (prefers-reduced-motion: reduce)` dan `useReducedMotion()`.

## 5. Konfigurasi PWA & Vercel
- Tambahkan `VitePWA` di `vite.config.ts` (`registerType: 'autoUpdate'`, `display: 'standalone'`, `theme_color: '#FFF5F8'`, `background_color: '#FFF5F8'`).
- Pastikan `vercel.json` mempertahankan SPA rewrite dan cache header optimal untuk `/assets/kawaii/*`.

## 6. Rencana Pengujian & Verifikasi
1. **Unit & Integration Test (`npm test`):** Pastikan `excelParser.test.ts` lulus 100% dan perbarui `appFlow.test.tsx` untuk menguji *replace mode* (mengunggah file kedua menimpa file pertama tanpa merge) serta tidak adanya checkbox tugas.
2. **Production Build (`npm run build`):** Nol error TypeScript dan Vite bundle bersih siap deploy ke Vercel.
3. **E2E Visual Check (Playwright MCP):** Uji pada viewport `390x844` untuk memverifikasi:
   - Upload salah satu file `.xlsx` sampel.
   - Tampilan 4 tema shift (`Pagi`, `Sore`, `Lembur 2 Slot`, `Cuti/LP`).
   - Interaksi tap pada `UsagiNurseMascot` memunculkan *speech bubble*.
   - Tugas pendamping tampil sebagai *read-only pills* tanpa checkbox.
