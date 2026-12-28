import React,{useState,useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import meta from './pages.json'
import {House,Layers,Compass,ChartNoAxesCombined,Wrench,PanelLeft,ChevronLeft,ChevronRight,Search,Bell,Settings2,Plus,Mic,ArrowUp,ArrowRight,ArrowLeft,Check,CheckCheck,Clock3,Bookmark,Download,Send,FolderPlus,Folder,FolderOpen,Flame,Camera,FileText,FilePenLine,Play,Pause,Eye,Film,Scissors,BookOpen,Star,Heart,SlidersHorizontal,ListChecks,MoreHorizontal,UserRound,Users,MessageSquare,Settings,Volume2,ShieldCheck,RefreshCw,RotateCcw,Copy,LayoutGrid,ChevronDown,ChevronUp,MonitorPlay,Link2,Image,Paperclip,Trash2,X,Info,Lightbulb,WandSparkles,ScanLine,Signature,Palette,Clapperboard,LockKeyhole,Unlock,Menu,HardDrive,Globe,Boxes,Maximize2,CircleCheck,CalendarDays,Tags,TriangleAlert,Workflow,SquarePen,NotebookPen,Target,Archive,History,Shapes,Coins,PanelRight,AudioLines,Library,ClipboardCheck,BookMarked,ChevronsRight,ChartSpline,Grid2X2,ExternalLink,ShoppingBag,Wallet,AlignLeft,Newspaper,BadgeCheck,SquareArrowOutUpRight} from 'lucide-react'
const icons={House,Layers,Compass,ChartNoAxesCombined,Wrench,PanelLeft,ChevronLeft,ChevronRight,Search,Bell,Settings2,Plus,Mic,ArrowUp,ArrowRight,ArrowLeft,Check,CheckCheck,Clock3,Bookmark,Download,Send,FolderPlus,Folder,FolderOpen,Flame,Camera,FileText,FilePenLine,Play,Pause,Eye,Film,Scissors,BookOpen,Star,Heart,SlidersHorizontal,ListChecks,MoreHorizontal,UserRound,Users,MessageSquare,Settings,Volume2,ShieldCheck,RefreshCw,RotateCcw,Copy,LayoutGrid,ChevronDown,ChevronUp,MonitorPlay,Link2,Image,Paperclip,Trash2,X,Info,Lightbulb,WandSparkles,ScanLine,Signature,Palette,Clapperboard,LockKeyhole,Unlock,Menu,HardDrive,Globe,Boxes,Maximize2,CircleCheck,CalendarDays,Tags,TriangleAlert,Workflow,SquarePen,NotebookPen,Target,Archive,History,Shapes,Coins,PanelRight,AudioLines,Library,ClipboardCheck,BookMarked,ChevronsRight,ChartSpline,Grid2X2,ExternalLink,ShoppingBag,Wallet,AlignLeft,Newspaper,BadgeCheck,SquareArrowOutUpRight}
const img=n=>'../M1界面预览/assets/'+n+'.png',ID=n=>'P'+String(n).padStart(2,'0')
const nav=[[2,'今天','House'],[4,'作品','Layers'],[7,'采集','Compass'],[39,'数据','ChartNoAxesCombined'],[33,'工具','Wrench']]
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
const initial={src:0,saved:[0,2,3],stars:[0],refs:[0],basket:[],learn:[],rules:[],ideas:[],materials:[],works:[...works],work:0,skills:steps.map(x=>x+' · 个人版'),jobs:['封面候选 · 校对文字','提炼参考片段','整理视频号发布材料'],jobStates:['等我确认','执行中','通过'],activeJob:0,opinions:[],locks:[],voices:['自然讲述','教程旁白'],projects:['日常创作','摄影教程'],topics:[],cover:0,platform:0,variant:0,notes:[],used:0,stage:'创作',versions:[],reports:[],following:[0,1],flow:0}
const read=()=>Math.max(1,Math.min(44,Number(location.hash.slice(2))||2))
function App(){
 const [page,route]=useState(read),[s,update]=useState(initial),[dialog,popup]=useState(null),[message,notify]=useState(''),timer=useRef(),[menu,open]=useState(false),[condensed,shrink]=useState(false),[query,search]=useState(''),[mode,changeMode]=useState('正常'),lastFocus=useRef(), [refresh,key]=useState(0)
 const set=obj=>update(old=>({...old,...(typeof obj==='function'?obj(old):obj)}))
 const list=k=>s[k]||[],has=(k,v)=>list(k).includes(v),toggle=(k,v)=>set({[k]:has(k,v)?list(k).filter(x=>x!==v):[...list(k),v]})
 const toast=t=>{clearTimeout(timer.current);notify(t);timer.current=setTimeout(()=>notify(''),2500)}
 function close(){popup(null);search('');setTimeout(()=>lastFocus.current?.focus?.({preventScroll:true}),10)}
 function show(type,title,body,cb,init='',action='确认'){if(!dialog)lastFocus.current=document.activeElement;popup({type,title,body,cb,init,action});search('')}
 const ask=(title,label,cb,init='',action='保存')=>show('edit',title,label,cb,init,action), confirm=(title,body,cb,action='确认')=>show('confirm',title,body,cb,'',action),info=(title,body)=>show('info',title,body),map=()=>show('map','页面地图'),find=()=>show('find','搜索工作区')
 const go=(n,obj={})=>{set(obj);changeMode('正常');popup(null);open(false);search('');if(n!==page){location.hash=ID(n);route(n)}else key(x=>x+1);window.scrollTo(0,0)}
 useEffect(()=>{const hash=()=>{route(read());popup(null);open(false);changeMode('正常');window.scrollTo(0,0)},keys=e=>{if(e.isComposing)return;if(e.key==='Escape'){close();open(false)}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();find()}}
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
 const job=(name,state='排队')=>({jobs:[name,...s.jobs],jobStates:[state,...s.jobStates],activeJob:0})
 const changeJob=(i,state)=>set({jobStates:s.jobStates.map((v,j)=>i===j?state:v)})
 const addWork=(w2)=>go(20,{work:0,works:[w2,...s.works],workTitle:w2,empty:false,...job(w2+' · 创作计划',s.wait?'已预约':'执行中'),confirmed:false,release:false,opinions:[],locks:[],script:undefined,voice:undefined,versions:[],stage:'创作'})
 const saveSource=i=>{if(has('saved',i))return toast('已在采集夹，可直接拆解');set({saved:[...s.saved,i]});toast('已采集，可继续 AI 拆解')}
 const progress=(text,cb)=>{show('loading',text);setTimeout(()=>{popup(x=>{if(x?.type!=='loading'||x.title!==text)return x;return null});cb()},600)}
 const views={};/* VIEWS */
const workCard=(t,i)=> <button key={t+i} className="workcard" onClick={()=>go(20,{work:i})}><div className="art"><img src={img([4,5,7,9][i%4])} alt=""/><span>{['创作中','待录制','待发布'][i%3]}</span></div><div><strong>{t}</strong><small>{['今天 10:24','昨天 18:36','周一 14:12'][i%3]}　·　{['口播稿','录制卡','发布准备'][i%3]}</small></div></button>
const compose=()=> <div className="compose"><textarea aria-label="跟总管说" placeholder="说说你想做什么，或粘贴一段文稿、参考链接…" value={s.goal||''} onChange={e=>set({goal:e.target.value})} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();go(5)}}}/><div className="actions">{b(s.attachment?'已添加参考':'添加材料',()=>ask('添加参考','输入素材名称或链接，仅作界面演示',v=>set({attachment:v}),s.attachment),'bare','Paperclip')}{b('口述',()=>ask('模拟口述','编辑模拟转写内容，不调用麦克风',v=>set({goal:v}),s.goal||'我想讲讲，怎样让观众记住自己的角色。','使用这段话'),'bare','Mic')}<div className="grow"/>{main('交给总管',5,'ArrowUp')}</div></div>

