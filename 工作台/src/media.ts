import type { Space } from "./workspace.js";
import { fileHash } from "./workspace.js";
export function locate(s: Space, id: string, startMs: number, endMs: number) {
  if (
    !Number.isSafeInteger(startMs) ||
    !Number.isSafeInteger(endMs) ||
    startMs < 0 ||
    endMs <= startMs
  )
    throw Error("无效时间段");
  const media = s.db
    .prepare("SELECT location,hash FROM media WHERE id=?")
    .get(id);
  if (!media) throw Error("素材未登记");
  const path = String(media.location);
  if (fileHash(path) !== media.hash) throw Error("原片内容变化");
  return { id, path, startMs, endMs };
}
