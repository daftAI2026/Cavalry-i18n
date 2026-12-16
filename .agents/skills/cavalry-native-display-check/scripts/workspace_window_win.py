#!/usr/bin/env python3
"""Windows x64 原生窗口读回，使用标准库。
[INPUT]: workspace_window.py 通过 stdin 传入获准副本、PID 与预期标题。
[OUTPUT]: HWND、位置、进程创建时间及可选 PrintWindow 工作区 PNG。
[POS]: 独立子进程，超时由调用方处理。无输入事件或登录操作。
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
"""
import ctypes as c
from ctypes import wintypes as w
import json
from pathlib import Path
import struct
import sys
import zlib


def native(lib, name, result, *args):
    fn = getattr(lib, name)
    fn.restype, fn.argtypes = result, args
    return fn


def require(value):
    if not value:
        raise ValueError("Windows process, foreground window or capture check failed")
    return value


def observe(request):
    user, kernel = c.WinDLL("user32"), c.WinDLL("kernel32")
    hwnd = require(native(user, "GetForegroundWindow", w.HWND)())
    pid = w.DWORD()
    require(native(user, "GetWindowThreadProcessId", w.DWORD, w.HWND, c.POINTER(w.DWORD))(hwnd, c.byref(pid)))
    require(pid.value == request["pid"])
    handle = require(native(kernel, "OpenProcess", w.HANDLE, w.DWORD, w.BOOL, w.DWORD)(0x1000, False, pid))
    try:
        path = c.create_unicode_buffer(32768)
        length = w.DWORD(len(path))
        query = native(kernel, "QueryFullProcessImageNameW", w.BOOL, w.HANDLE, w.DWORD, w.LPWSTR, c.POINTER(w.DWORD))
        require(query(handle, 0, path, c.byref(length)))
        require(Path(path.value).resolve(strict=True) == Path(request["executable"]))
        times = [w.FILETIME() for _ in range(4)]
        get_times = native(kernel, "GetProcessTimes", w.BOOL, w.HANDLE, *([c.POINTER(w.FILETIME)] * 4))
        require(get_times(handle, *(c.byref(t) for t in times)))
    finally:
        native(kernel, "CloseHandle", w.BOOL, w.HANDLE)(handle)
    require(native(user, "IsWindowVisible", w.BOOL, w.HWND)(hwnd))
    require(native(user, "IsWindowEnabled", w.BOOL, w.HWND)(hwnd))
    require(not native(user, "IsIconic", w.BOOL, w.HWND)(hwnd))
    if request["workspace"]:
        require(not native(user, "GetWindow", w.HWND, w.HWND, w.UINT)(hwnd, 4))  # GW_OWNER
    title = c.create_unicode_buffer(32768)
    require(native(user, "GetWindowTextW", c.c_int, w.HWND, w.LPWSTR, c.c_int)(hwnd, title, len(title)))
    require(title.value == request["title"])
    rect = w.RECT()
    require(native(user, "GetWindowRect", w.BOOL, w.HWND, c.POINTER(w.RECT))(hwnd, c.byref(rect)))
    bounds = [rect.left, rect.top, rect.right - rect.left, rect.bottom - rect.top]
    require(min(bounds[2:]) > 0)
    return dict(pid=pid.value, start=(times[0].dwHighDateTime << 32) | times[0].dwLowDateTime,
                window=hwnd, bounds=bounds, matched=True)


def png(width, height, bgra):
    def chunk(kind, data):
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))

    rgb = bytearray(width * height * 3)
    for channel in range(3):
        rgb[channel::3] = bgra[2-channel::4]
    stride = width * 3
    scanlines = b"".join(b"\0" + rgb[i:i+stride] for i in range(0, len(rgb), stride))
    header = struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0)
    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header)
            + chunk(b"IDAT", zlib.compress(scanlines, 3)) + chunk(b"IEND", b""))


def render(window):
    user, gdi = c.WinDLL("user32"), c.WinDLL("gdi32")
    width, height = window["bounds"][2:]
    size = width * height * 4
    require(0 < size <= 128 * 1024 * 1024)
    # Negative biHeight selects a top-down 32-bit DIB. No screen or desktop DC is copied.
    info = c.create_string_buffer(struct.pack("<IiiHHIIiiII", 40, width, -height, 1, 32, 0, size, 0, 0, 0, 0))
    pixels = c.c_void_p()
    dc = require(native(gdi, "CreateCompatibleDC", w.HDC, w.HDC)(None))
    bitmap = old = None
    select = native(gdi, "SelectObject", w.HGDIOBJ, w.HDC, w.HGDIOBJ)
    try:
        create = native(gdi, "CreateDIBSection", w.HBITMAP, w.HDC, c.c_void_p, w.UINT,
                        c.POINTER(c.c_void_p), w.HANDLE, w.DWORD)
        bitmap = require(create(dc, info, 0, c.byref(pixels), None, 0))
        old = require(select(dc, bitmap))
        require(native(user, "PrintWindow", w.BOOL, w.HWND, w.HDC, w.UINT)(window["window"], dc, 2))
        require(native(gdi, "GdiFlush", w.BOOL)())
        data = c.string_at(require(pixels.value), size)
        require(data != data[:4] * (size // 4))
        return png(width, height, data)
    finally:
        if old:
            select(dc, old)
        if bitmap:
            native(gdi, "DeleteObject", w.BOOL, w.HGDIOBJ)(bitmap)
        native(gdi, "DeleteDC", w.BOOL, w.HDC)(dc)


def collect(request, inspect=observe, capture=render):
    before = inspect(request)
    if request["capture"]:
        require(request["workspace"])
        image = capture(before)
    require(before == inspect(request))
    if request["capture"]:
        with Path(request["capture"]).open("xb") as out:
            out.write(image)
    return before


if __name__ == "__main__":
    try:
        require(sys.platform == "win32" and c.sizeof(c.c_void_p) == 8)
        c.WinDLL("user32").SetProcessDPIAware()
        print(json.dumps(collect(json.load(sys.stdin))))
    except (OSError, ValueError, KeyError) as exc:
        sys.exit(str(exc))
