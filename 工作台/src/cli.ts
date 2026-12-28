import { init, summary } from "./workspace.js";
import { fileURLToPath } from "node:url";
const s = init(fileURLToPath(new URL("../../../个人工作区/", import.meta.url)));
try {
  console.log("V2 M0 工作区已就绪", s.root);
  console.log("SQLite", s.db.prepare("PRAGMA integrity_check").get());
  console.log(summary(s));
} finally {
  s.db.close();
}
