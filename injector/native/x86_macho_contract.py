"""
[INPUT]: 依赖macOS dwarfdump、nm及原厂Mach-O薄文件或双架构文件。
[OUTPUT]: 保留Intel UUID与符号接口，按架构直接读取受切片和__TEXT双重约束的字节窗。
[POS]: 只供仓外静态检查使用，不参与候选运行或产品接线。
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
"""
from __future__ import annotations

import pathlib
import re
import struct
import subprocess
import os


def run(*command: str) -> str:
    result = subprocess.run(command, text=True, capture_output=True, check=False)
    if result.returncode != 0:
        raise RuntimeError(f"命令失败：{' '.join(command)}\n{result.stderr}")
    return result.stdout


def require(condition: bool, message: str) -> None:
    if not condition:
        raise ValueError(message)


def uuid_for_arch(image: pathlib.Path, architecture: str) -> str:
    dump = run("xcrun", "dwarfdump", "--uuid", str(image))
    matches = re.findall(
        rf"^UUID: ([0-9A-Fa-f-]+) \({re.escape(architecture)}\)",
        dump, re.MULTILINE)
    require(len(matches) == 1, f"{image.name}缺少唯一{architecture} UUID")
    return matches[0].upper()


def symbol_address(
    image: pathlib.Path, symbol: str, *, architecture: str = "x86_64",
    local: bool = True,
) -> int:
    mode = "-a" if local else "-gU"
    rows = [line.split() for line in run(
        "xcrun", "nm", "-arch", architecture, mode, str(image)
    ).splitlines() if line.split() and line.split()[-1] == symbol]
    require(len(rows) == 1,
            f"{image.name}缺少唯一符号 {symbol}: {len(rows)} rows")
    return int(rows[0][0], 16)


# Each lookup uses one freshly opened file. Never reuse a path's old slice
# offsets or create a temporary copy of the whole vendor library per window.
_CPUS = {"x86_64": (0x01000007, 3), "arm64": (0x0100000C, 0)}
_FAT_ENTRY = {0xCAFEBABE: struct.Struct(">IIIII"), 0xCAFEBABF: struct.Struct(">IIQQII")}


def _slice(stream, size: int, cpu: tuple[int, int]) -> tuple[int, int]:
    raw = stream.read(8)
    require(len(raw) == 8, "Mach-O头不完整")
    magic, count = struct.unpack(">II", raw)
    if magic not in _FAT_ENTRY:
        return 0, size  # Thin images are checked against the inner header below.
    entry = _FAT_ENTRY[magic]
    header_end = 8 + count * entry.size
    require(0 < count and header_end <= size, "Mach-O切片表越界")
    spans = {}
    for _ in range(count):
        raw = stream.read(entry.size)
        require(len(raw) == entry.size, "Mach-O切片表不完整")
        ty, subtype, offset, length, align, *_ = entry.unpack(raw)
        key = (ty, subtype & 0xFFFFFF)
        require(key not in spans and align <= 31 and offset % (1 << align) == 0,
                "Mach-O架构重复或未对齐")
        require(header_end <= offset and length >= 32 and offset + length <= size,
                "Mach-O切片越界")
        spans[key] = (offset, length)
    end = header_end
    for start, length in sorted(spans.values()):
        require(end <= start, "Mach-O切片重叠")
        end = start + length
    require(cpu in spans, "Mach-O缺少目标架构")
    return spans[cpu]


def read_text_bytes(image: pathlib.Path, offset: int, length: int, architecture: str) -> bytes:
    require(architecture in _CPUS and offset >= 0 and length > 0, "架构或字节窗无效")
    cpu = _CPUS[architecture]
    with image.open("rb") as stream:
        start, size = _slice(stream, os.fstat(stream.fileno()).st_size, cpu)
        stream.seek(start)
        head = stream.read(32)
        require(len(head) == 32, "Mach-O头不完整")
        magic, ty, subtype, _, count, commands = struct.unpack_from("<6I", head)
        require(magic == 0xFEEDFACF and (ty, subtype & 0xFFFFFF) == cpu,
                f"{image.name} 不是目标 {architecture} Mach-O")
        cursor, limit = 32, 32 + commands
        require(count * 8 <= commands and limit <= size, "Mach-O命令表越界")
        text_size = None
        for _ in range(count):
            require(cursor + 8 <= limit, "Mach-O命令头越界")
            stream.seek(start + cursor)
            raw = stream.read(8)
            require(len(raw) == 8, "Mach-O命令头不完整")
            cmd, width = struct.unpack("<II", raw)
            require(width >= 8 and width % 8 == 0 and cursor + width <= limit,
                    "Mach-O命令越界")
            if cmd == 0x19:  # LC_SEGMENT_64
                segment = stream.read(64)
                require(width >= 72 and len(segment) == 64, "Mach-O段头不完整")
                name, vm, vmsize, pos, stored, _, _, sections, _ = struct.unpack("<16s4Q4I", segment)
                require(width == 72 + 80 * sections, "Mach-O节表尺寸不符")
                if name.rstrip(b"\0") == b"__TEXT":
                    require(text_size is None and vm == pos == 0 and limit <= stored <= size,
                            "需要唯一且从切片起点映射的__TEXT")
                    text_size = min(stored, vmsize)
            cursor += width
        require(cursor == limit and text_size is not None and offset + length <= text_size,
                f"字节窗超出 {image.name} 的__TEXT或命令表不完整")
        stream.seek(start + offset)
        data = stream.read(length)
        require(len(data) == length, "读取的字节窗不完整")
        return data


def macho_bytes_at(
    image: pathlib.Path, offset: int, length: int, workdir: pathlib.Path,
    *, architecture: str = "x86_64",
) -> bytes:
    require(architecture == "x86_64", "Intel合同只接受x86_64")
    return read_text_bytes(image, offset, length, architecture)


def cpp_hex(source: str, name: str) -> int:
    match = re.search(
        rf"{re.escape(name)}\s*=\s*(0x[0-9a-fA-F]+|[0-9]+)", source)
    require(match is not None, f"合同缺少固定偏移：{name}")
    return int(match.group(1), 0)


def cpp_string(source: str, name: str) -> str:
    match = re.search(
        rf'{re.escape(name)}\[\]\s*=\s*"([^"]+)"', source)
    require(match is not None, f"合同缺少固定字符串：{name}")
    return match.group(1)


def cpp_byte_array(source: str, name: str) -> bytes:
    match = re.search(
        rf"{re.escape(name)}\s*=\s*\{{([^}}]+)\}}", source, re.DOTALL)
    require(match is not None, f"合同缺少字节窗：{name}")
    return bytes(int(value, 16) for value in
                 re.findall(r"0x([0-9a-fA-F]{2})", match.group(1)))
