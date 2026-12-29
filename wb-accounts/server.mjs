// 叶十七的 AI 工作台 V2 · WorkBuddy 账号配置本地服务
// 只监听 127.0.0.1，只保存账号显示名/备注/当前选择，不保存密码、token 或任何密钥。
// 真实登录由官方 CLI（codebuddy）在终端与浏览器中完成；本服务只负责“打开登录终端”。
import http from 'node:http';
import net from 'node:net';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawn, spawnSync, execFile } from 'node:child_process';
import { promisify } from 'node:util';
const execFileAsync = promisify(execFile);

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const V2_ROOT = path.resolve(__dirname, '..');
const WORKBENCH = path.join(V2_ROOT, '工作台');
const CONFIG_DIR = path.join(WORKBENCH, 'config');
const CONFIG_FILE = path.join(CONFIG_DIR, 'workbuddy-accounts.json');
const ALLOWED_STATIC = ['M1全景交互版', 'M1界面预览'];
const HOST = '127.0.0.1';
const PORT = Number(process.env.PORT || 8787);

const NODE22_BIN = path.join(os.homedir(), '.workbuddy', 'binaries', 'node', 'versions', '22.23.4-6');
const WB_CLI_JS = 'D:\\tool\\NodeJs\\node_global\\node_modules\\@tencent-ai\\codebuddy-code\\bin\\codebuddy';
const PAGE_PATH = '/' + encodeURIComponent('M1全景交互版') + '/index.html#P45';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.md': 'text/plain; charset=utf-8',
};

function nowIso() {
  const d = new Date();
  const off = -d.getTimezoneOffset();
  const sign = off >= 0 ? '+' : '-';
  const pad = (n) => String(Math.floor(Math.abs(n))).padStart(2, '0');
  const t = new Date(d.getTime() + off * 60000).toISOString().slice(0, 19);
  return `${t}${sign}${pad(off / 60)}:${pad(off % 60)}`;
}

function seedConfig() {
  return {
    activeAccountId: 'acc_ye17',
    accounts: [
      { id: 'acc_ye17', name: '叶十七', note: '个人版 · 已通过官方 CLI 登录', createdAt: nowIso() },
    ],
    updatedAt: nowIso(),
  };
}

function normalizeConfig(raw) {
  const accounts = Array.isArray(raw?.accounts)
    ? raw.accounts
        .filter((a) => a && typeof a.id === 'string' && typeof a.name === 'string')
        .map((a) => ({
          id: a.id,
          uid: a.uid ? String(a.uid).slice(0, 80) : undefined,
          name: String(a.name).slice(0, 40),
          note: String(a.note || '').slice(0, 80),
          createdAt: a.createdAt || nowIso(),
        }))
    : [];
  let activeAccountId = typeof raw?.activeAccountId === 'string' ? raw.activeAccountId : null;
  if (!accounts.some((a) => a.id === activeAccountId)) activeAccountId = accounts[0]?.id || null;
  return { activeAccountId, accounts, updatedAt: raw?.updatedAt || nowIso() };
}

async function readConfig() {
  try {
    const text = await fsp.readFile(CONFIG_FILE, 'utf8');
    return normalizeConfig(JSON.parse(text));
  } catch {
    const cfg = seedConfig();
    await writeConfig(cfg);
    return cfg;
  }
}

async function writeConfig(cfg) {
  const next = { ...cfg, updatedAt: nowIso() };
  await fsp.mkdir(CONFIG_DIR, { recursive: true });
  const tmp = CONFIG_FILE + '.tmp';
  await fsp.writeFile(tmp, JSON.stringify(next, null, 2) + '\n', 'utf8');
  await fsp.rename(tmp, CONFIG_FILE);
  return next;
}

function cliStatus() {
  let nodeOk = false;
  try {
    nodeOk = fs.existsSync(path.join(NODE22_BIN, 'node.exe'));
  } catch {}
  let cliOk = false;
  try {
    cliOk = fs.existsSync(WB_CLI_JS);
  } catch {}
  return { nodeOk, cliInstalled: cliOk };
}

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

async function readBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 64 * 1024) throw new Error('请求过大');
    chunks.push(chunk);
  }
  if (!chunks.length) return {};
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

function cleanText(v, max) {
  return String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);
}

let loginTerminal = null;

function closeLoginTerminal() {
  const child = loginTerminal;
  loginTerminal = null;
  if (!child || child.exitCode !== null) return;
  try {
    if (process.platform === 'win32' && child.pid) {
      spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' });
    } else {
      child.kill();
    }
  } catch {}
}

