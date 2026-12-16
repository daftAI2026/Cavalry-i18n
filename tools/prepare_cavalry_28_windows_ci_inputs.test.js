/**
 * [INPUT]: 依赖Windows CI输入准备器、冻结官方宿主target与Windows 2.8.2构建包装器。
 * [OUTPUT]: 验证 native 插件同源 EXE 准入、固定2.8.2 MSI/五项文件摘要、admin提取边界、Qt输入、GITHUB_ENV与PowerShell真实语法。
 * [POS]: Windows CI输入准备器合同；用Parser.ParseFile逐处变异续行，不执行产品脚本。其他平台可显式指定CAVALRY_I18N_PWSH。
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { runPowerShellContract } = require('./powershell_command.js');
const { makeTempDir, cleanupTempDirs } = require('./test_temp_dir.js');
test.after(cleanupTempDirs);

const scriptPath = path.join(__dirname, 'prepare_cavalry_28_windows_ci_inputs.ps1');
const parserPath = path.join(__dirname, 'check_powershell_syntax.ps1');
const scriptBytes = fs.readFileSync(scriptPath);
const script = scriptBytes.toString('utf8').replace(/^\uFEFF/, '');
const target = JSON.parse(fs.readFileSync(path.join(__dirname, 'cavalry_native_windows_target.json'), 'utf8'));
const nativeBuilder = fs.readFileSync(path.join(__dirname, 'windows_native_build.js'), 'utf8');
test('native runtime admits the same executable as the Windows MSI target', () => {
  const native = path.join(__dirname, '..', 'injector', 'windows', 'native');
  const cmake = fs.readFileSync(path.join(native, 'CMakeLists.txt'), 'utf8');
  const runtime = fs.readFileSync(path.join(native, 'runtime.cpp'), 'utf8');
  assert.ok(cmake.includes('tools/cavalry_native_windows_target.json'));
  assert.ok(cmake.includes('GET "${nativeTargetJson}" files "Cavalry.exe"'));
  assert.ok(cmake.includes('cavalryi18n PRIVATE NATIVE_HOST_SHA256="${nativeHostSha256}"'));
  assert.match(runtime, /hashFile\(file\.canonicalFilePath\(\)\)\s*!=\s*NATIVE_HOST_SHA256/);
});

const productionPowerShellFiles = Object.freeze([
  scriptPath,
  path.join(__dirname, 'check_windows_nsis_install.ps1'),
  path.join(__dirname, 'windows_native_pack.ps1'),
  path.join(__dirname, 'windows_native_pack_contract.ps1'),
]);

test('PowerShell entry keeps the required Windows encoding and file header contract', () => {
  assert.deepEqual([...scriptBytes.subarray(0, 3)], [0xef, 0xbb, 0xbf], 'PowerShell source must use UTF-8 BOM');
  const crlfCount = (script.match(/\r\n/g) || []).length;
  const lfCount = (script.match(/\n/g) || []).length;
  assert.ok(crlfCount > 0, 'PowerShell source must use CRLF');
  assert.equal(lfCount, crlfCount, 'PowerShell source must not contain bare LF');
  assert.match(script, /^<#\r\n\[INPUT\]:/);
  assert.match(script, /\[OUTPUT\]:[\s\S]*\[POS\]:[\s\S]*\[PROTOCOL\]: 变更时更新此头部，然后检查 CLAUDE\.md/);
});

test('official MSI URL is accepted only by the frozen Windows 2.8.2 target hashes', () => {
  assert.equal(target.schemaVersion, 1);
  assert.equal(target.cavalryVersion, '2.8.2');
  assert.equal(target.qtVersion, '6.9.2');
  assert.equal(target.architecture, 'x86_64');
  assert.equal(target.msiSha256, '9cd24fb912c4797f4d39e7b154bd7c81e15ab79b01f87a672c7564e36e2f2059');
  assert.equal(Object.keys(target.files).length, 5);
  assert.ok(Object.hasOwn(target.files, 'Cavalry.exe'));
  assert.deepEqual(target.files, {
    'Cavalry.exe': '9d1d9f699f93069fd3a310ab00a1d4eb48b02021ab492fe6f78614eb20bfe148',
    'Api.dll': 'f2d5a3157cffed422612f0bff692f4ac4b0a2bd37d1e4eb5098af8407844e08f',
    'Core.dll': '7df55cd5289b631b78c590670368ddbb926bdb8288c2eacca9560a992614f882',
    'Qt6Core.dll': '11ed63ee3a9941a31f15ce752a369f4948affd42bcdff51269cacd0cc0bf388a',
    'qwindows.dll': '947f7b05847bdfd7e8d6cb683732d98ee22802ac8340b40e1db86211063a606a',
  });
  assert.notEqual(target.files['Cavalry.exe'], 'bad89abf30c67b2d2fb3c9d0a26c3cfda9b738164e11bca050ac54ad0e2783a1',
    'the previous Cavalry 2.8.0 executable must not remain an admitted target');
  assert.notEqual(target.files['Cavalry.exe'], '87689d8e7a37b2e2341cbf5c6327fd960afc65b8385ac35b170d71671961d9ad',
    'the previous Cavalry 2.8.1 executable must not remain an admitted target');
  assert.match(script, /\$target\.cavalryVersion -ne '2\.8\.2'/);
  assert.doesNotMatch(script, /2\.8\.1/);
  assert.doesNotMatch(script, /\$target\.cavalryVersion -ne '2\.8\.0'/);
  assert.match(script, /cavalry_native_windows_target\.json/);
  assert.match(script, /Get-FileHash -LiteralPath \$msiPath -Algorithm SHA256/);
  assert.match(script, /\$actualMsiSha256 -cne \$target\.msiSha256\.ToLowerInvariant\(\)/);
  assert.match(script, /foreach \(\$entry in \$targetFiles\)/);
  assert.match(script, /\$actualFileSha256 -cne \$entry\.Value\.ToLowerInvariant\(\)/);
  assert.match(script, /https:\/\/cavalry\.studio\/downloads\/latest\/Cavalry\.msi/);
  assert.doesNotMatch(script, /cavalry_native_target\.json|sourceSha256|japaneseSha256/,
    'catalog source hashes stay owned by the existing native resource bundle');
});

test('the MSI runs administrative extraction only under runner temp, never product installation', () => {
  assert.match(script, /GITHUB_ACTIONS -ne 'true'[\s\S]*?RUNNER_TEMP and GITHUB_ENV are required/);
  assert.match(script, /\$inputRoot = Join-Path \$runnerTemp /);
  assert.match(script, /cavalry-2\.8\.2-windows-inputs-/);
  assert.match(script, /TARGETDIR="\{2\}"/);
  assert.match(script, /Start-Process -FilePath \$msiexec -ArgumentList \$msiArguments -Wait -PassThru/);
  assert.match(script, /if \(\$msiProcess\.ExitCode -ne 0\)/);
  assert.match(script, /Get-ChildItem -LiteralPath \$extractRoot -Filter 'Cavalry\.exe' -File -Recurse/);
  assert.match(script, /Join-Path \$matchingRoots\[0\] 'assets'/);
  assert.match(script, /Join-Path \$assetsRoot 'MetaData'/);
  assert.match(script, /Join-Path \$assetsRoot 'Presets'/);
  assert.doesNotMatch(script, /\/i(?:\s|\")/i, 'the helper must not run msiexec install mode');
  assert.doesNotMatch(script, /Program Files|APPDATA|LOCALAPPDATA|Cavalry\.exe['\"]?\s+\/|Start-Process[^\r\n]*Cavalry\.exe/);
  assert.ok(script.indexOf("GITHUB_ACTIONS -ne 'true'") < script.indexOf('Invoke-WebRequest'));
});

test('Qt input uses the pinned aqt closure and exports only validated native build paths', () => {
  assert.match(script, /version\('aqtinstall'\) == '3\.3\.0'/);
  assert.match(script, /'install-qt', 'windows', 'desktop', '6\.9\.2', 'win64_msvc2022_64'/);
  assert.match(script, /'--archives', 'qtbase'/);
  assert.match(script, /mkspecs\\qconfig\.pri/);
  assert.match(script, /QT_VERSION\\s\*=\\s\*6\\\.9\\\.2/);
  assert.match(script, /AppendAllText\(\$githubEnvPath, \$environmentLines, \[System\.Text\.UTF8Encoding\]::new\(\$false\)\)/);
  assert.match(script, /CAVALRY_NATIVE_ASSETS_ROOT=\$assetsRoot/);
  assert.match(script, /CAVALRY_QT_PREFIX=\$qtPrefix/);
  assert.ok(script.indexOf('if ($qtVersionLines.Count') < script.indexOf('AppendAllText('),
    'GitHub environment paths must be written after SDK verification');
  assert.match(nativeBuilder, /parentEnvironment\.CAVALRY_NATIVE_ASSETS_ROOT/);
  assert.match(nativeBuilder, /parentEnvironment\.CAVALRY_QT_PREFIX/);
  assert.match(nativeBuilder, /production native resource generation/);
});

test('the syntax driver keeps its PowerShell file contract', () => {
  const bytes = fs.readFileSync(parserPath);
  const text = bytes.subarray(3).toString('utf8');

  assert.deepEqual([...bytes.subarray(0, 3)], [0xef, 0xbb, 0xbf], 'syntax driver must use UTF-8 BOM');
  const crlfCount = (text.match(/\r\n/g) || []).length;
  const lfCount = (text.match(/\n/g) || []).length;
  assert.ok(crlfCount > 0, 'syntax driver must use CRLF');
  assert.equal(lfCount, crlfCount, 'syntax driver must not contain bare LF');
  assert.match(text, /^<#\r\n\[INPUT\]:/);
  assert.match(text, /\[OUTPUT\]:[\s\S]*\[POS\]:[\s\S]*\[PROTOCOL\]: 变更时更新此头部，然后检查 CLAUDE\.md/);
  assert.match(text, /System\.Management\.Automation\.Language\.Parser\]::ParseFile/);
  assert.match(text, /\$parseErrors/);
  assert.deepEqual(productionPowerShellFiles.map(file => path.basename(file)), [
    'prepare_cavalry_28_windows_ci_inputs.ps1',
    'check_windows_nsis_install.ps1',
    'windows_native_pack.ps1',
    'windows_native_pack_contract.ps1',
  ]);
});

test('PowerShell parses production scripts and rejects each misplaced continuation without running them', {
  skip: process.platform === 'win32' || process.env.CAVALRY_I18N_PWSH ? false : 'requires a PowerShell host',
}, () => {
  function parse(file, expected, label) {
    const result = runPowerShellContract(parserPath, ['-Path', file]);
    assert.equal(result.status, expected, `${label}: ${result.stderr || result.command || file}`);
    if (expected && result.stderr !== undefined) assert.ok(result.stderr.includes(`${file}:`));
  }
  for (const file of productionPowerShellFiles) parse(file, 0, path.basename(file));
  const invalid = path.join(makeTempDir(), 'invalid.ps1');
  fs.writeFileSync(invalid, 'if ($true\n -or $false) {}\n');
  parse(invalid, 1, 'original broken continuation');
  const joins = [...script.matchAll(/ -(?:or|and)(?=\r?\n)/g)];
  assert.ok(joins.length > 0);
  for (const { 0: operator, index } of joins) {
    const suffix = script.slice(index + operator.length).trimStart();
    fs.writeFileSync(invalid, `\uFEFF${script.slice(0, index)}\r\n    ${operator} ${suffix}`);
    parse(invalid, 1, `misplaced ${operator} at offset ${index}`);
  }
});
