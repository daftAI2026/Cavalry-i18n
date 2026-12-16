#!/usr/bin/env python3
"""[INPUT]: The target composer, source profiles, shared tests and small fixtures.
[OUTPUT]: Checks shared ARM and Intel test provenance, unique ABI substitutions and executable C-string suffix guards.
[POS]: Offline build regression; does not build or launch Cavalry.
[PROTOCOL]: Update with build_candidate_2_8_2.py and CLAUDE.md.
"""
from pathlib import Path
import subprocess
import tempfile
import unittest

from build_candidate_2_8_2 import prepare_tree


class TargetComposition(unittest.TestCase):
    def test_profile_cannot_shadow_shared_contracts(self):
        root = Path(__file__).resolve().parents[2]
        for arch in ("arm64", "x86_64"):
            with self.subTest(arch=arch), tempfile.TemporaryDirectory() as directory:
                output = Path(directory)
                receipt = prepare_tree(root, output, arch)
                shared = ["candidate_contract_test.cpp", "easing_menu_contract_test.cpp",
                          "guide_body_contract_test.cpp", "save_scene_caption_contract_test.cpp"]
                if arch == "arm64":
                    shared.extend(["candidate_static_contract_test.py", "check_help_popup_layout_contract.py"])
                    checker = output / "injector/native/check_candidate_contract.py"
                    self.assertIn('TARGET_VERSION = "2.8.2"', checker.read_text())
                else:
                    shared.extend(["check_timeline_owner_observer_x86_64.py", "check_font_abi_x86_64.py",
                                   "check_getpath_cache_x86_64.py"])
                    script = (output / "injector/native/build_x86_64_candidate.sh").read_text()
                    self.assertEqual(script.count("--target-282"), 2)
                for name in shared:
                    self.assertNotIn(name, receipt["profileFiles"])
                    relative = Path("injector/native") / name
                    self.assertEqual((output / relative).read_bytes(), (root / relative).read_bytes())

    def test_intel_selects_only_its_profile_and_preserves_shared_sources(self):
        with tempfile.TemporaryDirectory() as directory:
            base = Path(directory)
            root, output = base / "source", base / "build"
            native = root / "injector/native"
            profile = native / "abi_2_8_2/x86_64"
            profile.mkdir(parents=True)
            for name in ("languages", "tools"):
                (root / name).mkdir()
            original = 'appFrameworkPath("libfmt.10.dylib", path);\nif (values[2].cstring.unused != 0 || suffix == nullptr) return false;'
            (native / "title_format_adapter.inc").write_text(original)
            (native / "viewport_font_adapter.inc").write_text('unchanged shared viewport')
            (native / "skia_original_bindings.inc").write_text('unchanged shared bindings')
            (profile.parent / "title_format_abi_contract.h").write_text('ARM contract')
            (profile / "title_format_abi_contract.h").write_text('Intel contract')
            (profile / "build_x86_64_candidate.sh").write_text('xcrun clang++ source.mm\n')
            receipt = prepare_tree(root, output, "x86_64")
            staged = output / "injector/native"
            self.assertEqual(receipt['architecture'], 'x86_64')
            self.assertEqual((staged / "title_format_abi_contract.h").read_text(), 'Intel contract')
            self.assertEqual((staged / "viewport_font_adapter.inc").read_text(), 'unchanged shared viewport')
            self.assertEqual((staged / "skia_original_bindings.inc").read_text(), 'unchanged shared bindings')
            self.assertIn('-DCAVALRY_NATIVE_TARGET_282=1', (staged / "build_x86_64_candidate.sh").read_text())
            self.assertIn('libfmt.11.dylib', (staged / "title_format_adapter.inc").read_text())
            self.assertNotIn('cstring.unused', (staged / "title_format_adapter.inc").read_text())
            self.assertEqual((native / "title_format_adapter.inc").read_text(), original)

    def test_target_rebinds_blob_without_changing_280_source(self):
        with tempfile.TemporaryDirectory() as directory:
            base = Path(directory)
            root, output = base / "source", base / "build"
            native = root / "injector/native"
            profile = native / "abi_2_8_2"
            profile.mkdir(parents=True)
            for name in ("languages", "tools"):
                (root / name).mkdir()
            originals = {
                "title_format_adapter.inc": 'appFrameworkPath("libfmt.10.dylib", path);\nif (values[2].cstring.unused != 0 || suffix == nullptr) return false;',
                "viewport_font_adapter.inc": 'bool verifyViewportProbe() { return old(); }\nviewport_owner::StackRange currentThreadStack() {}',
                "skia_original_bindings.inc": 'imageAddress(gSkiaImage, 0x1b40d8);',
            }
            for name, text in originals.items():
                (native / name).write_text(text)
            (profile / "viewport_probe.inc").write_text('bool verifyViewportProbe() { return target282(); }\n')
            (profile / "build_candidate.sh").write_text('xcrun clang++ source.mm\n')
            prepare_tree(root, output)
            staged = output / "injector/native"
            self.assertIn('observer_contract::kTextBlobSymbolOffset',
                          (staged / 'skia_original_bindings.inc').read_text())
            self.assertNotIn('0x1b40d8', (staged / 'skia_original_bindings.inc').read_text())
            self.assertIn('libfmt.11.dylib', (staged / 'title_format_adapter.inc').read_text())
            self.assertNotIn('cstring.unused', (staged / 'title_format_adapter.inc').read_text())
            self.assertIn('target282()', (staged / 'viewport_font_adapter.inc').read_text())
            for name, text in originals.items():
                self.assertEqual((native / name).read_text(), text)
            for name, anchor in (
                ("title_format_adapter.inc", 'appFrameworkPath("libfmt.10.dylib"'),
                ("title_format_adapter.inc", 'values[2].cstring.unused != 0 || suffix == nullptr'),
                ("skia_original_bindings.inc", 'imageAddress(gSkiaImage, 0x1b40d8)'),
            ):
                for count in (0, 2):
                    with self.subTest(anchor=anchor, count=count), tempfile.TemporaryDirectory() as tree:
                        (native / name).write_text(originals[name].replace(anchor, anchor * count))
                        with self.assertRaisesRegex(RuntimeError, 'expected'):
                            prepare_tree(root, Path(tree))
                        (native / name).write_text(originals[name])

    def test_vendor_title_cstring_padding_is_only_required_by_280(self):
        native = Path(__file__).resolve().parent
        adapter = (native / 'title_format_adapter.inc').read_text()
        start = adapter.index('bool titleSuffixMatches(')
        end = adapter.index('bool readTitleSourceStringSnapshots(', start)
        function = adapter[start:end]
        with tempfile.TemporaryDirectory() as directory:
            base = Path(directory)
            root, output = base / 'source', base / 'build'
            fixture = root / 'injector/native'
            profile = fixture / 'abi_2_8_2'
            profile.mkdir(parents=True)
            for name in ('languages', 'tools'):
                (root / name).mkdir()
            (fixture / 'title_format_adapter.inc').write_text(adapter)
            (fixture / 'viewport_font_adapter.inc').write_text(
                'bool verifyViewportProbe() {}\nviewport_owner::StackRange currentThreadStack() {}')
            (fixture / 'skia_original_bindings.inc').write_text('imageAddress(gSkiaImage, 0x1b40d8)')
            (profile / 'viewport_probe.inc').write_text('bool verifyViewportProbe() {}\n')
            (profile / 'build_candidate.sh').write_text('clang++ source.mm\n')
            prepare_tree(root, output)
            selected = (output / 'injector/native/title_format_adapter.inc').read_text()
            target_function = selected[selected.index('bool titleSuffixMatches('):
                                       selected.index('bool readTitleSourceStringSnapshots(')]
            for target, implementation in [('280', function), ('282', target_function)]:
                header = native / ('abi_2_8_2/title_format_abi_contract.h' if target == '282'
                                   else 'title_format_abi_contract.h')
                cpp = base / (target + '.cpp')
                cpp.write_text('#include <cassert>\n#include "' + str(header) + '"\n' + '''
namespace title_abi = native_title_format_abi;
namespace title_contract = title_abi::contract;
int gTitleExtensionImage = 0;
const void *imageAddress(int, std::uintptr_t offset) { return reinterpret_cast<void *>(0x100000000ULL + offset); }
''' + implementation + '''
int main() {
    title_abi::FormatValue values[3]{};
    for (auto offset : {title_contract::kEmptySuffixOffset, title_contract::kRestrictedSuffixOffset}) {
        values[2].cstring.data = static_cast<const char *>(imageAddress(0, offset));
        values[2].cstring.unused = 0;
        assert(titleSuffixMatches(values));
        for (unsigned bit = 0; bit < 8 * sizeof(values[2].cstring.unused); ++bit) {
            values[2].cstring.unused = std::uintptr_t{1} << bit;
            assert(titleSuffixMatches(values) == ''' + ('true' if target == '282' else 'false') + ''');
        }
    }
    values[2].cstring.data = nullptr;
    assert(!titleSuffixMatches(values));
    values[2].cstring.data = "unknown suffix";
    assert(!titleSuffixMatches(values));
}
''')
                executable = base / target
                # The profile is an ARM data contract; this test uses no ARM instructions.
                target_flags = ['-D__aarch64__=1'] if target == '282' else []
                subprocess.run(['clang++', '-std=c++17', *target_flags,
                                str(cpp), '-o', str(executable)], check=True)
                subprocess.run([str(executable)], check=True, capture_output=True)
            self.assertEqual((native / 'title_format_adapter.inc').read_text(), adapter)


if __name__ == '__main__':
    unittest.main()
