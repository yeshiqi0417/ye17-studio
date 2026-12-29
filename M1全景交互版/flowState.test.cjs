const {test} = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const state = import('data:text/javascript;base64,' + fs.readFileSync(path.join(__dirname, 'flowState.js')).toString('base64'))
const base = {work:0,workIds:['a','b'],docs:{b:{script:'另一作品',locks:[],context:{refs:[]}}},script:'先说结论\n保留这句\n先说结论',locks:['先说结论'],lockRanges:[{text:'先说结论',start:0,end:4}],voiceLocks:[],context:{angle:'旧角度',refs:[]},finalized:true,relExported:true,sourceEvidence:{note:'本人观点',refsKey:'[]'}}
test('重复文字锁住具体位置，不允许删除被锁定的同文句', async()=>{
 const {reduce}=await state
 assert.strictEqual(reduce(base,{script:'保留这句\n先说结论'}),base)
 const edited=reduce(base,{script:'补充\n'+base.script})
 assert.equal(edited.lockRanges[0].start,3)
 assert.equal(edited.script.slice(edited.lockRanges[0].start,edited.lockRanges[0].end),'先说结论')
 assert.equal(edited.finalized,false)
})
test('解锁移除位置约束；切换作品不会串锁或素材依据',async()=>{
 const {reduce}=await state
 const unlocked=reduce(base,{locks:[]})
 assert.deepEqual(unlocked.lockRanges,[])
 const other=reduce(base,{work:1})
 assert.equal(other.script,'另一作品')
 assert.equal(other.sourceEvidence,undefined)
 assert.equal(other.lockRanges,undefined)
 const back=reduce(other,{work:0})
 assert.equal(back.lockRanges[0].start,0)
 assert.equal(back.sourceEvidence.note,'本人观点')
})
test('更改角度或素材依据后定稿与发布包失效，旧快照保留',async()=>{
 const {reduce}=await state
 const old={...base,delivery:{version:1,context:base.context},relPackages:[{number:1}]}
 const changed=reduce(old,{context:{...base.context,angle:'新角度'}})
 assert.equal(changed.finalized,false)
 assert.equal(changed.relExported,false)
 assert.equal(changed.stale,true)
 assert.equal(changed.sourceEvidence,null)
 assert.equal(changed.delivery.context.angle,'旧角度')
 assert.equal(changed.relPackages.length,1)
 const changedEvidence=reduce(old,{sourceEvidence:{note:'新依据',refsKey:'[]'}})
 assert.equal(changedEvidence.finalized,false)
})
test('素材依据必须有内容且对应当前参考清单',async()=>{
 const {sourceEvidenceValid}=await state
 assert.equal(sourceEvidenceValid(null,{refs:[]}),false)
 assert.equal(sourceEvidenceValid({note:' ',refsKey:'[]'},{refs:[]}),false)
 assert.equal(sourceEvidenceValid({note:'本人观点',refsKey:'[]'},{refs:[]}),true)
 assert.equal(sourceEvidenceValid({note:'本人观点',refsKey:'[]'},{refs:[{id:'new'}]}),false)
})
test('周一、跨年、近30天边界和自定日期',async()=>{
 const {collectionDays,inPeriod}=await state
 const d=collectionDays(new Date(2026,0,5))
 const filter=s=>d.dates.filter(date=>inPeriod(date,s,d))
 assert.deepEqual(filter({period:'本周'}),['2026-01-05'])
 assert.equal(filter({period:'近 30 天'}).length,5)
 assert.equal(filter({period:'自定范围',fromDate:d.dates[2],toDate:d.dates[2]}).length,1)
 assert.equal(filter({period:'自定范围',fromDate:d.today,toDate:d.dates[2]}).length,0)
 assert.equal(collectionDays(new Date(2026,0,4)).monday,'2025-12-29')
})
test('口播末句与开头相同，改开头可通过，改末句被拦截，解锁后可改',async()=>{
 const {reduce,voiceRanges}=await state
 const s=reduce({...base,locks:[],lockRanges:[],voice:base.script},{voiceLocks:['先说结论']})
 assert.strictEqual(reduce(s,{voice:'先说结论\n保留这句\n改了',voiceSpan:[10,14]}),s)
 const edited=reduce(s,{voice:'开头\n保留这句\n先说结论',voiceSpan:[0,4]})
 assert.equal(voiceRanges(edited)[0].start,8)
 const back=reduce(reduce(edited,{work:1}),{work:0})
 assert.strictEqual(reduce(back,{voice:'先说结论\n保留这句\n改了'}),back)
 assert.equal(reduce(reduce(back,{voiceLocks:[]}),{voice:'改了'}).voice,'改了')
})
test('内容稿的首句锁在口播中仍锁首句，末句允许改写',async()=>{
 const {reduce}=await state
 const s={...base,voice:base.script}
 assert.strictEqual(reduce(s,{voice:'新\n保留这句\n先说结论',voiceSpan:[0,4]}),s)
 assert.equal(reduce(s,{voice:'先说结论\n保留这句\n新',voiceSpan:[10,14]}).voice.endsWith('新'),true)
})

