// 浏览器验收：真实采集来源(P07)、素材库与组合(P14)、发布准备与发布包(P28)，含 390px 宽度检查
const { spawn } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path'), { pathToFileURL } = require('url');
(async () => {
  const repo = path.resolve('..'), dep = fs.readdirSync(repo).map(n => path.join(repo, n, 'node_modules', 'playwright-core')).find(fs.existsSync), { chromium } = require(dep);
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ye17-library-ui-'));
  const port = 18795, origin = `http://127.0.0.1:${port}`;
  let server, browser;
  const start = () => new Promise((ok, no) => { server = spawn(process.execPath, ['dist/src/server.js'], { cwd: process.cwd(), env: { ...process.env, YE17_PORT: String(port), YE17_WORKSPACE: root }, stdio: ['ignore', 'pipe', 'pipe'] }); server.stdout.once('data', ok); server.once('exit', () => no(Error('服务启动失败'))); });
  const stop = () => new Promise(ok => { if (!server || server.exitCode !== null) return ok(); server.once('exit', ok); server.kill(); });
  try {
    await start();
    browser = await chromium.launch({ headless: true, executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
    const p = await ctx.newPage(); const errors = []; p.on('pageerror', e => errors.push(e.message));
    await p.goto(origin + '/#P07');

    // ---- P07 采集来源 ----
    await p.getByRole('heading', { name: '采集 · 来源登记' }).waitFor();
    const noHeaderStatus = await p.evaluate(async () => (await fetch('/api/source/add', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: 'x' }) })).status);
    if (noHeaderStatus !== 403) throw Error('无请求标记的写入应返回 403，实际 ' + noHeaderStatus);
    await p.getByLabel('来源标题').fill('街头摄影的减法');
    await p.getByLabel('平台').selectOption('小红书');
    await p.getByLabel('链接或分享口令（可选）').fill('https://example.com/note/1');
    await p.getByLabel('备注（可选）').fill('先删杂物再定主体');
    await p.getByRole('button', { name: '登记来源' }).click();
    await p.getByText('已登记到本机采集来源。').waitFor();
    await p.getByText('街头摄影的减法', { exact: true }).waitFor();
    // 整段粘贴抖音分享口令：自动提链接、从口令截标题、平台识别为抖音
    await p.getByLabel('来源标题').fill('');
    await p.getByLabel('链接或分享口令（可选）').fill('4.82 PxS:/ H@V.Lj :2pm 01/25 vibe知识大赏｜手把手教你设计专属个人IP形象！ # vibe知识大赏 # IP设计 # ai教程 https://v.douyin.com/KL6xNr-8hLA/ 复制此链接，打开Dou音搜索，直接观看视频！');
    await p.getByRole('button', { name: '登记来源' }).click();
    await p.getByText('vibe知识大赏｜手把手教你设计专属个人IP形象！', { exact: true }).waitFor();
    await p.getByText('抖音 · https://v.douyin.com/KL6xNr-8hLA/', { exact: false }).waitFor();
    await p.getByLabel('来源标题').fill('坏链接来源');
    await p.getByLabel('链接或分享口令（可选）').fill('ftp://bad');
    await p.getByRole('button', { name: '登记来源' }).click();
    await p.getByText('未找到链接：分享文本或链接里要有 http:// 或 https:// 开头的链接').waitFor();
    await p.getByLabel('来源标题').fill('');
    await p.getByRole('button', { name: '存为参考素材' }).last().click();
    await p.getByText('已存为参考素材', { exact: false }).waitFor();
    await p.reload();
    await p.getByText('街头摄影的减法', { exact: true }).waitFor();
    await p.getByText('已生成 1 条参考素材', { exact: false }).waitFor();

    // ---- P14 素材库与组合 ----
    await p.goto(origin + '/#P14'); await p.reload();
    await p.getByRole('heading', { name: '素材库与多选组合' }).waitFor();
    await p.getByText('先删杂物再定主体', { exact: false }).first().waitFor();
    await p.getByLabel('素材内容').fill('我的观点：照片先做减法');
    await p.getByLabel('类型').selectOption('观点');
    await p.getByRole('button', { name: '加入素材库' }).click();
    await p.getByText('已加入素材库。').waitFor();
    const mine = p.locator('article.realItem').filter({ hasText: '我的观点：照片先做减法' });
    await mine.getByRole('button', { name: '编辑' }).click();
    await mine.getByLabel('素材内容').fill('我的观点：照片先做减法，再谈风格');
    await mine.getByRole('button', { name: '保存修改' }).click();
    await p.getByText('素材已更新。').waitFor();
    await p.locator('article.realItem').filter({ hasText: '我的观点：照片先做减法，再谈风格' }).getByRole('button', { name: '加入组合' }).click();
    await p.getByLabel('给谁看（可选）').fill('刚开始学摄影的上班族');
    await p.getByLabel('我的角度').fill('用减法讲构图');
    await p.getByRole('button', { name: '保存组合' }).click();
    await p.getByText('已保存组合快照', { exact: false }).waitFor();
    await p.getByText('用减法讲构图', { exact: true }).waitFor();
    await p.getByText('选材 1 条：我的观点：照片先做减法，再谈风格', { exact: false }).waitFor();
    await p.reload();
    await p.getByText('用减法讲构图', { exact: true }).waitFor();
    await p.locator('article.realItem').filter({ hasText: '用减法讲构图' }).getByRole('button', { name: '删除' }).click();
    await p.getByText('已删除组合。').waitFor();

    // ---- 种一条已定稿的真实作品 ----
    const core = await import(pathToFileURL(path.join(process.cwd(), 'dist/src/core.js'))), ws = await import(pathToFileURL(path.join(process.cwd(), 'dist/src/workspace.js'))), fx = await import(pathToFileURL(path.join(process.cwd(), 'dist/fixtures/sample.js')));
    const created = await (await fetch(origin + '/api/create', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Ye17-Workbench': '1', Origin: origin }, body: JSON.stringify({ title: '发布测试作品', source: '虚构公开原稿，用于验证发布材料。' }) })).json();
    if (!created.id) throw Error('创建作品失败 ' + JSON.stringify(created));
    const s = ws.init(root);
    core.dispatch(s, created.id, 'fx-rel', fx.skill, 'fixture'); fx.receipt(s, 'fx-rel'); const ver = core.collect(s, 'fx-rel');
    core.review(s, { task: 'fx-rel', version: ver, pass: true, reason: '测试验收', reviewer: '本人', evidence: ['测试'] }); core.confirm(s, created.id, ver);
    // 未定稿作品
    const created2 = await (await fetch(origin + '/api/create', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Ye17-Workbench': '1', Origin: origin }, body: JSON.stringify({ title: '未定稿作品', source: '另一条虚构原稿。' }) })).json();
    s.db.close();

    // ---- P28 未定稿状态 ----
    await p.evaluate(id => sessionStorage.setItem('realWork', id), created2.id);
    await p.goto(origin + '/#P28'); await p.reload();
    await p.getByRole('heading', { name: '发布准备与成片登记' }).waitFor();
    await p.getByText('尚未本人定稿', { exact: false }).first().waitFor();
    if (await p.getByRole('button', { name: '保存本平台材料' }).isEnabled()) throw Error('未定稿作品不应允许保存发布材料');

    // ---- P28 已定稿作品：五平台核对 → 登记成片 → 生成发布包 → 登记发布链接 ----
    await p.evaluate(id => sessionStorage.setItem('realWork', id), created.id);
    await p.reload();
    await p.getByText('定稿版本', { exact: false }).first().waitFor();
    await p.getByText('以下为根据定稿版本自动带入的草稿', { exact: false }).waitFor();
    if (await p.getByLabel('标题').inputValue() !== '演练') throw Error('定稿后应自动带入标题草稿');
    const platforms = ['B站', '抖音', '小红书', '视频号', '公众号'];
    for (const name of platforms) {
      await p.getByRole('tab', { name: new RegExp('^' + name + ' · ') }).click();
      await p.getByLabel('标题').fill(name + ' 标题');
      await p.getByLabel('正文').fill(name + ' 正文\n第二行');
      if (name === '公众号') await p.getByLabel('文章摘要').fill('公众号摘要');
      await p.getByRole('button', { name: '保存本平台材料' }).click();
      await p.getByText('已保存本平台材料，请重新核对。').waitFor();
      await p.getByRole('button', { name: '标记已核对本平台材料' }).click();
      await p.getByRole('button', { name: '已核对本平台材料（点击取消）' }).waitFor();
    }
    await p.getByLabel('本机成片文件名或路径').fill('成片-v1.mp4');
    await p.getByRole('button', { name: '登记成片' }).click();
    await p.getByText('已登记成片；请重新核对各平台材料。').waitFor();
    if (await p.getByRole('button', { name: '生成发布包' }).isEnabled()) throw Error('登记成片后五平台需重新核对，发布包按钮应禁用');
    for (const name of platforms) {
      await p.getByRole('tab', { name: new RegExp('^' + name + ' · ') }).click();
      await p.getByRole('button', { name: '标记已核对本平台材料' }).click();
      await p.getByRole('button', { name: '已核对本平台材料（点击取消）' }).waitFor();
    }
    await p.getByRole('button', { name: '生成发布包' }).click();
    await p.getByText('已组装发布包 1', { exact: false }).waitFor();
    const pkgDir = path.join(root, '作品', created.id, '06_发布包');
    const pkgJson = JSON.parse(fs.readFileSync(path.join(pkgDir, '发布包-1.json'), 'utf8'));
    const pkgMd = fs.readFileSync(path.join(pkgDir, '发布包-1.md'), 'utf8');
    if (pkgJson.channels.length !== 5 || pkgJson.video?.path !== '成片-v1.mp4' || pkgJson.channels.find(c => c.platform === '公众号').summary !== '公众号摘要') throw Error('发布包快照内容不符');
    if (!pkgMd.includes('## 公众号') || !pkgMd.includes('未向任何平台上传或发布')) throw Error('发布包 Markdown 不完整');
    await p.getByText('发布包 1 · 定稿', { exact: false }).waitFor();
    await p.getByRole('tab', { name: /^抖音 · / }).click();
    await p.getByLabel('本人发布后的链接').fill('https://example.com/published/douyin/1');
    await p.getByRole('button', { name: '登记链接' }).click();
    await p.getByText('https://example.com/published/douyin/1', { exact: false }).first().waitFor();

    // ---- 390px 宽度下三个真实页面无横向溢出 ----
    await p.setViewportSize({ width: 390, height: 844 });
    for (const [hash, heading] of [['#P07', '采集 · 来源登记'], ['#P14', '素材库与多选组合'], ['#P28', '发布准备与成片登记']]) {
      await p.goto(origin + '/' + hash); await p.reload();
      await p.getByRole('heading', { name: heading }).waitFor();
      await p.waitForTimeout(300);
      const r = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth, bad: [...document.querySelectorAll('body *')].filter(el => { const cs = getComputedStyle(el); if (cs.position === 'fixed' || cs.display === 'none') return false; const b = el.getBoundingClientRect(); if (b.width < 1) return false; let a = el.parentElement; while (a && a !== document.documentElement) { if (/(auto|scroll|hidden|clip)/.test(getComputedStyle(a).overflowX)) return false; a = a.parentElement; } return b.right > window.innerWidth + 1 || b.left < -1; }).slice(0, 3).map(el => el.tagName + '.' + el.className) }));
      if (r.sw > r.iw + 1 || r.bad.length) throw Error(hash + ' 在 390px 下溢出 ' + JSON.stringify(r));
    }
    if (errors.length) throw Error('页面脚本错误：' + errors.join('; '));
    console.log('PASS 采集来源、素材与组合、发布准备/成片/发布包/发布链接、未定稿拦截、390px 无溢出；全部为本地真实数据');
  } catch (e) { console.error('FAIL', e.stack || e); process.exitCode = 1; }
  finally { if (browser) await browser.close(); if (server && server.exitCode === null) await stop(); try { fs.rmSync(root, { recursive: true, force: true }); } catch { } }
})();
