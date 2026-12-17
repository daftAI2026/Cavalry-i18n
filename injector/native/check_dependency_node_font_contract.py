#!/usr/bin/env python3
"""[INPUT]: Official Cavalry 2.8.2 arm64 ExtensionLayer and this slice's ABI contract.
[OUTPUT]: Read-only vendor windows and profile checks; header indices describe the final live layout.
[POS]: Dependency Graph header and paired port owner proof; never launches or edits Cavalry.
[PROTOCOL]: Update with the ABI contract, then check CLAUDE.md.
"""

from __future__ import annotations

import argparse
import hashlib
import re
import subprocess
import sys
from pathlib import Path


EXPECTED_VERSION = "2.8.2"
EXPECTED_UUID = "9E648B2D-C343-3599-AE7F-C1BB6FD39ED3"
EXPECTED_SHA256 = "518c0b9889bb2f88d798b321b1e459e7af6a01c71076d1a2d963ffbb84c069bd"

SYMBOL_CONSTANTS = {
    "kNodeViewConstructorSymbol": 0x55F178,
    "kTextViewConstructorSymbol": 0x559CE0,
    "kTextViewPaintSymbol": 0x559E6C,
    "kTextViewElideSymbol": 0x55A38C,
    "kDrawablePaintSymbol": 0x47C54C,
    "kDrawableParentGetterSymbol": 0x50494,
    "kViewComposerConstructorSymbol": 0x5619C8,
    "kInOutViewConstructorSymbol": 0x561B78,
    "kNodeNameUpdatedLambdaSymbol": 0x566FE8,
    "kTextViewSetTextTargetCallSymbol": 0x567124,
    "kTextViewConstructorTargetInvokeSymbol": 0x55A158,
    "kTextViewSetTextTargetInvokeSymbol": 0x5673C0,
    "kNodeViewVtableSymbol": 0x100DC88,
    "kViewComposerVtableSymbol": 0x1009C28,
    "kInOutViewVtableSymbol": 0x100DD30,
    "kHeaderDecorationVtableSymbol": 0x100DCD0,
    "kTextViewVtableSymbol": 0x100D6A0,
    "kTextViewConstructorTargetVtableSymbol": 0x100D6E8,
    "kTextViewSetTextTargetVtableSymbol": 0x100E170,
}

OFFSET_CONSTANTS = {
    "kNodeViewConstructorOffset": 0x55F178,
    "kNodeViewVtableOffset": 0x100DC88,
    "kViewComposerVtableOffset": 0x1009C28,
    "kInOutViewVtableOffset": 0x100DD30,
    "kHeaderDecorationVtableOffset": 0x100DCD0,
    "kTextViewConstructorOffset": 0x559CE0,
    "kTextViewVtableOffset": 0x100D6A0,
    "kTextViewConstructorTargetVtableOffset": 0x100D6E8,
    "kTextViewSetTextTargetVtableOffset": 0x100E170,
    "kTextViewConstructorTargetInvokeOffset": 0x55A158,
    "kTextViewSetTextTargetInvokeOffset": 0x5673C0,
    "kDrawableParentGetterOffset": 0x50494,
    "kTextViewPaintFrameSetupOffset": 0x559E78,
    "kTextViewElideFrameSetupOffset": 0x55A3A8,
    "kDrawablePaintFrameSetupOffset": 0x47C560,
    "kNodeViewChildrenVectorOffset": 0x260,
    "kNodeViewChildrenBeginOffset": 0x260,
    "kNodeViewChildrenEndOffset": 0x268,
    "kNodeViewChildrenCapacityOffset": 0x270,
    "kNodeViewNameHeaderChildIndex": 0,
    "kNodeViewTypeHeaderChildIndex": 1,
    "kDrawableParentPointerOffset": 0x2A8,
    "kTextViewTextFunctionOffset": 0x480,
    "kTextViewTextTargetPointerOffset": 0x498,
    "kTextTargetStringOffset": 0x08,
    "kLibcxxStringObjectBytes": 0x18,
    "kLibcxxStringTagOffset": 0x17,
    "kLibcxxShortStringCapacity": 22,
    "kTextViewElideSavedThisOffset": -0x10,
    "kDrawablePaintSavedThisOffset": -0x10,
    "kNodeViewNameHeaderTextViewCtorCallOffset": 0x55F570,
    "kNodeViewNameHeaderChildPushOffset": 0x55F688,
    "kNodeViewNameHeaderParentStoreOffset": 0x55F6B0,
    "kNodeViewTypeHeaderTextViewCtorCallOffset": 0x55F6F0,
    "kNodeViewTypeHeaderChildPushOffset": 0x55F80C,
    "kNodeViewTypeHeaderParentStoreOffset": 0x55F834,
    "kNodeViewFirstDrawableChildPushOffset": 0x55F528,
    "kNodeViewNestedTextViewCtorCallOffset": 0x55FA50,
    "kNodeViewInOutViewMakeCallOffset": 0x55FAD8,
    "kNodeViewComposerCtorCallOffset": 0x55FAF4,
    "kNodeViewComposerChildPushOffset": 0x55FB58,
    "kNodeViewComposerParentStoreOffset": 0x55FB80,
    "kViewComposerTextChildParentStoreOffset": 0x561A9C,
    "kTextViewElideCallOffset": 0x559F40,
    "kTextViewToDrawablePaintCallOffset": 0x559FA4,
    "kTextViewElideReturnToPaintOffset": 0x559F44,
    "kDrawablePaintReturnToTextViewPaintOffset": 0x559FA8,
}

