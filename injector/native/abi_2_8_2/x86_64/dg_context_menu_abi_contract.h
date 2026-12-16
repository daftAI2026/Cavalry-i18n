/**
 * [INPUT]: Official Cavalry 2.8.2 Intel ToolMenu/helper frames and Qt 6.9.2.
 * [OUTPUT]: Locks five helper callers and the shared QWidget::addAction import.
 * [POS]: Intel 2.8.2 DG menu profile; translation still requires exact source rows.
 * [PROTOCOL]: No global menu translation; preserve exact caller, frame, and stub bytes.
 */
#pragma once

#if !defined(CAVALRY_NATIVE_TARGET_282) || !defined(__x86_64__)
#error "The Intel DG context menu ABI is only valid for the 2.8.2 x86_64 profile."
#endif

#include <array>
#include <cstddef>
#include <cstdint>

namespace native_dg_context_menu::contract {
inline constexpr char kExtensionUuid[] = "C3212E8A-B23C-31F2-A69F-AB12E82AC1CE";
inline constexpr char kExtensionSha256[] =
    "518c0b9889bb2f88d798b321b1e459e7af6a01c71076d1a2d963ffbb84c069bd";
inline constexpr char kQtVersion[] = "6.9.2";
inline constexpr char kQtWidgetsUuid[] = "0C194E6E-1E76-3FD4-83A3-9263616E2F3F";
inline constexpr char kQtWidgetsSha256[] =
    "3c9d3106e3b4c76d0c4e27262289be9ffc5f3902770b10568a1ca833b9981ec4";
inline constexpr char kQtGuiUuid[] = "C5244FEA-136F-3ED0-8F82-85A535F14F2B";
inline constexpr char kQtGuiSha256[] =
    "0ac6ca7f2676aa7e58c9b0f569119a69ebb6c6e6a89cff5d118171a365223b66";
inline constexpr char kAddActionSymbol[] = "__ZN7QWidget9addActionEP7QAction";
inline constexpr char kActionTextSymbol[] = "__ZNK7QAction4textEv";
inline constexpr char kActionSetTextSymbol[] = "__ZN7QAction7setTextERK7QString";
inline constexpr char kToolMenuAddMenuItemSymbol[] =
    "__ZN8ToolMenu11addMenuItemERKNSt3__112basic_stringIcNS0_11char_traitsIcEENS0_9allocatorIcEEEERKNS0_8functionIFvvEEERKNS0_8optionalINS9_IFbvEEEEE";
inline constexpr char kAddDuplicatorActionsSymbol[] =
    "__ZN7cavalry4tool20addDuplicatorActionsEP3ApiR8ToolMenu";
inline constexpr char kAddGroupActionSymbol[] =
    "__ZN7cavalry4tool14addGroupActionEP3ApiR8ToolMenu";
inline constexpr char kAddLockActionSymbol[] =
    "__ZN7cavalry4tool13addLockActionEP3ApiR8ToolMenu";
inline constexpr char kAddShowInWindowActionsSymbol[] =
    "__ZN7cavalry4tool22addShowInWindowActionsEP3ApiR8ToolMenu";

inline constexpr std::uintptr_t kToolMenuAddMenuItemOffset = 0x0076b3e0;
inline constexpr std::uintptr_t kToolMenuFrameWindowOffset = 0x0076b3e0;
inline constexpr std::array<std::uint8_t, 24> kToolMenuFrameWindowBytes = {
    0x55, 0x48, 0x89, 0xe5, 0x41, 0x57, 0x41, 0x56,
    0x41, 0x55, 0x41, 0x54, 0x53, 0x48, 0x81, 0xec,
    0x88, 0x00, 0x00, 0x00, 0x48, 0x8b, 0x05, 0x3d,
};
inline constexpr std::uintptr_t kToolMenuAddActionWindowOffset = 0x0076b661;
inline constexpr std::uintptr_t kToolMenuAddActionCallOffset = 0x0076b667;
inline constexpr std::uintptr_t kToolMenuAddActionReturnOffset = 0x0076b66c;
inline constexpr std::uintptr_t kAddActionImportStubOffset = 0x00e507d8;
inline constexpr std::uintptr_t kAddActionGotOffset = 0x01150fb0;
inline constexpr std::uintptr_t kAddActionExportOffset = 0x0005bd80;
inline constexpr std::uintptr_t kActionTextExportOffset = 0x0048a1c0;
inline constexpr std::uintptr_t kActionSetTextExportOffset = 0x0048a0f0;
inline constexpr std::array<std::uint8_t, 12> kToolMenuAddActionWindowBytes = {
    0x49, 0x8b, 0x3e, 0x48, 0x89, 0xde, 0xe8, 0x6c,
    0x51, 0x6e, 0x00, 0x48,
};
inline constexpr std::array<std::uint8_t, 5> kToolMenuAddActionBranchBytes = {
    0xe8, 0x6c, 0x51, 0x6e, 0x00,
};
inline constexpr std::array<std::uint8_t, 6> kToolMenuAddActionImportStubBytes = {
    0xff, 0x25, 0xd2, 0x07, 0x30, 0x00,
};

inline constexpr std::uintptr_t kAddDuplicatorActionsOffset = 0x00cfd280;
inline constexpr std::uintptr_t kAddDuplicatorActionsFrameWindowOffset = 0x00cfd280;
inline constexpr std::array<std::uint8_t, 24> kAddDuplicatorActionsFrameWindowBytes = {
    0x55, 0x48, 0x89, 0xe5, 0x41, 0x57, 0x41, 0x56,
    0x53, 0x48, 0x81, 0xec, 0x98, 0x00, 0x00, 0x00,
    0x49, 0x89, 0xf7, 0x49, 0x89, 0xfe, 0x48, 0x8b,
};
inline constexpr std::uintptr_t kAddDuplicatorActionsCallOffset = 0x00cfd315;
inline constexpr std::uintptr_t kAddDuplicatorActionsReturnOffset = 0x00cfd31a;
inline constexpr std::array<std::uint8_t, 5> kAddDuplicatorActionsBranchBytes = {
    0xe8, 0xc6, 0xe0, 0xa6, 0xff,
};

inline constexpr std::uintptr_t kAddGroupActionOffset = 0x00cfc7a0;
inline constexpr std::uintptr_t kAddGroupActionFrameWindowOffset = 0x00cfc7a0;
inline constexpr std::array<std::uint8_t, 24> kAddGroupActionFrameWindowBytes = {
    0x55, 0x48, 0x89, 0xe5, 0x41, 0x56, 0x53, 0x48,
    0x81, 0xec, 0xa0, 0x00, 0x00, 0x00, 0x48, 0x89,
    0xf0, 0x48, 0x8b, 0x0d, 0x80, 0x7f, 0x45, 0x00,
};
inline constexpr std::uintptr_t kAddGroupActionCallOffset = 0x00cfc828;
inline constexpr std::uintptr_t kAddGroupActionReturnOffset = 0x00cfc82d;
inline constexpr std::array<std::uint8_t, 5> kAddGroupActionBranchBytes = {
    0xe8, 0xb3, 0xeb, 0xa6, 0xff,
};

inline constexpr std::uintptr_t kAddLockActionOffset = 0x00cfc900;
inline constexpr std::uintptr_t kAddLockActionFrameWindowOffset = 0x00cfc900;
inline constexpr std::array<std::uint8_t, 24> kAddLockActionFrameWindowBytes = {
    0x55, 0x48, 0x89, 0xe5, 0x41, 0x57, 0x41, 0x56,
    0x41, 0x55, 0x41, 0x54, 0x53, 0x48, 0x81, 0xec,
    0xa8, 0x00, 0x00, 0x00, 0x48, 0x89, 0xb5, 0x30,
};
inline constexpr std::uintptr_t kAddLockActionCallOffset = 0x00cfca8e;
inline constexpr std::uintptr_t kAddLockActionReturnOffset = 0x00cfca93;
inline constexpr std::array<std::uint8_t, 5> kAddLockActionBranchBytes = {
    0xe8, 0x4d, 0xe9, 0xa6, 0xff,
};

inline constexpr std::uintptr_t kAddShowInWindowActionsOffset = 0x00cfc4d0;
inline constexpr std::uintptr_t kAddShowInWindowActionsFrameWindowOffset = 0x00cfc4d0;
inline constexpr std::array<std::uint8_t, 24> kAddShowInWindowActionsFrameWindowBytes = {
    0x55, 0x48, 0x89, 0xe5, 0x41, 0x57, 0x41, 0x56,
    0x41, 0x54, 0x53, 0x48, 0x81, 0xec, 0xa0, 0x00,
    0x00, 0x00, 0x49, 0x89, 0xf6, 0x49, 0x89, 0xff,
};
inline constexpr std::uintptr_t kAddShowAttributeEditorCallOffset = 0x00cfc57a;
inline constexpr std::uintptr_t kAddShowAttributeEditorReturnOffset = 0x00cfc57f;
inline constexpr std::array<std::uint8_t, 5> kAddShowAttributeEditorBranchBytes = {
    0xe8, 0x61, 0xee, 0xa6, 0xff,
};
inline constexpr std::uintptr_t kAddShowSceneWindowCallOffset = 0x00cfc62b;
inline constexpr std::uintptr_t kAddShowSceneWindowReturnOffset = 0x00cfc630;
inline constexpr std::array<std::uint8_t, 5> kAddShowSceneWindowBranchBytes = {
    0xe8, 0xb0, 0xed, 0xa6, 0xff,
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
constexpr std::int64_t callTarget(std::uintptr_t callOffset,
                                  const std::uint8_t *bytes) noexcept
{
    return static_cast<std::int64_t>(callOffset) + 5 +
        signedRel32(readU32(bytes + 1U));
}
static_assert(kToolMenuAddActionCallOffset == kToolMenuAddActionWindowOffset + 6U);
static_assert(kToolMenuAddActionReturnOffset == kToolMenuAddActionCallOffset + 5U);
static_assert(kToolMenuAddActionWindowBytes[6] == 0xe8);
static_assert(callTarget(kToolMenuAddActionCallOffset,
                         kToolMenuAddActionBranchBytes.data()) ==
              static_cast<std::int64_t>(kAddActionImportStubOffset));
static_assert(kAddActionImportStubOffset + kToolMenuAddActionImportStubBytes.size() +
              signedRel32(readU32(kToolMenuAddActionImportStubBytes.data() + 2U)) ==
              kAddActionGotOffset);
static_assert(kAddDuplicatorActionsReturnOffset == kAddDuplicatorActionsCallOffset + 5U);
static_assert(kAddGroupActionReturnOffset == kAddGroupActionCallOffset + 5U);
static_assert(kAddLockActionReturnOffset == kAddLockActionCallOffset + 5U);
static_assert(kAddShowAttributeEditorReturnOffset == kAddShowAttributeEditorCallOffset + 5U);
static_assert(kAddShowSceneWindowReturnOffset == kAddShowSceneWindowCallOffset + 5U);
static_assert(callTarget(kAddDuplicatorActionsCallOffset,
                         kAddDuplicatorActionsBranchBytes.data()) ==
              static_cast<std::int64_t>(kToolMenuAddMenuItemOffset));
static_assert(callTarget(kAddGroupActionCallOffset,
                         kAddGroupActionBranchBytes.data()) ==
              static_cast<std::int64_t>(kToolMenuAddMenuItemOffset));
static_assert(callTarget(kAddLockActionCallOffset,
                         kAddLockActionBranchBytes.data()) ==
              static_cast<std::int64_t>(kToolMenuAddMenuItemOffset));
static_assert(callTarget(kAddShowAttributeEditorCallOffset,
                         kAddShowAttributeEditorBranchBytes.data()) ==
              static_cast<std::int64_t>(kToolMenuAddMenuItemOffset));
static_assert(callTarget(kAddShowSceneWindowCallOffset,
                         kAddShowSceneWindowBranchBytes.data()) ==
              static_cast<std::int64_t>(kToolMenuAddMenuItemOffset));
}  // namespace native_dg_context_menu::contract