const mediaCard=(i,group='selectSources')=><div key={i} className={'card '+(has(group,i)?'selected':'')}><div className="photo" onClick={()=>go(11,{src:i,preview:true})}><img alt={names[i]} src={img(4+i)}/>{tag(platforms[i]+' · 0'+(i%2)+':'+(32+i*3))}<button aria-label="收藏" className={'icon '+(has('stars',i)?'soft':'')} onClick={e=>{e.stopPropagation();toggle('stars',i)}}>{I(has('stars',i)?'Check':'Bookmark')}</button></div><div><strong>{names[i]}</strong><small>{authors[i]}　·　赞 {['1.8万','9,651','7,950','5,613','3,021','2,975'][i]}</small>{actions(check(group,i,'选中'),has('saved',i)?b('AI 拆解',()=>go(13,{src:i}),'soft'):b('采集',()=>saveSource(i),'','Plus'))}</div></div>
const batch=()=>actions(list('selectSources').length?tag('已选 '+s.selectSources.length):null,b('比较',()=>info('已选作品对比',list('selectSources').map(i=>names[i]+' · '+platforms[i]+' · '+authors[i]).join('\n')),'',null,!list('selectSources').length),main('采集所选',()=>{const added=list('selectSources').filter(i=>!has('saved',i));set({saved:[...added,...s.saved],selectSources:[]});toast('新增 '+added.length+' 条，已有 '+(s.selectSources.length-added.length)+' 条')},'Plus',!list('selectSources').length),b('采集夹 '+s.saved.length,11,'soft','Folder'))
const player=(i=s.src)=><div className="video"><img className="poster" src={img(4+i)} alt={names[i]}/><div className="actions">{ic(s.play?'Pause':'Play',()=>set({play:!s.play}),s.play?'暂停':'播放模拟片段')}<span>00:{String(s.sec||0).padStart(2,'0')}</span><input aria-label="片段时间" type="range" min="0" max="48" value={s.sec||0} onChange={e=>set({sec:+e.target.value})}/><span>00:48</span></div></div>
useEffect(()=>{if(!s.play||![11,12,13,17].includes(page))return;let id=setInterval(()=>set(o=>({sec:((o.sec||0)+1)%49})),1000);return()=>clearInterval(id)},[s.play,page])
const refBox=()=>box('参考片段',<div className="stack">{player()}{selectSource()}{actions(...evidence.map((t,i)=>b(t,()=>set({sec:+t.slice(-2),dim:i}),s.sec===+t.slice(-2)?'soft':'')))}<small>示意画面与时间轴 · {authors[s.src]} / {platforms[s.src]}</small></div>)
const selectSource=()=><select aria-label="切换参考" value={s.src} onChange={e=>set({src:+e.target.value,sec:0})}>{names.map((t,i)=><option key={t} value={i}>{t}</option>)}</select>
const cat=page===2?0:page===4||page===5||page>=20&&page<=30?1:page>=7&&page<=18&&page!==12?2:page>=39&&page<=42?3:4
const side=(items,pr=false)=>items.map(([n,t,i],j)=><button key={t} className={'side '+((pr?cat===j&&!quick.some(x=>x[0]===page):page===n)?'active':'')} title={t} onClick={()=>n===33&&pr?show('tools','工具与设置'):go(n)}>{I(i,18)}<span>{t}</span>{n===31&&<em>{s.jobStates.filter(x=>x!=='通过'&&x!=='取消').length}</em>}{n===33&&pr&&I('ChevronRight',14)}</button>)
const navItems=page>=7&&page<=18&&page!==12?[[7,'找灵感'],[8,'热点'],[9,'对标账号'],[10,'低粉爆款'],[11,'采集夹'],[13,'AI 拆解'],[14,'素材库'],[15,'选题台'],[16,'博主画像'],[17,'深度拆解'],[18,'提炼成我的']]:page>=39&&page<=42?[[39,'大屏'],[40,'流量'],[30,'复盘'],[41,'经营概览'],[42,'产品与订单']]:page===33||page===34?[[33,'Skill 库'],[34,'流程绑定']]:page===37||page===38?[[37,'系统管理'],[38,'工作区维护']]:page>=20&&page<=30?[[20,'作品'],[21,'总管'],[22,'我的意见'],[23,'文案'],[24,'口播 / 录制'],[25,'标题封面'],[26,'镜头表'],[27,'验收'],[28,'发布准备'],[29,'交剪辑'],[30,'复盘']]:[]
const manage=page===44
const statusCopy={'空白':'还没有相关内容','加载':'正在准备示例内容','部分可用':'部分素材离线，以下显示可用内容','错误':'本次读取失败，已保留你的编辑','无权':'当前身份尚未获得此项权限','离线':'网络已断开，仅显示本地示例','无匹配':'没有找到符合条件的记录'}
const mapItems=Object.keys(views).map(Number).filter(i=>[ID(i),...meta[i]].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
const groups=[[1,6,'开始与作品'],[7,15,'采集与选题'],[16,19,'个人画像'],[20,30,'创作与交付'],[31,38,'工具与管理'],[39,44,'数据与经营']]
const modal=dialog&&<div className="veil" onMouseDown={e=>{if(e.target===e.currentTarget)close()}}><div role="dialog" aria-label={dialog.title} aria-modal="true" className={'modal '+(dialog.type==='map'?'wide':'')}><header><h2>{dialog.title}</h2>{ic('X',close,'关闭')}</header>
{['map','find','tools'].includes(dialog.type)?<>
<input aria-label="快速查找" placeholder="输入页面名或编号，例如 P17" autoFocus value={query} onChange={e=>search(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&mapItems.length&&!e.nativeEvent.isComposing)go(mapItems[0])}}/>
{dialog.type==='find'&&s.works.filter(x=>x.includes(query)&&!s.empty).map(t=>row(t,'作品',b('打开',()=>go(20,{work:s.works.indexOf(t)}))))}
{groups.map(([a,z,t])=>{const arr=mapItems.filter(n=>n>=a&&n<=z&&(dialog.type!=='tools'||n>=31||[1,6,12,19].includes(n)));return arr.length>0&&<div className="mapgroup" key={a}><small>{t}</small><div>{arr.map(n=><button key={n} className={page===n?'soft':''} onClick={()=>go(n)}><em>{ID(n)}</em>{meta[n][0]}</button>)}</div></div>})}{!mapItems.length&&empty('换一个关键词试试')}{dialog.type==='map'&&<small>共 {Object.keys(views).length} 页 · P44 仅为独立运营端的设计预览</small>}</>:dialog.type==='edit'?<form onSubmit={e=>{e.preventDefault();let v=e.target.elements.val.value.trim();if(!v)return toast('请先填写内容');close();dialog.cb(v)}}><label>{dialog.body}<textarea name="val" autoFocus defaultValue={dialog.init} required/></label><div className="actions end">{b('取消',close)}<button className="main">{dialog.action}</button></div></form>:dialog.type==='loading'?<div className="empty"><div className="spinner"/>模拟演示中</div>:<><div className="detail">{dialog.body}</div>{dialog.type==='confirm'&&<div className="actions end">{b('取消',close)}{main(dialog.action,()=>{close();dialog.cb()})}</div>}</>}</div></div>
const view=()=>views[page]?.()||empty('此页面尚在设计中',b('查看已存页面',map))
return <div className={'app '+(menu?'open ':'')+(condensed?'mini ':'')+(manage?'admin ':'')}>
{menu&&<div className="shade" onClick={()=>open(false)}/>}
<aside><button className="brand" onClick={()=>go(2)}><img src={img(0)} alt="ye17"/><strong>创作台 <em>V2</em></strong></button>
<nav>{side(nav,true)}<div className="label">常用工具</div>{side(quick)}</nav>
<button className="user" onClick={()=>go(43)}><img alt="" src={img(1)}/><span><strong>{s.empty?s.space||'我的空间':'叶十七'}</strong><small>个人工作区</small></span>{I('ChevronRight')}</button></aside>
<div className="body"><div className="top">{ic('PanelLeft',()=>window.innerWidth<=950?open(!menu):shrink(!condensed),'切换侧栏')}<span className="crumb">{manage?'独立运营端':nav[cat][1]} {I('ChevronRight',13)} {ID(page)}</span>
<button className="find" onClick={find}>{I('Search',16)}<span>搜索作品、素材与功能</span><kbd>Ctrl K</kbd></button>
<div className="grow"/>{b('页面地图',map,'mapBtn','Grid2X2')}
<select className="preview" title="模拟界面状态" aria-label="预览状态" value={mode} onChange={e=>changeMode(e.target.value)}>{['正常',...Object.keys(statusCopy)].map(t=><option key={t} value={t}>{t==='正常'?'演示模式':t}</option>)}</select>{ic('Bell',()=>go(3,{inbox:1}),'消息通知','bell')}{ic('RotateCcw',()=>confirm('重置预览','清除本次演示的临时操作，回到首页。设计文件不会改变。',()=>{update(initial);go(2)}),'重置演示','reset')}</div>
<main key={page+':'+refresh}>{navItems.length>0&&links(navItems)}
{page>=20&&page<=30&&<div className="workline">{b(w,20,'bare','Film')}{actions(b('本步技能',34,'bare','Shapes'),b('跟总管说',21,'soft','MessageSquare'))}</div>}
{mode!=='正常'&&<div className="notice">{mode==='加载'?<div className="spinner"/>:I('Info')}{statusCopy[mode]}{b(mode==='错误'?'重试':'恢复预览',()=>changeMode('正常'))}</div>}
{['正常','部分可用','离线'].includes(mode)?view():empty(meta[page][0],mode==='无权'?b('查看权益',43):b('恢复示例',()=>changeMode('正常')))}
{page>=20&&page<=30&&<div className="stepAssist">{actions(b('在这一步等我',()=>go(22,{wait:true,returnTo:page}),'bare','Clock3'),b('补充我的想法',()=>go(21,{returnTo:page}),'bare','Mic'),b('查看依据',()=>info('本步依据',w+'\n'+(s.opinions.join(' · ')||'沿用本人选择的创作目标')+'\n'+s.rules.map(x=>x.text).join('、')),'bare','BookOpen'))}</div>}
<footer>{ID(page)} · {meta[page][1].split(' /')[0]}设计预览　仅使用模拟数据，刷新后重置</footer></main></div>{modal}{message&&<div className="toast" role="status">{message}</div>}</div>
}
createRoot(document.getElementById('app')).render(<App/>)