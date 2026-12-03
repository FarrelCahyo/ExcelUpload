# UI Polish Blueprint v2.1 — Sheyla (Coquette Feminine, Multi-Dokter & Ultra-Interactive)

Dokumen spesifikasi lanjutan untuk menaikkan **Sheyla (UsagiBerry v2)** dari tampilan "rapi tapi datar" menjadi **super imut, feminin (*coquette strawberry milk*), tetap super enak dibaca untuk multi-dokter/multi-slot, dan hidup di setiap sentuhan di HP (60fps)**.

---

## 1. Prinsip Tata Letak: "Dekorasi di Pinggir, Keterbacaan di Tengah"
- **Zona Dekoratif & Interaktif (Langit Header, Sudut Kartu, Dock):** Tempat semua ornamen feminin (awan, bintang, maskot Usagi Berry Nurse, pita *coquette*, renda *scalloped*, hati melayang). Semuanya merespons sentuhan!
- **Zona Baca Utama (Dalam `KlinikPassCard`):** Latar putih-susu bersih (`#FFFDFC`), kontras teks tinggi, jarak antar elemen lega. Dekorasi tidak boleh menutupi teks jam masuk, nama dokter, maupun daftar tugas.

---

## 2. Peta Desain Masing-Masing Aset (`public/assets/kawaii/` + Ornamen SVG)

> **Prasyarat Aset:** Pastikan 8 file WebP di `public/assets/kawaii/` sudah ditimpa dengan paket **`kawaii-assets-v2-variatif.zip`** (kualitas *Pop Mart / vinyl toy* transparan).

| Aset / Ornamen | Ukuran Tampil di HP | Posisi & Peran | Animasi & Interaksi (60fps) |
| :--- | :--- | :--- | :--- |
| `usagi-sunny.webp` | `108–124px` | Mengintip di kanan-atas *Klinik Pass* (Shift Pagi) | Idle float halus + **Tap 1×** squish & quote manis + **Tap 3–5× Streak** (*Blush Overload* + hujan hati + counter *"Disayang ×N 💕"*) |
| `usagi-moon.webp` | `108–124px` | Mengintip di kanan-atas *Klinik Pass* (Shift Sore) | Sama seperti di atas + aura bintang lavender saat di-tap |
| `usagi-lembur.webp` | `112–128px` | Mengintip di kanan-atas *Klinik Pass* (Lembur 2 Slot) | Sama seperti di atas + percikan stroberi & pesan semangat lembur ekstra manis |
| `usagi-sleepy.webp` | `116–132px` | Mengintip di kanan-atas *Klinik Pass* (Cuti / LP) | Sama seperti di atas + gelembung tidur membesar lembut saat di-tap |
| `milk-bottle.webp` | `48–56px` | Widget *Countdown Libur* di pojok kanan kartu | **Tap-to-Shake:** botol bergoyang lucu (`rotate: [-8, 8, -5, 5, 0]`) + muncul 3 gelembung susu pink naik |
| `cloud-soft.webp` | `84–120px` (2–3 buah) | Latar langit `SkyHeader` (kiri & kanan atas) | Melayang *parallax* pelan + **hapus `pointer-events-none`** → tap awan bikin awan memantul kenyal (*jelly bounce*) |
| `star-chubby.webp` | `20–28px` (3–4 buah) | Tersebar di langit `SkyHeader` | Berkedip bergantian + **hapus `pointer-events-none`** → tap bintang bikin bintang berputar `360°` + *scale pop* |
| `strawberry-glossy.webp` | `16–20px` | Aksen pada badge periode, pill info tugas, & tombol utama | Sedikit goyang (*wobble*) saat pill atau tombol ditekan |
| **Ornamen SVG: Coquette Ribbon Bow** | `36–44px` | Hiasan manis di sudut kiri-atas *Klinik Pass* atau tengah pita header | Ringan (< 1KB SVG), warna pink satin menyesuaikan tema shift |
| **Ornamen SVG: Scalloped Lace Trim** | Full-width `10–12px` | Tepian bergelombang lembut di bawah gelombang susu header / pembatas kartu | Memberi kesan *diary / coquette stationery* yang feminin |
| **Ornamen SVG: Mini Floating Hearts** | `10–14px` | Muncul saat *Usagi Petting Streak* & aksen di tombol *Bagikan Jadwal* | Melayang naik lalu memudar (`transform` + `opacity` GPU-only) |

---

## 3. Upgrade Palet Warna: "Strawberry-Pink DNA" di Semua 4 Tema
Agar aplikasi **selalu terasa feminin, lembut, dan *girly*** di hari apa pun (tidak berubah jadi oranye-cokelat tua atau hijau kaku):

