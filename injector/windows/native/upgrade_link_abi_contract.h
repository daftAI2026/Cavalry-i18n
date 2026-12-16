/**
 * [INPUT]: Windows 2.8.2 官方 ExtensionLayer.dll 与 Qt6Widgets.dll 的 QMessageBox 调用。
 * [OUTPUT]: 约束四个官方更新或升级链接的可见文字。相邻未保存提示不在范围内。
 * [POS]: 仅窗口显示，沿用同一翻译策略和同根 PE 校验，不修改购买、授权或链接行为。
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
#pragma once
#include <array>
#include <cstdint>

namespace native_upgrade_link {
inline constexpr char kSymbol[] = "?setInformativeText@QMessageBox@@QEAAXAEBVQString@@@Z";
inline constexpr std::uintptr_t kIat = 0x200a500;
inline constexpr std::uintptr_t kExport = 0x279960;
inline constexpr std::size_t kWidth = 6;
struct Call {
    std::uintptr_t offset;
    std::array<std::uint8_t, kWidth> bytes;
    bool update;
};
inline constexpr Call kCalls[] = {
    {0x4c1be1, {0xff, 0x15, 0x19, 0x89, 0xb4, 0x01}, true},
    {0xb617a0, {0xff, 0x15, 0x5a, 0x8d, 0x4a, 0x01}, false},
    {0xd958d0, {0xff, 0x15, 0x2a, 0x4c, 0x27, 0x01}, false},
    {0xd97053, {0xff, 0x15, 0xa7, 0x34, 0x27, 0x01}, false},
};
inline constexpr std::uintptr_t kUnsavedChangesReturn = 0xb61915;
} // namespace native_upgrade_link
