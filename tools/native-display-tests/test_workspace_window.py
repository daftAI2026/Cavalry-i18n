#!/usr/bin/env python3
"""免登录窗口检查的离线回归。
[INPUT]: 技能入口、模拟窗口和两个平台的临时会话。
[OUTPUT]: 核预期来源、进程切换、图像与证据归属，不给真实 GUI 授通过。
[POS]: 标准库维护测试，拒绝访问用户安装。
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
"""
import argparse
import contextlib
import hashlib
import io
import json
from pathlib import Path
import plistlib
import struct
import sys
import tempfile
import unittest
from unittest.mock import Mock
import zlib

SCRIPTS = Path(__file__).resolve().parents[2] / ".agents/skills/cavalry-native-display-check/scripts"
sys.path.insert(0, str(SCRIPTS))
import workspace_window as probe
import workspace_window_win as win

WINDOW = dict(pid=123, window=987, bounds=[-360, 40, 2, 1], start=651, matched=True)
IMAGE = win.png(2, 1, bytes.fromhex("010203ff 040506ff"))


class TestWindow(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name).resolve()
        self.session = self.root / "session"
        self.session.mkdir()
        self.app = self.root / "Owned.app"
        (self.app / "Contents/MacOS").mkdir(parents=True)
        self.mac = self.app / "Contents/MacOS/Cavalry"
        self.mac.write_bytes(b"fixture")
        self.mac.chmod(0o700)
        (self.app / "Contents/Info.plist").write_bytes(plistlib.dumps(
            {"CFBundleExecutable": "CavalryLauncher"}))
        self.exe = self.root / "test install/Cavalry.exe"
        self.exe.parent.mkdir()
        self.exe.write_bytes(b"fixture")
        self.args = argparse.Namespace(app=self.exe, run=self.session, locale="zh-Hans", pid=123,
            welcome=False, welcome_title=None, workspace_title="Test scene ", capture=False, entry="helper")
        self.bind("windows")

    def bind(self, platform):
        self.platform = platform
        self.args.app = self.app if platform == "macos" else self.exe
        (self.session / "session.json").write_text(json.dumps(dict(schema=2, platform=platform,
            candidate="different-version-fixture")), encoding="utf-8")

    def run_probe(self, reader):
        with contextlib.redirect_stdout(io.StringIO()):
            return probe.collect(self.args, self.platform, reader)

    def test_four_languages_and_alternate_version_only_read_title(self):
        self.args.workspace_title = None
        for platform in ("windows", "macos"):
            self.bind(platform)
            for locale, title in [*probe.WELCOME.items(), ("new-locale", "別の起動画面")]:
                with self.subTest(platform=platform, locale=locale):
                    self.args.locale = locale
                    self.args.welcome = locale in probe.WELCOME
                    self.args.welcome_title = None if self.args.welcome else title
                    reader = Mock(return_value=WINDOW)
                    path = self.run_probe(reader)
                    request = reader.call_args.args[1]
                    self.assertEqual(request["title"], title)
                    self.assertFalse(request["workspace"])
                    self.assertIsNone(request["capture"])
                    record = json.loads(path.read_text(encoding="utf-8"))
                    self.assertEqual(record["status"], "READBACK_PENDING_REVIEW")
                    self.assertEqual(record["surface"], "welcome")
                    self.assertNotIn(title, path.read_text(encoding="utf-8"))
                    self.assertFalse(record["authenticationTested"] or record["normalFirstPaintPass"])
                    self.assertEqual(record["executable"], str(self.mac if platform == "macos" else self.exe))

    def test_wrong_platform_pid_locale_and_welcome_image_fail_before_os_access(self):
        for args in [dict(pid=-1), dict(pid=0), dict(locale=""), dict(workspace_title=" "),
                     dict(workspace_title=" 欢迎使用 Cavalry "),
                     dict(workspace_title=None, welcome=True, locale="no-default"),
                     dict(workspace_title=None, welcome=True, capture=True),
                     dict(workspace_title=None, welcome_title="Other welcome", capture=True)]:
            with self.subTest(args=args):
                old = self.args
                self.args = argparse.Namespace(**(vars(old) | args))
                reader = Mock()
                with self.assertRaises(ValueError):
                    self.run_probe(reader)
                reader.assert_not_called()
                self.args = old
        self.platform = "macos"
        with self.assertRaisesRegex(ValueError, "platform"):
            self.run_probe(Mock())
        self.assertFalse((self.session / "evidence").exists())

    def test_unique_capture_and_no_automatic_credit(self):
        def read(platform, request):
            self.assertEqual(request["title"], "Test scene ")
            Path(request["capture"]).write_bytes(IMAGE)
            return WINDOW

        for platform in ("windows", "macos"):
            self.bind(platform)
            self.args.capture = True
            first, second = self.run_probe(read), self.run_probe(read)
            self.assertNotEqual(first, second)
            for path in (first, second):
                record = json.loads(path.read_text(encoding="utf-8"))
                self.assertEqual(record["status"], "CAPTURED_PENDING_REVIEW")
                self.assertEqual(record["sha256"], hashlib.sha256(IMAGE).hexdigest())
                self.assertEqual((path.parent / record["png"]).read_bytes(), IMAGE)
                self.assertFalse(record["normalLifecycleCredit"])
                self.assertEqual(record["sessionCandidate"], "different-version-fixture")
        self.assertFalse((self.session / "attempts.jsonl").exists())

    def test_bad_readback_never_publishes_staged_pixels(self):
        for change in [dict(pid=124), dict(window=0), dict(start=0), dict(matched=False),
                       dict(bounds=[0, 0, 100, 0]), dict(bounds=[1])]:
            def read(platform, request):
                Path(request["capture"]).write_bytes(IMAGE)
                return WINDOW | change
            self.args.capture = True
            with self.assertRaises(ValueError):
                self.run_probe(read)
        self.assertFalse(list(self.session.rglob("*.png")))
        self.assertTrue(all(json.loads(f.read_text(encoding="utf-8"))["status"] == "NOT_OBSERVED"
                            for f in self.session.rglob("window.json")))

    def test_windows_handle_and_pid_reuse_or_bounds_change(self):
        output = self.root / "capture.png"
        request = dict(workspace=True, capture=str(output))
        for change in [dict(window=1), dict(start=652), dict(pid=654), dict(bounds=[0, 0, 1, 1])]:
            with self.assertRaises(ValueError):
                win.collect(request, Mock(side_effect=[WINDOW, WINDOW | change]), lambda _: IMAGE)
            self.assertFalse(output.exists())
        self.assertEqual(win.collect(request, lambda _: WINDOW, lambda _: IMAGE), WINDOW)
        with self.assertRaises(FileExistsError):
            win.collect(request, lambda _: WINDOW, lambda _: IMAGE)

    def test_windows_bgra_conversion_and_dimensions(self):
        self.assertEqual(struct.unpack(">II", IMAGE[16:24]), (2, 1))
        data = IMAGE.index(b"IDAT") + 4
        self.assertEqual(zlib.decompress(IMAGE[data:]), bytes.fromhex("00 030201 060504"))

    @unittest.skipIf(sys.platform == "win32", "macOS bundle links")
    def test_native_symlink_cannot_escape_owned_app(self):
        self.mac.unlink()
        self.exe.chmod(0o700)
        self.mac.symlink_to(self.exe)
        with self.assertRaisesRegex(ValueError, "outside"):
            probe.target(self.app, "macos")


if __name__ == "__main__":
    unittest.main()
