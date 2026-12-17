<!--
[INPUT]: 依赖当前平台整表、获准测试副本、实际启动记录与前台测试窗口。
[OUTPUT]: 说明 macOS 和 Windows 的免登录窗验收、采集脚本、证据判据及回交。
[POS]: 固定显示测试入口。登录、授权、首帧和产品生命周期独立判定。
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
-->
# 免登录窗验收

流程不限制 Cavalry 版本。按本轮宿主版本、架构和语言资源核验预期。改变版本后重新确认窗口归属、辅助入口与实际制品，保持产品原有的版本准入。
只验获准测试副本的固定 UI。不用输入、复制或伪造账号资料，不点登录、激活或许可确认，不改认证状态。
先确认要验的是哪一个窗口。普通入口已显示目标时沿用它，不为补验另起进程。

| 已看到的内容 | 下一步 | 可以记录的范围 |
| --- | --- | --- |
| 欢迎或登录窗 | 确认属于启动登录界面后用 `--welcome`，肉眼核标题与字形 | 初始窗口标题。向导有同文，MessageBar 的 Welcome 日志也另验 |
| 已可见的测试工作区 | 确认是自有空场景或夹具，用 `--workspace-title` 和可选 `--capture` | 该窗口此刻的显示。另做目标菜单、字段、提示等动作 |
| 本轮获准的工作区辅助入口 | 核启动回执和实际载入记录，确认工作区出现后用 `--entry helper` | 只覆盖实际看见的固定 UI。普通启动、首帧、性能、登录和正常退出均另测 |
| 只有登录窗，无可用的获准工作区 | 保留登录窗读回，工作区项记待验。继续可做的项目 | 不把阻塞判作漏译，不尝试旧插件或更改账号状态 |

## 输入和脚本

在仓库根目录执行。沿用[整轮会话](../../../../tools/acceptance/README.md)和[平台动作顺序](../../../../tools/acceptance/DRIVERS.md)。
使用本次启动回执中的 PID 与程序路径，核对本轮候选、语言资源、实际装入的库和语言。不要按进程名挑第一个。
切换语言或退出重开后取新 PID。前台聚焦目标窗，关闭本轮自己打开的菜单，保留需要验收的现场。
从后台驱动发起探针，终端抢到前台时先切回目标窗口。脚本不抢焦点、不关闭弹窗、不发送按键。

共同入口为 [workspace_window.py](../scripts/workspace_window.py)。`--run` 指含 session.json 的本平台目录。
`--locale` 为待验宿主语言。脚本不会切换语言。
`--welcome` 提供 en、zh-Hans、zh-Hant、ja_JP 四种已核标题。其他语言或标题变化时，改用 `--welcome-title` 传入该版本语言源的完整预期值。勿将实际读回值反填为预期。
`--entry` 填本次实际启动方式 normal 或 helper。窗口检查不代替启动、载库或 locale 证明。
欢迎窗与工作区命令按现场二选一。工作区标题取该自有夹具的完整预期标题，包括尾随空格，不用模糊子串。
窗口标题未知时先人工核对自有场景和标题，不输出其他文档或用户数据。

### macOS

使用 Python 3、Xcode 命令行工具和[原生窗口读回](../scripts/workspace_window.swift)。
`CLONE_APP` 为系统应用目录外的自有副本。普通启动用产品入口，受管副本的实际主程序是 Contents/MacOS/Cavalry。
如本轮确有匹配的测试 helper，按 [Mac helper 方法](workspace-helper.md)启动、核同 PID 准入记录并取 exactPid，下面改用 `--entry helper`。
辅助入口只用于固定界面，未证明文件打开、认证状态或正常 Quit。不要因隐藏窗口后仍有认证等待就判定翻译死锁。

```sh
probe=.agents/skills/cavalry-native-display-check/scripts/workspace_window.py
python3 -B "$probe" --run "$SESSION_DIR" --app "$CLONE_APP" --pid "$HOST_PID" \
  --locale zh-Hans --entry normal --welcome
```

```sh
python3 -B "$probe" --run "$SESSION_DIR" --app "$CLONE_APP" --pid "$HOST_PID" \
  --locale zh-Hans --entry normal --workspace-title "$SCENE_TITLE" --capture
```

核进程映像、创建时间、前台归属、CG 窗口号和位置。工作区要求主窗口层。
系统不提供窗口名或拒绝录屏时保留待验，不改成整屏采集。

### Windows x64

使用 64 位 Python 3 和[原生窗口读回](../scripts/workspace_window_win.py)。在独立 Windows 测试用户和自有安装中操作。
`$HostExe` 指向所选安装的 Cavalry.exe，`$HostPid` 取本次启动记录，不使用 PowerShell 的自动变量 `$PID`。
等 Switcher 显示操作完成，再核安装目录、QPA 代理、原厂备份、翻译 DLL、语言包及真实映射。
历史 Qt 测试 profile 只能说明对应测试进程的隔离方式，不能推定当前用户配置已隔离。
仓库旧的 `cavalryi18n_acceptance` 有独立的宿主和 Qt 约束，不作为通用工作区启动器。
本技能的 Windows 脚本只读窗口。如已有匹配且获准的测试入口，保留其单独证据并填 helper。
以下命令适用于已经存在的前台窗口，无须安装测试插件。

```powershell
$Probe = '.agents/skills/cavalry-native-display-check/scripts/workspace_window.py'
python -B $Probe --run $SessionDir --app $HostExe --pid $HostPid --locale zh-Hans --entry normal --welcome
```

```powershell
python -B $Probe --run $SessionDir --app $HostExe --pid $HostPid --locale zh-Hans --entry normal --workspace-title $SceneTitle --capture
```

核进程映像、创建时间、前台 HWND 和可见、启用、非最小化状态。工作区要求无 owner 的主窗。
PrintWindow 请求窗口自行绘制，可能返回黑图、旧帧或缺少 GPU 画布。对照实际屏幕，缺失时保留原图并人工补单窗证据。
不以该图判普通首帧或用户实际看见的覆盖关系。

## 留证和回交

每次采集在本轮 evidence 下独立建目录，输出 window.json。欢迎窗只匹配语言源 `signIn.window.title` 的完整值，不抓登录图或输入内容。
`READBACK_PENDING_REVIEW` 仅为窗口读回，`CAPTURED_PENDING_REVIEW` 另存 workspace.png 与摘要。
进程、窗口、标题或几何在采集前后不符时本次失败，临时图不发布。sessionCandidate 仅标注初始会话，复验时另记实际候选。
人工按[证据规则](evidence.md#结果记账)审原图及消费后态，给原表实际细项附证据，脚本不签 PASS。
例如可记录「简体，获准辅助入口。已核实对应 PID 的工作区和复制器体素提示全文。认证、普通首帧和正常退出未验」。
只有欢迎标题时可记录「欢迎窗标题已读回，未见主工作区，工作区相关项待验」。

采集结束只退出本批测试 PID。先确认写者退出，再分别核对偏好、布局、恢复记录和原安装选择。
macOS 沿用[配置回交与恢复归属](workspace-helper.md#配置回交)。Windows 进入本轮既定的产品恢复事务，核原厂 QPA 与自有资源终态。
不清理归属不明的恢复目录，不复制别人的 profile，不把个人回执、截图、helper 二进制或绑定路径提交到仓库。
