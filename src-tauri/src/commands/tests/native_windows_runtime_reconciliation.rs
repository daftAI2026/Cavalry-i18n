/**
 * [INPUT]: Windows native状态投影与现有marker/QPA只读残留检查，隔离tempfile安装根。
 * [OUTPUT]: 验证按需核验厂商来源、内置英日文与运行时残留分流、无 hostless 许可、缺安装及受管翻译边界。
 * [POS]: native_user Windows回归合同；不读取或修改真实用户profile，不启动宿主。
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
use super::*;

fn english() -> ProfileStatus {
    ProfileStatus {
        official_language: true,
        current_lang: "en".into(),
        native_locale_state: NativeLocaleState::Unset,
        patch_status: "notApplicable".into(),
        reconciliation_required: false,
        native_english_restore_available: false,
    }
}

#[test]
fn only_official_candidates_read_vendor_origin_without_changing_recovery() {
    let temp = tempfile::tempdir().unwrap();
    let root = temp.path();
    let mut retained = english();
    fs::write(root.join(crate::install::LANG_MARKER_NAME), b"pending").unwrap();
    reconcile_windows_runtime(&mut retained, root);
    for profile in [
        english(),
        ProfileStatus {
            current_lang: "ja_JP".into(),
            native_locale_state: NativeLocaleState::Explicit,
            ..english()
        },
        retained,
        unknown_profile(),
        ProfileStatus {
            official_language: false,
            current_lang: "zh-Hans".into(),
            native_locale_state: NativeLocaleState::Explicit,
            patch_status: "current".into(),
            native_english_restore_available: true,
            ..english()
        },
    ] {
        for origin in ["official", "unknown"] {
            for resources in [false, true] {
                let mut status = super::super::status::status_shell(root, root, vec![]);
                status.installation_mode = "official".into();
                let mut called = false;
                let actual = project_profile_status(status, &profile, resources, || {
                    called = true;
                    origin
                });
                assert_eq!(called, profile.official_language);
                assert_eq!(
                    actual.installation_mode,
                    if called { origin } else { "unknown" }
                );
                assert_eq!(actual.current_lang, profile.current_lang);
                assert_eq!(actual.patch_status, profile.patch_status);
                assert_eq!(actual.native_resource_available, resources);
                assert_eq!(
                    actual.reconciliation_required,
                    profile.reconciliation_required
                );
                assert_eq!(
                    actual.native_english_restore_available,
                    profile.native_english_restore_available
                );
            }
        }
    }
}

#[test]
fn native_english_residue_keeps_reconciliation_without_hostless_authority() {
    let temp = tempfile::tempdir().unwrap();
    let root = temp.path();
    fs::write(root.join("Cavalry.exe"), b"fixture").unwrap();
    let generic = root.join(crate::windows_qpa::GENERIC_PLUGIN_RELATIVE_PATH);
    fs::create_dir_all(generic.parent().unwrap()).unwrap();
    fs::write(&generic, b"unknown generic retained").unwrap();
    for lang in ["en", "ja_JP"] {
        let mut profile = english();
        profile.current_lang = lang.into();
        reconcile_windows_runtime(&mut profile, root);
        assert!(profile.reconciliation_required);
        assert!(!profile.official_language);
        assert!(!profile.native_english_restore_available);
        assert_eq!(profile.current_lang, lang);
    }
    assert_eq!(fs::read(generic).unwrap(), b"unknown generic retained");
}

#[test]
fn builtin_languages_require_a_clean_install_without_gaining_profile_ownership() {
    let temp = tempfile::tempdir().unwrap();
    fs::write(temp.path().join("Cavalry.exe"), b"fixture").unwrap();
    let layout = crate::install::InstallLayout::from_selection(temp.path()).unwrap();
    // -- runtime 已写入、profile 尚未提交时，原厂日文仍可能没有任何 receipt。
    for marker in ["en", "pending:zh-Hant", "zh-Hans", "ja_JP"] {
        fs::write(&layout.language_marker, marker).unwrap();
        for lang in ["en", "ja_JP"] {
            let mut profile = ProfileStatus {
                current_lang: lang.into(),
                native_locale_state: NativeLocaleState::Explicit,
                ..english()
            };
            reconcile_windows_runtime(&mut profile, temp.path());
            assert_eq!(
                profile.reconciliation_required,
                marker != "en",
                "{lang} {marker}"
            );
            assert_eq!(profile.official_language, marker == "en");
            assert_eq!(profile.current_lang, lang);
            assert!(!profile.native_english_restore_available);
            assert_eq!(fs::read_to_string(&layout.language_marker).unwrap(), marker);
        }
    }
}

#[test]
fn native_missing_selection_and_non_english_do_not_acquire_recovery_authority() {
    let mut profile = english();
    reconcile_windows_runtime(&mut profile, Path::new(""));
    assert!(!profile.reconciliation_required);
    assert!(profile.official_language);
    let temp = tempfile::tempdir().unwrap();
    let generic = temp
        .path()
        .join(crate::windows_qpa::GENERIC_PLUGIN_RELATIVE_PATH);
    fs::create_dir_all(generic.parent().unwrap()).unwrap();
    fs::write(generic, b"retained").unwrap();
    for lang in ["zh-Hans", "zh-Hant", "ja_JP"] {
        profile.current_lang = lang.into();
        profile.official_language = false;
        reconcile_windows_runtime(&mut profile, temp.path());
        assert!(!profile.reconciliation_required);
        assert!(!profile.native_english_restore_available);
    }
}
