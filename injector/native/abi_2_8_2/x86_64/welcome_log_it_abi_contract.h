/**
 * [INPUT]: Official Cavalry 2.8.2 Intel Extension/spdlog images and Welcome producer.
 * [OUTPUT]: Locks one async Welcome log call, its source literal, stub, and GOT.
 * [POS]: Intel 2.8.2 Welcome profile; unknown log callers remain pass-through.
 * [PROTOCOL]: Keep exact producer bytes, source reference, and import binding.
 */
#pragma once

#if !defined(__x86_64__)
#error "Cavalry 2.8.2 Intel Welcome ABI requires x86_64."
#endif

#include <array>
#include <atomic>
#include <cstddef>
#include <cstdint>
#include <type_traits>

namespace welcome_log_it::contract {
inline constexpr char kExtensionImageName[] = "libExtensionLayer.dylib";
inline constexpr char kExtensionUuid[] = "C3212E8A-B23C-31F2-A69F-AB12E82AC1CE";
inline constexpr char kExtensionSha256[] =
    "518c0b9889bb2f88d798b321b1e459e7af6a01c71076d1a2d963ffbb84c069bd";
inline constexpr char kSpdlogImageName[] = "libspdlog.1.15.dylib";
inline constexpr char kSpdlogUuid[] = "B2A4829C-F4AE-30AE-A15A-DB00BB634B61";
inline constexpr char kSpdlogSha256[] =
    "f8abbef50f9c3eaf481e5029a590ca4c0368b3c9e80463705c5fc48c6e30da8f";
inline constexpr char kLogItSymbol[] =
    "__ZN6spdlog6logger7log_it_ERKNS_7details7log_msgEbb";
inline constexpr std::uintptr_t kLogItOffset = 0x000071f0;

inline constexpr char kExtensionAsyncWelcomeSymbol[] =
    "__ZN9QtPrivate15QCallableObjectIZZ14wrapInvokeMainIRKZ28refreshCanvaAuthInBackgroundP10DesktopAppNSt3__18optionalIN7cavalry17LicenceStatusInfoEEENS4_8functionIFvbEEEE3$_1EDcOT_ENKUlDpOT_E_clIJNS6_18RevalidationResultEEEEDaSK_EUlvE_NS_4ListIJEEEvE4implEiPNS_15QSlotObjectBaseEP7QObjectPPvPb";
inline constexpr std::uintptr_t kExtensionAsyncWelcomeSymbolOffset = 0x0071c870;
inline constexpr std::uintptr_t kExtensionAsyncWelcomeSourceRefOffset = 0x0071d10d;
inline constexpr std::array<std::uint8_t, 7> kExtensionAsyncWelcomeSourceRefBytes = {
    0x0f, 0x10, 0x05, 0x54, 0xa1, 0x94, 0x00,
};
inline constexpr std::uintptr_t kExtensionAsyncWelcomeCallSetupOffset = 0x0071d3b0;
inline constexpr std::array<std::uint8_t, 28> kExtensionAsyncWelcomeCallSetupBytes = {
    0x31, 0xd2, 0x41, 0x83, 0xff, 0x03, 0x0f, 0x9c,
    0xc2, 0x41, 0x0f, 0xb6, 0xcc, 0x48, 0x8d, 0xb5,
    0xf0, 0xfe, 0xff, 0xff, 0x4c, 0x89, 0xf7, 0xe8,
    0x0e, 0x2f, 0x73, 0x00,
};
inline constexpr std::uintptr_t kExtensionWelcomeSourceOffset = 0x01067268;
inline constexpr std::array<std::uint8_t, 20> kExtensionWelcomeSourceBytes = {
    0x57, 0x65, 0x6c, 0x63, 0x6f, 0x6d, 0x65, 0x20, 0x74, 0x6f,
    0x20, 0x43, 0x61, 0x76, 0x61, 0x6c, 0x72, 0x79, 0x2e, 0x00,
};

inline constexpr std::uintptr_t kExtensionCallOffset = 0x0071d3c7;
inline constexpr std::uintptr_t kExtensionReturnOffset = 0x0071d3cc;
inline constexpr std::uintptr_t kExtensionStubOffset = 0x00e502da;
inline constexpr std::array<std::uint8_t, 6> kExtensionStubBytes = {
    0xff, 0x25, 0x00, 0xff, 0x2f, 0x00,
};
inline constexpr std::uintptr_t kExtensionGotOffset = 0x011501e0;

inline constexpr std::size_t kLogMessagePayloadOffset = 0x50;
inline constexpr std::size_t kLogMessagePayloadSizeOffset = 0x58;
inline constexpr std::size_t kLogMessageBytes = 0x60;
struct LogMessageAbi {
    std::byte prefix[kLogMessagePayloadOffset];
    const char *payload;
    std::size_t payloadSize;
};

constexpr std::uint32_t readU32(const std::uint8_t *bytes) noexcept
{
    return static_cast<std::uint32_t>(bytes[0]) |
        (static_cast<std::uint32_t>(bytes[1]) << 8U) |
        (static_cast<std::uint32_t>(bytes[2]) << 16U) |
        (static_cast<std::uint32_t>(bytes[3]) << 24U);
}
constexpr std::int64_t signedRel32(std::uint32_t value) noexcept
{
    return (value & 0x80000000U) != 0
        ? static_cast<std::int64_t>(value) - 0x100000000LL
        : static_cast<std::int64_t>(value);
}
static_assert(sizeof(void *) == 8);
static_assert(sizeof(std::uintptr_t) == 8);
static_assert(std::atomic<std::uintptr_t>::is_always_lock_free);
static_assert(std::is_trivially_copyable_v<LogMessageAbi>);
static_assert(offsetof(LogMessageAbi, payload) == kLogMessagePayloadOffset);
static_assert(offsetof(LogMessageAbi, payloadSize) == kLogMessagePayloadSizeOffset);
static_assert(sizeof(LogMessageAbi) == kLogMessageBytes);
static_assert(kExtensionCallOffset == kExtensionAsyncWelcomeCallSetupOffset + 23U);
static_assert(kExtensionReturnOffset == kExtensionCallOffset + 5U);
static_assert(kExtensionAsyncWelcomeCallSetupOffset +
              kExtensionAsyncWelcomeCallSetupBytes.size() == kExtensionReturnOffset);
static_assert(kExtensionAsyncWelcomeCallSetupBytes[23] == 0xe8);
static_assert(kExtensionReturnOffset + signedRel32(
                  readU32(kExtensionAsyncWelcomeCallSetupBytes.data() + 24U)) ==
              static_cast<std::int64_t>(kExtensionStubOffset));
static_assert(kExtensionStubOffset + kExtensionStubBytes.size() +
              signedRel32(readU32(kExtensionStubBytes.data() + 2U)) ==
              kExtensionGotOffset);
}  // namespace welcome_log_it::contract
