# 项目级 Agent 技能/
> L2 | 父级: ../CLAUDE.md

成员清单
baoyu-translate/: 上游三模式翻译技能，固定来源版本并按 Cavalry UI 资源边界接入；现有偏好独立保存在 .baoyu-skills。
cavalry-native-display-check/: 跨版本 macOS 与 Windows 免登录窗验收及 macOS 显示验收；路由统一SOP，复用成功驱动，隔离Switcher状态并在发布前回交测试环境。

依赖边界:
技能与语义配置只被 Agent 使用；不得成为产品构建、运行时或实机验收的替身。

[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
