#!/usr/bin/env python3
"""免登录窗口验收的只读入口。
[INPUT]: 当前平台的 schema 2 会话、获准测试副本、实际 PID、预期窗口。
[OUTPUT]: 独立、待复核的窗口回执，按需保存自有工作区单窗原图。
[POS]: 技能工具，不启动宿主，不操作认证，不写验收结果。
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
"""
from __future__ import annotations

import argparse
import hashlib
import json
import subprocess
import sys
import tempfile
from pathlib import Path

import workspace_probe

# Definitions/Translation/appStrings → signIn.window.title，不能据同文判断消费者。
WELCOME = {"en": "Welcome to Cavalry", "zh-Hans": "欢迎使用 Cavalry",
           "zh-Hant": "歡迎使用 Cavalry", "ja_JP": "Cavalry へようこそ"}
HERE = Path(__file__).resolve().parent


def target(app: Path, platform: str) -> Path:
    if platform == "macos":
        root, image = workspace_probe.resolve_app_executable(app)
        if image != root / "Contents/MacOS/Cavalry":
            raise ValueError("expected the owned native Cavalry executable")
        return image
    image = app.resolve(strict=True)
    if not image.is_file() or image.name.casefold() != "cavalry.exe":
        raise ValueError("--app must name the selected test Cavalry.exe")
    return image


def observe(platform: str, request: dict) -> dict:
    cmd = (["/usr/bin/xcrun", "swift", str(HERE / "workspace_window.swift")] if platform == "macos"
           else [sys.executable, "-B", str(HERE / "workspace_window_win.py")])
    proc = subprocess.run(cmd, input=json.dumps(request).encode(), capture_output=True, timeout=35)
    if proc.returncode:
        raise ValueError(proc.stderr.decode("utf-8", "replace").strip()[:500] or "window probe failed")
    return json.loads(proc.stdout)


def collect(args: argparse.Namespace, platform: str, reader=observe) -> Path:
    run = args.run.resolve(strict=True)
    session = json.loads((run / "session.json").read_text(encoding="utf-8"))
    candidate = session.get("candidate")
    if (session.get("schema") != 2 or session.get("platform") != platform
            or not isinstance(candidate, str) or not candidate.strip()):
        raise ValueError("use this platform's current schema 2 acceptance session")
    if not 0 < args.pid <= 0x7fffffff:
        raise ValueError("invalid PID")
    image = target(args.app, platform)
    if not args.locale.strip() or any(c in args.locale for c in "\0\r\n"):
        raise ValueError("missing host locale")
    welcome = args.workspace_title is None
    title = WELCOME.get(args.locale) if args.welcome else (args.welcome_title if welcome else args.workspace_title)
    if args.welcome and title is None:
        raise ValueError("use --welcome-title with the approved title for this locale")
    if not title or not title.strip() or any(c in title for c in "\0\r\n"):
        raise ValueError("expected a single nonempty window title")
    if welcome and args.capture:
        raise ValueError("never capture the login window, inspect the title only")
    if not welcome and title.strip() in WELCOME.values():
        raise ValueError("a Welcome title cannot identify the workspace")
    evidence = run / "evidence"
    if evidence.resolve() != evidence or image.parent in run.parents or run == image.parent:
        raise ValueError("use a session evidence directory outside the installation")
    if platform == "macos" and args.app.resolve() in (run, *run.parents):
        raise ValueError("keep session output outside the App")
    evidence.mkdir(exist_ok=True)
    folder = Path(tempfile.mkdtemp(dir=evidence, prefix="workspace-"))
    receipt = folder / "window.json"
    png = folder / "workspace.png"
    record = dict(platform=platform, sessionCandidate=candidate, exactPid=args.pid, executable=str(image),
                  requestedLocale=args.locale, declaredEntry=args.entry,
                  surface="welcome" if welcome else "workspace",
                  authenticationTested=False, normalFirstPaintPass=False,
                  normalLifecycleCredit=False, status="NOT_OBSERVED")
    try:
        # The OS may finish writing before the second identity check. Publish only after it matches.
        with tempfile.TemporaryDirectory(dir=folder) as staging:
            temp = Path(staging) / png.name
            result = reader(platform, dict(pid=args.pid, executable=str(image), title=title,
                                           capture=str(temp) if args.capture else None,
                                           workspace=not welcome))
            window, bounds, start = result["window"], result["bounds"], result["start"]
            if (type(window) is not int or window <= 0 or result["pid"] != args.pid
                    or type(start) is not int or start <= 0
                    or result["matched"] is not True or len(bounds) != 4
                    or not all(type(i) is int for i in bounds) or min(bounds[2:]) <= 0):
                raise ValueError("window identity or geometry did not match")
            record.update(window=window, bounds=bounds, processStart=start)
            if args.capture:
                data = temp.read_bytes()
                if not data.startswith(b"\x89PNG\r\n\x1a\n") or data[12:16] != b"IHDR":
                    raise ValueError("missing window PNG")
                record.update(png=png.name, sha256=hashlib.sha256(data).hexdigest(),
                              capture="CGWindow" if platform == "macos" else "PrintWindow")
                temp.rename(png)
        record["status"] = "CAPTURED_PENDING_REVIEW" if args.capture else "READBACK_PENDING_REVIEW"
    finally:
        with receipt.open("x", encoding="utf-8") as out:
            json.dump(record, out, ensure_ascii=False, indent=2)
        print(receipt)
    return receipt


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--run", required=True, type=Path)
    parser.add_argument("--app", required=True, type=Path)
    parser.add_argument("--pid", required=True, type=int)
    parser.add_argument("--locale", required=True)
    parser.add_argument("--entry", required=True, choices=["normal", "helper"])
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--welcome", action="store_true")
    group.add_argument("--welcome-title", help="exact approved title for this host and locale")
    group.add_argument("--workspace-title", help="exact expected title of the owned test scene")
    parser.add_argument("--capture", action="store_true", help="capture the workspace window only")
    args = parser.parse_args()
    try:
        if sys.platform not in ("darwin", "win32"):
            raise ValueError("run on the target macOS or Windows desktop")
        collect(args, "macos" if sys.platform == "darwin" else "windows")
    except (OSError, KeyError, TypeError, ValueError, subprocess.SubprocessError) as exc:
        print(f"workspace_window: {exc}", file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
