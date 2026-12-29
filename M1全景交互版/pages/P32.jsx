const tasks=s.tasks||[],tk=s.activeTaskId?tasks.find(t=>t.id===s.activeTaskId):tasks[s.activeJob||0],tab=s.taskTab||0
if(!tk)return <>{title('任务详情','任务不存在或已删除。',b('返回任务中心',31))}{empty('这个任务已经不在了',b('回任务中心',31))}</>
const workIdx=tk.workId?s.workIds.indexOf(tk.workId):-1,state=tk.state,history=tk.attempts||[]
const currentDoc=workIdx>=0?docAt(workIdx):null,staleInput=!!(tk.inputSnapshot&&currentDoc&&taskInputChanged(tk.inputSnapshot,currentDoc)),reviews=tk.reviews||[]
const change=patch=>taskChange(tk.id,patch)
const kindName=({改进:'工作台改进',作品:'作品任务',外部:'外部项目'})[tk.kind]||tk.kind
const canSource=!!(tk.workId||tk.sourceType==='参考素材'||tk.sourcePage||tk.kind==='改进')
const finishAccept=()=>change({state:'已完成',finished:'刚刚',review:'本人验收通过',reviews:[...reviews,{decision:'通过',note:staleInput?'确认时作品输入已变化':'本人验收通过',at:'刚刚'}]})
const accept=()=>staleInput?confirm('输入版本已变化','作品输入与任务创建时的快照不同。确认通过的是任务结果，作品仍需按当前版本复核。',finishAccept,'仍然通过'):finishAccept()
const reject=()=>ask('退回任务','写下需要修改的地方',v=>change({state:'已退回',review:v,reviews:[...reviews,{decision:'退回',note:v,at:'刚刚'}]}),'','确认退回')
const simulateResult=failed=>ask(failed?'模拟失败':'模拟返回结果',failed?'填写失败原因':'填写执行结果',v=>{const a={number:history.length+1,state:failed?'失败':'已返回',result:v,engine:tk.engine,cost:'未记录',finished:'刚刚',inputVersion:tk.inputVersion||'未记录'};change({state:failed?'失败':'待验收',result:v,attempts:[...history,a]})},'',failed?'记录失败':'提交验收')
return <>{title('任务详情',tk.title,actions(b('返回任务中心',31,'','ChevronLeft'),canSource&&b('打开关联来源',()=>taskSource(tk),'soft','ExternalLink')))}
<div className="split"><div className="stack">
{box(null,<div className="stack">{actions(tag(state,['失败','等我确认','待验收','结果待核对','已退回'].includes(state)?'amber':''),tag(kindName,'gray'),tag(tk.id,'gray'))}<h2>{tk.title}</h2><p style={{whiteSpace:'pre-line'}}>{tk.desc}</p><small>提交 {tk.submitted} · {tk.when} · {tk.engine} · 费用 {tk.cost}</small>{tk.imgs>0&&<small>{tk.imgs} 张截图 · 演示只记录数量</small>}</div>)}
{tabs(['概览','执行记录','验收','产物'],'taskTab')}
{tab===0&&box('任务信息',<div className="stack">{staleInput&&<div className="notice">作品输入已变化，当前任务仍基于创建时的输入快照。请核对后再验收。</div>}{[
['关联来源',tk.workId?(workIdx>=0?s.works[workIdx]:'关联作品已移除'):tk.sourceType==='参考素材'?names[tk.sourceIndex??0]:tk.project],
['来源类型',tk.sourceType||kindName],['执行环节',tk.sourceView===5?'思路':tk.sourcePanel==='标题'?'标题':tk.sourcePage?stageName(tk.sourcePage):'未指定'],['输入版本',tk.inputVersion||'示例任务，未记录输入快照'],
['执行引擎',tk.engine],['计划时间',tk.when],['预算上限',tk.budget!=null?'¥'+tk.budget:'未记录'],['实际费用',tk.cost||'未记录']
].map(([k,v])=><div key={k}>{row(k,v,null)}</div>)}{tk.inputSnapshot&&b('查看输入快照',()=>info('创建任务时的输入',<div className="stack"><strong>内容稿</strong><p style={{whiteSpace:'pre-wrap'}}>{tk.inputSnapshot.script||'空'}</p><strong>口播稿</strong><p style={{whiteSpace:'pre-wrap'}}>{tk.inputSnapshot.voice??'尚未生成'}</p>{tk.inputSnapshot.shots&&<><strong>镜头关联</strong><p>{Object.keys(tk.inputSnapshot.shots).length} 镜 · {Object.values(tk.inputSnapshot.shots).map(x=>x.file||x.pic||'待补').join('、')||'尚无镜头'}</p></>}{tk.inputSnapshot.cover&&<><strong>封面</strong><p>{tk.inputSnapshot.cover.ratio} · {tk.inputSnapshot.cover.copy}</p></>}{tk.inputSnapshot.context&&<><strong>创作目标与依据</strong><p style={{whiteSpace:'pre-wrap'}}>{[tk.inputSnapshot.context.goal,tk.inputSnapshot.context.angle&&'角度 · '+tk.inputSnapshot.context.angle,tk.inputSnapshot.context.audience&&'受众 · '+tk.inputSnapshot.context.audience,tk.inputSnapshot.context.note&&'补充 · '+tk.inputSnapshot.context.note,...(tk.inputSnapshot.context.refs||[]).map(x=>'素材 · '+x.t)].filter(Boolean).join('\n')}</p></>}</div>),'bare','BookOpen')}{canSource?b('打开来源',()=>taskSource(tk),'soft','ExternalLink'):<small>未关联可打开的来源</small>}</div>)}
{tab===1&&box('执行记录',<div className="stack">{history.length?history.map((a,i)=><div className="callout" key={i}><strong>第 {a.number||i+1} 次 · {a.state}</strong><small>{a.engine||tk.engine} · {a.finished||'时间未记录'} · 费用 {a.cost||'未记录'}</small>{a.result&&<p>{a.result}</p>}</div>):<small>尚无执行记录。演示不会调用执行端。</small>}{state==='待处理'&&history.length>0&&tag('已重新排队，等待下一次执行','gray')}</div>)}
{tab===2&&box('验收记录',<div className="stack">{reviews.length?reviews.map((r,i)=><div className="callout" key={i}><strong>{r.decision} · {r.at}</strong><p>{r.note}</p></div>):tk.review?<div className="callout">{tk.review}</div>:<small>尚无验收记录。</small>}{state==='待验收'&&actions(main('验收通过',accept,'Check'),b('退回修改',reject,'','RotateCcw'))}</div>)}
{tab===3&&box('任务产物',tk.outputs?.length?tk.outputs.map((x,i)=><div key={i}>{row(x.name,x.detail||'',null,'FileText')}</div>):<small>尚无已记录的产物。</small>)}
</div><div className="stack">
{box('当前状态',<div className="stack"><p>{({失败:'请查看失败原因，确认输入后重试。',待处理:'等待派发。此页面为模拟预览。',执行中:'演示任务正在执行。',等我确认:'需要你处理后才能继续。',待验收:'请核对结果并决定通过或退回。',已退回:'修改要求已记录，可以重新入队。',已暂停:'任务已暂停派发。',结果待核对:'取消请求已记录，需确认执行结果后再继续。',已完成:'任务已完成。',已取消:'任务已取消。'})[state]||'等待处理。'}</p>
{staleInput&&<div className="notice">作品输入已变化，本任务的输入快照保持不变。</div>}
{state==='失败'&&tk.result&&<div className="notice">{tk.result}</div>}
{state==='已退回'&&tk.review&&<div className="notice">退回原因 · {tk.review}</div>}
{actions((state==='失败'||state==='已退回')&&main('重新入队',()=>retryTask(tk),'RefreshCw'),state==='待验收'&&main('验收通过',accept,'Check'),state==='待验收'&&b('退回修改',reject),state==='等我确认'&&canSource&&main('去处理',()=>taskHandle(tk)),state==='待处理'&&b('暂停派发',()=>change({state:'已暂停'})),state==='已暂停'&&b('继续派发',()=>change({state:'待处理'})),state==='待处理'&&b('取消任务',()=>change({state:'已取消',finished:'刚刚'})),state==='执行中'&&b('请求取消',()=>confirm('请求取消','演示中将标记结果待核对。',()=>change({state:'结果待核对'}))),state==='结果待核对'&&b('确认未执行，返回队列',()=>confirm('确认未执行','将此任务重新排队。',()=>change({state:'待处理'}))))}
{state==='待处理'&&b('模拟开始执行',()=>change({state:'执行中'}),'bare','Play')}
{state==='执行中'&&actions(b('模拟返回结果',()=>simulateResult(false),'bare'),b('模拟执行失败',()=>simulateResult(true),'bare'))}
</div>)}
{box(tk.kind==='改进'?'改进任务验收':'交付与回收',<div className="stack"><small>{tk.kind==='改进'?'核对问题是否解决、改动范围和测试结果。':'核对关联来源、输入版本与产物后决定是否采用。'}</small>{tk.result&&<div className="callout">{tk.result}</div>}<small>当前为交互演示，结果、时间和费用均为示例。</small></div>)}
{box('手动任务包',<div className="stack"><small>演示入口，不会写入文件或读取本机目录。</small>{actions(b('预览任务包',()=>info('任务包预览',<div className="stack"><strong>{tk.title}</strong><p>{tk.desc}</p><small>来源 · {tk.project}　/　引擎 · {tk.engine}</small></div>),'','FolderOpen'),['待处理','执行中','结果待核对'].includes(state)&&b('模拟回收结果',()=>ask('模拟回收结果','填写本次结果说明，回收后进入待验收',v=>{const a={number:history.length+1,state:'模拟回收',result:v,engine:tk.engine,cost:'未记录',finished:'刚刚',inputVersion:tk.inputVersion||'未记录'};change({state:'待验收',result:v,attempts:[...history,a]})},'','模拟回收'),'bare','Download'))}</div>)}
</div></div></>
