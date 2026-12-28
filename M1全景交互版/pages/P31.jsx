const tasks=s.tasks||[],st=s.taskFilter||'全部',src=s.taskSrc||0,imgs=s.taskImgs||0,act=['待处理','执行中'];
const KINDS=['全部','改进任务','作品任务','外部项目'],STATES=['全部','待处理','执行中','等我确认','待验收','已完成','失败','已取消'];
const matches=(t)=>(src===0||(src===1&&t.kind==='改进')||(src===2&&t.kind==='作品')||(src===3&&t.kind==='外部'))&&(st==='全部'||t.state===st);
const shown=tasks.map((t,i)=>({...t,i})).filter(matches),cnt=k=>tasks.filter(t=>k==='全部'||t.state===k).length;
const patch=(i,obj)=>set({tasks:tasks.map((t,j)=>j===i?{...t,...obj}:t)});
const submit=()=>{const d=(s.taskDesc||'').trim();if(!d)return toast('先写一句要 AI 做的事');const t={id:'T-20261228-'+String(10+tasks.length).padStart(2,'0'),kind:s.taskKind||'改进',title:d.split('\n')[0].slice(0,28),desc:d,imgs,project:s.taskProject||'叶十七的AI工作台',engine:s.taskEngine||'WorkBuddy · DeepSeek-V4.1 Flash',when:s.taskWhen||'即时',state:'待处理',submitted:'刚刚',finished:'',cost:'—',result:''};set({tasks:[t,...tasks],taskDesc:'',taskImgs:0});toast('已加入队列，落点：'+t.project)};
const addImg=()=>{if(imgs>=6)return toast('最多 6 张截图');set({taskImgs:imgs+1});toast('已粘贴截图（模拟）：图片嵌在文字里')};
return <>{title('任务中心','你给工作台的想法或 bug、总管派给某条作品的活，都进同一条队列；每 20 秒自动轮询一次。',actions(b('定时任务',()=>toast('定时任务：每天 09:00 把到期任务加入队列'),'bare','CalendarDays'),b(s.pollPaused?'继续轮询':'暂停轮询',()=>set({pollPaused:!s.pollPaused}),'bare',s.pollPaused?'Play':'Pause'),b('立即刷新',()=>progress('轮询待处理任务',()=>toast('已轮询：1 个待处理，0 个新增')),'bare','RefreshCw')))}
{box('新建任务',<div className="stack">
<div className="two">{select('taskProject',['叶十七的AI工作台','外部项目 · 随手笔记','不关联（本机预览）'],'关联项目（落点）')}{select('taskKind',['改进','作品','外部'],'任务类型')}</div>
<div className="two">{select('taskEngine',['WorkBuddy · DeepSeek-V4.1 Flash','Codex','本机手动任务包'],'执行引擎')}{select('taskWhen',['即时','定时 09:00','定时 21:00'],'触发')}</div>
{field('taskDesc','描述你要解决的问题（可直接 Ctrl+V 粘贴截图，图片会嵌在文字里）','',true,'例如：发布包里公众号封面补上 900×383，并把校验规则一起改掉……')}
<div className="actions">{main('确定',submit,'Send')}{b('添加截图'+(imgs?'（'+imgs+' 张）':''),addImg,'soft','Image',imgs>=6)}{imgs>0&&b('清空截图',()=>set({taskImgs:0}),'bare','X')}<label style={{display:'inline-flex',alignItems:'center',gap:6,marginLeft:'auto'}}>预算上限<input style={{width:64}} value={s.taskBudget??'2'} onChange={e=>set({taskBudget:e.target.value})}/>元</label></div>
<small>确定后进入待处理，自动交给所选引擎；改进任务只写「叶十七的AI工作台」目录，不进作品库、知识库和画像；外部项目只写外部目录。</small>
</div>)}
{tabs(KINDS,'taskSrc')}
<div className="actions" style={{flexWrap:'wrap'}}>{STATES.map(k=><button key={k} type="button" className={st===k?'soft':''} onClick={()=>set({taskFilter:k})}>{k==='全部'?'全部任务':k}<span style={{opacity:.55,fontStyle:'normal',marginLeft:4}}>{cnt(k)}</span></button>)}</div>
<div className="split"><div className="stack">
{shown.length?shown.map(t=><div key={t.id} className="box"><div className="stack">
<div className="actions">{tag(t.state,t.state==='失败'?'amber':t.state==='已完成'?'':'')}{tag(t.kind==='改进'?'改进任务':t.kind==='作品'?'作品任务':'外部项目','soft')}{tag(t.project)}{tag(t.engine)}{tag(t.when)}</div>
<h3 style={{margin:'2px 0 0'}}>{t.title}</h3>
<small>{t.id} · 提交 {t.submitted}{t.finished?' · 完成 '+t.finished:''} · 费用 {t.cost}{t.kind==='作品'?' · 由总管派出':''}</small>
<div style={{whiteSpace:'pre-line'}}>{t.desc}</div>
{t.imgs>0&&<div className="actions">{Array.from({length:t.imgs}).map((_,k)=><span key={k} className="shot">{I('Image',14)}截图 {k+1}</span>)}</div>}
{t.result&&<div className="callout"><strong>{t.state==='失败'?'失败原因':'执行结果'}</strong>{'\n'}{t.result}</div>}
<div className="actions">{b('详情',()=>go(32,{activeJob:t.i}),'soft')}{act.includes(t.state)&&b('打开 WorkBuddy',()=>toast('已打开 WorkBuddy 客户端，停在「'+t.title+'」'),'bare','ExternalLink')}{t.state==='失败'&&b('重试',()=>{patch(t.i,{state:'待处理',result:'',finished:''});toast('已重新入队，保留上次失败原因')},'bare','RefreshCw')}{t.state==='待处理'&&b('取消',()=>{patch(t.i,{state:'已取消',finished:'刚刚'});toast('已取消，不派发')},'bare','X')}{['已完成','失败','已取消'].includes(t.state)&&b('删除',()=>{set({tasks:tasks.filter((_,j)=>j!==t.i)});toast('已删除任务记录，产物目录不受影响')},'bare','Trash2')}{t.state==='等我确认'&&b('去选封面',25,'soft','Check')}{t.state==='待验收'&&b('去验收',27,'soft','ClipboardCheck')}</div>
</div></div>):empty('没有符合条件的任务',b('清空筛选',()=>set({taskFilter:'全部',taskSrc:0})))}
</div>
<div className="stack">{box('轮询与执行',<div className="stack">{row('下次自动刷新',s.pollPaused?'已暂停 · 点上方「继续轮询」':'00:25（每 20 秒一次）','')}{row('上次轮询','18:40:10 · 无新增待处理','')}{row('执行端','WorkBuddy 已连接 · 同时只跑 1 个任务','')}{row('定时任务','每天 09:00 扫描到期任务','')}<small>打开页面就开始轮询；重启后先核对在途任务，再继续派发。</small></div>)}
{box('队列规则',<div className="stack"><small>· 单任务串行：上一项结束才开始下一项。<br/>· 取消中不显示已取消，先核对在途结果。<br/>· 定时与人工触发同时到达不双派，先到先得并留记录。<br/>· 结果只认产物目录与文件，不认回执文字。</small>{actions(b('看失败任务',()=>set({taskFilter:'失败'}),'bare','TriangleAlert'),b('看等我确认',()=>set({taskFilter:'等我确认'}),'bare','Clock3'))}</div>)}
{box('手动兜底',<div className="stack">{actions(b('打开手动任务包',32,'','Package'))}<small>执行端不可用时导出任务包手动跑，回收只认产物目录。</small></div>)}</div></div></>