test('任务输入快照隔离原数据，旧格式兼容，规则与锁句改动需复核',async()=>{
 const {taskInput,taskInputChanged}=await state
 const doc={script:'稿',voice:'播',context:{angle:'原角度',refs:[{t:'素材'}]},locks:['稿'],voiceLocks:[],activeRules:[{text:'原规则'}]}
 const snap=taskInput(doc);doc.context.refs[0].t='新素材';assert.equal(snap.context.refs[0].t,'素材');assert.equal(taskInputChanged(snap,doc),true)
 assert.equal(taskInputChanged({script:'稿',voice:'播'},doc),false)
 doc.context=snap.context;doc.activeRules=[{text:'新规则'}];assert.equal(taskInputChanged(snap,doc),true)
})

test('旧意见快照兼容，新增意见及状态变化触发复核',async()=>{
 const {taskInput,taskInputChanged}=await state
 const doc={script:'稿',opinions:[{id:'1',step:23,clean:'改开头',scope:'开头',status:'已应用'}]}
 assert.equal(taskInputChanged({opinions:[{id:'1',step:23,clean:'改开头',scope:'开头'}]},doc),false)
 const snap=taskInput(doc);doc.opinions.push({id:'2',step:24,clean:'改结尾',scope:'结尾',status:'待确认'});assert.equal(taskInputChanged(snap,doc),true)
 const pending=taskInput(doc);doc.opinions[1].status='已应用';assert.equal(taskInputChanged(pending,doc),true)
})
test('撤回已定稿时生效的意见应使定稿和发布包待复核',async()=>{
 const {reduce}=await state
 const opinion={id:'op1',step:23,clean:'保留重点',status:'已应用'}
 const old={...base,opinions:[opinion],delivery:{version:1,opinions:[{...opinion}]},relPackages:[{number:1}]}
 const changed=reduce(old,{opinions:[{...opinion,status:'已撤回'}]})
 assert.equal(changed.finalized,false);assert.equal(changed.relExported,false);assert.equal(changed.stale,true)
 assert.equal(changed.delivery.opinions[0].status,'已应用');assert.equal(changed.relPackages.length,1)
})
test('未采纳待确认意见不使已定稿失效',async()=>{
 const {reduce}=await state
 const old={...base,opinions:[{id:'p',status:'待确认',clean:'建议'}]}
 const changed=reduce(old,{opinions:[{id:'p',status:'未采用',clean:'建议'}]})
 assert.equal(changed.finalized,true);assert.equal(changed.relExported,true)
})
test('重复口播删除一处时，相同文字的旧镜头不能自动沿用',async()=>{
 const {reduce}=await state
 const old={...base,locks:[],lockRanges:[],script:'相同\n相同',voice:'相同\n相同',shots:{S01:{line:'相同',file:'第一段.mp4'},S02:{line:'相同',file:'第二段.mp4'}}}
 const changed=reduce(old,{voice:'相同',voiceSpan:[0,3]})
 assert.equal(changed.shots.S01.file,'第一段.mp4');assert.equal(changed.shots.S01.needsReview,true);assert.equal(changed.shots.S02.file,'第二段.mp4')
})

test('修改本作画像规则使定稿待复核，长期规则更新不改变旧作品',async()=>{
 const {reduce}=await state
 const old={...base,activeRules:[{id:'1',text:'原规则'}],delivery:{version:1,rules:[{id:'1',text:'原规则'}]}}
 const changed=reduce(old,{activeRules:[{id:'1',text:'新规则'}]});assert.equal(changed.finalized,false);assert.equal(changed.delivery.rules[0].text,'原规则')
 const unchanged=reduce(old,{activeRules:[{id:'1',text:'原规则'}]});assert.equal(unchanged.finalized,true)
 const global=reduce(old,{rules:[{id:'1',text:'新版长期规则'}]});assert.equal(global.finalized,true);assert.equal(global.activeRules[0].text,'原规则')
})
