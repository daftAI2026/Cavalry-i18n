#!/usr/bin/env python3
"""[INPUT]: Tauri DMG 配置、原始底图和本轮挂载卷的 Finder 元数据。
[OUTPUT]: 核对背景引用、图标/文字、窗口及两个坐标。盖章时可由 Finder 重存丢失的视图。
[POS]: macOS DMG producer 与只读 verifier 共用。只操作明确挂载的构建卷。
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
"""
import argparse
import json
from pathlib import Path
import plistlib
import re
import struct
import subprocess
import time

TAURI = Path(__file__).resolve().parents[1] / "src-tauri"
CONFIG = json.loads((TAURI / "tauri.macos.conf.json").read_bytes())["bundle"]["macOS"]["dmg"]
APP = "Cavalry Language Switcher.app"


def record(data, name, key):
    # Finder stores these root properties as length-prefixed UTF-16BE keys + blobs.
    tag = struct.pack(">I", len(name)) + name.encode("utf-16-be") + key + b"blob"
    if data.count(tag) != 1:
        raise ValueError(f"missing or ambiguous Finder record: {name} {key!r}")
    offset = data.index(tag) + len(tag)
    length, = struct.unpack_from(">I", data, offset)
    return data[offset + 4:offset + 4 + length]


def check(data):
    window = plistlib.loads(record(data, ".", b"bwsp"))
    view = plistlib.loads(record(data, ".", b"icvp"))
    bounds = window.get("WindowBounds", "")
    if not re.fullmatch(r"\{\{400, -?\d+\}, \{800, 476\}\}", bounds) or int(bounds.split(", ")[1][:-1]) > 0:
        raise ValueError(f"unexpected Finder window {bounds!r}")
    for name, field in ((APP, "appPosition"), ("Applications", "applicationFolderPosition")):
        expected = CONFIG[field]
        actual = struct.unpack_from(">II", record(data, name, b"Iloc"))
        if actual != (expected["x"], expected["y"]):
            raise ValueError(f"{name} location {actual!r} differs from {expected}")
    sizes = view.get("iconSize"), view.get("textSize")
    alias = view.get("backgroundImageAlias", b"")
    if (sizes != (128, 16) or view.get("backgroundType") != 2 or
            b".background" not in alias or b"background.png" not in alias):
        raise ValueError(f"Finder image missing or default view: sizes={sizes}, backgroundType={view.get('backgroundType')}")
    print(f"PASS Finder {bounds} background.png, icons 128, text 16, both positions verified")


# Reopen only the writable staging volume, after the final rename. Finder can
# discard icon view options on create-dmg's close/open cycle even with Iloc intact.
SAVE_VIEW = """
on run argv
    set mountRoot to item 1 of argv
    set rootFolder to (POSIX file mountRoot) as alias
    set bg to (POSIX file (mountRoot & "/.background/background.png")) as alias
    tell application "Finder"
        open rootFolder
        delay 1
        set w to container window of rootFolder
        set current view of w to icon view
        set toolbar visible of w to false
        set statusbar visible of w to false
        tell icon view options of w
            set arrangement to not arranged
            set icon size to 128
            set text size to 16
            set background picture to bg
        end tell
        set position of item (item 2 of argv) of rootFolder to {(item 3 of argv) as integer, (item 4 of argv) as integer}
        set position of item "Applications" of rootFolder to {(item 5 of argv) as integer, (item 6 of argv) as integer}
        update rootFolder without registering applications
        delay 2
        close w
    end tell
end run
"""


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("mount", type=Path)
    parser.add_argument("--save-view", action="store_true")
    args = parser.parse_args()
    mount = args.mount.resolve(strict=True)
    if not mount.is_mount() or not (mount / APP).is_dir() or not (mount / "Applications").is_symlink():
        raise SystemExit("Expected a mounted Cavalry Switcher DMG")
    background = mount / ".background/background.png"
    if background.is_symlink() or background.read_bytes() != (TAURI / CONFIG["background"]).read_bytes():
        raise SystemExit("DMG background differs from Tauri source")
    store = mount / ".DS_Store"
    try:
        check(store.read_bytes())
        return
    except ValueError as error:
        if not args.save_view:
            raise SystemExit(str(error)) from error
        print(f"Restoring Finder view on {mount}: {error}")
    coords = [str(CONFIG[field][axis]) for field in ("appPosition", "applicationFolderPosition")
              for axis in ("x", "y")]
    subprocess.run(["/usr/bin/osascript", "-", str(mount), APP, *coords],
                   input=SAVE_VIEW, text=True, check=True, timeout=25)
    deadline = time.monotonic() + 10
    while True:
        try:
            check(store.read_bytes())
            return
        except (ValueError, FileNotFoundError, plistlib.InvalidFileException):
            if time.monotonic() >= deadline:
                raise
            time.sleep(0.25)


if __name__ == "__main__":
    main()
