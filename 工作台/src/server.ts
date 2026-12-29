import http from 'node:http';
import { readFileSync, existsSync, openSync, closeSync } from 'node:fs';
import { join, resolve, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { init, digest } from './workspace.js';
import { create, draft, work, job, dispatch, authorizeExternal, review, confirm, fail, folder, intent, collect, editVersion, editSource } from './core.js';
import { listSources, addSource, removeSource, listMaterials, listCombos, addMaterial, updateMaterial, removeMaterial, saveCombo, removeCombo } from './collect.js';
import { getRelease, saveDraft, setChecked, registerVideo, recordPublished, assemblePackage } from './release.js';
import { skill } from '../fixtures/sample.js';

const project = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const root = resolve(process.env.YE17_WORKSPACE || join(project, '..', '个人工作区'));
const port = Number(process.env.YE17_PORT || 8790);
const s = init(root);
const active = new Set<string>();
const json = (res: http.ServerResponse, status: number, obj: unknown) => { res.writeHead(status, {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}); res.end(JSON.stringify(obj)); };
const body = async (req: http.IncomingMessage) => { let text=''; for await (const c of req) { text += c; if (text.length > 500000) throw Error('请求过大'); } return JSON.parse(text || '{}'); };
const listWorks = () => s.db.prepare('SELECT body FROM works ORDER BY rowid DESC').all().map(r => JSON.parse(String(r.body)));
const listTasks = (id: string) => s.db.prepare('SELECT id FROM tasks WHERE work=? ORDER BY rowid DESC').all(id).map(r => { const x=job(s,String(r.id)); const e=s.db.prepare("SELECT body FROM events WHERE work=? AND kind='失败原因' AND json_extract(body,'$.id')=? ORDER BY seq DESC LIMIT 1").get(id,String(r.id)); let chain=null;try {chain=JSON.parse(readFileSync(join(folder(s,String(r.id)),'chain.json'),'utf8'))} catch {} return {...x, chain, monitoring: x.state !== '执行中' || active.has(String(r.id)), error:e ? JSON.parse(String(e.body)).reason : null}; });
const versions = (id: string) => s.db.prepare('SELECT versions.body FROM versions JOIN tasks ON versions.task=tasks.id WHERE tasks.work=? ORDER BY versions.rowid DESC').all(id).map(r=>JSON.parse(String(r.body)));
function preview(id: string) {
  const w=work(s,id), source=readFileSync(draft(s,id),'utf8');
  const prev=s.db.prepare("SELECT body FROM events WHERE work=? AND kind='验收' ORDER BY seq DESC LIMIT 1").get(id);
  const assessment=prev?JSON.parse(String(prev.body)):null;
  const feedback=assessment&&!assessment.pass?String(assessment.reason):'';
  const locked=w.notes.filter(n=>n.action==='锁定'&&w.stage.locked.includes(n.id)&&n.privacy==='可公开').map(n=>n.original);
  const instructions=w.notes.filter(n=>n.action==='修改'&&n.privacy==='可公开'&&!w.notes.some(x=>x.action==='撤回'&&x.targetId===n.id)).map(n=>n.instruction);
  const outgoing=[w.title,source,feedback,...locked,...instructions].join('\n');
  const privacyConflict=w.notes.some(n=>n.privacy!=='可公开'&&n.original&&outgoing.includes(n.original));
  let currentStale=false;
  if(w.current){const row=s.db.prepare('SELECT task FROM versions WHERE id=?').get(w.current);if(row){const t=job(s,String(row.task)).task;currentStale=t.revision!==w.revision||t.inputHash!==digest(source);}}
  return { work:w, source, sourceHash:digest(source), currentStale, feedback, locked, instructions, privacyConflict, previewToken:digest(JSON.stringify([w.title,source,feedback,locked,instructions,w.revision])) };
}
async function route(req: http.IncomingMessage, res: http.ServerResponse) {
  const host = req.headers.host || '';
  if (host !== `127.0.0.1:${port}` && host !== `localhost:${port}`) return json(res,403,{error:'无效的访问地址'});
  const origin=req.headers.origin;
  if (origin && origin !== `http://${host}`) return json(res,403,{error:'来源不允许'});
  const u=new URL(req.url || '/',`http://${host}`);
  if (req.method==='GET' && (u.pathname==='/' || ['/prototype.js','/ui.css'].includes(u.pathname))) { const name=u.pathname==='/'?'index.html':u.pathname.slice(1); const type=name.endsWith('.js')?'application/javascript':name.endsWith('.css')?'text/css':'text/html'; res.writeHead(200,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}); return res.end(readFileSync(join(project,'..','M1全景交互版',name))); }
  { const p=decodeURIComponent(u.pathname); if (req.method==='GET' && /^\/M1界面预览\/assets\/[\w-]+\.png$/.test(p)) { const file=join(project,'..','M1界面预览','assets',p.split('/').pop()!); if(!existsSync(file)) return json(res,404,{error:'不存在'}); res.writeHead(200,{'Content-Type':'image/png','Cache-Control':'max-age=3600','X-Content-Type-Options':'nosniff'}); return res.end(readFileSync(file)); } }
  if (req.method==='GET' && ['/app.js','/style.css'].includes(u.pathname)) { res.writeHead(200,{'Content-Type':u.pathname.endsWith('.js')?'application/javascript; charset=utf-8':'text/css; charset=utf-8'}); return res.end(readFileSync(join(project,'public',basename(u.pathname)))); }
  if (!u.pathname.startsWith('/api/')) return json(res,404,{error:'不存在'});
  if (req.method==='GET' && u.pathname==='/api/executors') {
    const configured=[{id:'harness',name:'DeepSeek Harness',path:process.env.YE17_DSH_BIN||'D:\\Program Files\\DeepSeek Harness\\resources\\runtime\\cli\\bin\\dsh.cmd'}, {id:'workbuddy',name:'WorkBuddy CLI',path:process.env.YE17_WB_CLI||'D:\\tool\\NodeJs\\node_global\\node_modules\\@tencent-ai\\codebuddy-code\\bin\\codebuddy'}, {id:'codex',name:'Codex CLI',path:process.env.YE17_CODEX_BIN||'C:\\Users\\Administrator\\AppData\\Local\\Programs\\OpenAI\\Codex\\bin\\codex.exe'}];
    return json(res,200,{executors:configured.map(x=>{const row=s.db.prepare("SELECT state,version FROM tasks WHERE json_extract(body,'$.executor')=? ORDER BY rowid DESC LIMIT 1").get(x.id);return {id:x.id,name:x.name,installed:existsSync(x.path),lastState:row?.state||null,hasVersion:!!row?.version};})});
  }
  if (req.method==='GET' && u.pathname==='/api/works') return json(res,200,{works:listWorks()});
  if (req.method==='GET' && u.pathname==='/api/sources') return json(res,200,{sources:listSources(s)});
  if (req.method==='GET' && u.pathname==='/api/materials') return json(res,200,{materials:listMaterials(s),combos:listCombos(s),sources:listSources(s)});
  if (req.method==='GET' && u.pathname==='/api/release') return json(res,200,getRelease(s,String(u.searchParams.get('work')||'')));
  if (req.method==='GET' && u.pathname==='/api/tasks') return json(res,200,{tasks:listWorks().flatMap(w=>listTasks(w.id).map(t=>({...t,workTitle:w.title})))});
  if (req.method==='GET' && u.pathname==='/api/task') { const id=String(u.searchParams.get('id')||''); const t=job(s,id); const events=s.db.prepare("SELECT kind,body,at FROM events WHERE work=? AND (json_extract(body,'$.id')=? OR json_extract(body,'$.task')=?) ORDER BY seq").all(t.task.work,id,id).map(e=>({kind:e.kind,body:JSON.parse(String(e.body)),at:e.at})); let chain=null;try{chain=JSON.parse(readFileSync(join(folder(s,id),'chain.json'),'utf8'))}catch{} return json(res,200,{...t,chain,workTitle:work(s,t.task.work).title,monitoring:t.state!=='执行中'||active.has(id),receipt:existsSync(join(folder(s,id),'result.json')),events}); }
  if (req.method==='GET' && u.pathname==='/api/work') { const id=String(u.searchParams.get('id') || ''); const data=preview(id); const sourceHistory=s.db.prepare("SELECT body,at FROM events WHERE work=? AND kind='原稿编辑' ORDER BY seq DESC").all(id).map(r=>({...JSON.parse(String(r.body)),at:r.at})); return json(res,200,{...data,sourceHistory,tasks:listTasks(id),versions:versions(id)}); }
  if (req.method==='GET' && u.pathname==='/api/source-history-file') { const id=String(u.searchParams.get('id')||''),change=String(u.searchParams.get('change')||''),side=String(u.searchParams.get('side')||''); work(s,id); if(!/^[\w-]{1,64}$/.test(change)||!['before','after'].includes(side)) throw Error('历史版本参数无效'); const row=s.db.prepare("SELECT body FROM events WHERE work=? AND kind='原稿编辑' AND json_extract(body,'$.id')=?").get(id,change);if(!row)throw Error('历史版本不存在');const entry=JSON.parse(String(row.body));const name=entry[side];if(!/^[\w-]+\.md$/.test(name))throw Error('历史文件异常');const data=readFileSync(join(root,'作品',id,'01_脚本文案','原稿修订',name));if(digest(data)!==entry[side+'Hash'])throw Error('历史原稿已被修改');res.writeHead(200,{'Content-Type':'text/plain; charset=utf-8','X-Content-Type-Options':'nosniff','Cache-Control':'no-store'});return res.end(data); }
  if (req.method==='GET' && u.pathname==='/api/file') { const id=String(u.searchParams.get('version')||''); if(!/^[\w-]{1,64}$/.test(id)) throw Error('版本编号无效'); const row=s.db.prepare('SELECT body FROM versions WHERE id=?').get(id); if(!row) throw Error('版本不存在'); const v=JSON.parse(String(row.body)); const name=String(u.searchParams.get('name')||''); const rel=Object.keys(v.files).find(p=>basename(p)===name); if(!rel) throw Error('文件不存在'); const data=readFileSync(join(root,rel)); if(digest(data)!==v.files[rel]) throw Error('版本文件已被修改，无法验收'); res.writeHead(200,{'Content-Type':name.endsWith('.png')?'image/png':'text/plain; charset=utf-8','X-Content-Type-Options':'nosniff','Cache-Control':'no-store'}); return res.end(data); }
  if (req.method!=='POST' || req.headers['x-ye17-workbench']!=='1' || !origin) return json(res,403,{error:'请求未获允许'});
  const b=await body(req);
  if (u.pathname==='/api/create') { const title=String(b.title||'').trim(), source=String(b.source||'').trim(); if(!title || !source || title.length>200 || source.length>50000) throw Error('请填写作品名称和原稿'); return json(res,200,{id:create(s,title,source)}); }
  if (u.pathname==='/api/edit-version') { if(!Number.isSafeInteger(b.revision)||typeof b.sourceHash!=='string'||typeof b.text!=='string'||!(b.current===null||typeof b.current==='string')) throw Error('编辑参数不完整'); return json(res,200,editVersion(s,String(b.id||''),String(b.version||''),String(b.name||''),b.text,b.revision,b.sourceHash,b.current)); }
  if (u.pathname==='/api/edit-source') { if(!Number.isSafeInteger(b.revision)||typeof b.sourceHash!=='string'||typeof b.text!=='string'||!(b.current===null||typeof b.current==='string')) throw Error('编辑参数不完整'); return json(res,200,editSource(s,String(b.id||''),b.text,b.revision,b.sourceHash,b.current)); }
  if (u.pathname==='/api/intent') { const id=String(b.id||''), action=String(b.action||''); if(!['修改','锁定','解锁','撤回'].includes(action)) throw Error('不支持的意见操作'); const value=String(b.text||'').trim(); if(['修改','锁定'].includes(action)&&(!value||value.length>4000)) throw Error('请填写意见或原句'); const targetId=String(b.targetId||''); const w=work(s,id); const scope=action==='修改'?'补充要求':'整篇'; intent(s,id,{id:randomUUID(),order:(w.notes.at(-1)?.order||0)+1,action:action as '修改'|'锁定'|'解锁'|'撤回',scope,original:value,instruction:value,privacy:b.privacy==='仅本人'?'仅本人':'可公开',actor:'本人',targetId:targetId||undefined});return json(res,200,{ok:true}); }
  if (u.pathname==='/api/recover') {const id=String(b.task||'');const t=job(s,id);if(t.state!=='执行中') throw Error('任务不在待核对状态');if(active.has(id)) throw Error('任务仍受当前服务监控，请等待完成');if(!existsSync(join(folder(s,id),'result.json'))) throw Error('未发现完整回执，不能确认执行结果，请先核对执行端；不会自动重新派单');const version=collect(s,id);return json(res,200,{version});}
  if (u.pathname==='/api/dispatch') { const id=String(b.id||''); const chain=b.chain===true; const executor=chain?'harness':String(b.executor||''); if(!['harness','workbuddy','codex'].includes(executor)) throw Error('请选择执行端'); if(executor==='workbuddy') throw Error('WorkBuddy 后台调用暂时停用，正在排查登录相互影响'); if(b.authorized!==true) throw Error('请确认本次外发授权'); const snapshot=preview(id); if(b.previewToken!==snapshot.previewToken) throw Error('内容已变化，请刷新后重新确认本次外发'); if(snapshot.privacyConflict) throw Error('本次外发内容包含仅本人资料，请先调整原稿或意见'); if(listTasks(id).some(x=>x.state==='执行中')) throw Error('该作品已有执行中或状态待核对的任务'); authorizeExternal(s,id,true); const task=randomUUID(); dispatch(s,id,task,skill,executor as 'harness'|'codex'); const logPath=join(folder(s,task),'runner.log'); let logFd:number|null=null; try { logFd=openSync(logPath,'a'); } catch {} const child=spawn(process.execPath,[join(project,'dist','src',chain?'chain-runner.js':'task-runner.js'),root,task],{windowsHide:true,stdio:logFd===null?'ignore':['ignore',logFd,logFd],detached:true}); if(logFd!==null) closeSync(logFd); active.add(task); child.unref(); child.on('error',e=>{active.delete(task); try {if(job(s,task).state==='执行中') fail(s,task,e.message);} catch {}}); child.on('exit',(code,signal)=>{ active.delete(task); try {if(job(s,task).state==='执行中') fail(s,task,'执行进程已中断（退出码 '+String(code??signal)+'），请检查任务后重新派单');} catch {} }); return json(res,200,{task}); }
  if (u.pathname==='/api/review') { const id=String(b.task||''); const t=job(s,id); if(!t.version) throw Error('任务尚无候选版本'); const reason=String(b.reason||'').trim(); if(!reason) throw Error('请填写验收说明或退回意见'); review(s,{task:id,version:t.version,pass:b.pass===true,reason,reviewer:'本人',evidence:['页面检查产物']}); return json(res,200,{ok:true}); }
  if (u.pathname==='/api/confirm') { confirm(s,String(b.id||''),String(b.version||'')); return json(res,200,{ok:true}); }
  if (u.pathname==='/api/source/add') return json(res,200,addSource(s,b));
  if (u.pathname==='/api/source/remove') { removeSource(s,String(b.id||'')); return json(res,200,{ok:true}); }
  if (u.pathname==='/api/material/add') return json(res,200,addMaterial(s,b));
  if (u.pathname==='/api/material/update') return json(res,200,updateMaterial(s,String(b.id||''),b));
  if (u.pathname==='/api/material/remove') { removeMaterial(s,String(b.id||'')); return json(res,200,{ok:true}); }
  if (u.pathname==='/api/combo/save') return json(res,200,saveCombo(s,b));
  if (u.pathname==='/api/combo/remove') { removeCombo(s,String(b.id||'')); return json(res,200,{ok:true}); }
  if (u.pathname==='/api/release/draft') return json(res,200,saveDraft(s,String(b.work||''),b.platform,b));
  if (u.pathname==='/api/release/check') return json(res,200,setChecked(s,String(b.work||''),b.platform,b.checked));
  if (u.pathname==='/api/release/video') return json(res,200,registerVideo(s,String(b.work||''),b.path));
  if (u.pathname==='/api/release/publish') return json(res,200,recordPublished(s,String(b.work||''),b.platform,b.url));
  if (u.pathname==='/api/release/package') return json(res,200,assemblePackage(s,String(b.work||'')));
  return json(res,404,{error:'接口不存在'});
}
const server=http.createServer((req,res)=>{ route(req,res).catch(e=>json(res,400,{error:e instanceof Error?e.message:'请求失败'})); });
server.listen(port,'127.0.0.1',()=>console.log(`工作台已启动：http://127.0.0.1:${port}/`));
