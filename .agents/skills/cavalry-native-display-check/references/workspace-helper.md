<!--
[INPUT]: 依赖获准owned副本、已批准helper、exact PID回执和配置前像。
[OUTPUT]: 提供免登录启动、精确清理、配置回交与恢复归属方法。
[POS]: 固定UI测试入口辅助；不修改认证或字体。
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
-->
# macOS 工作区 helper

双平台免登录入口、标准用语和单窗采集见[窗口验收](workspace-window.md)。
本页只处理已有且获准的 macOS 测试 helper。仓库提供启动器，未分发绑定特定安装的 helper 二进制。

## 选择入口

正常App获准且可用时，按[场景方法](test-fixtures.md)打开副本。
免登录固定UI测试复用获准helper，不把登录另设为前置门。
helper只隐藏匹配Welcome并显示MainDock，不登录、不改凭据、不缩窗。
它不打开场景、Editor或帮助，不执行脚本，也不刷新字体。
show/raise/activateWindow不证明macOS前台、活动窗或输入焦点。
需要helper时先准备进程，再绑定CUA。
cua.getApp可自动普通启动；这种启动不携带外部helper或候选。

## 制品匹配与有限等待

获批helper绑定精确主程序、helper、三个Qt框架路径及activation。
activation是helper的公开测试标记，不是账号或密钥。
启动器把标记写入回执；不要传入秘密值。
子进程继承调用者环境；启动器不记录环境内容。
目标 Qt 取当前宿主实际版本。核架构、Qt 路径与制品绑定，输入变化后重新核验。
启动核activation和上述映像；每100毫秒等目标窗，最多100次。
它没有运行期无限轮询，不因此增加产品定时器。
同PID的HELPER_ADMITTED、QT_PROVENANCE_OK及WORKSPACE_EXPOSED才证明辅助动作。
Popen或回执只证明进程请求；显示项按[结果记账](evidence.md#结果记账)另判。

## 启动与清理

```sh
python3 "$SKILL/scripts/workspace_probe.py" launch \
  --app "$CLONE_APP" \
  --helper "$APPROVED_HELPER" \
  --activation "$TEST_ACTIVATION" \
  --out "$SESSION_DIR/workspace-launch.json" \
  --injector "$DEPLOYED_INJECTOR"
```

从启动回执取 exactPid，核准入日志，按[窗口验收](workspace-window.md#macos)采集工作区。
检查结束后优先正常退出。仅需受控收尾时单独运行以下命令。

```sh
python3 "$SKILL/scripts/workspace_probe.py" cleanup \
  --app "$CLONE_APP" \
  --receipt "$SESSION_DIR/workspace-launch.json" \
  --out "$SESSION_DIR/workspace-cleanup.json"
```

`DEPLOYED_INJECTOR` 取本次受管副本安装回执中的实际库路径，勿按旧版目录猜测。
injector须已部署在该副本内；省略整个 `--injector` 参数时只加载helper。
外部候选需复用已批准的匹配启动器，不扩大本脚本边界。
脚本从Info.plist取CFBundleExecutable；CavalryLauncher映射到同目录Cavalry。
缺原生主程序即拒绝，不退回wrapper。
直接执行主程序，按injector:helper设DYLD；含冒号库路径拒绝。
不走open --env；丢弃厂商stdout/stderr，不读登录、Keychain或profile。
启动前只做一次同路径进程快照，不冒称OS launch lock。
回执存本机路径和PID；不扫描App或持续验哈希，不覆盖已有回执。
旧获批启动器可继续用，不强制迁移。
cleanup只核回执exact PID仍映射同一主程序后发SIGTERM。
PID消失或映像不匹配时不发信号，不找其他Cavalry进程。
它不等退出、不杀进程树；SIGTERM不算正常生命周期通过。

## 配置回交

本批会改变布局时，启动前另存`~/Library/Preferences/Cavalry/workspace.json`原字节与mode。
`preferences.json`快照不能替代布局快照。
恢复函数必须显式接收目标路径，不默认写真实HOME。
离线夹具只传临时路径，并断言真实配置没有写入。
写者全部退场后，按本轮前像恢复；受污染后的快照不是原像。

## 恢复弹窗归属

只读候选恢复目录session.json及其测试PID存活状态。
仅当PID已退出且PID和scene均属本轮时，移存该测试恢复目录。
保留session.json和来源回执，不批量清Recovery。
归属不明或进程仍运行时，不点Discard，不移存或删除。
事件、启动/清理回执和恢复前像留私人会话。
