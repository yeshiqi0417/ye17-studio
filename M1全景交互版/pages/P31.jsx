const tasks=s.tasks||[],st=s.taskFilter||'全部',kind=s.taskKind||'改进',imgs=s.taskImgs||0
const kinds=['全部','改进','作品','外部'],labels=['全部类型','改进任务','作品任务','外部项目']
const states=['全部','需要我处理','失败','等我确认','结果待核对','待验收','已退回','执行中','待处理','已预约','已暂停','已完成','已取消']
const workId=s.taskWork||s.workIds[s.work],queryText=(s.taskQuery||'').trim().toLowerCase()
const rows=tasks.filter(t=>(!s.taskSrc||t.kind===kinds[s.taskSrc])&&(!s.onlyTimed||t.when.startsWith('定时'))&&[t.title,t.desc,t.id,t.project,t.engine].join(' ').toLowerCase().includes(queryText))
const inState=(t,k)=>k==='全部'||(k==='需要我处理'?needsAttention(t):t.state===k);const shown=rows.filter(t=>inState(t,st))
const priority=t=>({失败:0,等我确认:0,待验收:0,结果待核对:0,已退回:0,执行中:1,待处理:2,已预约:3,已暂停:3})[t.state]??4
shown.sort((a,b)=>priority(a)-priority(b))
const groups=shown.reduce((acc,t)=>{const key=t.workId||('source-'+(t.sourceType||t.project)+'-'+(t.sourceIndex??t.project)),label=t.workId?(s.works[s.workIds.indexOf(t.workId)]||'关联作品已移除'):t.sourceType==='参考素材'?'参考素材 · '+names[t.sourceIndex??0]:t.project;(acc[key]||= {label,items:[]}).items.push(t);return acc},{})
const unfinished=t=>!['已完成','已取消'].includes(t.state)
const reset=()=>set({taskFilter:'全部',taskSrc:0,taskQuery:'',onlyTimed:false})
const patch=(t,obj)=>set({tasks:tasks.map(j=>j===t?{...t,...obj}:j)})
const addImg=()=>imgs>=6?toast('最多 6 张截图'):set({taskImgs:imgs+1})
const submit=()=>{
 const d=(s.taskDesc||'').trim(),budget=String(s.taskBudget??'2').trim()
 if(!d)return toast('请填写任务说明')
 if(s.taskWhen==='指定时间'&&!s.taskSchedule)return toast('请选择计划时间')
 if(!/^\d+(\.\d{1,2})?$/.test(budget))return toast('请填写非负金额，最多两位小数')
 if(kind==='作品'&&!s.workIds.includes(workId))return toast('请先选择关联作品')
 const project=kind==='作品'?s.works[s.workIds.indexOf(workId)]:kind==='外部'?'外部项目 · '+(s.taskExternal?.trim()||'随手笔记'):s.taskProject||'叶十七的AI工作台'
 const inputDoc=kind==='作品'?docAt(s.workIds.indexOf(workId)):null
 const stage=s.taskStage||23,task={id:nextTaskId(),manual:true,kind,title:d.split('\n')[0].slice(0,36),desc:d,imgs,project,workId:kind==='作品'?workId:undefined,engine:s.taskEngine||'WorkBuddy 客户端',when:s.taskWhen==='指定时间'?'定时 '+(s.taskSchedule||'未指定'):s.taskWhen||'即时',budget,sourceType:kind==='作品'?'作品':kind==='外部'?'外部项目':'工作台',sourcePage:kind==='作品'?(stage===251?25:stage===201?20:stage):undefined,sourcePanel:kind==='作品'&&stage===251?'标题':kind==='作品'&&stage===25?'设计':undefined,sourceView:kind==='作品'&&stage===201?5:undefined,inputVersion:kind==='作品'?'创建时的作品草稿 · 演示':'创建时的任务描述 · 演示',inputSnapshot:inputDoc?taskInput(inputDoc):null,attempts:[],reviews:[],state:'待处理',submitted:'刚刚',finished:'',cost:'—',result:''}
 reset()
 set({tasks:[task,...tasks],taskDesc:'',taskImgs:0,taskDrawer:false,taskWork:undefined,taskExternal:undefined,activeJob:0,activeTaskId:task.id})
 toast('已加入演示队列')
}
const renderTask=t=>{
 const i=tasks.indexOf(t),expanded=s.taskExpanded===t.id,work=s.workIds.indexOf(t.workId)
 const act=(n)=>go(n,{work}),fail=t.state==='失败',waiting=['等我确认','已预约'].includes(t.state)
 const detail=()=>go(32,{activeTaskId:t.id,taskTab:0})
 const toggleRow=()=>set({taskExpanded:expanded?null:t.id})
 return <article className={'queueRow'+(expanded?' expanded':'')} key={t.id}>
 <div className="queueLine">
 <button className="taskName" aria-expanded={expanded} onClick={toggleRow}>{I(expanded?'ChevronUp':'ChevronDown',15)}<span><strong>{t.title}</strong><small>{t.kind} · {t.project}{t.imgs?' · '+t.imgs+' 张截图':''}</small></span></button>
 <div>{tag(t.state,fail?'red':waiting||t.state==='待验收'?'amber':['待处理','已取消'].includes(t.state)?'gray':'')}</div>
 <div className="taskEngine">{t.engine}<small>{t.when}</small></div>
 <div className="taskTime">{t.submitted}<small>{t.cost}</small></div>
 <div className="actions">
 {fail&&b('重试',()=>retryTask(t),'soft','RefreshCw')}
 {t.state==='待处理'&&b('取消',()=>patch(t,{state:'已取消',finished:'刚刚'}),'bare')}
 {t.state==='待处理'&&b('暂停',()=>patch(t,{state:'已暂停'}),'bare')}
 {t.state==='已暂停'&&b('继续',()=>patch(t,{state:'待处理'}),'bare')}
 {t.state==='执行中'&&b('请求取消',()=>confirm('请求取消','演示中将标为结果待核对，执行端是否停止需另行确认。',()=>patch(t,{state:'结果待核对'})),'bare')}
 {waiting&&b('去处理',()=>taskHandle(t),'soft')}
 {t.state==='待验收'&&b('去验收',detail,'soft')}
 {b('详情',detail,'bare','ChevronRight')}</div></div>
 {fail&&<p className="failure">{I('TriangleAlert',15)} {t.result||'请核对输入材料'}</p>}
 {expanded&&<div className="taskBody"><header><strong>{t.id}</strong><small>{t.engine}　·　预算 {t.budget!=null?'¥'+t.budget:'未记录'}{t.finished?'　·　结束 '+t.finished:''}</small></header>
 <p>{t.desc}</p>
 {t.attempts?.length>0&&<p>已有 {t.attempts.length} 次尝试记录</p>}
 {!fail&&t.result&&<div className="callout">{t.result}</div>}
 {actions(b('手动任务包',detail,'','FolderOpen'),work>=0&&b('回原作品',()=>act(20),'bare','Film'),['已完成','失败','已取消'].includes(t.state)&&b('删除记录',()=>confirm('删除任务记录','只移除这条演示任务。',()=>set({tasks:tasks.filter(j=>t!==j),taskExpanded:null}),'删除'),'bare','Trash2'))}
 </div>}</article>
}
return <><RealWork page={31} go={go} /><header className="queueHead"><h1>任务中心</h1>
{actions(b(s.pollPaused?'继续轮询':'暂停轮询',()=>set({pollPaused:!s.pollPaused}),'bare',s.pollPaused?'Play':'Pause'),b('立即刷新',pollQueue,'bare','RefreshCw'),main('新建任务',()=>set({taskDrawer:true}),'Plus'))}</header>
<div className="taskCategories">{kinds.map((k,i)=><button key={k} aria-pressed={(s.taskSrc||0)===i} onClick={()=>set({taskSrc:i,taskFilter:'全部'})}><strong>{['总览','作品任务','工作台改进','外部项目'][[0,2,1,3][i]]}</strong><small>未结束 {tasks.filter(t=>unfinished(t)&&(i===0||t.kind===k)).length}</small></button>)}</div>
<section className="queue">
<header><div><h2>任务队列</h2><small>模拟轮询 · {s.pollPaused?'已暂停':'每 20 秒一次'}{s.pollTime?'　上次刷新 '+s.pollTime:''}</small></div>
<div className="queueTools"><label>{I('Search',16)}<input aria-label="搜索任务" placeholder="搜任务、项目或编号" value={s.taskQuery||''} onChange={e=>set({taskQuery:e.target.value})}/></label>
<select aria-label="任务来源" value={s.taskSrc||0} onChange={e=>set({taskSrc:+e.target.value})}>{labels.map((v,i)=><option key={v} value={i}>{v}</option>)}</select>
{b('定时任务',()=>set({onlyTimed:!s.onlyTimed}),s.onlyTimed?'soft':'','CalendarDays')}</div></header>
<div className="queueTabs">{states.map(k=><button key={k} aria-pressed={st===k} onClick={()=>set({taskFilter:k})}>{k==='全部'?'全部任务':k}<em>{rows.filter(t=>inState(t,k)).length}</em></button>)}</div>
<div className="queueLine tableHead"><span>任务与项目</span><span>状态</span><span>执行引擎 / 触发</span><span>提交时间 / 费用</span><span>操作</span></div>
{shown.length?(s.taskSrc===2?Object.entries(groups).map(([key,group])=><details className="taskGroup" open key={key}><summary>{group.label} <small>{group.items.length} 项</small></summary>{group.items.map(renderTask)}</details>):shown.map(renderTask)):empty(tasks.length?'没有符合条件的任务':'还没有任务',tasks.length?b('清空筛选',reset):b('创建第一条任务',()=>set({taskDrawer:true})))}
</section>
{s.taskDrawer&&<dialog className="taskDrawer" aria-label="新建任务" ref={d=>{if(d&&!d.open)d.showModal()}} onCancel={()=>set({taskDrawer:false})} onClick={e=>{if(e.target===e.currentTarget&&e.clientX<e.currentTarget.getBoundingClientRect().left)set({taskDrawer:false})}}>
<header><h2>新建任务</h2>{ic('X',()=>set({taskDrawer:false}),'关闭抽屉')}</header>
<div className="stack">
<label>任务说明<textarea autoFocus value={s.taskDesc||''} placeholder="描述想法、问题和预期结果…" onChange={e=>set({taskDesc:e.target.value})} onPaste={e=>{if(e.clipboardData.files[0]?.type.startsWith('image/')){e.preventDefault();addImg()}}}/></label>
{actions(b('添加截图 · '+imgs+'/6',addImg,'soft','Image',imgs>=6),imgs>0&&b('清空截图',()=>set({taskImgs:0}),'bare','X'))}
<small>支持粘贴截图。演示仅记录数量，不上传文件。</small>
{select('taskKind',['改进','作品','外部'],'任务类型')}
{kind==='作品'?<label>关联作品<select value={workId||''} onChange={e=>set({taskWork:e.target.value})}>{!s.works.length&&<option value="">请先创建作品</option>}{s.works.map((t,i)=><option key={i} value={s.workIds[i]}>{t}</option>)}</select></label>:kind==='外部'?field('taskExternal','外部项目落点（模拟）','随手笔记'):select('taskProject',['叶十七的AI工作台','不关联（本机预览）'],'关联项目（落点）')}
{kind==='作品'&&<label>作品环节<select value={s.taskStage||23} onChange={e=>set({taskStage:+e.target.value})}>{[[201,'思路'],[23,'文案'],[24,'口播'],[251,'标题'],[25,'封面'],[26,'镜头'],[28,'发布']].map(([n,label])=><option key={n} value={n}>{label}</option>)}</select></label>}
{select('taskEngine',['WorkBuddy 客户端','DeepSeek Harness · DeepSeek-V4.1 Flash','Codex 客户端','本机手动任务包'],'执行引擎')}
<div className="two">{select('taskWhen',['即时','指定时间'],'触发')}{field('taskBudget','预算上限（元）','2')}</div>
{s.taskWhen==='指定时间'&&<label>计划时间<input type="datetime-local" value={s.taskSchedule||''} onChange={e=>set({taskSchedule:e.target.value})}/></label>}
{(!/^[0-9]+(\.[0-9]{1,2})?$/.test(String(s.taskBudget??'2').trim())||kind==='作品'&&!workId)&&<small className="bad">请核对预算或关联作品。</small>}
</div>
<div className="actions end">{b('暂存并关闭',()=>set({taskDrawer:false}),'bare')}{main('加入队列',submit,'Send',!s.taskDesc?.trim()||kind==='作品'&&!workId)}</div>
</dialog>}</>

