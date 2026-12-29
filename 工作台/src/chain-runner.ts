import {mkdtempSync,rmSync,writeFileSync,renameSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {init} from './workspace.js';
import {job,folder,collect,fail} from './core.js';
import {prepareTask,parseDeliverables,writeResult} from './executor.js';
import {invokeRole} from './roles.js';
const [root,id]=process.argv.slice(2);if(!root||!id)throw Error('缺少任务参数');const s=init(root),dir=folder(s,id),cwd=mkdtempSync(join(tmpdir(),'ye17-chain-'));
type Step={role:string,state:string,sessionId?:string|null,durationMs?:number,output?:string};
const steps:Step[]=[{role:'总管 · Codex',state:'等待'},{role:'创作 · DeepSeek Harness',state:'等待'},{role:'复核 · DeepSeek Harness（独立会话）',state:'等待'}];
function save(state:string,error=''){const tmp=join(dir,'chain.tmp');writeFileSync(tmp,JSON.stringify({state,steps,error,updatedAt:new Date().toISOString()}));renameSync(tmp,join(dir,'chain.json'))}
function run(i:number,fn:()=>ReturnType<typeof invokeRole>){steps[i]!.state='执行中';save('执行中');const result=fn();Object.assign(steps[i]!,{state:'已完成',sessionId:result.sessionId,durationMs:result.durationMs,output:result.text});save('执行中');return result}
try {
 const initial=prepareTask(s,id,'harness');const base=initial.prompt;
 const context=['作品标题：'+initial.w.title,'原稿：\n'+initial.source,'本人公开要求：\n'+(initial.t.instructions?.join('\n')||'无'),'锁定原句：\n'+(initial.t.constraints.join('\n')||'无'),'本人退回意见：\n'+(initial.t.feedback||'无')].join('\n\n');save('执行中');
 const checkPublic=(text:string)=>{if(initial.w.notes.some(n=>n.privacy!=='可公开'&&n.original&&text.includes(n.original)))throw Error('交接结果疑似包含仅本人资料，已暂停外发');};
 const plan=run(0,()=>invokeRole('codex','你是作品总管。依据用户原稿制定创作任务计划、需保留观点、事实缺口和验收要点。禁止编造事实。只返回简洁的计划文字。\n\n'+context,cwd));
 prepareTask(s,id,'harness');checkPublic(plan.text);
 const creative=run(1,()=>invokeRole('harness',base+'\n\n总管计划（如与原稿冲突，以原稿为准）：\n'+plan.text,cwd));const files=parseDeliverables(creative.text);
 prepareTask(s,id,'harness');checkPublic(creative.text);
 const check=run(2,()=>invokeRole('harness','你是独立复核。以原稿为依据审查候选文案、口播、标题、镜头表和素材引用。指出无依据事实、遗漏、与计划的偏差和待本人决定事项；没有问题也说明检查范围。不要修改候选，不要将建议写成事实。\n\n原始要求：\n'+context+'\n\n总管计划：\n'+plan.text+'\n\n候选产物：\n'+creative.text,cwd));
 if(!creative.sessionId||!check.sessionId||creative.sessionId===check.sessionId)throw Error('未能确认创作与复核使用独立会话');
 prepareTask(s,id,'harness');
 writeResult(s,id,{label:'Codex 与 DeepSeek 协作',detail:'Codex 规划、DeepSeek 创作、DeepSeek 独立会话复核',sessionId:creative.sessionId,durationMs:steps.reduce((a,b)=>a+(b.durationMs||0),0),exitCode:0,raw:creative.text},files,{chain:true});
 collect(s,id);save('待本人验收');
} catch(e){const message=e instanceof Error?e.message:String(e);const current=steps.find(x=>x.state==='执行中');if(current)current.state='失败';try{save('失败',message)}catch{}try{if(job(s,id).state==='执行中')fail(s,id,message)}catch{}process.exitCode=1;}finally{s.db.close();rmSync(cwd,{recursive:true,force:true})}
