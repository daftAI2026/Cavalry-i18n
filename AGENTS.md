# CAVALRY-I18N KNOWLEDGE BASE

Last verified: 2026-12-16 | Current target: Cavalry 2.8.2 macOS arm64/x86_64 + Windows x64 | Intel ABI/build/package verified; live acceptance tracked separately | Qt: 6.9.2

## OVERVIEW

Cavalry-i18n is a macOS and Windows x64 Tauri desktop language switcher. The current macOS arm64/x86_64 and Windows x64 production inputs target Cavalry 2.8.2; Intel ABI, native build and packaged-app checks are verified independently. Windows reuses the 2.8.1 implementation and the accepted 2.8.0 transaction with independently verified 2.8.2 PE identities and callers. Keep build and contract results separate from live UI acceptance. The 2.8.1 and 2.8.0 releases remain available. Production installs approved native language packs into the user profile and an architecture-matched runtime. The JSON/TS paths below describe retained legacy tooling; macOS installs a DYLD runtime translator, patches Keychain query behavior, re-signs the local `Cavalry.app`, and clears quarantine; Windows installs a hash-locked Qt QPA delegate plus the existing generic translator, retaining the exact vendor `qwindows.dll` for explicit English restoration. It relaunches Cavalry in English, Simplified Chinese, Traditional Chinese, or Japanese.

Stack: vanilla HTML/CSS/JS renderer + Tauri 2 Rust backend + Objective-C++ Qt injector + Node/Python/Bash gate tooling. This is not a generic i18n repo; it is a local app-bundle patcher with runtime UI translation gates.

## STRUCTURE

```text
Cavalry-i18n/
├── renderer/                     # Tauri WebView UI; see renderer/CLAUDE.md
├── src-tauri/                    # Tauri v2 shell, Rust commands, tests, packaging config
│   ├── src/                      # Command layer, bundle patching, privilege boundary
│   ├── nsis-languages/           # Four complete Tauri NSIS message tables with Switcher-scoped app-data copy
│   └── tests/                    # Rust contract tests for command/config/runtime behavior
├── injector/                     # macOS injector + Windows generic translator/QPA delegate + shared generated table
├── languages/                    # Runtime JSON language packs: en, zh-Hans, zh-Hant, ja_JP
├── tools/                        # Build, extraction, translation, packaging, and tracked macOS/Windows gate producers
├── docs/                         # Public translation rules, repeatable maintenance SOPs, images, badge data
├── output/                       # Stable derived-artifact rules only; live evidence stays session-scoped
├── desktop-patcher/              # Legacy injector artifact mirror; not current mainline
├── .github/workflows/            # CI/CD, manual installers plus signed three-platform updater release closure
├── LOCAL_BUILD_SOP.md            # Local Tauri packaging contract
├── release.config.json           # Tag/title/manual assets plus updater manifest/archive naming truth
└── CLAUDE.md                     # L1 architecture map; update when this map changes
```

## WHERE TO LOOK