function spawnLoginTerminal() {
  const st = cliStatus();
  if (!st.cliInstalled) return { ok: false, error: '未找到官方 CLI，请先安装 @tencent-ai/codebuddy-code' };
  if (!st.nodeOk) return { ok: false, error: '未找到 Node 22，无法启动 CLI' };
  closeLoginTerminal();
  const child = spawn('powershell.exe', ['-NoExit', '-WindowStyle', 'Minimized', '-EncodedCommand', buildLoginScript()], {
    cwd: V2_ROOT,
    detached: true,
    stdio: 'ignore',
    windowsHide: false,
  });
  loginTerminal = child;
  child.on('exit', () => {
    if (loginTerminal === child) loginTerminal = null;
  });
  child.unref();
  return { ok: true };
}

function buildLoginScript() {
  const q = (s) => "'" + String(s).replace(/'/g, "''") + "'";
  const script = [
    `$env:PATH = ${q(NODE22_BIN)} + ';' + $env:PATH`,
    `Set-Location -LiteralPath ${q(V2_ROOT)}`,
    `Write-Host '--- WorkBuddy 账号切换 ---' -ForegroundColor Cyan`,
    `Write-Host '1) 输入 /logout 回车（当前账号已退出，可跳过）'`,
    `Write-Host '2) 输入 /login 回车，按浏览器提示完成新账号授权'`,
    `Write-Host '3) 完成后输入 /exit 退出，返回配置页点“刷新”'`,
    `codebuddy`,
  ].join('; ');
  return Buffer.from(script, 'utf16le').toString('base64');
}

// 真实授权验证：用官方 CLI 发一条纯文字探针，能拿到非错误结果才视为已登录。
async function verifyCliLogin() {
  const env = {
    ...process.env,
    PATH: NODE22_BIN + ';' + (process.env.PATH || ''),
    CODEBUDDY_SKIP_GIT_BASH_CHECK: '1',
  };
  try {
    const { stdout } = await execFileAsync(
      path.join(NODE22_BIN, 'node.exe'),
      [WB_CLI_JS, '-p', '只回复：OK', '--tools', '', '--output-format', 'json'],
      { cwd: V2_ROOT, env, timeout: 90000, maxBuffer: 8 * 1024 * 1024, windowsHide: true },
    );
    const idx = stdout.indexOf('[');
    if (idx < 0) return { ok: false, message: '尚未检测到已登录账号' };
    const events = JSON.parse(stdout.slice(idx));
    const result = Array.isArray(events) ? events.find((e) => e && e.type === 'result') : null;
    if (result && result.is_error === false && String(result.result || '').trim()) return { ok: true };
    return { ok: false, message: '尚未检测到已登录账号，请先在终端完成 /login 授权' };
  } catch (e) {
    const out = String(e?.stdout || '') + '\n' + String(e?.stderr || '') + '\n' + String(e?.message || '');
    if (/Authentication required/i.test(out)) {
      return { ok: false, message: '尚未完成授权：请先在终端输入 /login 并完成浏览器授权' };
    }
    return { ok: false, message: '验证授权失败：' + (e?.message || 'CLI 无响应') };
  }
}

// ---- CLI 本地授权通道（--serve HTTP 网关，或运行中的 codebuddy TUI） ----
const GW_HEADERS = { 'x-codebuddy-request': '1', 'Content-Type': 'application/json' };
let managedGateway = null; // { child, port, password, stopTimer }
let gatewayIdleTimer = null;

async function gwFetch(port, pathname, options = {}) {
  const managed = managedGateway && managedGateway.port === port && managedGateway.password;
  const headers = {
    ...GW_HEADERS,
    ...(managed ? { Authorization: 'Bearer ' + managedGateway.password } : {}),
    ...(options.headers || {}),
  };
  const res = await fetch(`http://127.0.0.1:${port}${pathname}`, {
    ...options,
    headers,
    signal: AbortSignal.timeout(options.timeoutMs || 4000),
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, body: data };
}

function cliEnv() {
  const env = { ...process.env };
  for (const k of Object.keys(env)) {
    if (/^codebuddy_/i.test(k) || /^node_tls_reject_unauthorized$/i.test(k) || /^path$/i.test(k)) delete env[k];
  }
  env.PATH = NODE22_BIN + ';' + (process.env.PATH || process.env.Path || '');
  env.CODEBUDDY_SKIP_GIT_BASH_CHECK = '1';
  return env;
}

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, HOST, () => {
      const port = srv.address().port;
      srv.close(() => resolve(port));
    });
  });
}

