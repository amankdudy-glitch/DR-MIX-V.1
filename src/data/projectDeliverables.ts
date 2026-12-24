export interface DeliverableFile {
  path: string;
  label: string;
  category: 'engine' | 'ci' | 'scripts' | 'docs';
  language: string;
  content: string;
}

export const DELIVERABLE_FILES: DeliverableFile[] = [
  {
    path: '.github/workflows/build-drmix.yml',
    label: 'GitHub Actions CI/CD (EXE + APK)',
    category: 'ci',
    language: 'yaml',
    content: `name: Build DR MIX (Windows EXE & Android APK)

on:
  push:
    branches: [ main ]
    tags: [ 'v*' ]
  workflow_dispatch:

jobs:
  generate-logos:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
      - run: node scripts/generate-logos.mjs
      - uses: actions/upload-artifact@v4
        with:
          name: dr-mix-branding-assets
          path: assets/generated/

  build-windows-exe:
    needs: generate-logos
    runs-on: windows-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/download-artifact@v4
        with:
          name: dr-mix-branding-assets
          path: assets/generated/
      - name: Configure CMake (JUCE 8 + ASIO + VST3 + Maono PSS22)
        run: |
          cmake -B build -S native/windows-android \\
            -DCMAKE_BUILD_TYPE=Release \\
            -DDRMIX_ENABLE_ASIO=ON \\
            -DDRMIX_ENABLE_VST3_HOST=ON \\
            -DDRMIX_INTEGRATE_MAONO_PSS22=ON
      - name: Build DR_MIX.exe
        run: cmake --build build --config Release --target DR_MIX
      - name: Package Installer (Inno Setup -> DR_MIX_Setup.exe)
        run: iscc native/windows-android/installer/dr_mix_setup.iss
      - uses: actions/upload-artifact@v4
        with:
          name: DR_MIX_Setup.exe
          path: build/installer/DR_MIX_Setup.exe

  build-android-apk:
    needs: generate-logos
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: '17'
      - uses: actions/download-artifact@v4
        with:
          name: dr-mix-branding-assets
          path: native/windows-android/android/app/src/main/res/
      - name: Build Android Release APK (AAudio / Oboe)
        working-directory: native/windows-android/android
        run: ./gradlew assembleRelease
      - uses: actions/upload-artifact@v4
        with:
          name: app-release.apk
          path: native/windows-android/android/app/build/outputs/apk/release/app-release.apk
`,
  },
  {
    path: 'native/windows-android/CMakeLists.txt',
    label: 'C++20 JUCE CMakeLists.txt',
    category: 'engine',
    language: 'cmake',
    content: `cmake_minimum_required(VERSION 3.24)
project(DR_MIX VERSION 1.0.0 LANGUAGES C CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

# Fetch JUCE 8 Cross-Platform Audio Framework
include(FetchContent)
FetchContent_Declare(
  JUCE
  GIT_REPOSITORY https://github.com/juce-framework/JUCE.git
  GIT_TAG 8.0.4
)
FetchContent_MakeAvailable(JUCE)

option(DRMIX_ENABLE_ASIO "Enable ASIO & ASIO4ALL low latency on Windows" ON)
option(DRMIX_ENABLE_VST3_HOST "Enable VST3 plugin hosting + crash blacklist" ON)
option(DRMIX_INTEGRATE_MAONO_PSS22 "Bundle Maono PSS22 optimized ASIO profile" ON)

juce_add_gui_app(DR_MIX
  COMPANY_NAME "DR Audio"
  PRODUCT_NAME "DR MIX"
  BUNDLE_ID "com.draudio.drmix"
  ICON_BIG "assets/generated/icon-512.png"
  ICON_SMALL "assets/generated/icon-32.png"
  MICROPHONE_PERMISSION_ENABLED TRUE
  MICROPHONE_PERMISSION_TEXT "DR MIX memerlukan akses mikrofon untuk mixing audio latensi rendah."
)

target_sources(DR_MIX PRIVATE
  Source/Main.cpp
  Source/AudioEngine.h
  Source/AudioEngine.cpp
  Source/YouTubeLoudnessMeter.h
  Source/BrowserAudioBridge.h
)

target_compile_definitions(DR_MIX PRIVATE
  JUCE_ASIO=$<BOOL:\${DRMIX_ENABLE_ASIO}>
  JUCE_WASAPI=1
  JUCE_DIRECTSOUND=1
  JUCE_USE_ANDROID_OBOE=1
  JUCE_PLUGINHOST_VST3=$<BOOL:\${DRMIX_ENABLE_VST3_HOST}>
  DRMIX_MAONO_PSS22_INTEGRATED=$<BOOL:\${DRMIX_INTEGRATE_MAONO_PSS22}>
  JUCE_WEB_BROWSER=0
)

target_link_libraries(DR_MIX PRIVATE
  juce::juce_audio_utils
  juce::juce_audio_processors
  juce::juce_dsp
  juce::juce_gui_extra
)
`,
  },
  {
    path: 'native/windows-android/Source/AudioEngine.h',
    label: 'C++ AudioEngine.h (Maono/VST3/Oboe)',
    category: 'engine',
    language: 'cpp',
    content: `#pragma once
#include <JuceHeader.h>
#include <array>
#include <atomic>

namespace drmix {

constexpr int kMaxChannels = 16;
constexpr float kYouTubeTargetLufs = -14.0f;
constexpr float kYouTubeTruePeakCeilingDb = -1.0f;

struct ChannelStripState {
    juce::String name;
    juce::Colour color;
    std::atomic<float> gainLinear{1.0f};
    std::atomic<float> pan{0.0f};
    std::atomic<bool> mute{false};
    std::atomic<bool> solo{false};
    std::atomic<float> peakL{0.0f};
    std::atomic<float> peakR{0.0f};
    std::array<std::unique_ptr<juce::AudioProcessor>, 8> inserts;
};

/**
 * Core DR MIX low-latency cross-platform audio engine.
 * - Windows: ASIO (Maono PSS22 integrated profile, ASIO4ALL v2), WASAPI Exclusive/Shared, DirectSound
 * - Android: AAudio / Oboe with USB class-compliant interface support & internal DSP parity
 * - Master Bus: Brickwall True-Peak Limiter (-1.0 dBTP) + WLM Plus YouTube Loudness Meter (-14.0 LUFS)
 */
class AudioEngine : public juce::AudioIODeviceCallback {
public:
    AudioEngine();
    ~AudioEngine() override;

    bool initialiseMaonoPss22OrBest(int preferredBuffer = 256, double sampleRate = 48000.0);
    void scanVst3Folders(const juce::StringArray& paths, const juce::StringArray& blacklist);
    void launchIsolatedBrowser(const juce::String& browserExe); // "brave.exe" or "chrome.exe"

    void audioDeviceIOCallbackWithContext(
        const float* const* inputChannelData,
        int numInputChannels,
        float* const* outputChannelData,
        int numOutputChannels,
        int numSamples,
        const juce::AudioIODeviceCallbackContext& context) override;

    void audioDeviceAboutToStart(juce::AudioIODevice* device) override;
    void audioDeviceStopped() override;

    float getIntegratedLufs() const noexcept { return integratedLufs.load(); }
    float getTruePeakDb() const noexcept { return truePeakDb.load(); }

private:
    juce::AudioDeviceManager deviceManager;
    juce::KnownPluginList knownPlugins;
    juce::StringArray crashedPluginBlacklist;
    std::array<ChannelStripState, kMaxChannels> channels;

    // Master YouTube DSP Chain
    juce::dsp::Limiter<float> masterLimiter;
    std::atomic<float> integratedLufs{-14.0f};
    std::atomic<float> truePeakDb{-1.0f};
};

} // namespace drmix
`,
  },
  {
    path: 'scripts/generate-logos.mjs',
    label: 'Automated Logo Generator Script',
    category: 'scripts',
    language: 'javascript',
    content: `import fs from 'node:fs';
import path from 'node:path';

/**
 * DR MIX automated build/first-run SVG logo generator.
 * Produces dr-mix-dark.svg, dr-mix-gold.svg, and dr-mix-light.svg
 * with integrated "DR" monogram, mixer fader, waveform, and Dayak border.
 */
const outDir = path.resolve('assets/generated');
fs.mkdirSync(outDir, { recursive: true });

const variants = {
  dark:  { bg: '#16181d', text: '#f5f2eb', red: '#b91c1c', gold: '#f59e0b', green: '#22c55e', track: '#333842' },
  gold:  { bg: '#1a140b', text: '#fef3c7', red: '#dc2626', gold: '#fbbf24', green: '#16a34a', track: '#4d3a1f' },
  light: { bg: '#f2efe9', text: '#181a1f', red: '#b91c1c', gold: '#d97706', green: '#15803d', track: '#c9c2b5' },
};

for (const [name, p] of Object.entries(variants)) {
  const svg = \`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 128 128">
  <rect width="128" height="128" rx="22" fill="\${p.bg}"/>
  <path d="M12 66 L25 46 L31 82 L37 54 L42 74 L48 66 L84 66" stroke="\${p.green}" stroke-width="3" fill="none"/>
  <text x="16" y="79" font-family="Arial,sans-serif" font-weight="800" font-size="48" fill="\${p.text}">DR</text>
  <rect x="95" y="28" width="9" height="72" rx="4.5" fill="\${p.track}"/>
  <rect x="86" y="46" width="27" height="16" rx="3" fill="\${p.text}"/>
  <rect x="10" y="108" width="108" height="8" rx="4" fill="\${p.red}"/>
  <path d="M18 112 L28 108 L38 112 L48 108 L58 112 L68 108 L78 112 L88 108 L98 112 L108 108" stroke="\${p.gold}" stroke-width="2" fill="none"/>
</svg>\`;
  fs.writeFileSync(path.join(outDir, \`dr-mix-\${name}.svg\`), svg, 'utf8');
}
console.log('Generated DR MIX SVG logos in', outDir);
`,
  },
  {
    path: 'docs/SETUP_AND_TROUBLESHOOTING.md',
    label: 'Setup, Drivers & Troubleshooting Docs',
    category: 'docs',
    language: 'markdown',
    content: `# DR MIX — Panduan Instalasi Driver, VST3 & Anti-Keretek

## 1. Driver Audio Windows (Maono PSS22 & ASIO4ALL)
- **Maono PSS22 (Terintegrasi)**: Pilih **DR MIX → Options → Audio Setup → Maono PSS22 (ASIO Integrated)**.
  - Rekomendasi default: **Sample Rate 48.0 kHz**, **Block Size 256 samples** (Input ~6.83 ms / Output ~8.50 ms).
  - Klik **Control Panel** untuk mengatur Direct Monitoring preamp & loopback stereo.
- **ASIO4ALL v2**: Jika memakai sound card bawaan (Realtek) atau USB mic generik, pilih **ASIO4ALL v2** dengan buffer **256–512 samples**.
- **WASAPI Shared**: Gunakan mode ini apabila ingin kompatibilitas maksimal bersama aplikasi streaming atau browser.

## 2. Membuka Brave / Chrome Tanpa Latensi & Keretek
1. Buka **Options → Advanced → Zero-Crackle Browser Audio Launcher**.
2. Pilih **Brave** atau **Chrome**, aktifkan **Launch automatically with DR MIX**.
3. Pastikan **Sample Rate Windows Sound Control Panel** sama dengan DR MIX (**48000 Hz, 24-bit**). Perbedaan 44.1 kHz vs 48 kHz adalah penyebab utama suara *crackling* / keretek.
4. DR MIX menjalankan browser dengan flag isolasi buffer (` + "`--disable-audio-sandbox --audio-buffer-size=512`" + `) agar audio YouTube/karaoke mengalir mulus melalui channel **MUSIK**.

## 3. Scanning Plugin VST3 & Crash Blacklist
1. Buka **Options → Locations → VST3 Plugin Scan Folders**.
2. Folder standar otomatis terdaftar: \`C:\\Program Files\\Common Files\\VST3\`.
3. Klik **Scan Plugins**. Jika ada plugin VST3 yang menyebabkan crash, DR MIX otomatis memasukkannya ke **Crash Blacklist** sehingga aplikasi tetap stabil saat live.

## 4. Android (AAudio / Oboe) & Mode Bridge
- Aplikasi Android DR MIX memakai engine **AAudio / Oboe** untuk headset & USB audio interface.
- Karena plugin VST3 desktop tidak berjalan native di Android, gunakan **DSP Internal** (setara EQ, Compressor, Auto-Tune, Harmony, Reverb, Delay) atau aktifkan **Remote/Bridge Control** di **Options → External Devices** untuk mengontrol rak VST3 di PC Windows.

## 5. Master Output Standar YouTube
- **Limiter**: Terkunci di True Peak **-1.0 dBTP**.
- **WLM Plus Stereo**: Target terintegrasi **-14.0 LUFS** agar volume siaran live dan rekaman YouTube konsisten tanpa terpotong normalisasi otomatis YouTube.
`,
  },
];
