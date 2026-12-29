// 仅为内存交互原型。创作对象使用稳定 ID，列表排序与重命名不改变其身份。
const ownKeys = new Set((
  'script voice voiceTab voiceCard slow prompt promptIdx promptSize original savedAt diffShow locks versions stage paused confirmed finalized stale relExported videoPath release '+
  'tryLine scriptRange chatScope intentContext voiceLocks signed receipt retro retroEntries observe workView titleBase titlePick coverPick ratio ratioLock safe gaps revTab revFixed revPick closed reviewReject scriptHistory channelEdits relPlat chosenTitle shots modified '+
  'context sourceEvidence lockRanges activeRules workKind instruction wait waitContext returnTo focusStep chat chatInput rec chatMode opinions opCur pendingText changeScope changeType lockAfter impact delivery deliveryHistory candidateBackups restoreReviewNeeded editPacks editPackId editReceiptDraft videoRecord videoHistory pinnedVersion awaiting voiceDirty safe ratioLock gapsExported customTitle acquired'
).split(' '))
const local=k=>ownKeys.has(k)||/^(rel[A-Z]|shot[A-Z]|cover[A-Z]|voice[A-Z]|draftOpinion|customTitle|clip[A-Z])/.test(k)
export const sampleText='不露脸，也能被记住吗？\n\n先说结论：让人记住你，不靠脸，靠一个稳定的记忆点。\n\n第一步，先立住一个记忆点；第二步，定主色与辅助色；第三步，才是风格。'
export const blankDoc=()=>({opinions:[],locks:[],voiceLocks:[],chat:[],versions:[],stage:'创作',activeRules:[],wait:false,finalized:false,revFixed:false})
export function init(seed,blank=false){
  const titles=blank?[]:seed.works
  const tasks=blank?[]:seed.tasks.map(t=>({...t,...(t.kind==='作品'&&titles.includes(t.project)?{workId:'demo-'+titles.indexOf(t.project),sourceType:'作品',sourcePage:25,...(t.title==='封面候选 · 校对文字'?{completionAction:'选择封面'}:{})}:t.title==='提炼参考片段'?{sourceType:'参考素材',sourceIndex:0,sourcePage:13}:{}),attempts:t.state==='失败'?[{number:1,state:'失败',result:t.result,engine:t.engine,cost:t.cost,finished:t.finished}]:[]}))
  const docs={},workIds=titles.map((title,i)=>{
    const id='demo-'+i
    docs[id]={...blankDoc(),script:[sampleText,'先看成品，再回到纸上的第一笔。\n\n从轮廓到体积，最后补上光影。','从角色上选出一个主色。\n\n再加一个辅助色，用小面积强调色留出重点。'][i],context:{goal:title,refs:[],project:'日常创作'}}
    docs[id].original=docs[id].script
    if(i<2)docs[id].voice=docs[id].script
    if(i===1)docs[id].stage='口播'
    return id
  })
  return {...seed,tasks,works:titles,docs,workIds,clean:blank,empty:blank,...(blank?{tasks:[],saved:[],refs:[],stars:[],voices:[],projects:['日常创作'],following:[]}:{}),...docs[workIds[0]]}
}
// 跟踪内容稿中锁定的具体位置；有歧义时宁可要求解锁，也不猜测。
export function moveLockedRanges(before, after, ranges) {
  if (before === after) return ranges
  let start = 0
  while (start < before.length && start < after.length && before[start] === after[start]) start++
  let endOld = before.length, endNew = after.length
  while (endOld > start && endNew > start && before[endOld-1] === after[endNew-1]) { endOld--; endNew-- }
  const count = (text, part) => part ? text.split(part).length - 1 : 0
  const moved = []
  for (const r of ranges) {
    if (before.slice(r.start, r.end) !== r.text || count(after, r.text) < count(before, r.text)) return null
    if (endOld <= r.start) moved.push({...r, start:r.start + endNew-endOld, end:r.end + endNew-endOld})
    else if (start >= r.end) moved.push(r)
    else return null
  }
  return moved
}
export function sourceEvidenceValid(evidence, context) {
  return !!evidence?.note?.trim() && evidence.refsKey === JSON.stringify(context?.refs || [])
}
export function collectionDays(now=new Date()) {
  const day=offset=>{
    const d=new Date(now.getFullYear(),now.getMonth(),now.getDate()-offset,12)
    return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
  }
  return {today:day(0),monday:day((now.getDay()+6)%7),monthStart:day(29),dates:[0,1,6,15,29,45].map(day)}
}
export function inPeriod(date,s,days){
  if(s.period==='本周')return date>=days.monday&&date<=days.today
  if(s.period==='近 30 天')return date>=days.monthStart&&date<=days.today
  if(s.period==='自定范围')return (!s.fromDate||date>=s.fromDate)&&(!s.toDate||date<=s.toDate)
  return true
}

