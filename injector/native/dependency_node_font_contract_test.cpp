/**
 * [INPUT]: 纯 Dependency NodeView ABI 合同、adapter frame reader与合成只读栈槽。
 * [OUTPUT]: 验证两种标题布局、端口双向配对、取this帧、归属条件和UTF8省略。
 * [POS]: 不加载 Cavalry、Qt 或 Skia 的离线 adapter合同 smoke source。
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
#include "dependency_node_font_policy.h"
#include "viewport_owner_snapshot.h"

#include <array>
#include <atomic>
#include <cstring>
#include <limits>
#include <string>

namespace {
enum class Caller : std::uint8_t { Measure, Draw };

struct TextSnapshot {
    std::array<unsigned char, 16384> bytes{};
    std::size_t size = 0;
};

struct LoadedImage {
    const void *header = reinterpret_cast<const void *>(1);
};

struct RuntimeScope {
    RuntimeScope() noexcept = default;
    ~RuntimeScope() noexcept {}
};

[[maybe_unused]] std::atomic<bool> gAdmitted{true};
[[maybe_unused]] bool gInsideRuntime = false;
[[maybe_unused]] LoadedImage gExtensionImage{};

struct FakeWord {
    std::uintptr_t address = 0;
    std::uintptr_t value = 0;
};

std::array<FakeWord, 32> gFakeWords{};
std::size_t gFakeWordCount = 0;
bool gReadWrongPaintReceiverSlot = false;

void resetFakeMemory() noexcept
{
    gFakeWords = {};
    gFakeWordCount = 0;
    gReadWrongPaintReceiverSlot = false;
}

bool addFakeWord(std::uintptr_t address, std::uintptr_t value) noexcept
{
    if (gFakeWordCount == gFakeWords.size()) return false;
    gFakeWords[gFakeWordCount++] = {address, value};
    return true;
}

bool readSelf(const void *source, std::size_t size, void *destination) noexcept
{
    const auto address = reinterpret_cast<std::uintptr_t>(source);
    if (address == 0x2ff0) gReadWrongPaintReceiverSlot = true;
    if (size == 0 || size % sizeof(std::uintptr_t) != 0 || destination == nullptr) return false;
    for (std::size_t offset = 0; offset < size; offset += sizeof(std::uintptr_t)) {
        bool found = false;
        for (std::size_t index = 0; index < gFakeWordCount; ++index) {
            if (gFakeWords[index].address == address + offset) {
                std::memcpy(static_cast<unsigned char *>(destination) + offset,
                            &gFakeWords[index].value, sizeof(std::uintptr_t));
                found = true;
                break;
            }
        }
        if (!found) return false;
    }
    return true;
}

bool addOffset(const void *base, std::uintptr_t offset, const void **output) noexcept
{
    const auto address = reinterpret_cast<std::uintptr_t>(base);
    if (base == nullptr || output == nullptr ||
        address > std::numeric_limits<std::uintptr_t>::max() - offset) return false;
    *output = reinterpret_cast<const void *>(address + offset);
    return true;
}

[[maybe_unused]] const void *imageAddress(const LoadedImage &, std::uintptr_t offset) noexcept
{
    constexpr std::uintptr_t kSyntheticImageBase = 0x100000;
    return reinterpret_cast<const void *>(kSyntheticImageBase + offset);
}

template <typename Original, typename Report>
auto dispatchVerifiedText(const void *originalFont, const TextSnapshot &, int,
                          Caller, Original original, Report)
    -> decltype(original(originalFont));

using dependency_node_font::contract::isDrawReturnOffset;
using dependency_node_font::contract::isMeasureReturnOffset;
using dependency_node_font::policy::HeaderSlot;
using dependency_node_font::policy::OwnerProof;
using dependency_node_font::policy::SourceTarget;

constexpr std::uintptr_t kSyntheticImageBase = 0x100000;

static_assert(isMeasureReturnOffset(0x55a430));
static_assert(isMeasureReturnOffset(0x55a478));
static_assert(isMeasureReturnOffset(0x55a620));
static_assert(!isMeasureReturnOffset(0x55a434));
static_assert(isDrawReturnOffset(0x47cab0));
static_assert(isDrawReturnOffset(0x47caf0));
static_assert(!isDrawReturnOffset(0x47cab4));

static_assert(dependency_node_font::policy::headerSlotForIndex(0) == HeaderSlot::NiceName);
static_assert(dependency_node_font::policy::headerSlotForIndex(1) == HeaderSlot::NodeType);
static_assert(dependency_node_font::policy::headerSlotForIndex(2) == HeaderSlot::None);
static_assert(dependency_node_font::policy::headerSlotForIndex(3) == HeaderSlot::None);

static_assert(dependency_node_font::policy::sourceTargetForAddressPoint(
                  kSyntheticImageBase +
                      dependency_node_font::contract::kTextViewConstructorTargetAddressPointOffset,
                  kSyntheticImageBase) == SourceTarget::ConstructorText);
static_assert(dependency_node_font::policy::sourceTargetForAddressPoint(
                  kSyntheticImageBase +
                      dependency_node_font::contract::kTextViewSetTextTargetAddressPointOffset,
                  kSyntheticImageBase) == SourceTarget::UpdatedNameText);
static_assert(dependency_node_font::policy::sourceTargetForAddressPoint(
                  kSyntheticImageBase + 0x1000, kSyntheticImageBase) == SourceTarget::Unknown);

constexpr OwnerProof kCompleteProof{
    true, true, true, true, true, true, true, true, true, true,
};
constexpr OwnerProof kNoLabelProof{
    true, true, true, true, true, true, true, false, true, true,
};
static_assert(dependency_node_font::policy::completeOwnerProof(kCompleteProof));
static_assert(!dependency_node_font::policy::completeOwnerProof(kNoLabelProof));

#include "dependency_node_font_adapter.inc"

bool finalNodeViewChildrenUseBothHeaderSlots(bool decorated)
{
    namespace abi = dependency_node_font::contract;
    constexpr std::uintptr_t parent = 0x10000, children = 0x20000;
    constexpr std::array<std::uintptr_t, 4> views{0x30000, 0x40000, 0x50000, 0x60000};
    const std::size_t count = decorated ? 4 : 3;
    const std::size_t firstHeader = decorated ? 1 : 0;
    resetFakeMemory();
    if (!addFakeWord(parent, kSyntheticImageBase + abi::kNodeViewVtableAddressPointOffset) ||
        !addFakeWord(parent + abi::kNodeViewChildrenVectorOffset, children) ||
        !addFakeWord(parent + abi::kNodeViewChildrenVectorOffset + 8, children + count * 8) ||
        !addFakeWord(parent + abi::kNodeViewChildrenVectorOffset + 16, children + count * 8)) return false;
    for (std::size_t index = 0; index < count; ++index) {
        const auto vtable = decorated && index == 0
            ? abi::kHeaderDecorationAddressPointOffset : abi::kTextViewVtableAddressPointOffset;
        if (!addFakeWord(children + index * 8, views[index]) ||
            !addFakeWord(views[index], kSyntheticImageBase + vtable) ||
            !addFakeWord(views[index] + abi::kDrawableParentPointerOffset, parent)) return false;
    }
    // Both vendor branches end in Name, Type, Composer. The optional decoration
    // shifts only the two headers; a TextView-shaped composer remains excluded.
    for (std::size_t index = 0; index < count; ++index) {
        const auto expected = index == firstHeader ? HeaderSlot::NiceName
            : index == firstHeader + 1 ? HeaderSlot::NodeType : HeaderSlot::None;
        OwnerProof proof{};
        HeaderSlot slot = HeaderSlot::None;
        const bool accepted = dependency_node_font_adapter::proveNodeViewTextView(
            reinterpret_cast<const void *>(views[index]), kSyntheticImageBase, &proof, &slot);
        if (accepted != (expected != HeaderSlot::None) || slot != expected) return false;
    }
    return true;
}

bool portRequiresExactPair(bool reversed)
{
    namespace abi = dependency_node_font::contract;
    constexpr std::uintptr_t node = 0x10000, composer = 0x20000, children = 0x30000;
    constexpr std::uintptr_t text = 0x40000, port = 0x50000;
    constexpr auto parent = abi::kDrawableParentPointerOffset;
    constexpr auto vector = composer + abi::kNodeViewChildrenVectorOffset;
    resetFakeMemory();
    if (!addFakeWord(text, kSyntheticImageBase + abi::kTextViewVtableAddressPointOffset) ||
        !addFakeWord(text + parent, composer) ||
        !addFakeWord(port, kSyntheticImageBase + abi::kInOutViewVtableAddressPointOffset) ||
        !addFakeWord(port + parent, composer) ||
        !addFakeWord(composer, kSyntheticImageBase + abi::kViewComposerVtableAddressPointOffset) ||
        !addFakeWord(composer + parent, node) ||
        !addFakeWord(node, kSyntheticImageBase + abi::kNodeViewVtableAddressPointOffset) ||
        !addFakeWord(vector, children) || !addFakeWord(vector + 8, children + 16) ||
        !addFakeWord(vector + 16, children + 24) ||
        !addFakeWord(children, reversed ? port : text) ||
        !addFakeWord(children + 8, reversed ? text : port)) return false;

    const auto accepted = [&] {
        OwnerProof proof{};
        HeaderSlot slot = HeaderSlot::None;
        return dependency_node_font_adapter::proveNodeViewTextView(
            reinterpret_cast<const void *>(text), kSyntheticImageBase, &proof, &slot) &&
            slot == HeaderSlot::None && proof.exactLabelChild && proof.nodeViewVtable;
    };
    if (!accepted()) return false;
    // Break each ownership link separately, including a third child within capacity.
    for (std::size_t i = 0; i < gFakeWordCount; ++i) {
        auto &word = gFakeWords[i];
        const auto original = word.value;
        if (word.address == children || word.address == children + 8)
            word.value = original == text ? port : text;
        else if (word.address == vector + 8) word.value = children + 24;
        else word.value = 0;
        if (accepted()) return false;
        word.value = original;
    }
    return true;
}

bool measureReadsElideFrameReceiver() noexcept
{
    constexpr std::uintptr_t kDispatcherFrame = 0x1000;
    constexpr std::uintptr_t kElideFrame = 0x2000;
    constexpr std::uintptr_t kTextViewPaintFrame = 0x3000;
    constexpr std::uintptr_t kTextViewAddress = 0x4440;
    resetFakeMemory();
    if (!addFakeWord(kDispatcherFrame, kElideFrame) ||
        !addFakeWord(kElideFrame, kTextViewPaintFrame) ||
        !addFakeWord(kElideFrame + 8, kSyntheticImageBase + 0x559f44) ||
        !addFakeWord(kElideFrame - 0x10, kTextViewAddress) ||
        !addFakeWord(kTextViewPaintFrame - 0x10, 0xbad0)) return false;

    dependency_node_font::policy::OwnerProof proof{};
    const void *textView = nullptr;
    const bool accepted = dependency_node_font_adapter::textViewForExactSkiaCaller(
        Caller::Measure, kSyntheticImageBase + 0x55a430, kDispatcherFrame,
        kSyntheticImageBase, &textView, &proof);
    return accepted && proof.frameChainReadable && proof.exactLinaCallChain &&
        textView == reinterpret_cast<const void *>(kTextViewAddress) &&
        !gReadWrongPaintReceiverSlot;
}

bool drawReadsDrawableFrameReceiver(std::uintptr_t drawReturnOffset) noexcept
{
    constexpr std::uintptr_t kDispatcherFrame = 0x4000;
    constexpr std::uintptr_t kDrawableFrame = 0x5000;
    constexpr std::uintptr_t kTextViewAddress = 0x5440;
    resetFakeMemory();
    if (!addFakeWord(kDispatcherFrame, kDrawableFrame) ||
        !addFakeWord(kDrawableFrame + 8, kSyntheticImageBase + 0x559fa8) ||
        !addFakeWord(kDrawableFrame - 0x10, kTextViewAddress)) return false;

    dependency_node_font::policy::OwnerProof proof{};
    const void *textView = nullptr;
    const bool accepted = dependency_node_font_adapter::textViewForExactSkiaCaller(
        Caller::Draw, kSyntheticImageBase + drawReturnOffset, kDispatcherFrame,
        kSyntheticImageBase, &textView, &proof);
    return accepted && proof.exactSkiaCaller && proof.exactLinaCallChain &&
        textView == reinterpret_cast<const void *>(kTextViewAddress);
}
// The oracle uses the construction boundaries, independently of the production decoder.
bool allElisionCuts()
{
    using namespace dependency_node_font::policy;
    for (const char *first : {"a", "é", "字", "🍵"}) {
        for (const char *second : {"z", "ß", "語", "🌙"}) {
            const std::string name = std::string(first) + second;
            const std::size_t boundary = std::strlen(first);
            for (std::size_t cut = 0; cut <= name.size(); ++cut) {
                std::string span = name.substr(0, cut) + "...";
                const auto repair = [&] {
                    return repairedElisionPrefix(reinterpret_cast<const unsigned char *>(name.data()),
                                                 name.size(), span.data(), span.size(), 0);
                };
                const auto expected = cut == 0 || cut == boundary || cut == name.size()
                    ? kUnchangedTextSpan : cut < boundary ? 0 : boundary;
                if (repair() != expected) return false;
                for (auto &byte : span) {
                    byte ^= 1;
                    if (repair() != kUnchangedTextSpan) return false;
                    byte ^= 1;
                }
            }
        }
    }
    return true;
}

bool elisionPreservesCompleteCharactersAndUnrelatedSpans()
{
    namespace policy = dependency_node_font::policy;
    std::string source;
    for (int i = 0; i < 8; ++i) source += "長い名前简繁日本語";
    const std::string original = source;
    const std::string broken = source.substr(0, 215) + "...";
    const auto prefix = policy::repairedElisionPrefix(
        reinterpret_cast<const unsigned char *>(source.data()), source.size(),
        broken.data(), broken.size(), 0);
    if (prefix != 213 || source != original || broken.size() != 218) return false;
    const std::string repaired = source.substr(0, prefix) + "...";
    std::size_t offset = 0;
    while (offset < repaired.size()) {
        std::int32_t scalar = 0;
        if (!cavalry_i18n::mac_timeline::nextCodepoint(
                reinterpret_cast<const unsigned char *>(repaired.data()), repaired.size(), offset, scalar))
            return false;
    }
    for (const auto &span : {source, source.substr(0, 213) + "...",
                             std::string("other..."), std::string("...")}) {
        if (policy::repairedElisionPrefix(
                reinterpret_cast<const unsigned char *>(source.data()), source.size(),
                span.data(), span.size(), 0) != policy::kUnchangedTextSpan) return false;
    }
    return policy::repairedElisionPrefix(
        reinterpret_cast<const unsigned char *>(source.data()), source.size(),
        broken.data(), broken.size(), 1) == policy::kUnchangedTextSpan;
}
}  // namespace

int main()
{
    dependency_node_font::policy::OwnerProof proof{};
    dependency_node_font::policy::HeaderSlot slot =
        dependency_node_font::policy::HeaderSlot::None;
    TextSnapshot snapshot{};
    if (dependency_node_font_adapter::proveNodeViewTextView(
            nullptr, kSyntheticImageBase, &proof, &slot)) return 1;
    if (dependency_node_font_adapter::snapshotTextViewSource(
            nullptr, kSyntheticImageBase, &snapshot, &proof)) return 2;
    if (!measureReadsElideFrameReceiver()) return 1;
    if (!drawReadsDrawableFrameReceiver(0x47cab0)) return 3;
    if (!drawReadsDrawableFrameReceiver(0x47caf0)) return 4;
    if (!finalNodeViewChildrenUseBothHeaderSlots(false)) return 5;
    if (!finalNodeViewChildrenUseBothHeaderSlots(true)) return 6;
    if (!portRequiresExactPair(false) || !portRequiresExactPair(true)) return 9;
    if (!elisionPreservesCompleteCharactersAndUnrelatedSpans() || !allElisionCuts()) return 7;
    for (unsigned mask = 0; mask < 1024; ++mask) {
        const auto bit = [mask](unsigned i) { return (mask & (1U << i)) != 0; };
        OwnerProof state{bit(0), bit(1), bit(2), bit(3), bit(4),
                         bit(5), bit(6), bit(7), bit(8), bit(9)};
        if (dependency_node_font::policy::completeOwnerProof(state) != (mask == 1023)) return 8;
    }
    return 0;
}
