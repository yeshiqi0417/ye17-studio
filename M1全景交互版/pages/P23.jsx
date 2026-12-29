const text=s.script??'',lens=text.replace(/\s/g,'').length
const parts=[...text.matchAll(/[^\n]+/g)].filter(x=>x[0].trim())
const [a,z]=s.scriptRange||[0,0],part=text.slice(a,z),active=parts.findLastIndex(m=>m.index<=a)
const focus=!!s.writing,collapsed=s.outlineClosed
const remember=()=>[...list('scriptHistory'),{step:23,text}]
const replace=v=>{
 if(s.locks.some(x=>!v.includes(x))||!moveLockedRanges(text,v,s.lockRanges||[]))return toast('改动包含锁定的原句，请先解锁')
 if(v!==text)set({script:v,scriptHistory:remember(),scriptRange:[0,0],savedAt:'刚刚'})
}
const selectRange=(start,end)=>{
 const el=document.querySelector('.manuscript')
 el.focus({preventScroll:true})
 el.setSelectionRange(start,end)
 const mirror=document.createElement('div'),style=getComputedStyle(el)
 Object.assign(mirror.style,{position:'absolute',visibility:'hidden',font:style.font,lineHeight:style.lineHeight,whiteSpace:'pre-wrap',overflowWrap:'anywhere',width:el.clientWidth+'px'})
 mirror.textContent=text.slice(0,start)+'\u200b'
 document.body.appendChild(mirror)
 el.scrollTop=Math.max(0,mirror.offsetHeight-70)
 mirror.remove()
 set({scriptRange:[start,end]})
}
const expressive=rules.filter(r=>[0,3].includes(r.idx))
const intro=expressive.some(r=>r.idx===0)?'你第一眼注意到的是什么？':'先看看最后的效果。'
const suggestion=<section className="proposal"><header><strong>AI 修改建议</strong>{tag('模拟','gray')}</header>
<small>{expressive.length?'开场模板示意 · 未根据自定义规则自动生成':'试试先展示结果，再讲做法'}</small>
{expressive.map(r=><small key={r.id}>本作规则 · {r.text}</small>)}
<p>{intro}</p>{b(text.startsWith(intro)?'已采用':expressive.length?'采用试写开场':'用作开场',()=>replace(intro+'\n\n'+text),'soft','Plus',text.startsWith(intro))}</section>
const history=list('scriptHistory').filter(x=>x.step===23)
const review=()=>info('审阅差异',<div className="stack"><strong>原稿</strong><p>{s.original}</p><strong>当前内容稿</strong><p>{text}</p>{history.map((x,i)=>row('候选 '+(i+1),x.text,b('恢复',()=>{close();replace(x.text)})))}</div>)
const selection=!!part.trim()
return <div className={'writing'+(focus?' immersive':'')+(collapsed?' folded':'')}>
<header className="studioHead">{!focus&&ic('ChevronLeft',20,'返回作品')}<h1>{w}</h1>
{actions(focus&&b('跟总管说',()=>go(21,{returnTo:23,chatMode:1}),'soft','MessageSquare'),b(focus?'退出专注':'专注写作',()=>set({writing:!focus}),'bare',focus?'X':'Maximize2'),!focus&&main('采用内容稿',()=>go(24,{stage:'口播',...(s.voice===undefined?{voice:text}:{})}),'Check',!lens||s.wait&&[23,24].includes(s.awaiting||23)))}</header>
<div className="studioGrid">
{!collapsed&&!focus&&<div className="chapter outline"><header><strong>段落目录</strong>{ic('PanelLeft',()=>set({outlineClosed:true}),'收起目录')}</header>
{parts.map((m,i)=><button key={i} className={i===active?'soft':'bare'} onClick={()=>selectRange(m.index,m.index+m[0].length)}><em>{String(i+1).padStart(2,'0')}</em><span>{m[0]}</span></button>)}
{!parts.length&&<small>换行后自动分段</small>}</div>}
<section className="desk paper">
<header>{actions(collapsed&&!focus&&ic('PanelLeft',()=>set({outlineClosed:false}),'展开目录'),<strong>内容稿</strong>,tag(lens+' 字 · 约 '+Math.ceil(lens/4.2)+' 秒','gray'))}
{actions(b('审阅差异',review,'bare','History'),b('另存候选',()=>{set({scriptHistory:remember(),versions:[...s.versions,'内容稿 · '+lens+' 字']});toast('已保存本次候选')},'bare','Copy'))}</header>
<div className={'textTools actions'+(selection?' selecting':'')} onMouseDown={e=>e.preventDefault()}>
{b('重写选区',()=>ask('重写选区','只替换选中的文字',v=>replace(text.slice(0,a)+v+text.slice(z)),part),'bare','SquarePen',!selection)}
{b('锁定原句',()=>set({locks:[...s.locks,part],lockRanges:[...(s.lockRanges||[]),{text:part,start:a,end:z}]}),'bare','LockKeyhole',!selection||s.locks.includes(part))}
{b('补充意见',()=>ask('给选区补充意见','选中「'+part+'」',v=>{addOpinion(v,23,{scope:'选区',quote:part,offset:a});set({writing:false});toast('意见已送达，请在总管栏查看变更预览')},'','发送'),'bare','MessageSquare',!selection)}
{selection&&<small>已选 {part.length} 字</small>}
</div>
{instructions.filter(o=>o.step===23).map(o=><div key={o.id} className="notice">已确认要求 · {o.clean}</div>)}
<div className="draft"><textarea className="manuscript" aria-label="内容稿正文" placeholder="从第一句话开始…" value={text} onChange={e=>editScript(e.target.value)} onSelect={e=>{const {selectionStart:start,selectionEnd:end}=e.target;if(a!==start||z!==end)set({scriptRange:[start,end]})}}/></div>
{s.locks.map(x=><div key={x} className="locked">{I('LockKeyhole',14)}<span className="grow">{x} {s.lockRanges?.find(r=>r.text===x)&&<small>· 位置 {s.lockRanges.find(r=>r.text===x).start+1}</small>}</span>{b('解锁',()=>confirm('解除锁定',x,()=>toggle('locks',x)),'bare')}</div>)}
<header><small>{s.savedAt?'刚刚修改':'选中文字可改写或锁定'}　·　仅保留至刷新</small>{!focus&&actions(b('标题与封面',25,'bare'),b('查看口播',24,'bare'))}</header>
</section>
{!focus&&assistantPanel(suggestion)}</div></div>
