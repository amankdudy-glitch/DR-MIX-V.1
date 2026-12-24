# DR MIX — Panduan Instalasi Driver, VST3 & Anti-Keretek

## 1. Driver Audio Windows (Maono PSS22 & ASIO4ALL)
- **Maono PSS22 (Terintegrasi)**: Buka **DR MIX → Options → Audio Setup → Maono PSS22 (ASIO Integrated)**.
  - Default rekomendasi: **Sample Rate 48.0 kHz**, **Block Size 256 samples** (`6.83 ms` Input / `8.50 ms` Output).
  - Klik **Control Panel** untuk mengatur direct monitoring preamp & loopback stereo.
- **ASIO4ALL v2**: Alternatif latensi rendah untuk sound card onboard Realtek / USB headset.
- **WASAPI Shared**: Direkomendasikan bila menjalankan banyak aplikasi streaming sekaligus.

## 2. Membuka Brave / Chrome Tanpa Latensi & Keretek
1. Buka **Options → Advanced → Zero-Crackle Browser Audio Launcher**.
2. Pilih **Brave** atau **Chrome** dan aktifkan **Launch automatically with DR MIX**.
3. Pastikan sample rate Windows Sound Control Panel sama dengan DR MIX (**48000 Hz, 24-bit**) untuk mencegah *crackling*.
4. Flag peluncuran: `--disable-audio-sandbox --audio-buffer-size=512 --use-exclusive-mode=0`.

## 3. Scanning Plugin VST3 & Crash Blacklist
1. Buka **Options → Locations → VST3 Plugin Scan Folders**.
2. Folder default: `C:\Program Files\Common Files\VST3`.
3. Klik **Scan Plugins**. Plugin bermasalah otomatis dikarantina di **Crash Blacklist**.

## 4. Android (AAudio / Oboe) & Remote/Bridge Control
- Gunakan engine native **AAudio / Oboe** dan efek DSP internal pada Android.
- Aktifkan **Remote/Bridge Control** di **Options → External Devices** untuk mengontrol rak VST3 PC Windows melalui Wi-Fi/USB.

## 5. Master Output Standar YouTube
- **Limiter**: True Peak ceiling terkunci di **-1.0 dBTP**.
- **WLM Plus Stereo**: Target terintegrasi **-14.0 LUFS**.