| Task | Location | Notes |
| --- | --- | --- |
| Project map | `CLAUDE.md` + module `CLAUDE.md` | Read before touching a directory. L2/L3 docs are part of the contract. |
| Renderer UI | `renderer/index.html`, `renderer/ui-text.js`, `renderer/app.js`, `renderer/styles.css`, `renderer/window-controls.*` | Static DOM ids, platform typography, custom semantic select, badges/update/modal/Alert；macOS keeps native traffic lights, Windows draws only right-side native-semantic caption controls while DWM owns the frame. |
| Tauri bridge | `renderer/tauri-bridge.js`, `src-tauri/src/bridge.rs` | `window.cavalryI18n` is the only renderer API. Business payloads are camelCase only; updater consumes Rust-held checked state, while Windows caption methods target only the fixed `main` window. |
| IPC commands | `src-tauri/src/commands.rs` | Exactly 9 commands: status, browse, extract English, apply, open Privacy, open fixed project link, restart, check update, install update. |
| JSON asset mapping | `src-tauri/src/patch.rs` | `CORE_MAP`, keyed overlay, packaged-English content proof, snapshot completeness/provenance. |
| System boundary | `src-tauri/src/privilege.rs`, `src-tauri/src/privilege/windows/language_transaction/` | Copy, same-EXE Program Files transaction, legacy admin fallback, re-signing, quarantine, Privacy & Security, fixed project links, restart commands. |
| Keychain patch | `src-tauri/src/keychain_patch.rs` | Mach-O/fat slice parser and NOP patcher for Keychain query attributes. |
| macOS runtime files | `src-tauri/src/mac_runtime.rs` | Launcher wrapper, Info.plist rewrite, language marker, injector copy pairs. |
| macOS recovery | `src-tauri/src/mac_official.rs`, `src-tauri/src/commands/apply.rs`, `src-tauri/src/platform_runtime.rs` | Full official vendor baseline is the capability gate for managed upgrade/restore; old wrapper/injector are safe replacement slots, while JSON-only legacy installs require reinstall. |
| Windows runtime files | `src-tauri/src/windows_install.rs`, `windows_runtime.rs`, `windows_qpa.rs`, `windows_qpa/` | Discover arbitrary install roots, deploy the generic translator, and own the durable/atomic QPA activation and explicit restoration state machine. |
| Windows uninstall | `src-tauri/nsis-hooks.nsh`, `src-tauri/nsis-languages/`, `src-tauri/src/uninstall_restore.rs` | Keep translation by default, offer explicit transactional English restore, and keep translation/app-data choices on their owning wizard pages; app-data deletion is Switcher-only. |
| Windows runtime | `src-tauri/src/windows_install.rs`, `windows_runtime.rs`, `windows_qpa.rs`, `injector/windows/` | Current code is the public architecture truth; internal handoffs are not build inputs. |
| Runtime injectors | `injector/CavalryTranslatorInjector.mm`, `injector/windows/` | macOS first-paint translator; Windows Qt generic translator plus a tiny vendor-QPA delegate with display whitelist and precise ExtensionLayer IAT boundary. |
| Embedded compiled translations | `tools/zh-Hans.ts`, `tools/zh-Hant.ts`, `tools/ja_JP.ts` | Qt Linguist XML sources for compiled/runtime UI strings. |
| Generated injector table | `injector/generated_translations.inc` | Generated by `tools/generate_embedded_translations.js`; never edit by hand. |
| Display-only model names | `tools/model_display_translations.json` | UI display translations for model names; do not write these into model identity data. |
| JSON language packs | `languages/en`, `languages/zh-Hans`, `languages/zh-Hant`, `languages/ja_JP` | `en` is baseline. Target languages must stay structurally isomorphic. |
| Translation policy | `docs/translation-guidelines.md`, `docs/cavalry-glossary.md`, `tools/translation-whitelist.json` | Field-level translate/no-translate boundaries and terminology. |
| Full UI gate | `tools/run_live_full_ui_matrix.js`, `tools/check_full_ui_coverage.js`, `docs/runtime-ui-live-capture-workflow.md` | Tracked producers and the public capture SOP define the executable gate; CI does not create live Cavalry evidence. |
| macOS scoped acceptance | `tools/macos-acceptance/` | Tracked producer for the 21-run/48-point matrix; generated tools and live evidence remain session-scoped. |
| Runtime capture | `docs/runtime-ui-live-capture-workflow.md`, `tools/capture_accessibility_inventory.js`, `tools/merge_runtime_inventory.js` | Session-scoped provenance is mandatory. |
| Release protocol | `release-2.8.config.json`, `tools/release_metadata.js`, `tools/create_updater_manifest.js`, `tools/release_publish.js`, `.github/workflows/build.yml` | `cavalry-2.8.2-pN` is the current target profile; package SemVer drives the shared three-platform `latest.json`. The tag workflow still requires the full platform closure, so the 2.8.2 profile alone does not establish Windows readiness or a published release. |
| Local build | `LOCAL_BUILD_SOP.md`, `src-tauri/tauri.*.conf.json`, `tools/cavalry_qt_target.json` | Tauri-only package path, per-platform Qt build, DMG/NSIS validation. |

