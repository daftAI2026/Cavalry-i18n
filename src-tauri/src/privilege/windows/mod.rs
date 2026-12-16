/**
 * [INPUT]: 依赖 privilege 的 runner/copy transaction、Windows Known Folder、旧 PowerShell copy fallback 与 same-EXE language transaction。
 * [OUTPUT]: 为已打开的只读字节流计算SHA-256；组织known_folders、manifest、admin_copy、language_transaction与native_profile；profile不借用安装提升权。
 * [POS]: privilege 的 Windows 平台分区；完整 Program Files 语言切换只在 same-EXE worker 内提升，旧 copy UAC 不承载 QPA。
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
pub(crate) mod admin_copy;
pub(crate) mod known_folders;
pub(crate) mod language_transaction;
pub(crate) mod manifest;
pub(crate) mod native_profile;

// 文件打开、重解析点和共享模式由调用者把关，不跨事务复用摘要。
pub(crate) fn sha256_reader(mut source: impl std::io::Read) -> std::io::Result<String> {
    use sha2::{Digest, Sha256};
    let mut digest = Sha256::new();
    let mut buffer = [0u8; 64 * 1024];
    loop {
        let n = source.read(&mut buffer)?;
        if n == 0 {
            return Ok(format!("{:x}", digest.finalize()));
        }
        digest.update(&buffer[..n]);
    }
}

#[cfg(test)]
#[test]
fn stream_digest_matches_bytes_across_short_reads_and_rejects_partial_io() {
    use sha2::{Digest, Sha256};
    use std::io::{self, Read};
    let bytes: Vec<_> = (0..131073).map(|i| (i * 31) as u8).collect();
    for n in [0, 1, 63, 64, 65, 65535, 65536, 65537, bytes.len()] {
        let expected = format!("{:x}", Sha256::digest(&bytes[..n]));
        for split in [0, n / 2, n.saturating_sub(1), n] {
            let stream = bytes[..split].chain(&bytes[split..n]);
            assert_eq!(sha256_reader(stream).unwrap(), expected);
        }
        let broken = bytes[..n].chain(Fault);
        assert_eq!(
            sha256_reader(broken).unwrap_err().kind(),
            io::ErrorKind::Other
        );
    }
    struct Fault;
    impl Read for Fault {
        fn read(&mut self, _: &mut [u8]) -> io::Result<usize> {
            Err(io::Error::other("short source"))
        }
    }
}
