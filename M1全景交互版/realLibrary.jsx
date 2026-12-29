import React, { useState, useEffect } from 'react';
const api = async (p, b) => {
  const r = await fetch(p, b ? { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Ye17-Workbench': '1' }, body: JSON.stringify(b) } : {});
  const d = await r.json();
  if (!r.ok) throw Error(d.error || '请求失败');
  return d;
};
const PLATFORMS = ['抖音', '小红书', 'B站', '视频号', '公众号', '其他'];
const KINDS = ['观点', '方法', '案例', '原话', '参考'];
const SOURCE_KINDS = ['B站', '抖音', '小红书', '视频号', '公众号'];
function Msg({ text }) { return text ? <div className="notice" role="alert">{text}</div> : null; }
function busyAct(setBusy, setMsg, fn) {
  return async () => {
    setBusy(true); setMsg('');
    try { await fn(); } catch (e) { setMsg(e.message); } finally { setBusy(false); }
  };
}

/* ============ 采集 · 来源登记（P07） ============ */
function detectSharePlatform(text) {
  const m = /https?:\/\/([A-Za-z0-9.-]+)/.exec(text || '');
  if (!m) return '';
  const host = m[1].toLowerCase();
  const is = d => host === d || host.endsWith('.' + d);
  if (is('douyin.com') || is('iesdouyin.com')) return '抖音';
  if (is('xiaohongshu.com') || is('xhslink.com')) return '小红书';
  if (is('bilibili.com') || is('b23.tv')) return 'B站';
  if (host === 'mp.weixin.qq.com') return '公众号';
  if (host === 'channels.weixin.qq.com') return '视频号';
  return '';
}
export function RealCollect({ go }) {
  const [sources, setSources] = useState([]), [materials, setMaterials] = useState([]), [form, setForm] = useState({ title: '', url: '', platform: '抖音', note: '' });
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState('');
  const load = async () => { try { const d = await api('/api/materials'); setSources(d.sources); setMaterials(d.materials); } catch (e) { setMsg('读取失败：' + e.message); } };
  useEffect(() => { load(); }, []);
  const add = busyAct(setBusy, setMsg, async () => { await api('/api/source/add', form); setForm({ title: '', url: '', platform: form.platform, note: '' }); await load(); setMsg('已登记到本机采集来源。'); });
  const remove = id => busyAct(setBusy, setMsg, async () => { await api('/api/source/remove', { id }); await load(); setMsg('已删除来源登记；已生成的素材不受影响。'); })();
  const toMaterial = s => busyAct(setBusy, setMsg, async () => { await api('/api/material/add', { text: s.title + (s.note ? '：' + s.note : ''), kind: '参考', sourceId: s.id }); await load(); setMsg('已存为参考素材，可在素材库组合。'); })();
  const fromSource = id => materials.filter(m => m.sourceId === id).length;
  const onUrl = e => { const v = e.target.value; const p = detectSharePlatform(v); setForm(f => ({ ...f, url: v, platform: p || f.platform })); };
  return <>
    <div className="callout"><strong>真实工作区 · 采集来源</strong> · 这里只在本机登记你找到的来源（标题、链接、备注），不自动抓取、不下载平台内容，也不联网校验链接。可以整段粘贴分享口令，会自动取出里面的链接。</div>
    <header className="studioHead"><div><h1>采集 · 来源登记</h1><p>把刷到的好内容记下来，再带到素材库组合。</p></div><div className="actions"><button onClick={() => go(14)}>素材库</button><button onClick={() => go(4)}>作品中心</button></div></header>
    <Msg text={msg} />
    <div className="split">
      <section className="box"><header><h3>已登记来源 · {sources.length}</h3></header>
        {sources.length ? sources.map(s => <div className="reviewItem" key={s.id}>
          <div className="grow"><strong>{s.title}</strong><small>{s.platform} · {s.url || '未填链接'} · {fromSource(s.id) ? '已生成 ' + fromSource(s.id) + ' 条参考素材' : '尚未生成素材'}</small>{s.note && <p style={{ whiteSpace: 'pre-wrap' }}>{s.note}</p>}</div>
          <div className="actions"><button disabled={busy} onClick={() => toMaterial(s)}>存为参考素材</button><button disabled={busy} onClick={() => remove(s.id)}>删除</button></div>
        </div>) : <p>还没有登记来源。</p>}
      </section>
      <section className="box"><header><h3>登记一个来源</h3></header><div className="stack">
        <label>来源标题<input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="留空则从分享口令里截取" /></label>
        <label>平台<select value={form.platform} onChange={e => setForm({ ...form, platform: e.target.value })}>{PLATFORMS.map(x => <option key={x}>{x}</option>)}</select></label>
        <label>链接或分享口令（可选）<input value={form.url} onChange={onUrl} placeholder="粘贴 https:// 链接，或整段粘贴抖音/小红书分享口令" /></label>
        <label>备注（可选）<textarea value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} placeholder="这条内容值得借鉴的点" /></label>
        <small>整段粘贴也能用：只取里面第一个链接存库，平台按域名识别，标题留空时自动截取；仍然只在本机登记、不联网。</small>
        <button className="primary" disabled={busy || (!form.title.trim() && !form.url.trim())} onClick={add}>登记来源</button>
      </div></section>
    </div>
  </>;
}

/* ============ 素材库与组合（P14） ============ */
export function RealMaterials({ go }) {
  const [materials, setMaterials] = useState([]), [combos, setCombos] = useState([]), [sources, setSources] = useState([]);
  const [form, setForm] = useState({ text: '', kind: '观点', note: '', sourceId: '' });
  const [basket, setBasket] = useState([]), [audience, setAudience] = useState(''), [angle, setAngle] = useState('');
  const [edit, setEdit] = useState(null), [busy, setBusy] = useState(false), [msg, setMsg] = useState('');
  const load = async () => {
    try {
      const d = await api('/api/materials');
      setMaterials(d.materials); setCombos(d.combos); setSources(d.sources);
      const ids = new Set(d.materials.map(m => m.id));
      setBasket(b => b.filter(id => ids.has(id)));
    } catch (e) { setMsg('读取失败：' + e.message); }
  };
  useEffect(() => { load(); }, []);
  const add = busyAct(setBusy, setMsg, async () => {
    await api('/api/material/add', { text: form.text, kind: form.kind, note: form.note, sourceId: form.sourceId || undefined });
    setForm({ text: '', kind: form.kind, note: '', sourceId: '' }); await load(); setMsg('已加入素材库。');
  });
  const remove = id => busyAct(setBusy, setMsg, async () => { await api('/api/material/remove', { id }); await load(); setMsg('已删除素材；已保存的组合快照保持不变。'); })();
  const saveEdit = busyAct(setBusy, setMsg, async () => { await api('/api/material/update', { id: edit.id, text: edit.text, kind: edit.kind, note: edit.note }); setEdit(null); await load(); setMsg('素材已更新。'); });
  const toggleBasket = id => setBasket(b => b.includes(id) ? b.filter(x => x !== id) : [...b, id]);
  const saveCombo = busyAct(setBusy, setMsg, async () => {
    await api('/api/combo/save', { materialIds: basket, audience, angle });
    setBasket([]); setAudience(''); setAngle(''); await load(); setMsg('已保存组合快照；素材后续修改不影响已保存的组合。');
  });
  const removeCombo = id => busyAct(setBusy, setMsg, async () => { await api('/api/combo/remove', { id }); await load(); setMsg('已删除组合。'); })();
  const sourceName = id => sources.find(s => s.id === id)?.title;
  return <>
    <div className="callout"><strong>真实工作区 · 素材库</strong> · 素材、组合篮和已保存的组合保存在本机；参考素材仅供借鉴，不代表本人经历。</div>
    <header className="studioHead"><div><h1>素材库与多选组合</h1><p>勾选能用的素材，写清给谁看和你的角度，保存成组合。</p></div><div className="actions"><button onClick={() => go(7)}>采集来源</button><button onClick={() => go(4)}>作品中心</button></div></header>
    <Msg text={msg} />
    <div className="split">
      <div className="stack">
        <section className="box"><header><h3>新建本人素材</h3></header><div className="stack">
          <label>素材内容<textarea value={form.text} onChange={e => setForm({ ...form, text: e.target.value })} placeholder="一句观点、一个方法或一段亲身经历" /></label>
          <div className="realRow">
            <label>类型<select value={form.kind} onChange={e => setForm({ ...form, kind: e.target.value })}>{KINDS.map(k => <option key={k}>{k}</option>)}</select></label>
            <label>来自来源（可选）<select value={form.sourceId} onChange={e => setForm({ ...form, sourceId: e.target.value })}><option value="">不关联</option>{sources.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}</select></label>
          </div>
          <label>备注（可选）<input value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} placeholder="使用时的提醒" /></label>
          <button className="primary" disabled={busy || !form.text.trim()} onClick={add}>加入素材库</button>
        </div></section>
        <section className="box"><header><h3>素材 · {materials.length}</h3></header>
          {materials.length ? materials.map(m => <article className="realItem" key={m.id}>
            {edit && edit.id === m.id ? <div className="stack">
              <label>素材内容<textarea value={edit.text} onChange={e => setEdit({ ...edit, text: e.target.value })} /></label>
              <div className="realRow">
                <label>类型<select value={edit.kind} onChange={e => setEdit({ ...edit, kind: e.target.value })}>{KINDS.map(k => <option key={k}>{k}</option>)}</select></label>
                <label>备注<input value={edit.note} onChange={e => setEdit({ ...edit, note: e.target.value })} /></label>
              </div>
              <div className="actions"><button className="primary" disabled={busy || !edit.text.trim()} onClick={saveEdit}>保存修改</button><button disabled={busy} onClick={() => setEdit(null)}>取消</button></div>
            </div> : <>
              <header><span className="tag">{m.kind}</span><div className="actions"><button disabled={busy} className={basket.includes(m.id) ? 'soft' : ''} onClick={() => toggleBasket(m.id)}>{basket.includes(m.id) ? '移出组合' : '加入组合'}</button><button disabled={busy} onClick={() => setEdit({ id: m.id, text: m.text, kind: m.kind, note: m.note })}>编辑</button><button disabled={busy} onClick={() => remove(m.id)}>删除</button></div></header>
              <p style={{ whiteSpace: 'pre-wrap' }}>{m.text}</p>
              <small>{m.sourceId && sourceName(m.sourceId) ? '来自来源 · ' + sourceName(m.sourceId) : '本人素材'}{m.note ? ' · 备注：' + m.note : ''}</small>
            </>}
          </article>) : <p>还没有素材。可在左侧新建，或先去采集页登记来源并“存为参考素材”。</p>}
        </section>
      </div>
      <div className="stack">
        <section className="box"><header><h3>组合篮 · {basket.length} 条</h3></header><div className="stack">
          {basket.length ? basket.map(id => { const m = materials.find(x => x.id === id); return m ? <div className="reviewItem" key={id}><div className="grow"><strong style={{ fontWeight: 500 }}>{m.text}</strong><small>{m.kind}</small></div><button disabled={busy} onClick={() => toggleBasket(id)}>移出</button></div> : null; }) : <p>从左侧素材点“加入组合”。</p>}
          <label>给谁看（可选）<input value={audience} onChange={e => setAudience(e.target.value)} placeholder="刚开始学摄影的上班族" /></label>
          <label>我的角度<textarea value={angle} onChange={e => setAngle(e.target.value)} placeholder="这次你想怎么讲？" /></label>
          <button className="primary" disabled={busy || !basket.length || !angle.trim()} onClick={saveCombo}>保存组合</button>
        </div></section>
        <section className="box"><header><h3>已保存组合 · {combos.length}</h3></header>
          {combos.length ? combos.map(c => <article className="realItem" key={c.id}>
            <header><strong>{c.audience || '未写受众'}</strong><button disabled={busy} onClick={() => removeCombo(c.id)}>删除</button></header>
            <p style={{ whiteSpace: 'pre-wrap' }}>{c.angle}</p>
            <small>选材 {c.items.length} 条：{c.items.map(x => x.text).join('；')}</small>
          </article>) : <p>还没有保存的组合。</p>}
        </section>
      </div>
    </div>
  </>;
}

