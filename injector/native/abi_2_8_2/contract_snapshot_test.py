"""
[INPUT]: 依赖默认2.8合同包装头与abi_2_8_2 profile合同。
[OUTPUT]: 锁定950e713默认快照和282 profile快照，拒绝意外漂移。
[POS]: 无vendor的编译期配置合同；不启动或读取Cavalry进程。
[PROTOCOL]: ABI快照有意更新时同时审阅默认/profile摘要与CLAUDE.md
"""
from __future__ import annotations

import hashlib
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent
PROFILE = Path(__file__).resolve().parent

DEFAULT_SNAPSHOTS = {
    "demo_reader_abi_contract.h": "9057cb28cd1f2efbe71838a962ff2af3099d79c09da71983fc7d355394074891",
    "easing_menu_abi_contract.h": "5f7c401281baca345bac76efb7b3a5542383a6b7de9236d46ba706de9cb54381",
    "fast_search_unicode_abi_contract.h": "5de8a2e6316f9f6220a5d21afd637f82ab8bafe6b09bc791c1094bcc54ddcbb7",
    "getpath_font_abi_contract.h": "532932690a341e93b7d2d3b734ca65bf929983a39992f7027e496712b9cfe5b6",
    "guide_body_abi_contract.h": "2ff38bb5ba35e470c437c364ef7821154ce21c6fd980f5eb0c7ff193491520d3",
    "help_description_abi_contract.h": "8f3e196401e20bfd2416c2dacc0ef8da2e0213e38df34f2520c7987332a65404",
    "help_popup_layout_abi_contract.h": "a0115692f3063db48f6bb690bd5ca4e91192c35dd45738dd7326a69f94335e01",
    "native_locale_abi_contract.h": "fefb9d0dcd8c25a7e1f727dc61faa758c3bb47c575cf1e0cc534e8b824afe7f8",
    "save_scene_caption_abi_contract.h": "80019b7f5526fcdc849bb80617240b0f419ba32b69840d2bc3a90a61e52cfcf4",
    "timeline_owner_observer_contract.h": "0313de15555ba9dd74f20610e8d0ebcd474ce4a13d9ce29d1596c28b350c7993",
    "timeline_system_fallback_contract.h": "0cab762a02dd6e7465a4f4757e3bf9a97a98dcfdc167a1b4e91f0b4e07c2129c",
    "title_format_abi_contract.h": "a4702facd1d0a319c5a003fbab8865030c59ed22059906fd47bf8875c764f4c0",
    "viewport_owner_snapshot.h": "2ca5e89cb465f5bd5f9b98b69199f22a485cd06fabce1eaa76e4827856ca4ebe",
    "welcome_log_it_abi_contract.h": "68744cd33fd1d746770a0d49ee04fdf0eed09913a5217d04619788da221d47a6",
}

PROFILE_SNAPSHOTS = {
    "demo_reader_abi_contract.h": "2eb47b305943543a9cb4e64dc2873f82d25873a85477635a3a353096a6ab4b56",
    "easing_menu_abi_contract.h": "2fbf04a56e75dc1c502d6e6b4e0a28bb39769b359c6fcbbfa6adc54b82978526",
    "fast_search_unicode_abi_contract.h": "3ae726d25fda02d5e4f274d34eca663c1c4eb24eab304cd38fc6f9a840f0cf24",
    "getpath_font_abi_contract.h": "ab022e9af083fbe046484dabed5d9b381a867a3cc63373102dce4667cd949c02",
    "guide_body_abi_contract.h": "75ead888be68f399da9564caced926e72ec9013f8aa6b7d093d2f5798c439bb2",
    "help_description_abi_contract.h": "01c9acd573f5ec5f3347517dcee3d76752aa684c95417a8a01623b7e3dbf874e",
    "help_popup_layout_abi_contract.h": "4cc9236637176ca139dec95e1fe84f8ffb814c2991d00d45b2d85c0614cd5114",
    "native_locale_abi_contract.h": "5d29e1ab013d2ab2aa4f68c6cbe58943d1f41f4163a799cbe9844a62b4307506",
    "save_scene_caption_abi_contract.h": "0f3987947b3ce347e5c27796c2418e381d31ebd84f3835ca1f1c8184a4893208",
    "timeline_owner_observer_contract.h": "9c52104005521f3c9ed507e08b2e4c673ea52bccc1c31144f9497c384ca5fda7",
    "timeline_system_fallback_contract.h": "824ee98cc9aec2c9c0c2de4a8c757914d20f55c98888f4bd4f7f9687f1a07372",
    "title_format_abi_contract.h": "67c49c6e34d89e40d146a8b253e5fcf724f007ffde530f89d18b818695ecc333",
    "viewport_owner_snapshot.h": "ead770560bc9dfde7253a519edbb2e8ff77e365aea62be523bf7e386061bcb42",
    "welcome_log_it_abi_contract.h": "72212bd587571cafecbeb9d4abbf36afcb801f19088a02164366c825e19b76f4",
    "dependency_node_font_abi_contract.h": "5ce755566aa655b56455588bf2a19a92fab726973260320e19759e1915efd0d0",
}


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def check_default_branch(filename: str, expected_digest: str) -> None:
    wrapper = (ROOT / filename).read_bytes()
    prefix = (
        f'#if defined(CAVALRY_NATIVE_TARGET_282)\n'
        f'#include "abi_2_8_2/{filename}"\n'
        '#else\n'
    ).encode()
    suffix = b"\n#endif  // CAVALRY_NATIVE_TARGET_282\n"
    if not wrapper.startswith(prefix) or not wrapper.endswith(suffix):
        raise SystemExit(f"FAIL: malformed 280/282 selector: {filename}")
    default_body = wrapper[len(prefix):-len(suffix)]
    if sha256(default_body) != expected_digest:
        raise SystemExit(f"FAIL: 2.8.0 default header drift: {filename}")


def check_profile_header(filename: str, expected_digest: str) -> None:
    content = (PROFILE / filename).read_bytes()
    if sha256(content) != expected_digest:
        raise SystemExit(f"FAIL: 2.8.2 profile header drift: {filename}")


def main() -> None:
    if set(DEFAULT_SNAPSHOTS) - set(PROFILE_SNAPSHOTS):
        raise SystemExit("FAIL: profile misses an existing ABI contract")
    for filename, expected in DEFAULT_SNAPSHOTS.items():
        check_default_branch(filename, expected)
    for filename, expected in PROFILE_SNAPSHOTS.items():
        check_profile_header(filename, expected)

    title = (PROFILE / "title_format_abi_contract.h").read_text()
    if "#error \"Cavalry 2.8.2 title ABI is arm64-only\"" not in title or \
            "title_format_x86_64_abi_contract.inc" in title:
        raise SystemExit("FAIL: 2.8.2 title contract must be arm64-only")
    font = (PROFILE / "timeline_system_fallback_contract.h").read_text()
    if "0x01, 0xe4, 0x00, 0x6f" not in font:
        raise SystemExit("FAIL: 2.8.2 SkFont::setSize window is not the reviewed value")

    print(f"PASS: {len(DEFAULT_SNAPSHOTS)} byte-identical 2.8.0 default headers")
    print(f"PASS: {len(PROFILE_SNAPSHOTS)} pinned 2.8.2 ABI profile headers")
    print("PASS: arm64-only fmt11 title and reviewed setSize window")


if __name__ == "__main__":
    main()
