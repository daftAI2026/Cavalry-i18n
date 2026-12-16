/**
 * [INPUT]: Windows guard生成器、production manifest形状及冻结17目录。
 * [OUTPUT]: 逐目录替换与置换、逐语言凭据类型和长度边界、preview及不完整投影拒绝回归。
 * [POS]: 构建期降噪证明的离线合同；不读真实用户包或安装目录。
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {renderGuard}=require('./native_windows_catalog_warning_guard');
const target=require('./cavalry_native_target.json');
const {catalogs}=target;
function fixture(){
  return {manifest:{kind:'production-2.8',cavalryVersion:target.cavalryVersion,nativeKeys:1,complete:true,packs:Object.fromEntries(
    ['zh-Hans','zh-Hant','ja_JP'].map(language=>[language,{nativeLocale:language==='ja_JP'?'ja':language,
      sha256:'a'.repeat(64),bytes:100,reviewed:1,preserved:0,vendor:0,missing:0}]))}};
}
test('guard binds all 17 official catalogs and exact three production pack identities',()=>{
  const text=renderGuard(fixture(),catalogs);
  assert.match(text,/"ja_JP","ja","a{64}",100/);
  for(const row of catalogs)assert.ok(text.includes(JSON.stringify(row.id)));
});
for(const [name,mutate] of [
  ['preview',value=>{value.manifest.kind='development-preview';}],
  ['incomplete',value=>{value.manifest.complete=false;value.manifest.packs['zh-Hans'].reviewed=0;value.manifest.packs['zh-Hans'].missing=1;}],
])test(`guard refuses ${name}`,()=>{const value=fixture();mutate(value);assert.throws(()=>renderGuard(value,catalogs));});
test('only permutations of the complete target catalog set are admissible',()=>{
  for(const i of catalogs.keys()){
    const rows=[...catalogs.slice(i),...catalogs.slice(0,i)];
    assert.doesNotThrow(()=>renderGuard(fixture(),rows));
    assert.throws(()=>renderGuard(fixture(),rows.slice(1)));
    const sparse=rows.slice();
    delete sparse[i];
    assert.throws(()=>renderGuard(fixture(),sparse));
    for(const id of ['../evil','Unapproved Catalog',rows[1].id,rows[0].id.toLowerCase()]){
      assert.throws(()=>renderGuard(fixture(),[{id},...rows.slice(1)]));
    }
  }
});
test('all languages require a scalar digest, exact locale and bounded byte length',()=>{
  const limit=4*1024*1024;
  for(const language of Object.keys(fixture().manifest.packs)){
    const render=changes=>{
      const bundle=fixture();
      Object.assign(bundle.manifest.packs[language],changes);
      return renderGuard(bundle,catalogs);
    };
    for(const bytes of [1,limit])assert.doesNotThrow(()=>render({bytes}));
    for(const bytes of [0,-1,0.5,limit+1,'100'])assert.throws(()=>render({bytes}));
    for(const sha256 of [undefined,['a'.repeat(64)],'a'.repeat(63),'A'.repeat(64),'g'.repeat(64)])
      assert.throws(()=>render({sha256}));
    assert.throws(()=>render({nativeLocale:'ja-JP'}));
  }
});
