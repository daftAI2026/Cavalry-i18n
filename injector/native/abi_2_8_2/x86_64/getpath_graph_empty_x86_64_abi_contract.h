/**
 * [INPUT]: 依赖官方2.8 x86_64 Core、Extension与Skia字节窗。
 * [OUTPUT]: 锁定Graph空态GetPath调用及Core到Extension双帧owner链。
 * [POS]: x86 Graph静态合同；不改arm64 GetPath合同或准入其他owner。
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
#pragma once

#include <array>
#include <cstddef>
#include <cstdint>

namespace native_getpath_graph_x86_64::contract {
inline constexpr char kCoreUuid[] = "E671BF07-BEC0-3B59-B7CD-66D1D9845008";
inline constexpr char kExtensionUuid[] = "C3212E8A-B23C-31F2-A69F-AB12E82AC1CE";
inline constexpr char kSkiaUuid[] = "8C5F8E49-E4B8-3A6E-A994-21768E88DED5";
inline constexpr char kMakePathFromTextSymbol[] =
    "__ZN7cavalry16MakePathFromTextERKNSt3__112basic_stringIcNS0_11char_traitsIcEENS0_9allocatorIcEEEEd";
inline constexpr char kGetPathSymbol[] =
    "__ZN11SkTextUtils7GetPathEPKvm14SkTextEncodingffRK6SkFontP6SkPath";
inline constexpr std::uintptr_t kMakePathFromTextExportOffset = 0x0006fd60;
inline constexpr std::uintptr_t kGetPathExportOffset = 0x0001b650;
inline constexpr std::uintptr_t kCoreGetPathCallOffset = 0x0006fe21;
inline constexpr std::uintptr_t kCoreGetPathReturnOffset = 0x0006fe26;
inline constexpr std::array<std::uint8_t, 24> kCoreGetPathCallWindowBytes = {
    0x48, 0x8d, 0x4d, 0xb0, 0x4c, 0x8d, 0x45, 0xd8,
    0x0f, 0x57, 0xc0, 0x0f, 0x57, 0xc9, 0x4c, 0x89,
    0xf7, 0x31, 0xd2, 0xe8, 0x74, 0xf6, 0xbf, 0x00,
};
inline constexpr std::uintptr_t kExtensionGraphProducerCallOffset = 0x005f5150;
inline constexpr std::uintptr_t kExtensionGraphProducerReturnOffset = 0x005f5155;
inline constexpr std::array<std::uint8_t, 16> kExtensionGraphProducerCallWindowBytes = {
    0x48, 0x8d, 0x7d, 0x80, 0x48, 0x8d, 0xb5, 0xd0,
    0xfe, 0xff, 0xff, 0xe8, 0xb5, 0xba, 0x85, 0x00,
};
static_assert(kCoreGetPathCallOffset + 5U == kCoreGetPathReturnOffset);
static_assert(kExtensionGraphProducerCallOffset + 5U ==
              kExtensionGraphProducerReturnOffset);
static_assert(kCoreGetPathCallWindowBytes[19] == 0xe8);
static_assert(kExtensionGraphProducerCallWindowBytes[11] == 0xe8);
}  // namespace native_getpath_graph_x86_64::contract