/* ============ 发布准备与成片登记（P28） ============ */
const EMPTY = { title: '', body: '', summary: '', tags: '', pinned: '', link: '' };
export function RealRelease({ go }) {
  const [works, setWorks] = useState([]), [workId, setWorkId] = useState(() => sessionStorage.getItem('realWork') || '');
  const [data, setData] = useState(null), [platform, setPlatform] = useState('B站'), [form, setForm] = useState(EMPTY);
  const [video, setVideo] = useState(''), [url, setUrl] = useState(''), [busy, setBusy] = useState(false), [msg, setMsg] = useState('');
  const load = async (wid) => {
    try {
      const w = await api('/api/works'); setWorks(w.works);
      const id = wid ?? workId; if (!id) { setData(null); return; }
      const r = await api('/api/release?work=' + encodeURIComponent(id)); setData(r);
    } catch (e) { setMsg('读取失败：' + e.message); }
  };
  useEffect(() => { load(); }, [workId]);
  useEffect(() => {
    if (!data) return; const d = data.drafts?.[platform];
    setForm(d ? { title: d.title, body: d.body, summary: d.summary, tags: d.tags, pinned: d.pinned, link: d.link } : EMPTY);
  }, [data, platform]);
  const pick = id => { sessionStorage.setItem('realWork', id); setWorkId(id); setMsg(''); setPlatform('B站'); };
  const draft = data?.drafts?.[platform] || null;
  const canEdit = !!data?.current;
  const run = fn => { setBusy(true); setMsg(''); (async () => { try { await fn(); } catch (e) { setMsg(e.message); } finally { setBusy(false); } })(); };
  const saveDraft = () => run(async () => { await api('/api/release/draft', { work: workId, platform, ...form }); await load(); setMsg('已保存本平台材料，请重新核对。'); });
  const toggleCheck = () => run(async () => { await api('/api/release/check', { work: workId, platform, checked: !draft.checked }); await load(); setMsg(draft.checked ? '已取消本平台核对。' : '已标记本平台材料已核对。'); });
  const saveVideo = () => run(async () => { await api('/api/release/video', { work: workId, path: video }); setVideo(''); await load(); setMsg('已登记成片；请重新核对各平台材料。'); });
  const addPublish = () => run(async () => { await api('/api/release/publish', { work: workId, platform, url }); setUrl(''); await load(); setMsg('已登记发布链接（仅本机记录，不会代为发布）。'); });
  const assemble = () => run(async () => { const p = await api('/api/release/package', { work: workId }); await load(); setMsg('已组装发布包 ' + p.number + '：写入 作品/' + workId.slice(0, 8) + '…/06_发布包/ 并保存快照。'); });
  const head = <header className="studioHead"><div><h1>发布准备与成片登记</h1><p>本人定稿后，在各平台材料里核对文案、封面与成片，再组装本机发布包。</p></div><div className="actions"><button onClick={() => go(27)}>版本验收</button><button onClick={() => go(4)}>作品中心</button></div></header>;
  if (!workId) return <>
    <div className="callout"><strong>真实工作区 · 发布准备</strong> · 只在本机登记与组装，不登录平台、不上传、不代发。</div>{head}<Msg text={msg} />
    <section className="box"><header><h3>选择真实作品</h3></header>{works.length ? <div className="stack">{works.map(w => <div className="reviewItem" key={w.id}><div className="grow"><strong>{w.title}</strong><small>{w.confirmed ? '已定稿' : w.current ? '已验收，待定稿' : '创作中'}</small></div><button onClick={() => pick(w.id)}>准备发布</button></div>)}</div> : <><p>还没有真实作品。</p><button onClick={() => go(5)}>新建作品</button></>}</section>
  </>;
  return <>
    <div className="callout"><strong>真实工作区 · 发布准备</strong> · 只在本机登记与组装（写入 06_发布包 快照），不登录平台、不上传、不代发。</div>
    {head}<Msg text={msg} />
    <div className="box"><div className="actions">
      <label style={{ flex: '1 1 220px' }}>当前真实作品<select value={workId} onChange={e => pick(e.target.value)}>{works.map(w => <option key={w.id} value={w.id}>{w.title}{w.confirmed ? ' · 已定稿' : ' · 未定稿'}</option>)}</select></label>
      {data && <span className={'tag ' + (data.confirmed ? '' : 'amber')}>{data.confirmed ? '定稿版本 ' + data.confirmed.slice(0, 8) : '尚未定稿'}</span>}
    </div></div>
    {data && !data.current && <div className="notice">{data.confirmError === '尚未本人定稿' ? '当前作品尚未本人定稿：请先在版本验收中通过并本人确认定稿，定稿后才能保存、核对和组装发布材料。' : '定稿版本需重新核对：' + data.confirmError}{' '}<button onClick={() => go(27)}>去版本验收</button></div>}
    {data && <>
      <div className="tabs" role="tablist" aria-label="发布平台">{data.platforms.map(p => <button key={p} role="tab" aria-selected={platform === p} className={platform === p ? 'soft' : 'bare'} onClick={() => { setPlatform(p); setMsg(''); }}>{p} · {data.missing[p]}</button>)}</div>
      <div className="split">
        <section className="box"><header><h3>{platform} · 发布材料</h3><span className="tag gray">{data.missing[platform]}</span></header><div className="stack">
          {draft?.virtual && <div className="notice">以下为根据定稿版本自动带入的草稿，尚未保存。修改后点“保存本平台材料”。</div>}
          {draft?.stale && <div className="notice">这是旧定稿 v{(draft.version || '').slice(0, 8)} 的手改内容，与当前定稿不一致，请重新保存覆盖。</div>}
          <label>标题<input disabled={!canEdit || busy} value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></label>
          {platform === '公众号' && <label>文章摘要<input disabled={!canEdit || busy} value={form.summary} onChange={e => setForm({ ...form, summary: e.target.value })} /></label>}
          <label>正文<textarea disabled={!canEdit || busy} value={form.body} onChange={e => setForm({ ...form, body: e.target.value })} style={{ minHeight: 200 }} /></label>
          <div className="realRow">
            <label>标签 / 话题<input disabled={!canEdit || busy} value={form.tags} onChange={e => setForm({ ...form, tags: e.target.value })} /></label>
            <label>置顶评论候选<input disabled={!canEdit || busy} value={form.pinned} onChange={e => setForm({ ...form, pinned: e.target.value })} /></label>
          </div>
          <label>相关链接（可选）<input disabled={!canEdit || busy} value={form.link} onChange={e => setForm({ ...form, link: e.target.value })} placeholder="https://..." /></label>
          <div className="actions">
            <button disabled={!canEdit || busy || !form.title.trim() || !form.body.trim()} onClick={saveDraft}>保存本平台材料</button>
            <button className={draft?.checked ? 'soft' : ''} disabled={!canEdit || busy || !draft || draft.virtual || draft.stale} onClick={toggleCheck}>{draft?.checked ? '已核对本平台材料（点击取消）' : '标记已核对本平台材料'}</button>
          </div>
          <small>核对以最近一次保存为准；修改内容或更换成片后需重新核对。封面与成片尺寸、规则请按对应渠道自行检查。</small>
        </div></section>
        <div className="stack">
          <section className="box"><header><h3>定稿封面</h3></header>{data.confirmed ? <img alt="定稿封面" className="realCover" src={'/api/file?version=' + encodeURIComponent(data.confirmed) + '&name=' + encodeURIComponent('封面.png')} /> : <p>定稿后显示。</p>}</section>
          <section className="box"><header><h3>成片与发布包</h3></header><div className="stack">
            <div className="actions">
              <label style={{ flex: '1 1 160px' }}>本机成片文件名或路径<input disabled={!canEdit || busy} value={video} onChange={e => setVideo(e.target.value)} placeholder="例如：成片-v2.mp4" /></label>
              <button disabled={!canEdit || busy || !video.trim()} onClick={saveVideo}>登记成片</button>
            </div>
            <small>{data.video ? '成片 · ' + data.video.path + ' · ' + (data.video.version === data.confirmed ? '当前定稿' : '旧定稿 ' + (data.video.version || '').slice(0, 8) + '，需重新关联') : '尚未登记成片'}</small>
            <button className="primary" disabled={!data.ready || busy} onClick={assemble}>生成发布包</button>
            <small>{data.ready ? '五个平台均已核对，可组装。' : '五个平台都标记“已核对”后才可组装。'}</small>
            {data.packages.length > 0 && <div className="stack">{data.packages.slice().reverse().map(p => <details key={p.id} className="realPkg"><summary>发布包 {p.number} · 定稿 v{p.version.slice(0, 8)} · {p.at}</summary><div className="stack">{p.channels.map(c => <div key={c.platform}><strong>{c.platform}</strong><p style={{ whiteSpace: 'pre-wrap' }}>{c.title}</p><small>{c.body.slice(0, 200)}{c.body.length > 200 ? '…' : ''}</small></div>)}<small>{p.video ? '成片 · ' + p.video.path : '组装时未登记当前定稿成片'}</small></div></details>)}</div>}
          </div></section>
          <section className="box"><header><h3>登记发布链接 · {platform}</h3></header><div className="stack">
            <div className="actions">
              <label style={{ flex: '1 1 160px' }}>本人发布后的链接<input disabled={!canEdit || busy} value={url} onChange={e => setUrl(e.target.value)} placeholder="粘贴已发布作品的链接" /></label>
              <button disabled={!canEdit || busy || !url.trim()} onClick={addPublish}>登记链接</button>
            </div>
            {data.records.length ? data.records.map((r, i) => <div className="callout" key={i}><strong>{r.platform} · 定稿 v{r.version.slice(0, 8)}</strong>{'\n'}{r.url}</div>) : <small>还没有登记发布记录。登记只记录本人手动发布后的链接，本工具不会代为发布。</small>}
          </div></section>
        </div>
      </div>
    </>}
  </>;
}