| Tema Shift | Gradien Langit Header | Kanvas Latar | Aksen Utama | Warna Pita & Aksen Feminin | Teks Utama (Tanpa `#000`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Pagi (Peach-Pink Sunrise)** | `#FFF3D6` → `#FFD9E4` | `#FFF9F7` | `#E85D75` (Coral Rose) | `#FF9EB5` (Blush Ribbon) | `#4E2332` |
| **Sore (Cotton-Candy Pink-Lavender)** | `#F5E6FF` → `#FFDDF0` | `#FCF8FF` | `#9348D8` (Berry Lavender) | `#F48FB1` (Pink Bow) | `#421D52` |
| **Lembur 2 Slot (Strawberry Milk Glow)** | `#FFE0EC` → `#FFB8D2` | `#FFF6F9` | `#E11D58` (Strawberry Pop) | `#FF6B9D` (Ribbon Glow) | `#4A1525` |
| **Cuti / LP (Strawberry-Matcha Cream)** | `#E6FAF0` → `#FFE6F0` | `#F8FDFB` | `#2D936C` (Soft Matcha) | `#FFA8C5` (Blush Bow) | `#234237` |

*Catatan:* Setiap tema tetap mempertahankan **sentuhan pink stroberi/blush** pada pita, bayangan lembut (*tonal shadow*), dan tombol utama agar identitas **Sheyla Strawberry Milk** terasa utuh setiap hari.

---

## 4. Layout Adaptif Multi-Dokter & Multi-Slot (`KlinikPassCard.tsx`)
Jadwal harian klinik dapat berisi **1 slot** atau **2 slot (Lembur)**, dan tiap slot dapat mendampingi **1 dokter** maupun **beberapa dokter sekaligus**. Layout harus beradaptasi otomatis agar selalu bersih dan cepat dipindai:

### A. Kondisi 1 Slot — 1 Dokter (Hero Mode)
- Bagian atas tiket menampilkan **Jam Masuk** besar (`text-4xl font-display tabular-nums`) + *Status Pill* (`Shift Pagi` / `Shift Sore`) + **Botol Susu Countdown** di kanan.
- Tepat di bawah jam: nama **1 dokter** berukuran besar dan lega (`text-xl font-display font-bold`).

### B. Kondisi 1 Slot — 2+ Dokter (Stacked Doctor Rows)
- Bagian atas tetap menampilkan **Jam Masuk** besar + *Status Pill* + **Botol Susu Countdown**.
- Daftar dokter ditampilkan sebagai **baris bertumpuk rapi (*stacked rows*)** — 1 baris per dokter di dalam blok berlatar pastel sangat tipis (`rounded-2xl`, padding lega), masing-masing diawali ikon hati/stetoskop pink kecil dan label klinik/ruang jika ada. **Dilarang** menggabungkan banyak dokter ke dalam satu kalimat panjang yang terpotong.

### C. Kondisi Lembur 2 Slot (Dual-Slot Ticket Sections)
- Tampilkan banner kecil manis di atas kartu: `✨ Lembur 2 Slot · Semangat ya!`
- Bagi area jadwal menjadi **2 sub-kartu slot yang jelas**:
  - **Slot 1 (Pagi):** Badge `Slot 1` + Jam masuk + daftar 1 atau beberapa dokter (*stacked rows*).
  - **Slot 2 (Sore):** Badge `Slot 2` + Jam masuk + daftar 1 atau beberapa dokter (*stacked rows*).
- Widget **Botol Susu Countdown** tetap tampil rapi di sudut atas kartu.

### D. Bagian Bawah Tiket (Berlaku untuk Semua Kondisi)
- Dipisah garis putus-putus sobekan tiket (*ticket perforation*) + aksen renda lembut.
- **Info Tugas Pendamping:** Tampil sebagai **read-only pastel pills** dengan ikon `strawberry-glossy.webp` (**tanpa checkbox / tanpa checklist**), dilengkapi efek *jelly tap* ringan saat disentuh.
- **Tombol `Bagikan Jadwal`:** Lebar penuh, warna gradien pink lembut dengan ikon hati/share manis.

---

## 5. Spesifikasi Interaktivitas Tambahan (Mobile 60fps)
1. **Usagi Petting / Love Streak (`UsagiNurseMascot.tsx`):**
   - Simpan *tap streak counter* (reset otomatis jika tidak disentuh selama 5 detik).
   - Tap 1–2×: *squish*, blush lembut, 1 pesan penyemangat acak sesuai shift.
   - Tap 3×+: aktifkan **"Usagi Blush Overload"** — muncul *mini heart badge* (`Disayang ×3 💕`, `×4`, dst.), hujan *confetti* warna pink/krem/stroberi, dan kutipan spesial super manis (misal: *"Hehe geli tau, semangat kerjanya sayang! 🍓💕"*).
2. **Interactive Sky (`SkyHeader.tsx`):**
   - Hapus `pointer-events-none` pada awan & bintang.
   - Tap awan → *spring jelly bounce* (`scale: [1, 1.15, 0.94, 1]`).
   - Tap bintang → *twinkle spin* (`rotate: [0, 180, 360]`, `scale: [1, 1.35, 1]`).
3. **Interactive Milk Bottle (`MilkCountdownWidget.tsx`):**
   - Tap botol susu → animasi *shake* lembut + 3 gelembung pink kecil melayang ke atas.
4. **Tactile Micro-Feel:**
   - Tambahkan `whileTap={{ scale: 0.95 }}` berspring pada setiap pil tanggal di `WeekStrip` dan setiap pill *Info Tugas*.
5. **Penggantian Ikon Utilitas:**
   - Kurangi kesan kaku dengan memberi wadah pil pastel lembut dan *stroke* membulat pada ikon navigasi, serta ganti ikon dekoratif utama dengan aset kawaii/pita SVG.
