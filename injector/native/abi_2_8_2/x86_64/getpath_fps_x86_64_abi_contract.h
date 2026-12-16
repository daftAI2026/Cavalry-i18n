/**
 * [INPUT]: 依赖官方2.8 x86_64 Extension与Core GetPath调用合同。
 * [OUTPUT]: 锁定Viewport FPS格式化文案进入MakePathFromText的返回点。
 * [POS]: GetPath x86 FPS owner的窄补充；不匹配时保留原绘制。
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
#pragma once

#if !defined(__x86_64__)
#error "Viewport FPS x86_64 contract requires x86_64."
#endif

#include <array>
#include <cstdint>

namespace native_getpath_fps_x86_64::contract {
inline constexpr char kExtensionUuid[] =
    "C3212E8A-B23C-31F2-A69F-AB12E82AC1CE";
inline constexpr char kCoreUuid[] =
    "E671BF07-BEC0-3B59-B7CD-66D1D9845008";
inline constexpr char kMakePathFromTextSymbol[] =
    "__ZN7cavalry16MakePathFromTextERKNSt3__112basic_stringIcNS0_11char_traitsIcEENS0_9allocatorIcEEEEd";
inline constexpr std::uintptr_t kMakePathFromTextCallOffset = 0x25de72;
inline constexpr std::uintptr_t kMakePathFromTextReturnOffset = 0x25de77;
inline constexpr std::uintptr_t kViewportFpsProducerWindowOffset = 0x25de42;
inline constexpr std::array<std::uint8_t, 53> kViewportFpsProducerWindowBytes = {
    0x48, 0x8d, 0x35, 0x76, 0xb5, 0xe0, 0x00, 0x48,
    0x8d, 0xbd, 0x20, 0xf1, 0xff, 0xff, 0x48, 0x8d,
    0x95, 0x10, 0xf5, 0xff, 0xff, 0xe8, 0x84, 0xfc,
    0xe0, 0xff, 0x48, 0x8d, 0xbd, 0xd0, 0xf5, 0xff,
    0xff, 0x48, 0x8d, 0xb5, 0x20, 0xf1, 0xff, 0xff,
    0xf2, 0x0f, 0x10, 0x05, 0xd6, 0x74, 0xd8, 0x00,
    0xe8, 0x93, 0x2d, 0xbf, 0x00};
inline constexpr char kLocaleKey[] = "viewport.fps";

constexpr bool viewportFpsProducerReturn(std::uintptr_t extensionOffset) noexcept
{
    return extensionOffset == kMakePathFromTextReturnOffset;
}

static_assert(kMakePathFromTextCallOffset + 5U == kMakePathFromTextReturnOffset);
static_assert(kViewportFpsProducerWindowOffset +
              kViewportFpsProducerWindowBytes.size() ==
              kMakePathFromTextReturnOffset);
} // namespace native_getpath_fps_x86_64::contract
