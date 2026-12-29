import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn, type ChildProcess} from 'node:child_process';
import {createServer,request} from 'node:http';
import {mkdtempSync,rmSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
function port():Promise<number>{return new Promise((ok,no)=>{const s=createServer();s.on('error',no);s.listen(0,'127.0.0.1',()=>{const a=s.address();if(!a||typeof a==='string')return no(Error('端口无效'));const p=a.port;s.close(()=>ok(p))})})}
function start(file:string,env:Record<string,string>):Promise<ChildProcess>{return new Promise((ok,no)=>{const c=spawn(process.execPath,[file],{env:{...process.env,...env},stdio:['ignore','pipe','pipe'],windowsHide:true});let err='';c.stderr?.on('data',x=>err+=x);c.once('error',no);c.once('exit',()=>no(Error('服务退出：'+err)));c.stdout?.once('data',()=>ok(c))})}
function post(p:number,url:string,body:object):Promise<{status:number,body:any}>{return new Promise((ok,no)=>{const q=request({host:'127.0.0.1',port:p,path:url,method:'POST',headers:{origin:`http://127.0.0.1:${p}`,'x-ye17-workbench':'1','content-type':'application/json'}},r=>{let s='';r.on('data',v=>s+=v);r.on('end',()=>{try{ok({status:r.statusCode||0,body:JSON.parse(s)})}catch(e){no(e)}})});q.on('error',no);q.end(JSON.stringify(body))})}
function stop(c:ChildProcess){return new Promise<void>(ok=>{if(c.exitCode!==null)return ok();c.once('exit',()=>ok());c.kill()})}
test('授权及派单保护：隔离服务拒绝 WorkBuddy，不启动登录或 AI',async()=>{
 const root=mkdtempSync(join(tmpdir(),'ye17-auth-guard-')),p=await port(),q=await port();let a:ChildProcess|undefined,b:ChildProcess|undefined;
 try{const repo=resolve(fileURLToPath(new URL('../../../',import.meta.url)));a=await start(join(repo,'wb-accounts','server.mjs'),{PORT:String(p),USERPROFILE:root});b=await start(fileURLToPath(new URL('../src/server.js',import.meta.url)),{YE17_PORT:String(q),YE17_WORKSPACE:join(root,'workspace')});
 for(const route of ['accounts/quick-login','accounts/browser-login','accounts/activate-live','accounts/confirm','open-login','close-login','switch']){const r=await post(p,'/api/workbuddy/'+route,{});assert.equal(r.status,409,route)}
 const created=await post(q,'/api/create',{title:'隔离测试',source:'公开测试'});assert.equal(created.status,200);
 const blocked=await post(q,'/api/dispatch',{id:created.body.id,executor:'workbuddy',authorized:true});assert.equal(blocked.status,400);assert.match(blocked.body.error,/暂时停用/);
 const unapproved=await post(q,'/api/dispatch',{id:created.body.id,executor:'harness',chain:true,authorized:false});assert.equal(unapproved.status,400);assert.match(unapproved.body.error,/外发授权/);
 }finally{if(a)await stop(a);if(b)await stop(b);rmSync(root,{recursive:true,force:true})}
});
