const recent=s.works.map((t,i)=>i).filter(i=>!has('arch',s.workIds[i]))
const ongoing=recent.filter(i=>!docAt(i).relExported)
const idx=ongoing.includes(s.work)?s.work:ongoing[0],doc=docAt(idx),track=doc&&progressOf(doc)
const choices=[]
for(const work of ongoing){
 const d=docAt(work),p=progressOf(d),open=n=>go(n,{work})
 if(d.wait)choices.push(['补充'+stageName(d.awaiting)+'要求',s.works[work],'Clock3',()=>open(22)])
 d.opinions.forEach((o,opCur)=>{if(o.status==='待确认')choices.push(['确认'+stageName(o.step)+'修改',o.clean,'MessageSquare',()=>go(22,{work,opCur})])})
 if(d.wait||d.opinions.some(o=>o.status==='待确认'))continue
 if(d.paused)choices.push(['继续已暂停的作品',s.works[work],'Pause',()=>open(20)])
 else if(p.next===25)choices.push(['选择封面',s.works[work],'Image',()=>open(25)])
 else if(p.next===27)choices.push(['验收作品',s.works[work],'ClipboardCheck',()=>open(27)])
 else if(d.finalized)choices.push(['准备发布',s.works[work],'Send',()=>open(28)])
}
s.tasks.forEach((t,activeJob)=>{if(t.state==='失败')choices.push(['处理失败任务',t.title,'TriangleAlert',()=>go(32,{activeJob})])})
if(!s.clean||s.basket.length||s.topics.length)choices.push(['确认下一条选题',s.basket.length?s.basket.length+' 条素材待组合':'选题台 · 3 个候选方向','Lightbulb',()=>go(15)])
return <><div className="hero today"><div className="intro"><div className="date">{I('CalendarDays',16)} 今天的创作计划</div><h1>{s.clean?'欢迎来到你的创作台':'叶十七，今天想做点什么？'}</h1>{compose()}</div>{!s.clean&&<img src={img(2)} className="mascot" alt="叶十七和他的电脑"/>}</div>
<div className="homegrid todayGrid">
{box('正在推进的作品',doc?<><h2>{s.works[idx]}</h2>
<div className="milestones">{track.items.map(([label,n,done])=><button key={n} className={n===track.next?'now':done?'ready':''} onClick={()=>go(n,{work:idx})}><span/>{label}{done&&I('Check',14)}</button>)}</div>
<p className="date">{I('AudioLines')} {track.note}</p>
{actions(main('查看过程',()=>go(20,{work:idx}),'Workflow'),b('补充我的想法',()=>go(21,{work:idx,returnTo:doc.awaiting||track.next,intentContext:doc.wait&&doc.waitContext?doc.waitContext:{returnPage:doc.awaiting||track.next,coverPanel:doc.coverPanel==='标题'?'标题':'设计',relPlat:doc.relPlat||0},chatMode:1}),'','MessageSquare'))}</>:empty('目前没有进行中的作品',b('新建作品',5)),ongoing.length>1?actions(ic('ChevronLeft',()=>set({work:ongoing[(ongoing.indexOf(idx)+ongoing.length-1)%ongoing.length]}),'上一部作品'),<em>{ongoing.indexOf(idx)+1} / {ongoing.length}</em>,ic('ChevronRight',()=>set({work:ongoing[(ongoing.indexOf(idx)+1)%ongoing.length]}),'下一部作品')):null,'liveWork')}
{box(<>等你决定　{tag(choices.length,'amber')}</>,choices.length?<div className="decisions">{choices.map(([name,sub,icon,fn],i)=><button key={i} onClick={fn}>{I(icon,19)}<span className="grow"><strong>{name}</strong><small>{sub}</small></span>{I('ChevronRight',15)}</button>)}</div>:empty('暂无待办'),b('任务中心',31,'bare','ListChecks'))}</div>
<header><h2>最近作品</h2>{actions(b('全部作品',4,'bare'),main('新建作品',5,'Plus'))}</header>
{!recent.length?empty('从一个想法开始你的第一条作品'):<div className="three">{recent.slice(0,3).map(i=>workCard(s.works[i],i))}</div>}</>
