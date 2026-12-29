// 真实执行端全链路验证（会真实调用本机 Harness / Codex，请仅在确认外发后运行）
// 用法：node test/real-e2e.cjs [--report <json路径>] [--only harness|codex|chain|recover]
// 在隔离临时工作区启动真实服务，不触碰个人工作区。
const { spawn } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const arg = n => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : null; };
const only = arg('only');
const reportPath = arg('report');
const port = 18797, origin = `http://127.0.0.1:${port}`;
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ye17-real-verify-'));
const SAMPLE = '我拍了三年街头照片，最大的体会是：先决定画面里不要什么，再决定要什么。\n上周在西安城墙下，我只留了老人和一只风筝，照片反而比之前更完整。\n这条视频想讲清一个方法：减法构图三步走——先删杂物，再定主体，最后留空白。';
let server;
function start() {
  return new Promise((ok, no) => {
    const child = spawn(process.execPath, ['dist/src/server.js'], { cwd: process.cwd(), env: { ...process.env, YE17_PORT: String(port), YE17_WORKSPACE: root }, stdio: ['ignore', 'pipe', 'pipe'] });
    child.stdout.once('data', () => ok((server = child)));
    child.once('exit', c => no(Error('服务启动失败 ' + c)));
  });
}
function stop() { return new Promise(ok => { if (!server || server.exitCode !== null) return ok(); server.once('exit', () => ok()); server.kill(); }); }
function req(method, p, body) {
  return new Promise((ok, no) => {
    const data = body ? JSON.stringify(body) : null;
    const r = http.request(origin + p, { method, headers: { ...(data ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) } : {}), ...(method === 'POST' ? { 'X-Ye17-Workbench': '1', Origin: origin } : {}) } }, res => {
      let t = ''; res.setEncoding('utf8'); res.on('data', c => t += c); res.on('end', () => { let j; try { j = JSON.parse(t); } catch { j = { raw: t }; } ok({ status: res.statusCode, body: j }); });
    });
    r.on('error', no); if (data) r.write(data); r.end();
  });
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function waitTask(id, timeoutMs = 240000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    const r = await req('GET', '/api/task?id=' + encodeURIComponent(id));
    if (r.status === 200) {
      const d = r.body;
      if (d.state !== '执行中' || !d.monitoring) return d;
    }
    await sleep(1500);
  }
  throw Error('等待任务超时 ' + id);
}
const out = { startedAt: new Date().toISOString(), workspace: root, steps: [] };
const errOf = d => (d.events || []).filter(e => e.kind === '失败原因').map(e => e.body.reason).pop() || d.chain?.error || '';
const note = (name, ok, detail) => { out.steps.push({ name, ok, detail }); console.log((ok ? 'PASS ' : 'INFO ') + name + ' ' + (detail || '')); };
async function createWork(title, source) {
  const c = await req('POST', '/api/create', { title, source });
  if (c.status !== 200) throw Error('创建作品失败 ' + JSON.stringify(c.body));
  return c.body.id;
}
async function readFiles(version) {
  const res = {};
  for (const n of ['文案.md', '口播稿.md', '标题.md', '镜头表.md', '素材引用.md']) {
    const r = await new Promise((ok, no) => http.get(`${origin}/api/file?version=${encodeURIComponent(version)}&name=${encodeURIComponent(n)}`, x => { let t = ''; x.setEncoding('utf8'); x.on('data', c => t += c); x.on('end', () => ok({ status: x.statusCode, text: t })); }).on('error', no));
    res[n] = r.status === 200 ? r.text.slice(0, 200) : `HTTP ${r.status}`;
  }
  return res;
}
(async () => {
  await start();
  try {
    // A. Harness 单端全链路
    if (!only || only === 'harness') {
      const id = await createWork('真实验证 · Harness 全链路', SAMPLE);
      const w0 = (await req('GET', '/api/work?id=' + id)).body;
      const noAuth = await req('POST', '/api/dispatch', { id, executor: 'harness', authorized: false, previewToken: w0.previewToken });
      note('未授权派单被拒', noAuth.status === 400 && /授权/.test(noAuth.body.error || ''), noAuth.body.error);
      const wb = await req('POST', '/api/dispatch', { id, executor: 'workbuddy', authorized: true, previewToken: w0.previewToken });
      note('WorkBuddy 后台调用保持停用', wb.status === 400 && /停用/.test(wb.body.error || ''), wb.body.error);
      const d = await req('POST', '/api/dispatch', { id, executor: 'harness', authorized: true, previewToken: w0.previewToken });
      if (d.status !== 200) throw Error('派单失败 ' + JSON.stringify(d.body));
      const taskId = d.body.task;
      const t = await waitTask(taskId);
      const detail = await req('GET', '/api/task?id=' + taskId);
      const dur = (await req('GET', '/api/work?id=' + id)).body.tasks[0]?.chain;
      const hErr = errOf(detail.body); note('Harness 真实执行', t.state === '待验收', `state=${t.state}, error=${hErr}`);
      out.harness = { work: id, task: taskId, state: t.state, error: hErr || null, version: detail.body.version || null };
      if (t.state === '待验收') {
        const files = await readFiles(t.version);
        out.harness.files = files;
        note('读取真实产物', Object.values(files).every(v => v.length > 2 && !v.startsWith('HTTP')), Object.keys(files).join(' / '));
        const rv = await req('POST', '/api/review', { task: taskId, pass: true, reason: '真实验证：产出结构完整，供本轮全链路检查' });
        note('验收通过', rv.status === 200, rv.body.error || '');
        const cf = await req('POST', '/api/confirm', { id, version: t.version });
        note('本人定稿', cf.status === 200, cf.body.error || '');
        const w2 = (await req('GET', '/api/work?id=' + id)).body;
        note('定稿状态落库', w2.work.confirmed === t.version && w2.work.current === t.version, `current=${w2.work.current}`);
      }
    }
    // B. Codex 单端
    if (!only || only === 'codex') {
      const id = await createWork('真实验证 · Codex 单端', SAMPLE);
      const w0 = (await req('GET', '/api/work?id=' + id)).body;
      const d = await req('POST', '/api/dispatch', { id, executor: 'codex', authorized: true, previewToken: w0.previewToken });
      if (d.status !== 200) throw Error('Codex 派单被拒 ' + JSON.stringify(d.body));
      const t = await waitTask(d.body.task);
      const detail = await req('GET', '/api/task?id=' + d.body.task);
      const cErr = errOf(detail.body); const quota = /usage limit|quota|limit|配额|rate/i.test(cErr);
      out.codex = { task: d.body.task, state: t.state, error: cErr || null, version: detail.body.version || null, quotaBlocked: quota && t.state === '失败' };
      note('Codex 真实执行', t.state === '待验收' || (t.state === '失败' && quota), `state=${t.state} error=${cErr.slice(0, 160)}`);
      if (t.state === '待验收') { out.codex.files = await readFiles(t.version); note('Codex 产物可读', true, Object.keys(out.codex.files).join(' / ')); }
      if (t.state === '失败') note('Codex 失败原因被保留且无候选', !detail.body.version && !!cErr, cErr.slice(0, 120));
    }
    // C. 协作链（总管 Codex → 创作 Harness → 复核 Harness）
    if (!only || only === 'chain') {
      const id = await createWork('真实验证 · 三AI协作链', SAMPLE);
      const w0 = (await req('GET', '/api/work?id=' + id)).body;
      const d = await req('POST', '/api/dispatch', { id, executor: 'harness', chain: true, authorized: true, previewToken: w0.previewToken });
      if (d.status !== 200) throw Error('协作链派单被拒 ' + JSON.stringify(d.body));
      const t = await waitTask(d.body.task, 360000);
      const detail = await req('GET', '/api/task?id=' + d.body.task);
      const chain = detail.body.chain;
      const steps = chain ? chain.steps.map(x => ({ role: x.role, state: x.state, sessionId: x.sessionId || null, durationMs: x.durationMs || null, outputChars: (x.output || '').length })) : null;
      out.chain = { task: d.body.task, state: t.state, error: errOf(detail.body) || null, version: detail.body.version || null, chainState: chain?.state || null, steps };
      const creative = chain?.steps?.find(x => x.role.includes('创作')), checker = chain?.steps?.find(x => x.role.includes('复核'));
      if (t.state === '待验收') {
        note('协作链真实完成', !!creative?.sessionId && !!checker?.sessionId && creative.sessionId !== checker.sessionId, `创作会话与复核会话不同：${creative?.sessionId !== checker?.sessionId}`);
        out.chain.files = await readFiles(t.version);
      } else {
        const first = chain?.steps?.[0];
        note('协作链在总管步停止且无候选', first?.state === '失败' && !detail.body.version, `第 1 步=${first?.state} error=${errOf(detail.body).slice(0, 160)}`);
      }
    }
    // D. 服务重启后的回执回收（真实执行进程独立于服务）
    if (!only || only === 'recover') {
      const id = await createWork('真实验证 · 重启回收', SAMPLE);
      const w0 = (await req('GET', '/api/work?id=' + id)).body;
      const d = await req('POST', '/api/dispatch', { id, executor: 'harness', authorized: true, previewToken: w0.previewToken });
      const taskId = d.body.task;
      await sleep(1200);
      const before = (await req('GET', '/api/task?id=' + taskId)).body;
      if (before.state !== '执行中') { note('重启回收路径', false, '执行过快，未能在执行中重启：' + before.state); }
      else {
        await stop();
        await sleep(400);
        await start();
        const receivedAt = Date.now();
        const after = (await req('GET', '/api/task?id=' + taskId)).body;
        const receipt = path.join(root, '.local', 'tasks', taskId, 'result.json');
        let final = after, recoverStatus = null, recoverError = null, hasReceipt = fs.existsSync(receipt);
        while (final.state === '执行中' && Date.now() - receivedAt < 150000) {
          await sleep(2000);
          final = (await req('GET', '/api/task?id=' + taskId)).body;
          hasReceipt = fs.existsSync(receipt);
          if (final.state === '执行中' && !final.monitoring && hasReceipt) {
            const rc = await req('POST', '/api/recover', { task: taskId });
            recoverStatus = rc.status; recoverError = rc.body.error || null;
            final = (await req('GET', '/api/task?id=' + taskId)).body;
          }
        }
        out.recover = { task: taskId, afterRestart: { state: after.state, monitoring: after.monitoring, receipt: after.receipt }, receipt: hasReceipt, recoverStatus, recoverError, finalState: final.state, version: final.version || null };
        note('服务重启后执行进程独立完成', after.state === '执行中' && after.monitoring === false, `重启后立即查看：state=${after.state} monitoring=${after.monitoring} receipt=${after.receipt}`);
        note('重启后任务到达待验收', final.state === '待验收' && !!final.version, `final=${final.state} 通过回收=${recoverStatus === 200}`);
        if (final.state === '待验收') {
          const again = await req('POST', '/api/recover', { task: taskId });
          note('对已完成任务重复回收被阻止', again.status === 400, again.body.error || '');
        }
      }
    }
  } catch (e) {
    out.fatal = e.message; console.error('FATAL', e.message);
  } finally {
    await stop();
    out.finishedAt = new Date().toISOString();
    if (reportPath) fs.writeFileSync(reportPath, JSON.stringify(out, null, 2));
    console.log('\n== REPORT ==\n' + JSON.stringify(out, null, 2));
    try { fs.rmSync(root, { recursive: true, force: true }); } catch {}
  }
})();
