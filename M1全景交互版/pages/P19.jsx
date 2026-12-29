const tab=s.assetTab??0,idx=s.binder??0,history=list('ruleHistory'),current=s.empty?list('nextRules'):rules
const labels=['真实资料','目标风格','实际采用','本次生效']
const profile=s.rules.filter(r=>tab===1?r.scope==='想尝试':r.scope!=='想尝试')
const shown=tab===3?current:tab===0?list('personalFacts'):profile
const edit=(r,patch)=>set({rules:s.rules.map(x=>x.id===r.id?{...x,...patch}:x),ruleHistory:[{rules:s.rules,changes:[r.text]},...history]})
const attach=()=>{const next=uniq([...current.filter(r=>r.scope==='仅本次'),...s.rules.filter(r=>ruleApplies(r,s.workKind||'摄影教程'))]);set({activeRules:next,assetTab:3});toast('本次试写采用 '+next.length+' 条，原稿未修改')}
return <>{title('个人资产与我的创作画像','分开保存本人的事实、想试的做法与已采用的风格。',actions(b('去风格拆解选方法',17,'','Palette'),main(s.empty?'新建作品':'用画像试写',()=>{if(!s.empty)attach();go(s.empty?5:23,{fromProfile:true})},'SquarePen')))}
{tabs(labels,'assetTab')}
<div className="split"><div className="stack">{box(tab===3?(s.empty?'下一条作品':w):tab===0?assets[idx]:labels[tab],<>
{tab===3&&<div className="callout">本次使用的是独立副本。更新长期规则不会直接覆盖当前作品。{!s.empty&&b('重新匹配场景',attach,'bare','RefreshCw')}</div>}
{tab===0&&b('添加本人资料',()=>ask('添加本人资料','原话 · 仅在本次演示中保留',text=>set({personalFacts:[...list('personalFacts'),{text,b:assets[idx]}]})),'soft','Plus')}
{!shown.length&&empty('这里还没有记录',b('查看参考方法',17))}
{shown.filter(r=>tab!==0||r.b===assets[idx]).map(r=>tab===0?row(r.text,'本人讲述 · 仅内部'):box(null,<div className="stack">
{actions(tag(r.b),tag(r.scope==='指定场景'?r.scene:r.scope,'gray'),tag(r.on?'已启用':tab===1?'未启用':'已停用',r.on?'':'amber'))}
<h3>{r.text}</h3><p>排除 · {r.avoid}</p><small>调用环节 · {['文案与口播','封面与镜头','镜头与动效','文案与结构','镜头编排'][r.idx]||'待指定'}</small>
{row(names[r.src],r.ev+' · '+r.dim,b('看证据',()=>go(17,{src:r.src,sec:r.time,dim:r.idx,play:false}),'bare','Eye'),4+r.src)}
{tab===3?actions(b('修改本次规则',()=>ask('修改本次规则','仅改变当前副本，不改长期画像',text=>set({[s.empty?'nextRules':'activeRules']:current.map(x=>x.id===r.id?{...x,text}:x)}),r.text),'soft','SquarePen'),b('从本次移除',()=>set({[s.empty?'nextRules':'activeRules']:current.filter(x=>x.id!==r.id)}),'bare')):<>
<div className="two"><label>生效范围<select aria-label={'生效范围 · '+r.text} value={r.scope} onChange={e=>edit(r,{scope:e.target.value,...(e.target.value==='想尝试'?{on:false}:{})})}>{['想尝试','指定场景','全部作品'].map(v=><option key={v}>{v}</option>)}</select></label><label>写入分册<select aria-label={'写入分册 · '+r.text} value={r.b} onChange={e=>edit(r,{b:e.target.value})}>{assets.slice(3,9).map(v=><option key={v}>{v}</option>)}</select></label></div>
{r.scope==='指定场景'&&<label>适用场景<select aria-label={'适用场景 · '+r.text} value={r.scene} onChange={e=>edit(r,{scene:e.target.value})}>{['摄影教程','AI 教程','个人故事','产品演示'].map(v=><option key={v}>{v}</option>)}</select></label>}
{actions(tab===1?b('采用到新作品',()=>{edit(r,{scope:'全部作品',on:true});set({assetTab:2})},'soft'):b(r.on?'停用':'启用',()=>edit(r,{on:!r.on})),b('纠正',()=>ask('纠正规则','更新后保留旧版',text=>edit(r,{text}),r.text)),b('修改排除条件',()=>ask('修改排除条件','更新后保留旧版',avoid=>edit(r,{avoid}),r.avoid)),b('退回候选',()=>edit(r,{on:false,scope:'想尝试'}),'bare'))}<small>画像修改影响之后新建的作品，已有作品保留自己的副本。</small></>}
</div>))}</>)}
{box('修订记录 · '+history.length,<>{history.map((h,i)=>row('第 '+(history.length-i)+' 次调整',h.changes.join('、'),b('回看',()=>info('变更前',h.rules.map(r=>r.text).join('\n')||'未启用规则'))))}{history.length>0&&b('撤销本次变更',()=>confirm('恢复上一版','当前作品的试用副本不变。',()=>set({rules:history[0].rules,ruleHistory:[{rules:s.rules,changes:['恢复到上一个版本']},...history]})),'','History')}</>)}</div>
{box('十个分册',assets.map((t,i)=>row(t,labels[tab]+' · '+shown.filter(r=>r.b===t).length+' 条',b(idx===i?'查看':'打开',()=>{set({binder:i});if(tab!==0)info(t,shown.filter(r=>r.b===t).map(r=>r.text).join('\n')||'本分册暂无记录')},idx===i?'soft':''),'BookOpen')))}</div></>
