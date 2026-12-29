import React,{useState,useEffect,useRef} from 'react'
import {taskInput,taskInputChanged,voiceRanges,voiceValid,moveVoice,collectionDays,inPeriod,init,reduce,blankDoc,stageName,ruleApplies,uniq,moveLockedRanges,sourceEvidenceValid} from './flowState.js'
import {createRoot} from 'react-dom/client'
import meta from './pages.json'
import {House,Layers,Compass,ChartNoAxesCombined,Wrench,PanelLeft,ChevronLeft,ChevronRight,Search,Bell,Settings2,Plus,Mic,ArrowUp,ArrowRight,ArrowLeft,Check,CheckCheck,Clock3,Bookmark,Download,Send,FolderPlus,Folder,FolderOpen,Flame,Camera,FileText,FilePenLine,Play,Pause,Eye,Film,Scissors,BookOpen,Star,Heart,SlidersHorizontal,ListChecks,MoreHorizontal,UserRound,Users,MessageSquare,Settings,Volume2,ShieldCheck,RefreshCw,RotateCcw,Copy,LayoutGrid,ChevronDown,ChevronUp,MonitorPlay,Link2,Image,Paperclip,Trash2,X,Info,Lightbulb,WandSparkles,ScanLine,Signature,Palette,Clapperboard,LockKeyhole,Unlock,Menu,HardDrive,Globe,Boxes,Maximize2,CircleCheck,CalendarDays,Tags,TriangleAlert,Workflow,SquarePen,NotebookPen,Target,Archive,History,Shapes,Coins,PanelRight,AudioLines,Library,ClipboardCheck,BookMarked,ChevronsRight,ChartSpline,Grid2X2,ExternalLink,ShoppingBag,Wallet,AlignLeft,Newspaper,BadgeCheck,SquareArrowOutUpRight} from 'lucide-react'
const icons={House,Layers,Compass,ChartNoAxesCombined,Wrench,PanelLeft,ChevronLeft,ChevronRight,Search,Bell,Settings2,Plus,Mic,ArrowUp,ArrowRight,ArrowLeft,Check,CheckCheck,Clock3,Bookmark,Download,Send,FolderPlus,Folder,FolderOpen,Flame,Camera,FileText,FilePenLine,Play,Pause,Eye,Film,Scissors,BookOpen,Star,Heart,SlidersHorizontal,ListChecks,MoreHorizontal,UserRound,Users,MessageSquare,Settings,Volume2,ShieldCheck,RefreshCw,RotateCcw,Copy,LayoutGrid,ChevronDown,ChevronUp,MonitorPlay,Link2,Image,Paperclip,Trash2,X,Info,Lightbulb,WandSparkles,ScanLine,Signature,Palette,Clapperboard,LockKeyhole,Unlock,Menu,HardDrive,Globe,Boxes,Maximize2,CircleCheck,CalendarDays,Tags,TriangleAlert,Workflow,SquarePen,NotebookPen,Target,Archive,History,Shapes,Coins,PanelRight,AudioLines,Library,ClipboardCheck,BookMarked,ChevronsRight,ChartSpline,Grid2X2,ExternalLink,ShoppingBag,Wallet,AlignLeft,Newspaper,BadgeCheck,SquareArrowOutUpRight}
const img=n=>'../M1界面预览/assets/'+n+'.png',ID=n=>'P'+String(n).padStart(2,'0')
const nav=[[2,'今天','House'],[7,'采集','Compass'],[4,'作品','Layers'],[39,'数据','ChartNoAxesCombined'],[33,'工具','Wrench']]
const quick=[[31,'任务中心','ListChecks'],[19,'我的画像','UserRound'],[14,'素材库','Boxes'],[15,'选题台','Lightbulb'],[33,'Skill 技能库','Shapes'],[35,'知识库','Library'],[12,'视频下载','Download'],[6,'项目管理','Folder'],[36,'我的音色','AudioLines'],[37,'系统管理','Settings']]
const names=['角色记忆点藏在哪？','从草图到一只小叶','表情是怎么画出来的','我的角色配色笔记','眼镜线条究竟该多粗？','三个角度看清角色']
const authors=['向北的设计课','周末手绘社','橘子画画','小鱼的色卡','向北的设计课','周末手绘社']
const platforms=['抖音','小红书','B站','小红书','抖音','视频号']
const channels=['B站','抖音','小红书','视频号','公众号']
const startTitle='不露脸，怎么让人记住你的 IP？'
const works=[startTitle,'一张草图怎么变成立体角色','三分钟做一张角色配色表']
const types=['表达方式','视频风格','动效设计','叙事结构','镜头节奏']
const methods=['先用一个短问题引出细节','用低饱和底色托住主角','关键词出现时描边一次','先展示结果，再回到起点','全景交代关系，特写强调变化']
const evidence=['00:02','00:08','00:13','00:21','00:29']
const assets=['人生经历','观点与立场','个人 IP 形象','表达画像','审美画像','精选参考','创作方法','动效与镜头','视频制作模板','自有作品与修订']
const steps=['研究拆解','组合选题','内容创作','口播改写','标题生成','封面制作','镜头编排','发布适配','独立复核']
const initial={src:0,saved:[0,2,3],stars:[0],refs:[0],basket:[],learn:[],rules:[],ideas:[],materials:[],works:[...works],work:0,skills:steps.map(x=>x+' · 个人版'),tasks:[{id:'T-20261228-07',kind:'改进',title:'发布包里公众号封面补上 900×383',desc:'按 20 号规格给公众号加宽封面规格，写进发布素材模板和校验规则；完成后再把 06_发布包 示例里的封面映射对齐。',imgs:1,project:'叶十七的AI工作台',engine:'WorkBuddy 客户端',when:'即时',state:'已完成',submitted:'12-28 16:12',finished:'12-28 16:40',cost:'¥1.20',result:'改动：发布素材模板新增公众号宽封面 900×383；validate 补封面比例校验，3 个旧样例通过。\n验证：node build.cjs 44/44 已写入；发布包示例重生成无报错。'},{id:'T-20261228-06',kind:'改进',title:'拆解卡的镜头表加一列“搭配音效”',desc:'现在镜头表只有时间段、对应文案、画面展示、镜头类型；补“搭配音效”一列，并与素材引用编号对齐。',imgs:2,project:'叶十七的AI工作台',engine:'WorkBuddy 客户端',when:'即时',state:'执行中',submitted:'12-28 18:22',finished:'',cost:'¥0.46',result:''},{id:'T-20261228-05',kind:'作品',title:'封面候选 · 校对文字',desc:'《不露脸，怎么让人记住你的 IP？》的 3 张封面候选已完成，等本人选定一版；第 3 张标题字偏小，建议先看 1、2。',imgs:0,project:'不露脸，怎么让人记住你的 IP？',engine:'WorkBuddy 客户端',when:'即时',state:'等我确认',submitted:'12-28 18:05',finished:'',cost:'¥0.40',result:'已生成 3 张候选（3:4 / 4:3 / 3:4），附字检记录；等待选定。'},{id:'T-20261228-04',kind:'改进',title:'任务中心改回 V1 的工单式',desc:'任务中心以“我提的想法或 bug”为主视角：多行输入、粘截图、关联项目、选引擎、定时与自动刷新；作品进度回到作品中心。',imgs:2,project:'叶十七的AI工作台',engine:'WorkBuddy 客户端',when:'即时',state:'待处理',submitted:'12-28 18:41',finished:'',cost:'—',result:''},{id:'T-20261228-03',kind:'外部',title:'整理一条灵感：不露脸怎么记',desc:'把随手记在外部项目里的三条灵感整理成一张素材卡，只写外部项目目录，不进作品库与知识库。',imgs:0,project:'外部项目 · 随手笔记',engine:'本机手动任务包',when:'定时 21:00',state:'待处理',submitted:'12-28 18:15',finished:'',cost:'—',result:''},{id:'T-20261228-02',kind:'作品',title:'提炼参考片段',desc:'《角色记忆点藏在哪？》的 4 段关键画面与对应观点待提炼进素材库；第 2 段缺原片，等补源。',imgs:0,project:'角色记忆点藏在哪？',engine:'WorkBuddy 客户端',when:'即时',state:'失败',submitted:'12-28 17:30',finished:'12-28 17:36',cost:'¥0.18',result:'输入目录里找不到原片（媒体编号 M-012 的文件不存在）。已保留输入快照，可补源后重试；不重复派单。'},{id:'T-20261228-01',kind:'改进',title:'侧栏“任务中心”计数规则改为主看未完成',desc:'计数只统计待处理、执行中、等我确认、待验收、失败五类，已完成与已取消不计。',imgs:0,project:'叶十七的AI工作台',engine:'Codex',when:'即时',state:'已完成',submitted:'12-28 15:02',finished:'12-28 15:30',cost:'¥0.80',result:'改动：shell.jsx 侧栏计数改为按状态过滤。\n验证：44 页冒烟通过。'}],activeJob:0,opinions:[],locks:[],voices:['自然讲述','教程旁白'],projects:['日常创作','摄影教程'],topics:[],cover:0,platform:0,variant:0,notes:[],used:0,stage:'创作',versions:[],reports:[],following:[0,1],flow:0}
const read=()=>Math.max(1,Math.min(44,Number(location.hash.slice(2))||2))
function App(){
 const [page,route]=useState(read),[s,update]=useState(()=>init(initial)),[dialog,popup]=useState(null),[message,notify]=useState(''),timer=useRef(),[menu,open]=useState(false),[condensed,shrink]=useState(false),[query,search]=useState(''),[mode,changeMode]=useState('正常'),lastFocus=useRef(), [refresh,key]=useState(0),[navVer,setNavVer]=useState(0)
 const navRef=useRef({stack:[read()],pos:0})
 const set=obj=>update(old=>reduce(old,obj))
 const list=k=>s[k]||[],has=(k,v)=>list(k).includes(v),toggle=(k,v)=>set({[k]:has(k,v)?list(k).filter(x=>x!==v):[...list(k),v]})
 const toast=t=>{clearTimeout(timer.current);notify(t);timer.current=setTimeout(()=>notify(''),2500)}
 function close(){popup(null);search('');setTimeout(()=>lastFocus.current?.focus?.({preventScroll:true}),10)}
 function show(type,title,body,cb,init='',action='确认'){if(!dialog)lastFocus.current=document.activeElement;popup({type,title,body,cb,init,action});search('')}
 const ask=(title,label,cb,init='',action='保存')=>show('edit',title,label,cb,init,action), confirm=(title,body,cb,action='确认')=>show('confirm',title,body,cb,'',action),info=(title,body)=>show('info',title,body),map=()=>show('map','页面地图'),find=()=>show('find','搜索工作区')
 const syncNav=(n)=>{const h=navRef.current;if(h.stack[h.pos]===n)return;if(h.stack[h.pos-1]===n)h.pos--;else if(h.stack[h.pos+1]===n)h.pos++;else{h.stack=h.stack.slice(0,h.pos+1);h.stack.push(n);h.pos=h.stack.length-1}setNavVer(x=>x+1)}
 const go=(n,obj={})=>{if(n===32&&obj.activeJob!==undefined&&obj.activeTaskId===undefined)obj={...obj,activeTaskId:s.tasks[obj.activeJob]?.id||null};if(page===23&&n!==23)obj={writing:false,...obj};if(n===20&&page===25&&obj.work===undefined)obj={workView:s.coverPanel==='标题'?6:2,...obj};if(n===20&&page===23&&obj.work===undefined)obj={workView:0,...obj};if(n===17&&obj.src!==undefined&&obj.dim===undefined)obj={...obj,dim:0,sec:2,play:false};if(n===13&&obj.src!==undefined&&obj.sec===undefined)obj={...obj,sec:0,play:false};if(obj.wait===true&&obj.awaiting!=null&&obj.waitContext===undefined&&!s.wait)obj={waitContext:getIntentContext(obj.awaiting),...obj};if((n===21||n===22)&&page>=20&&page<=30&&page!==21&&page!==22&&obj.intentContext===undefined)obj={intentContext:getIntentContext(step),...obj};if(n===21&&page===22&&s.wait)obj={returnTo:s.awaiting||s.returnTo||23,intentContext:s.waitContext,...obj};if(n===21&&page!==22)obj={returnTo:step,...obj};if(n===34&&obj.bindStep===undefined&&page>=20&&page<=30)obj={bindStep:({24:1,25:3,26:5,27:4,28:6})[step]||0,...obj};set(obj);changeMode('正常');popup(null);open(false);search('');if(n!==page){syncNav(n);location.hash=ID(n);route(n)}else key(x=>x+1);window.scrollTo(0,0)}
 const backPage=()=>{const h=navRef.current;if(h.pos>0)go(h.stack[h.pos-1])},fwdPage=()=>{const h=navRef.current;if(h.pos<h.stack.length-1)go(h.stack[h.pos+1])}
 useEffect(()=>{const hash=()=>{const n=read();if(n!==23)set({writing:false});syncNav(n);route(n);popup(null);open(false);changeMode('正常');window.scrollTo(0,0)},keys=e=>{if(e.isComposing||document.querySelector('.taskDrawer[open]'))return;if(e.key==='Escape'){if(!document.querySelector('.modal'))set({writing:false});close();open(false)}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();find()}}
 window.addEventListener('hashchange',hash);window.addEventListener('keydown',keys);return()=>{window.removeEventListener('hashchange',hash);window.removeEventListener('keydown',keys)}},[])
 useEffect(()=>{document.title=meta[page][0]+' · 叶十七 V2'},[page])
 const I=(name,size=17)=>{const Tag=icons[name]||icons.ArrowRight;return <Tag size={size} strokeWidth={1.75} aria-hidden/>}
 const b=(text,action,cls='',icon,off=false)=><button type="button" disabled={off} className={cls} onClick={()=>typeof action==='number'?go(action):action()}>{icon&&I(icon)}{text}</button>
 const ic=(name,action,label,cls='')=><button className={'icon '+cls} type="button" title={label} aria-label={label} onClick={()=>typeof action==='number'?go(action):action()}>{I(name,18)}</button>
 const tag=(text,tone='')=><span className={'tag '+tone}>{text}</span>
 const box=(title,body,action=null,cls='')=><section className={'box '+cls}>{title&&<header><h3>{title}</h3>{action}</header>}{body}</section>
 const title=(a,c,d)=><div className="title"><div><h1>{a||meta[page][0]}</h1>{c&&<p>{c}</p>}</div><div className="actions">{d}</div></div>
 const row=(name,detail,btn,icon='FileText',end=null)=><div className="row">{typeof icon==='number'?<img alt="" src={img(icon)}/>:icon&&<i>{I(icon,19)}</i>}<div className="grow"><strong>{name}</strong>{detail&&<small>{detail}</small>}</div>{end}{btn&&<div className="actions">{btn}</div>}</div>
 const tabs=(items,k,cb)=><div className="tabs">{items.map((item,i)=><button key={item} className={(s[k]||0)===i?'chosen':''} onClick={()=>{set({[k]:i});cb?.(i)}}>{item}</button>)}</div>
 const links=items=><div className="links">{items.map(([n,t])=><button key={n} className={page===n?'chosen':''} onClick={()=>go(n)}>{t}</button>)}</div>
 const field=(k,label,init='',multi=false,placeholder='')=>{let In=multi?'textarea':'input';return <label>{label}<In value={s[k]??init} placeholder={placeholder} onChange={e=>set({[k]:e.target.value})}/></label>}
 const select=(k,opts,label='')=><label>{label}<select aria-label={label||opts[0]} value={s[k]??opts[0]} onChange={e=>set({[k]:e.target.value})}>{opts.map(t=><option key={t}>{t}</option>)}</select></label>
 const check=(k,v,label)=> <label className="tick"><input type="checkbox" checked={has(k,v)} onChange={()=>toggle(k,v)}/>{label}</label>
 const sw=(k,label,f=false)=> <button className={'sw '+((s[k]??f)?'on':'')} role="switch" aria-checked={s[k]??f} onClick={()=>set({[k]:!(s[k]??f)})}><span/>{label}</button>
 const empty=(t,a)=><div className="empty">{I('FolderOpen',32)}<p>{t}</p>{a}</div>
 const bar=(n)=><div className="bar"><div style={{width:n+'%'}}/></div>
 const actions=(...items)=><div className="actions">{items.map((item,i)=><React.Fragment key={i}>{item}</React.Fragment>)}</div>
 const main=(t,a,i='ArrowRight',off=false)=>b(t,a,'main',i,off)
 const showText=(text)=>info('查看详情',text)
 const w=s.works[s.work]||s.workTitle||startTitle,source=names[s.src],cover=4+s.src
 const step=page===21||page===22?s.returnTo||23:page===20?[23,24,25,26,28,23,25][s.workView||0]:page
 const context=s.context||{goal:w,refs:[]}, rules=(s.activeRules||[]), instructions=list('opinions').filter(o=>o.status==='已应用')
 const attached=()=>box('创作依据',<div className="stack"><strong>{context.goal}</strong>{context.audience&&<small>受众 · {context.audience}</small>}{context.length&&<small>目标时长 · {context.length}</small>}{context.rewrite&&<small>原稿处理 · {context.rewrite}</small>}{context.budget!=null&&<small>预算上限 · ¥{context.budget}</small>}{context.angle&&<p>我的角度 · {context.angle}</p>}{context.note&&<div className="callout">{context.note}</div>}{context.refs?.map(x=>row(x.t,(x.src>=0?names[x.src]:'本人')+' · '+x.ev+(x.note?' · 本人备注：'+x.note:''),x.src>=0&&b('证据',()=>go(13,{src:x.src,sec:x.time||0}),'bare'),'BookMarked'))}{rules.map(r=>row(r.text,r.dim+' · '+r.scope,b('查看',()=>go(19,{binder:assets.indexOf(r.b)}),'bare'),'Palette'))}{instructions.map(o=>row(o.clean,stageName(o.step)+' · '+o.scope,b('去向',22,'bare'),'Check'))}</div>,b('我的画像',19,'bare'))
 const openSpace=blank=>{update({...init(initial,blank),space:s.space,path:s.path});go(2)}
 const editScript=v=>s.locks.some(x=>!v.includes(x))||!moveLockedRanges(s.script||'',v,s.lockRanges||[])?toast('请先解锁保留句，再修改'):set({script:v,savedAt:'刚刚'})
 const needsAttention=t=>['失败','等我确认','待验收','结果待核对','已退回'].includes(t.state)
 const taskChange=(id,patch)=>set({tasks:s.tasks.map(t=>t.id===id?{...t,...patch}:t)})
 const retryTask=t=>{if(t.state!=='失败'&&t.state!=='已退回')return;taskChange(t.id,{state:'待处理',result:'',finished:'',attempts:t.attempts?.length?t.attempts:[{number:1,state:t.state,result:t.result,engine:t.engine,cost:t.cost,finished:t.finished}]});toast('已重新入队 · 以演示方式保留此前记录')}
 const taskSource=t=>{if(t.workId){const i=s.workIds.indexOf(t.workId);if(i>=0)return go(t.sourcePage||20,{work:i,taskReturnId:t.id,...(t.sourcePage===25?{coverPanel:t.sourcePanel||'设计'}:{}),...(t.sourcePage===20?{workView:t.sourceView??0}:{})});return toast('关联作品不存在或已移除')}if(t.sourceType==='参考素材')return go(t.sourcePage||13,{src:t.sourceIndex??0,taskReturnId:t.id});if(t.kind==='改进')return go(6);if(t.sourcePage)return go(t.sourcePage);toast('未关联可打开的来源')}
 const taskHandle=t=>{if(t.waitForInput&&t.state==='等我确认'&&t.workId){const i=s.workIds.indexOf(t.workId);if(i>=0)return go(22,{work:i,taskReturnId:t.id});return toast('关联作品不存在或已移除')}return taskSource(t)}
 const pollQueue=()=>set({pollTime:new Date().toLocaleTimeString('zh-CN',{hour12:false})})
 useEffect(()=>{
   if(page!==31){if(s.taskDrawer)set({taskDrawer:false});return}
   if(s.pollPaused)return
   const id=setInterval(pollQueue,20000)
   return ()=>clearInterval(id)
 },[page,s.pollPaused])
 const taskSequence=useRef(9)
 const nextTaskId=()=> 'T-20261228-'+String(taskSequence.current=1+Math.max(taskSequence.current,...s.tasks.map(t=>Number(t.id.split('-').pop())||0)))
 const job=(name,state='待处理')=>({tasks:[{id:nextTaskId(),kind:'作品',title:name,sourceType:'作品',sourcePage:23,inputVersion:'创建时的作品草稿 · 演示',attempts:[],desc:'总管为这条作品创建的推进任务。',imgs:0,project:s.works[s.work]||s.workTitle||startTitle,engine:'WorkBuddy 客户端',when:'即时',state,submitted:'刚刚',finished:'',cost:'—',result:''},...(s.tasks||[])],activeJob:0})
 const changeJob=(i,state)=>set({tasks:(s.tasks||[]).map((t,j)=>j===i?{...t,state}:t)})
 const addWork=(name,copy=false,copyFrom=s.work)=>{
 const sourceDoc=copy?docAt(copyFrom):null,id='w-'+(s.workIds.length+1),kind=copy?(sourceDoc?.workKind||'摄影教程'):s.kind||'摄影教程',refs=copy?[]:s.forWork?s.basket.slice():[]
 const ctx={goal:copy?(sourceDoc?.context?.goal||s.works[copyFrom]||name):s.goal||name,project:copy?(sourceDoc?.context?.project||'日常创作'):s.project||'日常创作',audience:copy?(sourceDoc?.context?.audience||'新手创作者'):s.audience??'刚开始做个人 IP 的创作者',length:copy?(sourceDoc?.context?.length||'不限时长'):(s.length||'不限时长'),rewrite:copy?(sourceDoc?.context?.rewrite||''):(s.start===1?(s.rewrite||'只润色'):''),budget:copy?(sourceDoc?.context?.budget??'0'):String(s.budget??'0'),refs,note:copy?'':[s.topicAdd,s.attachment].filter(Boolean).join(' · '),angle:copy?'':s.angle}
 const chosen=uniq([...s.rules.filter(r=>ruleApplies(r,kind)),...list('nextRules')])
 const text=(!copy&&s.start===1)?s.goal:[ctx.goal,ctx.angle,ctx.note,...refs.map(x=>x.t)].filter(Boolean).join('\n\n')
 const task=job(name+' · 创作计划',s.prewait?'等我确认':'执行中');Object.assign(task.tasks[0],{project:ctx.project,workId:id,budget:ctx.budget,waitForInput:!!s.prewait,inputSnapshot:taskInput({script:text,context:ctx,activeRules:chosen})})
 go(20,{...blankDoc(),...task,activeTaskId:task.tasks[0].id,work:0,workIds:[id,...s.workIds],works:[name,...s.works],workTitle:name,empty:false,context:ctx,original:text,script:text,workKind:kind,activeRules:chosen,nextRules:[],wait:!!s.prewait,awaiting:s.prewait?23:null,waitContext:s.prewait?{returnPage:23}:null,returnTo:23,goal:'',start:0,prewait:false,budget:undefined,length:undefined,rewrite:undefined,forWork:false,topicAdd:'',attachment:'',topicTitle:undefined,topicLock:false,angle:'',basket:[]})
 }
 const saveSource=i=>{if(has('saved',i))return toast('已在采集夹，可直接拆解');set({saved:[...s.saved,i]});toast('已采集，可继续 AI 拆解')}
 const progress=(text,cb)=>{show('loading',text);setTimeout(()=>{popup(x=>{if(x?.type!=='loading'||x.title!==text)return x;return null});cb()},600)}
 const coverTemplates=['暖橙大字','薄荷手记','深色聚光']
