const versions=s.coverDrafts||coverDefaults(),ci=s.coverIndex??0,x=versions[ci]
const coverRules=rules.filter(r=>r.idx===1)
const panel=s.coverPanel||'设计',ratio=x.ratio,ti=s.titlePick||0
const titleBase=s.titleBase||w,titles=[s.customTitle||titleBase,...(s.coverTitles||(s.workIds[s.work]==='demo-0'?['不露脸也能被记住，先立角色记忆点','3 招让角色先被记住']:['从零开始 · '+titleBase,'我的实操记录 · '+titleBase]))]
const patch=diff=>set({coverDrafts:versions.map((v,i)=>ci===i?{...v,...diff}:v)})
const choose=(stay=false)=>{
 if(!x.copy.trim())return toast('请填写封面文字')
 if(x.returned)return toast('候选已退回，请先重做或撤销退回')
 const applied={...x,index:ci,baseText:s.script||'',baseTitle:titles[ti]}
 const matches=s.tasks.filter(t=>t.workId===s.workIds[s.work]&&t.completionAction==='选择封面'&&t.state==='等我确认')
 const completed=matches.find(t=>t.id===s.taskReturnId)||(!s.taskReturnId&&matches.length===1?matches[0]:null)
 go(stay?25:27,{coverApplied:applied,coverChosen:true,coverPick:ci,coverRatio:ratio,titleBase,chosenTitle:titles[ti],titlePick:ti,stage:'封面',cover:ci,coverSizes:{...s.coverSizes,[ratio]:applied},
 tasks:s.tasks.map(t=>t.id===completed?.id?{...t,state:'已完成',finished:'刚刚',result:'本人已选定候选 '+(ci+1)+' · '+ratio,reviews:[...(t.reviews||[]),{decision:'通过',note:'已选择封面候选 '+(ci+1),at:'刚刚'}]}:t)})
 toast(stay?'本比例已选定，可继续选择其他比例':'本版已选定，进入交付验收')
}
const same=(v,i)=>s.coverApplied?.index===i&&s.coverApplied.baseText===(s.script||'')&&s.coverApplied.baseTitle===titles[ti]&&['tpl','ip','copy','ratio','scale'].every(k=>s.coverApplied[k]===v[k])
const ratios=['3:4','4:3','16:9','900:383']
const redo=()=>{
 const tpl=(x.tpl+1)%3
 patch({tpl,ip:s.clean?0:[3,2,1][tpl],returned:false})
}
const mapped=()=>info('五平台映射',<>{channels.map((ch,i)=>{
 const list=[['16:9'],['3:4','4:3'],['3:4'],['3:4','4:3'],['900:383']][i]
 const hit=list.filter(k=>s.coverSizes?.[k]?.baseText===(s.script||'')&&s.coverSizes[k].baseTitle===titles[ti]),stale=list.some(k=>s.coverSizes?.[k]&&!hit.includes(k))
 const label=i===3&&hit.length<list.length?(hit.length?'已选 '+hit.join('、')+' · 待补 '+list.filter(k=>!hit.includes(k)).join('、'):'待补 '+list.join('、')):hit.length?'已选 '+hit.join('、'):stale?'旧版待复核':list.includes(ratio)?'当前画布可用':'待补'
 return row(ch,list.join(' / '),tag(label,(i===3&&hit.length<list.length)||!hit.length?'amber':''),'Image')
})}{b('去发布准备',28,'soft','Send')}</>)
return <><header className="studioHead">{ic('ChevronLeft',20,'返回作品')}<h1>封面画布</h1>
{actions(b('五平台映射',mapped,'bare','Layers'),b('选定并继续其他比例',()=>choose(true),'soft','Layers',!x.copy.trim()||x.returned),b('去验收',27,'','ClipboardCheck'),main('选择本版',()=>choose(false),'Check',!x.copy.trim()||x.returned))}</header>
<div className="coverLayout"><div className="drawing">
<header>{actions(tag('候选 '+(ci+1)),<small>{ratio}</small>,same(x,ci)&&tag('已选定'))}
{actions(b(s.safe?'隐藏安全区':'显示安全区',()=>set({safe:!s.safe}),s.safe?'soft':'bare','ScanLine'),b('手机预览',()=>info('手机缩略预览',<div className="phoneProof">{coverArt(x)}</div>),'bare','MonitorPlay'))}</header>
<div className="surface">{coverArt(x,s.safe)}</div>
<div className="filmstrip">{versions.map((v,i)=><button key={i} aria-pressed={i===ci} aria-label={'候选 '+(i+1)} onClick={()=>set({coverIndex:i})}><div>{coverArt(v)}</div><span>{'ABC'[i]} · {v.ratio}<small>{v.returned?'已退回':same(v,i)?'已选定':coverTemplates[v.tpl]}</small></span></button>)}</div>
</div>
<section className="box controls">
<div className="tabs">{['设计','标题','总管'].map(t=><button key={t} className={panel===t?'chosen':''} onClick={()=>set({coverPanel:t,...(t==='总管'?{}:{coverTarget:t})})}>{t}</button>)}</div>
{panel==='设计'?<>
<div><strong>模板</strong><div className="options">{coverTemplates.map((t,i)=><button key={i} className={x.tpl===i?'soft':''} onClick={()=>patch({tpl:i})}><i className={'theme'+i}/>{t}</button>)}</div></div>
<div><header><strong>封面文字</strong>{b('同步标题',()=>patch({copy:titles[ti].slice(0,40)}),'bare','RefreshCw')}</header>
<textarea aria-label="封面文字" maxLength={40} value={x.copy} onChange={e=>patch({copy:e.target.value})}/>
<label className="tick">字号<input type="range" aria-label="字号" min="70" max="120" value={x.scale} onChange={e=>patch({scale:+e.target.value})}/>{x.scale}%</label></div>
<div><header><strong>比例</strong>{b(x.lock?'解锁比例':'锁定本比例',()=>patch({lock:!x.lock}),'bare',x.lock?'Unlock':'LockKeyhole')}</header>
<div className="options">{ratios.map(t=>b(t,()=>patch({ratio:t}),ratio===t?'soft':'',null,x.lock))}</div></div>
<div><strong>IP 形象</strong>{s.clean?<small>当前空白工作区尚未添加 IP 形象。</small>:<div className="options portraits">{[3,2,1,0].map(i=><button aria-label={['无角色','头像','电脑前','挥手'][i]} key={i} className={x.ip===i?'soft':''} onClick={()=>patch({ip:i})}>{i?<img src={img(i)} alt=""/>:'无'}</button>)}</div>}</div>
{coverRules.length>0&&<div><strong>本作生效的视觉规则</strong>{coverRules.map(r=><div key={r.id} className="coverRule"><p>{r.text}</p><small>排除 · {r.avoid}</small>{b('看来源',()=>go(17,{src:r.src,dim:r.idx,sec:r.time,play:false}),'bare','Eye')}</div>)}<small>作为本次设计参考，演示画布不会自动修改。</small></div>}
{actions(b('重做封面',redo,'soft','WandSparkles'),b(x.returned?'撤销退回':'只退回单张',()=>patch({returned:!x.returned}),'bare','RotateCcw'))}
{x.returned&&<small>本候选已退回，重做或撤销后可以选用。</small>}
{s.coverApplied&&!same(x,ci)&&b('查看已选版本',()=>info('已选封面',<div className="phoneProof">{coverArt(s.coverApplied)}</div>),'bare','History')}
</>:panel==='标题'?<><strong>标题候选</strong>{titles.map((t,i)=><button key={i} className={'titleChoice '+(ti===i?'soft':'')} onClick={()=>set({titleBase,titlePick:i,chosenTitle:t})}><strong>{t}</strong><small>{['抖音 / 小红书','B站 / 视频号','小红书 / 抖音'][i]} · {t.length} 字 {ti===i?' · 已选':''}</small></button>)}
{actions(b('自己写',()=>ask('自己写标题','填写标题，建议 30 字以内',v=>set({titleBase,customTitle:v,titlePick:0,chosenTitle:v}),titles[ti]),'','SquarePen'),b('重做标题',()=>set({coverTitles:titles.slice(1).map((t,i)=>ti===i+1?t:(t.startsWith('实操')?'创作笔记':'实操')+' · '+(i?w:(s.script||w).split('\n')[0]).slice(0,22))}),'bare','RefreshCw'))}
<small>正文依据 · {(s.script||'待补正文').slice(0,80)}</small>{actions(b('看依据',23,'bare','BookOpen'),b('同步到画布',()=>{patch({copy:titles[ti].slice(0,40)});set({coverPanel:'设计'})},'soft','ArrowLeft'))}</>:assistantPanel()}
</section></div>
{instructions.filter(o=>o.step===25).map(o=><div key={o.id} className="callout"><strong>{o.coverPanel==='标题'?'标题要求':'封面要求'}　</strong>{o.clean}</div>)}</>
