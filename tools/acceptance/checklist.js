#!/usr/bin/env node
/**
 * [INPUT]: 依赖schema2 case、source inventory与人工填写的整轮表单。
 * [OUTPUT]: 生成、逐条或批量记账、按ID核查并收口整轮表；提供scope迁移、父场景修订和路径包含判定。
 * [POS]: 离线验收入口；不执行产品，不替人工授予显示PASS。
 * 仅带场景修订归档的历史表沿用旧版帮助审批。
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { buildCatalog, sortCases } = require('./catalog.js');
const { migrateV1Run, amendV2ToolHelpRun, scopeInternals: scope } = require('./migration.js');
const {amendScenes,verifySceneScope}=require('./scene-scope.js');
const runsRoot = path.join(__dirname, 'runs');
const repoRoot = path.resolve(__dirname, '../..');
const {escapeCell: escape} = scope;
const readRecords = text => text.split('\n').filter(line => line.trim()).map(line => JSON.parse(line));
function isWithin(parent, child, pathModel = path) {
  const relative = pathModel.relative(pathModel.resolve(parent), pathModel.resolve(child));
  return relative === '' || (!pathModel.isAbsolute(relative) && relative !== '..' &&
    !relative.startsWith(`..${pathModel.sep}`));
}
function prepare({out, platform, candidate}) {
  out = path.resolve(out || path.join(runsRoot, new Date().toISOString().replace(/[:.]/g,'-')));
  const inRepo = isWithin(repoRoot,out);
  const inRuns = path.relative(runsRoot,out);
  if (inRepo && (inRuns === '' || !isWithin(runsRoot,out))) throw new Error('仓库内副本只能放tools/acceptance/runs/<本轮编号>');
  if (!['macos','windows','release'].includes(platform) || !candidate || !out) {
    throw new Error('需要out、platform(macos/windows/release)、candidate');
  }
  const catalog = buildCatalog();
  const cases = sortCases(scope.selected(catalog.cases, platform));
  const manifest = {...catalog, cases, platform, candidate, createdAt:new Date().toISOString()};
  const lines = ['# 整轮验收表', '', `平台：${platform}；候选：${escape(candidate)}`, '',
    '本轮只生成这一份整表。逐项填写；同一证据可引用多项。',
    'FAIL不得勾选。修复后在attempts.jsonl保留失败及修复复验记录，再更新本表。',
    'PASS/REUSE需证据；N/A需依据与说明，不等于通过。PENDING不得收口。',
    '详细预期、主项映射、源指纹见session.json。工具仅检查记录完整性。', ''];
  lines.push('## 44主项导航', '', '细项可关联多个主项；下面数量不相加，不代表验收次数。', '', '| 主项 | 范围 | 本轮关联细项 |', '| --- | --- | --- |');
  for (const master of catalog.masters) {
    const count=cases.filter(c=>c.masters.includes(master.id)).length;
    lines.push(`| ${master.id} ${escape(master.title)} | ${master.platform} | ${count || '另阶段交接'} |`);
  }
  let group;
  for (const c of cases) {
    const next = `${c.locale} / ${c.batch}`;
    if (next !== group) {
      lines.push('', `## ${next}`, '', '| 勾选 | ID | 检查项 | 结果 | 证据 | 说明 |', '| --- | --- | --- | --- | --- | --- |');
      group = next;
    }
    lines.push(`| [ ] | ${c.id} | ${escape(c.title)} | PENDING | | |`);
  }
  fs.mkdirSync(path.dirname(out), {recursive:true});
  fs.mkdirSync(out, {recursive:false});
  fs.writeFileSync(path.join(out,'session.json'), JSON.stringify(manifest,null,2)+'\n');
  fs.writeFileSync(path.join(out,'CHECKLIST.md'), lines.join('\n')+'\n');
  fs.writeFileSync(path.join(out,'attempts.jsonl'), '');
  return {cases:cases.length, out};
}
function check(out) {
  const manifest = JSON.parse(fs.readFileSync(path.join(out,'session.json'),'utf8'));
  if (manifest.schema !== 2) return {complete:false,counts:{},errors:['schema 1须先执行显式 migrate；检查器不会静默改写旧表']};
  const errors = [], counts = {};
  errors.push(...verifySceneScope(out,manifest));
  const current=buildCatalog({legacyHelpScope:Boolean(manifest.sceneScopeAmendment)});
  const selected=scope.selected(current.cases, manifest.platform);
  const canonical=items=>JSON.stringify([...items].sort((a,b)=>a.id.localeCompare(b.id)));
  if (!['macos','windows','release'].includes(manifest.platform) || canonical(selected)!==canonical(manifest.cases)) errors.push('目标目录或平台范围已变更，先对账，不得删项收口');
  if (JSON.stringify(current.pluginInventory)!==JSON.stringify(manifest.pluginInventory)) errors.push('插件source-key inventory已变化，先对账，不得删项收口');
  if (JSON.stringify(current.toolHelpInventory)!==JSON.stringify(manifest.toolHelpInventory)) errors.push('ToolHelp source-key inventory已变化，先对账，不得删项收口');
  if (JSON.stringify(current.sceneInventory)!==JSON.stringify(manifest.sceneInventory)) errors.push('场景观察索引已变化，先对账');
  if (JSON.stringify(current.sources)!==JSON.stringify(manifest.sources)) errors.push('目标源指纹已变化，须对账并生成新轮，复用未受影响证据');
  try {
    const attempts = readRecords(fs.readFileSync(path.join(out, 'attempts.jsonl'), 'utf8'));
    const {rows} = scope.parseChecklist(fs.readFileSync(path.join(out, 'CHECKLIST.md'), 'utf8'),
      manifest.cases, attempts, message => errors.push(message));
    for (const {result} of rows.values()) {
      if (scope.tableResult(result)) counts[result] = (counts[result] || 0) + 1;
    }
  } catch (error) {
    errors.push('验收记录不可读 ' + error.message);
  }
  return {complete:!errors.length && !counts.PENDING && !counts.FAIL, counts, errors};
}
// Validate every item in order before changing the journal or revoking the handoff.
function recordBatch({out, records}) {
  if (!Array.isArray(records) || !records.length) throw new Error('需要非空复验记录');
  const read = name => scope.readRegularFile(path.join(out, name)).bytes.toString('utf8');
  const manifest = JSON.parse(read('session.json'));
  if (manifest.schema !== 2) throw new Error('schema 1只读；先显式执行migrate，不在旧表记账');
  const reject = message => { throw new Error(message); };
  const table = read('CHECKLIST.md').split('\n');
  const rows = scope.parseRows(table, manifest.cases, reject);
  const history = read('attempts.jsonl');
  const {failures, byId} = scope.indexAttempts(manifest.cases, readRecords(history), reject);
  const updates = new Set();
  const lines = Array.from(records, ({id, result, evidence, note = '', candidate, fix = '', impact = ''}) => {
    const row = rows.get(id);
    if (!row) throw new Error('未知检查项 ' + id);
    if (!scope.attemptResult(result) || !scope.filled(evidence) || !scope.filled(candidate) ||
        ![note, fix, impact].every(value => typeof value === 'string'))
      throw new Error('结果、证据和实际候选不能为空 ' + id);
    if (['REUSE', 'N/A'].includes(result) && !scope.filled(note)) throw new Error('复用或不适用需说明依据 ' + id);
    if (!updates.has(id) && row.result === 'FAIL' && result !== 'FAIL' &&
        byId.get(id).at(-1)?.attempt.result !== 'FAIL') throw new Error('请先记录表中未留档的失败 ' + id);
    const attempt = {id, at: new Date().toISOString(), candidate, result, evidence, note, fix, impact};
    const next = scope.nextFailure(failures.get(id), attempt);
    if (result !== 'FAIL' && !scope.canRetire(result, next))
      throw new Error('失败项须修复、记录影响范围并实际复验PASS ' + id);
    failures.set(id, next);
    updates.add(id);
    const end = table[row.index].endsWith('\r') ? '\r' : '';
    table[row.index] = `| [${result === 'FAIL' ? ' ' : 'x'}] | ${id} | ${row.title} | ${result} | ${escape(evidence)} | ${escape(note)} |${end}`;
    return JSON.stringify(attempt);
  });

  const file = path.join(out, 'CHECKLIST.md');
  const staged = file + '.' + require('node:crypto').randomUUID() + '.tmp';
  const fd = fs.openSync(staged, 'wx', fs.statSync(file).mode & 0o777);
  try {
    try { fs.writeFileSync(fd, table.join('\n')); } finally { fs.closeSync(fd); }
    fs.rmSync(path.join(out, 'HANDOFF.md'), {force: true});
    const separator = history && !history.endsWith('\n') ? '\n' : '';
    fs.appendFileSync(path.join(out, 'attempts.jsonl'), separator + lines.join('\n') + '\n');
    fs.renameSync(staged, file);
  } finally {
    fs.rmSync(staged, {force: true});
  }
  return {recorded: lines.length, cases: updates.size};
}

function record(options) {
  recordBatch({out: options.out, records: [options]});
  return {id: options.id, result: options.result};
}
function closeout(out) {
  const status=check(out);
  if (!status.complete) throw new Error(`不可收口：${JSON.stringify(status)}`);
  const manifest=JSON.parse(fs.readFileSync(path.join(out,'session.json'),'utf8'));
  const next=manifest.platform==='macos'?'Windows平台整轮验收':manifest.platform==='windows'?'三平台编译/产物及发布授权核对':'确认发布后实际下载证据';
  fs.writeFileSync(path.join(out,'HANDOFF.md'),[
    '# 本轮交接账', '', `平台：${manifest.platform}`, `起始候选：${manifest.candidate}`,
    `记录统计：${JSON.stringify(status.counts)}`, '',
    '本账表示表单已收齐，不自动证明证据真实或允许发布。',
    '修复后的候选、影响范围与复验记录见attempts.jsonl。',
    'N/A仍是不适用，不计作实际通过；REUSE需人工确认适用性。',
    `下一阶段：${next}。不继承本平台实机PASS。`,
    '交接整轮目录；截图、日志和填写副本不提交Git。',''
  ].join('\n'));
  return {complete:true,handoff:path.join(out,'HANDOFF.md')};
}
if (require.main===module) {
  try {
    const [command,...args]=process.argv.slice(2), options={};
    for (let i=0;i<args.length;i+=2) options[args[i].replace(/^--/,'')]=args[i+1];
    const commands = new Map([
      ['prepare', prepare], ['record', record],
      ['record-batch', ({out, file}) => recordBatch({out, records: readRecords(fs.readFileSync(file, 'utf8'))})],
      ['migrate', ({out}) => migrateV1Run(out)], ['amend-scenes', ({out}) => amendScenes(out)],
      ['amend-toolhelp', ({out}) => amendV2ToolHelpRun(out)],
      ['check', ({out}) => check(out)], ['closeout', ({out}) => closeout(out)],
    ]);
    const result = commands.get(command)?.(options);
    if (!result) throw new Error('prepare --out <新目录> --platform macos|windows|release --candidate <候选标识>；migrate --out <已有schema1目录>；amend-toolhelp --out <已有schema2目录>；amend-scenes --out <已有schema2目录>；record --out <本轮目录> --id <细项> --result PASS|FAIL|REUSE|N/A --candidate <实际候选> --evidence <证据>；record-batch --out <本轮目录> --file <JSONL>；check/closeout --out <本轮目录>');
    process.stdout.write(JSON.stringify(result,null,2)+'\n');
    if (command==='check' && !result.complete) process.exitCode=1;
  } catch(error) { process.stderr.write(error.message+'\n'); process.exitCode=1; }
}
module.exports={prepare,check,record,recordBatch,closeout,migrateV1Run,amendV2ToolHelpRun,amendScenes,isWithin};
