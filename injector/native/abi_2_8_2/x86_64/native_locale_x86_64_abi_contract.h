/**
 * [INPUT]: 依赖官方2.8.2 Intel activeLocale导出、sret、owner调用窗、GOT与stub字节。
 * [OUTPUT]: 锁定getter sret、registerNodesSetup返回PC、调用目标与GOT相对跳转。
 * [POS]: 独立x86 locale静态合同；只准入registerNodesSetup语言快照owner。
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
#pragma once

#if !defined(__x86_64__)
#error "activeLocale Intel ABI contract requires an x86_64 target."
#endif

#include <array>
#include <cstddef>
#include <cstdint>
#include <limits>

namespace native_locale_interpose::x86_64_contract {
inline constexpr char kApiUuid[] = "1B14AA2A-4B38-3DF1-8F71-D743FA6F963D";
inline constexpr char kApiSha256[] =
    "310f900c3b96e0e463e0212e6e634089487e4712041e1e019fdec5a746a004ca";
inline constexpr char kExtensionUuid[] = "C3212E8A-B23C-31F2-A69F-AB12E82AC1CE";
inline constexpr char kExtensionSha256[] =
    "518c0b9889bb2f88d798b321b1e459e7af6a01c71076d1a2d963ffbb84c069bd";
inline constexpr char kGetterSymbol[] = "__ZN7cavalry12activeLocaleEP3Api";
inline constexpr char kRegisterNodesSetupSymbol[] = "__Z18registerNodesSetupP3Api";
inline constexpr std::uintptr_t kGetterEntryOffset = 0x21ec0;
inline constexpr std::uintptr_t kRegisterNodesSetupEntryOffset = 0xd2d3e0;
inline constexpr std::uintptr_t kRegisterNodesSetupCallOffset = 0xd2dc30;
inline constexpr std::uintptr_t kRegisterNodesSetupReturnOffset = 0xd2dc35;
inline constexpr std::uintptr_t kStubOffset = 0xe50a60;
inline constexpr std::uintptr_t kGotOffset = 0x114c438;
inline constexpr std::size_t kObservedReturnObjectBytes = 24;

inline constexpr std::uintptr_t kGetterSretSaveOffset = 0x21ec9;
inline constexpr std::array<std::uint8_t, 15> kGetterEntryBytes = {
    0x55, 0x48, 0x89, 0xe5, 0x53, 0x48, 0x83, 0xec,
    0x18, 0x48, 0x89, 0xfb, 0x48, 0x8b, 0x06,
};
inline constexpr std::array<std::uint8_t, 3> kGetterSretSaveBytes = {
    0x48, 0x89, 0xfb,
};
inline constexpr std::uintptr_t kGetterReturnSretOffset = 0x21f0f;
inline constexpr std::array<std::uint8_t, 3> kGetterReturnSretBytes = {
    0x48, 0x89, 0xd8,
};
inline constexpr std::uintptr_t kOwnerSretArgumentOffset = 0xd2dc25;
inline constexpr std::array<std::uint8_t, 4> kOwnerSretArgumentBytes = {
    0x48, 0x8d, 0x7d, 0xa0,
};
inline constexpr std::uintptr_t kOwnerApiArgumentOffset = 0xd2dc29;
inline constexpr std::array<std::uint8_t, 7> kOwnerApiArgumentBytes = {
    0x48, 0x8b, 0xb5, 0x58, 0xff, 0xff, 0xff,
};
inline constexpr std::array<std::uint8_t, 5> kOwnerCallBytes = {
    0xe8, 0x2b, 0x2e, 0x12, 0x00,
};
inline constexpr std::uintptr_t kOwnerReturnUseOffset = 0xd2dc35;
inline constexpr std::array<std::uint8_t, 4> kOwnerReturnUseBytes = {
    0x48, 0x8d, 0x75, 0xa0,
};
inline constexpr std::uintptr_t kOwnerSetLocaleCallOffset = 0xd2dc3c;
inline constexpr std::array<std::uint8_t, 5> kOwnerSetLocaleCallBytes = {
    0xe8, 0xbf, 0x09, 0x12, 0x00,
};
inline constexpr std::array<std::uint8_t, 6> kActiveLocaleStubBytes = {
    0xff, 0x25, 0xd2, 0xb9, 0x2f, 0x00,
};

constexpr std::uint32_t readU32(
    const std::array<std::uint8_t, 6> &bytes, std::size_t offset) noexcept
{
    return static_cast<std::uint32_t>(bytes[offset]) |
        (static_cast<std::uint32_t>(bytes[offset + 1U]) << 8U) |
        (static_cast<std::uint32_t>(bytes[offset + 2U]) << 16U) |
        (static_cast<std::uint32_t>(bytes[offset + 3U]) << 24U);
}
constexpr std::uint32_t readOwnerCallRel32() noexcept
{
    return static_cast<std::uint32_t>(kOwnerCallBytes[1]) |
        (static_cast<std::uint32_t>(kOwnerCallBytes[2]) << 8U) |
        (static_cast<std::uint32_t>(kOwnerCallBytes[3]) << 16U) |
        (static_cast<std::uint32_t>(kOwnerCallBytes[4]) << 24U);
}
constexpr std::int64_t signedRel32(std::uint32_t value) noexcept
{
    return (value & 0x80000000U) != 0
        ? static_cast<std::int64_t>(value) - 0x100000000LL
        : static_cast<std::int64_t>(value);
}

inline bool isRegisterNodesSetupOwnerReturn(
    bool contractReady, std::uintptr_t extensionBase,
    std::uintptr_t callerPc) noexcept
{
    if (!contractReady || extensionBase == 0 ||
        extensionBase > std::numeric_limits<std::uintptr_t>::max() -
            kRegisterNodesSetupReturnOffset) return false;
    return callerPc == extensionBase + kRegisterNodesSetupReturnOffset;
}

static_assert(kRegisterNodesSetupCallOffset + kOwnerCallBytes.size() ==
              kRegisterNodesSetupReturnOffset);
static_assert(kRegisterNodesSetupReturnOffset == kOwnerReturnUseOffset);
static_assert(kGetterEntryOffset + 9U == kGetterSretSaveOffset);
static_assert(kObservedReturnObjectBytes == 24);
static_assert(kStubOffset + kActiveLocaleStubBytes.size() +
              signedRel32(readU32(kActiveLocaleStubBytes, 2U)) == kGotOffset);
static_assert(kRegisterNodesSetupCallOffset + kOwnerCallBytes.size() +
              signedRel32(readOwnerCallRel32()) == kStubOffset);
}  // namespace native_locale_interpose::x86_64_contract
