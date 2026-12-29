return <RealMaterials go={go} />
const base=[{t:'开头先给结果，再回到起点',k:'结构',src:0,use:3,ev:'00:02'},{t:'用低饱和底色托住主角',k:'视频风格',src:0,use:2,ev:'00:08'},{t:'先展示问题，再给三步方法',k:'结构',src:1,use:5,ev:'00:21'},{t:'观众常问：角色会不会显得假？',k:'观众问题',src:2,use:1,ev:'00:29'},{t:'我的观点：先立角色，再谈风格',k:'个人观点',src:-1,use:0,ev:'本人陈述'}]
const all=uniq([...s.materials.map((m,i)=>({...m,k:m.type||m.k,id:m.id||'manual-'+m.t+'-'+m.src,ev:m.ev||'手动记录'})),...(s.clean?[]:base.map((x,i)=>({...x,id:['0:0','0:1','1:3','sample3','sample4'][i],time:Number(x.ev.slice(-2))||0})))]).map(x=>({...x,note:s['note:'+x.id]??x.note}))
const filter=s.matType||'全部',items=all.filter(x=>(filter==='全部'||x.k===filter)&&(x.t+x.k+(authors[x.src]||'本人')+(x.note||'')).includes(s.matQ||''))
const chosen=x=>s.basket.some(y=>y.id===x.id)
const remove=x=>set({basket:s.basket.filter(y=>y.id!==x.id)})
return <>{title('素材库与多选组合','勾选参考方法与本人素材，组合成新的创作角度。',actions(b('返回拆解',13),main('新建本人素材',()=>ask('新建本人素材','写下一条想法或经历',t=>set({materials:[{t,id:'personal-'+Date.now(),type:'个人观点',src:-1},...s.materials],matQ:'',matType:'全部'})),'Plus')))}
<div className="split"><div className="stack">{box(null,<>{actions(field('matQ','','',false,'搜索内容、作者或备注'),select('matType',['全部','开场钩子','结构','观众问题','表达','视频风格','个人观点','镜头','动效']))}<small>共 {all.length} 条 · 显示 {items.length} 条</small></>)}
{items.map(x=>box(null,<div className="stack"><header>{actions(tag(x.k),has('lastAdded',x.id)&&tag('刚刚入库','amber'))}{b(chosen(x)?'移出组合':'加入组合',()=>chosen(x)?remove(x):set({basket:[...s.basket,x]}),chosen(x)?'soft':'','Plus')}</header>
<h3>{x.t}</h3>{s['note:'+x.id]||x.note}<small>{x.src>=0?authors[x.src]+' · '+names[x.src]+' · 仅作参考':'本人素材'}　{ x.ev }</small>
{actions(x.src>=0&&b('回看证据',()=>go(13,{src:x.src,sec:x.time||0}),'bare','Play'),b('看引用',()=>info('引用作品',s.works.filter((_,i)=>(i===s.work?s:s.docs[s.workIds[i]])?.context?.refs?.some(r=>r.id===x.id)).join('\n')||'还没有作品引用')) ,b('编辑备注',()=>ask('编辑备注','备注',note=>set({['note:'+x.id]:note}),s['note:'+x.id]||x.note),'bare'))}</div>,null,chosen(x)?'selected':''))}
{!items.length&&empty('没有匹配的素材',b('清空条件',()=>set({matType:'全部',matQ:''})))}</div>
<div className="stack">{box('组合篮 · '+s.basket.length+' 条',<div className="stack">{s.basket.length?s.basket.map(x=>row(x.t,x.k,ic('X',()=>remove(x),'移出'),null)):empty('从左侧加入素材')}
{field('audience','给谁看','刚开始做个人 IP 的创作者')}{field('angle','我的角度','',true,'这次你想怎么讲？')}
{s.forWork&&main('带回新建作品',()=>go(5,{basket:s.basket.map(y=>all.find(x=>x.id===y.id)||y)}),'Paperclip',!s.basket.length)}
{main('生成选题',()=>go(15,{basket:s.basket.map(y=>all.find(x=>x.id===y.id)||y),topicCur:0,topicTitle:undefined,topicLock:false,topicAdd:'',tempChoices:{},forWork:false}),'Lightbulb',!s.basket.length)}
{actions(b('清空',()=>set({basket:[]}),'bare'),b('去选题台',()=>go(15,{basket:s.basket.map(y=>all.find(x=>x.id===y.id)||y)}),'bare'))}</div>)}</div></div></>
