/**
 * [INPUT]: 2.8.2 两架构三处菜单和两处工具提示，沿用原 TS 三语译名。
 * [OUTPUT]: 精确返回点和源文同时匹配才翻译 Reveal in Finder...。
 * [POS]: macOS 显示策略。保留 QAction、路径、用户字符串及其它调用。
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
#pragma once
#include <array>
#include <cstdint>
#include <QtCore/QString>
#include "native_locale_snapshot.h"

namespace native_finder_display {
inline constexpr char kToolTip[] = "__ZN7QWidget10setToolTipERK7QString";
#if defined(__x86_64__)
inline constexpr std::uintptr_t kToolTipExport = 0x6e2d0;
inline constexpr std::size_t kWidth = 5;
#elif defined(__arm64__)
inline constexpr std::uintptr_t kToolTipExport = 0x643c0;
inline constexpr std::size_t kWidth = 4;
#else
#error Unsupported architecture
#endif
struct Site {
    std::uintptr_t offset;
    std::array<std::uint8_t, kWidth> bytes;
};
// ColorPaletteHeader label menu, library menu, assets::Window context menu.
inline constexpr Site kMenus[] = {
#if defined(__x86_64__)
    {0x551721, {0xe8, 0xb2, 0xf0, 0x8f, 0x00}},
    {0x552695, {0xe8, 0x3e, 0xe1, 0x8f, 0x00}},
    {0xa74d1e, {0xe8, 0xb5, 0xba, 0x3d, 0x00}},
#else
    {0x4eb8a0, {0x32, 0x46, 0x21, 0x94}},
    {0x4ec86c, {0x3f, 0x42, 0x21, 0x94}},
    {0x9ae20c, {0xd7, 0x3b, 0x0e, 0x94}},
#endif
};
// assets::Footer, renderQueue::RenderItemBodyWidget.
inline constexpr Site kTips[] = {
#if defined(__x86_64__)
    {0xa8eab9, {0xe8, 0x58, 0x1b, 0x3c, 0x00}},
    {0xb94daf, {0xe8, 0x62, 0xb8, 0x2b, 0x00}},
#else
    {0x9c5080, {0x59, 0xdf, 0x0d, 0x94}},
    {0xabde74, {0xdc, 0xfb, 0x09, 0x94}},
#endif
};

template<std::size_t N>
inline bool matches(const Site (&sites)[N], std::uintptr_t base, std::uintptr_t pc) noexcept
{
    if (!base || pc < base) return false;
    for (const auto &site : sites)
        if (pc - base == site.offset + kWidth) return true;
    return false;
}

inline QString label(const QString &source, cavalry_native_font::Locale locale)
{
    using cavalry_native_font::Locale;
    if (source != QStringLiteral("Reveal in Finder...")) return {};
    switch (locale) {
        case Locale::Hans: return QStringLiteral("在访达中显示...");
        case Locale::Hant: return QStringLiteral("在 Finder 中顯示...");
        case Locale::Japanese: return QStringLiteral("Finder に表示...");
        default: return {};
    }
}
} // namespace native_finder_display
