// [INPUT]: workspace_window.py 提供的测试进程身份、精确标题及可选单窗图路径。
// [OUTPUT]: 已核前台进程的 CGWindowID 和位置，不返回真实标题或其他窗口。
// [POS]: 仅供本机工作区验收。复用 exact PID 的原生 CG 窗口采集。
// [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
import AppKit

struct Request: Decodable {
    let pid: Int32
    let executable, title: String
    let capture: String?
    let workspace: Bool
}
struct Window: Equatable, Encodable {
    let pid: Int32
    let window: Int
    let bounds: [Int]
    let start: UInt64
    let matched = true
}
func fail(_ message: String) -> Never {
    FileHandle.standardError.write(Data((message + "\n").utf8))
    exit(2)
}

func observe(_ request: Request) -> Window {
    let pid = request.pid
    var buf = [CChar](repeating: 0, count: 4096)
    // NSRunningApplication.launchDate can be nil for directly launched test hosts.
    var process = proc_bsdinfo()
    let size = Int32(MemoryLayout<proc_bsdinfo>.size)
    guard proc_pidpath(pid, &buf, 4096) > 0, String(cString: buf) == request.executable,
          proc_pidinfo(pid, PROC_PIDTBSDINFO, 0, &process, size) == size,
          let app = NSRunningApplication(processIdentifier: pid),
          app.isActive, NSWorkspace.shared.frontmostApplication?.processIdentifier == pid
    else { fail("owned executable/PID is not frontmost") }
    guard let windows = CGWindowListCopyWindowInfo(.optionOnScreenOnly, 0) as? [[String: Any]],
          let front = windows.first(where: {
              $0["kCGWindowOwnerPID"] as? Int32 == pid && ($0["kCGWindowAlpha"] as? Double ?? 0) > 0
          }), let wid = front["kCGWindowNumber"] as? Int,
          let layer = front["kCGWindowLayer"] as? Int, !request.workspace || layer == 0,
          let rect = front["kCGWindowBounds"] as? [String: Double],
          let title = front["kCGWindowName"] as? String, title == request.title
    else { fail("front window or title did not match; check the visible window and Screen Recording access") }
    let bounds = ["X", "Y", "Width", "Height"].compactMap { rect[$0].map { Int($0) } }
    guard bounds.count == 4, bounds[2] > 0, bounds[3] > 0 else { fail("invalid bounds") }
    return Window(pid: pid, window: wid, bounds: bounds,
                  start: process.pbi_start_tvsec * 1_000_000 + process.pbi_start_tvusec)
}

do {
    let data = FileHandle.standardInput.readDataToEndOfFile()
    let request = try JSONDecoder().decode(Request.self, from: data)
    let before = observe(request)
    if let path = request.capture {
        guard request.workspace, !FileManager.default.fileExists(atPath: path) else { fail("invalid capture target") }
        let capture = Process()
        capture.executableURL = URL(fileURLWithPath: "/usr/sbin/screencapture")
        capture.arguments = ["-x", "-o", "-l", String(before.window), path]
        try capture.run()
        capture.waitUntilExit()
        guard capture.terminationStatus == 0 else { fail("window capture failed") }
    }
    guard observe(request) == before else { fail("process or window changed during observation") }
    FileHandle.standardOutput.write(try JSONEncoder().encode(before))
} catch { fail("workspace observation failed") }