BYTE_WINDOWS = {
0x55f450: "280800b4",  # Empty layout entry skips the optional leading decoration.
0x504e4: "945641f9",  # Drawable::getGlobalTransformMatrix: load parent at +0x2a8
0x47c560: "fd7b1ca9",  # Drawable::paint saves fp/lr
0x47c564: "fd030791",  # Drawable::paint establishes frame
0x47c56c: "f40300aa",  # Drawable::paint saves receiver in x20
0x47caac: "38092394",  # SimpleText fill call
0x47cab0: "88e24739",  # fill return
0x47caec: "28092394",  # SimpleText stroke call
0x47caf0: "a00357f8",  # stroke return
0x559d48: "a8550090",  # TextView vtable symbol page
0x559d4c: "08811a91",  # TextView vtable + 0x9d0
0x559d54: "08410091",  # TextView vtable address point + 0x10
0x559d58: "080000f9",  # store TextView vptr
0x559d98: "a9550090",  # constructor closure vtable page
0x559d9c: "29e11b91",  # closure vtable + 0xa18
0x559da4: "098500f8",  # store closure vptr
0x559db0: "e003c03d",  # capture std::string at target + 8
0x559db4: "0001803d",
0x559db8: "e90b40f9",
0x559dbc: "090900f9",
0x559e88: "004c42f9",  # TextView::paint loads std::function target from +0x498
0x559e78: "f44f06a9",  # TextView::paint saves caller x20 at fp-0x10
0x559e7c: "fd7b07a9",
0x559e80: "fdc30191",
0x559e84: "f40300aa",  # then sets active TextView receiver in x20
0x559e98: "091940f9",  # closure vtable invocation slot
0x559ea0: "20013fd6",  # invoke closure
0x559f40: "13010094",  # elideTextToWidth call
0x559f44: "889ecb39",  # returned to TextView::paint
0x559fa4: "6a89fc97",  # Drawable::paint call
0x559fa8: "fd7b47a9",  # saved return chain back to TextView::paint
0x55a158: "097cc039",  # constructor closure capture string tag
0x55a160: "0080c03c",  # constructor closure string at +8
0x55a164: "0001803d",
0x55a168: "098041f8",
0x55a16c: "090900f9",
0x55a3a8: "f44f13a9",  # elideTextToWidth saves active TextView receiver x20
0x55a3ac: "fd7b14a9",
0x55a3b0: "fd030591",  # establishes FP; saved receiver is at fp-0x10
0x55a42c: "389c1f94",  # full string measure
0x55a474: "269c1f94",  # elided-prefix measure
0x55a61c: "bc9b1f94",  # ellipsis measure
0x55f220: "685500d0",  # NodeView vtable page
0x55f224: "08213291",  # NodeView vtable + 0xfb8
0x55f228: "08410091",  # NodeView vtable address point + 0x10
0x55f22c: "080000f9",  # store NodeView vptr
0x55f528: "008500f8",  # first Drawable child
0x55f4f8: "69820991",  # NodeView child vector starts at +0x260
0x55f500: "683641f9",  # NodeView vector end at +0x268
0x55f508: "6a3a41f9",  # NodeView vector capacity at +0x270
0x55f570: "dce9ff97",  # first direct header TextView constructor
0x55f688: "198500f8",  # push name header at child index 1
0x55f6b0: "135501f9",  # parent pointer at child + 0x2a8
0x55f6f0: "7ce9ff97",  # second direct header TextView constructor
0x55f80c: "198500f8",  # push type header at child index 2
0x55f834: "135501f9",  # parent pointer at child + 0x2a8
0x55fa50: "a4e8ff97",  # nested InOut TextView constructor
0x55fad8: "56040094",  # wrap nested text and InOutView
0x55faf4: "b5070094",  # ViewComposer constructor
0x55fb58: "148500f8",  # push ViewComposer, not its nested TextView
0x55fb80: "135501f9",  # NodeView parent on ViewComposer
0x561a48: "16800991",  # ViewComposer inherited child vector starts at +0x260
0x561a4c: "083441f9",  # ViewComposer inherited vector end at +0x268
0x561a54: "093841f9",  # ViewComposer inherited vector capacity at +0x270
0x561a98: "09815ff8",  # load the most recently pushed child
0x561a9c: "335501f9",  # set its Drawable parent at +0x2a8
0x567070: "37591f94",  # dynamic name update gets current niceName
0x56709c: "80021291",  # updates TextView+0x480 std::function
0x5670a4: "20000094",  # std::function assignment creates setText closure
0x567180: "285500f0",  # setText target vtable page
0x567184: "08010691",  # setText target vtable + 0x4a0
0x567188: "088400f8",  # store setText target vptr
0x567194: "e003c03d",  # setText capture std::string at target + 8
0x567198: "0000803d",
0x56719c: "e80b40f9",
0x5671a0: "080800f9",
0x5673c0: "097cc039",  # updated closure capture string tag
0x5673c8: "0080c03c",  # updated closure string at +8
0x5673cc: "0001803d",
0x5673d0: "098041f8",
0x5673d4: "090900f9",
}


