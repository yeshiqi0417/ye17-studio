const skills=['总管工作规则','研究拆解 · 个人版','内容创作 · 个人版','口播改写 · 个人版','标题生成 · 个人版','封面制作 · 个人版','独立复核 · 个人版'];
const wbActive=(wbState.accounts||[]).find(a=>a.id===wbState.activeAccountId);
const wbTime=wbState.updatedAt?new Date(wbState.updatedAt).toLocaleString('zh-CN',{hour12:false}):'—';
let wbCard;
if(!wbState.ready){
 wbCard=<p className="wbHint">正在读取 WorkBuddy 账号配置…</p>;
}else if(wbState.ok){
 wbCard=<><div className="wbNow"><div className="aiAvatar">W</div><div className="grow"><strong>{wbActive?wbActive.name:'未选择账号'}</strong><small>{wbActive?.note||'工作台当前使用的 WorkBuddy 账号'} · 更新 {wbTime}</small></div>{tag('当前账号','green')}</div><p className="wbHint">点“授权登录”会直接打开浏览器授权页，在浏览器完成授权后自动切换账号；无需其他操作。</p><div className="actions wrap">{main(wbAuthing?'等待浏览器授权…':'授权登录',wbQuickAuth,'Check',wbAuthing)}{b('切换账号',()=>{setWbDraft(wbState.activeAccountId||wbState.accounts[0]?.id||'');setWbOpen(true)},'soft','RefreshCw')}{b('刷新',wbRefresh,'bare','RotateCcw')}</div></>;
}else{
 wbCard=<><p className="wbHint">{wbState.offline?'还没有连接本地配置服务。点“启动本地配置服务”，浏览器询问时点“打开/允许”，启动后页面会自动连接。':(wbState.error||'未连接本地配置服务')}</p><div className="actions wrap">{main(wbStarting?'正在启动配置服务…':'启动本地配置服务',()=>{if(wbStarting)return;setWbStarting(true);try{location.href='ye17-workbench://start'}catch{}toast('正在启动本地配置服务，页面会自动连接…');setTimeout(()=>setWbStarting(false),8000)},'Play',wbStarting)}{b('重试',wbRefresh,'bare','RotateCcw')}</div></>;
}
const wbTag=tag(wbState.ok?'页面可切换':wbState.ready?'未连接配置服务':'读取中',wbState.ok?'green':'amber');
const rtExecutors=[['harness','DeepSeek Harness'],['workbuddy','WorkBuddy'],['codex','Codex']];
const rtStateText=st=>({执行中:'执行中',待验收:'待验收',失败:'失败',通过:'已通过',退回:'已退回',取消:'已取消'}[st]||st||'');
let rtCard;
if(!rtState.ready){
 rtCard=<p className="wbHint">正在读取真实任务…</p>;
}else{
 const detail=rtState.detail,task=detail?.task,work=detail?.work,del=detail?.deliverables||[],runner=detail?.runner;
 const stateTone=task?(task.state==='待验收'?'green':task.state==='执行中'?'amber':'amber'):'';
 const cover=del.find(f=>f.name==='封面.png'),texts=del.filter(f=>f.kind==='text');
 rtCard=<div className="rtBox">
 {rtState.error&&<p className="wbErr" role="alert">{rtState.error}</p>}
 <div className="rtForm">
  <label>作品标题<input aria-label="作品标题" value={rtState.title} placeholder="例如：为什么我要重做自己的 AI 工作台" onChange={e=>setRtState(x=>({...x,title:e.target.value}))}/></label>
  <label>原稿<textarea aria-label="原稿" rows={5} value={rtState.source} placeholder="粘贴完整原稿；执行端只根据原稿产出，不会编造经历、数据或引用。" onChange={e=>setRtState(x=>({...x,source:e.target.value}))}/></label>
  <div className="rtRow">
   <label>执行端<select aria-label="执行端" value={rtState.executor} onChange={e=>setRtState(x=>({...x,executor:e.target.value}))}>{rtExecutors.map(([v,t])=><option key={v} value={v}>{t}</option>)}</select></label>
   <div className="actions">{main(rtState.creating?'正在新建并派单…':'新建作品并派单',rtCreate,'Send',rtState.creating)}</div>
  </div>
  <p className="wbHint">派单会自动开启本作品的外发授权：执行端只读原稿，结果由本机适配层写回并生成真实封面，完成后进入“待验收”。</p>
 </div>
 {detail&&task&&<section className="rtDetail" aria-label="当前任务">
  <div className="rtHead"><strong>{work.title}</strong>{tag(rtStateText(task.state),stateTone)}</div>
  <p className="wbHint">任务 {task.id} · 执行端 {task.executorLabel} · 输入版本 {task.revision}{detail.version?' · 候选 '+detail.version.id.slice(0,8):''}{runner?.durationMs?` · 耗时 ${(runner.durationMs/1000).toFixed(1)} 秒`:''}</p>
  {task.state==='执行中'&&<p className="rtState">正在执行，页面每 2 秒自动刷新；可以先离开，稍后回头点“查看”。</p>}
  {task.state==='失败'&&<p className="wbErr" role="alert">执行失败：{runner?.error||'执行端未返回结果，请查看执行日志'}</p>}
  {detail.version&&task.state==='待验收'&&<>
   {cover&&<img className="rtCover" alt="封面预览" src={wbBase+cover.url}/>}
   <div className="rtFiles">{texts.map(f=><details className="rtFile" key={f.name} open={f.name==='文案.md'}><summary>{f.name}</summary><pre>{f.content}</pre></details>)}</div>
   <div className="actions">{b('打开封面原图',()=>{try{window.open(wbBase+cover.url,'_blank')}catch{}},'bare','ExternalLink')}</div>
  </>}
 </section>}
 <section className="rtWorks" aria-label="最近真实任务">
  <header><h4>最近真实任务</h4>{b('刷新',rtRefresh,'bare','RotateCcw')}</header>
  {rtState.works.length===0?<p className="wbHint">还没有真实作品。填好标题和原稿，点“新建作品并派单”。</p>:rtState.works.slice(0,6).map(w=><div className={'rtWork'+(detail?.work?.id===w.id?' on':'')} key={w.id}><div className="grow"><strong>{w.title}</strong><small>{w.task?`${w.task.executorLabel} · ${rtStateText(w.task.state)}${w.task.version?' · 候选 '+w.task.version.slice(0,8):''}`:'尚未派单'}</small></div>{w.pending&&tag('待验收','green')}{w.task&&w.task.state==='失败'&&tag('失败','amber')}{b(w.pending?'查看待验收':'查看',()=>rtOpen(w.id),'soft','ArrowRight')}</div>)}
 </section>
 </div>;
}
return <>{title('AI 配置','管理你的创作团队与默认分工 · 真实任务派单与 WorkBuddy 账号已接通本地服务',b('返回作品',20,'bare','ArrowLeft'))}<div className="aiHero"><div><small>你的创作团队</small><h2>把想法交给总管，分工由你决定</h2><p>设置常用分工，每条作品也可以单独调整。</p></div><strong>AI × AI</strong></div><div className="aiLayout"><div className="stack">{box('真实任务 · 新建作品派单',rtCard,tag(wbState.ok?'已接本地服务':'未连接','green'))}{box('WorkBuddy 账号',<div className="wbAccount">{wbCard}</div>,wbTag)}{box('我的 AI',<><p>连接和能力状态均为模拟，尚未接入真实服务。</p><div className="aiCards">{['Codex','WorkBuddy','DeepSeek Harness',...aiAdded].map(name=><div className="aiCard" key={name}><div className="aiAvatar">{name[0]}</div><div className="grow"><strong>{name}</strong><small>未连接 · 能力未验证</small></div>{tag('未连接','amber')}<div className="actions">{b('检查连接',()=>info('连接检查','模拟演示：尚未接入真实服务。'),'bare')}{b('设置',()=>info(name+' 设置','模拟演示：接入方式和能力需要开发后验证。'),'bare')}</div></div>)}</div></>,b('添加 AI',()=>ask('添加 AI · 模拟','输入执行端名称',v=>{if(['Codex','WorkBuddy','DeepSeek Harness',...aiAdded].includes(v))return toast('该执行端已存在');setAiAdded([...aiAdded,v]);toast('已保存意向，尚未连接')},'','添加'),'soft','Plus'))}{box('默认创作分工',<><p>新作品使用这套配置；已有作品保留创建时的分工。</p><div className="aiTable"><div className="aiTableHead"><span>角色 / 环节</span><span>执行者</span><span>使用方法</span></div>{aiRoles.map((role,i)=><div className="aiTableRow" key={role}><div><strong>{role}</strong><small>{i===0?'统筹与交接':i===6?'独立会话复核':'创作环节'}</small></div><select aria-label={'默认'+role} value={aiDraft[i]} onChange={e=>setAiDraft(aiDraft.map((x,j)=>j===i?e.target.value:x))}>{[...aiChoices,...aiAdded].map(x=><option key={x}>{x}</option>)}</select><div className="aiSkill">{skills[i]} {b('查看',34,'bare','ExternalLink')}</div></div>)}</div><div className="aiFoot"><small>AI 与 Skill 分开管理；切换 AI 不改变创作方法。</small><div className="actions">{b('取消修改',()=>setAiDraft([...aiDefault]))}{main('保存默认分工',saveDefaults,'Check')}</div></div></>)}</div><div className="stack">{box('使用前了解',<div className="stack"><div className="aiTip"><strong>先确认连接与能力</strong><small>未连接的 AI 可以保存为意向，但不能真实执行任务。</small></div><div className="aiTip"><strong>作品可以单独调整</strong><small>在作品工作区打开「AI 分工」，修改只作用于当前作品。</small></div><div className="aiTip"><strong>独立检查</strong><small>建议使用另一个 AI 或独立会话复核，实际能力待验证。</small></div></div>)}{box('相关设置',<div className="stack">{row('Skill 与流程绑定','管理个人方法和环节绑定',b('打开',34,'bare'),'Shapes')}{row('隐私与预算','管理授权与花费',b('打开',()=>go(37,{setTab:2}),'bare'),'ShieldCheck')}</div>)}</div></div>{wbOpen&&<div className="aiVeil aiTop" onMouseDown={e=>e.target===e.currentTarget&&setWbOpen(false)}><section className="modal" role="dialog" aria-modal="true" aria-label="切换 WorkBuddy 账号"><header><h2>切换 WorkBuddy 账号</h2>{ic('X',()=>setWbOpen(false),'关闭')}</header><p>选择工作台要使用的 WorkBuddy 账号。确认后可打开登录终端，在官方 CLI 里用 /login 完成浏览器授权。</p><div className="wbList">{(wbState.accounts||[]).map(a=><label className={'wbOpt'+(wbDraft===a.id?' on':'')} key={a.id}><input type="radio" name="wbAcc" checked={wbDraft===a.id} onChange={()=>setWbDraft(a.id)}/><span className="grow"><strong>{a.name}{a.id===wbState.activeAccountId?' · 当前':''}</strong>{a.note&&<small>{a.note}</small>}</span></label>)}</div><div className="actions wrap">{b('添加账号',wbStartAdd,'bare','Plus')}</div><div className="actions end">{b('取消',()=>setWbOpen(false))}{b('只切换配置',()=>wbSwitch(false),'soft')}{main('切换并打开登录终端',()=>wbSwitch(true),'Check')}</div></section></div>}{wbAddOpen&&<div className="aiVeil aiTop" onMouseDown={e=>e.target===e.currentTarget&&wbCancelAdd()}><section className="modal" role="dialog" aria-modal="true" aria-label="添加 WorkBuddy 账号"><header><h2>切换 / 添加 WorkBuddy 账号</h2>{ic('X',wbCancelAdd,'关闭')}</header><p>点“浏览器授权切换”：自动准备授权通道并退出当前 CLI 登录，在浏览器打开国内站授权页（支持微信扫码）；完成授权后本页自动识别真实账号并切换，<strong>无需终端和手动验证</strong>。</p>{wbState.gateway?.available?<p className="wbHint">已连接 CLI 授权通道{wbState.gateway.accountName?'（当前：'+wbState.gateway.accountName+'）':''}</p>:<p className="wbHint">授权通道未启动：点下方按钮会自动启动，无需其他操作。</p>}{wbAddErr&&<p className="wbErr" role="alert">{wbAddErr}</p>}<div className="actions end">{main(wbWaiting?'等待浏览器授权…':wbBusy?'正在验证授权…':'浏览器授权切换',wbBrowserAuth,'Check',wbWaiting||wbBusy)}</div><div className="actions wrap">{b('取消',wbCancelAdd,'bare')}</div></section></div>}</>