// 口播末段锁和从内容稿继承的锁分别定位。逐句修改优先使用确切选区。
export function voiceRanges(s){
  const text=s.voice??s.script??''
  const ranges=[]
  for(const own of [true,false]){
    for(const lock of (own?s.voiceLocks:s.locks)||[]){
      const saved=s.voiceRanges?.find(r=>r.own===own&&r.text===lock)
      const original=s.lockRanges?.find(r=>r.text===lock)
      let start=saved?.start
      if(start==null){
        if(own)start=text.lastIndexOf(lock)
        else if(original&&text===s.script)start=original.start
        else if(text.indexOf(lock)===text.lastIndexOf(lock))start=text.indexOf(lock)
        else start=-1
      }
      ranges.push({own,text:lock,start,end:start+lock.length})
    }
  }
  return ranges
}
export function moveVoice(s,after,span){
  const before=s.voice??s.script??'', ranges=voiceRanges(s)
  if(!ranges.length)return []
  if(!span)return moveLockedRanges(before,after,ranges)
  const [a,b]=span,delta=after.length-before.length
  if(a<0||b<a||b+delta<a||before.slice(0,a)!==after.slice(0,a)||before.slice(b)!==after.slice(b+delta))return null
  const result=[]
  for(const r of ranges){
    if(r.start<0||before.slice(r.start,r.end)!==r.text)return null
    if(b<=r.start)result.push({...r,start:r.start+delta,end:r.end+delta})
    else if(a>=r.end)result.push(r)
    else {
      const changed=moveLockedRanges(before.slice(a,b),after.slice(a,b+delta),[{...r,start:r.start-a,end:r.end-a}])
      if(!changed||r.start<a||r.end>b)return null
      result.push({...changed[0],start:changed[0].start+a,end:changed[0].end+a})
    }
  }
  return result
}
export function voiceValid(s){
  const text=s.voice??s.script??''
  return voiceRanges(s).every(r=>r.start>=0&&text.slice(r.start,r.end)===r.text)
}

export function taskInput(doc){
  return JSON.parse(JSON.stringify({script:doc.script||'',voice:doc.voice??null,context:doc.context??null,sourceEvidence:doc.sourceEvidence??null,locks:doc.locks||[],voiceLocks:doc.voiceLocks||[],rules:doc.activeRules||[],title:doc.chosenTitle??null,cover:doc.coverApplied??null,coverDrafts:doc.coverDrafts??null,shots:doc.shots||{},releaseInputs:{channels:Object.fromEntries(Object.entries(doc.channelEdits||{}).map(([k,v])=>[k,{title:v.title||'',body:v.body||'',tags:v.tags||'',pinned:v.pinned||'',summary:v.summary||'',link:v.link||'',coverRatio:v.coverRatio||'',version:v.version??null}])),deliveryVersion:doc.finalized?doc.delivery?.version??null:null,video:doc.videoRecord?{path:doc.videoRecord.path,version:doc.videoRecord.version}:null},opinions:(doc.opinions||[]).filter(o=>['已应用','待确认'].includes(o.status)).map(o=>({id:o.id,step:o.step,clean:o.clean,scope:o.scope,status:o.status,raw:o.raw??null,replacement:o.replacement??null,keep:!!o.keep,targetKind:o.targetKind??null,coverPanel:o.coverPanel??null,relPlat:o.relPlat??null,quote:o.quote??null,offset:o.offset??null}))}))
}
export function taskInputChanged(snapshot,doc){
  const current=taskInput(doc)
  return Object.keys(snapshot).some(key=>{
    if(key==='opinions'&&Array.isArray(snapshot[key])){
      const before=snapshot[key],after=current[key]
      return before.length!==after.length||before.some((op,i)=>Object.keys(op).some(field=>JSON.stringify(op[field])!==JSON.stringify(after[i]?.[field])))
    }
    return JSON.stringify(snapshot[key])!==JSON.stringify(current[key])
  })
}

// 重复句子增删时无法仅凭文本确定剩余素材属于哪一次出现。
export function markAmbiguousShots(before,after,shots){
  const count=text=>text.split('\n').filter(Boolean).reduce((m,x)=>(m.set(x,(m.get(x)||0)+1),m),new Map())
  const a=count(before),b=count(after),ambiguous=new Set([...a.keys(),...b.keys()].filter(x=>Math.max(a.get(x)||0,b.get(x)||0)>1&&(a.get(x)||0)!==(b.get(x)||0)))
  if(!ambiguous.size)return shots
  return Object.fromEntries(Object.entries(shots).map(([id,shot])=>[id,ambiguous.has(shot.line)&&shot.file?{...shot,needsReview:true}:shot]))
}

