/**
 * [INPUT]: 官方 2.8.2 五文件摘要、2.8.1 的 active 清单、原厂备份及 generic。
 * [OUTPUT]: 只读证明同路径 MSI 已换回新原厂文件，返回可淘汰的旧归属。测试枚举阶段、身份、额外文件和两次 generic 核验。
 * [POS]: 仅供 QPA 计划与执行重验。新原厂始终是唯一恢复源，旧备份不得回写。
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
use super::{
    contract::Policy, read_manifest, recovery_directory, storage::require_hash, InstallLayout,
    QpaManifest, QpaManifestPhase, GENERIC_PLUGIN_RELATIVE_PATH,
};

pub(super) const PREVIOUS_VENDOR: &str =
    "0673d9050ee2f04c108f7673abdbee57c5bbb5bf84fab39e4a82eb96b1bcc8e8";
const PREVIOUS_EXE: &str = "87689d8e7a37b2e2341cbf5c6327fd960afc65b8385ac35b170d71671961d9ad";

pub(super) fn prove(
    layout: &InstallLayout,
    policy: &Policy,
    backup: &str,
    staged_generic: Option<&str>,
) -> Result<QpaManifest, String> {
    if policy.cavalry_version != "2.8.2" || backup != PREVIOUS_VENDOR {
        return Err("The durable vendor qwindows.dll backup has changed.".into());
    }
    let target: serde_json::Value = serde_json::from_slice(include_bytes!(
        "../../../tools/cavalry_native_windows_target.json"
    ))
    .map_err(|e| e.to_string())?;
    let files = target["files"]
        .as_object()
        .ok_or("Missing native PE identities")?;
    if files.len() != 5 || target["files"]["qwindows.dll"] != policy.vendor_hash {
        return Err("Inconsistent native upgrade target".into());
    }
    for (name, digest) in files {
        require_hash(
            &layout.root.join(name),
            digest.as_str().ok_or("Invalid PE digest")?,
            name,
        )?;
    }
    verify_owner(layout, policy, staged_generic)
}

fn verify_owner(
    layout: &InstallLayout,
    policy: &Policy,
    staged_generic: Option<&str>,
) -> Result<QpaManifest, String> {
    let previous = Policy {
        cavalry_version: "2.8.1".into(),
        vendor_hash: PREVIOUS_VENDOR.into(),
        ..policy.clone()
    };
    let manifest = read_manifest(layout, &previous)?.ok_or("Missing previous QPA manifest")?;
    if manifest.phase != QpaManifestPhase::Active
        || manifest.cavalry_executable_sha256 != PREVIOUS_EXE
        || std::fs::read_dir(recovery_directory(layout))
            .map_err(|e| e.to_string())?
            .count()
            != 2
    {
        return Err("Previous QPA installation is incomplete or has pending recovery".into());
    }
    // 计划建立和 worker 重建均核旧文件。执行激活时 journal 已按原像换入新 generic。
    require_hash(
        &layout.root.join(GENERIC_PLUGIN_RELATIVE_PATH),
        staged_generic.unwrap_or(&manifest.generic_plugin_sha256),
        "managed generic plugin during MSI upgrade",
    )?;
    Ok(manifest)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::windows_qpa::{manifest_path, storage::sha256_bytes, vendor_qwindows_backup};
    use std::fs;

    #[test]
    fn previous_owner_requires_active_exact_identity_and_no_other_recovery_files() {
        let dir = tempfile::tempdir().unwrap();
        let layout = InstallLayout::from_root(dir.path());
        let policy = Policy::production();
        fs::create_dir_all(recovery_directory(&layout)).unwrap();
        fs::create_dir_all(dir.path().join("generic")).unwrap();
        fs::write(vendor_qwindows_backup(&layout), b"fixture").unwrap();
        let generic = dir.path().join(GENERIC_PLUGIN_RELATIVE_PATH);
        let mut manifest = QpaManifest {
            schema_version: 1,
            phase: QpaManifestPhase::Active,
            cavalry_version: "2.8.1".into(),
            cavalry_executable_sha256: PREVIOUS_EXE.into(),
            qt_version: policy.qt_version.clone(),
            architecture: policy.architecture.clone(),
            vendor_qwindows_sha256: PREVIOUS_VENDOR.into(),
            proxy_qwindows_sha256: sha256_bytes(b"proxy"),
            generic_plugin_sha256: sha256_bytes(b"previous"),
        };
        let extra = recovery_directory(&layout).join("unowned");
        let staged = sha256_bytes(b"staged");
        use QpaManifestPhase::{Active, Prepared, Restoring};
        for phase in [Prepared, Active, Restoring] {
            for matching in [true, false] {
                manifest.phase = phase;
                manifest.cavalry_executable_sha256 = if matching {
                    PREVIOUS_EXE.into()
                } else {
                    sha256_bytes(b"other")
                };
                let bytes = serde_json::to_vec(&manifest).unwrap();
                fs::write(manifest_path(&layout), &bytes).unwrap();
                for residue in [false, true] {
                    if residue {
                        fs::write(&extra, b"keep").unwrap();
                    }
                    for content in ["previous", "staged", "foreign"] {
                        fs::write(&generic, content).unwrap();
                        for requested in [None, Some(staged.as_str())] {
                            let eligible = phase == Active && matching && !residue;
                            let expected = if requested.is_some() {
                                "staged"
                            } else {
                                "previous"
                            };
                            let owner = verify_owner(&layout, &policy, requested);
                            assert_eq!(
                                owner.is_ok(),
                                eligible && content == expected,
                                "{phase:?} {matching} {residue} {content} {requested:?}"
                            );
                            if let Ok(owner) = owner {
                                assert_eq!(owner, manifest);
                            }
                            // Even a valid old owner cannot replace independent proof of the new host.
                            assert!(prove(&layout, &policy, PREVIOUS_VENDOR, requested).is_err());
                        }
                        assert_eq!(fs::read(&generic).unwrap(), content.as_bytes());
                    }
                    assert_eq!(fs::read(manifest_path(&layout)).unwrap(), bytes);
                    if residue {
                        assert_eq!(fs::read(&extra).unwrap(), b"keep");
                        fs::remove_file(&extra).unwrap();
                    }
                }
            }
        }
    }
}
