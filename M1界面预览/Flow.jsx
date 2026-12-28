import React, { useState } from "react";
import { items, people, sites } from "./Gather.jsx";
import {
  Check,
  Plus,
  ChevronRight,
  ArrowRight,
  ArrowLeft,
  Bookmark,
  Layers,
  Sparkles,
  PenLine,
  ScanLine,
  Lightbulb,
  FolderOpen,
  CheckCircle2,
} from "lucide-react";
const angles = {
  4: "发梢上的识别符号",
  5: "从草图到成品的反差",
  6: "眼神里的情绪",
  7: "三色搭配",
  8: "眼镜线条的粗细",
  9: "不同角度下的角色",
};
const tags = [
  "画面方法",
  "观众问题",
  "我的想法",
  "开场钩子",
  "表达方式",
  "动效参考",
];
const src = (x) => items.find((i) => i[0] === x);
const pic = (x) => "assets/" + x + ".png";
export function useFlow() {
  const [d, set] = useState({
    stage: 0,
    id: 6,
    seen: [],
    bank: [],
    selected: [],
    drafts: {},
    ideas: [],
    brief: "",
    chosen: 0,
    focus: "全部",
    saved: [],
    round: 0,
  });
  return [d, (change) => set((old) => ({ ...old, ...change }))];
}
export default function Flow({
  d,
  patch,
  opts,
  begin,
  tabs,
  F,
  make,
  deep,
  portrait,
  children,
  clip,
}) {
  const { stage, id, bank, selected, ideas, chosen } = d;
  const records = bank.filter((r) => selected.includes(r.key));
  const source = src(id);
  const jump = (n, extra = {}) => {
    patch({ stage: n, ...extra });
    window.scrollTo(0, 0);
  };
  const entry = (n) => {
    if (n === 0) clip();
    else if (n === 1 && queue.length) begin(queue.includes(id) ? id : queue[0]);
    else jump(n);
  };
  const edit = (data) =>
    patch({ drafts: { ...d.drafts, [id]: { ...draft, ...data } } });
  const draft = d.drafts[id] || {
    values: [source[6], source[7], opts.notes?.[id] || ""],
    use: [0],
    tags: tags.slice(0, 3),
  };
  const toggle = (a, n) =>
    a.includes(n) ? a.filter((i) => i !== n) : [...a, n];
  const add = () => {
    const chosen = draft.use.filter((i) => draft.values[i].trim());
    if (!chosen.length) return F("请选择有内容的素材");
    const next = chosen.map((i) => ({
      key: id + "-" + i,
      id,
      tag: draft.tags[i],
      content: draft.values[i].trim(),
    }));
    jump(2, {
      bank: [
        ...next,
        ...bank.filter((r) => !next.some((q) => q.key === r.key)),
      ],
      selected: [...new Set([...selected, ...next.map((r) => r.key)])],
      focus: "全部",
    });
    F("已加入素材库 · 相同来源的同一项只保留一份");
  };
  function generate() {
    const a = records
      .map((x) => angles[x.id])
      .filter((v, i, all) => all.indexOf(v) === i);
    const key = a.join("和");
    const rows = [
      [
        "实操教程",
        "用" + key + "，让你的角色更容易被记住",
        "先给观众看最终画面，再用自己的素材逐步还原。",
      ],
      [
        "对比实验",
        "只改一个细节，角色会有什么不同？",
        "把「" + key + "」做成前后对照，让观众先猜再揭晓。",
      ],
      [
        "个人故事",
        "我为什么开始在意" + key + "？",
        "从一次真实的取舍讲起，补一段自己做决定时的经历。",
      ],
    ];
    const round = d.round % 3;
    jump(3, {
      round: d.round + 1,
      ideas: rows
        .map(([type, title, body]) => ({
          type,
          title,
          body:
            body +
            "\n" +
            records.map((x) => x.content).join("\n") +
            (d.brief ? "\n我的要求：" + d.brief : ""),
          refs: records,
        }))
        .slice(round)
        .concat(
          rows.slice(0, round).map(([type, title, body]) => ({
            type,
            title,
            body:
              body +
              "\n" +
              records.map((x) => x.content).join("\n") +
              (d.brief ? "\n我的要求：" + d.brief : ""),
            refs: records,
          })),
        ),
      chosen: 0,
    });
  }
  const q = ideas[chosen];
  function changeIdea(k, v) {
    patch({
      ideas: ideas.map((r, i) => (i === chosen ? { ...r, [k]: v } : r)),
    });
  }
  const stages = ["采集", "AI 拆解", "素材库", "选题台"];
  const queue = [...new Set([...(opts.picks ?? [6]), ...d.seen])];
  const bar = (
    <div className="flowbar">
      {stages.map((name, i) => (
        <React.Fragment key={name}>
          <button onClick={() => entry(i)} className={stage === i ? "on" : ""}>
            <span>0{i + 1}</span>
            {name}
            {i === 2 && <small>{bank.length}</small>}
          </button>
          <ChevronRight />
        </React.Fragment>
      ))}
      <button disabled={!q?.title.trim()} onClick={() => make(q)}>
        <PenLine />
        创作
      </button>
    </div>
  );
  const empty = (label, btn, fn) => (
    <section className="panel fempty">
      <Layers />
      <h2>{label}</h2>
      <button className="prime" onClick={fn}>
        {btn}
        <ArrowRight />
      </button>
    </section>
  );
  return (
    <>
      {bar}
      {stage === 0 ? (
        children
      ) : (
        <div className="fl">
          <div className="head">
            <div>
              <h1>{stages[stage]}</h1>
              <p>
                {
                  [
                    "",
                    "对照来源，挑出想用在自己作品里的部分。",
                    "选一条或多条素材，加上你的角度，再组合成选题。",
                    "先选一个角度，改成你自己的表达，再交给总管。",
                  ][stage]
                }
              </p>
            </div>
            <button className="line" onClick={() => entry(stage - 1)}>
              <ArrowLeft />
              {stage === 1 ? "回采集夹" : stages[stage - 1]}
            </button>
          </div>
          {stage === 1 && queue.length > 0 && (
            <div className="ysentry">
              <Sparkles />
              <div>
                <b>想学这位博主的创作风格？</b>
                <p>拆表达、视频风格和动效，提炼到我的个人画像。</p>
              </div>
              <button className="prime" onClick={() => deep(id)}>
                深度拆解
                <ArrowRight />
              </button>
              <button onClick={portrait}>我的画像</button>
            </div>
          )}
          {stage === 1 &&
            (queue.length ? (
              <div className="flcols">
                <section className="panel">
                  <div className="bar">
                    <b>采集来源</b>
                    <i />
                    <small>封面示意</small>
                  </div>
                  <select
                    aria-label="切换拆解作品"
                    value={id}
                    onChange={(e) => begin(+e.target.value)}
                  >
                    {queue.map((x) => (
                      <option key={x} value={x}>
                        {src(x)[1]}
                      </option>
                    ))}
                  </select>
                  <img className="fphoto" src={pic(id)} />
                  <p>
                    {sites[source[2]]} · {people[source[2]]}　♡ {source[4]}
                  </p>
                  <small>演示素材 · 未读取原片或真实评论</small>
                </section>
                <section className="panel">
                  <div className="bar">
                    <Sparkles className="green" />
                    <h2>拆解结果</h2>
                    <i />
                    <small>示例 · 可编辑</small>
                  </div>
                  {["画面里值得学什么", "观众想知道什么", "我想怎么用"].map(
                    (n, i) => (
                      <div
                        className={
                          "fpart " + (draft.use.includes(i) ? "picked" : "")
                        }
                        key={i}
                      >
                        <div className="bar">
                          <button
                            aria-pressed={draft.use.includes(i)}
                            onClick={() => edit({ use: toggle(draft.use, i) })}
                          >
                            <span className="fbox">
                              {draft.use.includes(i) && <Check />}
                            </span>
                            {n}
                          </button>
                          <i />
                          <select
                            aria-label={"素材标签" + i}
                            value={draft.tags[i]}
                            onChange={(e) =>
                              edit({
                                tags: draft.tags.map((v, k) =>
                                  k === i ? e.target.value : v,
                                ),
                              })
                            }
                          >
                            {tags.map((t) => (
                              <option key={t}>{t}</option>
                            ))}
                          </select>
                        </div>
                        <textarea
                          aria-label={n}
                          value={draft.values[i]}
                          placeholder="例如：只借用画面节奏，故事换成我自己的。"
                          onChange={(e) =>
                            edit({
                              values: draft.values.map((v, k) =>
                                k === i ? e.target.value : v,
                              ),
                              use: [...new Set([...draft.use, i])],
                            })
                          }
                        />
                      </div>
                    ),
                  )}
                  <div className="bar">
                    <small>
                      已选{" "}
                      {draft.use.filter((i) => draft.values[i].trim()).length}{" "}
                      项
                    </small>
                    <i />
                    <button className="prime" onClick={add}>
                      <Plus />
                      加入素材库
                    </button>
                  </div>
                </section>
              </div>
            ) : (
              empty("先采集一条感兴趣的作品", "去找灵感", () => entry(0))
            ))}
          {stage === 2 &&
            (bank.length ? (
              <div className="flcols reverse">
                <div>
                  {tabs(
                    ["全部", ...new Set(bank.map((x) => x.tag))],
                    d.focus,
                    (n) => patch({ focus: n }),
                  )}
                  {bank
                    .filter((x) => d.focus === "全部" || x.tag === d.focus)
                    .map((r) => (
                      <section
                        className={
                          "panel frow " +
                          (selected.includes(r.key) ? "picked" : "")
                        }
                        key={r.key}
                      >
                        <button
                          className="fsel"
                          aria-pressed={selected.includes(r.key)}
                          onClick={() =>
                            patch({ selected: toggle(selected, r.key) })
                          }
                        >
                          <span className="fbox">
                            {selected.includes(r.key) && <Check />}
                          </span>
                          <img src={pic(r.id)} />
                          <div>
                            <small>{r.tag}</small>
                            <p>{r.content}</p>
                          </div>
                        </button>
                        <button className="flink" onClick={() => begin(r.id)}>
                          来源 · {src(r.id)[1]} <ChevronRight />
                        </button>
                      </section>
                    ))}
                  <button
                    className="line"
                    onClick={() => {
                      clip("找灵感");
                      window.scrollTo(0, 0);
                    }}
                  >
                    <Plus />
                    继续采集
                  </button>
                </div>
                <section className="panel fside">
                  <div className="bar">
                    <Layers />
                    <h2>组合素材</h2>
                    <i />
                    <small>已选 {records.length} 条</small>
                  </div>
                  {records.map((r) => (
                    <article key={r.key}>
                      <small>{r.tag}</small>
                      <p>{r.content}</p>
                    </article>
                  ))}
                  <h3>你的创作方向</h3>
                  <textarea
                    value={d.brief}
                    onChange={(e) => patch({ brief: e.target.value })}
                    placeholder="例如：讲给第一次做个人 IP 的人听…"
                  />
                  <button
                    className="prime"
                    disabled={!records.length}
                    onClick={generate}
                  >
                    <Sparkles />
                    生成选题
                  </button>
                  <small>模拟生成 3 个角度 · 不调用模型</small>
                </section>
              </div>
            ) : (
              empty("还没有入库的素材", "去 AI 拆解", () => entry(1))
            ))}
          {stage === 3 &&
            (q ? (
              <div className="flcols">
                <div>
                  {ideas.map((r, i) => (
                    <button
                      className={
                        "panel fidea " + (i === chosen ? "picked" : "")
                      }
                      key={i}
                      onClick={() => patch({ chosen: i })}
                    >
                      <small>
                        0{i + 1}　{r.type}
                      </small>
                      <h3>{r.title}</h3>
                    </button>
                  ))}
                  <button className="line" onClick={() => jump(2)}>
                    调整素材组合
                  </button>
                </div>
                <section className="panel fside">
                  <div className="bar">
                    <Lightbulb className="orange" />
                    <h2>我的选题</h2>
                    <i />
                    <small>示例候选</small>
                  </div>
                  <p>选题标题</p>
                  <input
                    value={q.title}
                    onChange={(e) => changeIdea("title", e.target.value)}
                  />
                  <p>创作思路与要求</p>
                  <textarea
                    className="long"
                    value={q.body}
                    onChange={(e) => changeIdea("body", e.target.value)}
                  />
                  <h3>引用素材 · {q.refs.length}</h3>
                  {q.refs.map((r) => (
                    <button
                      key={r.key}
                      className="flink"
                      onClick={() => begin(r.id)}
                    >
                      {r.tag} · {src(r.id)[1]} <ChevronRight />
                    </button>
                  ))}
                  <button
                    className="prime"
                    disabled={!q.title.trim()}
                    onClick={() => make(q)}
                  >
                    确认选题，进入创作
                    <ArrowRight />
                  </button>
                </section>
              </div>
            ) : (
              empty("从素材库组合你的第一个选题", "去素材库", () => entry(2))
            ))}
        </div>
      )}
    </>
  );
}
