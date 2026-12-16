/**
 * [INPUT]: 依赖 Cavalry 2.8.2 arm64 Extension/UI 导入与 callee 的静态二进制证据。
 * [OUTPUT]: 锁定main/def两caller、同一导入callee与文档对象布局。
 * [POS]: 仅证明当前SHA的arm64 ABI；后三成员语义未知，不声明跨版本合同。
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
#pragma once

#include <array>
#include <cstddef>
#include <cstdint>
#include <string>
#include <vector>

namespace native_help_description::contract {
inline constexpr char kExtensionSha256[] =
    "518c0b9889bb2f88d798b321b1e459e7af6a01c71076d1a2d963ffbb84c069bd";
inline constexpr char kExtensionUuid[] = "9E648B2D-C343-3599-AE7F-C1BB6FD39ED3";
inline constexpr char kCavalryUiSha256[] =
    "424113b7ad58bc05796f1b51bed118559ac4511940e99e133cd4850fdb947621";
inline constexpr char kCavalryUiUuid[] = "165ECB27-6B59-3D7B-9DCC-97EF7611CE62";

inline constexpr char kEntrySymbol[] =
    "__ZN8TextEdit27addScriptDocumentationEntryERKNSt3__112basic_stringIcNS0_11char_traitsIcEENS0_9allocatorIcEEEERKN7cavalry19ScriptDocumentationE";
inline constexpr char kDefCallerSymbol[] =
    "__ZN9acrJSMath18formatForCompleterERKNSt3__112basic_stringIcNS0_11char_traitsIcEENS0_9allocatorIcEEEE";
inline constexpr std::uintptr_t kExtensionCallerOffset = 0x00ae1f60;
inline constexpr std::uintptr_t kExtensionReturnOffset = 0x00ae1f64;
inline constexpr std::uintptr_t kDefCallerConditionOffset = 0x006b38ac;
inline constexpr std::uintptr_t kDefCallerOffset = 0x006b39c4;
inline constexpr std::uintptr_t kDefReturnOffset = 0x006b39c8;
inline constexpr std::uintptr_t kExtensionStubOffset = 0x00d3f1b4;
inline constexpr std::uintptr_t kExtensionImportSlotOffset = 0x01047948;
inline constexpr std::uintptr_t kCavalryUiEntryOffset = 0x000916e8;
inline constexpr bool kRequiresTwoLevelNamespace = true;

inline constexpr std::array<std::uint8_t, 4> kCallerBranchBytes = {
    0x95, 0x74, 0x09, 0x94,
};
inline constexpr std::array<std::uint8_t, 4> kDefCallerConditionBytes = {
    0x80, 0x00, 0x00, 0x34,
};
inline constexpr std::array<std::uint8_t, 4> kDefCallerBranchBytes = {
    0xfc, 0x2d, 0x1a, 0x94,
};
inline constexpr std::array<std::uint8_t, 12> kImportStubBytes = {
    0x50, 0x18, 0x00, 0x90, 0x10, 0xa6, 0x44, 0xf9,
    0x00, 0x02, 0x1f, 0xd6,
};
inline constexpr std::array<std::uint8_t, 16> kCalleeEntryBytes = {
    0xff, 0x03, 0x01, 0xd1, 0xf4, 0x4f, 0x02, 0xa9,
    0xfd, 0x7b, 0x03, 0xa9, 0xfd, 0xc3, 0x00, 0x91,
};
static_assert(kExtensionReturnOffset != kDefReturnOffset,
    "main and def callers must remain separate dispatch identities");

// -- 这是目标 ABI 镜像，不是厂商头文件 ------------------------------------
struct ScriptDocumentationAbiMirror {
    std::string description;
    std::string opaqueString18;
    std::string opaqueString30;
    std::string opaqueString48;
    std::vector<std::string> opaqueStrings60;
};

static_assert(sizeof(void *) == 8, "help consumer requires arm64 pointer width");
static_assert(sizeof(std::string) == 0x18, "libc++ string ABI changed");
static_assert(sizeof(std::vector<std::string>) == 0x18,
    "libc++ vector ABI changed");
static_assert(sizeof(ScriptDocumentationAbiMirror) == 0x78,
    "ScriptDocumentation mirror size changed");

#pragma clang diagnostic push
#pragma clang diagnostic ignored "-Winvalid-constexpr"
static_assert(__builtin_offsetof(ScriptDocumentationAbiMirror, description) == 0x00,
    "description offset changed");
static_assert(__builtin_offsetof(ScriptDocumentationAbiMirror, opaqueString18) == 0x18,
    "opaque string at +0x18 moved");
static_assert(__builtin_offsetof(ScriptDocumentationAbiMirror, opaqueString30) == 0x30,
    "opaque string at +0x30 moved");
static_assert(__builtin_offsetof(ScriptDocumentationAbiMirror, opaqueString48) == 0x48,
    "opaque string at +0x48 moved");
static_assert(__builtin_offsetof(ScriptDocumentationAbiMirror, opaqueStrings60) == 0x60,
    "opaque vector at +0x60 moved");
#pragma clang diagnostic pop

}  // namespace native_help_description::contract
