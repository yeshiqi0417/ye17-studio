const cands=[{t:'不露脸，怎么让人记住你的 IP？',angle:'反常识切入',aud:'刚开始做个人 IP 的创作者',q:'为什么有人不露脸也记得住？',promise:'三招让角色先被记住',open:'先给结果：不露脸也能被记住',point:'先立记忆点，再定配色，最后才是风格',ev:'素材库 · 3 条 · 00:02 / 00:08 / 00:21',gap:'缺本人角色案例',risk:'与第 2 条角度接近'},{t:'一张草图怎么变成立体角色',angle:'过程拆解',aud:'想做个人 IP 的插画新手',q:'草图到立体角色中间缺了哪几步？',promise:'把起稿过程拆成可复用的三步',open:'先看成品，再倒回草图',point:'先定轮廓，再补结构，最后才上色',ev:'素材库 · 2 条 · 00:13 / 00:29',gap:'缺起稿录屏',risk:'容易变成软件教程'},{t:'三分钟做一张角色配色表',angle:'工具清单',aud:'要固定角色形象的内容创作者',q:'配色总是每次不一样怎么办？',promise:'一张表锁住角色主色与辅助色',open:'直接给表，再讲怎么用',point:'主色不超两个，辅助色只做强调',ev:'素材库 · 2 条 · 00:08 / 00:21',gap:'缺色值来源',risk:'信息密度偏高'}]
const ci=s.topicCur||0,refs=s.basket,lead=s.angle||refs[0]?.t||'',aud=s.audience??'刚开始做个人 IP 的创作者'
const items=refs.length?['对比实验','过程拆解','避坑清单'].map((angle,i)=>({angle,aud,t:[lead+'，前后差别在哪？','我是怎么做的：'+lead,lead+'，先避开这三个误区'][i],open:['你会先选哪种做法？','先看完成后的效果。','最容易忽略的地方是什么？'][i],point:refs.map(x=>x.t).join(' / '),ev:refs.map(x=>x.ev).join(' · '),gap:'需要本人案例或操作画面',risk:'只借鉴方法，不照搬对方原话'})):cands
const c=items[ci],t=(s.topicTitle??c.t).trim(),snap={t,refs,angle:s.angle,audience:s.audience||c.aud,note:s.topicAdd||'',status:'待考虑'}
function choose(i){const saved={...s.tempChoices,[ci]:{topicTitle:t,topicAdd:s.topicAdd,topicLock:s.topicLock}}
 set({tempChoices:saved,topicCur:i,topicTitle:undefined,topicLock:false,topicAdd:'',...saved[i]})}
const start=x=>x.t?go(5,{start:0,goal:x.t,basket:x.refs,angle:x.angle,audience:x.audience,topicAdd:x.note,forWork:true}):toast('请填写选题标题')
return <>{title('选题台与选题池',refs.length?'已带入 '+refs.length+' 条素材 · 模拟生成':'示例方向 · 也可以直接改成自己的标题',b('调整素材组合',14,'','Boxes'))}
<div className="split"><div className="stack">{box('当前候选',<div className="stack">{actions(tag(c.angle),tag(s.audience||c.aud,'gray'))}
<label>标题<input value={s.topicTitle??c.t} readOnly={!!s.topicLock} onChange={e=>set({topicTitle:e.target.value})}/></label>
<div className="callout"><strong>开场</strong>　{c.open}<br/><strong>核心观点</strong>　{c.point}<br/><strong>证据</strong>　{c.ev}<br/><strong>缺口</strong>　{c.gap}<br/><strong>边界</strong>　{c.risk}</div>
{field('topicAdd','本人补充','',true,'要保留的原话、计划的画面或你自己的观点')}
{actions(main('确认进入创作',()=>start(snap),'ArrowRight',!t),b(s.topicLock?'解除锁定':'锁定标题',()=>set({topicLock:!s.topicLock}),'','LockKeyhole',!t),b('存入池',()=>{set({topics:[snap,...s.topics.filter(x=>x.t!==t)]});toast('已保存当前选题与引用')},'bare','Bookmark',!t))}</div>)}
{box('已存选题池',s.topics.length?s.topics.map(x=>row(x.t,x.status,b('打开',()=>start(x)))):empty('尚未保存选题'))}</div>
<div className="stack">{box('候选角度',items.map((x,i)=>row(i===ci?t:s.tempChoices?.[i]?.topicTitle||x.t,x.angle,b(i===ci?'已选':'查看',()=>choose(i),i===ci?'soft':''),'Lightbulb')))}
{box('参考来源',refs.length?refs.map(x=>row(x.t,x.ev,x.src>=0&&b('证据',()=>go(13,{src:x.src,sec:x.time}),'bare'))):b('回素材库',14))}</div></div></>
