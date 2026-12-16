/**
 * [INPUT]: 依赖native_runtime实际编排、owner hint、2.8 bundle观察、共享bundle锁测试串行器与临时fixture。
 * [OUTPUT]: 独立计算每个fixture摘要，证明同源hint只准profile快路；三语切换按Verify/Ensure/Apply排序。可选release基准用生产包交替计时。
 * [POS]: native_runtime路由合同；全局guard测试共享串行器；缺baseline和Extension的fixture只证明profile成功，不证明App完整性。
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
use super::*;
use crate::{
    commands::{
        contract::OperationState,
        user_language_files::{self, LocaleObservation, ReceiptObservation},
    },
    operation_lock,
    privilege::{self, RecordingRunner},
};
use serde_json::json;
use sha2::{Digest, Sha256};
use std::{
    collections::BTreeMap,
    fs,
    path::PathBuf,
    sync::{Arc, Mutex},
};

const SOURCE_BYTES: &[u8] = b"approved native runtime fixture";
const PROFILE_PACK: &[u8] =
    br#"[{"type":"strings","language":"zh-Hans","value":{"fixture":{"UI-text":"fixture"}}}]"#;
#[derive(Clone, Default)]
struct RecordingReporter(Arc<Mutex<Vec<(String, String)>>>);

impl OperationReporter for RecordingReporter {
    fn report(&self, phase: OperationPhase, state: OperationState) {
        self.0
            .lock()
            .unwrap()
            .push((phase.as_str().into(), state.as_str().into()));
    }
}

struct Fixture {
    _temp: tempfile::TempDir,
    root: PathBuf,
    state: PathBuf,
    app: PathBuf,
    paths: UserLanguagePaths,
}

impl Fixture {
    fn new(version: &str) -> Self {
        let temp = tempfile::tempdir().unwrap();
        let root = temp.path().canonicalize().unwrap();
        let state = root.join("state");
        fs::create_dir(&state).unwrap();
        let app = root.join("Cavalry.app");
        fs::create_dir_all(app.join("Contents/MacOS")).unwrap();
        fs::write(app.join("Contents/MacOS/Cavalry"), b"fixture executable").unwrap();
        let info = format!(
            r#"<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleIdentifier</key><string>com.scenegroup.cavalry</string>
<key>CFBundleShortVersionString</key><string>{version}</string>
<key>CFBundleExecutable</key><string>Cavalry</string>
</dict></plist>"#
        );
        fs::write(app.join("Contents/Info.plist"), info).unwrap();
        let app = app.canonicalize().unwrap();
        let paths = user_language_files::fixture_paths(&root).unwrap();
        fs::create_dir_all(paths.preferences().parent().unwrap()).unwrap();
        fs::write(
            paths.preferences(),
            br#"{"locale":{"varType":"string","value":"en-GB"},"fixture":"keep"}"#,
        )
        .unwrap();
        Self {
            _temp: temp,
            root,
            state,
            app,
            paths,
        }
    }

    fn write_owner(&self, source_sha256: &str) {
        let mut slots = BTreeMap::new();
        let mut paths = vec![
            self.app.join("Contents/Info.plist"),
            self.app.join("Contents/_CodeSignature/CodeResources"),
            self.app.join("Contents/MacOS/Cavalry"),
            self.app.join("Contents/MacOS/CavalryLauncher"),
            self.app
                .join("Contents/Frameworks/libCavalryTranslatorInjector.dylib"),
            self.app.join("Contents/Frameworks/libExtensionLayer.dylib"),
        ];
        paths.extend(privilege::external_signature_component_paths(&self.app));
        paths.sort();
        for path in paths {
            let relative = path.strip_prefix(&self.app).unwrap().to_string_lossy();
            slots.insert(
                relative.to_string(),
                json!({
                    "fingerprint": {
                        "sha256": "c".repeat(64),
                        "mode": (libc::S_IFREG as u32 | 0o755),
                    }
                }),
            );
        }
        let owner = json!({
            "schemaVersion": 3,
            "installRoot": self.app.to_string_lossy(),
            "baselineId": "a".repeat(64),
            "operationId": "same-source-profile-fixture",
            "runtimeSourceSha256": source_sha256,
            "slots": slots,
        });
        let path = self.state.join("native-runtime-owner.json");
        fs::write(&path, serde_json::to_vec(&owner).unwrap()).unwrap();
        use std::os::unix::fs::PermissionsExt;
        fs::set_permissions(path, fs::Permissions::from_mode(0o600)).unwrap();
    }

    fn apply_with(
        &self,
        language: &str,
        source: Result<&[u8], String>,
    ) -> (
        ActionPayload,
        usize,
        usize,
        RecordingReporter,
        RecordingRunner,
    ) {
        let operation = operation_lock::try_begin_bundle_operation(&self.state).unwrap();
        let mut source_reads = 0;
        let mut pack_reads = 0;
        let reporter = RecordingReporter::default();
        let mut runner = RecordingRunner::default();
        let source = source.map(RuntimeSource::new);
        let payload = apply_with_paths_using_loaders(
            &operation,
            &self.root,
            &self.state,
            &self.root,
            &self.app,
            language,
            &self.paths,
            || {
                source_reads += 1;
                source.as_ref().map_err(Clone::clone)
            },
            |_repo, _resources, selected| {
                pack_reads += 1;
                assert_eq!(selected, language);
                let mut pack: serde_json::Value = serde_json::from_slice(PROFILE_PACK).unwrap();
                pack[0]["language"] = json!(if language == "ja_JP" { "ja" } else { language });
                Ok(serde_json::to_vec(&pack).unwrap())
            },
            reporter.clone(),
            &mut runner,
        );
        drop(operation);
        (payload, source_reads, pack_reads, reporter, runner)
    }
}

fn digest(bytes: &[u8]) -> String {
    format!("{:x}", Sha256::digest(bytes))
}

#[test]
#[ignore = "requires the production runtime and matching native language packs"]
fn benchmark_same_source_profile_transaction() {
    use std::{cell::OnceCell, time::Instant};
    let _serial = operation_lock::lock_bundle_operation_tests();
    assert!(native_resources::production_enabled());
    let source = crate::commands::native_runtime_source::approved_runtime().unwrap();
    let resources = Path::new(env!("CARGO_MANIFEST_DIR")).join("target");
    let fixtures = [0, 1].map(|_| {
        let f = Fixture::new(native_resources::NATIVE_VERSION);
        f.write_owner(&source.sha256);
        f
    });
    // Each side sees the same language transitions. Alternate which one goes first.
    let mut samples = [Vec::new(), Vec::new()];
    for i in 0..39 {
        let language = ["zh-Hans", "zh-Hant", "ja_JP"][i % 3];
        for side in [i % 2, 1 - i % 2] {
            let f = &fixtures[side];
            let rehashed = OnceCell::new();
            let mut runner = RecordingRunner::default();
            let start = Instant::now();
            let operation = operation_lock::try_begin_bundle_operation(&f.state).unwrap();
            let payload = apply_with_paths_using_loaders(
                &operation,
                &f.root,
                &f.state,
                &resources,
                &f.app,
                language,
                &f.paths,
                || {
                    Ok(if side == 0 {
                        rehashed.get_or_init(|| RuntimeSource::new(source.bytes))
                    } else {
                        source
                    })
                },
                native_resources::load_language_resource,
                RecordingReporter::default(),
                &mut runner,
            );
            drop(operation);
            let elapsed = start.elapsed();
            assert!(payload.ok, "{payload:?}");
            assert_eq!(payload.current_lang.as_deref(), Some(language));
            assert!(runner.commands.is_empty());
            if i >= 3 {
                samples[side].push(elapsed);
            }
        }
        assert_eq!(
            fs::read(fixtures[0].paths.strings()).unwrap(),
            fs::read(fixtures[1].paths.strings()).unwrap()
        );
    }
    for (label, mut timings) in ["rehash", "shared"].into_iter().zip(samples) {
        timings.sort();
        let n = timings.len();
        eprintln!(
            "same-source profile {label}, n={n}, median={:?}, p95={:?}",
            (timings[(n - 1) / 2] + timings[n / 2]) / 2,
            timings[(95 * n).div_ceil(100) - 1]
        );
    }
}

fn assert_profile_recovery_failure(reporter: &RecordingReporter) {
    assert_eq!(
        reporter.0.lock().unwrap().clone(),
        [
            ("verifyInstallation".into(), "running".into()),
            ("verifyInstallation".into(), "completed".into()),
            ("ensureBaseline".into(), "running".into()),
            ("ensureBaseline".into(), "error".into()),
        ]
    );
}

#[test]
fn matching_bounded_owner_hint_applies_profile_without_baseline_or_extension() {
    let _serial = operation_lock::lock_bundle_operation_tests();
    let fixture = Fixture::new(native_resources::NATIVE_VERSION);
    let source_sha256 = digest(SOURCE_BYTES);
    fixture.write_owner(&source_sha256);
    let app_before = fs::read(fixture.app.join("Contents/Info.plist")).unwrap();
    let executable_before = fs::read(fixture.app.join("Contents/MacOS/Cavalry")).unwrap();
    assert!(!fixture
        .app
        .join("Contents/Frameworks/libExtensionLayer.dylib")
        .exists());
    assert!(!fixture.state.join("native-vendor-baselines").exists());

    // a291b2b / f816d87: every ordered pair exercises the actual same-source route.
    for language in [
        "zh-Hans", "zh-Hans", "zh-Hant", "zh-Hant", "ja_JP", "ja_JP", "zh-Hans", "ja_JP",
        "zh-Hant", "zh-Hans",
    ] {
        let (payload, source_reads, pack_reads, reporter, runner) =
            fixture.apply_with(language, Ok(SOURCE_BYTES));

        assert!(payload.ok, "profile fast path failed: {payload:?}");
        assert_eq!(payload.current_lang.as_deref(), Some(language));
        assert_eq!(source_reads, 1);
        assert_eq!(pack_reads, 1);
        assert!(runner.commands.is_empty(), "profile route ran OS commands");
        assert_eq!(
            fs::read(fixture.app.join("Contents/Info.plist")).unwrap(),
            app_before
        );
        assert_eq!(
            fs::read(fixture.app.join("Contents/MacOS/Cavalry")).unwrap(),
            executable_before
        );
        assert!(!fixture
            .app
            .join("Contents/Frameworks/libExtensionLayer.dylib")
            .exists());
        let projection = user_language_files::read_profile_projection(&fixture.paths).unwrap();
        assert!(matches!(projection.locale, LocaleObservation::Known { .. }));
        assert!(matches!(
            projection.ownership,
            ReceiptObservation::Current { language: ref active, .. } if active == language
        ));
        let events = reporter.0.lock().unwrap().clone();
        assert_eq!(
            events,
            [
                ("verifyInstallation".into(), "running".into()),
                ("verifyInstallation".into(), "completed".into()),
                ("ensureBaseline".into(), "running".into()),
                ("ensureBaseline".into(), "completed".into()),
                ("applyTransaction".into(), "running".into()),
                ("applyTransaction".into(), "completed".into()),
            ]
        );
    }
}

#[test]
fn same_source_route_still_rejects_a_corrupt_user_receipt() {
    let _serial = operation_lock::lock_bundle_operation_tests();
    let fixture = Fixture::new(native_resources::NATIVE_VERSION);
    fixture.write_owner(&digest(SOURCE_BYTES));
    fs::write(fixture.paths.receipt(), b"not a receipt").unwrap();

    let (payload, source_reads, pack_reads, reporter, runner) =
        fixture.apply_with("zh-Hans", Ok(SOURCE_BYTES));

    assert!(!payload.ok);
    assert_eq!(
        payload.error_code.as_deref(),
        Some("nativeUserLanguageConflict")
    );
    assert_eq!(source_reads, 1);
    assert_eq!(pack_reads, 1);
    assert!(runner.commands.is_empty());
    assert_eq!(fs::read(fixture.paths.receipt()).unwrap(), b"not a receipt");
    assert_profile_recovery_failure(&reporter);

    let drifted = Fixture::new(native_resources::NATIVE_VERSION);
    drifted.write_owner(&digest(SOURCE_BYTES));
    user_language_files::apply(&drifted.paths, "zh-Hans", PROFILE_PACK).unwrap();
    let preferences_before = fs::read(drifted.paths.preferences()).unwrap();
    let mut preferences: serde_json::Value = serde_json::from_slice(&preferences_before).unwrap();
    preferences["locale"]["value"] = json!("fr");
    fs::write(
        drifted.paths.preferences(),
        serde_json::to_vec(&preferences).unwrap(),
    )
    .unwrap();
    let changed_preferences = fs::read(drifted.paths.preferences()).unwrap();
    let (payload, _, _, reporter, _) = drifted.apply_with("zh-Hans", Ok(SOURCE_BYTES));
    assert!(!payload.ok);
    assert_eq!(
        payload.error_code.as_deref(),
        Some("nativeUserLanguageConflict")
    );
    assert_eq!(
        fs::read(drifted.paths.preferences()).unwrap(),
        changed_preferences
    );
    assert_profile_recovery_failure(&reporter);
}

#[test]
fn english_mismatch_bad_hint_wrong_version_and_missing_candidate_keep_full_admission() {
    let _serial = operation_lock::lock_bundle_operation_tests();
    let source_sha256 = digest(SOURCE_BYTES);

    let english = Fixture::new(native_resources::NATIVE_VERSION);
    english.write_owner(&source_sha256);
    let (payload, source_reads, pack_reads, _, _) = english.apply_with("en", Ok(SOURCE_BYTES));
    assert!(!payload.ok);
    assert_eq!((source_reads, pack_reads), (0, 0));

    let mismatch = Fixture::new(native_resources::NATIVE_VERSION);
    mismatch.write_owner(&digest(b"older approved source"));
    let (payload, source_reads, pack_reads, _, _) =
        mismatch.apply_with("zh-Hans", Ok(SOURCE_BYTES));
    assert!(!payload.ok);
    assert_eq!((source_reads, pack_reads), (1, 0));

    let bad_hint = Fixture::new(native_resources::NATIVE_VERSION);
    fs::write(
        bad_hint.state.join("native-runtime-owner.json"),
        b"not owner JSON",
    )
    .unwrap();
    use std::os::unix::fs::PermissionsExt;
    fs::set_permissions(
        bad_hint.state.join("native-runtime-owner.json"),
        fs::Permissions::from_mode(0o600),
    )
    .unwrap();
    let (payload, source_reads, pack_reads, _, _) =
        bad_hint.apply_with("zh-Hans", Ok(SOURCE_BYTES));
    assert!(!payload.ok);
    assert_eq!((source_reads, pack_reads), (0, 0));

    let wrong_version = Fixture::new("2.9.0");
    wrong_version.write_owner(&source_sha256);
    let (payload, source_reads, pack_reads, _, _) =
        wrong_version.apply_with("zh-Hans", Ok(SOURCE_BYTES));
    assert!(!payload.ok);
    assert_eq!((source_reads, pack_reads), (1, 0));

    let unknown_owner = Fixture::new(native_resources::NATIVE_VERSION);
    let (payload, source_reads, pack_reads, _, _) =
        unknown_owner.apply_with("zh-Hans", Ok(SOURCE_BYTES));
    assert!(!payload.ok);
    assert_eq!((source_reads, pack_reads), (0, 0));

    let missing_candidate = Fixture::new(native_resources::NATIVE_VERSION);
    missing_candidate.write_owner(&source_sha256);
    let (payload, source_reads, pack_reads, _, _) =
        missing_candidate.apply_with("zh-Hans", Err("approved source unavailable".into()));
    assert!(!payload.ok);
    assert_eq!(
        payload.error_code.as_deref(),
        Some("installationVerificationFailed")
    );
    assert_eq!((source_reads, pack_reads), (1, 0));
}

#[test]
fn malformed_nrt_journal_blocks_same_source_profile_routing() {
    let _serial = operation_lock::lock_bundle_operation_tests();
    let fixture = Fixture::new(native_resources::NATIVE_VERSION);
    fixture.write_owner(&digest(SOURCE_BYTES));
    let journal = fixture.state.join("macos-apply-transaction");
    fs::create_dir(&journal).unwrap();
    fs::write(journal.join("manifest.json"), b"{}").unwrap();

    let (payload, source_reads, pack_reads, _, _) = fixture.apply_with("zh-Hans", Ok(SOURCE_BYTES));

    assert!(!payload.ok);
    assert_eq!((source_reads, pack_reads), (0, 0));
    assert!(!fixture.paths.receipt().exists());
}
