// 全原型移动端适配审计
// 默认：45 页 × 视口（1440×960 / 1280×800 / 1024×768 / 390×844 / 640×480 约等于 1280×960 的 200% 字号等效宽度）
// --real：额外在隔离工作区用离线 fixture 种一条含真实任务/意见/版本/发布包的作品，审计 P04/P05/P07/P14/P20/P22/P27/P28/P31/P32 的真实有数据状态
// 用法：node test/prototype-audit.cjs [--out <目录>] [--only 7,14,28] [--shot] [--real] [--url <已有服务地址>]
const { spawn } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path'), { pathToFileURL } = require('url'), { randomUUID } = require('crypto');
const { chromium } = require(path.resolve('..', 'M1界面预览', 'node_modules', 'playwright-core'));
const arg = n => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : null; };
const has = n => process.argv.includes('--' + n);
const outDir = arg('out') || fs.mkdtempSync(path.join(os.tmpdir(), 'ye17-audit-'));
const only = arg('only') ? arg('only').split(',').map(Number) : null;
const shot = has('shot') || !!arg('only');
const realMode = has('real');
const port = 18798, origin = arg('url') || `http://127.0.0.1:${port}`;
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ye17-audit-ws-'));
const VIEWS = [[1440, 960, 'desktop'], [1280, 800, 'laptop'], [1024, 768, 'tablet'], [390, 844, 'mobile'], [640, 480, 'zoom200']];
let server;
function start() {
  return new Promise((ok, no) => {
    server = spawn(process.execPath, ['dist/src/server.js'], { cwd: process.cwd(), env: { ...process.env, YE17_PORT: String(port), YE17_WORKSPACE: root }, stdio: ['ignore', 'pipe', 'pipe'] });
    server.stdout.once('data', ok); server.once('exit', c => no(Error('服务启动失败 ' + c)));
  });
}
function stop() { return new Promise(ok => { if (!server || server.exitCode !== null) return ok(); server.once('exit', () => ok()); server.kill(); }); }
async function seed() {
  const core = await import(pathToFileURL(path.join(process.cwd(), 'dist/src/core.js')));
  const ws = await import(pathToFileURL(path.join(process.cwd(), 'dist/src/workspace.js')));
  const fx = await import(pathToFileURL(path.join(process.cwd(), 'dist/fixtures/sample.js')));
  const rel = await import(pathToFileURL(path.join(process.cwd(), 'dist/src/release.js')));
  const col = await import(pathToFileURL(path.join(process.cwd(), 'dist/src/collect.js')));
  const s = ws.init(root);
  const id = core.create(s, '移动端审计 · 真实作品', '虚构公开原稿，仅用于移动端适配检查。\n第二段：先决定画面里不要什么，再决定要什么。');
  core.work(s, id);
  core.intent(s, id, { id: 'i1', order: 1, action: '修改', scope: '补充要求', original: '语气更口语一些', instruction: '语气更口语一些', actor: '本人', privacy: '可公开' });
  core.intent(s, id, { id: 'i2', order: 2, action: '锁定', scope: '整篇', original: '原句', instruction: '原句', actor: '本人', privacy: '可公开' });
  core.intent(s, id, { id: 'i3', order: 3, action: '修改', scope: '补充要求', original: '仅本人私下备注', instruction: '仅本人私下备注', actor: '本人', privacy: '仅本人' });
  const t1 = randomUUID(); core.dispatch(s, id, t1, fx.skill, 'fixture'); fx.receipt(s, t1); const v1 = core.collect(s, t1);
  core.review(s, { task: t1, version: v1, pass: true, reason: '第一版验收通过', reviewer: '本人', evidence: ['移动端审计'] });
  core.confirm(s, id, v1);
  const t2 = randomUUID(); core.dispatch(s, id, t2, fx.skill, 'fixture'); fx.receipt(s, t2); const v2 = core.collect(s, t2);
  for (const p of ['B站', '抖音', '小红书', '视频号', '公众号']) { rel.saveDraft(s, id, p, { title: p + ' 发布标题：先删杂物再定主体', body: '这是用于移动端检查的正文内容，包含足够长的文字来验证换行与布局。\n第二行。', summary: p === '公众号' ? '摘要' : '' }); rel.setChecked(s, id, p, true); }
  rel.registerVideo(s, id, '成片-移动端检查.mp4');
  for (const p of ['B站', '抖音', '小红书', '视频号', '公众号']) rel.setChecked(s, id, p, true);
  rel.assemblePackage(s, id);
  rel.recordPublished(s, id, '抖音', 'https://example.com/published/mobile-audit');
  const src = col.addSource(s, { title: '参考来源：街头摄影的减法', url: 'https://example.com/ref/1', platform: '小红书', note: '先删杂物再定主体' });
  const m1 = col.addMaterial(s, { text: '先删杂物，再定主体，最后留空白', kind: '方法', sourceId: src.id });
  col.addMaterial(s, { text: '我拍了三年街头照片的体会', kind: '观点' });
  col.saveCombo(s, { materialIds: [m1.id], angle: '用三条街拍经验讲减法构图', audience: '刚开始学摄影的上班族' });
  s.db.close();
  return { id, task: t2 };
}
(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  if (!arg('url')) await start();
  const seeded = realMode ? await seed() : null;
  const browser = await chromium.launch({ headless: true, executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
  const pages = only || Array.from({ length: 45 }, (_, i) => i + 1);
  const fails = [], shots = [], errors = [];
  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 960 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(e.message));
    if (seeded) {
      await ctx.addInitScript(({ id, task }) => { sessionStorage.setItem('realWork', id); sessionStorage.setItem('realTask', task); }, seeded);
    }
    const tag = seeded ? 'real' : 'demo';
    let sanity = null;
    for (const [w, h, label] of VIEWS) {
      await page.setViewportSize({ width: w, height: h });
      for (const n of pages) {
        await page.goto(origin + '/#P' + String(n).padStart(2, '0'), { waitUntil: 'load' });
        await page.waitForTimeout(350);
        const r = await page.evaluate(() => {
          const vw = window.innerWidth, doc = document.documentElement;
          const overflow = Math.max(0, doc.scrollWidth - vw);
          const bad = [];
          for (const el of document.querySelectorAll('body *')) {
            const cs = getComputedStyle(el);
            if (cs.display === 'none' || cs.visibility === 'hidden' || cs.position === 'fixed') continue;
            const b = el.getBoundingClientRect();
            if (b.width < 1 || b.height < 1) continue;
            if (b.right <= vw + 1 && b.left >= -1) continue;
            let p = el.parentElement, clipped = false;
            while (p && p !== document.documentElement) { const s = getComputedStyle(p); if (/(auto|scroll|hidden|clip)/.test(s.overflowX)) { clipped = true; break; } p = p.parentElement; }
            if (clipped) continue;
            bad.push({ tag: el.tagName.toLowerCase(), cls: String(el.className || '').slice(0, 40), text: (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 26), l: Math.round(b.left), r: Math.round(b.right) });
            if (bad.length >= 6) break;
          }
          const squeezed = [];
          for (const c of document.querySelectorAll('td,th')) {
            const b = c.getBoundingClientRect(), t = (c.textContent || '').trim().replace(/\s+/g, ' ');
            if (b.width > 0 && b.width < 38 && t.length >= 4) squeezed.push({ text: t.slice(0, 14), w: Math.round(b.width) });
          }
          return { overflow, bad, squeezed, scrollW: doc.scrollWidth, vw };
        });
        if (r.overflow > 1 || r.bad.length || r.squeezed.length) fails.push({ page: 'P' + String(n).padStart(2, '0'), view: label, mode: tag, ...r });
        if (seeded && n === 20 && label === 'desktop') sanity = await page.evaluate(() => document.body.innerText.includes('移动端审计 · 真实作品'));
        if (shot && (label === 'mobile' || r.overflow > 1 || r.bad.length)) {
          const f = path.join(outDir, `${tag}-P${String(n).padStart(2, '0')}-${label}.png`);
          await page.screenshot({ path: f, fullPage: false }); shots.push(f);
        }
      }
    }
    const summary = { at: new Date().toISOString(), mode: tag, views: VIEWS.map(v => v[2]), pages: pages.length, checked: VIEWS.length * pages.length, failCount: fails.length, fails, pageErrors: [...new Set(errors)], outDir, shots: shots.length, sanity };
    fs.writeFileSync(path.join(outDir, `audit-${tag}.json`), JSON.stringify(summary, null, 2));
    console.log(JSON.stringify({ mode: tag, sanity: summary.sanity, checked: summary.checked, failCount: summary.failCount, pageErrors: summary.pageErrors, outDir }, null, 1));
    for (const f of fails) console.log(`${f.page} ${f.view} overflow=${f.overflow} ${f.bad.slice(0, 3).map(x => `${x.tag}.${x.cls}[${x.l}-${x.r}]"${x.text}"`).join(' | ')}`);
  } finally { await browser.close(); if (!arg('url')) await stop(); try { fs.rmSync(root, { recursive: true, force: true }); } catch {} }
})();
