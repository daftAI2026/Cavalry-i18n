/**
 * [INPUT]: Intel 2.8.2 addEasingMenu 内建预设循环和已验证的 Qt 菜单导入。
 * [OUTPUT]: 仅允许 preset 循环的 addAction 返回点，排除相邻的两个菜单动作。
 * [POS]: 与 DG 共用映像、导入及导出身份，复用三语 20 项 Easing 表。
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
#pragma once
#include "dg_context_menu_abi_contract.h"

namespace native_easing_menu::contract {
using native_dg_context_menu::contract::kExtensionUuid;
using native_dg_context_menu::contract::kQtWidgetsUuid;
using native_dg_context_menu::contract::kQtGuiUuid;
using native_dg_context_menu::contract::kQtVersion;
using native_dg_context_menu::contract::kAddActionSymbol;
using native_dg_context_menu::contract::kActionTextSymbol;
using native_dg_context_menu::contract::kActionSetTextSymbol;
using native_dg_context_menu::contract::kAddActionExportOffset;
using native_dg_context_menu::contract::kActionTextExportOffset;
using native_dg_context_menu::contract::kActionSetTextExportOffset;
using native_dg_context_menu::contract::kAddActionImportStubOffset;
inline constexpr std::uintptr_t kAddActionCallWindowOffset = 0x721a3c;
inline constexpr std::uintptr_t kAddActionCallerOffset = 0x721a46;
inline constexpr std::uintptr_t kAddActionReturnOffset = 0x721a4b;
inline constexpr std::size_t kPresetSourceCount = 20;
inline constexpr std::array<std::uint8_t, 18> kAddActionCallWindowBytes = {
    0x48, 0x8b, 0xbd, 0x30, 0xff, 0xff, 0xff, 0x4c, 0x89, 0xee,
    0xe8, 0x8d, 0xed, 0x72, 0x00, 0x44, 0x8b, 0x33,
};
static_assert(kAddActionCallerOffset + 5 == kAddActionReturnOffset);
static_assert(native_dg_context_menu::contract::callTarget(
    kAddActionCallerOffset, kAddActionCallWindowBytes.data() + 10) == kAddActionImportStubOffset);
}
