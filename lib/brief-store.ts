import { desc, eq, and } from "drizzle-orm";
import { getDb } from "@/db";
import { digests, bookmarks } from "@/db/schema";
import type { Digest, Article } from "./brief-types";
import { editorial } from "./editorial";
import { githubContext } from "./github-store";
import { githubEditorial } from "./github-editorial";
import { publishingRules } from "./publisher";
import { ensureHistory } from "./bootstrap";

export async function context(publisherUserId?: string, date?: string) {
  await ensureHistory();
  const db = getDb();
  const rows = date ? await db.select().from(digests).where(eq(digests.date,date)).limit(1) : await db.select().from(digests).orderBy(desc(digests.date)).limit(30);
  const newsDates = await db.select({date:digests.date}).from(digests).orderBy(desc(digests.date));
  const saved = publisherUserId ? await db.select().from(bookmarks).where(eq(bookmarks.userId,publisherUserId)) : [];
  const github = await githubContext(date);
  const availableDates=[...new Set([...newsDates.map(r=>r.date),...github.availableDates])].sort().reverse();
  return { editorial: editorial + "\n\n" + githubEditorial + "\n\n" + publishingRules, githubEditorial: githubEditorial + "\n\n" + publishingRules, availableDates, githubDigests: github.reports, digests: rows.map(r => ({...JSON.parse(r.payload), updatedAt:r.updatedAt})), savedArticleIds: [...new Set(saved.map(r => r.articleId))] };
}
export function validateDigest(input: unknown): Digest {
  if (!input || typeof input !== "object") throw new Error("日报必须是对象");
  const d = input as Digest;
  const today = new Intl.DateTimeFormat("en-CA", { timeZone:"Asia/Shanghai", year:"numeric", month:"2-digit", day:"2-digit" }).format(new Date());
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.date) || d.date > today || new Date(d.date).toISOString().slice(0,10) !== d.date) throw new Error("日报日期无效或晚于今天");
  if (typeof d.note !== "string" || d.note.length > 1500 || !Array.isArray(d.articles) || d.articles.length > 8) throw new Error("日报需包含说明，最多 8 条");
  const seen = new Set();
  for (const a of d.articles) {
    for (const k of ["id","tool","title","category","summary","value","action","availability","sourceName","sourceUrl","kind"] as (keyof Article)[]) {
      if (typeof a[k] !== "string" || !(a[k] as string).trim() || (a[k] as string).length > 2000) throw new Error(`缺少或无效字段 ${k}`);
    }
    if (!/^[a-z0-9-]{3,160}$/.test(a.id) || seen.has(a.id)) throw new Error("事件 id 必须唯一且稳定");
    seen.add(a.id);
    if (!["视频制作","办公提效","工具与技能","行业动态"].includes(a.category) || !["新消息","值得补看"].includes(a.kind)) throw new Error("分类无效");
    const u = new URL(a.sourceUrl);
    if (u.protocol !== "https:" || u.username || u.password) throw new Error("原始来源必须为 HTTPS");
    if (a.publishedAt !== null && (!/^\d{4}-\d{2}-\d{2}$/.test(a.publishedAt) || a.publishedAt > today || new Date(a.publishedAt).toISOString().slice(0,10) !== a.publishedAt)) throw new Error("发布日期无效");
  }
  return d;
}
export async function publish(input: unknown) {
  const digest = validateDigest(input);
  const updatedAt = new Date().toISOString();
  await getDb().insert(digests).values({date:digest.date,payload:JSON.stringify(digest),updatedAt}).onConflictDoUpdate({target:digests.date,set:{payload:JSON.stringify(digest),updatedAt}});
  return {date:digest.date,count:digest.articles.length,updatedAt};
}
export async function userBookmarks(userId: string) {
  return (await getDb().select().from(bookmarks).where(eq(bookmarks.userId,userId))).map(b=>b.articleId);
}
export async function bookmark(userId:string, articleId:string, saved:boolean) {
  if (!/^[a-z0-9-]{3,160}$/.test(articleId)) throw new Error("无效事件 id");
  const db=getDb();
  if (saved) {
    const c=await context();
    if (!c.digests.some((d:Digest)=>d.articles.some(a=>a.id===articleId))) throw new Error("资讯不存在");
    await db.insert(bookmarks).values({userId,articleId}).onConflictDoNothing();
  } else await db.delete(bookmarks).where(and(eq(bookmarks.userId,userId),eq(bookmarks.articleId,articleId)));
}