## CONVENTIONS

### Agent startup

- Start with `git status --short --branch`, `CLAUDE.md`, and the nearest module `CLAUDE.md`.
- For a business file, verify the L3 header contract before editing. If missing, add it first.
- Do not create a branch, commit, or push unless the user asks. This repo owner often expects direct `main` work.
- New root or module files require the matching `CLAUDE.md` map update in the same change.
- Communicate in Chinese, start user-facing replies with `哥`, and report evidence before claiming completion.
- **成功基线与构建来源**：版本适配必须从对应平台最近已验收的成功基线增量推进。先查历史经验、源码和验收脚本，复用已有实现，仅针对新版差异增补或修正，保留已有功能和性能。每次构建前核对源码目录、分支与提交、目标宿主版本与架构，以及 runtime、语言包的来源，禁止混用旧候选或临时副本；有用经验先归档，会混淆来源的过期构建、缓存和测试输出及时清理。每轮验收按改动影响范围覆盖已有功能和新增项，复用成功脚本及同口径性能基准；旧版本证据不能直接记为新版通过。

### Current 2.8 migration scope

- 2.7 p12 is the final 2.7 release. Do not develop, update, or rerun acceptance for 2.7. Historical downloads remain available.
- Current macOS arm64 packaging targets Cavalry 2.8.2 with the existing `production-2.8` mode, complete native resources, and the verified arm64 runtime. Intel 2.8.2 has its own verified ABI profile, native build and packaged-app checks; physical Intel UI acceptance remains separate. Do not use the historical Qt 6.6.3 injector build as a prerequisite.
- Windows production inputs and its native runtime target 2.8.2 with Qt6.9.2 x64. Reuse the accepted 2.8.0 transaction, native producers and shared display policies; verify all changed Windows PE callers independently. A successful build does not replace live regression of existing surfaces and dependency-graph names.
- Use one `latest.json` updater feed for all Switcher versions; incompatible hosts use the existing version notice and p12 download link. Keep historical p12 assets unchanged. Intel and Windows require separate 2.8.2 acceptance evidence. Verify the Intel ABI and build independently.

- 2.8 migration targets one selected Cavalry 2.8 installation. Do not require a 2.7.2 installer, old-version coexistence, or two-installation acceptance. These are not release gates and no cross-version support is promised.
- Keep existing target-version admission and owned-file restoration. The shared updater feed does not authorize applying a patch to an incompatible host; keep the existing version admission and p12 link.

### Renderer

- 组件统一使用固定 UI SDK 的默认 Web Components，映射见 `tools/ui_sdk_components.json`。修改前阅读 SDK 自带 llms/组件文档；定制组件另读 Core/rendering 文档，只用公开 API。`build:ui-sdk` 生成离线包，`check:ui-sdk` 核对；不手改生成包或 SDK 内部状态。
- 遵循维护者 2026-11-16 裁决：组件交互与状态机以 SDK 官方默认约定为准，不再用 Core 扩展复刻旧控件；颜色、排版、400×504 默认窗口及业务/权限边界继续回归。使用公开 action/waitUntil 接异步业务，不自写焦点、搜索、队列或弹层逻辑。`tools/ui-parity/README.md` 区分当前 SDK 验收与历史 main 像素对照。

- Select验收必须包含初始空值的pointerdown/up和已选后重开；收起状态像素一致不能替代展开首帧。展示/位置使用SDK公开配置，点击时机与拖动由SDK拥有。
- `app.js` must not know Tauri internals. It talks only to `window.cavalryI18n`.
- `tauri-bridge.js` normalizes camelCase payloads only. Do not reintroduce snake_case fallbacks or debug fields.
- `window-controls.js` is the only platform-window consumer. Keep it limited to the fixed `main` label and the explicit minimize/toggle-maximize/is-maximized/close surface.
- `index.html` ids are test anchors. Rename only with `tools/check_renderer_contract.js` and bridge/runtime tests updated.
- Stable renderer shell copy is localized in `ui-text.js`; translated Cavalry runtime UI belongs to `languages/` and `tools/*.ts`, not renderer shell copy.

