import React, { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Check,
  Play,
  RefreshCw,
  Sparkles,
  Mic,
  Clapperboard,
  Palette,
  Layers,
  ScanLine,
  Bookmark,
  UserRound,
  CheckCircle2,
  History,
} from "lucide-react";
import { items, people, sites } from "./Gather.jsx";
const src = (id) => items.find((i) => i[0] === id);
const image = (n) => "assets/" + n + ".png";
const titles = ["表达方式", "视频风格", "动效设计", "叙事结构", "镜头节奏"];
const targets = [
  "表达画像",
  "审美画像",
  "动效与镜头",
  "创作方法",
  "视频制作模板",
];
const icons = [Mic, Palette, ScanLine, Layers, Clapperboard];
const jobs = ["口播润色", "封面设计", "动效编排", "文案创作", "分镜设计"];
const names = [
  "先问一个具体问题",
  "暖色主调，留出焦点",
  "跟随口播逐个标注",
  "结果先行，再讲过程",
  "全景交代，特写解释",
];
const subjects = [
  "发梢上的 17",
  "纸上的草图",
  "眼神的变化",
  "发梢那一点绿",
  "眼镜的线条",
  "角色的侧面",
];
const rules = [
  "开头用一句短问句，请观众先观察画面。停一下再解释，避免连续反问。",
  "用暖白做底，深棕排字。只用一个暖橙色重点，给我的 IP 留出完整轮廓。",
  "说到关键词时，描边从左向右出现。视线停稳再淡出，下一处标注不要抢先出现。",
  "先亮出最终形象，再倒回草稿讲一次选择。结尾回到同一画面，点明变化。",
  "先用全景建立位置，再切一个细节特写。回到全景时保留同一视线方向。",
];
const scopeList = ["想尝试", "用于教程", "全部作品"];
const sample = (id, i) =>
  [
    "你第一眼就看到" + subjects[id - 4] + "了吗？",
    "暖白画布上只强调「" + subjects[id - 4] + "」，人物与标题分居两侧。",
    "念到「" + subjects[id - 4] + "」才出现高亮，解释结束后收起。",
    "先展示成品里的" + subjects[id - 4] + "，再回看它最初的样子。",
    "先看角色全身，再切到" + subjects[id - 4] + "，最后回到全景。",
  ][i];
