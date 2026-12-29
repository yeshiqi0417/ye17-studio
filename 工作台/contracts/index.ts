export type Privacy = "可公开" | "仅内部" | "仅本人";
export interface Work {
  id: string;
  title: string;
  goal: string;
  level: "L2";
  project?: string;
  budgetFen: number;
  allowExternal: boolean;
  revision: number;
  current: string | null;
}
export interface Stage {
  id: string;
  work: string;
  needs: string[];
  waiting: boolean;
  locked: string[];
  required: string[];
}
export interface Version {
  id: string;
  work: string;
  parent: string | null;
  task: string;
  inputHash: string;
  created: string;
  files: Record<string, string>;
  skill: Binding;
}
export interface Task {
  id: string;
  work: string;
  stage: string;
  revision: number;
  inputHash: string;
  parent: string | null;
  attempt: number;
  executor: "manual" | "fixture" | "harness" | "workbuddy" | "codex";
  budgetFen: number;
  skill: Binding;
  required: string[];
  output: "out";
  constraints: string[];
  feedback?: string;
  instructions?: string[];
  sourceVersion?: string;
  affected?: string[];
}
export interface Review {
  task: string;
  version: string;
  pass: boolean;
  reason: string;
  reviewer: string;
  evidence: string[];
}
export interface Intent {
  id: string;
  scope: string;
  original: string;
  instruction: string;
  privacy: Privacy;
  order: number;
  action: "预约" | "继续" | "锁定" | "解锁" | "修改" | "撤回";
  actor: "本人" | "AI";
  targetId?: string;
}
export interface Binding {
  id: string;
  version: string;
  source: "任务" | "作品" | "流程" | "用户" | "默认";
  mode: "本地" | "托管";
  compatible: boolean;
}
export const transitions = {
  排队: ["执行中", "取消"],
  执行中: ["已返回", "失败", "取消"],
  已返回: ["待验收", "退回"],
  待验收: ["通过", "退回"],
  通过: [],
  退回: [],
  失败: [],
  取消: [],
} as const;
export type State = keyof typeof transitions;
export const sections = [
  "01_脚本文案",
  "02_配音与时间轴",
  "03_画面素材",
  "04_剪辑工程",
  "05_成片交付",
  "06_发布包",
];
export const platforms = ["B站", "抖音", "小红书", "视频号", "公众号"];
export const l2 = [
  "文案.md",
  "口播稿.md",
  "标题.md",
  "镜头表.md",
  "素材引用.md",
  "封面.png",
];
export function externalAllowed(
  privacy: Privacy,
  approved: boolean,
  cost: number | null,
  remaining: number,
) {
  return (
    privacy === "可公开" &&
    approved &&
    cost !== null &&
    Number.isSafeInteger(cost) &&
    cost >= 0 &&
    cost <= remaining
  );
}
export function selectSkill(next: Binding, previous?: Binding) {
  if (next.compatible) return { skill: next, warning: "" };
  if (previous?.compatible && previous.id === next.id)
    return { skill: previous, warning: "新版不兼容，保留旧版" };
  throw Error("无兼容技能");
}
export function affected(scope: string) {
  return scope === "封面"
    ? ["封面", "发布包"]
    : ["口播", "镜头", "时长", "发布包"];
}
