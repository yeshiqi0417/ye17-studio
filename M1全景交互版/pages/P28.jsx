return <RealRelease go={go} />
const index=s.relPlat||0,platform=channels[index],version=s.delivery?.version||0
const spec=['16:9','3:4 或 4:3','3:4','3:4 与 4:3','900×383 宽图']
const data=s.channelEdits||{},old=data[index],locked=old?.locked
const ratioGroups=[['16:9'],['3:4','4:3'],['3:4'],['3:4','4:3'],['900:383']],available=i=>ratioGroups[i].filter(r=>{const c=s.delivery?.coverSizes?.[r];return c&&c.baseText===s.delivery.text&&c.baseTitle===s.delivery.title})
const coversReady=i=>i===3?ratioGroups[i].every(r=>available(i).includes(r)):available(i).length>0
const model=i=>({title:s.delivery?.title||w,body:['本期简介','今天分享','我的方法','这条视频讲','本期正文'][i]+'\n'+(s.delivery?.text||s.script||''),tags:'',pinned:'',summary:'',link:'',version})
const item=old||model(index)
const change=patch=>set({channelEdits:{...data,[index]:{...item,...(!("checked" in patch||"locked" in patch)?{checked:false}:{}),...patch}},...(Object.keys(patch).some(k=>k!=='locked')?{relExported:false}:{})})
const input=(k,t,multi=false)=>{const El=multi?'textarea':'input';return <label>{t}<El value={item[k]} readOnly={locked} onChange={e=>change({[k]:e.target.value})}/></label>}
const needs=i=>{let x=data[i]||model(i),ratios=available(i);return x.version!==version?'版本待复核':!x.title.trim()||!x.body.trim()?'缺文案':i===4&&!x.summary.trim()?'待补摘要':!coversReady(i)?'待补封面比例':x.coverRatio&&!ratios.includes(x.coverRatio)?'待重选封面':!x.checked?'待核对封面与规则':'材料已核对'}
const pending=s.opinions.filter(o=>o.status==='待确认'),ready=s.finalized&&!s.wait&&!s.paused&&!pending.length&&channels.every((_,i)=>needs(i)==='材料已核对')
const matched=available(index),coverRatio=item.coverRatio?(matched.includes(item.coverRatio)?item.coverRatio:''):matched[0]||'',coverSnapshot=matched.includes(coverRatio)?s.delivery?.coverSizes?.[coverRatio]:null,video=s.videoRecord,videoCurrent=!!(video&&s.finalized&&video.version===version),records=(s.relRecords||[]).filter(x=>x.platform===index)
const registerVideo=path=>{if(video?.path===path&&video.version===version)return toast('该成片已登记');const channelEdits=Object.fromEntries(Object.entries(data).map(([k,v])=>[k,{...v,checked:false}]));set({videoHistory:video?[...(s.videoHistory||[]),video]:s.videoHistory||[],videoRecord:{path,version,source:'手动登记',at:'刚刚'},videoPath:path,channelEdits,relExported:false});toast('已登记模拟成片，请重新核对各平台材料')}
const assemble=()=>{if(!ready)return toast('请先核对五个平台');const snapshot={number:(s.relPackages||[]).length+1,version,at:'刚刚',channels:channels.map((name,i)=>({name,...(data[i]||model(i)),coverRatios:available(i),coverSnapshots:Object.fromEntries(available(i).map(r=>[r,{...s.delivery.coverSizes[r]}]))})),video:videoCurrent?{...video}:null};set({relPackages:[...(s.relPackages||[]),snapshot],relExported:true});toast('已模拟组装五平台资料，无实际写入')}
return <>{title('发布准备与成片登记',w+'　·　'+(s.finalized?'定稿 v'+version:'预览草案'),actions(b('返回验收',27),b('标题封面',25),b('复盘',30)))}
{!s.finalized&&<div className="notice">当前作品尚未定稿，保留上一版发布材料供参考；重新定稿后需逐平台复核。{b('去验收',27)}</div>}
{pending.length>0&&<div className="notice">有 {pending.length} 条意见待确认，暂不能组装发布包。{b('处理意见',()=>go(22,{opCur:s.opinions.indexOf(pending[0])}),'soft')}</div>}
{instructions.filter(o=>o.step===28&&(o.relPlat===undefined||o.relPlat===index)).map(o=><div key={o.id} className="callout"><strong>{channels[o.relPlat??index]} · 已确认要求　</strong>{o.clean}</div>)}
{tabs(channels,'relPlat')}
<div className="split"><div className="stack">{box(platform+' · 发布材料',<div className="stack">
{actions(tag(spec[index]),tag(needs(index),'gray'),b(locked?'解除手改锁':'锁手改',()=>change({locked:!locked}),'bare','LockKeyhole'))}
{item.version!==version&&<div className="notice">这是上版手改内容。{actions(b('保留手改',()=>change({version,checked:false})),b('使用新版',()=>confirm('使用新版','将替换本平台文字。',()=>change(model(index))),'',null,locked))}</div>}
{input('title','标题')}{index===4&&input('summary','文章摘要')}{input('body',index===4?'正文':'正文 / 简介',true)}
{input('tags','标签 / 话题')}{index!==4&&input('pinned','置顶评论候选')}{input('link','相关链接')}
{s.finalized&&<div className="callout"><strong>本平台封面 · {coversReady(index)?'请选择并核对':'待补对应比例'}</strong>{matched.length>0&&<><label>封面比例<select aria-label="本平台封面比例" value={coverRatio} disabled={locked} onChange={e=>change({coverRatio:e.target.value})}>{!coverRatio&&<option value="">请选择</option>}{matched.map(r=><option key={r}>{r}</option>)}</select></label>{coverSnapshot&&b('查看定稿封面',()=>info('定稿封面 · '+coverRatio,<div className="phoneProof">{coverArt(coverSnapshot)}</div>),'bare','Eye')}</>}{!coversReady(index)&&<small>当前定稿缺少 {index===3?ratioGroups[index].filter(r=>!matched.includes(r)).join('、'):spec[index]} 封面，返回封面画布补齐后重新定稿。</small>}{b('返回标题封面',25,'bare','SquarePen')}</div>}
<small>封面映射为演示提示。请按对应渠道核对尺寸、标题与正文。</small>
{b(item.checked?'取消核对':'已核对本平台材料',()=>change({checked:!item.checked,coverRatio}),'soft','Check',!s.finalized||item.version!==version||!coversReady(index)||!coverSnapshot||!item.title.trim()||!item.body.trim()||index===4&&!item.summary.trim())}
</div>)}</div><div className="stack">
{box('五平台总览',channels.map((x,i)=>row(x,s.finalized?needs(i):'待定稿',b('查看',()=>set({relPlat:i}),index===i?'soft':''),'FileText')))}
{box('发布包',<div className="stack">{main('生成发布包',assemble,'Folder',!ready)}
<p>{s.relExported?(pending.length?'已有模拟发布包，待确认意见尚未计入':'模拟发布包已就绪'):'各渠道核对后才可组装'} · {videoCurrent?'已登记成片':'待成片'}</p>
{video&&<small>{videoCurrent?'当前定稿':'旧定稿 v'+video.version+'，需重新关联'} · {video.path} · {video.source}</small>}
{(s.videoHistory||[]).map((v,i)=><small key={i}>历史成片 · 定稿 v{v.version} · {v.path} · {v.source}</small>)}
{actions(b('登记本机成片',()=>ask('登记成片','模拟文件名或路径',registerVideo),'','Folder',!s.finalized),b('交剪辑与回执',29,'bare','Scissors'))}
{b('登记本平台发布链接',()=>ask('人工登记 · '+platform,'模拟链接，记录到定稿 v'+version,v=>set({relRecords:[...(s.relRecords||[]),{platform:index,url:v,version,at:'刚刚',videoPath:videoCurrent?video.path:''}]})),'bare',null,!s.finalized)}
{records.map((r,i)=><div key={i} className="callout">{platform} · 定稿 v{r.version} · {r.at}{'\n'}{r.url}{r.videoPath?'\n成片 · '+r.videoPath:''}</div>)}
{s['relRecord'+index]&&<small>旧演示记录 · {s['relRecord'+index]}</small>}<small>登记只记录本人填写的示例信息，预览不会代发。</small></div>)}
{box('发布包快照',s.relPackages?.length?<div className="stack">{[...s.relPackages].reverse().map(pkg=><div key={pkg.number}>{row('发布包 '+pkg.number,'定稿 v'+pkg.version+' · '+(pkg.video?'已登记成片':'待成片'),b('查看',()=>info('发布包 '+pkg.number,<div className="stack">{pkg.channels.map(c=><details key={c.name}><summary>{c.name} · 封面 {(c.coverRatios||[c.coverRatio]).filter(Boolean).join(' / ')||'未选择'}</summary><p>标题 · {c.title}</p><p style={{whiteSpace:'pre-wrap'}}>正文 · {c.body}</p>{c.summary&&<p>摘要 · {c.summary}</p>}{c.tags&&<p>标签 · {c.tags}</p>}{c.pinned&&<p>置顶评论 · {c.pinned}</p>}</details>)}<small>{pkg.video?'成片 · '+pkg.video.path:'组装时尚未登记成片'}</small></div>),'bare','Eye'),'Folder')}</div>)}</div>:<small>尚未组装发布包。</small>)}</div></div></>
