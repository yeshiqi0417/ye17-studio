return <RealWork page={20} go={go} />
const view=s.workView??0
const sections=[['文案','FilePenLine'],['口播稿','Mic'],['封面','Image'],['镜头表','Clapperboard'],['发布材料','Send'],['思路','Lightbulb'],['标题','Newspaper']]
const track=progressOf(s),at=s.finalized?6:s.stage==='录制'?5:4
const drafts=s.tasks.filter(t=>t.workId===s.workIds[s.work])
const voice=s.voice??s.script??'',lines=voice.split('\n').filter(Boolean)
const openDetail=()=>go(step,step===25?{coverPanel:view===6?'标题':'设计'}:{})
const input=view===0?s.script??'':voice
const scenes=[
 <><textarea aria-label="内容稿预览" value={input} onChange={e=>editScript(e.target.value)}/></>,
 <>{s.voiceDirty&&<p className="notice">文案已更新，请在口播页核对。</p>}<textarea aria-label="口播稿预览" value={voice} onChange={e=>{const v=e.target.value;const end=e.target.selectionEnd,delta=v.length-voice.length
const voiceSpan=[Math.max(0,end-Math.max(delta,0)),end-delta]
if(!(moveVoice(s,v,voiceSpan)||moveVoice(s,v)))return toast('请先解除锁定');set({voice:v,voiceCard:false,voiceSpan:moveVoice(s,v,voiceSpan)?voiceSpan:undefined})}}/></>,
 <div className="studioPreview"><div className="studioArt">{coverArt(s.coverApplied||s.coverDrafts?.[s.coverIndex||0]||coverDefaults()[0])}</div><small>{track.items[2][2]?'已选':s.coverApplied?'待复核':'候选'} · {s.coverApplied?.ratio||s.coverDrafts?.[s.coverIndex||0]?.ratio||'3:4'}</small></div>,
 <div>{lines.map((x,i)=>{const id='S'+String(i+1).padStart(2,'0'),r=s.shots?.[id];return <div key={id}>{row(id+'　'+x,r?.line===x&&!r.needsReview?r.pic||r.file||'待补画面':'待核对画面',null,'Film')}</div>})}</div>,
 <div className="stack"><p>{s.finalized?'已确认定稿，逐平台检查发布材料。':'通过验收后可组装发布包。'}</p>{channels.map((ch,i)=><div key={ch}>{row(ch,s.channelEdits?.[i]?.title||s.chosenTitle||w,b('查看',()=>go(28,{relPlat:i})),'Send')}</div>)}</div>,
 <div className="stack"><strong>创作目标</strong><p>{context.goal}</p><strong>想说给谁听</strong><p>{context.audience||'未指定'}</p><label>我的角度<textarea value={context.angle||''} onChange={e=>set({context:{...context,angle:e.target.value}})}/></label>{context.note&&<div className="callout">{context.note}</div>}{b('创作依据',()=>info('创作依据',attached()),'soft','BookOpen')}</div>,
 <div className="stack"><h2>{s.chosenTitle||w}</h2>{b('自己写标题',()=>ask('自己写标题','标题',v=>set({titlePick:0,customTitle:v,chosenTitle:v}),s.chosenTitle||w),'soft','SquarePen')}</div>
]
return <><header className="studioHead"><h1>{w}</h1>{actions(tag(s.stale?'待重新定稿':s.finalized?'定稿 v'+s.delivery?.version:'草稿 v'+(1+s.versions.length),s.stale?'amber':''),b('AI 分工',()=>setAiPanel(true),'soft','Users'),b('历史版本',()=>info('版本记录',s.versions.join('\n')||'当前为首版草稿'),'bare','History'),b(s.paused?'继续':'暂停',()=>set({paused:!s.paused}),'',s.paused?'Play':'Pause'),main('交付验收',27,'ClipboardCheck'))}</header>
<div className="journey">{[['采集',7],['拆解',13],['素材',14],['选题',15],['创作',20],['录制',24],['发布',28]].map(([t,n],i)=><React.Fragment key={n}>{i>0&&I('ChevronRight',13)}<button className={i===at?'soft':'bare'} onClick={()=>n===20?set({workView:0}):go(n)}>{t}</button></React.Fragment>)}</div>
<div className="studioGrid">
<div className="chapter"><small>创作环节</small>{[5,0,1,6,2,3,4].map(i=><button key={i} className={view===i?'soft':'bare'} onClick={()=>set({workView:i})}>{I(sections[i][1])}{sections[i][0]}{[0,1,2,3,4].includes(i)&&track.items[i===4?5:i][2]&&I('Check',13)}</button>)}</div>
<section className="desk"><header><h3>{sections[view][0]}</h3>{b(['打开编辑器','口播与录制','打开画布','镜头编排','发布准备','展开文案','标题候选'][view],openDetail,'soft','Maximize2')}</header>
<div className="draft">{scenes[view]}</div>
<header>{view<2?<small>{input.replace(/\s/g,'').length} 字　·　约 {Math.ceil(input.length/4.2)} 秒</small>:<small>{context.project}</small>}{b('关联任务 · '+drafts.length,()=>info('本作品任务',<div className="stack">{drafts.length?drafts.map(t=><div key={t.id}>{row(t.title,t.state,b('详情',()=>go(32,{activeTaskId:t.id,taskTab:0})))}</div>):<small>本作品还没有关联任务。</small>}{b('新建本环节任务',()=>go(31,{taskKind:'作品',taskWork:s.workIds[s.work],taskStage:view===5?201:view===6?251:step,taskDrawer:true}),'soft','Plus')}</div>),'bare','ListChecks')}</header></section>
{assistantPanel()}</div></>