### Tauri backend

- `commands.rs` is the renderer-facing API layer. Keep command count and JSON shape stable unless renderer and contract tests change together.
- `privilege.rs` is the only system-command boundary. Keep shell/admin/Finder fallback behavior there.
- `detect.rs`, `install.rs`, `patch.rs`, `mac_runtime.rs`, `windows_runtime.rs`, `keychain_patch.rs`, and `state.rs` should stay mostly pure data/filesystem logic.
- State may be redirected with `CAVALRY_I18N_STATE_DIR`; tests depend on this separation.
- `Status.version` is display-only. English snapshot invalidation uses the immutable bundle revision plus `EnglishSnapshotProvenance`; ordinary state sync must never manufacture snapshot provenance.
- English may be captured only after every `CORE_MAP` file passes packaged-English overlay equality. Windows additionally requires `Stock`, or `Recover` with a valid manifest phase, plus the exact vendor `qwindows.dll`; a known non-English marker, valid recovery state, or generic residue then converges through the normal `en` transaction, while a clean missing marker stays markerless. Active, drifted, invalid, or unreadable evidence fails closed.
- macOS managed upgrade/restore requires a complete, verifiable official vendor baseline bound to the selected installation and current language marker. JSON-only legacy state cannot establish runtime ownership and returns the stable reinstall-required outcome; with a valid baseline, wrapper/injector are replaced as safe slots rather than authenticated against historical release hashes.
- Language writes bracket assets/runtime with a `pending` marker and force the final language marker last, so an interrupted transaction cannot masquerade as clean English.

### Translation surfaces

- There are two real surfaces: JSON-backed assets and compiled/runtime Qt UI text.
- `languages/en` is the JSON baseline. Target language directories must match structure and preserve non-translatable identity fields.
- `niceName`, API/type/id fields, and Time Editor model-backed values stay English when they are model identity, even if display-layer UI translates them elsewhere.
- `tools/*.ts` handles compiled/runtime display text. `tools/model_display_translations.json` is display-only and must not rewrite JSON model data.
- Allowlist or whitelist changes require evidence. Do not use them to hide untranslated or fabricated output.

### Injector and Qt

- Current macOS arm64/x86_64 and Windows x64 native production target Cavalry 2.8.2 with Qt 6.9.2; Intel ABI/build/package checks are verified; live UI acceptance remains separate. Retained 2.7.2 injector paths use Qt 6.6.3. Do not add Qt API symbols without ABI verification; Windows plugin deployment must not carry a second Qt runtime.
- `QMenu::aboutToShow`, `ActionAdded`, and `Show` are first-paint translation paths. Avoid delayed menu fixes that visibly flash English.
- `QLineEdit` display translation must not mutate model identity. Time Editor item views and `QAbstractItemView` model roles preserve English where required.
- `QTextEdit` MessageBar handling is append-time only. Do not scan full QTextEdit documents during Paint/Show or inventory.
- ExtensionLayer 只翻译经二进制调用点与真实界面共同证明的固定自绘 UI 提示；精确白名单之外的画布、模型及用户文本保持原文，禁止扩大为全局 `QPainter::drawText` 拦截。

- Native 字体迁移先冻结成功源码与制品，逐段复用已验链路；不得用“逻辑等价”替换未复验接线。新制品必须回归简体、繁体、日文的 Time Editor 列表名/时间条名（含测量与绘制）、Viewport 名称/质量文字和固定工具提示，再替换成功制品。编译、静态 ABI 检查或单位置显示不抵扣这项实屏回归；失败候选不得继承旧制品的 PASS。
- Native 字体验收分开记录稳定显示与启动首帧。交付要求注入后首次可见文字即正确；方框后刷新可读不算首帧通过。必须区分未注入官方 App 与 owned 测试副本的 exact PID。禁止用定时重刷、开窗后补写或测试 helper 掩盖首帧失败。

