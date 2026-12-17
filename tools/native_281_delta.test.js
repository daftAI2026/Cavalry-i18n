/**
 * [INPUT]: 2.8.0历史审批、历史2.8.1目标快照与2.8.2生产目标的三语增量。
 * [OUTPUT]: 验证两次增量的源绑定、删除、文件菜单与提示语义、升级消息和未变译文复用边界。
 * [POS]: 原生版本增补行为合同，不授实屏或字体PASS。
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { approvedEntries } = require('../languages/native/approved_modules');
const delta = require('../languages/native/release_2_8_1_delta');
const { assertNativeTranslationFormat } = require('./native_translation_format');

const legacy = approvedEntries('2.8.0');
const current = approvedEntries('2.8.1');
const legacyByKey = new Map(legacy.map(row => [row.key, row]));
const currentByKey = new Map(current.map(row => [row.key, row]));
const deltaByKey = new Map(delta.entries.map(row => [row.key, row]));
const removedByKey = new Map(delta.removedEntries.map(row => [row.key, row]));

test('2.8.1 delta is source-bound to its release snapshot and has full three-locale format coverage', () => {
  const targetPath = path.resolve(__dirname, 'fixtures/cavalry_native_target_2_8_1.json');
  const targetBytes = fs.readFileSync(targetPath);
  const target = JSON.parse(targetBytes);
  const targetSha256 = crypto.createHash('sha256').update(targetBytes).digest('hex');

  assert.equal(delta.provenance.cavalryVersion, '2.8.1');
  assert.equal(delta.provenance.targetPath, 'tools/cavalry_native_target.json');
  assert.equal(delta.provenance.targetSha256, targetSha256);
  assert.equal(target.cavalryVersion, '2.8.1');
  assert.equal(target.nativeKeys, 10468);

  const targetCatalogs = new Map(target.catalogs.map(row => [row.id, row]));
  assert.deepEqual(delta.provenance.sourceCatalogs.map(row => row.catalogId).sort(), [
    'Definitions/Translation/appStrings',
    'Definitions/Translation/nodeStrings',
  ]);
  for (const row of delta.provenance.sourceCatalogs) {
    const catalog = targetCatalogs.get(row.catalogId);
    assert.ok(catalog, `delta catalog exists in current target: ${row.catalogId}`);
    assert.equal(row.sourcePath, catalog.source);
    assert.equal(row.sourceSha256, catalog.sourceSha256);
    assert.equal(row.japanesePath, catalog.japanese);
    assert.equal(row.japaneseSha256, catalog.japaneseSha256);
  }

  assert.equal(delta.entries.length, 33);
  assert.equal(deltaByKey.size, 33);
  assert.equal(delta.removedEntries.length, 12);
  assert.equal(removedByKey.size, 12);
  for (const row of delta.entries) {
    assert.ok(row.key);
    assert.equal(typeof row.source, 'string');
    assert.ok(Array.isArray(row.notes));
    assert.ok(Array.isArray(row.fieldPath));
    assert.ok(targetCatalogs.has(row.catalogId));
    assert.notEqual(row.dontTranslate, true);
    assert.deepEqual(Object.keys(row.translations).sort(), ['ja_JP', 'zh-Hans', 'zh-Hant']);
    for (const locale of ['zh-Hans', 'zh-Hant', 'ja_JP']) {
      assert.deepEqual(Object.keys(row.translations[locale]).sort(), ['decision', 'text']);
      assert.equal(row.translations[locale].decision, 'translate');
      assertNativeTranslationFormat(row.source, row.translations[locale].text);
    }
  }
});

test('2.8.1 production replaces changed-source and metadata rows, adds seven keys, and removes twelve absent approvals', () => {
  const sourceChanged = [];
  const metadataChanged = [];
  const added = [];

  for (const row of delta.entries) {
    const previous = legacyByKey.get(row.key);
    if (!previous) added.push(row.key);
    else if (previous.source !== row.source) sourceChanged.push(row.key);
    else metadataChanged.push(row.key);
  }

  assert.equal(sourceChanged.length, 22);
  assert.equal(metadataChanged.length, 4);
  assert.equal(added.length, 7);
  assert.equal(delta.provenance.migration.sourceChanged, 22);
  assert.equal(delta.provenance.migration.metadataChanged, 4);
  assert.equal(delta.provenance.migration.newKeys, 7);
  assert.equal(delta.provenance.migration.removedKeys, 12);
  assert.equal(delta.provenance.migration.unapprovedDontTranslate, 95);

  for (const row of delta.entries) {
    assert.ok(currentByKey.has(row.key), `current target includes delta key ${row.key}`);
    assert.equal(currentByKey.get(row.key), row);
  }
  for (const row of delta.removedEntries) {
    assert.deepEqual(row.source, legacyByKey.get(row.key)?.source);
    assert.ok(!currentByKey.has(row.key), `current target drops removed key ${row.key}`);
  }

  assert.equal(legacy.length, 10753);
  assert.equal(current.length, 10748);
  assert.equal(new Set(current.map(row => row.key)).size, current.length);
});

test('2.8.0 remains the default and other target versions fail closed', () => {
  assert.deepEqual(approvedEntries(), approvedEntries('2.8.0'));
  assert.equal(approvedEntries().length, 10753);
  assert.throws(() => approvedEntries('2.7.2'), /unsupported native approval target/);
  assert.throws(() => approvedEntries('2.8.3'), /unsupported native approval target/);
});

test('2.8.2 keeps untouched approvals, replaces onboarding and migrates all eight subtitle keys', () => {
  const update = require('../languages/native/release_2_8_2_delta');
  const bytes = fs.readFileSync(path.resolve(__dirname, 'cavalry_native_target.json'));
  assert.equal(update.provenance.targetSha256, crypto.createHash('sha256').update(bytes).digest('hex'));
  const next = approvedEntries('2.8.2');
  const byKey = new Map(next.map(row => [row.key, row]));
  const display = require('../languages/native/display_2_8_2');
  const replaced = new Set(display.entries.map(row => row.key));
  assert.equal(next.length, 10771);
  assert.equal(byKey.size, next.length);
  assert.equal(update.entries.length, 25);
  assert.equal(update.removedEntries.length, 8);
  assert.equal(byKey.has('upgrade.aiAccess.blockedTitle'), false);
  const removed = new Set(update.removedEntries.map(row => row.key));
  for (const row of update.removedEntries) {
    assert.equal(currentByKey.get(row.key).source, row.source);
    assert.deepEqual(currentByKey.get(row.key).notes, row.notes);
    assert.ok(!byKey.has(row.key));
    assert.ok(byKey.has(row.key.replace(':subtitleExtractor', ':subtitle')));
  }
  for (const row of current) {
    if (!removed.has(row.key) && !replaced.has(row.key) && row.key !== 'onboarding.firstLaunch.step0.title') {
      assert.equal(byKey.get(row.key), row);
    }
  }
  assert.equal(byKey.get('onboarding.firstLaunch.step0.title').source, 'Let’s look around');
  for (const row of [...update.entries, ...display.entries]) {
    assert.equal(byKey.get(row.key), row);
    for (const locale of ['zh-Hans', 'zh-Hant', 'ja_JP']) {
      const { decision, text } = row.translations[locale];
      assert.equal(decision, 'translate');
      assert.notEqual(text, row.source);
      assertNativeTranslationFormat(row.source, text);
    }
  }
});

test('2.8.2 update notices and AI upgrade copy use the local feature names', () => {
  const rows = new Map(approvedEntries('2.8.2').map(row => [row.key, row]));
  for (const locale of ['zh-Hans', 'zh-Hant', 'ja_JP']) {
    const text = key => rows.get(key).translations[locale].text;
    assert.ok(text('upgrade.aiAccess.bullet.vectorGeneration').includes(text('aiStudio.mode.imageToLayers')));
    for (const key of ['messageBar.updateAvailable', 'messageBar.betaAvailable']) {
      assert.match(text(key), /🥳$/u);
      assert.doesNotMatch(text(key), /Update|Available|Beta/i);
    }
    for (const key of ['file.dialog.newerVersionMessage', 'sceneFile.dialog.cannotSaveMessage', 'licence.dialog.proRequiredMessage']) {
      assert.equal(text(key).split('{0}').length, 2);
    }
  }
});

test('2.8.2 menu and hint edits preserve identity, control names and vendor Japanese', () => {
  const next = new Map(approvedEntries('2.8.2').map(row => [row.key, row]));
  const terms = {
    'menu.file.openRecent': ['场景', '場景', 'シーン'],
    'menu.file.incrementAndSave': ['版本号', '版本號', 'バージョン番号'],
    'menu.file.restoreAutosave': ['自动备份', '自動備份', 'バックアップ'],
    'menu.file.saveAsEncrypted': ['加密文件...', '加密檔案...', '暗号化'],
    'onboarding.connectionBasics.step2.body': ['<b>位置 X</b>', '<b>位置 X</b>', 'Position X'],
    'attrInfo:voxelizeDistribution.size': ['体素', '體素', 'ボクセル'],
  };
  for (const [key, expected] of Object.entries(terms)) {
    const old = currentByKey.get(key);
    const { translations, ...identity } = next.get(key);
    assert.deepEqual({ ...identity, translations: old.translations }, old);
    assert.ok(!identity.dontTranslate);
    if (identity.vendorJapanese && identity.vendorJapanese !== identity.source) {
      assert.equal(translations.ja_JP.text, identity.vendorJapanese);
    }
    for (const [i, locale] of ['zh-Hans', 'zh-Hant', 'ja_JP'].entries()) {
      const { text } = translations[locale];
      assert.ok(text.includes(expected[i]), key + '/' + locale);
      assert.doesNotMatch(text, /在在|ボクセルセル/);
      assert.equal(text.endsWith('...'), identity.source.endsWith('...'));
    }
  }
});
