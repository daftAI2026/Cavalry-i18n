/**
 * [INPUT]: 依赖build.rs嵌入的native runtime injector、native_resources编译期BuildMode门及目标架构Mach-O校验。
 * [OUTPUT]: 仅在native runtime已启用且内嵌字节通过当前编译目标的薄MH_DYLIB边界时提供同一份只读字节和SHA-256；显式release基准分开计重算与复用。
 * [POS]: commands的只读runtime源桥；不读取运行时环境、不接受调用方路径，也不接默认2.7 injector。
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
#[path = "../../native/native_preview_injector_contract.rs"]
mod native_preview_injector_contract;

use sha2::{Digest, Sha256};
use std::sync::LazyLock;

const COMPILED_INJECTOR: &[u8] =
    include_bytes!(concat!(env!("OUT_DIR"), "/native_runtime_injector.dylib"));

pub(super) struct RuntimeSource<'a> {
    pub bytes: &'a [u8],
    pub sha256: String,
}

impl<'a> RuntimeSource<'a> {
    pub(super) fn new(bytes: &'a [u8]) -> Self {
        Self {
            bytes,
            sha256: format!("{:x}", Sha256::digest(bytes)),
        }
    }
}

// Only the binary's immutable image is shared. Owner, installed files and stage
// still need fresh observations for every operation.
pub(super) fn approved_runtime() -> Result<&'static RuntimeSource<'static>, String> {
    static SOURCE: LazyLock<Result<RuntimeSource<'static>, &'static str>> = LazyLock::new(|| {
        validate_approved_runtime_bytes(
            super::native_resources::native_runtime_enabled(),
            COMPILED_INJECTOR,
            std::env::consts::ARCH,
        )?;
        Ok(RuntimeSource::new(COMPILED_INJECTOR))
    });
    SOURCE.as_ref().map_err(|error| (*error).to_owned())
}

fn validate_approved_runtime_bytes(
    runtime_enabled: bool,
    bytes: &[u8],
    target_arch: &str,
) -> Result<(), &'static str> {
    if !runtime_enabled {
        return Err("native runtime was not enabled at compile time");
    }
    if bytes.is_empty() {
        return Err("native runtime injector was not approved at build time");
    }
    native_preview_injector_contract::validate_dylib_for_arch(bytes, target_arch)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn approved_source_is_stable_and_bound_to_the_actual_embedded_bytes() {
        let verdict = validate_approved_runtime_bytes(
            super::super::native_resources::native_runtime_enabled(),
            COMPILED_INJECTOR,
            std::env::consts::ARCH,
        );
        match verdict {
            Err(error) => assert_eq!(approved_runtime().err().as_deref(), Some(error)),
            Ok(()) => {
                let source = approved_runtime().unwrap();
                assert!(std::ptr::eq(source, approved_runtime().unwrap()));
                assert_eq!(source.bytes, COMPILED_INJECTOR);
                assert_eq!(
                    source.sha256,
                    format!("{:x}", Sha256::digest(COMPILED_INJECTOR))
                );
            }
        }
    }

    #[test]
    fn every_truncation_of_a_declared_load_command_fails_closed() {
        for (cpu, arch) in [(0x0100_000c, "aarch64"), (0x0100_0007, "x86_64")] {
            let bytes = valid_dylib(cpu);
            for len in 0..bytes.len() {
                assert!(validate_approved_runtime_bytes(true, &bytes[..len], arch).is_err());
            }
        }
    }

    #[test]
    fn approved_bytes_require_runtime_mode_and_a_nonempty_valid_image() {
        assert!(validate_approved_runtime_bytes(false, b"candidate", "x86_64").is_err());
        assert!(validate_approved_runtime_bytes(true, &[], "x86_64").is_err());
        assert!(validate_approved_runtime_bytes(true, b"not a Mach-O", "x86_64").is_err());
        assert!(validate_approved_runtime_bytes(true, &valid_dylib(0x0100_0007), "x86_64").is_ok());
        assert!(
            validate_approved_runtime_bytes(true, &valid_dylib(0x0100_000c), "x86_64").is_err()
        );
        assert!(
            validate_approved_runtime_bytes(true, &valid_dylib(0x0100_000c), "aarch64").is_ok()
        );
    }

    #[test]
    #[ignore = "requires a release build with the approved native runtime"]
    fn benchmark_embedded_runtime_identity() {
        use std::{hint::black_box, time::Instant};
        let source = approved_runtime().unwrap();
        let matches = |digest: &str| digest == black_box(&source.sha256);
        let rounds = 1024;
        let timer = Instant::now();
        for _ in 0..rounds {
            let bytes = black_box(COMPILED_INJECTOR);
            validate_approved_runtime_bytes(true, bytes, std::env::consts::ARCH).unwrap();
            assert!(matches(&format!("{:x}", Sha256::digest(bytes))));
        }
        let rehash = timer.elapsed();
        let timer = Instant::now();
        for _ in 0..rounds {
            assert!(matches(&black_box(approved_runtime().unwrap()).sha256));
        }
        let shared = timer.elapsed();
        eprintln!("embedded source, {rounds} warm comparisons, {} bytes, rehash {rehash:?}, shared {shared:?}", source.bytes.len());
    }

    fn valid_dylib(cpu_type: u32) -> Vec<u8> {
        let mut bytes = vec![0_u8; 56];
        bytes[..4].copy_from_slice(&[0xcf, 0xfa, 0xed, 0xfe]);
        bytes[4..8].copy_from_slice(&cpu_type.to_le_bytes());
        bytes[12..16].copy_from_slice(&6_u32.to_le_bytes());
        bytes[16..20].copy_from_slice(&1_u32.to_le_bytes());
        bytes[20..24].copy_from_slice(&24_u32.to_le_bytes());
        bytes[32..36].copy_from_slice(&0x1b_u32.to_le_bytes());
        bytes[36..40].copy_from_slice(&24_u32.to_le_bytes());
        bytes
    }
}