### Build and release

- During Windows live acceptance, wait for the renderer's completed operation outcome before hashing or enumerating the installation root. A read-only DLL observer can hold a non-delete-sharing handle and block `ReplaceFileW`; keep verification outside the transaction's mutation window.
- Tauri is the only active desktop shell. Do not restore old Electron/fallback packaging paths.
- PR/main CI classifies changed paths through `tools/classify_ci_changes.js`: documentation keeps a lightweight check, contract-only changes stay on Ubuntu, dependency/platform changes select their owning gates, unknown source paths fail closed to both native gates, and stable `ci_gate` aggregates every selected/skipped result for branch protection. Never add workflow-level `paths-ignore`; release tags and manual packaging always run the full closure.
- Internal app version is SemVer in `CHANGELOG.md`, `package.json`, `src-tauri/Cargo.toml`, and `src-tauri/tauri.conf.json`; sync with `npm run sync:version`.
- Current release metadata uses `cavalry-2.8.2-pN` from `release-2.8.config.json`. Keep historical 2.7 p12, 2.8.0 and 2.8.1 assets unchanged. Switcher versions share `latest.json`.
- Current macOS arm64/x86_64 and Windows x64 production inputs use 2.8.2 with Qt 6.9.2. Intel ABI/build/package checks are verified; live UI acceptance remains separate. Windows live acceptance, installer validation and the complete release closure each require their own evidence before a cross-platform 2.8.2 release.

## ANTI-PATTERNS

| Pattern | Why | Instead |
| --- | --- | --- |
| Treating CI green as full UI pass | CI records `NOT-RUN-NO-LIVE-CAVALRY`; it cannot run Cavalry live capture | Run the local session-scoped full UI gate when the change risk requires it |
| Editing `generated_translations.inc` by hand | It is a generated C++ projection | Edit `tools/*.ts` or `model_display_translations.json`, then regenerate |
| Weak runtime inventory from cache root | Gate inputs must be session-scoped with provenance | Use `$SESSION_DIR/runtime/*` and `verify_gate_inputs.js` |
| Changing allowlists to pass coverage | Hides real translation debt | Fix source translations or add evidenced quarantine |
| Translating model `niceName` in JSON | Breaks Time Editor/model identity and may render CJK boxes | Keep model identity English; translate display layer |
| Adding raw Tauri invoke calls in `app.js` | Breaks renderer/bridge boundary | Extend `window.cavalryI18n` and tests together |
| Restoring old shell/build paths | Tauri-only path is the release contract | Use `LOCAL_BUILD_SOP.md` |
| Handwriting release title or DMG name | Drifts from tag protocol | Use `tools/release_metadata.js` |
| Editing real `/Applications/Cavalry.app` in tests | Tests must not mutate user apps by accident | Use fixtures or explicit manual smoke |
| Assuming `output/` is source truth | It is derived audit/draft material | Promote validated data into `languages/` |

## COMMANDS

```bash
# Setup
npm install

# Fast metadata and syntax checks
npm run check:version
npm run check:release
npm run check:app
npm run test:contracts

# Rust contracts
npm run check:tauri
npm run test:tauri

# Injector and Qt SDK
npm run prepare:qt-sdk
npm run prepare:qt-sdk:windows
npm run build:injector

# macOS scoped acceptance: CI-safe contract + vendor-free compile; live requires explicit disposable inputs
npm run test:acceptance:macos:contracts
npm run test:acceptance:macos:compile -- --qt-prefix "$CAVALRY_QT_PREFIX" --out "$BUILD_OUT"
npm run build:acceptance:macos -- --clone "$CLONE_APP" --qt-prefix "$CAVALRY_QT_PREFIX" --out "$BUILD_OUT"
npm run test:acceptance:macos:live -- --repo "$PWD" --clone "$CLONE_APP" --expected-executable-sha256 "$EXPECTED_EXECUTABLE_SHA256" --qt-prefix "$CAVALRY_QT_PREFIX" --session-dir "$SESSION_DIR"

# Local Tauri build / package
npm run tauri:dev
npm run tauri:build
npm run build:tauri
npm run build:tauri:windows
npm run test:tauri:packaged
npm run test:tauri:dmg-layout
npm run test:tauri:ui

# Full UI live gate, requires real Cavalry.app
npm run extract:compiled-ui
node tools/run_live_full_ui_matrix.js --app /Applications/Cavalry.app
# Reuse the session UUID printed by run_live_full_ui_matrix.js
SESSION_DIR="$HOME/Library/Caches/Cavalry-i18n/sessions/<session-uuid>" npm run check:full-ui
```

