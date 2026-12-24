cmake_minimum_required(VERSION 3.24)
project(DR_MIX VERSION 1.0.0 LANGUAGES C CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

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
  ICON_BIG "assets/generated/dr-mix-dark.svg"
  ICON_SMALL "assets/generated/dr-mix-dark.svg"
  MICROPHONE_PERMISSION_ENABLED TRUE
  MICROPHONE_PERMISSION_TEXT "DR MIX memerlukan akses mikrofon untuk mixing audio latensi rendah."
)

target_sources(DR_MIX PRIVATE
  Source/AudioEngine.h
)

target_compile_definitions(DR_MIX PRIVATE
  JUCE_ASIO=$<BOOL:${DRMIX_ENABLE_ASIO}>
  JUCE_WASAPI=1
  JUCE_DIRECTSOUND=1
  JUCE_USE_ANDROID_OBOE=1
  JUCE_PLUGINHOST_VST3=$<BOOL:${DRMIX_ENABLE_VST3_HOST}>
  DRMIX_MAONO_PSS22_INTEGRATED=$<BOOL:${DRMIX_INTEGRATE_MAONO_PSS22}>
  JUCE_WEB_BROWSER=0
)

target_link_libraries(DR_MIX PRIVATE
  juce::juce_audio_utils
  juce::juce_audio_processors
  juce::juce_dsp
  juce::juce_gui_extra
)
