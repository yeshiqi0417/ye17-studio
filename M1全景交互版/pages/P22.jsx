return <RealWork page={22} go={go} />
const i=s.opCur??0,o=s.opinions[i],at=o?.step||s.returnTo||23
const revise=patch=>set({opinions:s.opinions.map((v,j)=>j===i?{...v,...patch}:v)})
const zones=o?.quote?['选区']:['开头','结尾','当前步骤','整篇'], impact=({23:'内容稿 → 口播 → 关联镜头与发布材料',24:'口播 → 录制卡与镜头时间',25:'标题与封面 → 对应平台比例',26:'所选镜头 → 拍摄清单',28:'当前平台文案'})[at]||stageName(at)
const base=(at===24?s.voice??s.script:s.script)||'',spans=[...base.matchAll(/[^\n]+/g)].filter(x=>x[0].trim()),parts=spans.map(x=>x[0])
const direct=[23,24].includes(at)&&o?.targetKind!=='思路',scope=o?.scope
const guess=o?.clean.match(/(?:改成|改为|换成|换为|变成)([^，。；\n]+)/)?.[1]
const replacement=o?.replacement??(direct&&['开头','结尾'].includes(scope)?guess||'':'')
const targeted=scope==='选区',snapshotParts=[...(o?.baseSnapshot??base).matchAll(/[^\n]+/g)].filter(x=>x[0].trim()).map(x=>x[0])
const unchanged=o?.baseSnapshot===undefined||(!direct?true:scope==='开头'?snapshotParts[0]===parts[0]:scope==='结尾'?snapshotParts.at(-1)===parts.at(-1):base===o.baseSnapshot)
const valid=(targeted?base.slice(o.offset,o.offset+o.quote.length)===o.quote:unchanged)&&(!o?.keep||snapshotParts.at(-1)===parts.at(-1))
const span=scope==='开头'?spans[0]:scope==='结尾'?spans.at(-1):null
const preview=targeted?base.slice(0,o.offset)+replacement+base.slice(o.offset+o.quote.length):span?base.slice(0,span.index)+replacement+base.slice(span.index+span[0].length):replacement
const related=direct&&replacement.trim()?s.opinions.filter(x=>x.id!==o?.id&&x.status==='已应用'&&x.step===at&&x.scope===scope&&(!targeted||x.offset===o.offset&&x.quote===o.quote)):[]
const releaseWaiting=(updates={})=>s.tasks.map(t=>t.workId===s.workIds[s.work]&&t.waitForInput&&t.state==='等我确认'&&t.sourcePage===(s.awaiting||s.returnTo||23)?{...t,state:'待处理',waitForInput:false,initialInputSnapshot:t.initialInputSnapshot||t.inputSnapshot,inputSnapshot:taskInput({...s,...updates}),inputVersion:'预约处理后的作品输入 · 演示'}:t)
const fulfillsWait=!!(s.wait&&o&&at===s.awaiting&&(at!==23||(s.waitContext?.targetKind==='思路')===(o.targetKind==='思路'))&&(at!==25||!s.waitContext?.coverPanel||s.waitContext.coverPanel===(o.coverPanel||'设计'))&&(at!==28||s.waitContext?.relPlat===undefined||s.waitContext.relPlat===(o.relPlat??0))&&!(s.waitContext?.returnPage===20&&o.returnPage===20&&s.waitContext.returnView!==o.returnView))
function apply(replacePrevious=false){
 if(!valid&&replacement.trim())return toast('原文已变化，请重新提交或清空替换文字');if(!o.clean.trim())return toast('不能应用空意见')
 if(direct&&o.keep&&replacement.trim()&&parts.length&&[...preview.matchAll(/[^\n]+/g)].filter(x=>x[0].trim()).at(-1)?.[0]!==parts.at(-1))return toast('末段已标记保留，请保留原末段或取消保留')
 const lockKey=at===24?'voiceLocks':'locks',ownLocks=s[lockKey]||[],newLocks=[...new Set([...ownLocks,...(o.keep&&parts.length?[parts.at(-1)]:[])])],required=at===24?[...s.locks,...newLocks]:newLocks
 if(direct&&replacement.trim()&&(required.some(x=>!preview.includes(x))||(at===23&&!moveLockedRanges(base,preview,s.lockRanges||[]))))return toast('和保留句冲突，请保留原句或先解除锁定')
 const voiceSpan=span?[span.index,span.index+span[0].length]:undefined
 if(direct&&at===24&&replacement.trim()&&!moveVoice({...s,voiceLocks:newLocks},preview,voiceSpan))return toast('修改涉及口播锁句，请先解锁')
 const next=s.opinions.map(x=>x.id===o.id?{...o,status:'已应用',replacement,impact}:replacePrevious&&related.includes(x)?{...x,status:'已替代'}:x)
 const draft=direct&&replacement.trim()?{[at===24?'voice':'script']:preview,voiceCard:false,scriptHistory:[...list('scriptHistory'),{step:at,text:base}]}:{}
 returnIntent(o,{...draft,voiceSpan,...(direct?{[lockKey]:newLocks}:{}),opinions:next,wait:s.wait&&!fulfillsWait,awaiting:fulfillsWait?null:s.awaiting,...(fulfillsWait?{waitContext:null}:{}),instruction:o.clean,impact,...(fulfillsWait?{tasks:releaseWaiting({...draft,...(direct?{[lockKey]:newLocks}:{}),opinions:next})}:{})})
 toast(replacement.trim()?'已更新指定范围，其余保留':'已带入本步要求，未自动改写原文')
}
return <>{title('意见与变更预览','核对原话、影响范围与要保留的内容。',actions(b('返回作品',20),main('跟总管说',()=>go(21,{chatMode:1,returnTo:s.awaiting||s.returnTo||23,...(s.wait?{intentContext:s.waitContext}:{})}),'Mic')))}
{s.wait&&<div className="notice">已预约 · 到「{intentLabel(s.awaiting||s.returnTo,s.waitContext||{})}」前等你补充。{actions(b('直接继续',()=>returnIntent({step:s.awaiting||s.returnTo||23,...s.waitContext},{wait:false,awaiting:null,waitContext:null,tasks:releaseWaiting()})),b('取消预约',()=>set({wait:false,awaiting:null,waitContext:null,tasks:releaseWaiting()})))}</div>}
<div className="split"><div className="stack">{o?box('变更预览 · '+intentLabel(at,o),<div className="stack">
<div className="callout"><small>本人原话</small>{o.raw}</div>
{o.status==='待确认'?<>
<label>整理后的要求<textarea value={o.clean} onChange={e=>revise({clean:e.target.value})}/></label>
{targeted&&<div className="callout">所选原文 · {o.quote}</div>}{direct&&!valid&&<div className="notice">原文已变化，请重新核对。可以清空替换文字仅记录要求，或回到原环节重新提交。{!targeted&&b('以当前内容重新预览',()=>revise({baseSnapshot:base}),'soft','RefreshCw')}</div>}<label>作用范围<select value={scope} onChange={e=>revise({scope:e.target.value,replacement:''})}>{zones.map(x=><option key={x}>{x}</option>)}</select></label>
{direct&&<><label>{scope==='当前步骤'||scope==='整篇'?'替换整篇正文':'替换'+scope} · 留空仅记为要求<textarea value={replacement} onChange={e=>revise({replacement:e.target.value})}/></label>
<label className="tick"><input type="checkbox" checked={!!o.keep} onChange={()=>revise({keep:!o.keep})}/>保留末段原话</label>
{valid&&replacement&&<div className="callout"><small>应用后</small>{preview}</div>}</>}
<p>需复核 · {impact}{at===28&&o.relPlat!==undefined?' · '+channels[o.relPlat]:''}</p><small>{direct?'确认后仅修改预览的文字范围；其他文字保留。':'当前环节仅记录要求，不会自动修改已有内容。'}</small>
{related.length>0&&<div className="notice">同一位置已有 {related.length} 条已确认要求，请选择是否替代。{related.map(x=><p key={x.id}>{x.clean}</p>)}</div>}
{related.length?actions(main('确认并替代旧要求',()=>apply(true),'Check'),b('保留两条并继续',()=>apply(false)),b('不采用',()=>revise({status:'未采用'}),'bare')):actions(main('确认并继续',()=>apply(false),'Check'),b('不采用',()=>revise({status:'未采用'}),'bare'))}</>:<>
{tag(o.status)}<p>{o.clean}</p><p>{o.impact}</p>
{actions(b('回到对应步骤',()=>returnIntent(o)),o.status==='已应用'&&b('撤回要求',()=>confirm('撤回这条要求','后续不再使用，已有正文和人工锁保持不变。',()=>revise({status:'已撤回'}))))}</>}
</div>):empty('还没有提交意见',main('现在补充',()=>go(21,{chatMode:1})))}</div>
<div className="stack">{box('我的意见 · '+s.opinions.length,s.opinions.map((x,j)=>row(x.clean,intentLabel(x.step,x)+' · '+x.status,b(i===j?'当前':'查看',()=>set({opCur:j}),i===j?'soft':''))))}
{box('保留原句',(s.locks.length||s.voiceLocks?.length)?<>{s.locks.map(x=>row(x,'内容稿锁定',b('解锁',()=>confirm('解除锁定',x,()=>toggle('locks',x))),'LockKeyhole'))}{(s.voiceLocks||[]).map(x=>row(x,'口播稿锁定',b('解锁',()=>confirm('解除锁定',x,()=>toggle('voiceLocks',x))),'LockKeyhole'))}</>:<small>未锁定</small>)}</div></div></>

