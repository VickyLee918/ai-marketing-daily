import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { githubDigests } from "@/db/schema";
import { projectCategories, type GitHubDigest } from "./github-types";
import { githubEditorial } from "./github-editorial";
import { publishingRules } from "./publisher";
import { ensureHistory } from "./bootstrap";

export async function githubContext(date?: string) {
  await ensureHistory();
  const db = getDb();
  const [rows, dates] = await Promise.all([
    date
      ? db.select().from(githubDigests).where(eq(githubDigests.date,date)).limit(1)
      : db.select().from(githubDigests).orderBy(desc(githubDigests.date)).limit(30),
    db.select({date:githubDigests.date}).from(githubDigests).orderBy(desc(githubDigests.date)),
  ]);
  return { editorial: githubEditorial + "\n\n" + publishingRules, availableDates:dates.map(r=>r.date), reports: rows.map(r => ({ ...JSON.parse(r.payload), updatedAt: r.updatedAt })) };
}

export function validateGitHubDigest(input: unknown): GitHubDigest {
  if (!input || typeof input !== "object") throw new Error("项目报告必须为对象");
  const d = input as GitHubDigest;
  const today = new Intl.DateTimeFormat("en-CA", {timeZone:"Asia/Shanghai",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
  if (typeof d.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(d.date) || d.date > today || new Date(d.date).toISOString().slice(0,10) !== d.date) throw new Error("检索日期无效");
  if (typeof d.note !== "string" || !d.note.trim() || d.note.length > 2000) throw new Error("请提供覆盖说明");
  if (!Array.isArray(d.queries) || !d.queries.length || d.queries.length > 60 || d.queries.some(q => typeof q !== "string" || !q.trim() || q.length > 500)) throw new Error("检索词无效");
  if (!Array.isArray(d.projects) || d.projects.length > 12) throw new Error("最多推荐 12 个项目");
  const seen = new Set<string>();
  for (const p of d.projects) {
    if (!p || typeof p !== "object") throw new Error("项目字段无效");
    if (typeof p.repository !== "string" || !/^[a-zA-Z0-9][a-zA-Z0-9-]{0,38}\/[a-zA-Z0-9_.-]{1,100}$/.test(p.repository)) throw new Error("仓库名称需为 owner/name");
    const key = p.repository.toLowerCase();
    if (seen.has(key)) throw new Error("同一报告不能重复仓库");
    seen.add(key);
    if (!(projectCategories as readonly string[]).includes(p.category) || !["首次收录","重要更新","重新评估"].includes(p.selection)) throw new Error("项目分类或收录状态无效");
    for (const field of ["summary","value","action","requirements","license"] as const) {
      if (typeof p[field] !== "string" || !p[field].trim() || p[field].length > 2000) throw new Error("项目说明缺失: " + field);
    }
    if (p.stars !== null && (!Number.isSafeInteger(p.stars) || p.stars < 0)) throw new Error("Star 需为非负整数或 null");
    if (p.lastPushedAt !== null && (typeof p.lastPushedAt !== "string" || !/^\d{4}-\d{2}-\d{2}T/.test(p.lastPushedAt) || !Number.isFinite(Date.parse(p.lastPushedAt)) || Date.parse(p.lastPushedAt) > Date.now())) throw new Error("最近推送时间无效");
  }
  return d;
}

export async function publishGitHubDigest(input: unknown) {
  const d = validateGitHubDigest(input);
  const payload = JSON.stringify(d);
  const updatedAt = new Date().toISOString();
  await getDb().insert(githubDigests).values({date:d.date,payload,updatedAt}).onConflictDoUpdate({target:githubDigests.date,set:{payload,updatedAt}});
  return {date:d.date,count:d.projects.length,updatedAt};
}
