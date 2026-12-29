const send=()=>{
 const text=(s.chatInput||'').trim()
 if(!text)return toast('先写或说点什么')
 const at=s.returnTo||23,kind=s.chatMode??1
 if(kind){addOpinion(text,at,s.chatScope?{scope:s.chatScope}:{});set({chatInput:'',chatScope:''})}
 else set({chat:[...s.chat,{me:true,text},{text:'演示回复：当前环节为'+stageName(at)+'，本作品有 '+context.refs.length+' 条引用。此处未接入真实对话模型。'}],chatInput:'',chatScope:''})
}
return <>{title('跟总管说','当前环节 · '+intentLabel(s.returnTo||23,s.intentContext||{})+'　/　只对这条作品生效',actions(b('返回当前步骤',()=>returnIntent({step:s.returnTo||23,...s.intentContext})),main('变更预览',22,'Eye')))}
<div className="split"><div className="stack">
{box('这次想做什么',<div className="stack">
{actions(b('普通询问',()=>set({chatMode:0}),s.chatMode===0?'soft':''),b('补充我的想法',()=>set({chatMode:1}),s.chatMode!==0?'soft':''))}
<label>口述转写、初稿或想法<textarea value={s.chatInput||''} placeholder="例如，开头改成两只蓝杯子，结尾原样。" onChange={e=>set({chatInput:e.target.value})} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();send()}}}/></label>
{actions(b('开始录音',()=>ask('模拟口述','校对转写文本 · 不访问麦克风',v=>set({chatInput:v,chatMode:1}),s.chatInput||'开头用两只蓝杯子作对比，结尾原样。','带入输入框'),'','Mic'),b('添加原稿',()=>ask('添加原稿','粘贴内容',v=>set({chatInput:[s.chatInput,v].filter(Boolean).join('\n')})),'bare','Paperclip'),main('发送',send,'Send'))}
</div>)}
{box('本次会话',<div className="stack">{!s.chat.length&&<p>确认前不会改稿。可以连续补充，每一条都能单独查看和取舍。</p>}{s.chat.map((m,i)=><div key={i} className={m.me?'callout':''}><small>{m.me?'我':'总管'}</small>{m.text}</div>)}{b('去变更预览',22,'soft','Eye')}</div>)}
</div><div className="stack">{attached()}{box('本次意见',s.opinions.map((o,i)=>row(o.clean,o.status,b('查看',()=>go(22,{opCur:i})))))}</div></div></>
