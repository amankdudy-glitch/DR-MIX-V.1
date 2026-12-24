#pragma once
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

class AudioEngine : public juce::AudioIODeviceCallback {
public:
    AudioEngine();
    ~AudioEngine() override;

    bool initialiseMaonoPss22OrBest(int preferredBuffer = 256, double sampleRate = 48000.0);
    void scanVst3Folders(const juce::StringArray& paths, const juce::StringArray& blacklist);
    void launchIsolatedBrowser(const juce::String& browserExe);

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

    juce::dsp::Limiter<float> masterLimiter;
    std::atomic<float> integratedLufs{-14.0f};
    std::atomic<float> truePeakDb{-1.0f};
};

} // namespace drmix
