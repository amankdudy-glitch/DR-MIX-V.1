# DR MIX — Digital Audio Mixer Console

Aplikasi mixer audio digital terinspirasi dari **Studio One 7** dengan ornamen warna khas **Dayak**, dukungan dua bahasa (**Bahasa Indonesia / English**), tema gelap/terang, slot insert & send FX per channel, profil driver **Maono PSS22 (ASIO Integrated)** & **ASIO4ALL v2**, Master **Limiter + YouTube WLM (-14 LUFS / -1.0 dBTP)**, serta generator logo otomatis.

## Pengembangan Lokal (Web)
```bash
npm install
npm run dev
```

## Build Windows Desktop (.EXE) — Cloud Build Edition
BY: **FAIZ_FAHMI_ID**

Proyek ini telah dikonfigurasi penuh untuk dikemas otomatis menjadi Installer Windows (`DR-MIX-Setup-1.0.0.exe`) dan Portabel (`DR-MIX-1.0.0-Portable.exe`) melalui GitHub Actions:
1. Push repositori ke GitHub.
2. Buka tab **Actions** → pilih **Windows EXE Packaging Engine — Cloud Build Edition**.
3. Klik **Run workflow** (opsi build installer & portable aktif secara default).
4. Setelah selesai, unduh artifact **`WINDOWS-EXE-PACKAGE`** berisi folder `DOWNLOAD/` lengkap beserta `SHA256_CHECKSUMS_ALL.txt`.

Lihat panduan driver & troubleshooting di [`docs/SETUP_AND_TROUBLESHOOTING.md`](docs/SETUP_AND_TROUBLESHOOTING.md).