const facts = [
  "开场用一个可直接观察的问题引导注意，先让观众猜，再给答案。",
  "把人物与标题分开，明暗差异集中在一个重点，背景尽量安静。",
  "一个词触发一次标注，出现、停留、消失三段与讲解同步。",
  "先看变化后的结果，再按步骤回溯，在结尾完成对照。",
  "主画面交代位置，细节镜头接住讲解，最后切回全貌。",
];
const stamp = [
  "00:00 – 00:04",
  "00:04 – 00:09",
  "00:09 – 00:12",
  "00:12 – 00:24",
  "00:24 – 00:30",
];
export function useStyle() {
  const [data, update] = useState({
    id: 5,
    tab: 0,
    step: 0,
    drafts: {},
    assets: [],
    log: [],
    index: 0,
  });
  return [data, (p) => update((old) => ({ ...old, ...p }))];
}
export function StylePage({ data, change, deep, back, trial, opts, F }) {
  const { id, tab, step, assets, drafts, log } = data;
  const [replay, play] = useState(0),
    [filter, filterBy] = useState("全部");
  const source = src(id),
    key = (i) => id + "-" + i;
  const draft = (i) =>
    drafts[key(i)] ||
    assets.find((r) => r.key === key(i)) || {
      id,
      key: key(i),
      i,
      title: names[i],
      rule: rules[i],
      demo: sample(id, i),
      scope: scopeList[0],
      picked: false,
    };
  const patch = (i, v) =>
    change({ drafts: { ...drafts, [key(i)]: { ...draft(i), ...v } } });
  const selected = titles.map((_, i) => draft(i)).filter((x) => x.picked);
  const row = draft(tab),
    Icon = icons[tab];
  const jump = (step, extra = {}) => {
    change({ step, ...extra });
    window.scrollTo(0, 0);
  };
  const [view, setView] = useState(false);
  const sels = [
    ...new Set([
      id,
      ...(opts.picks ?? [6]),
      ...Object.values(drafts).map((x) => x.id),
    ]),
  ];
  const save = () => {
    if (
      !selected.length ||
      selected.some((r) => !r.rule.trim() || !r.demo.trim())
    )
      return F("请补全选中方法的规则和试用示例");
    const others = assets.filter((r) => !selected.some((x) => r.key === x.key));
    const next = [...selected.map((r) => ({ ...r, picked: false })), ...others];
    jump(2, {
      assets: next,
      log: [
        {
          label: "从《" + source[1] + "》确认 " + selected.length + " 项",
          before: assets,
        },
        ...log,
      ],
      drafts: Object.fromEntries(
        Object.entries(drafts).filter(([key, r]) => r.id !== id),
      ),
    });
    filterBy("全部");
    setView(false);
  };
  const status = (r, scope) => {
    const next = assets.map((a) => (a.key === r.key ? { ...a, scope } : a));
    change({
      assets: next,
      log: [{ label: r.title + " → " + scope, before: assets }, ...log],
      drafts: Object.fromEntries(
        Object.entries(drafts).filter(([key, r]) => r.id !== id),
      ),
    });
  };

  return (
    <div className="ys">
      <div className="ysnav">
        <button onClick={() => back(id)}>
          <ArrowLeft />
          内容拆解
        </button>
        <i />
        {["深度拆解", "提炼成我的", "个人画像"].map((t, i) => (
          <React.Fragment key={t}>
            <button
              className={step === i ? "on" : ""}
              disabled={i === 1 && !selected.length}
              onClick={() => jump(i)}
            >
              <b>0{i + 1}</b>
              {t}
            </button>
            {i < 2 && <ChevronRight />}
          </React.Fragment>
        ))}
        <i />
      </div>
      <div className="head">
        <div>
          <h1>
            {
              [
                "从喜欢的作品里学什么？",
                "换成我的内容，试一试",
                "我的创作画像",
              ][step]
            }
          </h1>
          <p>
            {
              [
                "挑选想学的部分，保留自己的声音与 IP。",
                "编辑规则，指定适用范围。默认只存为「想尝试」。",
                "参考给我方向，自己做过的选择才是长期偏好的依据。",
              ][step]
            }
          </p>
        </div>
        {step === 0 ? (
          <button
            className="prime"
            disabled={!selected.length}
            onClick={() => jump(1)}
          >
            提炼成我的 · {selected.length} 项<ArrowRight />
          </button>
        ) : step === 1 ? (
          <button className="prime" onClick={save}>
            <Check />
            确认加入个人资产
          </button>
        ) : (
          <button className="line" onClick={() => setView(!view)}>
            <History />
            {view ? "返回画像" : "修订记录"} · {log.length}
          </button>
        )}
      </div>
      {step === 0 ? (
        <div className="ysgrid">
          <section className="panel">
            <div className="bar">
              <b>参考作品</b>
              <i />
              <small>演示样本</small>
            </div>
            <select
              aria-label="参考作品"
              value={id}
              onChange={(e) => deep(+e.target.value)}
            >
              {sels.map((x) => (
                <option value={x} key={x}>
                  {src(x)[1]}
                </option>
              ))}
            </select>
            <img className="yscover" src={image(id)} />
            <p>
              {people[source[2]]} · {sites[source[2]]}
            </p>
            <small>
              封面来自新版 IP
              全案。以下时间、讲法和动效均为模拟拆解，未分析真实博主。
            </small>
            {opts.notes?.[id] && (
              <article>我喜欢的部分 · {opts.notes[id]}</article>
            )}
          </section>
          <section className="panel">
            <div className="ysdims">
              {titles.map((x, i) => (
                <button
                  key={x}
                  className={i === tab ? "on" : ""}
                  onClick={() => change({ tab: i })}
                >
                  {React.createElement(icons[i])}
                  {x}
                  {draft(i).picked && <CheckCircle2 />}
                </button>
              ))}
            </div>
            <div className="ysfact">
              <div className="bar">
                <Icon />
                <h2>{names[tab]}</h2>
                <i />
                <small>{stamp[tab]}</small>
              </div>
              <p>{facts[tab]}</p>
              {tab === 2 ? (
                <div className="ysmotion" key={replay}>
                  <img src={image(1)} />
                  <div>
                    <small>动效示意 · 非原片</small>
                    <h3>
                      注意看 <mark>{subjects[id - 4]}</mark>
                    </h3>
                    <p>描边 0.3 秒　停留 1.8 秒　淡出 0.3 秒</p>
                  </div>
                  <button title="重播示意" onClick={() => play(replay + 1)}>
                    <RefreshCw />
                  </button>
                </div>
              ) : (
                <blockquote>{sample(id, tab)}</blockquote>
              )}
              <b>可以迁移的做法</b>
              <p>{rules[tab]}</p>
              <div className="bar">
                <small>提炼到　{targets[tab]}</small>
                <i />
                <button
                  className={row.picked ? "line" : "prime"}
                  onClick={() => patch(tab, { picked: !row.picked })}
                >
                  {row.picked ? (
                    <>
                      <Check />
                      已选 · 取消
                    </>
                  ) : (
                    <>
                      <Bookmark />
                      我想学这个
                    </>
                  )}
                </button>
              </div>
            </div>
            <div className="bar">
              <b>我的选择</b>
              <i />
              <button
                onClick={() =>
                  change({
                    drafts: {
                      ...drafts,
                      ...Object.fromEntries(
                        [0, 1, 2].map((i) => [
                          key(i),
                          { ...draft(i), picked: true },
                        ]),
                      ),
                    },
                  })
                }
              >
                选表达、风格与动效
              </button>
            </div>
            {selected.length ? (
              selected.map((r) => (
                <button
                  className="ysmini"
                  key={r.key}
                  onClick={() => change({ tab: r.i })}
                >
                  <Check />
                  {titles[r.i]} · {r.title}
                </button>
              ))
            ) : (
              <p>选择一项或多项，下一步可以改成自己的版本。</p>
            )}
          </section>
        </div>
      ) : step === 1 ? (
        <div className="ysgrid">
          <section className="panel ysprofile">
            <img src={image(2)} />
            <h2>叶十七 · 风格试用</h2>
            <p>模拟主题　我的 IP 是怎么来的</p>
            <small>以下是应用片段预览，可在右侧修改。</small>
            {selected.map((r) => (
              <article key={r.key}>
                <small>{jobs[r.i]} Skill</small>
                <p>{r.demo}</p>
              </article>
            ))}
            <button className="line" onClick={() => jump(0)}>
              重新选择
            </button>
          </section>
          <div>
            {selected.map((r) => (
              <section className="panel ysedit" key={r.key}>
                <div className="bar">
                  <Sparkles />
                  <h2>{targets[r.i]}</h2>
                  <i />
                  <small>{stamp[r.i]}</small>
                </div>
                <p>参考观察 · {facts[r.i]}</p>
                <b>我的规则</b>
                <textarea
                  aria-label={"规则" + r.i}
                  value={r.rule}
                  onChange={(e) => patch(r.i, { rule: e.target.value })}
                />
                <b>我会这样用</b>
                <textarea
                  aria-label={"试用" + r.i}
                  value={r.demo}
                  onChange={(e) => patch(r.i, { demo: e.target.value })}
                />
                <div className="row">
                  {scopeList.map((t) => (
                    <button
                      key={t}
                      className={t === r.scope ? "on" : "line"}
                      onClick={() => patch(r.i, { scope: t })}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </section>
            ))}
            <button className="prime" onClick={save}>
              确认加入个人资产
              <ArrowRight />
            </button>
          </div>
        </div>
      ) : (
        <>
          <section className="panel ysidentity">
            <img src={image(1)} />
            <div>
              <h2>
                叶十七　<small>画像 v{log.length + 1} · 本次预览</small>
              </h2>
              <p>IP 形象已确定　·　创作风格探索中</p>
            </div>
            <i />
            <button className="line" onClick={() => jump(0)}>
              继续提炼
            </button>
            <button
              className="prime"
              disabled={!assets.length}
              onClick={() => trial(assets)}
            >
              用这套画像试写
              <ArrowRight />
            </button>
          </section>
          {view ? (
            <section className="panel">
              {!log.length && <p>等待第一次确认。</p>}
              {log.map((v, i) => (
                <div key={i} className="bar yslog">
                  v{log.length + 1 - i}　{v.label}
                  <i />
                  {!i && (
                    <button
                      className="line"
                      onClick={() =>
                        change({
                          assets: v.before,
                          drafts: {},
                          log: log.slice(1),
                        })
                      }
                    >
                      撤销本次修改
                    </button>
                  )}
                </div>
              ))}
            </section>
          ) : (
            <>
              <div className="tabs">
                {["全部", ...scopeList, "自己作品验证"].map((x) => (
                  <button
                    key={x}
                    className={filter === x ? "on" : ""}
                    onClick={() => filterBy(x)}
                  >
                    {x}
                  </button>
                ))}
              </div>
              {filter === "自己作品验证" ? (
                <section className="panel">
                  <h2>等待自己的作品</h2>
                  <p>
                    后续对照初稿、手改和最终成片，记录主动保留或删去的做法。参考样本不会自动算作自己的作品证据。
                  </p>
                </section>
              ) : (
                <div className="ysassets">
                  {assets
                    .filter((r) => filter === "全部" || r.scope === filter)
                    .map((r) => (
                      <section className="panel" key={r.key}>
                        <div className="bar">
                          {React.createElement(icons[r.i])}
                          <b>{targets[r.i]}</b>
                          <i />
                          <small>{r.scope}</small>
                        </div>
                        <h3>{r.title}</h3>
                        <p>{r.rule}</p>
                        <button
                          className="ysorigin"
                          onClick={() => deep(r.id, r.i)}
                        >
                          <img src={image(r.id)} />
                          <div>
                            {src(r.id)[1]}
                            <small>{stamp[r.i]} · 示例</small>
                          </div>
                          <ChevronRight />
                        </button>
                        <div className="bar">
                          <small>{jobs[r.i]} Skill</small>
                          <i />
                          <select
                            aria-label={"范围" + r.key}
                            value={r.scope}
                            onChange={(e) => status(r, e.target.value)}
                          >
                            {scopeList.map((s) => (
                              <option key={s}>{s}</option>
                            ))}
                          </select>
                        </div>
                      </section>
                    ))}
                  {!assets.some(
                    (r) => filter === "全部" || r.scope === filter,
                  ) && <p>这个分组暂时没有资产。可从深度拆解开始提炼。</p>}
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
