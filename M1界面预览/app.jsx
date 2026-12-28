import { StylePage, useStyle } from "./StylePage.jsx";
import "./style-page.css";
import Flow, { useFlow } from "./Flow.jsx";
import "./flow.css";
import Gather from "./Gather.jsx";
import "./gather.css";
import React, { useState as state, useEffect as effect } from "react";
import { createRoot } from "react-dom/client";
import {
  House,
  PanelsTopLeft,
  Compass,
  ChartNoAxesCombined,
  Wrench,
  PanelLeft,
  ChevronLeft,
  ChevronRight,
  Search,
  Bell,
  Settings2,
  Plus,
  Mic,
  ArrowUp,
  ArrowRight,
  ArrowUpRight,
  FileText,
  CalendarDays,
  Clapperboard,
  BookOpen,
  AudioLines,
  Layers,
  Folder,
  ClipboardCheck,
  Hourglass,
  Play,
  Pause,
  Check,
  CheckCircle2,
  Clock3,
  MessageSquareText,
  X,
  Image,
  Lightbulb,
  Link2,
  Paperclip,
  BookMarked,
  CircleDot,
  Sparkles,
  SlidersHorizontal,
  SquarePen,
  UserRound,
  ScanFace,
  Film,
  Network,
  SquareLibrary,
  Download,
  MoreHorizontal,
  History,
  Pin,
  Eye,
  Feather,
  PanelRight,
  ChevronDown,
  LockKeyhole,
  RefreshCw,
  Monitor,
  Send,
  Leaf,
  Inbox,
  ShieldCheck,
  Menu,
  Bookmark,
  Palette,
  Radio,
  Ellipsis,
  ArrowDownToLine,
  Tags,
  FileCheck2,
  PenLine,
  PackageOpen,
} from "lucide-react";
const icon = {
  今天: House,
  作品: PanelsTopLeft,
  采集: Compass,
  数据: ChartNoAxesCombined,
  工具: Wrench,
  任务中心: ClipboardCheck,
  项目管理: Folder,
  个人资产: BookOpen,
  技能库: Layers,
  视频下载: Download,
  我的音色: AudioLines,
  系统管理: Settings2,
  博主画像: ScanFace,
  知识库: SquareLibrary,
};
const nav = ["今天", "作品", "采集", "数据", "工具"],
  quick = ["任务中心", "个人资产", "技能库", "项目管理"];
