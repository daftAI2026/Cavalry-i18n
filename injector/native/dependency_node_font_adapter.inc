/**
 * [INPUT]: 依赖282 NodeView帧、标题与端口配对合同、既有Viewport字符串解码。
 * [OUTPUT]: 标题和端口共用完整源串字体回退，只修复原厂省略串的UTF8断点。
 * [POS]: 不扫描节点树，不改模型；其它Lina owner原参单次透传。
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
namespace dependency_node_font_adapter {
namespace abi = ::dependency_node_font::contract;
namespace policy = ::dependency_node_font::policy;

struct DirectChildrenView {
    std::uintptr_t begin = 0;
    std::uintptr_t end = 0;
    std::uintptr_t capacity = 0;
};

bool readDirectChildren(const void *owner, DirectChildrenView *out) noexcept
{
    if (owner == nullptr || out == nullptr) return false;
    const void *vectorAddress = nullptr;
    if (!addOffset(owner, abi::kNodeViewChildrenVectorOffset, &vectorAddress)) return false;
    std::array<std::uintptr_t, 3> fields{};
    if (!readSelf(vectorAddress, sizeof(fields), fields.data())) return false;
    DirectChildrenView candidate{fields[0], fields[1], fields[2]};
    if (candidate.begin == 0 || candidate.end < candidate.begin ||
        candidate.capacity < candidate.end ||
        (candidate.begin & (alignof(void *) - 1U)) != 0 ||
        (candidate.end - candidate.begin) % sizeof(void *) != 0 ||
        (candidate.capacity - candidate.begin) % sizeof(void *) != 0) return false;
    const std::uintptr_t count = (candidate.end - candidate.begin) / sizeof(void *);
    const std::uintptr_t capacity =
        (candidate.capacity - candidate.begin) / sizeof(void *);
    if (count <= abi::kNodeViewTypeHeaderChildIndex || capacity < count) return false;
    *out = candidate;
    return true;
}

bool readParent(const void *view, std::uintptr_t *parent) noexcept
{
    const void *address = nullptr;
    return addOffset(view, abi::kDrawableParentPointerOffset, &address) &&
        readSelf(address, sizeof(*parent), parent) && *parent != 0;
}

// Only the local TextView/InOutView pair, in either order. The composer
// itself must belong to a NodeView; a matching caption is not evidence.
bool provePortPair(std::uintptr_t composer, std::uintptr_t textView,
                   const DirectChildrenView &children, std::uintptr_t extensionBase) noexcept
{
    std::array<std::uintptr_t, 2> pair{};
    if (children.end - children.begin != sizeof(pair) ||
        !readSelf(reinterpret_cast<const void *>(children.begin), sizeof(pair), pair.data()) ||
        (pair[0] == textView) == (pair[1] == textView)) return false;

    const auto *port = reinterpret_cast<const void *>(pair[pair[0] == textView ? 1 : 0]);
    std::uintptr_t portVtable = 0, back = 0, node = 0, nodeVtable = 0;
    return port != nullptr && readSelf(port, sizeof(portVtable), &portVtable) &&
        portVtable == extensionBase + abi::kInOutViewVtableAddressPointOffset &&
        readParent(port, &back) && back == composer &&
        readParent(reinterpret_cast<const void *>(composer), &node) &&
        readSelf(reinterpret_cast<const void *>(node), sizeof(nodeVtable), &nodeVtable) &&
        nodeVtable == extensionBase + abi::kNodeViewVtableAddressPointOffset;
}

bool proveNodeViewTextView(const void *textView, std::uintptr_t extensionBase,
                           policy::OwnerProof *proof, policy::HeaderSlot *headerSlot) noexcept
{
    if (textView == nullptr || proof == nullptr || headerSlot == nullptr || extensionBase == 0)
        return false;

    std::uintptr_t textViewVtable = 0;
    if (!readSelf(textView, sizeof(textViewVtable), &textViewVtable)) return false;
    proof->textViewVtable = textViewVtable == extensionBase +
        abi::kTextViewVtableAddressPointOffset;
    if (!proof->textViewVtable) return false;

    std::uintptr_t parent = 0;
    if (!readParent(textView, &parent)) return false;
    proof->parentPointer = true;

    std::uintptr_t parentVtable = 0;
    if (!readSelf(reinterpret_cast<const void *>(parent), sizeof(parentVtable), &parentVtable))
        return false;
    proof->nodeViewVtable = parentVtable == extensionBase +
        abi::kNodeViewVtableAddressPointOffset;
    const bool composer = parentVtable == extensionBase + abi::kViewComposerVtableAddressPointOffset;
    if (!proof->nodeViewVtable && !composer) return false;

    DirectChildrenView children{};
    if (!readDirectChildren(reinterpret_cast<const void *>(parent), &children)) return false;
    proof->directChildVector = true;
    if (composer) {
        *headerSlot = policy::HeaderSlot::None;
        if (!provePortPair(parent, reinterpret_cast<std::uintptr_t>(textView), children,
                           extensionBase)) return false;
        proof->nodeViewVtable = true;
        proof->exactLabelChild = true;
        return true;
    }

    std::uintptr_t leadingChild = 0, leadingVtable = 0;
    if (!readSelf(reinterpret_cast<const void *>(children.begin), sizeof(leadingChild), &leadingChild) ||
        !readSelf(reinterpret_cast<const void *>(leadingChild), sizeof(leadingVtable), &leadingVtable))
        return false;
    std::size_t headerStart = 0;
    if (leadingVtable == extensionBase + abi::kHeaderDecorationAddressPointOffset) headerStart = 1;
    else if (leadingVtable != extensionBase + abi::kTextViewVtableAddressPointOffset) return false;
    if ((children.end - children.begin) / sizeof(void *) < headerStart + 2) return false;

    policy::HeaderSlot matchedSlot = policy::HeaderSlot::None;
    for (std::size_t relative = abi::kNodeViewNameHeaderChildIndex;
         relative <= abi::kNodeViewTypeHeaderChildIndex; ++relative) {
        const std::size_t index = headerStart + relative;
        const std::uintptr_t slotOffset = index * sizeof(void *);
        if (children.begin > std::numeric_limits<std::uintptr_t>::max() - slotOffset) return false;
        std::uintptr_t child = 0;
        if (!readSelf(reinterpret_cast<const void *>(children.begin + slotOffset),
                      sizeof(child), &child)) return false;
        if (child == reinterpret_cast<std::uintptr_t>(textView)) {
            if (matchedSlot != policy::HeaderSlot::None) return false;
            matchedSlot = policy::headerSlotForIndex(relative);
        }
    }

    *headerSlot = matchedSlot;
    proof->exactLabelChild = matchedSlot != policy::HeaderSlot::None;
    return proof->exactLabelChild;
}

bool snapshotTextViewSource(const void *textView, std::uintptr_t extensionBase,
                            TextSnapshot *snapshot, policy::OwnerProof *proof) noexcept
{
    if (textView == nullptr || snapshot == nullptr || proof == nullptr || extensionBase == 0)
        return false;
    const void *targetField = nullptr;
    if (!addOffset(textView, abi::kTextViewTextTargetPointerOffset, &targetField)) return false;
    std::uintptr_t target = 0;
    if (!readSelf(targetField, sizeof(target), &target) || target == 0) return false;

    std::uintptr_t targetVtable = 0;
    if (!readSelf(reinterpret_cast<const void *>(target), sizeof(targetVtable), &targetVtable))
        return false;
    const auto targetKind = policy::sourceTargetForAddressPoint(targetVtable, extensionBase);
    proof->recognizedSourceTarget = targetKind != policy::SourceTarget::Unknown;
    if (!proof->recognizedSourceTarget) return false;

    const void *stringObjectAddress = nullptr;
    if (!addOffset(reinterpret_cast<const void *>(target), abi::kTextTargetStringOffset,
                   &stringObjectAddress)) return false;
    std::array<unsigned char, abi::kLibcxxStringObjectBytes> object{};
    if (!readSelf(stringObjectAddress, object.size(), object.data())) return false;

    // Each architecture reuses its already verified Viewport libc++ decoder.
#if defined(__x86_64__)
    ::native_viewport_blob_x86_64::StringView span{};
    if (!::native_viewport_blob_x86_64::decodeNameString(object,
            reinterpret_cast<std::uintptr_t>(stringObjectAddress), &span) ||
        span.size > snapshot->bytes.size()) return false;
#else
    ::viewport_owner::Span span{};
    if (!::viewport_owner::decode(object,
            reinterpret_cast<std::uintptr_t>(stringObjectAddress), &span) ||
        span.size > snapshot->bytes.size()) return false;
#endif
    unsigned char terminator = 1;
    if (!readSelf(reinterpret_cast<const void *>(span.data + span.size),
                  sizeof(terminator), &terminator) || terminator != 0 ||
        !readSelf(reinterpret_cast<const void *>(span.data), span.size,
                  snapshot->bytes.data())) return false;
    snapshot->size = span.size;

    proof->completeSourceString = true;
    return true;
}

bool textViewForExactSkiaCaller(Caller caller, std::uintptr_t callerPc,
                                std::uintptr_t dispatcherFrame,
                                std::uintptr_t extensionBase,
                                const void **textView,
                                policy::OwnerProof *proof) noexcept
{
    if (textView == nullptr || proof == nullptr || dispatcherFrame == 0 ||
        (dispatcherFrame & (alignof(void *) - 1U)) != 0) return false;

    const std::uintptr_t callerOffset = callerPc >= extensionBase
        ? callerPc - extensionBase : 0;
    if (caller == Caller::Measure) {
        proof->exactSkiaCaller = abi::isMeasureReturnOffset(callerOffset);
    } else if (caller == Caller::Draw) {
        // Both SimpleText fill and stroke are issued by Drawable::paint for the
        // TextView::paint child call, so both passes share the same NodeView proof.
        proof->exactSkiaCaller = abi::isDrawReturnOffset(callerOffset);
    }
    if (!proof->exactSkiaCaller) return false;

    // The C typed dispatcher frame saves the original Lina caller FP at [dispatcherFrame].
    std::uintptr_t linaFrame = 0;
    if (!readSelf(reinterpret_cast<const void *>(dispatcherFrame +
                        abi::kDispatcherSavedFramePointerOffset),
                  sizeof(linaFrame), &linaFrame) || linaFrame == 0 ||
        (linaFrame & (alignof(void *) - 1U)) != 0) return false;
    proof->frameChainReadable = true;

    std::uintptr_t savedReturnPc = 0;
    const auto readFrameReturn = [](std::uintptr_t frame, std::uintptr_t *output) noexcept {
        if (frame == 0 || output == nullptr ||
            frame > std::numeric_limits<std::uintptr_t>::max() -
                abi::kFrameSavedReturnAddressOffset) return false;
        return readSelf(reinterpret_cast<const void *>(frame +
                           abi::kFrameSavedReturnAddressOffset),
                        sizeof(*output), output);
    };

    std::uintptr_t textViewAddress = 0;
    if (caller == Caller::Measure) {
        // elide saves its caller's this (ARM x20 / Intel r14) in its own frame.
        // The paint frame's saved register belongs to paint's caller instead.
        const auto readFrameWord = [](std::uintptr_t address, std::size_t size,
                                      void *destination) noexcept {
            return readSelf(reinterpret_cast<const void *>(address), size, destination);
        };
        if (!readFrameReturn(linaFrame, &savedReturnPc) ||
            savedReturnPc != extensionBase + abi::kTextViewElideReturnToPaintOffset ||
            !policy::readSavedThis(linaFrame, abi::kTextViewElideSavedThisOffset,
                                   readFrameWord, &textViewAddress)) return false;
        proof->exactLinaCallChain = true;
    } else if (caller == Caller::Draw) {
        // The draw call is in Drawable::paint, which TextView::paint invokes directly.
        const auto readFrameWord = [](std::uintptr_t address, std::size_t size,
                                      void *destination) noexcept {
            return readSelf(reinterpret_cast<const void *>(address), size, destination);
        };
        if (!readFrameReturn(linaFrame, &savedReturnPc) ||
            savedReturnPc != extensionBase + abi::kDrawablePaintReturnToTextViewPaintOffset ||
            !policy::readSavedThis(linaFrame, abi::kDrawablePaintSavedThisOffset,
                                   readFrameWord, &textViewAddress)) return false;
        proof->exactLinaCallChain = true;
    } else {
        return false;
    }

    if (textViewAddress == 0) return false;
    *textView = reinterpret_cast<const void *>(textViewAddress);
    return true;
}

template <typename Original, typename Report>
auto dispatchDependencyNodeFont(const void *originalFont, const void *text,
                                std::size_t length, int encoding,
                                Caller caller, std::uintptr_t callerPc,
                                std::uintptr_t dispatcherFrame,
                                Original original, Report report) noexcept
    -> decltype(original(originalFont, text, length))
{
    if (gInsideRuntime || !gAdmitted.load(std::memory_order_acquire) ||
        gExtensionImage.header == nullptr) return original(originalFont, text, length);

    const auto extensionBase = reinterpret_cast<std::uintptr_t>(
        imageAddress(gExtensionImage, 0));
    if (extensionBase == 0) return original(originalFont, text, length);

    policy::OwnerProof proof{};
    const void *textView = nullptr;
    if (!textViewForExactSkiaCaller(caller, callerPc, dispatcherFrame, extensionBase,
                                    &textView, &proof)) return original(originalFont, text, length);

    policy::HeaderSlot headerSlot = policy::HeaderSlot::None;
    if (!proveNodeViewTextView(textView, extensionBase, &proof, &headerSlot))
        return original(originalFont, text, length);

    TextSnapshot fullSource{};
    if (!snapshotTextViewSource(textView, extensionBase, &fullSource, &proof) ||
        !policy::completeOwnerProof(proof)) return original(originalFont, text, length);

    const std::size_t prefix = policy::repairedElisionPrefix(
        fullSource.bytes.data(), fullSource.size, text, length, encoding);
    RuntimeScope runtimeScope;
    return dispatchVerifiedText(originalFont, fullSource, encoding, caller,
        [&](const void *font) {
            // Shared fallback consumes the complete source before its one synchronous
            // original callback. Reuse only this owned snapshot for the display span.
            if (prefix != policy::kUnchangedTextSpan && prefix + 3 <= fullSource.bytes.size()) {
                std::memcpy(fullSource.bytes.data() + prefix, "...", 3);
                return original(font, fullSource.bytes.data(), prefix + 3);
            }
            return original(font, text, length);
        }, report);
}
}  // namespace dependency_node_font_adapter
