const voice=(s.voice??s.script??'').split('\n').filter(Boolean)
const visuals=rules.filter(x=>[1,2,4].includes(x.idx)),edited=s.shots||{}
let ms=0;const timing=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')
const rows=voice.map((line,i)=>{
 const id='S'+String(i+1).padStart(2,'0'),r=edited[id]||{},len=r.len||Math.max(1,Math.ceil(line.length/4.2)),t=timing(ms)+' – '+timing(ms+=len)
 return {id,line,t,len,pic:r.pic||['主体全景','操作细节','结果对照'][i%3],file:r.file,locked:r.locked,stale:!!r.file&&(r.line!==line||r.needsReview)}
})
const patch=(r,v)=>set({shots:{...edited,[r.id]:{...edited[r.id],...v,...('file' in v?{line:r.line,needsReview:false}:{})}},revFixed:false})
const missing=rows.filter(r=>r.stale||!r.file)
return <>{title('镜头编排与一次补拍',rows.length+' 镜 · 预计 '+ms+' 秒 · 时长按当前口播估算',actions(b('回口播',24),main('去验收',27,'ClipboardCheck')))}
{instructions.filter(x=>x.step===26).map(o=><div className="callout">{o.clean}</div>)}
{visuals.length>0&&box('本次镜头与动效规则',visuals.map(r=>row(r.text,r.ev+' · 排除 '+r.avoid,b('证据',()=>go(17,{dim:r.idx,src:r.src,sec:r.time})),'Palette')))}
{box('镜头表',<><small className="tblScrollHint">左右滑动查看完整表格</small><div className="tblwrap"><table className="tbl tblWide"><thead><tr><th>时间段</th><th>对应口播</th><th>画面展示</th><th>音效</th></tr></thead><tbody>{rows.map((r,i)=><tr key={r.id}><td>{r.id}<br/>{r.t}</td><td>{r.line}</td><td>{r.pic}<small>{r.file||'待拍'}{r.stale?' · 口播已改，请复核':''}</small>{visuals.filter(x=>x.idx!==2||i===0).map(x=><small>{x.text}</small>)}</td><td>原声</td></tr>)}</tbody></table></div></>)}
<div className="two">{box('逐镜操作',rows.map(r=>row(r.id+' · '+r.pic,r.len+' 秒',actions(b('改画面',()=>ask('修改画面','说明',v=>patch(r,{pic:v}),r.pic),'',null,r.locked),b('改时长',()=>ask('修改时长','秒数',v=>+v>0&&Number.isInteger(+v)?patch(r,{len:+v}):toast('请输入正整数'),String(r.len)),'',null,r.locked),b(r.locked?'解锁':'锁定',()=>patch(r,{locked:!r.locked}))),null)))}
{box('补拍与核对 · '+missing.length,missing.length?missing.map(r=>row(r.id+' · '+r.pic,r.line,b(r.stale?'复核':'导入回填',()=>ask('绑定本人素材','文件名 · 模拟',file=>patch(r,{file}),r.file||r.id+'.mp4')),'Camera')):<p>当前镜头已经全部关联。</p>)}</div></>