const coverDefaults=()=>[0,1,2].map(i=>({tpl:i,ip:s.clean?0:[3,2,1][i],ratio:['3:4','4:3','3:4'][i],copy:s.workIds[s.work]==='demo-0'?['不露脸，\n怎么做个人 IP？','让人一眼记住你的 IP','做个人 IP 的三个记忆点'][i]:w.slice(0,28),scale:100}))
function coverArt(x,safe=false){
 const [width,height]=x.ratio.split(':').map(Number),r=width/height,wide=r>1
 const units=Array.from(x.copy).reduce((n,c)=>n+(/[\x00-\x7F]/.test(c) ? .55 : 1),0)
 const fs=Math.min(wide?10:13,Math.sqrt((wide?138:300)/Math.max(units,1)) * 2.1)*x.scale/100
 return <div className={'coverArt theme'+x.tpl+(wide?' wideArt':'')} style={{aspectRatio:String(r),width:'min(100cqw, '+r*100+'cqh)'}}>
 <div className="print"><span className="imprint">{s.clean?'创作手记':'ye17　/　创作手记'}</span>
 <strong ref={el=>{if(!el)return;let size=fs;el.style.fontSize=size+'cqw';while(size>1&&(el.clientHeight>el.parentElement.clientHeight*(wide ? .64 : .30)+1||el.scrollWidth>el.clientWidth+1)){size-=0.25;el.style.fontSize=size+'cqw'}}} style={{fontSize:fs+'cqw'}}>{x.copy}</strong>
 {x.ip!==0&&<img className={'ip'+x.ip} alt="IP 形象" src={img(x.ip)}/>}
 {safe&&<div className="safeArea"/>}</div></div>
}
const studio=[20,23,25].includes(page)
const opinionSequence=useRef(0)
function getIntentContext(at){
 if(page===21||page===22)return s.intentContext||{returnPage:at,relPlat:s.relPlat||0,coverPanel:s.coverTarget||'设计'}
 return {returnPage:page===20?20:at,returnView:page===20?s.workView??0:undefined,targetKind:page===20&&s.workView===5?'思路':undefined,coverPanel:at===25?(page===20?(s.workView===6?'标题':'设计'):(s.coverPanel==='总管'?s.coverTarget||'设计':s.coverPanel||'设计')):undefined,relPlat:at===28?s.relPlat||0:undefined}
}
const intentLabel=(at,ctx={})=>ctx.targetKind==='思路'?'思路':at===25?(ctx.coverPanel==='标题'?'标题':'封面'):at===28&&ctx.relPlat!==undefined?'发布准备 · '+channels[ctx.relPlat]:stageName(at)
function returnIntent(op,patch={}){const dest=op.returnPage||op.step||23;go(dest,{...patch,...(dest===20?{workView:op.returnView??0}:{}),...(dest===25?{coverPanel:op.coverPanel||'设计'}:{}),...(dest===28?{relPlat:op.relPlat??0}:{})})}
function addOpinion(raw,at,extra={}){
 const text=raw.trim()
 if(!text)return toast('先写或说点什么')
 const scope=/开头|第一句/.test(text)?'开头':/结尾/.test(text)?'结尾':'当前步骤'
 const op={id:'op-'+Date.now()+'-'+(++opinionSequence.current),raw:text,clean:text.replace(/^(嗯|那个|我觉得)[，、 ]*/,'').replace(/\s+/g,' '),step:at,...getIntentContext(at),baseSnapshot:at===23?(s.script??''):at===24?(s.voice??s.script??''):undefined,scope,status:'待确认',keep:/保留结尾|结尾.{0,3}(别动|不动|保留|原样)/.test(text),...extra}
 set({chat:[...s.chat,{me:true,text},{text:'已整理为「'+intentLabel(at,op)+'」要求，确认前保留当前版本。'}],returnTo:at,opinions:[...s.opinions,op],opCur:s.opinions.length})
}
function assistantPanel(extra=null){
 const titleMode=step===25&&(page===20?s.workView===6:(s.coverPanel==='标题'||s.coverPanel==='总管'&&s.coverTarget==='标题')),thoughtMode=page===20&&s.workView===5,key='draftOpinion'+step+(thoughtMode?'_thought':step===25?(titleMode?'_title':'_cover'):step===28?'_'+(s.relPlat||0):''),content=s[key]||''
 const send=()=>{addOpinion(content,step);set({[key]:''})}
 const skill=titleMode?4:({23:2,24:3,25:5,26:6,28:7})[step],bindStep=titleMode?2:({24:1,25:3,26:5,28:6})[step]||0,bindScope=s.clean?'客户工作区':'个人工作区',binding=s.bindings?.[bindScope+'-'+bindStep],bindingDefault=s.clean?(['内容稿','口播改写','标题生成','封面制作','独立复核','镜头编排','发布适配'][bindStep]+' · 产品默认'):s.skills[skill],boundSkill=binding?.skill||bindingDefault,skillIndex=s.skills.indexOf(boundSkill)
 const tracking=progressOf(s),refs=context.refs||[],sameSlot=o=>o.step===step&&(step!==23||(o.targetKind==='思路')===thoughtMode)&&(step!==25||!o.coverPanel||o.coverPanel===(titleMode?'标题':'设计'))&&(step!==28||o.relPlat===undefined||o.relPlat===(s.relPlat||0)),last=s.opinions.filter(sameSlot).at(-1),currentInstructions=instructions.filter(sameSlot)
 return <section className="director">
 <header><h3>{I('AudioLines',19)} AI 总管</h3>{b('对话记录',21,'bare','History')}</header>
 <div className="directive"><strong>当前任务 · {stageName(tracking.next)}</strong><p>{tracking.note}</p></div>
 {currentInstructions.map(o=><div className="callout" key={o.id}><small>本环节已确认要求</small>{o.clean}</div>)}
 {extra}
 <button className="resource" onClick={()=>go(34,{bindStep,bindScope})}>{I('Shapes')}<span className="grow"><small>本步技能 · 演示绑定</small>{boundSkill}{skillIndex>=0&&s.skillOff?.[skillIndex]?'（已停用）':''}</span>{I('ChevronRight',14)}</button>
 {[[ '参考素材',refs.map(x=>x.t),'BookOpen',()=>info('创作依据',attached())],['生效画像',rules.map(x=>x.text),'UserRound',()=>go(19)]].map(([label,items,icon,more])=><details key={label}><summary>{I(icon)} {label} · {items.length}</summary>
 {items.map((t,i)=><p key={i}>{t}</p>)}{!items.length&&<small>{label==='参考素材'?'本作未引用素材':'本作未套用画像规则'}</small>}{b(label==='参考素材'?'查看依据':'我的画像',more,'bare','ArrowRight')}</details>)}
 <header>{b('我的意见 · '+s.opinions.length,()=>go(22,{returnTo:step}),'bare','MessageSquare')}{b(s.wait?'处理预约':'在这一步等我',()=>s.wait?go(22):go(22,{wait:true,awaiting:step,returnTo:step}),'bare','Clock3')}</header>
 {last&&<button className="opReview" onClick={()=>go(22,{opCur:s.opinions.indexOf(last)})}><span className="grow">{last.clean}<small>{last.status==='待确认'?'查看变更预览':last.status}</small></span>{I('ChevronRight')}</button>}
 <div className="say"><textarea aria-label="补充我的想法" placeholder={'对'+intentLabel(step,getIntentContext(step))+'有什么想法？'} value={content} onChange={e=>set({[key]:e.target.value})} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();send()}}}/>
 <header>{b('口述',()=>ask('模拟口述','校对转写文本',v=>set({[key]:v}),content,'带入输入框'),'bare','Mic')}{main('发送',send,'ArrowUp',!content.trim())}</header></div>
 </section>
}
const views={};/* VIEWS */
const docAt=i=>i===s.work?s:s.docs[s.workIds[i]]
function progressOf(d){
 const lines=(d.voice??d.script??'').split('\n').filter(Boolean)
 const hasShots=lines.length>0&&lines.every((line,i)=>{const x=d.shots?.['S'+String(i+1).padStart(2,'0')];return x?.file&&x.line===line&&!x.needsReview})
 const rejected=d.reviewReject||{}
 const title=d.chosenTitle||s.works[s.workIds.indexOf(d===s?s.workIds[s.work]:Object.keys(s.docs).find(id=>s.docs[id]===d))]||d.context?.goal
 const items=[['文案',23,!!d.script?.trim()],['口播',24,!!lines.length&&!d.voiceDirty&&voiceValid(d)&&(d.voice!=null||d.voiceCard||d.finalized)],['封面',25,!!(d.coverChosen&&d.coverApplied&&d.coverApplied.baseText===(d.script||'')&&d.coverApplied.baseTitle===title)],['镜头',26,hasShots],['验收',27,d.finalized],['发布',28,d.relExported]].map(([name,n,ok],i)=>[name,n,ok&&!(i===2?rejected[2]||rejected[3]:i===3?rejected[4]||rejected[5]:i<2&&rejected[i])])
 const next=d.wait?d.awaiting||23:items.find(x=>!x[2])?.[1]||28
 const rejection=({23:rejected[0],24:rejected[1],25:rejected[2]||rejected[3],26:rejected[4]||rejected[5]})[next]
 const note=d.wait?'总管在'+stageName(next)+'前等你补充':d.paused?'作品已暂停，继续后再推进':d.opinions.some(o=>o.status==='待确认')?'有修改意见等你确认':rejection?'验收退回 · '+rejection:({23:'等待补充正文',24:d.voiceDirty?'文案有改动，请核对口播稿':!voiceValid(d)?'口播缺少保留句，请核对口播稿':'文案已起草，下一步核对口播稿',25:'已准备好封面候选，等你选定一版',26:'请核对镜头表，补齐缺少的画面',27:'创作内容已备齐，等待交付验收',28:d.relExported?'已组装发布包':'已定稿，可以准备发布材料'})[next]
 return {items,next,note}
}
const status=i=>{const id=s.workIds[i],doc=i===s.work?s:s.docs[id];return doc?.finalized?2:doc?.stage==='口播'?1:0}
const workCard=(t,i)=> <button key={t+i} className="workcard" onClick={()=>go(20,{work:i})}><div className="art">{docAt(i)?.coverApplied?<div className="cardArt">{coverArt(docAt(i).coverApplied)}</div>:<img src={img(({'demo-0':4,'demo-1':5,'demo-2':7})[s.workIds[i]]||2)} alt=""/>}<span>{docAt(i)?.relExported?'已组包':docAt(i)?.paused?'已暂停':docAt(i)?.wait?'等待补充':['创作中','待录制','待发布'][status(i)]}</span></div><div><strong>{t}</strong><small>{docAt(i)?.context?.project||'日常创作'}　·　{stageName(progressOf(docAt(i)).next)}</small></div></button>
const compose=()=> <div className="compose"><textarea aria-label="跟总管说" placeholder="说说你想做什么，或粘贴一段文稿、参考链接…" value={s.goal||''} onChange={e=>set({goal:e.target.value})} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();go(5)}}}/><div className="actions">{b(s.attachment?'已添加参考':'添加材料',()=>ask('添加参考','输入素材名称或链接，仅作界面演示',v=>set({attachment:v}),s.attachment),'bare','Paperclip')}{b('口述',()=>ask('模拟口述','编辑模拟转写内容，不调用麦克风',v=>set({goal:v}),s.goal||'我想讲讲，怎样让观众记住自己的角色。','使用这段话'),'bare','Mic')}<div className="grow"/>{main('交给总管',5,'ArrowUp')}</div></div>