class CheckError(RuntimeError):
    pass


def run(command: list[str]) -> str:
    try:
        result = subprocess.run(command, check=False, capture_output=True, text=True)
    except OSError as error:
        raise CheckError(f"could not run {command[0]}: {error}") from error
    if result.returncode != 0:
        details = result.stderr.strip() or result.stdout.strip()
        raise CheckError(f"command failed ({result.returncode}): {' '.join(command)}\n{details}")
    return result.stdout


def parse_nm(output: str) -> dict[str, int]:
    symbols: dict[str, int] = {}
    for line in output.splitlines():
        fields = line.split()
        if len(fields) >= 2 and re.fullmatch(r"[0-9a-fA-F]+", fields[0]):
            symbols[fields[-1]] = int(fields[0], 16)
    return symbols


def parse_instructions(output: str) -> dict[int, str]:
    instructions: dict[int, str] = {}
    for line in output.splitlines():
        match = re.match(r"^\s*([0-9a-fA-F]+):\s+((?:[0-9a-fA-F]{2}\s+){3}[0-9a-fA-F]{2})(?:\s|$)", line)
        if match:
            instructions[int(match.group(1), 16)] = "".join(match.group(2).split()).lower()
    return instructions


def header_string(header: str, name: str) -> str:
    match = re.search(rf"\b{name}\[\]\s*=\s*\"([^\"]+)\"\s*;", header)
    if not match:
        raise CheckError(f"missing header string constant {name}")
    return match.group(1)


def header_offset(header: str, name: str) -> int:
    match = re.search(rf"\b{name}\s*=\s*(-?0x[0-9a-fA-F]+|-?[0-9]+)\s*;", header)
    if not match:
        raise CheckError(f"missing header offset constant {name}")
    return int(match.group(1), 0)


