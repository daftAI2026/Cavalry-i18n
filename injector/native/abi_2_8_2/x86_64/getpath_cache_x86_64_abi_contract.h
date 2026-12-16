/**
 * [INPUT]: 依赖官方2.8 x86 Core GetPath与Extension缓存调用窗口。
 * [OUTPUT]: 锁定Core→缓存→固定生产者的两帧owner链。
 * [POS]: x86 ToolHelp与Viewport质量owner合同；未知生产者保持原路径。
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
#pragma once

#if !defined(__x86_64__)
#error "Cached GetPath x86_64 contract requires x86_64."
#endif

#include <array>
#include <cstdint>

namespace native_getpath_cache_x86_64::contract {
inline constexpr char kCoreUuid[] =
    "E671BF07-BEC0-3B59-B7CD-66D1D9845008";
inline constexpr char kExtensionUuid[] =
    "C3212E8A-B23C-31F2-A69F-AB12E82AC1CE";
inline constexpr char kMakePathFromTextSymbol[] =
    "__ZN7cavalry16MakePathFromTextERKNSt3__112basic_stringIcNS0_11char_traitsIcEENS0_9allocatorIcEEEEd";
inline constexpr char kGetOrCreateTextPathSymbol[] =
    "__ZN20GraphicsViewportBase19getOrCreateTextPathERKNSt3__112basic_stringIcNS0_11char_traitsIcEENS0_9allocatorIcEEEEdRNS0_13unordered_mapIS6_N7cavalry4PathENS0_4hashIS6_EENS0_8equal_toIS6_EENS4_INS0_4pairIS7_SB_EEEEEE";
inline constexpr char kToolHelpProducerSymbol[] =
    "__ZN20GraphicsViewportBase13setupToolHelpEv";
inline constexpr char kViewportStatusProducerSymbol[] =
    "__ZN20GraphicsViewportBase11renderFrameER8SkCanvasb";

inline constexpr std::uintptr_t kGetOrCreateTextPathFunctionOffset = 0x00263a90;
inline constexpr std::uintptr_t kToolHelpProducerFunctionOffset = 0x00257750;
inline constexpr std::uintptr_t kViewportQualityProducerFunctionOffset = 0x00259670;
inline constexpr std::uintptr_t kCoreGetPathReturnOffset = 0x0006fe26;
inline constexpr std::uintptr_t kCachedGetPathCallOffset = 0x00263dc6;
inline constexpr std::uintptr_t kCachedGetPathReturnOffset = 0x00263dcb;
inline constexpr std::uintptr_t kToolHelpProducerCallAOffset = 0x00257849;
inline constexpr std::uintptr_t kToolHelpProducerReturnAOffset = 0x0025784e;
inline constexpr std::uintptr_t kToolHelpProducerCallBOffset = 0x00257862;
inline constexpr std::uintptr_t kToolHelpProducerReturnBOffset = 0x00257867;
inline constexpr std::uintptr_t kViewportQualityProducerCallOffset = 0x0025ead6;
inline constexpr std::uintptr_t kViewportQualityProducerReturnOffset = 0x0025eadb;

inline constexpr std::uintptr_t kCachedGetPathWindowOffset = 0x00263dbe;
inline constexpr std::array<std::uint8_t, 13> kCachedGetPathWindowBytes = {
    0x4c, 0x89, 0xff, 0xf2, 0x0f, 0x10, 0x45, 0x88,
    0xe8, 0x3f, 0xce, 0xbe, 0x00,
};
inline constexpr std::uintptr_t kToolHelpProducerAWindowOffset = 0x00257842;
inline constexpr std::array<std::uint8_t, 12> kToolHelpProducerAWindowBytes = {
    0x4c, 0x8b, 0x65, 0xc0, 0x4c, 0x89,
    0xe1, 0xe8, 0x42, 0xc2, 0x00, 0x00,
};
inline constexpr std::uintptr_t kToolHelpProducerBWindowOffset = 0x0025785f;
inline constexpr std::array<std::uint8_t, 8> kToolHelpProducerBWindowBytes = {
    0x4c, 0x89, 0xe1, 0xe8, 0x29, 0xc2, 0x00, 0x00,
};
inline constexpr std::uintptr_t kViewportQualityProducerWindowOffset = 0x0025eab2;
inline constexpr std::array<std::uint8_t, 41> kViewportQualityProducerWindowBytes = {
    0x48, 0x8b, 0x8d, 0x58, 0xf6, 0xff, 0xff, 0x48,
    0x81, 0xc1, 0x30, 0x05, 0x00, 0x00, 0x48, 0x8d,
    0xbd, 0xd0, 0xf5, 0xff, 0xff, 0x48, 0x8d, 0x95,
    0x20, 0xf1, 0xff, 0xff, 0xf2, 0x0f, 0x10, 0x05,
    0x72, 0x68, 0xd8, 0x00, 0xe8, 0xb5, 0x4f, 0x00, 0x00,
};

static_assert(kCachedGetPathCallOffset + 5U == kCachedGetPathReturnOffset);
static_assert(kToolHelpProducerCallAOffset + 5U == kToolHelpProducerReturnAOffset);
static_assert(kToolHelpProducerCallBOffset + 5U == kToolHelpProducerReturnBOffset);
static_assert(kViewportQualityProducerCallOffset + 5U ==
              kViewportQualityProducerReturnOffset);
static_assert(kCachedGetPathWindowOffset + kCachedGetPathWindowBytes.size() ==
              kCachedGetPathReturnOffset);
static_assert(kToolHelpProducerAWindowOffset + kToolHelpProducerAWindowBytes.size() ==
              kToolHelpProducerReturnAOffset);
static_assert(kToolHelpProducerBWindowOffset + kToolHelpProducerBWindowBytes.size() ==
              kToolHelpProducerReturnBOffset);
static_assert(kViewportQualityProducerWindowOffset +
              kViewportQualityProducerWindowBytes.size() ==
              kViewportQualityProducerReturnOffset);

enum class CachedProducer : std::uint8_t {
    Unknown,
    ToolHelpA,
    ToolHelpB,
    ViewportQuality,
};

constexpr CachedProducer producerForReturn(std::uintptr_t producerReturn) noexcept
{
    if (producerReturn == kToolHelpProducerReturnAOffset)
        return CachedProducer::ToolHelpA;
    if (producerReturn == kToolHelpProducerReturnBOffset)
        return CachedProducer::ToolHelpB;
    if (producerReturn == kViewportQualityProducerReturnOffset)
        return CachedProducer::ViewportQuality;
    return CachedProducer::Unknown;
}
}  // namespace native_getpath_cache_x86_64::contract
