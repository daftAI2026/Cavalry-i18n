/**
 * [INPUT]: 固定消息框调用地址、示例链接及语言快照。
 * [OUTPUT]: 验证链接文字、地址保真、未知输入透传和单次转发。
 * [POS]: 2.8.2 macOS 双架构与 Windows x64 QtCore 离线合同。
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
#pragma once
#include "upgrade_link_policy.h"

inline bool checkUpgradeLinks()
{
    using namespace native_upgrade_link;
    using cavalry_native_font::Locale;
    constexpr std::uintptr_t base = 0x100000000;
    for (const auto &site : kCalls) {
        const auto pc = base + site.offset + kWidth;
        const QString prefix = site.update
            ? QStringLiteral("请<a href='https://links.cavalry.studio/update'>")
            : QStringLiteral("<br><a href='https://checkout.scenegroup.co/purchase/?plan=annual&email=test%40example.invalid'>");
        const auto suffix = QStringLiteral("</a>。");
        const auto source = prefix + (site.update ? QStringLiteral("update") : QStringLiteral("upgrade")) + suffix;
        auto check = [&](auto origin, auto address, Locale locale, const QString &input, const QString &expected) {
            int calls = 0;
            QString actual;
            native_upgrade_link::forward(origin, address, input, locale,
                [&](const QString &value) { ++calls; actual = value; });
            return calls == 1 && actual == expected;
        };
        if (!check(base, pc, Locale::Hans, source, prefix + (site.update ? "更新" : "升级") + suffix) ||
            !check(base, pc, Locale::Hant, source, prefix + (site.update ? "更新" : "升級") + suffix) ||
            !check(base, pc, Locale::Japanese, source, prefix + (site.update ? "アップデート" : "アップグレード") + suffix) ||
            !check(base, pc + 1, Locale::Hans, source, source) ||
            !check(0, pc, Locale::Hans, source, source) ||
            !check(base, pc, Locale::Unknown, source, source) ||
            !check(base, pc, Locale::English, source, source)) return false;
#if defined(_WIN32)
        if (!check(base, base + kUnsavedChangesReturn, Locale::Hans, source, source)) return false;
#endif
        for (const auto &other : {QString(source).replace("https://", "https://other.invalid/"),
                                  source + source, prefix + "other" + suffix,
                                  QString(source).replace("'>", "' id='x'>")}) {
            if (!check(base, pc, Locale::Hans, other, other)) return false;
        }
    }
    return true;
}
