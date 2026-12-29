const records=s.relRecords||[],entries=s.retroEntries||[],delivery=s.delivery
return <>{title('作品复盘与反馈','查看本作品的人工发布记录与复盘，数据未连接时保持空白。',actions(b('返回作品',20,'','ChevronLeft'),b('发布准备',28,'bare','Send'),b('我的画像',19,'bare','UserRound')))}
{instructions.filter(o=>o.step===30).map(o=><div key={o.id} className="callout"><strong>复盘要求　</strong>{o.clean}</div>)}
<div className="split"><div className="stack">
{box('发布记录',records.length?records.map((r,i)=><div key={i}>{row(channels[r.platform],r.url+' · 定稿 v'+r.version+' · '+r.at+(r.videoPath?' · '+r.videoPath:''),tag('人工登记'),'Send')}</div>):empty('本作品暂无人工发布记录',b('去登记',28)))}
{box('平台表现',<div className="stack"><p>尚未连接平台数据，暂不显示播放或互动指标。</p>{b('查看数据页面',40,'bare','ChartSpline')}</div>)}
{box('定稿对照',delivery?<div className="stack">{row('标题',delivery.title,null,'Newspaper')}{row('内容稿',delivery.text.slice(0,100),null,'FileText')}{row('封面',delivery.coverApplied?.ratio||'未记录',null,'Image')}<small>展示定稿 v{delivery.version} 的快照；旧版本可在验收页查看。</small>{b('查看版本',27,'bare','History')}</div>:<small>尚无定稿。</small>)}</div>
<div className="stack">{box('我的复盘',<div className="stack">{field('retro','本人反馈','',true,'哪一句最像自己？哪里需要调整？')}{main('保存复盘',()=>{const text=(s.retro||'').trim();if(!text)return toast('先写一句复盘');set({retroEntries:[...entries,{text,version:delivery?.version||null,at:'刚刚'}],retro:''});toast('已保存到本次演示')},'Check')}{entries.length?entries.map((e,i)=><div key={i} className="callout"><small>{e.at} · {e.version?'定稿 v'+e.version:'未关联定稿'}</small>{e.text}</div>):<small>尚无本人复盘。</small>}</div>)}
{box('边界',<small>链接和反馈均为本次演示中的人工登记。此页不会同步平台数据或自动改写个人画像。</small>)}</div></div></>