export function reduce(old,change){
  const {voiceSpan,...patch}=typeof change==='function'?change(old):change
  const next={...old},docs={...old.docs},id=old.workIds[old.work]
  if(patch.work!==undefined&&(patch.work!==old.work||patch.workIds)){
    if(id)docs[id]=Object.fromEntries(Object.entries(old).filter(([k])=>local(k)))
    Object.keys(next).filter(local).forEach(k=>delete next[k])
    Object.assign(next,blankDoc(),docs[(patch.workIds||old.workIds)[patch.work]])
  }
  if(patch.script!==undefined&&patch.script!==next.script&&patch.work===undefined){
    if (!('lockRanges' in patch)) {
      const moved=moveLockedRanges(next.script||'', patch.script, next.lockRanges||[])
      if (!moved) return old
      next.lockRanges=moved
    }
    if((patch.locks||next.locks).some(text=>!patch.script.includes(text)))return old
    if(next.voice!=null)next.voiceDirty=true
    next.revFixed=false
    next.voiceCard=false; next.scriptRange=[0,0]
  }
  if(patch.work===undefined&&!('voiceRanges' in patch)){
    if(patch.voice!==undefined&&patch.voice!==old.voice){
      const moved=moveVoice(old,patch.voice,voiceSpan)
      if(!moved)return old
      next.voiceRanges=moved
    }else if(patch.script!==undefined&&old.voice==null)next.voiceRanges=undefined
  }
  if(patch.voice!==undefined&&old.voice!==patch.voice){if((patch.voiceLocks||next.voiceLocks||[]).some(text=>!patch.voice.includes(text)))return old;next.revFixed=false}
  if (patch.locks && !('lockRanges' in patch)) {
    const text=patch.script??next.script??'', ranges=(next.lockRanges||[]).filter(r=>patch.locks.includes(r.text))
    for (const lock of patch.locks) if (!ranges.some(r=>r.text===lock)) {
      const pos=text.lastIndexOf(lock); if (pos>=0) ranges.push({text:lock,start:pos,end:pos+lock.length})
    }
    next.lockRanges=ranges
  }
  if(patch.work===undefined&&patch.shots===undefined&&old.shots){
    const before=old.voice??old.script??'',after=patch.voice!==undefined?patch.voice:old.voice==null&&patch.script!==undefined?patch.script:before
    if(before!==after)next.shots=markAmbiguousShots(before,after,old.shots)
  }
  const activeRulesChanged=patch.activeRules!==undefined&&patch.work===undefined&&JSON.stringify(patch.activeRules)!==JSON.stringify(old.activeRules||[])
  const appliedOpinions=items=>(items||[]).filter(o=>o.status==='已应用')
  const appliedOpinionsChanged=patch.opinions!==undefined&&patch.work===undefined&&JSON.stringify(appliedOpinions(patch.opinions))!==JSON.stringify(appliedOpinions(old.opinions))
  const contextChanged=patch.context!==undefined&&patch.work===undefined&&JSON.stringify(patch.context)!==JSON.stringify(old.context)
  if (contextChanged && !('sourceEvidence' in patch)) next.sourceEvidence=null
  if(patch.work===undefined&&(contextChanged||activeRulesChanged||appliedOpinionsChanged||Object.keys(patch).some(k=>['script','voice','titlePick','coverPick','coverApplied','chosenTitle','shots','reviewReject','sourceEvidence','locks','voiceLocks','coverRatio','coverTpl','ratio','instruction'].includes(k)&&patch[k]!==old[k]))){
    if(old.finalized||old.relExported)Object.assign(next,{stale:true,finalized:false,relExported:false})
  }
  const result={...next,...patch,docs}
  if(patch.voiceLocks||patch.locks||patch.voice!==undefined||patch.script!==undefined){
    result.voiceRanges=voiceRanges(result)
    if(!voiceValid(result))result.voiceCard=false
  }
  return result
}
export const stageName=n=>({13:'内容拆解',15:'选题',17:'风格拆解',20:'创作',23:'文案',24:'口播',25:'标题与封面',26:'镜头编排',27:'交付验收',28:'发布准备',29:'交剪辑',30:'复盘'}[n]||'文案')
export const ruleApplies=(r,kind)=>r.on&&r.scope!=='想尝试'&&(r.scope!=='指定场景'||r.scene===kind)
export const uniq=rows=>[...new Map(rows.map(r=>[r.id,r])).values()]
