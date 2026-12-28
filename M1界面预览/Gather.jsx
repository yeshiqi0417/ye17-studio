import React, { useState } from "react";
import {
  Flame,
  ArrowUpRight,
  Plus,
  Check,
  Heart,
  MessageCircle,
  Search,
  Users,
  Bookmark,
  ChevronRight,
  X,
  ArrowLeft,
  Layers,
  Link2,
  LayoutGrid,
  List,
  Compass,
  Sparkles,
} from "lucide-react";
export const people = ["墨川画室", "小禾的创意簿", "阿简做设计", "晴天的画板"];
const topics = ["个人 IP", "角色设计", "色彩搭配", "视觉叙事"];
export const items = [
  [
    5,
    "从纸上草图到立体公仔",
    1,
    0,
    "3.6万",
    486,
    "手绘与成品同框，让人一眼看懂变化。",
    "想看草图变成立体形象的完整过程。",
  ],
  [
    7,
    "角色配色，三种颜色就够了",
    2,
    2,
    "1.8万",
    218,
    "让色块和角色互相对应，解释颜色用在哪里。",
    "小面积点缀色怎么选？",
  ],
  [
    4,
    "你的角色为什么让人记不住？",
    0,
    0,
    "8.2万",
    907,
    "用一个问题引导读者观察角色身上的符号。",
    "怎么找到属于自己的识别点？",
  ],
  [
    6,
    "一双眼睛怎么讲出委屈的故事",
    3,
    3,
    "2.5万",
    338,
    "用局部光线强调眼神，保留情绪空间。",
    "希望看到不同表情放在一起对比。",
  ],
  [
    8,
    "眼镜线条，粗细差别有多大",
    2,
    1,
    "9706",
    105,
    "并排对照两种画法，每次只改变一个细节。",
    "手机上怎么判断线条是否清楚？",
  ],
  [
    9,
    "三个角度看清一个角色",
    1,
    1,
    "1.2万",
    312,
    "用一致的比例与背景展示不同角度。",
    "怎样保证换角度后还是同一个人？",
  ],
];
const fans = ["5.4万", "2,136", "1,280", "7.6万"];
export const sites = ["抖音", "小红书", "B站", "视频号"];
export default function Gather({
  tabs,
  tab,
  B,
  pop,
  opts,
  O,
  F,
  begin,
  children,
}) {
  const [query, Q] = useState(""),
    [who, U] = useState(-1),
    [focus, A] = useState(-1),
    [subject, T] = useState(-1),
    [site, P] = useState("全平台"),
    [list, L] = useState(false),
    [part, R] = useState("看点"),
    [batch, K] = useState([]),
    [compare, C] = useState(false);
  const saved = opts.picks ?? [6],
    track = opts.track ?? [0, 1, 2],
    notes = opts.notes ?? {};
  const save = (x) =>
    O({
      ...opts,
      picks: saved.includes(x) ? saved.filter((v) => v !== x) : [...saved, x],
    });
  const follow = (x) =>
    O({
      ...opts,
      track: track.includes(x) ? track.filter((y) => y !== x) : [...track, x],
    });
  const t = tab === "全部" ? "找灵感" : tab;
  function reset(n = "找灵感") {
    B(n);
    U(-1);
    A(-1);
    T(-1);
    Q("");
    P("全平台");
    C(false);
  }
  const f = items.find((x) => x[0] === focus);
  const pool = items.filter(
    ([x, title, a, b]) =>
      (site === "全平台" || site === sites[a]) &&
      (t !== "采集夹" || saved.includes(x)) &&
      (t !== "低粉爆款" || [1, 2].includes(a)) &&
      (t !== "对标动态" || track.includes(a)) &&
      (who === -1 || a === who) &&
      (subject === -1 || b === subject) &&
      (title + people[a] + topics[b])
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const pick = (x) =>
    K(batch.includes(x) ? batch.filter((i) => i !== x) : [...batch, x]);
  const inspect = (x) => {
    A(x);
    R("看点");
    C(false);
    if (innerWidth < 980)
      setTimeout(
        () =>
          document.querySelector(".gside").scrollIntoView({ block: "start" }),
        10,
      );
  };
  return (
    <div className="gather">
      <div className="head">
        <div>
          <h1>采集</h1>
          <p>找到值得借鉴的作品，记下你想学的部分。</p>
        </div>
        <div className="row">
          <button className="line" onClick={() => reset("采集夹")}>
            <Bookmark />
            采集夹 · {saved.length}
          </button>
          <button className="prime" onClick={() => pop("添加参考")}>
            <Link2 />
            粘贴链接
          </button>
        </div>
      </div>
      {tabs(
        [
          "找灵感",
          "对标动态",
          "低粉爆款",
          "采集夹",
          "精选参考",
          "博主画像",
          "我的收藏",
        ],
        t,
        reset,
      )}
      {["精选参考", "博主画像", "我的收藏"].includes(t) ? (
        children
      ) : (
        <div className="gbody">
          <div>
            <div className="gfilter">
              <div>
                <Search />
                <input
                  placeholder="搜索话题、作品或博主"
                  value={query}
                  onChange={(e) => Q(e.target.value)}
                />
              </div>
              <select
                aria-label="平台"
                value={site}
                onChange={(e) => P(e.target.value)}
              >
                {["全平台", ...sites].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
              <button
                className={!list ? "on" : ""}
                title="封面墙"
                onClick={() => L(false)}
              >
                <LayoutGrid />
              </button>
              <button
                className={list ? "on" : ""}
                title="列表"
                onClick={() => L(true)}
              >
                <List />
              </button>
            </div>
            <div className="ginfo">
              <strong>
                {who >= 0
                  ? people[who]
                  : subject >= 0
                    ? "# " + topics[subject]
                    : {
                        找灵感: "推荐作品",
                        对标动态: "关注账号的作品",
                        低粉爆款: "小账号 · 高互动",
                        采集夹: "已采集作品",
                      }[t]}{" "}
                · {pool.length}
              </strong>
              <i />
              {who >= 0 || subject >= 0 || query || site !== "全平台" ? (
                <button onClick={() => reset(t)}>
                  清除筛选 <X />
                </button>
              ) : (
                <small>品牌封面示意 · 模拟数据</small>
              )}
            </div>
            <div className={list ? "gl" : "gg"}>
              {pool.map(([x, title, a, b, like, reply]) => (
                <section
                  key={x}
                  className={"gitem " + (focus === x ? "sel" : "")}
                >
                  <div className="gcover">
                    <button onClick={() => inspect(x)}>
                      <img src={"assets/" + x + ".png"} />
                    </button>
                    <button
                      aria-label={"选择" + title}
                      className={
                        "gcheck " + (batch.includes(x) ? "checked" : "")
                      }
                      onClick={() => pick(x)}
                    >
                      {batch.includes(x) ? <Check /> : <Plus />}
                    </button>
                  </div>
                  <div className="gmeta">
                    <button className="gt" onClick={() => inspect(x)}>
                      {title}
                    </button>
                    <div>
                      <span>{sites[a]}</span> · {people[a]}
                    </div>
                    <div className="row">
                      <Heart />
                      {like}
                      <MessageCircle />
                      {reply}
                      <i />
                      <button
                        title={saved.includes(x) ? "移出采集夹" : "加入采集夹"}
                        onClick={() => save(x)}
                      >
                        <Bookmark
                          fill={saved.includes(x) ? "#26654c" : "none"}
                        />
                      </button>
                    </div>
                    {saved.includes(x) ? (
                      <button className="splitbtn" onClick={() => begin(x)}>
                        <Sparkles />
                        AI 拆解
                      </button>
                    ) : (
                      <button
                        className="splitbtn"
                        onClick={() => {
                          save(x);
                          F("已采集，点击 AI 拆解继续");
                        }}
                      >
                        <Plus />
                        采集
                      </button>
                    )}
                  </div>
                </section>
              ))}
            </div>
            {!pool.length && (
              <section className="panel">
                <p>没有匹配的示例作品。</p>
                <button className="line" onClick={() => reset()}>
                  查看全部灵感
                </button>
              </section>
            )}
            {batch.length > 0 && (
              <div className="gtray row">
                <button
                  title="清空"
                  onClick={() => {
                    K([]);
                    C(false);
                  }}
                >
                  <X />
                </button>
                已选 {batch.length} 条<i />
                <button
                  onClick={() => {
                    C(true);
                    A(-1);
                    if (innerWidth < 980)
                      document.querySelector(".gside").scrollIntoView();
                  }}
                >
                  对比看点
                </button>
                <button
                  className="prime"
                  onClick={() => {
                    O({ ...opts, picks: [...new Set([...saved, ...batch])] });
                    K([]);
                    C(false);
                    F("已加入演示采集夹");
                  }}
                >
                  加入采集夹
                </button>
              </div>
            )}
          </div>
          <div className="gside">
            {f || compare ? (
              <section className="panel">
                <div className="bar">
                  <button
                    onClick={() => {
                      A(-1);
                      C(false);
                    }}
                  >
                    <ArrowLeft />
                    返回
                  </button>
                  <i />
                  <b>{compare ? "对比看点" : "作品速览"}</b>
                </div>
                {compare ? (
                  items
                    .filter((x) => batch.includes(x[0]))
                    .map((x) => (
                      <article key={x[0]}>
                        <b>{x[1]}</b>
                        <p>{x[6]}</p>
                      </article>
                    ))
                ) : (
                  <>
                    <img
                      className="gpreview"
                      src={"assets/" + focus + ".png"}
                    />
                    <h3>{f[1]}</h3>
                    <p>
                      {people[f[2]]} · 粉丝 {fans[f[2]]}
                    </p>
                    {tabs(["看点", "评论", "我的想法"], part, R)}
                    {part === "我的想法" ? (
                      <textarea
                        placeholder="只借鉴哪一部分？"
                        value={notes[focus] || ""}
                        onChange={(e) =>
                          O({
                            ...opts,
                            notes: { ...notes, [focus]: e.target.value },
                          })
                        }
                      />
                    ) : (
                      <p>{f[part === "评论" ? 7 : 6]}</p>
                    )}
                    <button className="prime" onClick={() => save(focus)}>
                      <Bookmark />
                      {saved.includes(focus) ? "已采集 · 移出" : "加入采集夹"}
                    </button>
                    {saved.includes(focus) && (
                      <button className="splitbtn" onClick={() => begin(focus)}>
                        AI 拆解
                      </button>
                    )}
                  </>
                )}
              </section>
            ) : (
              <>
                <section className="panel">
                  <div className="bar">
                    <Flame className="orange" />
                    <h2>热点话题</h2>
                    <i />
                    <small>示例</small>
                  </div>
                  {topics.map((x, i) => (
                    <button
                      className={"gline " + (i === subject ? "on" : "")}
                      key={x}
                      onClick={() => {
                        reset();
                        T(i);
                      }}
                    >
                      <b>0{i + 1}</b>
                      {x}
                      <i />
                      <svg width="42" height="17" viewBox="0 0 42 17">
                        <path
                          d={
                            [
                              "M0 15 8 9 14 12 20 7 27 9 34 3 41 1",
                              "M0 12 7 8 12 11 21 5 30 10 41 3",
                              "M0 14 10 10 16 12 23 7 31 8 41 4",
                              "M0 8 8 12 14 11 22 6 30 9 41 5",
                            ][i]
                          }
                          stroke="currentColor"
                          fill="none"
                        />
                      </svg>
                    </button>
                  ))}
                </section>
                <section className="panel">
                  <div className="bar">
                    <Users className="green" />
                    <h2>对标账号</h2>
                    <i />
                    <button
                      title="添加对标账号"
                      onClick={() => pop("添加对标账号")}
                    >
                      <Plus />
                    </button>
                  </div>
                  {[...people, ...(opts.authors || [])].map((p, i) => (
                    <div className="ga" key={i}>
                      <button
                        onClick={() => {
                          reset();
                          U(i);
                        }}
                      >
                        <span>{p[0]}</span>
                        <div>
                          {p}
                          <small>
                            {sites[i] || "待关联"} · {fans[i] || "—"} 粉丝
                          </small>
                        </div>
                      </button>
                      <button
                        title={track.includes(i) ? "取消关注" : "加入对标"}
                        onClick={() => follow(i)}
                      >
                        {track.includes(i) ? <Check /> : <Plus />}
                      </button>
                    </div>
                  ))}
                  <button className="gall" onClick={() => reset("对标动态")}>
                    查看对标动态 <ChevronRight />
                  </button>
                </section>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