def check_bundle(app: Path, extension: Path) -> None:
    if not app.is_dir():
        raise CheckError(f"app bundle not found: {app}")
    if not extension.is_file():
        raise CheckError(f"ExtensionLayer not found: {extension}")

    header_path = Path(__file__).parent / "abi_2_8_2/dependency_node_font_abi_contract.h"
    header = header_path.read_text(encoding="utf-8")
    if EXPECTED_UUID not in header or EXPECTED_SHA256 not in header:
        raise CheckError("the ABI contract's pinned vendor UUID or SHA-256 changed")

    version = run(["/usr/libexec/PlistBuddy", "-c", "Print :CFBundleShortVersionString",
                   str(app / "Contents/Info.plist")]).strip()
    if version != EXPECTED_VERSION:
        raise CheckError(f"expected Cavalry {EXPECTED_VERSION}, found {version}")

    uuid_output = run(["dwarfdump", "--uuid", str(extension)])
    arm_uuid = re.search(r"UUID:\s*([0-9A-Fa-f-]+)\s+\(arm64\)", uuid_output)
    if not arm_uuid or arm_uuid.group(1).upper() != EXPECTED_UUID:
        raise CheckError(f"arm64 ExtensionLayer UUID mismatch: {arm_uuid.group(1) if arm_uuid else 'missing'}")
    digest_state = hashlib.sha256()
    with extension.open("rb") as source:
        for chunk in iter(lambda: source.read(1024 * 1024), b""):
            digest_state.update(chunk)
    digest = digest_state.hexdigest()
    if digest != EXPECTED_SHA256:
        raise CheckError(f"ExtensionLayer SHA-256 mismatch: {digest}")

    nm = run(["xcrun", "llvm-nm", "--arch=arm64", "-nm", str(extension)])
    symbols = parse_nm(nm)
    for constant, expected_address in SYMBOL_CONSTANTS.items():
        symbol = header_string(header, constant)
        actual_address = symbols.get(symbol)
        if actual_address != expected_address:
            rendered = "missing" if actual_address is None else f"0x{actual_address:x}"
            raise CheckError(f"{constant} resolves to {rendered}, expected 0x{expected_address:x}")

    for constant, expected_offset in OFFSET_CONSTANTS.items():
        actual_offset = header_offset(header, constant)
        if actual_offset != expected_offset:
            raise CheckError(f"{constant} is 0x{actual_offset:x}, expected 0x{expected_offset:x}")

    targeted_symbols = {header_string(header, name) for name in SYMBOL_CONSTANTS}
    targeted_symbols.update({
        "__ZNSt3__110__function6__funcIZN4lina8TextViewC1ERKNS_12basic_stringIcNS_11char_traitsIcEENS_9allocatorIcEEEEEUlvE_FS9_vEEclEv",
        "__ZNSt3__110__function6__funcIZN4lina8TextView7setTextERKNS_12basic_stringIcNS_11char_traitsIcEENS_9allocatorIcEEEEEUlvE_FS9_vEEclEv",
    })
    disassembled: dict[int, str] = {}
    for symbol in targeted_symbols:
        output = run(["xcrun", "llvm-objdump", "--macho", "--arch=arm64", "--disassemble",
                      "--dis-symname", symbol, str(extension)])
        disassembled.update(parse_instructions(output))
    for address, expected_bytes in BYTE_WINDOWS.items():
        actual_bytes = disassembled.get(address)
        if actual_bytes != expected_bytes:
            rendered = "missing" if actual_bytes is None else actual_bytes
            raise CheckError(f"instruction at 0x{address:x} is {rendered}, expected {expected_bytes}")

    print(f"PASS: Cavalry {version} arm64 ExtensionLayer {EXPECTED_UUID}")
    print(f"PASS: SHA-256 {digest}")
    print(f"PASS: {len(SYMBOL_CONSTANTS)} symbols, {len(OFFSET_CONSTANTS)} offsets, "
          f"{len(BYTE_WINDOWS)} targeted instruction windows")
    print("PASS: NodeView child order, both TextView closure producers, measure/fill/stroke frames")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--app", type=Path, required=True,
                        help="official Cavalry 2.8.2 app bundle")
    parser.add_argument("--extension", type=Path,
                        help="override the bundle's Contents/Frameworks/libExtensionLayer.dylib")
    args = parser.parse_args()
    extension = args.extension or args.app / "Contents/Frameworks/libExtensionLayer.dylib"
    try:
        check_bundle(args.app, extension)
    except CheckError as error:
        print(f"FAIL: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
