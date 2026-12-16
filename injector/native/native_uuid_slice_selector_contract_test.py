#!/usr/bin/env python3
"""
[INPUT]: 依赖282 ARM实际构建profile、Intel构建脚本、合成Mach-O、双slice dwarfdump行与系统awk。
[OUTPUT]: 穷举切片子集和顺序，验证UUID仅来自第三字段，缺席架构不回退到路径；逐窗核切片、段界和文件替换。
[POS]: vendor-free构建门合同；路径含架构词时仍精确选择slice。
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
"""
from __future__ import annotations

from itertools import permutations
import pathlib
import struct
import subprocess
import tempfile
import unittest

from x86_macho_contract import read_text_bytes


NATIVE_DIR = pathlib.Path(__file__).resolve().parent
BUILDERS = {
    "arm64": (NATIVE_DIR / "abi_2_8_2/build_candidate.sh", "ARM-UUID", 3),
    "x86_64": (NATIVE_DIR / "abi_2_8_2/x86_64/build_x86_64_candidate.sh", "X86-UUID", 2),
}
FIXTURE_ROWS = (
    "UUID: ARM-UUID (arm64) /fixtures/arm64-inputs/x86_64-framework.dylib",
    "UUID: X86-UUID (x86_64) /fixtures/x86_64-inputs/arm64-framework.dylib",
    "UUID: OTHER (arm64e) /fixtures/with spaces/(arm64) (x86_64) 项目.dylib",
)


def uuid_selectors(builder: pathlib.Path) -> list[str]:
    selectors = []
    for line in builder.read_text().splitlines():
        if "dwarfdump --uuid" in line:
            selectors.append(line.split("awk '", 1)[1].rsplit("'", 1)[0])
    return selectors


class NativeUuidSliceSelectorContractTest(unittest.TestCase):
    def test_builders_use_exact_architecture_field(self) -> None:
        for architecture, (builder, _uuid, count) in BUILDERS.items():
            with self.subTest(architecture=architecture):
                selectors = uuid_selectors(builder)
                self.assertEqual(len(selectors), count)
                self.assertTrue(all(
                    selector == f'$3 == "({architecture})" {{print $2; exit}}'
                    for selector in selectors
                ), selectors)

    def test_every_slice_order_and_absent_architecture_ignore_decoy_paths(self) -> None:
        for arch, (builder, uuid, _) in BUILDERS.items():
            selectors = set(uuid_selectors(builder))
            for count in range(len(FIXTURE_ROWS) + 1):
                for rows in permutations(FIXTURE_ROWS, count):
                    expected = uuid if any(row.startswith(f"UUID: {uuid} ") for row in rows) else ""
                    for selector in selectors:
                        result = subprocess.run(["awk", selector], input="\n".join(rows) + "\n",
                                                check=True, capture_output=True, text=True)
                        self.assertEqual(result.stdout.strip(), expected, (arch, rows))


class TextWindowTest(unittest.TestCase):
    cpus = {"x86_64": (0x01000007, 3), "arm64": (0x0100000C, 0)}

    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.image = pathlib.Path(temp.name) / "two slices.dylib"

    def thin(self, arch, *, vm=128, stored=128, base=0, pos=0, copies=1):
        header = struct.pack("<8I", 0xFEEDFACF, *self.cpus[arch], 6, copies, copies * 72, 0, 0)
        segment = struct.pack("<II16s4Q4I", 0x19, 72, b"__TEXT", base, vm, pos, stored, 5, 5, 0, 0)
        return header + segment * copies + bytes([self.cpus[arch][0] & 255]) * 24

    def fat(self, archs, wide):
        header = struct.pack(">II", 0xCAFEBABF if wide else 0xCAFEBABE, len(archs))
        for i, arch in enumerate(archs):
            header += struct.pack(">IIQQII" if wide else ">IIIII", *self.cpus[arch],
                                  (i + 1) * 128, 128, 7, *([0] if wide else []))
        return header.ljust(128, b"\0") + b"".join(self.thin(a) for a in archs)

    def test_every_payload_window_for_all_thin_and_universal_orders(self):
        for arch in self.cpus:
            thin = self.thin(arch)
            images = [thin] + [self.fat(pair, wide) for pair in permutations(self.cpus) for wide in (False, True)]
            for image in images:
                self.image.write_bytes(image)
                for start in range(104, 128):
                    for stop in range(start + 1, 129):
                        self.assertEqual(read_text_bytes(self.image, start, stop - start, arch), thin[start:stop])
                for start, length in [(-1, 1), (0, 0), (1, -1), (127, 2), (128, 1), (1 << 63, 1)]:
                    with self.assertRaises(ValueError):
                        read_text_bytes(self.image, start, length, arch)

    def test_malformed_inputs_and_truncation_never_reuse_a_previous_result(self):
        for arch, other in permutations(self.cpus):
            thin = self.thin(arch)
            self.image.write_bytes(thin)
            self.assertEqual(read_text_bytes(self.image, 127, 1, arch), thin[-1:])
            self.image.write_bytes(thin[:-1] + b"!")
            self.assertEqual(read_text_bytes(self.image, 127, 1, arch), b"!")
            bad = [self.thin(other), self.thin(arch, vm=127), self.thin(arch, stored=127),
                   self.thin(arch, base=1), self.thin(arch, pos=1), self.thin(arch, stored=256),
                   self.thin(arch, copies=0), self.thin(arch, copies=2, vm=200, stored=200)]
            for wide in (False, True):
                image = self.fat([arch, other], wide)
                bad.extend([self.fat([arch, arch], wide), image[:128] + self.thin(other) + image[256:]])
                bad.extend(image[:cut] for cut in range(len(image)))
            for field, value in [(4, 1), (8, 13), (16, 2), (20, 71), (36, 0), (36, 80), (96, 2)]:
                data = bytearray(thin)
                struct.pack_into("<I", data, field, value)
                bad.append(data)
            for i, data in enumerate(bad):
                self.image.write_bytes(data)
                with self.assertRaises(ValueError, msg=(arch, i)):
                    read_text_bytes(self.image, 127, 1, arch)


if __name__ == "__main__":
    unittest.main(verbosity=2)