The following manual smoke command is historical. Use the 2.8.2 production checks in `LOCAL_BUILD_SOP.md` for the current target.

```bash
CAVALRY_I18N_MACOS_SMOKE_APP="/Volumes/Cavalry/Cavalry.app" \
npm run test:tauri:manual-smoke
```

Use a read-only official Cavalry 2.8.2 source and an isolated copy for current native acceptance. Never use a translated or ad-hoc source as English evidence.

## BUILD PIPELINE

Current macOS 2.8.2 uses approved `languages/native` → production language packs + architecture-matched `injector/native` runtime → Tauri production overlays. A public tag still requires the separate Intel and Windows 2.8.2 runtime/acceptance gates, three-platform assets, signed `latest.json`, and exact public readback.

The following diagram describes the retained legacy 2.7 tooling, not the current release build:

```text
languages/{lang}/ JSON assets
        +
tools/{zh-Hans,zh-Hant,ja_JP}.ts + model_display_translations.json
        ↓
tools/generate_embedded_translations.js
        ↓
injector/generated_translations.inc
        ↓
tools/build_translator_injector.sh  (macOS Qt 6.6.3)
        ↓
injector/libCavalryTranslatorInjector.dylib
        ↓
tauri.conf.json bundle resources: renderer + languages + injector
        ↓
Cavalry Language Switcher.app
        ↓
patch local Cavalry.app: JSON assets + wrapper + DYLD injector + re-sign + quarantine clear
        ↓
live runtime inventory + full UI coverage gate
```

Windows packaging follows the same JSON source and generated translation table, builds `injector/windows/generic/cavalryi18n.dll` plus `injector/windows/qpa/qwindows.dll`, and produces an NSIS installer. Applying a non-English language installs the generic translator and a hash-locked QPA delegate so Desktop, Start Menu, existing taskbar pins, direct EXE launches, and Switcher restarts converge on the same runtime path without global plugin variables. The Windows plugin/NSIS CI gate is not evidence of a live Cavalry UI pass.

## TOOLCHAIN

| Tool | Version / Source | Notes |
| --- | --- | --- |
| Node.js / npm | 24.24.0 / 12.2.3 in CI and local development | `.node-version` + `packageManager`; CI explicitly installs npm after each Node setup; no pnpm/yarn |
| npm packages | `package-lock.json` | `@tauri-apps/cli` 2.13.1 and `@tauri-apps/api` 2.13.0 |
| UI SDK | 0.1.0-beta.25 | Pin core and web together. Use Playwright 1.66.0 for Chromium and WebKit regression checks. |
| Rust | 1.100.1, edition 2021 | Tauri backend crate `cavalry-i18n-tauri` |
| Tauri | Rust `tauri` 2.13.1 | npm CLI/API minor aligned with Rust runtime |
| `tauri-build` | 2.8.1 exact | Build script dependency |
| Updater | 2.14.1 exact; minisign-verify 0.3.2 | Require signed app version; CLI 2.13.1 signs future updater assets |
| Qt SDK | 6.9.2 | Current macOS arm64/x86_64 and Windows x64 Cavalry 2.8.2 runtime; Intel ABI/build/package verified; 6.6.3 is legacy only |
| Cavalry target | 2.8.2 macOS arm64/x86_64 + Windows x64 | Release tag prefix `cavalry-2.8.2-p`; complete three-platform release closure requires CI and asset readback |
| Python | 3.14.11 | CI/local build tooling; explicit `PYTHON` selects the pinned interpreter |
| macOS tools | `codesign`, `hdiutil`, `xattr`, `osascript` | Required for package/sign/quarantine/runtime capture |
| Windows build tools | Windows 10 x64+, Node.js 24+, PowerShell 5.1+, Visual Studio 2022+ x64 Build Tools with MSVC v143, pinned CMake 4.5.1, Qt 6.9.2 `msvc2022_64` | Developer build only; released NSIS users need none of Python/Rust/Qt/PowerShell |

