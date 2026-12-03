# Design System & 3D Asset Rules (`Sheyla / UsagiBerry v2`)

Dokumen aturan ketat (*anti-slop*) untuk **Figma MCP**, **Blender MCP**, dan **Tailwind CSS** agar tampilan terasa seperti aplikasi *lifestyle* Seoul/Tokyo modern yang taktil, manis, dan Gen-Z friendly.

## 1. Identitas Visual: Strawberry Milk Cloudland
- **Hero Character:** **Usagi Berry Nurse** (perawat kelinci putih gemoy bertopi perawat pastel pink dengan emblem stroberi, bertema stroberi dan susu).
- **5 Elemen Wajib:** Awan, Susu Stroberi, Stroberi, Kelinci Perawat, dan Bintang.
- **Referensi Visual:** Lihat 3 gambar di `art_refs/` (layar mobile utama, lembar 5 aset 3D Blender, dan 4 tema shift dinamis).

## 2. Sistem 4 Tema Shift Dinamis (Figma Tokens)

| Tema Shift | Status | Gradien Langit Header | Warna Aksen Utama | Tonal Shadow | Teks Utama |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Buttercream Sunrise** | Reguler Pagi (`sunny`) | `#FFF8DC` -> `#FFE9B8` | `#D97706` / `#FBBF24` | `rgba(245, 158, 11, 0.16)` | `#4A2511` |
| **Cotton-Candy Twilight** | Reguler Sore (`moon`) | `#F3E8FF` -> `#DDD6FE` | `#7E22CE` / `#A855F7` | `rgba(147, 51, 234, 0.16)` | `#3B1754` |
| **Strawberry Energy** | Lembur 2 Slot (`lembur`) | `#FFE4EE` -> `#FFC2D9` | `#E11D48` / `#FF4D79` | `rgba(255, 77, 121, 0.20)` | `#4A1525` |
| **Matcha Cloud Cozy** | Cuti / LP (`sleepy`) | `#ECFDF5` -> `#CCFBF1` | `#15803D` / `#34D399` | `rgba(16, 185, 129, 0.15)` | `#143D2B` |

## 3. Rules Anti-Slop untuk Figma & CSS
1. **Tonal Layered Shadow + Inner Highlight:** Dilarang memakai shadow hitam/abu-abu standar (`rgba(0,0,0,0.1)`). Setiap kartu utama wajib menggabungkan *tinted shadow* sesuai tabel tema + `inset 0 2px 4px rgba(255, 255, 255, 0.85)` agar terasa empuk (*puffy*).
2. **Concentric Border Radius:** Gunakan rumus `outerRadius = innerRadius + padding` (contoh: kartu luar `28px`, padding `12px`, komponen dalam `16px`).
3. **Kontras 3 Material:**
   - **Matte Cream/Milk Surface** untuk kartu utama (`#FFFFFF` / `#FFFDF9`).
   - **Frosted Glass** (`rgba(255,255,255,0.72)` + `backdrop-filter: blur(16px)` + border putih tipis) untuk *Floating Bottom Dock*.
   - **3D Clay & Glossy Accents** dari hasil render Blender untuk 5 elemen hero.
4. **Tipografi & Warna Teks:**
   - **Dilarang `#000000`.** Gunakan warna teks gelap bernuansa tema (`#4A1525` default).
   - Display / Jam / Nama Dokter: **Quicksand** (`font-weight: 700`, `font-variant-numeric: tabular-nums` untuk jam).
   - Body / Info Tugas / Label: **Plus Jakarta Sans** (`font-weight: 500–600`).
5. **Ruang Napas & Tanpa Clutter:** Hilangkan polkadot latar yang terlalu ramai; cukup latar krem-susu lembut (`#FFF8FA`) agar kartu *Klinik Pass* langsung menonjol. Tugas pendamping tampil sebagai *pastel info pills* rapi (bukan checkbox).

## 4. Rules Anti-Slop untuk Blender MCP (5 Aset 3D)
Simpan file sumber `.blend` di `assets-source/blender/` dan ekspor WebP transparan ke `public/assets/kawaii/`.

### Daftar 5 Aset Wajib
1. **Usagi Berry Nurse (4 pose/mood):** `usagi-sunny.webp`, `usagi-moon.webp`, `usagi-lembur.webp`, `usagi-sleepy.webp` (`512x512`).
   - Proporsi *chubby* imut (kepala besar, badan mungil, telinga membulat jatuh/sedikit miring), topi perawat pastel pink dengan emblem stroberi mungil, pipi merona halus.
2. **Botol Susu Stroberi Kaca (`milk-bottle.webp`, `256x256`):** Botol kaca transparan berisi susu stroberi *swirl* pink-putih, awan krim mini di permukaan, dan sedotan belang pink-putih.
3. **Awan Marshmallow (`cloud-soft.webp`, `512x256`):** Awan gembung berlapis organik dengan *soft pink under-bounce*.
4. **Stroberi Glossy (`strawberry-glossy.webp`, `128x128`):** Stroberi gemoy berlekuk biji halus + daun hijau pastel krem.
5. **Bintang Chubby (`star-chubby.webp`, `128x128`):** Bintang 5 sudut membulat warna kuning butter & baby pink.

### Standar Kualitas 3D (Wajib Dipatuhi)
- **Zero Raw Primitives:** Setiap objek wajib memakai **Subdivision Surface (Level 2–3)**, **Bevel** membulat, dan deformasi organik halus (*lattice/sculpt*). Tidak boleh ada sudut tajam atau bentuk kotak/bola mentah.
- **Shader Contrast:**
  - *Kelinci & Awan:* `Principled BSDF` + **Subsurface Scattering (SSS)** lembut + `Roughness: 0.55–0.70` (tekstur *matte clay / marshmallow*).
  - *Stroberi & Bintang:* `Coat Weight: 0.8–1.0` + `Roughness: 0.15–0.25` (tekstur *glossy resin / glazed candy*).
  - *Botol Susu:* `Transmission Weight: 0.92`, `IOR: 1.45`, `Roughness: 0.05` untuk kaca; isi susu memakai *matte-creamy SSS*.
- **Lighting & Render:** 3-Point *Soft Area Lights* besar (Key hangat, Fill pastel, Rim lembut) + *pastel bounce light* dari bawah. Kamera lensa `85mm` (minim distorsi), `Film > Transparent` aktif, render bersih tanpa *noise* (*Denoiser* aktif), lalu kompres ke WebP transparan (< 60KB untuk ikon, < 150KB untuk maskot).
