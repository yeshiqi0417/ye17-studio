import { init } from './workspace.js';
import { collect, fail, job } from './core.js';
import { runHarnessTask } from './harness.js';
import { runWorkBuddyTask } from './workbuddy.js';
import { runCodexTask } from './codex.js';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const [root, id] = process.argv.slice(2);
if (!root || !id) throw Error('缺少工作区或任务编号');
const s = init(root);
const executionDir = mkdtempSync(join(tmpdir(), 'ye17-executor-'));
try {
  const executor = job(s, id).task.executor;
  if (executor === 'harness') runHarnessTask(s, id, { cwd: executionDir });
  else if (executor === 'workbuddy') runWorkBuddyTask(s, id, { cwd: executionDir });
  else if (executor === 'codex') runCodexTask(s, id, { cwd: executionDir });
  else throw Error('不支持此执行端');
  collect(s, id);
} catch (e) {
  const message = e instanceof Error ? e.message : String(e);
  try { if (job(s, id).state === '执行中') fail(s, id, message); } catch {}
  console.error(message);
  process.exitCode = 1;
} finally { s.db.close(); rmSync(executionDir, { recursive: true, force: true }); }