function stopManagedGateway() {
  if (gatewayIdleTimer) {
    clearTimeout(gatewayIdleTimer);
    gatewayIdleTimer = null;
  }
  const gw = managedGateway;
  managedGateway = null;
  if (gw && gw.stopTimer) clearTimeout(gw.stopTimer);
  if (!gw || !gw.child || gw.child.exitCode !== null) return;
  try {
    if (process.platform === 'win32' && gw.child.pid) {
      spawnSync('taskkill', ['/PID', String(gw.child.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' });
    } else {
      gw.child.kill();
    }
  } catch {}
}

// 直接启动官方 CLI 的 --serve 网关（无需终端窗口）；密码只保存在本进程内存中。
async function startManagedGateway(timeoutMs = 20000) {
  const st = cliStatus();
  if (!st.cliInstalled) throw new Error('未找到官方 CLI，请先安装 @tencent-ai/codebuddy-code');
  if (!st.nodeOk) throw new Error('未找到 Node 22，无法启动 CLI');
  stopManagedGateway();
  const port = await freePort();
  const child = spawn(path.join(NODE22_BIN, 'node.exe'), [WB_CLI_JS, '--serve', '--host', HOST, '--port', String(port)], {
    cwd: V2_ROOT,
    env: cliEnv(),
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const gw = { child, port, password: '', stopTimer: null };
  managedGateway = gw;
  let buf = '';
  const onData = (chunk) => {
    buf += chunk.toString('utf8');
    const m = buf.match(/Password\s+([A-Za-z0-9_-]+)/);
    if (m && !gw.password) gw.password = m[1];
  };
  child.stdout.on('data', onData);
  child.stderr.on('data', onData);
  child.on('exit', () => {
    if (managedGateway === gw) managedGateway = null;
  });
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      stopManagedGateway();
      throw new Error('CLI 授权通道启动失败（进程退出）：' + buf.replace(/\s+/g, ' ').slice(-200));
    }
    if (gw.password) {
      try {
        const r = await gwFetch(port, '/api/v1/auth/account/status', { method: 'GET' });
        if (r.status === 200 && r.body && typeof r.body === 'object') {
          const d = r.body.data || {};
          return { port, authenticated: !!d.authenticated, account: d.account || null };
        }
      } catch {}
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  stopManagedGateway();
  throw new Error('CLI 授权通道启动超时，请再点一次「授权登录」');
}

async function findGateway() {
  if (managedGateway && managedGateway.password && managedGateway.child && managedGateway.child.exitCode === null) {
    try {
      const r = await gwFetch(managedGateway.port, '/api/v1/auth/account/status', { method: 'GET' });
      if (r.status === 200 && r.body && typeof r.body === 'object') {
        const d = r.body.data || {};
        return { port: managedGateway.port, authenticated: !!d.authenticated, account: d.account || null };
      }
    } catch {}
  }
  try {
    const raw = JSON.parse(await fsp.readFile(path.join(os.homedir(), '.codebuddy', 'web-ui-port.json'), 'utf8'));
    const ports = [...new Set([...(Array.isArray(raw.ports) ? raw.ports : []), raw.port].map(Number).filter(Boolean))];
    for (const port of ports) {
      try {
        const r = await gwFetch(port, '/api/v1/auth/account/status', { method: 'GET' });
        if (r.status === 200 && r.body && typeof r.body === 'object') {
          const d = r.body.data || {};
          return { port, authenticated: !!d.authenticated, account: d.account || null };
        }
      } catch {}
    }
  } catch {}
  return null;
}

async function activateLiveAccount(gw) {
  if (!gw || !gw.authenticated || !gw.account || !gw.account.userName) {
    return { ok: false, error: '尚未完成浏览器授权，请先在浏览器里完成登录' };
  }
  const cfg = await readConfig();
  const account = gw.account;
  let acc = cfg.accounts.find((a) => a.uid && a.uid === account.userId);
  if (!acc) acc = cfg.accounts.find((a) => !a.uid && a.name === account.userName);
  if (!acc) acc = cfg.accounts.find((a) => a.name === account.userName);
  if (acc) {
    acc.uid = account.userId;
    acc.name = account.userName;
    acc.note = account.enterpriseName ? `${account.enterpriseName} · CLI 当前登录` : '已通过官方 CLI 登录';
  } else {
    const id = 'acc_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    acc = {
      id,
      uid: account.userId,
      name: account.userName,
      note: account.enterpriseName ? `${account.enterpriseName} · CLI 当前登录` : '已通过官方 CLI 登录',
      createdAt: nowIso(),
    };
    cfg.accounts.push(acc);
  }
  cfg.activeAccountId = acc.id;
  const saved = await writeConfig(cfg);
  return { ok: true, saved, account: acc };
}

async function gatewayStartLogin(live) {
  if (live.authenticated) {
    await gwFetch(live.port, '/api/v1/auth/account/logout', { method: 'POST', body: '{}' }).catch(() => {});
    const st = await gwFetch(live.port, '/api/v1/auth/account/status', { method: 'GET' });
    if (st.body?.data?.authenticated) {
      return { ok: false, error: '退出当前 CLI 登录失败，请稍后重试' };
    }
  }
  const r = await gwFetch(live.port, '/api/v1/auth/account/login', { method: 'POST', body: JSON.stringify({ method: 'internal' }) });
  const authUrl = r.body?.data?.authUrl;
  if (!authUrl || !/^https:\/\//.test(String(authUrl))) {
    const detail = r.body?.data?.loginError || r.body?.error || 'CLI 没有返回授权链接';
    return { ok: false, error: '打开浏览器授权失败：' + detail };
  }
  return { ok: true, authUrl };
}

async function ensureGateway(timeoutMs = 25000) {
  let live = await findGateway();
  if (live) return live;
  live = await startManagedGateway(timeoutMs);
  // 登录/切换期间保留网关；若长时间未完成则自动关闭
  if (gatewayIdleTimer) clearTimeout(gatewayIdleTimer);
  gatewayIdleTimer = setTimeout(() => stopManagedGateway(), 10 * 60 * 1000);
  if (gatewayIdleTimer.unref) gatewayIdleTimer.unref();
  return live;
}


// ---- 真实工作台任务桥接：页面新建作品 → 派单给执行端 → 回读待验收版本（工作台 M0 工作区） ----
const WORKBENCH_WS = process.env.YE17_WORKBENCH_WS ? path.resolve(process.env.YE17_WORKBENCH_WS) : path.join(V2_ROOT, '个人工作区');
const WB_DIST = path.join(WORKBENCH, 'dist', 'src');
const WB_EXECUTORS = ['harness', 'workbuddy', 'codex'];
const WB_LABELS = { harness: 'DeepSeek Harness', workbuddy: 'WorkBuddy', codex: 'Codex' };
const WB_SKILL = { id: 'sample', version: '1', source: '默认', compatible: true, mode: '本地' };
const WB_DELIVER_ORDER = ['文案.md', '口播稿.md', '标题.md', '镜头表.md', '素材引用.md', '封面.png', '封面竖版.png'];
let wbModsCache = null;

async function wbMods() {
  if (!wbModsCache) {
    wbModsCache = (async () => {
      const corePath = path.join(WB_DIST, 'core.js');
      const wsPath = path.join(WB_DIST, 'workspace.js');
      if (!fs.existsSync(corePath) || !fs.existsSync(wsPath)) {
        throw new Error('工作台尚未编译：请先在 工作台 目录运行 npm run build');
      }
      const [ws, core] = await Promise.all([
        import(pathToFileURL(wsPath).href),
        import(pathToFileURL(corePath).href),
      ]);
      return { ...ws, ...core };
    })();
    wbModsCache.catch(() => { wbModsCache = null; });
  }
  return wbModsCache;
}

async function withSpace(fn) {
  const m = await wbMods();
  const s = m.init(WORKBENCH_WS);
  try {
    return await fn(s, m);
  } finally {
    s.db.close();
  }
}

function wbRunnerInfo(dir) {
  try {
    const raw = JSON.parse(fs.readFileSync(path.join(dir, 'runner.json'), 'utf8'));
    if (!raw || typeof raw !== 'object') return null;
    if (raw.ok === null && raw.pid) {
      let alive = true;
      try { process.kill(raw.pid, 0); } catch { alive = false; }
      return { ...raw, alive };
    }
    return { ...raw, alive: false };
  } catch {
    return null;
  }
}

function wbEffectiveState(state, runner) {
  if (state !== '执行中' || !runner) return state;
  if (runner.ok === false) return '失败';
  if (runner.ok === null && runner.alive === false) return '失败';
  return state;
}

function wbSummary(s, m) {
  const rows = s.db.prepare('SELECT id, body FROM works ORDER BY rowid DESC').all();
  return rows.map((r) => {
    const w = JSON.parse(String(r.body));
    const t = s.db.prepare('SELECT id, state, version, body FROM tasks WHERE work=? ORDER BY rowid DESC LIMIT 1').get(w.id);
    if (!t) return { id: w.id, title: w.title, revision: w.revision, confirmed: w.confirmed || null, task: null, state: null, runner: null, pending: null };
    const tb = JSON.parse(String(t.body));
    const runner = wbRunnerInfo(m.folder(s, t.id));
    const state = wbEffectiveState(t.state, runner);
    let pending = null;
    if (t.version && state === '待验收') {
      const v = s.db.prepare('SELECT body FROM versions WHERE id=?').get(t.version);
      if (v) {
        const vv = JSON.parse(String(v.body));
        pending = {
          versionId: vv.id,
          created: vv.created,
          taskId: t.id,
          executor: tb.executor,
          executorLabel: WB_LABELS[tb.executor] || tb.executor,
          coverUrl: `/api/workbench/versions/${vv.id}/files/${encodeURIComponent('封面.png')}`,
          verticalUrl: `/api/workbench/versions/${vv.id}/files/${encodeURIComponent('封面竖版.png')}`,
        };
      }
    }
    return {
      id: w.id,
      title: w.title,
      revision: w.revision,
      confirmed: w.confirmed || null,
      task: { id: t.id, state, executor: tb.executor, executorLabel: WB_LABELS[tb.executor] || tb.executor, version: t.version || null },
      state,
      runner,
      pending,
    };
  });
}

function wbDetail(s, m, id) {
  const w = m.work(s, id);
  const t = s.db.prepare('SELECT id, state, version, body FROM tasks WHERE work=? ORDER BY rowid DESC LIMIT 1').get(w.id);
  let task = null, runner = null, version = null, deliverables = [], log = '';
  if (t) {
    const tb = JSON.parse(String(t.body));
    runner = wbRunnerInfo(m.folder(s, t.id));
    const state = wbEffectiveState(t.state, runner);
    task = {
      id: t.id,
      executor: tb.executor,
      executorLabel: WB_LABELS[tb.executor] || tb.executor,
      state,
      revision: tb.revision,
      version: t.version || null,
      attempt: tb.attempt || 1,
    };
    try { log = fs.readFileSync(path.join(m.folder(s, t.id), 'log.md'), 'utf8').slice(0, 6000); } catch {}
    if (t.version) {
      const row = s.db.prepare('SELECT body FROM versions WHERE id=?').get(t.version);
      if (row) {
        const vv = JSON.parse(String(row.body));
        version = { id: vv.id, created: vv.created, task: vv.task };
        for (const p of Object.keys(vv.files)) {
          const name = path.basename(p);
          if (name.endsWith('.png')) {
            deliverables.push({ name, kind: 'image', url: `/api/workbench/versions/${vv.id}/files/${encodeURIComponent(name)}` });
          } else {
            let content = '';
            try { content = fs.readFileSync(path.join(s.root, p), 'utf8').slice(0, 20000); } catch {}
            deliverables.push({ name, kind: 'text', content });
          }
        }
        deliverables.sort((a, b) => {
          const ia = WB_DELIVER_ORDER.indexOf(a.name), ib = WB_DELIVER_ORDER.indexOf(b.name);
          return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
        });
      }
    }
  }
  return {
    ok: true,
    work: { id: w.id, title: w.title, revision: w.revision, current: w.current, confirmed: w.confirmed, allowExternal: w.allowExternal },
    task,
    runner,
    version,
    deliverables,
    log,
  };
}

async function handleWorkbench(req, res, url) {
  const seg = url.pathname.split('/').filter(Boolean);
  try {
    if (req.method === 'GET') {
      if (url.pathname === '/api/workbench/works') {
        const works = await withSpace((s, m) => wbSummary(s, m));
        return sendJson(res, 200, { ok: true, workspace: WORKBENCH_WS, executors: WB_LABELS, works });
      }
      if (seg[0] === 'api' && seg[1] === 'workbench' && seg[2] === 'works' && seg.length === 4) {
        let id;
        try { id = decodeURIComponent(seg[3]); } catch { return sendJson(res, 400, { ok: false, error: '作品编号无效' }); }
        const detail = await withSpace((s, m) => wbDetail(s, m, id));
        return sendJson(res, 200, detail);
      }
      if (seg[0] === 'api' && seg[1] === 'workbench' && seg[2] === 'versions' && seg[4] === 'files' && seg.length === 6) {
        let vid, name;
        try { vid = decodeURIComponent(seg[3]); name = decodeURIComponent(seg[5]); } catch { return sendJson(res, 400, { ok: false, error: '文件地址无效' }); }
        const file = await withSpace((s, m) => {
          const row = s.db.prepare('SELECT body FROM versions WHERE id=?').get(vid);
          if (!row) return null;
          const vv = JSON.parse(String(row.body));
          const entry = Object.entries(vv.files).find(([p]) => path.basename(p) === name);
          if (!entry) return null;
          const full = path.join(s.root, entry[0]);
          const buf = fs.readFileSync(full);
          if (m.digest(buf) !== entry[1]) throw new Error('产物校验失败：文件已被修改');
          return { buf, name };
        });
        if (!file) return sendJson(res, 404, { ok: false, error: '文件不存在' });
        res.writeHead(200, {
          'Content-Type': /\.png$/i.test(file.name) ? 'image/png' : 'text/plain; charset=utf-8',
          'Content-Length': file.buf.length,
          'Cache-Control': 'no-store',
        });
        return res.end(file.buf);
      }
      return sendJson(res, 404, { ok: false, error: '接口不存在' });
    }
    if (req.method !== 'POST') return sendJson(res, 405, { ok: false, error: '不支持的请求方法' });
    if (req.headers['x-ye17-workbench'] !== '1') return sendJson(res, 403, { ok: false, error: '缺少工作台请求标识' });
    if (url.pathname !== '/api/workbench/works') return sendJson(res, 404, { ok: false, error: '接口不存在' });

    let body;
    try { body = await readBody(req); } catch { return sendJson(res, 400, { ok: false, error: '请求格式错误' }); }
    const title = cleanText(body.title, 80);
    const source = String(body.source ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, 20000);
    const executor = String(body.executor || 'harness');
    if (!title) return sendJson(res, 400, { ok: false, error: '请填写作品标题' });
    if (source.length < 10) return sendJson(res, 400, { ok: false, error: '请粘贴完整原稿（至少 10 个字）' });
    if (!WB_EXECUTORS.includes(executor)) return sendJson(res, 400, { ok: false, error: '不支持的执行端' });
    const runnerPath = path.join(WB_DIST, 'task-runner.js');
    if (!fs.existsSync(runnerPath)) return sendJson(res, 500, { ok: false, error: '工作台尚未编译：请先在 工作台 目录运行 npm run build' });

    const created = await withSpace((s, m) => {
      const running = s.db.prepare("SELECT t.id, t.state FROM tasks t WHERE t.state='执行中'").all();
      for (const r of running) {
        const info = wbRunnerInfo(m.folder(s, r.id));
        if (info && info.ok === null && info.alive) throw new Error('已有一条任务正在执行，请等它完成后再派单');
      }
      const workId = m.create(s, title, source);
      m.authorizeExternal(s, workId, true);
      const taskId = `${executor}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      m.dispatch(s, workId, taskId, WB_SKILL, executor);
      return { workId, taskId };
    });
    const child = spawn(process.execPath, [runnerPath, '--root', WORKBENCH_WS, '--task', created.taskId], {
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
      env: { ...process.env },
    });
    child.unref();
    return sendJson(res, 200, { ok: true, workId: created.workId, taskId: created.taskId, executor, executorLabel: WB_LABELS[executor] || executor });
  } catch (e) {
    const msg = e?.message || '工作台服务内部错误';
    const status = /无此作品|不存在/.test(msg) ? 404 : /尚未编译/.test(msg) ? 500 : 400;
    return sendJson(res, status, { ok: false, error: msg });
  }
}

async function handleApi(req, res, url) {
  if (url.pathname.startsWith('/api/workbench/')) return handleWorkbench(req, res, url);
  const gw = await findGateway();
  const gateway = gw
    ? { available: true, authenticated: gw.authenticated, accountName: gw.account?.userName || null }
    : { available: false, authenticated: false, accountName: null };
  const payload = async (cfg) => ({
    ok: true,
    activeAccountId: cfg.activeAccountId,
    accounts: cfg.accounts,
    updatedAt: cfg.updatedAt,
    cli: cliStatus(),
    gateway,
  });

  if (req.method === 'GET' && url.pathname === '/api/workbuddy/accounts') {
    const cfg = await readConfig();
    return sendJson(res, 200, await payload(cfg));
  }
  if (req.method === 'GET' && url.pathname === '/api/workbuddy/live-account') {
    const live = await findGateway();
    return sendJson(res, 200, {
      ok: true,
      gateway: !!live,
      authenticated: !!live?.authenticated,
      account: live?.account ? { userId: live.account.userId, userName: live.account.userName, enterpriseName: live.account.enterpriseName || null } : null,
    });
  }

  if (req.method !== 'POST') return sendJson(res, 405, { ok: false, error: '不支持的请求方法' });
  if (req.headers['x-ye17-workbench'] !== '1') {
    return sendJson(res, 403, { ok: false, error: '缺少工作台请求标识' });
  }

  let body;
  try {
    body = await readBody(req);
  } catch {
    return sendJson(res, 400, { ok: false, error: '请求格式错误' });
  }
  const cfg = await readConfig();

  switch (url.pathname) {
    case '/api/workbuddy/accounts/add': {
      const name = cleanText(body.name, 40);
      if (!name) return sendJson(res, 400, { ok: false, error: '请填写账号名称' });
      if (cfg.accounts.some((a) => a.name === name)) return sendJson(res, 400, { ok: false, error: '已有同名账号' });
      const id = 'acc_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      cfg.accounts.push({ id, name, note: cleanText(body.note, 80), createdAt: nowIso() });
      const saved = await writeConfig(cfg);
      return sendJson(res, 200, await payload(saved));
    }
    case '/api/workbuddy/accounts/update': {
      const acc = cfg.accounts.find((a) => a.id === body.id);
      if (!acc) return sendJson(res, 404, { ok: false, error: '账号不存在' });
      const name = cleanText(body.name, 40);
      if (!name) return sendJson(res, 400, { ok: false, error: '账号名称不能为空' });
      if (cfg.accounts.some((a) => a.id !== acc.id && a.name === name)) {
        return sendJson(res, 400, { ok: false, error: '已有同名账号' });
      }
      acc.name = name;
      if (body.note !== undefined) acc.note = cleanText(body.note, 80);
      const saved = await writeConfig(cfg);
      return sendJson(res, 200, await payload(saved));
    }
    case '/api/workbuddy/accounts/remove': {
      if (body.id === cfg.activeAccountId) return sendJson(res, 400, { ok: false, error: '当前账号不能删除，请先切换到其他账号' });
      if (cfg.accounts.length <= 1) return sendJson(res, 400, { ok: false, error: '至少保留一个账号' });
      const before = cfg.accounts.length;
      cfg.accounts = cfg.accounts.filter((a) => a.id !== body.id);
      if (cfg.accounts.length === before) return sendJson(res, 404, { ok: false, error: '账号不存在' });
      const saved = await writeConfig(cfg);
      return sendJson(res, 200, await payload(saved));
    }
    case '/api/workbuddy/accounts/quick-login': {
      let live;
      try {
        live = await ensureGateway();
      } catch (e) {
        return sendJson(res, 500, { ok: false, error: e?.message || 'CLI 授权通道启动失败' });
      }
      try {
        const r = await gatewayStartLogin(live);
        if (!r.ok) return sendJson(res, 500, { ok: false, error: r.error });
        return sendJson(res, 200, { ok: true, authUrl: r.authUrl });
      } catch (e) {
        return sendJson(res, 500, { ok: false, error: '调用 CLI 授权通道失败：' + (e?.message || '未知错误') });
      }
    }
    case '/api/workbuddy/accounts/browser-login': {
      let live;
      try {
        live = await ensureGateway();
      } catch (e) {
        return sendJson(res, 500, { ok: false, error: e?.message || 'CLI 授权通道启动失败' });
      }
      try {
        if (body.logout !== false) {
          await gwFetch(live.port, '/api/v1/auth/account/logout', { method: 'POST', body: '{}' }).catch(() => {});
          const st = await gwFetch(live.port, '/api/v1/auth/account/status', { method: 'GET' });
          if (st.body?.data?.authenticated) {
            return sendJson(res, 500, { ok: false, error: '退出当前 CLI 登录失败，请改用“一键重新授权”（终端）完成切换' });
          }
        }
        const r = await gwFetch(live.port, '/api/v1/auth/account/login', { method: 'POST', body: JSON.stringify({ method: 'internal' }) });
        const authUrl = r.body?.data?.authUrl;
        if (!authUrl || !/^https:\/\//.test(String(authUrl))) {
          const detail = r.body?.data?.loginError || r.body?.error || 'CLI 没有返回授权链接';
          return sendJson(res, 500, { ok: false, error: '打开浏览器授权失败：' + detail });
        }
        return sendJson(res, 200, { ok: true, authUrl });
      } catch (e) {
        return sendJson(res, 500, { ok: false, error: '调用 CLI 授权通道失败：' + (e?.message || '未知错误') });
      }
    }
    case '/api/workbuddy/accounts/activate-live': {
      const live = await findGateway();
      if (!live) return sendJson(res, 400, { ok: false, error: '未检测到 CLI 授权通道' });
      const act = await activateLiveAccount(live);
      if (!act.ok) return sendJson(res, 400, { ok: false, error: act.error });
      const out = await payload(act.saved);
      if (managedGateway) stopManagedGateway();
      return sendJson(res, 200, out);
    }
    case '/api/workbuddy/accounts/confirm': {
      const check = await verifyCliLogin();
      if (!check.ok) return sendJson(res, 400, { ok: false, error: check.message });
      const names = new Set(cfg.accounts.map((a) => a.name));
      let n = cfg.accounts.length + 1;
      let name = `WorkBuddy 账号 ${n}`;
      while (names.has(name)) {
        n += 1;
        name = `WorkBuddy 账号 ${n}`;
      }
      const id = 'acc_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      const acc = { id, name, note: '已通过官方 CLI 授权', createdAt: nowIso() };
      cfg.accounts.push(acc);
      cfg.activeAccountId = id;
      const saved = await writeConfig(cfg);
      return sendJson(res, 200, await payload(saved));
    }
    case '/api/workbuddy/switch': {
      const acc = cfg.accounts.find((a) => a.id === body.id);
      if (!acc) return sendJson(res, 404, { ok: false, error: '账号不存在' });
      cfg.activeAccountId = acc.id;
      const saved = await writeConfig(cfg);
      return sendJson(res, 200, await payload(saved));
    }
    case '/api/workbuddy/open-login': {
      try {
        await ensureGateway();
        return sendJson(res, 200, { ok: true });
      } catch (e) {
        return sendJson(res, 500, { ok: false, error: e?.message || '启动授权通道失败' });
      }
    }
    case '/api/workbuddy/close-login': {
      closeLoginTerminal();
      stopManagedGateway();
      return sendJson(res, 200, { ok: true });
    }
    default:
      return sendJson(res, 404, { ok: false, error: '接口不存在' });
  }
}

async function serveStatic(req, res, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Method Not Allowed');
  }
  if (url.pathname === '/' || url.pathname === '/index.html') {
    res.writeHead(302, { Location: PAGE_PATH });
    return res.end();
  }
  let decoded;
  try {
    decoded = decodeURIComponent(url.pathname);
  } catch {
    res.writeHead(400);
    return res.end('Bad Request');
  }
  const rel = decoded.replace(/^\/+/, '');
  const first = rel.split('/')[0];
  if (!ALLOWED_STATIC.includes(first)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Not Found');
  }
  const allowedRoot = path.resolve(V2_ROOT, first);
  const file = path.resolve(V2_ROOT, rel);
  if (file !== allowedRoot && !file.startsWith(allowedRoot + path.sep)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }
  try {
    const stat = await fsp.stat(file);
    if (!stat.isFile()) throw new Error('not file');
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Content-Length': stat.size,
      'Cache-Control': 'no-store',
    });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).pipe(res);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
  }
}

function applyCors(req, res) {
  const origin = req.headers.origin;
  const allowed = new Set(['null', `http://127.0.0.1:${PORT}`, `http://localhost:${PORT}`]);
  if (origin && !allowed.has(origin)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Origin not allowed');
    return false;
  }
  res.setHeader('Access-Control-Allow-Origin', origin || 'null');
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Headers', 'content-type, x-ye17-workbench');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  return true;
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${HOST}:${PORT}`);
  if (url.pathname.startsWith('/api/')) {
    if (!applyCors(req, res)) return;
    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      return res.end();
    }
    handleApi(req, res, url).catch((e) => {
      if (!res.headersSent) sendJson(res, 500, { ok: false, error: '本地服务内部错误：' + (e?.message || '') });
      else res.end();
    });
    return;
  }
  serveStatic(req, res, url);
});

server.on('error', (e) => {
  console.error('WorkBuddy 账号配置服务启动失败：' + e.message);
  process.exit(1);
});

process.on('exit', () => stopManagedGateway());
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
  process.on(sig, () => {
    stopManagedGateway();
    closeLoginTerminal();
    process.exit(0);
  });
}

server.listen(PORT, HOST, () => {
  console.log(`WorkBuddy 账号配置服务已启动：http://${HOST}:${PORT}/`);
  console.log('页面：M1 全景交互版 · P45 AI 配置 · WorkBuddy 账号');
  console.log('关闭本窗口或按 Ctrl+C 停止服务（不影响已保存的账号配置）。');
});