## SECURITY

- This app modifies a selected local Cavalry installation: macOS writes `Cavalry.app`; Windows writes keyed JSON assets, one generic translator, and a QPA delegate under the selected install root while retaining the exact vendor `qwindows.dll` in `cavalry-i18n-qpa/`. macOS attempts the durable transaction directly and opens App Management only after a real typed permission denial; Windows uses direct writable-root operations or the restricted Program Files UAC path below.
- Windows direct copy may target an explicitly selected custom install root, but elevation is restricted to canonical `FOLDERID_ProgramFiles`/`FOLDERID_ProgramFilesX86` roots from `SHGetKnownFolderPath`; never derive an elevation allowlist from process environment variables, and fail closed on any destination-chain reparse point. A complete Program Files language switch must use the current Switcher EXE as one headless `ShellExecuteExW("runas")` worker and must never fall through to the legacy PowerShell copy fallback. The worker re-derives every target, commits the final marker last, and never writes app state or restarts Cavalry; the core trust boundary remains the OS-known Program Files ACL.
- Windows production QPA activation is locked to Cavalry 2.8.2, the selected `Cavalry.exe` digest, Qt 6.9.2, x64, the verified vendor `qwindows.dll` digest, and a strict install-root manifest. Publish the durable vendor backup before atomically replacing the root DLL; `prepared`/`restoring` states delegate to the vendor QPA without translation, and `active` translates only when Cavalry/proxy/vendor/generic hashes plus the final language marker agree. Normal exit and same-version update preserve translation. Interactive uninstall defaults to removing only the Switcher and keeping translation; explicit restore runs the trusted English transaction and owned runtime cleanup, while the following app-data option affects only Switcher settings. Silent/passive/update uninstall preserves translation. A saved install whose `Cavalry.exe` is already absent succeeds idempotently; missing state or failed proof/cleanup aborts uninstall. Unknown generic/QPA files and newer vendor DLLs are never deleted or overwritten.
- Current local and tag DMGs are ad-hoc signed and are never notarized; tag updater archives have a separate Tauri Ed25519 signature that does not create Apple platform trust. A future public tag asset may be described as Developer ID signed/notarized only after real credentials and corresponding verification exist; do not apply that claim to current or historical releases.
- `DYLD_INSERT_LIBRARIES` injection is intentional and limited to the patched Cavalry launcher wrapper.
- Keychain behavior is patched in `libExtensionLayer.dylib`; keep tests around per-function patch reports.
- Never commit real secrets, user caches, live session artifacts, or real Cavalry app bundles.
- `qt_sdk/`, `node_modules/`, `src-tauri/target/`, `src-tauri/gen/`, build outputs, and logs are ignored for a reason.

## NOTES

- Public `docs/` contains only stable project rules, repeatable SOPs and assets. If a maintainer checkout has `.internal-docs`, research, event ledgers, live run notes and historical workflows live there; no build, test or release may depend on that local link.
- `desktop-patcher/` is a legacy artifact mirror; the root `injector/` and Tauri bundle resources are the active path.
- `output/` tracks only its map and stable policy. Derived reports are not build/test/runtime inputs; use external session evidence and private history archives. Runtime source truth stays in `languages/`.
- Several files are intentionally large because they encode contract coverage or translation surfaces. Do not casually split them during unrelated work.
- For any architecture change, update L3 headers, L2 module maps, and the L1 `CLAUDE.md` map before calling the task done.
