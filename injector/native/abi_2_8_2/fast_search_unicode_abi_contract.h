/**
 * [INPUT]: 依赖固定Cavalry 2.8.2 arm64 Fast调用和Qt 6.9.2 C1符号审查。
 * [OUTPUT]: 锁定Extension调用点、import stub、原正则与QtCore构造入口。
 * [POS]: Fast正则选项适配的窄ABI合同；不扩展到Classic或其它caller。
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
#pragma once

#include <array>
#include <cstddef>
#include <cstdint>

namespace native_fast_search::abi {
inline constexpr char kExtensionUuid[] = "9E648B2D-C343-3599-AE7F-C1BB6FD39ED3";
inline constexpr char kQtVersion[] = "6.9.2";
inline constexpr char kConstructorSymbol[] =
    "__ZN18QRegularExpressionC1ERK7QString6QFlagsINS_13PatternOptionEE";
inline constexpr char kPattern[] = "[\\s\\-_\\W]";

inline constexpr std::uintptr_t kOptionsOffset = 0x712d5c;
inline constexpr std::uintptr_t kCallOffset = 0x712d60;
inline constexpr std::uintptr_t kReturnOffset = 0x712d64;
inline constexpr std::uintptr_t kImportStubOffset = 0xd3a7a4;
inline constexpr std::uintptr_t kConstructorOffset = 0x2664c8;
inline constexpr int kNoPatternOption = 0x0000;
inline constexpr int kUnicodePropertiesOption = 0x0040;

inline constexpr std::array<std::uint8_t, 4> kOptionsBytes = {
    0x02, 0x00, 0x80, 0xd2
};
inline constexpr std::array<std::uint8_t, 4> kCallBytes = {
    0x91, 0x9e, 0x18, 0x94
};
}  // namespace native_fast_search::abi
