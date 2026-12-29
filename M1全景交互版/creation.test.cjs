const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const dep=path.resolve(__dirname,'../M1界面预览/node_modules')
const es=require(path.join(dep,'esbuild'))
const read=p=>fs.readFileSync(path.join(__dirname,p),'utf8')
const pages=Array.from({length:44},(_,i)=>'views['+(i+1)+']=()=>{\n'+read('pages/P'+String(i+1).padStart(2,'0')+'.jsx')+'\n}').join('\n')
const src=read('shell.jsx').replace('/* VIEWS */',()=>pages)
 .replace(/import React,.*from 'react'/,"import React from 'react'")
 .replace(/createRoot\(document[\s\S]*/, 'module.exports=App')
const code=es.buildSync({stdin:{contents:src,loader:'jsx',resolveDir:__dirname},platform:'node',bundle:true,nodePaths:[dep],write:false,define:{'process.env.NODE_ENV':'"production"'}}).outputFiles[0].text
function fixture(){
 const slots=[],mod={},location={hash:'#P01'}
 let i=0
 function useState(init){const k=i++;if(!(k in slots))slots[k]=typeof init==='function'?init():init
 return [slots[k],v=>slots[k]=typeof v==='function'?v(slots[k]):v]}
 const ref=v=>useState(()=>({current:v}))[0]
 new Function('module','require','useState','useRef','useEffect','location','window','document','setTimeout',code)(mod,require,useState,ref,()=>{},location,{scrollTo(){}},{},()=>{})
 function render(n){if(n)slots[0]=n;i=0;return mod.exports()}
 const children=x=>Array.isArray(x)?x:[x?.props?.children]
 const walk=x=>x&&typeof x==='object'?[x,...children(x).flatMap(walk)]:[]
 const text=x=>typeof x==='string'||typeof x==='number'?String(x):x&&typeof x==='object'?children(x).map(text).join(''):''
 function click(name,index=0){
  const buttons=walk(render()).filter(x=>x.type==='button'&&x.props.onClick)
  const btn=buttons.filter(x=>text(x)===name)[index]
  assert.ok(btn,name+' @'+slots[0]+' '+buttons.map(text).join('|'))
  assert.ok(!btn.props.disabled,name+' disabled')
  btn.props.onClick()
 }
 return {render,click,content:()=>text(render()),get s(){return slots[1]},get page(){return slots[0]},input:(key,value)=>slots[1]={...slots[1],[key]:value},save:v=>slots[2].cb(v)}
}
test('44 页组件均可创建',()=>{const f=fixture();for(let i=1;i<=44;i++)f.render(i)})
test('空白空间采集、去重、选题、建作、连续选封面、验收、五平台组包和改稿',()=>{
 const f=fixture(),{render,click,input}=f
 render(1);click('选择目录');click('创建空白工作区');assert.equal(f.s.works.length,0)
 render(7);click('采集',1);click('AI 拆解')
 for(let i=0;i<2;i++){input('pick0',[2]);click('加入素材库')}
 assert.equal(f.s.materials.length,1)
 click('查看素材库');click('加入组合');input('angle','我的实验');click('生成选题');click('确认进入创作');click('创建并开始')
 assert.equal(f.s.context.refs[0].time,13)
 assert.equal(f.s.context.audience,'刚开始做个人 IP 的创作者')
 click('打开编辑器');click('采用内容稿');click('标题与封面')
 for(const ratio of ['3:4','4:3','16:9','900:383']){click(ratio);click('选定并继续其他比例');assert.equal(f.page,25)}
 click('去验收');click('补齐缺项（模拟补拍与封面）');click('记录依据');f.save('本人演示，参考 00:13')
 click('本人定稿')
 for(const name of ['B站','抖音','小红书','视频号','公众号']){
  click(name)
  if(name==='公众号')input('channelEdits',{...f.s.channelEdits,4:{summary:'摘要',version:1,title:'标题',body:'文章'}})
  click('已核对本平台材料')
 }
 click('生成发布包');assert.equal(f.s.relPackages[0].channels.length,5)
 render(23);click('用作开场');assert.equal(f.s.finalized,false);assert.equal(f.s.voiceDirty,true);assert.equal(f.s.relExported,false)
})


test('多行想法完整带入作品草稿',()=>{
 const f=fixture();f.render(5);f.input('goal','第一行想法\n第二行细节');f.click('创建并开始')
 assert.equal(f.s.context.goal,'第一行想法\n第二行细节')
 assert.equal(f.s.script,'第一行想法\n第二行细节')
})

test('新建作品保留预算、时长和原稿处理方式，下一作不继承',()=>{
 const f=fixture();f.render(5);f.input('goal','本人原稿');f.input('start',1);f.input('budget','0');f.input('length','90 秒');f.input('rewrite','只润色');f.click('创建并开始')
 assert.equal(f.s.context.budget,'0');assert.equal(f.s.context.length,'90 秒');assert.equal(f.s.context.rewrite,'只润色');assert.equal(f.s.tasks[0].budget,'0')
 f.render(5);f.input('goal','第二条');f.click('创建并开始');assert.equal(f.s.context.length,'不限时长');assert.equal(f.s.context.rewrite,'');assert.equal(f.s.context.budget,'0')
})

test('不接受空值、负数或超过两位小数的预算',()=>{
 for(const budget of ['', '-1', '1.234']) {const f=fixture();f.render(5);f.input('goal','测试');f.input('budget',budget);f.click('创建并开始');assert.equal(f.page,5)}
})
test('保留末段时不能用重复的开头冒充末段',()=>{
 for(const step of [23,24]){
  const f=fixture();f.render(5);f.input('goal','相同\n中间\n相同');f.click('创建并开始')
  if(step===24){f.render(23);f.click('采用内容稿')}
  const base=step===24?f.s.voice:f.s.script
  f.input('opinions',[{id:'one',step,scope:'结尾',clean:'结尾改掉',raw:'结尾改掉',replacement:'新的结尾',keep:true,status:'待确认',baseSnapshot:base,returnPage:step}]);f.render(22);f.click('确认并继续')
  assert.equal(step===24?f.s.voice:f.s.script,base);assert.equal(f.s.opinions[0].status,'待确认')
 }
})

test('修改开头并保留相同末段可正常应用',()=>{
 for(const step of [23,24]){
  const f=fixture();f.render(5);f.input('goal','相同\n中间\n相同');f.click('创建并开始')
  if(step===24){f.render(23);f.click('采用内容稿')}
  const base=step===24?f.s.voice:f.s.script
  f.input('opinions',[{id:'one',step,scope:'开头',clean:'改开头并保留结尾',raw:'改开头并保留结尾',replacement:'新开头',keep:true,status:'待确认',baseSnapshot:base,returnPage:step}]);f.render(22);f.click('确认并继续')
  assert.equal(step===24?f.s.voice:f.s.script,'新开头\n中间\n相同');assert.equal(f.s.opinions[0].status,'已应用')
 }
})
test('缩短口播后定稿快照不携带已删除句子的旧镜头',()=>{
 const f=fixture();f.render(5);f.input('goal','第一句\n第二句\n第三句');f.click('创建并开始')
 f.render(23);f.click('采用内容稿');f.render(27);f.click('补齐缺项（模拟补拍与封面）')
 assert.equal(Object.keys(f.s.shots).length,3)
 f.input('voice','第一句');f.click('记录依据');f.save('本人计划实拍');f.click('本人定稿')
 assert.deepEqual(Object.keys(f.s.delivery.shots),['S01'])
 assert.deepEqual(Object.keys(f.s.shots),['S01','S02','S03'])
})
test('模拟补齐不能覆盖已关联但因口播变动待复核的镜头',()=>{
 const f=fixture();f.render(5);f.input('goal','第一句\n第二句');f.click('创建并开始');f.render(23);f.click('采用内容稿')
 f.input('shots',{S01:{line:'旧口播',file:'我选的素材.mp4',pic:'本人手改'}});f.render(27);f.click('补齐缺项（模拟补拍与封面）')
 assert.deepEqual(f.s.shots.S01,{line:'旧口播',file:'我选的素材.mp4',pic:'本人手改'})
 assert.equal(f.s.shots.S02.file,'模拟素材-S02.mp4')
 f.click('记录依据');f.save('本人素材')
 assert.throws(()=>f.click('定稿（需先补齐）'),/disabled/)
 f.render(26);f.click('复核');f.save('我选的素材.mp4');f.render(27);f.click('本人定稿')
 assert.equal(f.s.delivery.shots.S01.file,'我选的素材.mp4')
})
test('模拟补齐不覆盖因文案变化待复核的已选封面',()=>{
 const f=fixture();f.render(5);f.input('goal','原稿');f.click('创建并开始');f.render(27);f.click('补齐缺项（模拟补拍与封面）')
 const old={...f.s.coverApplied};f.input('script','新稿');f.click('补齐缺项（模拟补拍与封面）')
 assert.deepEqual(f.s.coverApplied,old)
 f.click('记录依据');f.save('本人内容');assert.throws(()=>f.click('定稿（需先补齐）'),/disabled/)
 f.render(25);f.click('选择本版');f.render(26);f.click('复核');f.save('模拟素材-S01.mp4');f.render(27);f.click('本人定稿');assert.equal(f.s.delivery.coverApplied.baseText,'新稿')
})

test('任务创建后修改作品角度，任务详情提示输入已变化',()=>{
 const f=fixture();f.render(5);f.input('goal','作品');f.click('创建并开始');f.render(31);f.click('新建任务');f.input('taskKind','作品');f.input('taskDesc','检查作品');f.click('加入队列');f.render(32)
 assert.ok(!f.content().includes('作品输入已变化'))
 f.input('context',{...f.s.context,angle:'新角度'});f.render(32);assert.ok(f.content().includes('作品输入已变化'))
})
test('镜头任务创建后修改镜头时提示输入已变化',()=>{
 const f=fixture();f.render(5);f.input('goal','作品');f.click('创建并开始');f.render(31);f.click('新建任务');f.input('taskKind','作品');f.input('taskStage',26);f.input('taskDesc','制作镜头');f.click('加入队列');f.render(32)
 assert.ok(!f.content().includes('作品输入已变化'))
 f.input('shots',{S01:{line:'作品',file:'新素材.mp4'}});assert.ok(f.content().includes('作品输入已变化'))
})
test('发布任务创建后修改平台文案会提示输入变化',()=>{
 const f=fixture();f.render(5);f.input('goal','作品');f.click('创建并开始');f.render(31);f.click('新建任务');f.input('taskKind','作品');f.input('taskStage',28);f.input('taskDesc','制作发布材料');f.click('加入队列');f.render(32)
 assert.ok(!f.content().includes('作品输入已变化'))
 f.input('channelEdits',{1:{title:'修改后的标题',body:'说明'}});assert.ok(f.content().includes('作品输入已变化'))
})
test('预约处理后任务以确认后的稿件与意见入队，保留创建时快照',()=>{
 const f=fixture();f.render(5);f.input('goal','原开头\n结尾');f.input('prewait',true);f.click('创建并开始')
 const id=f.s.tasks[0].id,base=f.s.script;f.input('opinions',[{id:'one',step:23,scope:'开头',clean:'修改开头',raw:'修改开头',replacement:'新开头',status:'待确认',baseSnapshot:base,returnPage:23}]);f.render(22);f.click('确认并继续')
 const task=f.s.tasks.find(t=>t.id===id);assert.equal(task.state,'待处理');assert.equal(task.inputSnapshot.script,'新开头\n结尾');assert.equal(task.inputSnapshot.opinions[0].clean,'修改开头');assert.equal(task.initialInputSnapshot.script,base)
})

test('直接继续或取消预约时只更新对应作品的等待任务',()=>{
 for(const action of ['直接继续','取消预约']){
  const f=fixture();f.render(5);f.input('goal','第一条');f.input('prewait',true);f.click('创建并开始');const first=f.s.tasks[0].id
  f.render(5);f.input('goal','第二条');f.input('prewait',true);f.click('创建并开始');const second=f.s.tasks[0].id
  f.input('context',{...f.s.context,angle:'预约中补充'});f.render(22);f.click(action)
  const a=f.s.tasks.find(t=>t.id===first),b=f.s.tasks.find(t=>t.id===second)
  assert.equal(a.state,'等我确认');assert.equal(b.state,'待处理');assert.equal(b.inputSnapshot.context.angle,'预约中补充');assert.equal(b.initialInputSnapshot.context.angle,'')
 }
})
test('任务创建后修改素材依据会提示输入变化',()=>{
 const f=fixture();f.render(5);f.input('goal','作品');f.click('创建并开始');f.render(31);f.click('新建任务');f.input('taskKind','作品');f.input('taskDesc','检查依据');f.click('加入队列');f.render(32)
 assert.ok(!f.content().includes('作品输入已变化'))
 f.input('sourceEvidence',{note:'新增的本人依据',refsKey:'[]'});assert.ok(f.content().includes('作品输入已变化'))
})
test('任务创建后新增待确认意见须提示输入变化',()=>{
 const f=fixture();f.render(5);f.input('goal','作品');f.click('创建并开始');f.render(31);f.click('新建任务');f.input('taskKind','作品');f.input('taskDesc','编写内容');f.click('加入队列');f.render(32)
 assert.ok(!f.content().includes('作品输入已变化'))
 f.input('opinions',[{id:'new',step:23,scope:'开头',raw:'调整开头',clean:'调整开头',status:'待确认'}]);assert.ok(f.content().includes('作品输入已变化'))
})

test('任务创建时已有未确认意见，验收仍要求核对',()=>{
 const f=fixture();f.render(5);f.input('goal','作品');f.click('创建并开始');f.input('opinions',[{id:'p',step:23,clean:'稍后修改',status:'待确认'}]);f.render(31);f.click('新建任务');f.input('taskKind','作品');f.input('taskDesc','处理作品');f.click('加入队列')
 const id=f.s.activeTaskId;f.input('tasks',f.s.tasks.map(t=>t.id===id?{...t,state:'待验收'}:t));f.render(32);f.click('验收通过');assert.equal(f.s.tasks.find(t=>t.id===id).state,'待验收');assert.ok(f.content().includes('仍有待确认意见'))
})

test('撤回已应用意见后原定稿待复核，历史快照保留',()=>{
 const f=fixture();f.render(5);f.input('goal','作品');f.click('创建并开始')
 const op={id:'o',step:23,scope:'开头',raw:'注意语气',clean:'注意语气',status:'已应用'}
 f.input('opinions',[op]);f.input('delivery',{version:1,opinions:[{...op}]});f.input('finalized',true);f.input('relExported',true);f.render(22);f.click('撤回要求');f.save()
 assert.equal(f.s.opinions[0].status,'已撤回');assert.equal(f.s.finalized,false);assert.equal(f.s.relExported,false);assert.equal(f.s.delivery.opinions[0].status,'已应用')
})
