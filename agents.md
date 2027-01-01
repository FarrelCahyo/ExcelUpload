# Sheyla (UsagiBerry v2) — Project Agent Rules (`D:\goRich\dev\ExcelUpload`)

Panduan wajib untuk **Antigravity (AGY)** dan seluruh AI Agent yang bekerja pada repositori `ExcelUpload` (`Sheyla-usagiberry`).

## 1. Sinkronisasi goRich Obsidian Vault
- Sebelum memulai milestone besar, baca `D:\goRich\00Setup\Obsidian-Vault\00-Index.md`, `CONVENTIONS.md`, dan `Projects\dev.md` sesuai `D:\goRich\dev\AGENTS.md`.
- Setelah menyelesaikan milestone signifikan, perbarui bagian **Status Terkini & Handoff** di `Projects\dev.md` (`updated: YYYY-MM-DD`, `last_editor: agy`).
- **Dilarang keras** menyentuh `D:\goRich\00Setup\WSL\` maupun konfigurasi lokal `.obsidian\`.

## 2. Sumber Kebenaran Spesifikasi v2
Selalu baca dokumen berikut sebelum mengubah desain, aset 3D, atau kode:
- `docs/v2/prd_v2.md` — Tujuan produk, aturan 1-file-aktif, tanpa checklist, dan interaksi Usagi Berry Nurse.
- `docs/v2/sdd_v2.md` — Arsitektur static SPA Vercel, state `localStorage`, struktur komponen, animasi 60fps, dan strategi pengujian.
- `docs/v2/design_system_rules.md` — Aturan anti-slop untuk Figma (4 tema shift, tonal shadow, concentric radius) dan Blender (5 aset 3D kawaii clay/resin/glass).
- `art_refs/` — Referensi visual utama untuk UI mobile, 5 aset 3D Blender, dan 4 tema shift.

## 3. Batasan Arsitektur & Data (Non-Negotiable)
1. **100% Static Client-Side SPA (Vercel):** Tidak boleh menambah backend, server API, atau database eksternal. Semua parsing spreadsheet (`.xlsx`, `.xls`, `.xlsm`, `.ods`, `.csv`) berjalan di browser via Hybrid **SheetJS `0.20.3` (lazy `import('xlsx')`)** + `JSZip`/`DOMParser` khusus border/merge OOXML, penyimpanan menggunakan `localStorage` dengan validasi skema, dan build produksi (`npm run build`) harus langsung siap deploy ke Vercel (`vercel.json` tetap kompatibel).
2. **1 File = 1 Jadwal Aktif (Replace Mode, Tanpa Merge):** Jangan gabungkan (*merge*) banyak file Excel. Setiap unggah file baru (`.xlsx`/`.xls`/`.xlsm`/`.ods`/`.csv`) langsung menggantikan jadwal aktif secara bersih dan otomatis memilih tanggal hari ini (jika ada di file) atau tanggal pertama di file tersebut.
3. **Tanpa Checklist Interaktif:** Rincian tugas pendamping slot (TTV EMR, 5R1P, piket *stock*, MCU, dll.) **bukan checklist/checkbox**. Tampilkan sebagai *read-only pastel info pills* yang cepat dibaca sekilas.
4. **Parser Integrity:** Jangan merusak logika parsing Excel (`src/utils/excelParser.ts`) dan pastikan seluruh unit test (`npm test`) selalu lulus (menggunakan dummy fixtures anonim, bukan file jadwal asli RS).

## 4. Aturan Penggunaan 6 MCP
- **Blender MCP:** Buat 5 aset 3D kawaii (*Usagi Berry Nurse* 4 mood, botol kaca susu stroberi, awan marshmallow, stroberi glossy, bintang chubby). Simpan `.blend` di `assets-source/blender/` dan render WebP transparan ringan di `public/assets/kawaii/`. Patuhi aturan *zero raw primitives* di `DESIGN-SYSTEM-RULES.md`.
- **Figma MCP:** Susun *Design System* (4 tema shift, komponen *Klinik Pass*, *Week Strip*, *Floating Glass Dock*) sebelum implementasi CSS/React.
- **Context7 MCP:** Gunakan untuk memeriksa dokumentasi versi terbaru `motion` (Framer Motion), Tailwind CSS v4, dan `vite-plugin-pwa`.
- **Playwright MCP:** Gunakan untuk verifikasi visual & fungsional di viewport mobile (`390x844`) pada `localhost` (cek 4 tema shift, tap-to-squish kelinci, info tugas tanpa checklist, dan upload `.xlsx`).
- **GitHub MCP / Git CLI:** Kerjakan semua perubahan di branch `redesign/v2-usagiberry` dengan commit kecil dan deskriptif.
- **Vercel MCP:** Gunakan untuk memeriksa status proyek/deployment atau log build bila diperlukan.

## 5. Aturan Anti-Slop Visual & Performa HP
- **UI:** Dilarang shadow abu-abu polos (`rgba(0,0,0,0.1)`), dilarang teks `#000000` (pakai `#4A1525` / `#3D1C2E`), wajib *tonal layered shadow*, *inner top highlight*, dan *concentric border radius*.
- **Animasi HP (60fps):** Animasikan hanya `transform` dan `opacity` untuk efek latar (awan melayang, bintang berkedip, gelombang susu). Interaksi tombol/kelinci pakai *spring physics* (`stiffness: 300, damping: 20`). Wajib hormati `prefers-reduced-motion`.
