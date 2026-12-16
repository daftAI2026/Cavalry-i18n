/**
 * [INPUT]: 2.8.2 Extension 四个 QMessageBox 调用点、官方锚点和当前语言。
 * [OUTPUT]: 仅本地化链接内的 update / upgrade，原样保留 href 和外围译文。
 * [POS]: macOS 与 Windows 共用的对话框展示策略，不读取账户数据，不参与更新、授权或购买。
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
#pragma once
#include <array>
#include <cstdint>
#include <QtCore/QString>
#include "native_locale_snapshot.h"

#if defined(_WIN32)
#include "../windows/native/upgrade_link_abi_contract.h"
#endif

namespace native_upgrade_link {
#if !defined(_WIN32)
inline constexpr char kSymbol[] = "__ZN11QMessageBox18setInformativeTextERK7QString";
#if defined(__x86_64__)
inline constexpr std::uintptr_t kExport = 0x2d1360;
inline constexpr std::size_t kWidth = 5;
#elif defined(__arm64__)
inline constexpr std::uintptr_t kExport = 0x2802fc;
inline constexpr std::size_t kWidth = 4;
#else
#error Unsupported Cavalry architecture
#endif
struct Call {
    std::uintptr_t offset;
    std::array<std::uint8_t, kWidth> bytes;
    bool update;
};
// newerVersionMessage, cannotSaveMessage, proRequiredMessage (two producers).
inline constexpr Call kCalls[] = {
#if defined(__x86_64__)
    {0x2ca302, {0xe8, 0x37, 0x3e, 0xb8, 0x00}, true},
    {0x6b521b, {0xe8, 0x1e, 0x8f, 0x79, 0x00}, false},
    {0x7f817f, {0xe8, 0xba, 0x5f, 0x65, 0x00}, false},
    {0x7f988d, {0xe8, 0xac, 0x48, 0x65, 0x00}, false},
#else
    {0x29a38c, {0x2a, 0x78, 0x2a, 0x94}, true},
    {0x62ed74, {0xb0, 0x25, 0x1c, 0x94}, false},
    {0x7549b0, {0xa1, 0x8e, 0x17, 0x94}, false},
    {0x755df8, {0x8f, 0x89, 0x17, 0x94}, false},
#endif
};
#endif

inline QString label(bool update, cavalry_native_font::Locale locale)
{
    using cavalry_native_font::Locale;
    switch (locale) {
        case Locale::Hans: return update ? QStringLiteral("更新") : QStringLiteral("升级");
        case Locale::Hant: return update ? QStringLiteral("更新") : QStringLiteral("升級");
        case Locale::Japanese: return update ? QStringLiteral("アップデート") : QStringLiteral("アップグレード");
        default: return {};
    }
}

template<class Forward>
inline void forward(std::uintptr_t base, std::uintptr_t pc, const QString &text,
                    cavalry_native_font::Locale locale, Forward send)
{
    if (!base || pc < base) return send(text);
    for (const Call &site : kCalls) {
        if (pc - base != site.offset + kWidth) continue;
        const QString translated = label(site.update, locale);
        if (translated.isEmpty()) break;
        const QString prefix = site.update
            ? QStringLiteral("<a href='https://links.cavalry.studio/update")
            : QStringLiteral("<a href='https://checkout.scenegroup.co/purchase/?plan=annual&email=");
        const QString word = site.update ? QStringLiteral("update") : QStringLiteral("upgrade");
        const auto start = text.indexOf(prefix);
        if (start < 0 || text.count(QStringLiteral("<a ")) != 1) break;
        const auto value = start + prefix.size();
        const auto end = text.indexOf(QLatin1Char('\''), value);
        if (end < value || (site.update && end != value) ||
            text.indexOf(QLatin1Char('>'), value) != end + 1 ||
            text.indexOf(QStringLiteral("'>") + word + QStringLiteral("</a>"), value) != end) break;
        QString result = text;
        result.replace(end + 2, word.size(), translated);
        return send(result);
    }
    return send(text);
}
} // namespace native_upgrade_link
