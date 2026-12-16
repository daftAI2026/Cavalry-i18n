/**
 * [INPUT]: 依赖官方Cavalry 2.8.2 ExtensionLayer PE与Qt6Widgets QFileDialog导入。
 * [OUTPUT]: 锁定scene-save/open IAT返回位、Load .cv构造点和已知非scene文件对话框调用位。
 * [POS]: Windows scene dialog适配的只读二进制身份；不依赖Qt私有布局或用户安装路径。
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
#pragma once

#include <cstdint>
#include <string_view>

namespace native_windows_scene_dialog::contract {
inline constexpr std::string_view kExtensionSha256 =
    "3da07b4fda46198548be641cf525ff9d8bb0d2d4253bf49a80d1f1e2309a5840";

inline constexpr std::uintptr_t kGetOpenFileNameIatRva = 0x02008878;
inline constexpr std::uintptr_t kGetSaveFileNameIatRva = 0x02008880;

inline constexpr std::uintptr_t kSceneOpenFileDialogCallRva = 0x00c89bcc;
inline constexpr std::uintptr_t kSceneOpenFileDialogReturnRva = 0x00c89bd2;
inline constexpr std::uintptr_t kSceneOpenFileDialogWrapperRva = 0x00c89a90;
inline constexpr std::uintptr_t kSceneSaveFileDialogCallRva = 0x00c8a1d6;
inline constexpr std::uintptr_t kSceneSaveFileDialogReturnRva = 0x00c8a1dc;

inline constexpr std::uintptr_t kSceneOpenBuilderRva = 0x00b62f90;
inline constexpr std::uintptr_t kLoadCaptionImmediateRva = 0x00b63026;
inline constexpr std::uintptr_t kSceneOpenThunkCallRva = 0x00b63044;
inline constexpr std::uintptr_t kSceneOpenThunkReturnRva = 0x00b63049;
inline constexpr std::uintptr_t kSceneOpenThunkRva = 0x0000e421;

// 这些同IAT调用属于预设或Snippet文件操作，必须留给Qt原样处理。
inline constexpr std::uintptr_t kPresetOpenFileDialogReturnRva = 0x00c486ea;
inline constexpr std::uintptr_t kSnippetImportFileDialogReturnRva = 0x01404c7c;
inline constexpr std::uintptr_t kPresetExportFileDialogReturnRva = 0x00c48ac0;
inline constexpr std::uintptr_t kSnippetExportFileDialogReturnRva = 0x014050ff;

static_assert(kSceneOpenFileDialogReturnRva == kSceneOpenFileDialogCallRva + 6U);
static_assert(kSceneSaveFileDialogReturnRva == kSceneSaveFileDialogCallRva + 6U);
static_assert(kSceneOpenThunkReturnRva == kSceneOpenThunkCallRva + 5U);
}  // namespace native_windows_scene_dialog::contract
