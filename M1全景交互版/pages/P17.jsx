const src=s.src??0,learn=list('learn'),dims=[{k:'表达方式',e:'00:02',see:'每段用一个短问题起头，句长 12–18 字',guess:'让观众觉得被点名，愿意继续听',use:'每段开头用一个短问题',avoid:'严肃教程或声明里别连续用',m:'先用一个短问题引出细节'},{k:'视频风格',e:'00:08',see:'低饱和底色 + 单主体，字幕始终最亮',guess:'把注意力锁在角色和一句话上',use:'背景降饱和，主体留亮',avoid:'高对比产品评测别用',m:'用低饱和底色托住主角'},{k:'动效设计',e:'00:13',see:'关键词首次出现时描边一次，后续不再动',guess:'强调记忆点，不抢内容',use:'只给关键词描边一次',avoid:'信息密集画面别加',m:'关键词出现时描边一次'},{k:'叙事结构',e:'00:21',see:'先给结果，再回到起点，最后收成三步',guess:'前 3 秒留住人，降低理解成本',use:'先展示结果，再回到起点',avoid:'故事型内容别硬套',m:'先展示结果，再回到起点'},{k:'镜头节奏',e:'00:29',see:'每 6–8 秒一次画面变化，无复杂运镜',guess:'维持注意但不制造眩晕',use:'平均 6 秒切一次，变化只做一处',avoid:'访谈长镜头别硬切',m:'全景交代关系，特写强调变化'}];
const i=s.dim??0,d=dims[i],id=src+'-'+i,on=learn.some(r=>r.id===id)
const likeKey='likeIt'+id,avoidKey='avoidIt'+id
const editInput=(key,value)=>set({[key]:value,...(on?{learn:learn.map(r=>r.id===id?{...r,[key===likeKey?'like':'avoid']:key===avoidKey?(value||d.avoid):value,...(key===likeKey&&(r.text===r.like||(!r.like&&r.text===d.m))?{text:value.trim()||d.m}:{})}:r),trialKey:null}: {})})
function choose(){
const r={id,src,dim:d.k,idx:i,ev:d.e,time:+d.e.slice(-2),text:(s[likeKey]||'').trim()||d.m,b:['表达画像','审美画像','动效与镜头','创作方法','视频制作模板'][i],avoid:s[avoidKey]||d.avoid,like:s[likeKey]||'',scope:'想尝试',scene:s.workKind||'摄影教程',on:true}
set({learn:on?learn.filter(x=>x.id!==id):[...learn,r],trialIds:[],trialKey:null})
}
return <>{title('风格深度拆解','逐段挑选值得学习的做法，切换参考不会清空已选项。',actions(b('返回内容拆解',13),b('回采集夹',11)))}
<div className="notice">以下观察和时间码为统一模拟示例，切换来源不会实际分析视频。</div>
<div className="two"><div className="stack">{box('参考作品',<div className="stack">{selectSource()}{player()}{actions(...evidence.map((t,j)=>b(t,()=>set({dim:j,sec:+t.slice(-2)}),j===i?'soft':'')))}<small>模拟时间轴 · {authors[src]} · 当前定位 00:{String(s.sec||0).padStart(2,'0')}</small></div>)}</div>
<div className="stack">{box('五个维度',<div className="stack">
{tabs(types,'dim',j=>set({sec:+dims[j].e.slice(-2)}))}
<header><h2>{d.k}</h2>{b('定位 '+d.e,()=>set({sec:+d.e.slice(-2),play:false}),'soft','Play')}</header>
<div className="callout"><strong>观察</strong>　{d.see}<br/><strong>推测</strong>　{d.guess}<br/><strong>值得借鉴</strong>　{d.use}<br/><strong>适用边界</strong>　{d.avoid}</div>
<label>我想学<input value={s[likeKey]||''} placeholder={d.m} onChange={e=>editInput(likeKey,e.target.value)}/></label><label>我不想学<input value={s[avoidKey]||''} placeholder={d.avoid} onChange={e=>editInput(avoidKey,e.target.value)}/></label>
{b(on?'已选 · 移除':'我想学这个',choose,on?'soft':'main',on?'Check':'Plus')}
</div>)}
{box('已选 '+learn.length+' 项 · '+new Set(learn.map(x=>x.src)).size+' 条作品',<>{learn.map(x=>row(x.dim+' · '+x.text,names[x.src]+'　'+x.ev,actions(b('回看',()=>set({src:x.src,dim:x.idx,sec:x.time,play:false}),'bare'),ic('X',()=>set({learn:learn.filter(y=>y.id!==x.id)}),'移除')),4+x.src))}
{!learn.length&&<p>可以先从一条作品选表达，再从另一条选动效。</p>}
{actions(main('提炼成我的',()=>go(18,{play:false,trialKey:null}),'WandSparkles',!learn.length),b('清空',()=>set({learn:[]}),'bare',null,!learn.length))}</>)}</div></div></>