const phases = ["采集", "拆解", "素材", "选题", "创作", "录制", "发布"];
const steps = ["文案", "口播稿", "镜头表", "封面", "发布包"];
const plats = ["B站", "小红书", "抖音", "视频号", "公众号"];
const tools = [
  "任务中心",
  "项目管理",
  "个人资产",
  "技能库",
  "知识库",
  "视频下载",
  "我的音色",
  "系统管理",
];
const desc = [
  "查看执行队列，处理等待和异常",
  "设置作品与临时任务的目录",
  "维护经历、观点和表达偏好",
  "选择每个创作步骤使用的方法",
  "浏览笔记和素材关联",
  "登记视频链接，检查重复素材",
  "试听前管理配音和旁白偏好",
  "工作区、模型和平台连接",
];
const skills = [
  "个人文案创作",
  "自然口播润色",
  "镜头编排",
  "IP 封面设计",
  "分平台发布文案",
];
const seed = [
  [
    "为什么我决定重做 AI 工作台",
    "AI 创作",
    2,
    "待补充",
    0,
    "想做一个自己每天都会打开的工作台。",
    "我把做视频这件事，交给了好几个 AI。结果到最后，最忙的那个人还是我。",
    "写稿之前，我想先讲讲自己在几个窗口之间反复搬运资料的经历。让大家看到，为什么我想让一个总管来接手这些琐事。",
  ],
  [
    "从草图到公仔",
    "个人 IP",
    5,
    "待验收",
    3,
    "记录从一张照片到个人形象的过程。",
    "这张画里的小人，戴着和我一样的眼镜。",
    "我先留下最容易认出来的特征，再给他换了几个动作。你在封面和讲解里看到的，其实都是同一个人。",
  ],
  [
    "角色记忆点藏在哪？",
    "个人 IP",
    4,
    "进行中",
    2,
    "拆解人物形象的视觉记忆点。",
    "你第一眼注意到的是眼镜，还是发梢上的 17？",
    "我把最想让大家记住的符号，留在了头发上。",
  ],
  [
    "角色配色笔记",
    "设计手记",
    7,
    "进行中",
    1,
    "记录个人形象的配色。",
    "暖橙和深棕，是我画面里最常出现的颜色。",
    "绿色只用一点点，留在发梢。",
  ],
  [
    "委屈的眼神怎么画？",
    "个人 IP",
    6,
    "已交付",
    4,
    "让灵感有地方可去。",
    "我给每个想法都留了一页纸。",
    "一张照片、一句话、一个想试的镜头，都是下一条作品的起点。",
  ],
  [
    "3 个角度看清角色",
    "AI 创作",
    9,
    "草稿",
    0,
    "用创作记录改变习惯。",
    "把脑海中的第一句话说出来。",
    "其他的，慢慢补充。",
  ],
];
const initial = seed.map(
  ([title, tag, img, status, step, idea, first, end], id) => ({
    id,
    title,
    tag,
    img,
    status,
    step,
    idea,
    body: first + "\n\n" + end,
    notes: [],
    waiting: id === 0 ? "文案" : "",
    pct: id === 2 ? 68 : 42,
    skills: [...skills],
    ver: [],
    cover: 0,
  }),
);
const img = (i) => "assets/" + i + ".png";
const personal = [
  "人生经历",
  "观点与立场",
  "个人 IP 形象",
  "表达画像",
  "审美画像",
  "精选参考",
  "创作方法",
  "动效与镜头",
  "视频制作模板",
  "画像修订",
];
function Scene() {
  return (
    <svg
      className="scene"
      viewBox="0 0 720 310"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="mist">
          <stop stopColor="#edf6ef" />
          <stop offset="1" stopColor="#dcece1" />
        </linearGradient>
        <g id="pine">
          <path d="M0 0l-6 16 3-1-6 12 4-1-7 15h24L5 26l4 1-6-12 3 1Z" />
        </g>
      </defs>
      <path fill="url(#mist)" d="M0 0h720v310H0z" />
      <circle cx="570" cy="95" r="55" fill="#fff6d7" />
      <path
        fill="#c9dfd3"
        d="M0 223Q220 244 344 166T522 161Q580 200 720 88V310H0"
      />
      <path fill="#aecfbe" d="M100 250q250-104 382-41t238-53v154H0" />
      <path fill="#86b4a1" d="M150 293q214-101 341-51t229-19v87H0" />
      {Array.from({ length: 23 }, (_, i) => (
        <use
          key={i}
          href="#pine"
          fill={i % 3 ? "#73a491" : "#649e89"}
          transform={
            "translate(" +
            (640 + i * 4) +
            " " +
            (199 + Math.sin(i * 4) * 22 - i * 2) +
            ") scale(" +
            (1 + (i % 5) * 0.24) +
            ")"
          }
        />
      ))}
      <path fill="#649985" d="M215 310q165-81 278-30t227-46v76" />
      <g stroke="white" fill="none" strokeWidth="3" strokeLinecap="round">
        <path d="M343 93q8-3 13 3 3-9 13-9m-49 26q6-3 10 1 1-6 8-7M617 58q7-2 11 3 5-6 10-5" />
      </g>
      <path
        d="M107 148C267 172 310 35 242 58S283 164 422 51"
        stroke="#80ab99"
        fill="none"
        strokeWidth="1.7"
        strokeDasharray="5 6"
      />
      <g transform="translate(416,50) rotate(-22)">
        <path fill="#fff" d="M0 0l63-3-39 34-5-17Z" />
        <path d="M19 14L63-3 24 20v11" fill="#82ad9c" />
      </g>
    </svg>
  );
}
function App() {
  const [phase, Phase] = state(""),
    [mode, Mode] = state("跟随默认"),
    [location, L] = state("日常项目");
  const [works, W] = state(initial),
    [page, P] = state(
      window.location.pathname.endsWith("style.html")
        ? "深度拆解"
        : window.location.pathname.endsWith("collect.html")
          ? "采集"
          : "今天",
    ),
    [id, I] = state(0),
    [modal, M] = state(""),
    [text, T] = state(""),
    [value, V] = state(""),
    [tab, B] = state("全部"),
    [step, S] = state(0),
    [narrow, N] = state(false),
    [chat, C] = state(true),
    [mobile, H] = state(false),
    [toast, F] = state(""),
    [opts, O] = state({
      图库: [],
      收藏: [],
      记录: {},
      项目: ["日常项目", "摄影笔记", "AI 创作"],
      偏好: {},
    }),
    [file, A] = state(""),
    [period, D] = state(7);
  const [d, patch] = useFlow();
  const [profile, change] = useStyle();
  function deep(id, tab = 0) {
    go("深度拆解");
    change({ id, tab, step: 0 });
  }
  function portrait() {
    go("深度拆解");
    change({ step: 2 });
  }
  function trial(rules) {
    const demo = {
      ...initial[5],
      title: "我的 IP 是怎么来的 · 试写",
      id: works.length,
      body: rules.map((r) => r.demo).join("\n\n"),
      idea: "看看我的风格如何落实到一条作品。仅本次试用所选规则。",
      styleRefs: rules,
      tag: "风格试用",
      img: 2,
    };
    W([demo, ...works]);
    go("工作区", demo.id, 0);
  }
  function begin(x) {
    patch({ stage: 1, id: x, seen: [...new Set([x, ...d.seen])] });
    window.scrollTo(0, 0);
  }
  function make(q) {
    const item = {
      ...initial[5],
      id: works.length,
      title: q.title,
      idea: q.body,
      styleRefs: profile.assets.filter(
        (r) =>
          r.scope === "全部作品" ||
          (r.scope === "用于教程" && q.type === "实操教程"),
      ),
      body: q.body,
      img: q.refs[0].id,
      tag: "素材选题",
      refs: q.refs,
      notes: [],
      status: "草稿",
    };
    W([item, ...works]);
    go("工作区", item.id, 0);
  }
  const w = works.find((x) => x.id === id) || works[0];
  const set = (data, item = w) =>
    W((old) => old.map((x) => (x.id === item.id ? { ...x, ...data } : x)));
  const pop = (name, v = "") => {
    V(v);
    M(name);
    H(false);
    Mode(opts.偏好[name.slice(5)] || "跟随默认");
    L("日常项目");
  };
  const close = () => M("");
  function go(p, k = 0, j) {
    const x = works.find((y) => y.id === k);
    if (p === "采集") patch({ stage: 0 });
    P(p);
    I(k);
    B("全部");
    T("");
    A("");
    M("");
    H(false);
    S(j ?? x?.step ?? 0);
    C(true);
    window.scrollTo(0, 0);
  }
  const open = (x, j) => go("工作区", x.id, j);
  effect(() => {
    if (toast) {
      const t = setTimeout(() => F(""), 2300);
      return () => clearTimeout(t);
    }
  }, [toast]);
  effect(() => {
    const fn = (e) => {
      if (e.key === "Escape") {
        close();
        H(false);
      }
      if (e.key.toLowerCase() === "k" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        pop("搜索");
      }
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, []);
  function create(s) {
    if (!s.trim()) return pop("新建作品");
    const item = {
      ...initial[5],
      title:
        s
          .trim()
          .split(/[。\n]/)[0]
          .slice(0, 32) || "未命名作品",
      id: works.length,
      styleRefs: profile.assets.filter(
        (r) =>
          r.scope === "全部作品" ||
          (r.scope === "用于教程" && s.includes("教程")),
      ),
      body: s.trim(),
      idea: s.trim(),
      img: 2,
      tag: location,
      notes: file ? [file] : [],
      status: "待补充",
    };
    W([item, ...works]);
    go("工作区", item.id, 0);
  }
  const home = page === "今天",
    edit = page === "工作区";
  const active =
    page === "深度拆解"
      ? profile.step === 2
        ? "个人资产"
        : "采集"
      : edit
        ? "作品"
        : page;
  const act = (name, ico, fn) => (
    <button
      key={name}
      title={name}
      className={"nav " + (active === name ? "chosen" : "")}
      onClick={fn || (() => go(name))}
    >
      {React.createElement(ico || icon[name])}
      <span>{name}</span>
      {name === "任务中心" && (
        <small>
          {works.filter((x) => ["待补充", "待验收"].includes(x.status)).length}
        </small>
      )}
    </button>
  );
  const tabs = (names, t = tab, cb = B) => (
    <div className="tabs">
      {names.map((n) => (
        <button key={n} className={t === n ? "on" : ""} onClick={() => cb(n)}>
          {n}
        </button>
      ))}
    </div>
  );
  const pill = (s) => <small className={"pill s" + s}>{s}</small>;
  const head = (name, sub, el) => (
    <div className="head">
      <div>
        <h1>{name}</h1>
        <p>{sub}</p>
      </div>
      {el}
    </div>
  );
  const input = (context = false) => (
    <div className={"compose " + (context ? "tiny" : "")}>
      <textarea
        value={text}
        onChange={(e) => T(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            context ? say(text) : create(text);
          }
        }}
        placeholder={
          context
            ? "补充想法，或告诉总管哪里要改…"
            : "把你的灵感、文案或视频链接交给我…"
        }
      />
      {file && (
        <button className="chip" onClick={() => A("")}>
          {file} <X />
        </button>
      )}
      <div className="row">
        <button title="添加素材" onClick={() => pop("添加素材")}>
          <Paperclip />
          {!context && "添加素材"}
        </button>
        <button title="模拟语音输入" onClick={() => pop("语音对话")}>
          <Mic />
          {!context && "语音输入"}
        </button>
        <i />
        <button
          className="send"
          title="发送"
          onClick={() => (context ? say(text) : create(text))}
        >
          <ArrowUp />
        </button>
      </div>
    </div>
  );
  function say(s) {
    if (!s.trim()) return F("先说说你的想法");
    s = (file ? "[" + file + "] " : "") + s;
    A("");
    const waiting = s.includes("等我")
      ? steps.find((t) => s.includes(t)) || steps[step]
      : "";
    set({
      notes: [
        ...w.notes,
        (waiting ? "已预约 · " + waiting : steps[step]) + "｜" + s,
      ],
      ...(waiting ? { waiting } : {}),
      status: "待补充",
    });
    T("");
    C(true);
    F("已记到本作品 · " + (waiting || steps[step]));
  }
  const card = (x) => (
    <button className="card" key={x.id} onClick={() => open(x)}>
      <div className="poster">
        <img src={img(x.img)} />
        {pill(x.status)}
      </div>
      <strong>{x.title}</strong>
      <div className="sub">
        {x.tag}
        <em />{" "}
        {x.id >= 6
          ? "刚刚"
          : ["10 分钟前", "36 分钟前", "1 小时前", "昨天", "前天", "3 天前"][
              x.id
            ]}
      </div>
    </button>
  );
  const task = (x) => (
    <button key={x.id} className="task" onClick={() => open(x)}>
      <img src={img(x.img)} />
      <div className="grow">
        <strong>{x.title}</strong>
        <div className="sub">
          {x.waiting
            ? "已预约 · " + x.waiting + "前等我"
            : x.status === "待验收"
              ? "封面候选已生成，请选择"
              : x.status === "待补充"
                ? "待补充创作要求"
                : x.status === "进行中"
                  ? steps[x.step] + "制作中"
                  : x.status}
        </div>
      </div>
      {x.status === "进行中" ? (
        <div className="progress">
          {x.pct}%
          <div>
            <b style={{ width: x.pct + "%" }} />
          </div>
        </div>
      ) : (
        <span className="todo">
          {x.status === "待补充"
            ? "去补充"
            : x.status === "待验收"
              ? "去验收"
              : "查看"}
          <ChevronRight />
        </span>
      )}
    </button>
  );
  function today() {
    const now = new Date(),
      wait = works.filter((x) => ["待验收", "待补充"].includes(x.status)),
      run = works.filter((x) => x.status === "进行中");
    return (
      <>
        <section className="hero">
          <Scene />
          <img className="mascot" src={img(2)} />
          <div className="heroText">
            <h1>
              {now.getHours() < 11
                ? "早上好"
                : now.getHours() < 14
                  ? "中午好"
                  : now.getHours() < 18
                    ? "下午好"
                    : "晚上好"}
              ，小叶<span>。 </span>
            </h1>
            <p>今天想创作点什么？</p>
            {input()}
          </div>
        </section>
        <div className="dual">
          {[
            [wait, "等我处理", Inbox],
            [run, "总管执行中", AudioLines],
          ].map(([arr, title, Ico], i) => (
            <section className="panel" key={title}>
              <div className="bar">
                <Ico className={i ? "green" : "orange"} />
                <h2>{title}</h2>
                <small>{arr.length}</small>
                <i />
                <button
                  title={"查看" + title}
                  onClick={() => {
                    go("任务中心");
                    B(i ? "进行中" : "待处理");
                  }}
                >
                  <ChevronRight />
                </button>
              </div>
              {arr.slice(0, 2).map(task)}
              {!arr.length && <p>暂时没有任务</p>}
            </section>
          ))}
        </div>
        <div className="bar group">
          <h2>最近作品</h2>
          <i />
          <button onClick={() => go("作品")}>
            全部作品
            <ArrowRight />
          </button>
        </div>
        <div className="cards">{works.slice(0, 5).map(card)}</div>
      </>
    );
  }
  function workspace() {
    const ph = step === 4 ? 6 : step === 3 ? 5 : 4;
    const plat = plats.includes(tab) ? tab : plats[0];
    const activeCover = w.cover || w.img;
    const showBody = step === 0 || step === 1;
    return (
      <>
        <div className="head">
          <div>
            <h1>{w.title}</h1>
            <p>
              {w.tag}　·　版本 v{w.ver.length + 1}　·　{w.status}
            </p>
          </div>
          <div className="row">
            <button className="line" onClick={() => pop("历史版本")}>
              <History />
              版本
            </button>
            <button
              className="line"
              onClick={() =>
                set({
                  status: w.status === "进行中" ? "已暂停" : "进行中",
                  waiting: "",
                })
              }
            >
              {w.status === "进行中" ? <Pause /> : <Play />}
              {w.status === "进行中" ? "暂停" : "继续"}
            </button>
            <button className="prime" onClick={() => C(!chat)}>
              <MessageSquareText />
              AI 总管
            </button>
          </div>
        </div>
        <div className="phase">
          {phases.map((n, i) => (
            <button
              key={n}
              className={i === ph ? "now" : i < ph ? "done" : ""}
              onClick={() => {
                if (w.refs && i < 4) {
                  go("采集");
                  if (i === 1) begin(w.refs[0].id);
                  else if (i === 3)
                    patch({
                      stage: 3,
                      ideas: [
                        {
                          type: "已采用",
                          title: w.title,
                          body: w.idea,
                          refs: w.refs,
                        },
                      ],
                      chosen: 0,
                    });
                  else patch({ stage: i });
                  return;
                }
                if (i < 4 || i === 5) {
                  Phase(n);
                  pop("环节详情");
                } else S(i === 4 ? 0 : 4);
              }}
            >
              <span>{i < ph ? <Check /> : i + 1}</span>
              {n}
              {i < 6 && <ChevronRight />}
            </button>
          ))}
        </div>
        <div className={"studio " + (chat ? "" : "solo")}>
          <section className="panel editor">
            {tabs(steps, steps[step], (n) => {
              S(steps.indexOf(n));
              B("全部");
            })}
            <div className="bar small">
              <button onClick={() => pop("切换技能")}>
                <Layers />
                {w.skills[step]}
                <ChevronDown />
              </button>
              <i />
              <button
                onClick={() => {
                  const a = w.waiting === steps[step];
                  set({
                    waiting: a ? "" : steps[step],
                    status: a ? "进行中" : "待补充",
                  });
                  F(a ? "已取消预约" : "已预约 · " + steps[step] + "前等我");
                }}
              >
                <Clock3 />
                {w.waiting === steps[step] ? "取消预约" : "到这里等我"}
              </button>
            </div>
            {showBody ? (
              <>
                <h2>{w.title}</h2>
                <textarea
                  className="manuscript"
                  readOnly={w.lock}
                  value={step === 1 ? (w.voice ?? w.body) : w.body}
                  onChange={(e) =>
                    set({
                      [step === 0 ? "body" : "voice"]: e.target.value,
                      status: "草稿",
                    })
                  }
                />
                <div className="bar small">
                  <button onClick={() => set({ lock: !w.lock })}>
                    <LockKeyhole />
                    {w.lock ? "解除锁定" : "锁定原稿"}
                  </button>
                  <i />
                  <span>
                    {(step === 1 ? (w.voice ?? w.body) : w.body).length} 字
                  </span>
                </div>
              </>
            ) : step === 2 ? (
              <div>
                {w.body
                  .split("\n")
                  .filter(Boolean)
                  .map((v, i) => (
                    <article key={i}>
                      <small>
                        镜头 {i + 1} · {i ? "操作演示" : "开场"} / 约{" "}
                        {Math.ceil(v.length / 4)} 秒
                      </small>
                      <p>{v}</p>
                      <strong>
                        {i ? "录屏特写 · 标注操作区域" : "人物近景 · 标题淡入"}
                      </strong>
                    </article>
                  ))}
              </div>
            ) : step === 3 ? (
              <>
                <h3>选择封面方案</h3>
                <div className="choices">
                  {[...new Set([w.img, 4, 7, 8])].slice(0, 3).map((x) => (
                    <button
                      className={activeCover === x ? "pick" : ""}
                      key={x}
                      onClick={() => set({ cover: x })}
                    >
                      <img src={img(x)} />
                      {activeCover === x ? "✓ 已选中" : "选择风格"}
                    </button>
                  ))}
                </div>
                <p>品牌模板预览 · 真实生成时将替换为当前作品的标题与画面。</p>
              </>
            ) : (
              <>
                {tabs(plats, plat)}
                <div className="pack">
                  <img src={img(activeCover)} />
                  <div>
                    <small>
                      {plat} ·{" "}
                      {
                        ["16:9", "3:4", "3:4", "4:3", "900×383"][
                          plats.indexOf(plat)
                        ]
                      }{" "}
                      版式示意
                    </small>
                    <h3>{w.title}</h3>
                    <p>
                      {plat === "B站"
                        ? "本期简介 · " + w.idea
                        : plat === "公众号"
                          ? "文章摘要 · " + w.idea
                          : plat === "抖音"
                            ? "你也遇到过这种情况吗？" + w.idea
                            : plat === "小红书"
                              ? "我的创作笔记｜" + w.idea
                              : "这次想和你聊聊，" + w.idea}
                    </p>
                    <p>#{w.tag}　#叶十七</p>
                  </div>
                </div>
                <button
                  className="line"
                  onClick={() =>
                    pop(
                      "发布材料",
                      document.querySelector(".pack div").innerText,
                    )
                  }
                >
                  查看文案
                </button>
                <p>待成片 · 仅准备材料，最终由你发布。</p>
              </>
            )}
            <div className="bottom row">
              <button className="line" onClick={() => pop("本步依据")}>
                查看依据
              </button>
              <i />
              <button
                className="prime"
                onClick={() => {
                  if (step === 4) {
                    set({ status: "已交付", waiting: "" });
                    go("作品");
                    F("预览已完成，未发布");
                  } else {
                    set({
                      step: step + 1,
                      waiting: w.waiting === steps[step] ? "" : w.waiting,
                      status:
                        w.waiting === steps[step + 1]
                          ? "待补充"
                          : step === 2
                            ? "待验收"
                            : "进行中",
                      ver: [
                        ...w.ver,
                        {
                          name: steps[step],
                          body: w.body,
                          voice: w.voice,
                          cover: w.cover,
                        },
                      ],
                    });
                    S(step + 1);
                    F(
                      w.waiting === steps[step + 1]
                        ? "已到预约位置，等你补充"
                        : "演示版本已保留",
                    );
                  }
                }}
              >
                {step === 4 ? "完成预览" : "确认，下一步"}
                <ArrowRight />
              </button>
            </div>
          </section>
          {chat && (
            <section className="panel dialogue">
              <div className="bar">
                <span className="spark">
                  <Sparkles />
                </span>
                <h2>AI 总管</h2>
                <i />
                <button onClick={() => C(false)}>
                  <X />
                </button>
              </div>
              <div className="messages">
                <p>
                  {w.waiting
                    ? "你预约了在「" +
                      w.waiting +
                      "」前等你。说说你的想法，我会把它记在这条作品里。"
                    : "正在查看「" +
                      steps[step] +
                      "」。你可以补充自己的想法，或预约在某一步停下。"}
                </p>
                <article>
                  <small>本次创作目标</small>
                  <p>{w.idea}</p>
                  {w.styleRefs?.length > 0 && (
                    <button className="line" onClick={portrait}>
                      个人画像 · 引用 {w.styleRefs.length} 项
                    </button>
                  )}
                </article>
                {w.notes.map((x, i) => (
                  <div key={i}>
                    <p className="bubble">{x}</p>
                    <small>✓ 已收录 · 仅本次作品</small>
                  </div>
                ))}
              </div>
              <button className="hint" onClick={() => pop("我的意见")}>
                我的意见 · {w.notes.length} 条<ChevronRight />
              </button>
              {input(true)}
            </section>
          )}
        </div>
      </>
    );
  }
  function listPage() {
    if (page === "深度拆解")
      return (
        <StylePage
          {...{
            data: profile,
            change,
            deep,
            opts,
            F,
            trial,
            back: (x) => {
              go("采集");
              begin(x);
            },
          }}
        />
      );
    const filtered = works.filter(
      (x) =>
        tab === "全部" ||
        x.status === tab ||
        (tab === "待处理" && ["待验收", "待补充"].includes(x.status)),
    );
    if (page === "作品" || page === "任务中心")
      return (
        <>
          {head(
            page,
            page === "作品"
              ? "从一个想法，走到一份完整的作品。"
              : "查看作品进度和等待你处理的事项。",
            <button
              className="prime"
              onClick={() => pop(page === "作品" ? "新建作品" : "随手任务")}
            >
              <Plus />
              {page === "作品" ? "新建作品" : "随手任务"}
            </button>,
          )}
          {tabs(["全部", "待处理", "进行中", "已暂停", "已交付", "草稿"])}
          {page === "作品" ? (
            <div className="cards">{filtered.map(card)}</div>
          ) : (
            <div className="panel">
              {(tab === "全部" || tab === "待处理") &&
                opts.图库.map((t, i) => (
                  <button
                    className="task"
                    key={i}
                    onClick={() =>
                      O({ ...opts, 图库: opts.图库.filter((x) => x !== t) })
                    }
                  >
                    <ClipboardCheck />
                    {t}
                    <i />
                    完成随手任务
                  </button>
                ))}
              {filtered.map(task)}
            </div>
          )}
          {!filtered.length && <p>这个分组还没有作品。</p>}
        </>
      );
    if (page === "采集")
      return (
        <Flow
          {...{ d, patch, opts, begin, tabs, F, make, deep, portrait }}
          clip={(dest = "采集夹") => {
            B(dest);
            patch({ stage: 0 });
          }}
        >
          <Gather {...{ tabs, tab, B, pop, opts, O, F, begin }}>
            <>
              {tab === "博主画像" ? (
                <div className="panel">
                  {["叙事与表达", "画面与节奏", "选题与受众"].map((t, i) => (
                    <button
                      key={t}
                      className="task"
                      onClick={() => pop("分析示例", t)}
                    >
                      <img src={img(4 + i)} />
                      <div>
                        <strong>{t}</strong>
                        <p>样例博主 0{i + 1} · 查看观察、证据与适用场景</p>
                      </div>
                      <i />
                      <ChevronRight />
                    </button>
                  ))}
                </div>
              ) : (
                <div className="cards">
                  {[4, 5, 6, 7, 8, 9]
                    .filter((i) => tab !== "我的收藏" || opts.收藏.includes(i))
                    .map((x, i) => (
                      <button
                        key={x}
                        className="card"
                        onClick={() => pop("参考拆解", x)}
                      >
                        <div className="poster">
                          <img src={img(x)} />
                        </div>
                        <strong>
                          {
                            [
                              "大字强对比",
                              "生活拼贴",
                              "深色聚焦",
                              "清爽知识笔记",
                              "教程对照",
                              "数字步骤",
                            ][x - 4]
                          }
                        </strong>
                        <p>{opts.收藏.includes(x) ? "已收藏" : "查看拆解"} →</p>
                      </button>
                    ))}
                </div>
              )}
              {tab === "我的收藏" && !opts.收藏.length && (
                <p>打开一张参考卡即可收藏。</p>
              )}
            </>
          </Gather>
        </Flow>
      );
    if (page === "数据") {
      const data =
        tab === "流量"
          ? ["播放量", "平均观看", "收藏", "互动"]
          : tab === "运营"
            ? ["到站人数", "注册人数", "试用人数", "付费人数"]
            : ["总粉丝", "新增粉丝", "作品播放", "互动量"];
      return (
        <>
          {head(
            "数据",
            "示例数据 · 未连接任何真实平台",
            <button className="line" onClick={() => D(period === 7 ? 30 : 7)}>
              <CalendarDays />近 {period} 天<ChevronDown />
            </button>,
          )}
          {tabs(["大屏", "流量", "运营"], tab === "全部" ? "大屏" : tab)}
          <div className="stats">
            {data.map((title, i) => (
              <section className="panel" key={title}>
                {title}
                <h1>
                  {Math.round(
                    [2400, 750, 150, 24][i] *
                      (period === 7 ? 1 : 3.2) *
                      (tab === "运营" ? 1 : tab === "流量" ? 9 : 4),
                  ).toLocaleString()}
                </h1>
              </section>
            ))}
          </div>
          <section className="panel chart">
            <h2>
              {data[0]}趋势 · 近 {period} 天
            </h2>
            <svg viewBox="0 0 840 220">
              <defs>
                <linearGradient id="g" x1="0" x2="0" y1="0" y2="1">
                  <stop stopColor="#a6dac0" />
                  <stop offset="1" stopColor="#fff" />
                </linearGradient>
              </defs>
              {[40, 90, 140, 190].map((y) => (
                <path key={y} d={"M0 " + y + "h840"} stroke="#dee5df" />
              ))}
              <path
                d={
                  "M0 172 " +
                  Array.from(
                    { length: period },
                    (_, i) =>
                      "L" +
                      (840 * (i + 1)) / period +
                      " " +
                      (153 -
                        (i * 114) / period +
                        Math.cos(
                          i * 5 + tab.length + i * period + data[0].length,
                        ) *
                          29),
                  ).join(" ") +
                  " L840 225H0Z"
                }
                fill="url(#g)"
                stroke="#308363"
                strokeWidth="3"
              />
            </svg>
            <div className="row">
              {plats.map((p) => (
                <span key={p}>{p}</span>
              ))}
            </div>
          </section>
        </>
      );
    }
    if (page === "工具")
      return (
        <>
          {head("工具", "管理你的创作环境与个人方法。")}
          <div className="tools">
            {tools.map((t, i) => (
              <button className="panel" key={t} onClick={() => go(t)}>
                {React.createElement(icon[t])}
                <h2>{t}</h2>
                <p>{desc[i]}</p>
              </button>
            ))}
          </div>
        </>
      );
    const rows =
      {
        个人资产: personal,
        技能库: skills,
        项目管理: opts.项目,
        系统管理: [
          "个人工作区",
          "执行引擎",
          "平台账号",
          "数据隐私",
          "成本与预算",
        ],
        我的音色: ["自然讲述", "温和旁白"],
        知识库: [
          "导航与收件箱",
          "来源与对标",
          "拆解研究",
          "个人素材",
          "选题",
          "作品",
          "创作方法",
          "反馈与复盘",
          "模板",
        ],
        视频下载: ["示例 · 参考片段 A", "示例 · 参考片段 B"],
      }[page] || [];
    return (
      <>
        {head(
          page,
          desc[tools.indexOf(page)],
          page === "项目管理" || page === "视频下载" ? (
            <button
              className="prime"
              onClick={() => pop(page === "项目管理" ? "新建项目" : "添加参考")}
            >
              <Plus />
              添加
            </button>
          ) : (
            <button className="line" onClick={() => go("工具")}>
              全部工具
            </button>
          ),
        )}
        <section className="panel">
          {page === "个人资产" && (
            <div className="ysentry">
              <Sparkles />
              <div>
                <b>我的创作画像 · {profile.assets.length} 项</b>
                <p>管理从参考作品中提炼的表达、风格与动效。</p>
              </div>
              <button className="prime" onClick={portrait}>
                查看个人画像
                <ChevronRight />
              </button>
            </div>
          )}
          {rows.map((t, i) => (
            <button
              className="task"
              key={t}
              onClick={() => pop("配置 · " + t, opts.记录[t] || "")}
            >
              <span className="spark">{React.createElement(icon[page])}</span>
              <div className="grow">
                <strong>{t}</strong>
                <div className="sub">
                  {opts.记录[t] ||
                    opts.偏好[t] ||
                    (page === "技能库"
                      ? "个人版本 v1.0 · " + steps[i]
                      : page === "系统管理"
                        ? "未连接 · 设置预览"
                        : "点击查看与编辑备注")}
                </div>
              </div>
              <ChevronRight />
            </button>
          ))}
        </section>
      </>
    );
  }
  function modalView() {
    const config = modal.startsWith("配置"),
      key = modal.slice(5);
    const field = (
      <textarea
        autoFocus
        value={value}
        onChange={(e) => V(e.target.value)}
        placeholder="输入内容，刷新后自动清空…"
      />
    );
    const ok = (label, fn) => (
      <button className="prime" onClick={fn}>
        {label}
        <ArrowRight />
      </button>
    );
    if (modal === "环节详情")
      return (
        <>
          <h3>
            {phase} · {w.title}
          </h3>
          <p>
            {
              {
                采集: "资料清单 · 原始想法、品牌图、示例录屏",
                拆解: "参考观察 · 先演示结果，再回到具体的操作。把开头留给一个能看懂的画面。",
                素材: "可用素材 · 个人 IP 标准形象、演示录屏。原片仅保留一份，其他位置通过编号引用。",
                选题: w.idea,
                录制: "交给本人录制 · 查看口播与待补拍的镜头。首版不自动剪辑。",
              }[phase]
            }
          </p>
          <article>
            {phase === "录制"
              ? w.voice || w.body
              : "我的补充 · " +
                (w.notes.filter((v) => v.startsWith(phase)).at(-1) || "暂无")}
          </article>
          {field}
          <div className="row">
            <button
              className="line"
              onClick={() => {
                set({ waiting: phase, status: "待补充" });
                close();
                F("已预约 · " + phase);
              }}
            >
              到这里等我
            </button>
            {ok("补充意见", () => {
              if (!value.trim()) return F("请先写下意见");
              set({ notes: [...w.notes, phase + "｜" + value] });
              close();
              C(true);
            })}
          </div>
        </>
      );
    if (modal === "添加对标账号")
      return (
        <>
          {field}
          {ok("加入对标", () => {
            if (!value.trim()) return;
            const authors = opts.authors || [];
            O({
              ...opts,
              authors: [...authors, value],
              track: [...(opts.track ?? [0, 1, 2]), 4 + authors.length],
            });
            close();
          })}
        </>
      );
    if (modal === "搜索")
      return (
        <>
          <input
            autoFocus
            placeholder="搜索作品或功能"
            value={value}
            onChange={(e) => V(e.target.value)}
          />
          {[...nav, ...tools, ...works.map((x) => x.title)]
            .filter((t) => t.includes(value))
            .map((t, i) => (
              <button
                key={i}
                className="task"
                onClick={() => {
                  const x = works.find((y) => y.title === t);
                  x ? open(x) : go(t);
                }}
              >
                {t}
                <i />
                <ChevronRight />
              </button>
            ))}
        </>
      );
    if (modal === "通知")
      return (
        <>
          {works.filter((x) => x.status.startsWith("待")).map(task)}
          <p>以上为演示通知</p>
        </>
      );
    if (modal === "历史版本")
      return (
        <>
          {w.ver.map((v, i) => (
            <button
              className="task"
              key={i}
              onClick={() => {
                set({
                  ...v,
                  status: "草稿",
                  ver: [
                    ...w.ver,
                    {
                      body: w.body,
                      cover: w.cover,
                      voice: w.voice,
                      name: "恢复前",
                    },
                  ],
                });
                close();
                F("已恢复演示版本");
              }}
            >
              v{i + 1} · {v.name}
              <i />
              恢复版本
            </button>
          ))}
          {!w.ver.length && <p>确认一个步骤后，会在这里保留一份演示版本。</p>}
        </>
      );
    if (modal === "切换技能")
      return (
        <>
          {[skills[step], "简洁叙事 · 个人版", "创作助手 · 默认版"].map((x) => (
            <button
              className="task"
              key={x}
              onClick={() => {
                set({ skills: w.skills.map((a, i) => (step === i ? x : a)) });
                close();
                F("仅替换本作品的当前步骤");
              }}
            >
              {x}
              <i />
              {w.skills[step] === x && <Check />}
            </button>
          ))}
        </>
      );
    if (modal === "参考拆解")
      return (
        <>
          <img className="view" src={img(value)} />
          <p>
            视觉观察 ·
            让标题与角色的表情形成呼应。缩小到手机尺寸，检查第一眼能否看清主题。
          </p>
          {ok(opts.收藏.includes(value) ? "取消收藏" : "收藏到我的参考", () => {
            O({
              ...opts,
              收藏: opts.收藏.includes(value)
                ? opts.收藏.filter((x) => x !== value)
                : [...opts.收藏, value],
            });
            close();
          })}
        </>
      );
    if (modal === "分析示例")
      return (
        <>
          <h3>{value}</h3>
          <p>观察 · 先展示结果，再按步骤解释方法。</p>
          <p>证据示意 · 片段 A 00:03 出现完成效果，00:08 切入步骤。</p>
          <p>适合演示类作品。样本不足，暂不写入个人规则。</p>
        </>
      );
    if (modal === "语音对话")
      return (
        <>
          <div className="wave">
            {Array.from({ length: 28 }, (_, i) => (
              <b
                key={i}
                style={{
                  height: 12 + Math.sin(i * 4) ** 2 * 38,
                  animationDelay: i / 12 + "s",
                }}
              />
            ))}
          </div>
          <p>模拟语音转写 · 不调用麦克风</p>
          <textarea
            value={value || "开头先讲自己的经历，别急着介绍功能。"}
            onChange={(e) => V(e.target.value)}
          />
          {ok("带入输入框", () => {
            T(text + (value || "开头先讲自己的经历，别急着介绍功能。"));
            close();
          })}
        </>
      );
    if (modal === "添加素材")
      return (
        <>
          {["演示录屏.mp4", "个人表达画像.md", "灵感手记.md"].map((t) => (
            <button
              className="task"
              key={t}
              onClick={() => {
                A(t);
                close();
              }}
            >
              <Paperclip />
              {t}
            </button>
          ))}
          <p>仅选择演示文件，不会访问本机资料。</p>
        </>
      );
    if (modal === "我的意见" || modal === "本步依据" || phases.includes(modal))
      return (
        <>
          <p>原始想法 · {w.idea}</p>
          <p>当前技能 · {w.skills[step]}</p>
          {w.styleRefs?.map((r) => (
            <article key={r.key}>
              <b>
                {r.title} · {r.scope}
              </b>
              <p>{r.rule}</p>
              <button onClick={() => deep(r.id, r.i)}>查看深度拆解</button>
            </article>
          ))}
          <p>参考 · 个人表达画像 / 品牌形象</p>
          {w.refs?.map((r) => (
            <article key={r.key}>
              <b>{r.tag}</b>
              <p>{r.content}</p>
              <button
                onClick={() => {
                  go("采集");
                  begin(r.id);
                }}
              >
                查看来源拆解
              </button>
            </article>
          ))}
          {w.notes.map((x, i) => (
            <article key={i}>{x}</article>
          ))}
          {ok("补充我的想法", () => {
            close();
            C(true);
            setTimeout(
              () => document.querySelector(".tiny textarea")?.focus(),
              50,
            );
          })}
        </>
      );
    if (modal === "发布材料")
      return (
        <>
          {field}
          <p>预览可选中复制，不会实际发布。</p>
        </>
      );
    if (modal === "关于预览")
      return (
        <>
          <p>叶十七的 AI 工作台 · M1 交互预览</p>
          <p>
            页面使用演示数据与本机新版 IP 图。所有编辑只保留到本次刷新，未连接
            M0 数据库、AI、录音、下载与发布服务。
          </p>
          {ok("重置本次演示", () => location.reload())}
        </>
      );
    return (
      <>
        {["新建作品", "随手任务"].includes(modal) && (
          <>
            <p>选择项目 · 仅设置本次演示的归属</p>
            {tabs(opts.项目, location, L)}
          </>
        )}
        {config && page === "个人资产" && (
          <>
            <div className="persona">
              <img src={img(key === "个人 IP 形象" ? 3 : 1)} />
              <div>
                <strong>叶十七 · {key}</strong>
                <p>私人资产 · 默认仅本人可见</p>
              </div>
            </div>
            {tabs(["想要尝试", "实际采用", "仅作背景"], mode, Mode)}
          </>
        )}
        {config && page === "技能库" && (
          <>
            <p>版本选择</p>
            {tabs(["跟随默认", "固定 v1.0", "试用新版"], mode, Mode)}
          </>
        )}
        {config && page === "系统管理" && (
          <>
            <p>模拟状态 · 不连接外部服务</p>
            {tabs(["跟随默认", "本机处理", "每次询问"], mode, Mode)}
          </>
        )}
        {config && (
          <p>
            {page === "技能库"
              ? "默认绑定 · 兼容升级在下次执行时生效。"
              : "演示备注 · 不保存到真实工作区。"}
          </p>
        )}
        {field}
        {ok(
          config
            ? "保存演示备注"
            : modal === "新建作品"
              ? "开始创作"
              : "添加到演示",
          () => {
            if (!value.trim() && !config) return F("请先输入内容");
            if (config)
              O({
                ...opts,
                记录: { ...opts.记录, [key]: value },
                偏好: { ...opts.偏好, [key]: mode },
              });
            else if (modal === "新建作品") return create(value);
            else if (modal === "新建项目")
              O({ ...opts, 项目: [...new Set([...opts.项目, value])] });
            else {
              O({
                ...opts,
                图库: [
                  ...opts.图库,
                  modal === "添加参考"
                    ? "解析参考 · " + value
                    : location + " · " + value,
                ],
              });
              go("任务中心");
            }
            close();
            F("已更新本次演示");
          },
        )}
      </>
    );
  }
  return (
    <div
      className={"app " + (narrow ? "narrow " : "") + (mobile ? "mobile" : "")}
    >
      {mobile && <div className="mask" onClick={() => H(false)} />}
      <aside>
        <button className="brand" onClick={() => go("今天")}>
          <img src={img(0)} />
          <b>AI 工作台</b>
        </button>
        <button className="prime new" onClick={() => pop("新建作品")}>
          <Plus />
          <span>新建作品</span>
        </button>
        {nav.map((n) => act(n))}
        <hr />
        <label>常用</label>
        {quick.map((n) => act(n))}
        <i />
        {act("系统管理")}
        <button className="profile" onClick={() => go("个人资产")}>
          <img src={img(1)} />
          <div>
            <strong>叶十七</strong>
            <small>个人工作区</small>
          </div>
          <ChevronRight />
        </button>
      </aside>
      <main>
        <header>
          <button
            title="切换侧栏"
            onClick={() => (innerWidth < 800 ? H(!mobile) : N(!narrow))}
          >
            <PanelLeft />
          </button>
          <span className="divider" />
          {edit || tools.includes(page) ? (
            <>
              <button onClick={() => go(edit ? "作品" : "工具")}>
                {edit ? "作品" : "工具"}
              </button>
              <ChevronRight />
            </>
          ) : null}
          <b>{edit ? "创作工作区" : page}</b>
          <i />
          <button className="search" onClick={() => pop("搜索")}>
            <Search />
            <span>搜索工作台</span>
            <kbd>Ctrl K</kbd>
          </button>
          <button className="demo" onClick={() => pop("关于预览")}>
            <em />
            交互预览
          </button>
          <button title="通知" className="bell" onClick={() => pop("通知")}>
            <Bell />
          </button>
        </header>
        <div className={"wrap " + (edit ? "wide" : "")}>
          {home ? today() : edit ? workspace() : listPage()}
        </div>
      </main>
      {modal && (
        <div className="mask top" onClick={close}>
          <section
            className="panel modal"
            role="dialog"
            aria-label={modal}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bar">
              <h2>{modal}</h2>
              <i />
              <button title="关闭" onClick={close}>
                <X />
              </button>
            </div>
            {modalView()}
          </section>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