const mediaCard=(i,group='selectSources',date)=><div key={i} className={'card '+(has(group,i)?'selected':'')}><div className="photo" onClick={()=>go(11,{src:i,preview:true})}><img alt={names[i]} src={img(4+i)}/>{tag(platforms[i]+' · 0'+(i%2)+':'+(32+i*3))}<button aria-label="收藏" className={'icon '+(has('stars',i)?'soft':'')} onClick={e=>{e.stopPropagation();toggle('stars',i)}}>{I(has('stars',i)?'Check':'Bookmark')}</button></div><div><strong>{names[i]}</strong>{date&&<small>示例发布日 · {date}</small>}<small>{authors[i]}　·　赞 {['1.8万','9,651','7,950','5,613','3,021','2,975'][i]}</small>{actions(check(group,i,'选中'),has('saved',i)?b('AI 拆解',()=>go(13,{src:i}),'soft'):b('采集',()=>saveSource(i),'','Plus'))}</div></div>
const sLikes=['1.8万','9,651','7,950','5,613','3,021','2,975'],srcMeta=[{len:'00:48',hook:'反常识提问：画了很多角色，观众却只记住一个？',struct:'问题开场 → 三点拆解 → 收束成一句方法',point:'先给结果，再解释做法',borrow:'开头 3 秒先抛记忆点'},{len:'01:26',hook:'延时过程：从线稿到厚涂，只放 8 秒',struct:'成果展示 → 分步过程 → 工具清单',point:'每一步只讲一个动作',borrow:'过程镜头按步骤切，每步一张字卡'},{len:'00:35',hook:'特写：同一张脸只改 6 根线，表情就变了',struct:'对比演示 → 逐项变化 → 结论',point:'用同一张脸对照三种情绪',borrow:'变化前后并排放，配一句结论'},{len:'00:52',hook:'直接给色卡：4 个颜色、2 个比例',struct:'清单开场 → 逐色说明 → 场景示例',point:'配色先定主色比例，再选点缀',borrow:'把参数直接写成屏幕大字'},{len:'01:10',hook:'放大 4 倍看线条粗细的差别',struct:'细节对比 → 三种粗细 → 选用建议',point:'粗细决定角色看起来的年龄感',borrow:'一个细节讲透，不贪多'},{len:'00:41',hook:'三宫格同时展示正面、侧面、背面',struct:'三视图展示 → 角度要点 → 常见错',point:'每个角度只强调一个识别点',borrow:'三角度并排，观众自己对照'}],cmpRows=[['作者',i=>authors[i]],['平台',i=>platforms[i]],['点赞',i=>sLikes[i%6]],['时长',i=>srcMeta[i%6].len],['开头钩子',i=>srcMeta[i%6].hook],['叙事结构',i=>srcMeta[i%6].struct],['主要看点',i=>srcMeta[i%6].point],['可先借用',i=>srcMeta[i%6].borrow]],cmpSources=()=>{const xs=list('selectSources');if(xs.length<2){toast('至少勾选 2 条再对比');return}show('info','并排对比 · 已选 '+xs.length+' 条',<div className="stack cmp"><div className="tblwrap"><table className="tbl"><thead><tr><th>对比项</th>{xs.map(i=><th key={i}>{names[i]}</th>)}</tr></thead><tbody>{cmpRows.map(([k,f])=><tr key={k}><th>{k}</th>{xs.map(i=><td key={i}>{f(i)}</td>)}</tr>)}</tbody></table></div><small>只比较已选来源的公开信息；对比不改变采集夹与拆解结果。最多建议同时对比 4 条。</small><div className="actions">{main('批量拆解这 '+xs.length+' 条',()=>go(13,{src:xs[0],batch:xs.slice()}),'ScanLine')}{b('标为精选',()=>{set({refs:[...new Set([...list('refs'),...xs])]});popup(null);toast('已标为精选，可进入深度拆解')},'soft','Star')}{b('清空选择',()=>{popup(null);set({selectSources:[]})},'bare')}</div></div>)},batch=()=>actions(list('selectSources').length?tag('已选 '+s.selectSources.length):null,b('并排对比',()=>cmpSources(),'',null,!list('selectSources').length),main('采集所选',()=>{const added=list('selectSources').filter(i=>!has('saved',i));set({saved:[...added,...s.saved],selectSources:[]});toast('新增 '+added.length+' 条，已有 '+(s.selectSources.length-added.length)+' 条')},'Plus',!list('selectSources').length),b('采集夹 '+s.saved.length,11,'soft','Folder'))
const player=(i=s.src)=><div className="video"><img className="poster" src={img(4+i)} alt={names[i]}/><div className="actions">{ic(s.play?'Pause':'Play',()=>set({play:!s.play}),s.play?'暂停':'播放模拟片段')}<span>00:{String(s.sec||0).padStart(2,'0')}</span><input aria-label="片段时间" type="range" min="0" max="48" value={s.sec||0} onChange={e=>set({sec:+e.target.value})}/><span>00:48</span></div></div>
useEffect(()=>{if(!s.play||![11,12,13,17].includes(page))return;let id=setInterval(()=>set(o=>({sec:((o.sec||0)+1)%49})),1000);return()=>clearInterval(id)},[s.play,page])
const refBox=(src=s.src,allowed)=>box('参考片段',<div className="stack">{player(src)}{selectSource(src,allowed)}{actions(...evidence.map((t,i)=>b(t,()=>set({src,sec:+t.slice(-2),dim:i}),s.sec===+t.slice(-2)?'soft':'')))}<small>示意画面与时间轴 · {authors[src]} / {platforms[src]}</small></div>)
const selectSource=(src=s.src,allowed)=><select aria-label="切换参考" value={src} onChange={e=>set({src:+e.target.value,sec:page===17?Number(evidence[s.dim??0].slice(-2)):0,play:false})}>{names.map((t,i)=>!allowed||allowed.includes(i)?<option key={t} value={i}>{t}</option>:null)}</select>
const cat=page===2?0:page>=7&&page<=18&&page!==12?1:page===4||page===5||page>=20&&page<=30?2:page>=39&&page<=42?3:4
const side=(items,pr=false)=>items.map(([n,t,i],j)=><button key={t} className={'side '+((pr?cat===j&&!quick.some(x=>x[0]===page):page===n)?'active':'')} title={t} onClick={()=>n===33&&pr?show('tools','工具与设置'):go(n)}>{I(i,18)}<span>{t}</span>{n===31&&<em>{(s.tasks||[]).filter(needsAttention).length}</em>}{n===33&&pr&&I('ChevronRight',14)}</button>)
const navGroup=page>=7&&page<=18&&page!==12?{tabs:[[7,'找灵感'],[8,'热点'],[9,'对标账号'],[10,'低粉爆款'],[11,'采集夹']],more:[[13,'AI 拆解'],[14,'素材库'],[15,'选题台'],[16,'博主画像'],[17,'深度拆解'],[18,'提炼成我的']],label:'研究工具'}:(page>=39&&page<=42?{tabs:[[39,'大屏'],[40,'流量'],[41,'经营概览'],[42,'产品与订单']],more:[]}:(page===33||page===34?{tabs:[[33,'Skill 库'],[34,'流程绑定']],more:[]}:(page===37||page===38?{tabs:[[37,'系统管理'],[38,'工作区维护']],more:[]}:(page>=20&&page<=30?{tabs:[[20,'作品'],[21,'总管'],[22,'我的意见'],[23,'文案'],[24,'口播 / 录制']],more:[[25,'标题封面'],[26,'镜头表'],[27,'验收'],[28,'发布准备'],[29,'交剪辑'],[30,'复盘']],label:'后续步骤'}:{tabs:[],more:[]}))))
const curMore=navGroup.more.find(([n])=>n===page),moreNav=()=>show('info',navGroup.label,<div className="stack"><small>更多页面都在这里；当前在：{curMore?curMore[1]:'—'}</small><div className="navmore">{navGroup.more.map(([n,t])=><button key={n} type="button" className={n===page?'main':''} onClick={()=>go(n)}>{t}</button>)}</div></div>)
const manage=page===44
const statusCopy={'空白':'还没有相关内容','加载':'正在准备示例内容','部分可用':'部分素材离线，以下显示可用内容','错误':'本次读取失败，已保留你的编辑','无权':'当前身份尚未获得此项权限','离线':'网络已断开，仅显示本地示例','无匹配':'没有找到符合条件的记录'}
const mapItems=Object.keys(views).map(Number).filter(i=>[ID(i),...meta[i]].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
const groups=[[1,6,'开始与作品'],[7,15,'采集与选题'],[16,19,'个人画像'],[20,30,'创作与交付'],[31,38,'工具与管理'],[39,44,'数据与经营']]
const modal=dialog&&<div className="veil" onMouseDown={e=>{if(e.target===e.currentTarget)close()}}><div role="dialog" aria-label={dialog.title} aria-modal="true" className={'modal '+(dialog.type==='map'?'wide':'')}><header><h2>{dialog.title}</h2>{ic('X',close,'关闭')}</header>
{['map','find','tools'].includes(dialog.type)?<>
<input aria-label="快速查找" placeholder="输入页面名或编号，例如 P17" autoFocus value={query} onChange={e=>search(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&mapItems.length&&!e.nativeEvent.isComposing)go(mapItems[0])}}/>
{dialog.type==='find'&&s.works.filter(x=>x.includes(query)&&!s.empty).map(t=>row(t,'作品',b('打开',()=>go(20,{work:s.works.indexOf(t)}))))}
{groups.map(([a,z,t])=>{const arr=mapItems.filter(n=>n>=a&&n<=z&&(dialog.type!=='tools'||n>=31||[1,6,12,19].includes(n)));return arr.length>0&&<div className="mapgroup" key={a}><small>{t}</small><div>{arr.map(n=><button key={n} className={page===n?'soft':''} onClick={()=>go(n)}><em>{ID(n)}</em>{meta[n][0]}</button>)}</div></div>})}{!mapItems.length&&empty('换一个关键词试试')}{dialog.type==='map'&&<small>共 {Object.keys(views).length} 页 · P44 仅为独立运营端的设计预览</small>}</>:dialog.type==='edit'?<form onSubmit={e=>{e.preventDefault();let v=e.target.elements.val.value.trim();if(!v)return toast('请先填写内容');close();dialog.cb(v)}}><label>{dialog.body}<textarea name="val" autoFocus defaultValue={dialog.init} required/></label><div className="actions end">{b('取消',close)}<button className="main">{dialog.action}</button></div></form>:dialog.type==='loading'?<div className="empty"><div className="spinner"/>模拟演示中</div>:<><div className="detail">{dialog.body}</div>{dialog.type==='confirm'&&<div className="actions end">{b('取消',close)}{main(dialog.action,()=>{close();dialog.cb()})}</div>}</>}</div></div>
const view=()=>s.empty&&page>=20&&page<=30?empty("请先创建作品",main("新建作品",5)):views[page]?.()||empty('此页面尚在设计中',b('查看已存页面',map))
return <div className={'app '+(menu?'open ':'')+(condensed?'mini ':'')+(manage?'admin ':'')}>
{menu&&<div className="shade" onClick={()=>open(false)}/>}
<aside><button className="brand" onClick={()=>go(2)}><img src={img(0)} alt="ye17"/><strong>创作台 <em>V2</em></strong></button>
<nav>{side(nav,true)}<div className="label">常用工具</div>{side(quick)}</nav>
<button className="user" onClick={()=>go(43)}><img alt="" src={img(1)}/><span><strong>{s.clean?s.space||'我的空间':'叶十七'}</strong><small>个人工作区</small></span>{I('ChevronRight')}</button></aside>
<div className="body"><div className="top">{ic('PanelLeft',()=>window.innerWidth<=950?open(!menu):shrink(!condensed),'切换侧栏')}<button type="button" className="icon navbtn" title="上一步" aria-label="上一步" disabled={navRef.current.pos<=0} onClick={backPage}>{I('ArrowLeft',18)}</button><button type="button" className="icon navbtn" title="下一步" aria-label="下一步" disabled={navRef.current.pos>=navRef.current.stack.length-1} onClick={fwdPage}>{I('ArrowRight',18)}</button><span className="crumb">{manage?'独立运营端':nav[cat][1]} {I('ChevronRight',13)} {ID(page)}</span>
<button className="find" onClick={find}>{I('Search',16)}<span>搜索作品、素材与功能</span><kbd>Ctrl K</kbd></button>
<div className="grow"/>{b('页面地图',map,'mapBtn','Grid2X2')}
<select className="preview" title="模拟界面状态" aria-label="预览状态" value={mode} onChange={e=>changeMode(e.target.value)}>{['正常',...Object.keys(statusCopy)].map(t=><option key={t} value={t}>{t==='正常'?'演示模式':t}</option>)}</select>{ic('Bell',()=>go(3,{inbox:1}),'消息通知','bell')}{ic('RotateCcw',()=>confirm('重置预览','清除本次演示的临时操作，回到首页。设计文件不会改变。',()=>{update(init(initial));go(2)}),'重置演示','reset')}</div>
<main className={studio?'studio':''} key={page+':'+refresh}>{!studio&&navGroup.tabs.length>0&&<div className="links">{navGroup.tabs.map(([n,t])=><button key={n} type="button" className={page===n?'chosen':''} onClick={()=>go(n)}>{t}</button>)}{navGroup.more.length>0&&<button type="button" className={'morebtn'+(curMore?' chosen':'')} onClick={moreNav}>{curMore?curMore[1]:navGroup.label}{I('ChevronDown',14)}</button>}</div>}
{s.taskReturnId&&s.tasks.some(t=>t.id===s.taskReturnId&&((page>=20&&page<=30&&t.workId===s.workIds[s.work])||(page===13&&t.sourceType==='参考素材'&&t.sourceIndex===s.src)))&&<div className="notice">从任务进入 · {s.tasks.find(t=>t.id===s.taskReturnId)?.title}{b('返回任务详情',()=>go(32,{activeTaskId:s.taskReturnId,taskTab:0,taskReturnId:null}),'soft','ArrowLeft')}</div>}
{!studio&&!s.empty&&page>=20&&page<=30&&<div className="workline">{b(w,20,'bare','Film')}{actions(s.wait&&b('等待 · '+stageName(s.awaiting||s.returnTo),22,'soft','Clock3'),s.stale&&tag('内容有变更 · 请重新定稿','amber'),b('本步技能',34,'bare','Shapes'),b('跟总管说',21,'soft','MessageSquare'))}</div>}
{mode!=='正常'&&<div className="notice">{mode==='加载'?<div className="spinner"/>:I('Info')}{statusCopy[mode]}{b(mode==='错误'?'重试':'恢复预览',()=>changeMode('正常'))}</div>}
{['正常','部分可用','离线'].includes(mode)?view():empty(meta[page][0],mode==='无权'?b('查看权益',43):b('恢复示例',()=>changeMode('正常')))}
{!studio&&!s.empty&&page>=20&&page<=30&&<div className="stepAssist">{actions(b('在这一步等我',()=>s.wait?(go(22),toast('已有预约，请先处理或取消')):go(22,{wait:true,awaiting:step,returnTo:step}),'bare','Clock3'),b('补充我的想法',()=>go(21,{returnTo:step,chatMode:1}),'bare','Mic'),b('查看依据',()=>info('本步依据',attached()),'bare','BookOpen'))}</div>}
<footer>{ID(page)} · {meta[page][1].split(' /')[0]}设计预览　仅使用模拟数据，刷新后重置</footer></main></div>{modal}{message&&<div className="toast" role="status">{message}</div>}</div>
}
createRoot(document.getElementById('app')).render(<App/>)
