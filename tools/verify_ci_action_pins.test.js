#!/usr/bin/env node
/**
 * [INPUT]: verify_ci_action_pins.js 与临时复制的 workflow/policy/requirements/toolchain inputs
 * [OUTPUT]: 证明 baseline 通过，同时拒绝 unknown/wrong-SHA action、floating Rust setup、toolchain manifest/file 漂移与绕过预编译 cargo-audit 摘要或版本核验
 * [POS]: GitHub Actions exact name+SHA allowlist 的离线回归测试；固定 runner 回归拒绝退役镜像，npm 回归拒绝缺失、错序和条件漂移，Windows Python拒绝Launcher绕开固定解释器。
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const YAML = require('yaml');

const root = path.resolve(__dirname, '..');
const verifier = path.join(root, 'tools/verify_ci_action_pins.js');
const inputs = [
  '.github/workflows/build.yml',
  'tools/ci_action_pins.json',
  'tools/dependency_vulnerability_gate.json',
  'tools/verify_runner_image.js',
  'requirements-ci.in',
  'requirements-ci.txt',
  'requirements-audit.in',
  'requirements-audit.txt',
  'rust-toolchain.toml',
];

function fixture() {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'cavalry-action-pins-'));
  for (const relative of inputs) {
    const destination = path.join(temp, relative);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.copyFileSync(path.join(root, relative), destination);
  }
  return temp;
}
function run(cwd) { return spawnSync(process.execPath, [verifier], { cwd, encoding: 'utf8' }); }

test('every Node setup installs and verifies pinned npm before later steps', () => {
  const mutations = [
    (steps, index) => steps.splice(index + 1, 1),
    (steps, index) => { steps[index + 1].run = steps[index + 1].run.replace('npm@', 'npm@0.'); },
    (steps, index) => { steps[index + 1].run = steps[index + 1].run.split('\n')[0]; },
    (steps, index) => { steps[index + 1].if = '${{ false }}'; },
    (steps, index) => { steps[index + 1]['continue-on-error'] = true; },
    (steps, index) => { steps[index + 1].shell = 'pwsh'; },
    (steps, index) => steps.splice(index + 2, 0, steps.splice(index + 1, 1)[0]),
  ];
  for (const mutate of mutations) {
    const temp = fixture();
    try {
      const workflowPath = path.join(temp, '.github/workflows/build.yml');
      const workflow = YAML.parse(fs.readFileSync(workflowPath, 'utf8'));
      const pins = JSON.parse(fs.readFileSync(path.join(temp, 'tools/ci_action_pins.json'), 'utf8'));
      for (const job of Object.values(workflow.jobs)) {
        for (let index = 0; index < (job.steps || []).length; index += 1) {
          const step = job.steps[index];
          if (!step.uses?.startsWith('actions/setup-node@')) continue;
          const install = {
            name: 'Install pinned npm',
            ...(step.if === undefined ? {} : { if: step.if }),
            shell: 'bash',
            run: `npm install --global npm@${pins.node.npmVersion} --registry=https://registry.npmjs.org\ntest "$(npm --version)" = "${pins.node.npmVersion}"`,
          };
          if (job.steps[index + 1]?.name === install.name) job.steps[index + 1] = install;
          else job.steps.splice(index + 1, 0, install);
          index += 1;
        }
      }
      fs.writeFileSync(workflowPath, YAML.stringify(workflow, { lineWidth: 0 }));
      const baseline = run(temp);
      assert.equal(baseline.status, 0, baseline.stderr || baseline.stdout);
      // ---- 仅破坏 Windows：其他 job 的正确安装不能抵扣 ----
      const steps = workflow.jobs.windows_check.steps;
      const index = steps.findIndex((step) => step.uses?.startsWith('actions/setup-node@'));
      assert.ok(index >= 0);
      mutate(steps, index);
      fs.writeFileSync(workflowPath, YAML.stringify(workflow, { lineWidth: 0 }));
      const result = run(temp);
      assert.notEqual(result.status, 0, 'broken npm setup must fail closed');
      assert.match(result.stderr, /windows_check.*must immediately install and verify npm/);
    } finally { fs.rmSync(temp, { recursive: true, force: true }); }
  }
});

test('injector runner must retain the supported macOS 15 pin', () => {
  const temp = fixture();
  try {
    const workflowPath = path.join(temp, '.github/workflows/build.yml');
    const workflow = fs.readFileSync(workflowPath, 'utf8');
    assert.match(workflow, /runs-on: macos-15\b/);
    fs.writeFileSync(workflowPath, workflow.replace('runs-on: macos-15', 'runs-on: macos-14'));
    const result = run(temp);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /missing fixed runner label macos-15/);
  } finally { fs.rmSync(temp, { recursive: true, force: true }); }
});

test('action gate is an exact action-name and SHA allowlist, not a generic 40-char check', () => {
  const temp = fixture();
  try {
    const baseline = run(temp);
    assert.equal(baseline.status, 0, baseline.stderr || baseline.stdout);
    const workflowPath = path.join(temp, '.github/workflows/build.yml');
    const baselineWorkflow = fs.readFileSync(workflowPath, 'utf8');
    fs.writeFileSync(
      workflowPath,
      baselineWorkflow.replace(
        /(      - name: Set up pinned Python for build-closure audit)/,
        '      - uses: attacker/owned-action@0000000000000000000000000000000000000000\n$1'
      )
    );
    const unknown = run(temp);
    assert.notEqual(unknown.status, 0);
    assert.match(unknown.stderr, /not present in the exact allowlist/);

    fs.writeFileSync(workflowPath, baselineWorkflow.replace(
      /actions\/checkout@[0-9a-f]{40}/,
      'actions/checkout@0000000000000000000000000000000000000000'
    ));
    const wrongSha = run(temp);
    assert.notEqual(wrongSha.status, 0);
    assert.match(wrongSha.stderr, /expected allowlisted SHA/);
  } finally { fs.rmSync(temp, { recursive: true, force: true }); }
});

test('every Rust setup and rust-toolchain.toml must match the exact manifest channel', () => {
  const temp = fixture();
  try {
    const workflowPath = path.join(temp, '.github/workflows/build.yml');
    const workflow = fs.readFileSync(workflowPath, 'utf8');
    fs.writeFileSync(workflowPath, workflow.replaceAll("toolchain: '1.100.1'", 'toolchain: stable'));
    const floating = run(temp);
    assert.notEqual(floating.status, 0);
    assert.match(floating.stderr, /must declare exactly toolchain: '1\.100\.1'/);

    fs.writeFileSync(workflowPath, workflow);
    fs.writeFileSync(
      path.join(temp, 'rust-toolchain.toml'),
      fs.readFileSync(path.join(temp, 'rust-toolchain.toml'), 'utf8').replace('1.100.1', 'stable')
    );
    const fileDrift = run(temp);
    assert.notEqual(fileDrift.status, 0);
    assert.match(fileDrift.stderr, /must declare exactly channel = "1\.100\.1"/);

    fs.copyFileSync(path.join(root, 'rust-toolchain.toml'), path.join(temp, 'rust-toolchain.toml'));
    const pinsPath = path.join(temp, 'tools/ci_action_pins.json');
    const pins = JSON.parse(fs.readFileSync(pinsPath, 'utf8'));
    pins.rust.channel = 'stable';
    fs.writeFileSync(pinsPath, `${JSON.stringify(pins, null, 2)}\n`);
    const manifestDrift = run(temp);
    assert.notEqual(manifestDrift.status, 0);
    assert.match(manifestDrift.stderr, /must exactly pin Rust 1\.100\.1/);
  } finally { fs.rmSync(temp, { recursive: true, force: true }); }
});

test('cargo-audit prebuilt archive fails closed without checksum and version checks', () => {
  for (const [before, after] of [
    ['sha256sum --check --strict', 'true'],
    ['.cargoAudit.binary.sha256', '.cargoAudit.untrustedSha256'],
    ['test "$("$cargo_tool_root/bin/cargo-audit" --version)" = "cargo-audit $cargo_audit_version"', 'true'],
    ['tar -xzf "$cargo_tool_root/archive.tgz"', 'cargo install cargo-audit'],
    ['git init "$advisory_db"', 'cargo install cargo-audit\n          git init "$advisory_db"'],
  ]) {
    const temp = fixture();
    try {
      const workflowPath = path.join(temp, '.github/workflows/build.yml');
      const workflow = fs.readFileSync(workflowPath, 'utf8');
      assert.ok(workflow.includes(before));
      fs.writeFileSync(workflowPath, workflow.replace(before, after));
      const result = run(temp);
      assert.notEqual(result.status, 0);
      assert.match(result.stderr, /cargo-audit/);
    } finally { fs.rmSync(temp, { recursive: true, force: true }); }
  }
});

test('Windows Python commands consume the setup-python PATH instead of the Launcher', () => {
  for (const command of [undefined, 'py']) {
    const temp = fixture();
    try {
      const workflowPath = path.join(temp, '.github/workflows/build.yml');
      const workflow = fs.readFileSync(workflowPath, 'utf8');
      fs.writeFileSync(workflowPath, workflow.replace('      PYTHON: python\n',
        command === undefined ? '' : `      PYTHON: ${command}\n`));
      const result = run(temp);
      assert.notEqual(result.status, 0, 'a declared setup version must also be consumed by Python helpers');
      assert.match(result.stderr, /Windows Python commands must use setup-python through PYTHON=python/);
    } finally { fs.rmSync(temp, { recursive: true, force: true }); }
  }
});

test('Node and Python pins belong to their own setup steps, not global decoy counts', () => {
  for (const fixtureCase of [
    {
      mutate(workflow) {
        return workflow
          .replace("python-version: '3.14.11'", "python-version: '3.13.0'")
          .replace('node-version: 24.24.0', "node-version: 24.24.0\n          python-version: '3.14.11'");
      },
      expected: /actions\/setup-python step .*python-version: '3\.14\.11'/,
    },
    {
      mutate(workflow) {
        return workflow
          .replace('node-version: 24.24.0', 'node-version: 23.0.0')
          .replace("python-version: '3.14.11'", "python-version: '3.14.11'\n          node-version: 24.24.0");
      },
      expected: /actions\/setup-node step .*node-version: '24\.24\.0'/,
    },
  ]) {
    const temp = fixture();
    try {
      const workflowPath = path.join(temp, '.github/workflows/build.yml');
      fs.writeFileSync(
        workflowPath,
        fixtureCase.mutate(fs.readFileSync(workflowPath, 'utf8'))
      );
      const result = run(temp);
      assert.notEqual(result.status, 0);
      assert.match(result.stderr, fixtureCase.expected);
    } finally { fs.rmSync(temp, { recursive: true, force: true }); }
  }
});

test('an unnamed setup action is still a distinct step and cannot use default runtime inputs', () => {
  const temp = fixture();
  try {
    const workflowPath = path.join(temp, '.github/workflows/build.yml');
    const workflow = fs.readFileSync(workflowPath, 'utf8');
    const pins = JSON.parse(fs.readFileSync(path.join(temp, 'tools/ci_action_pins.json'), 'utf8'));
    const unnamed = `      - uses: actions/setup-python@${pins.actions['actions/setup-python'].sha}\n`;
    fs.writeFileSync(
      workflowPath,
      workflow.replace(/(      - name: Set up pinned Python for build-closure audit)/, `${unnamed}$1`)
    );
    const result = run(temp);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /actions\/setup-python step .*python-version: '3\.14\.11'.*none/);
  } finally { fs.rmSync(temp, { recursive: true, force: true }); }
});

test('a setup step whose first key is if is still isolated from the preceding pinned step', () => {
  const temp = fixture();
  try {
    const workflowPath = path.join(temp, '.github/workflows/build.yml');
    const workflow = fs.readFileSync(workflowPath, 'utf8');
    const pins = JSON.parse(fs.readFileSync(path.join(temp, 'tools/ci_action_pins.json'), 'utf8'));
    const conditional = [
      '      - if: ${{ always() }}',
      `        uses: actions/setup-python@${pins.actions['actions/setup-python'].sha}`,
      '',
    ].join('\n');
    fs.writeFileSync(
      workflowPath,
      workflow.replace(/(      - name: Set up pinned Python for build-closure audit)/, `${conditional}$1`)
    );
    const result = run(temp);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /actions\/setup-python step .*python-version: '3\.14\.11'.*none/);
  } finally { fs.rmSync(temp, { recursive: true, force: true }); }
});

test('flow-mapping and quoted uses keys are parsed by the exact action allowlist', () => {
  for (const injected of [
    "      - { uses: attacker/owned-action@0000000000000000000000000000000000000000 }\n",
    "      - 'uses': attacker/owned-action@0000000000000000000000000000000000000000\n",
  ]) {
    const temp = fixture();
    try {
      const workflowPath = path.join(temp, '.github/workflows/build.yml');
      const workflow = fs.readFileSync(workflowPath, 'utf8');
      fs.writeFileSync(
        workflowPath,
        workflow.replace(/(      - name: Set up pinned Python for build-closure audit)/, `${injected}$1`)
      );
      const result = run(temp);
      assert.notEqual(result.status, 0);
      assert.match(result.stderr, /not present in the exact allowlist/);
    } finally { fs.rmSync(temp, { recursive: true, force: true }); }
  }
});

