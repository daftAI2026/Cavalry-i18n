/**
 * [INPUT]: 依赖固定Welcome源文、三语批准译文、原payload与locale快照。
 * [OUTPUT]: 只投影裸Welcome或两种精确节日payload，固定祝福与欢迎语一同本地化。
 * [POS]: 无状态纯文本策略；未知suffix、locale和caller都保留原消息。
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
#pragma once

#include <cstddef>
#include <cstdint>
#include <cstring>
#include <string_view>

namespace welcome_log_it::policy {

inline constexpr char kSource[] = "Welcome to Cavalry.";
inline constexpr char kNewYearSuffix[] = " Happy New Year!";
inline constexpr char kHolidaySuffix[] = " Happy Holidays!";
enum class Locale : std::uint8_t { Unknown, Hans, Hant, Japanese };
enum class PayloadKind : std::uint8_t { Other, Bare, NewYear, Holidays };

inline PayloadKind classify(const char *payload, std::size_t size) noexcept
{
    constexpr std::size_t sourceSize = sizeof(kSource) - 1;
    constexpr std::size_t newYearSize = sizeof(kNewYearSuffix) - 1;
    constexpr std::size_t holidaySize = sizeof(kHolidaySuffix) - 1;
    if (payload == nullptr || size < sourceSize ||
        std::memcmp(payload, kSource, sourceSize) != 0) return PayloadKind::Other;
    if (size == sourceSize) return PayloadKind::Bare;
    if (size == sourceSize + newYearSize &&
        std::memcmp(payload + sourceSize, kNewYearSuffix, newYearSize) == 0)
        return PayloadKind::NewYear;
    if (size == sourceSize + holidaySize &&
        std::memcmp(payload + sourceSize, kHolidaySuffix, holidaySize) == 0)
        return PayloadKind::Holidays;
    return PayloadKind::Other;
}

// MenuBarManager 的固定祝福沿用 tools/*.ts 的译文。按 UTF-8 字节计容量。
struct Greeting {
    std::string_view welcome;
    std::string_view newYear;
    std::string_view holidays;
};

inline constexpr Greeting kHans{"欢迎使用 Cavalry。", "新年快乐！", "假期快乐！"};
inline constexpr Greeting kHant{"歡迎使用 Cavalry。", "新年快樂！", "假期快樂！"};
inline constexpr Greeting kJapanese{"Cavalry へようこそ。", "明けましておめでとうございます!", "ハッピーホリデー!"};
inline constexpr std::size_t kMaxProjectedBytes = kJapanese.welcome.size() + kJapanese.newYear.size();

inline constexpr Greeting greetingFor(Locale locale) noexcept
{
    switch (locale) {
        case Locale::Hans: return kHans;
        case Locale::Hant: return kHant;
        case Locale::Japanese: return kJapanese;
        case Locale::Unknown: return {};
    }
    return {};
}

inline bool projectPayload(const char *payload, std::size_t size, Locale locale,
                           char *output, std::size_t capacity,
                           std::size_t *outputSize) noexcept
{
    if (output == nullptr || outputSize == nullptr) return false;
    const PayloadKind kind = classify(payload, size);
    if (kind == PayloadKind::Other) return false;

    const auto greeting = greetingFor(locale);
    if (greeting.welcome.empty()) return false;
    std::string_view suffix;
    if (kind == PayloadKind::NewYear) suffix = greeting.newYear;
    if (kind == PayloadKind::Holidays) suffix = greeting.holidays;
    const auto bytes = greeting.welcome.size() + suffix.size();
    if (bytes > capacity || bytes > kMaxProjectedBytes) return false;

    std::memcpy(output, greeting.welcome.data(), greeting.welcome.size());
    if (!suffix.empty())
        std::memcpy(output + greeting.welcome.size(), suffix.data(), suffix.size());
    *outputSize = bytes;
    return true;
}

}  // namespace welcome_log_it::policy
