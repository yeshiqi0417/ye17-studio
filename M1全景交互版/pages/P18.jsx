const items=s.learn
if(!items.length)return <>{title('提炼成我的')}{empty('先选择你喜欢的表达、风格或动效。',main('去风格拆解',17))}</>
const setRule=(id,patch)=>set({learn:items.map(x=>x.id===id?{...x,...patch}:x),trialKey:null})
const chosen=items.filter(x=>!x.skip), active=chosen.filter(x=>list('trialIds').includes(x.id))
const trial=rows=>set({trialIds:rows.map(x=>x.id),trialKey:Date.now()})
const line=s.tryLine??s.script?.split('\n')[0]??'今天分享一个让人记住角色的小技巧。'
const options=(label,opts,val,fn)=><label>{label}<select value={val} onChange={e=>fn(e.target.value)}>{opts.map(v=><option key={v}>{v}</option>)}</select></label>
function save(){
 if(!chosen.length||chosen.some(x=>!x.text.trim()))return toast('请为选中的方法补全规则')
 const once=chosen.filter(x=>x.scope==='仅本次'),permanent=chosen.filter(x=>x.scope!=='仅本次')
 const persist=()=>{
 const newRules=uniq([...s.rules,...permanent.map(x=>({...x,on:x.scope!=='想尝试'}))])
 const snapshot={rules:s.rules,changes:permanent.map(x=>x.text)}
 go(19,{rules:newRules,ruleHistory:permanent.length?[snapshot,...list('ruleHistory')]:list('ruleHistory'),...(s.empty?{nextRules:uniq([...list('nextRules'),...once])}:{activeRules:uniq([...rules,...once])}),assetTab:once.length?3:chosen[0].scope==='想尝试'?1:2,binder:assets.indexOf(chosen[0].b),learn:[],trialKey:null,trialIds:[]})
 toast('本次 '+once.length+' 条 · 存入分册 '+permanent.length+' 条')
 }
 confirm('确认所选规则',chosen.map(x=>x.b+' · '+x.scope+(x.scope==='指定场景'?' / '+x.scene:'')+'\n'+x.text+(s.rules.some(r=>r.id===x.id)&&x.scope!=='仅本次'?'（更新已有规则）':'')).join('\n\n')+'\n\n仅本次 → '+(s.empty?'下一个新作品':w)+'。长期设置从新作品开始生效。',persist,'确认写入')
}
return <>{title('提炼成我的','先在同一段内容上试一试，再逐项决定用在哪里。',actions(b('返回重选',17),main('确认所选规则',save,'Check',!chosen.length)))}
<div className="two"><div className="stack">
{box('对照试用',<div className="stack">{field('tryLine','原版 · 可编辑',line,true)}
{main('组合试用',()=>trial(chosen),'Play',!chosen.length)}
{s.trialKey?<div key={s.trialKey} className="stack">
<div className="callout"><strong>试用版 · 模拟效果</strong><br/>{active.some(r=>r.idx===0)?'你有没有注意到这个细节？ ':''}{active.some(r=>r.idx===3)?'先看结果，再拆步骤。 ':''}{line}</div>
{active.some(r=>[1,2,4].includes(r.idx))&&<div style={{position:'relative',background:active.some(r=>r.idx===1)?'#e4e9de':'#fff3dc',borderRadius:14,padding:16,overflow:'hidden'}}><style>{'@keyframes trace17{from{stroke-dashoffset:500}to{stroke-dashoffset:0}}'}</style>{s.clean?<div style={{height:185,display:'grid',placeItems:'center',color:'#60756a'}}>当前工作区的视觉试用区域</div>:<img alt="风格示意" style={{height:185,margin:'auto',objectFit:'contain'}} src={img(3)}/>}<div style={{margin:'auto',position:'relative',width:160,textAlign:'center',fontSize:18,fontWeight:700}}>{s.clean?'关键词':'关键词 · 17'}{active.some(r=>r.idx===2)&&<svg viewBox="0 0 160 42" style={{position:'absolute',inset:'-6px 0'}}><rect x="3" y="3" width="154" height="36" rx="9" stroke="#e78721" fill="none" strokeWidth="3" strokeDasharray="500" style={{animation:'trace17 1.1s ease-out'}}/></svg>}</div></div>}
{active.map(r=>row(r.text,r.dim+' · '+['问句开场','低饱和底色','首次出现描边','结果前置','全景 → 特写'][r.idx],null,'Check'))}<small>示意按维度套用固定模板，自定义描述作为创作要求保留。</small></div>:<p>试用不会改变当前作品。修改规则后请重新预览。</p>}</div>)}
</div><div className="stack">{items.map(x=>box(x.dim,<div className="stack">
{row(names[x.src],x.ev+' · '+authors[x.src],b('回看证据',()=>go(17,{src:x.src,dim:x.idx,sec:x.time,play:false})),4+x.src)}{x.like&&<small>我想学 · {x.like}</small>}<small>调用环节 · {['文案与口播','封面与镜头','镜头与动效','文案与结构','镜头编排'][x.idx]}</small>
<label>我的规则<textarea value={x.text} onChange={e=>setRule(x.id,{text:e.target.value})}/></label>
<label>排除与例外<input value={x.avoid} onChange={e=>setRule(x.id,{avoid:e.target.value})}/></label>
<div className="two">{options('生效范围',['想尝试','仅本次','指定场景','全部作品'],x.scope,v=>setRule(x.id,{scope:v}))}{options('写入分册',assets.slice(3,9),x.b,v=>setRule(x.id,{b:v}))}</div>
{x.scope==='指定场景'&&options('适用场景',['摄影教程','AI 教程','个人故事','产品演示'],x.scene,v=>setRule(x.id,{scene:v}))}
{actions(b('单项试用',()=>trial([x]),'soft','Play',x.skip),b(x.skip?'恢复':'忽略',()=>setRule(x.id,{skip:!x.skip}),'bare'))}
</div>,tag(x.skip?'已忽略':x.scope,x.skip?'gray':'')))}</div></div></>
