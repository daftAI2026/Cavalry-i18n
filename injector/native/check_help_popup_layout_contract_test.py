"""
[INPUT]: 依赖arm Popup静态checker的alias断言与Intel检查器的真实合同头。
[OUTPUT]: 锁定arm64使用公共popup_abi，拒绝x86_64 alias误接线，逐字节核对Intel窗口偏差诊断与失败不发布。
[POS]: Popup checker的离线源合同测试；不调用vendor工具或候选构建。
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
"""
from __future__ import annotations

import pathlib
import tempfile
import unittest
from unittest.mock import patch

import check_help_popup_layout_x86_64 as intel

from check_help_popup_layout_contract import arm_popup_adapter_contract


ARM_ADAPTER = """\
#if defined(__x86_64__)
namespace popup_abi = native_help_popup_layout::abi::x86_64;
constexpr const char *kPopupUiUuid = popup_abi::kCavalryUiUuid;
#else
namespace popup_abi = native_help_popup_layout::abi;
namespace help_abi = native_help_description::contract;
#endif
gExpectedReturn.store(imageAddress(ui, popup_abi::kActivateReturnOffset));
isExactActivationCaller(caller, expected);
original(layout);
"""


class HelpPopupLayoutCheckerTest(unittest.TestCase):
    def test_intel_window_drift_reports_observed_bytes_and_never_publishes(self) -> None:
        header = pathlib.Path(intel.__file__).with_name("help_popup_layout_abi_contract.h")
        abi = intel.namespace_body(header.read_text(), "x86_64")
        uuids = [intel.cpp_string(abi, key) for key in ("kCavalryUiUuid", "kQtWidgetsUuid")]
        symbols = [intel.cpp_hex(abi, key) for key in ("kDocumentationSetContentOffset", "kQtLayoutActivateOffset")]
        windows = {intel.cpp_hex(abi, key + "Offset"): intel.cpp_byte_array(abi, key + "Bytes")
                   for key in ("kActivateCallWindow", "kActivateImportStub")}
        with tempfile.TemporaryDirectory() as tmp:
            root = pathlib.Path(tmp)
            for name in ("libCavalryUI.dylib", "QtWidgets.framework/Versions/A/QtWidgets", "test.dylib"):
                path = root / name
                path.parent.mkdir(parents=True, exist_ok=True)
                path.touch()
            output = root / "receipt.json"
            args = ["check", str(root), str(root / "test.dylib"), str(output)]
            for offset, expected in windows.items():
                for i in range(len(expected)):
                    changed = bytearray(expected)
                    changed[i] ^= 1
                    observed = {**windows, offset: bytes(changed)}
                    with (self.subTest(offset=offset, index=i),
                          patch.object(intel.sys, "argv", args),
                          patch.object(intel, "uuid_for_arch", side_effect=uuids),
                          patch.object(intel, "symbol_address", side_effect=symbols),
                          patch.object(intel, "macho_bytes_at", side_effect=lambda _, o, n, d: observed[o][:n]),
                          self.assertRaises(ValueError) as caught):
                        intel.main()
                    self.assertIn(f"offset=0x{offset:X}", str(caught.exception))
                    self.assertIn(f"expected={expected.hex()}, actual={changed.hex()}", str(caught.exception))
                    self.assertFalse(output.exists())

    def test_accepts_explicit_arm_popup_alias_and_use(self) -> None:
        self.assertTrue(arm_popup_adapter_contract(ARM_ADAPTER))

    def test_rejects_x86_alias_in_arm_branch(self) -> None:
        wrong_alias = ARM_ADAPTER.replace(
            "#else\nnamespace popup_abi = native_help_popup_layout::abi;",
            "#else\nnamespace popup_abi = native_help_popup_layout::abi::x86_64;",
        )
        self.assertFalse(arm_popup_adapter_contract(wrong_alias))

    def test_rejects_missing_return_address_publication(self) -> None:
        self.assertFalse(arm_popup_adapter_contract(
            ARM_ADAPTER.replace("gExpectedReturn.store", "unusedValue")))

    def test_rejects_generic_abi_return_address(self) -> None:
        wrong_use = ARM_ADAPTER.replace(
            "imageAddress(ui, popup_abi::kActivateReturnOffset)",
            "imageAddress(ui, abi::kActivateReturnOffset)",
        )
        self.assertFalse(arm_popup_adapter_contract(wrong_use))


if __name__ == "__main__":
    unittest.main()
