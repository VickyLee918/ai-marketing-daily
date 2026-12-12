import { env } from "cloudflare:workers";
import { isPublisher } from "@/lib/publisher";
import { ensureHistory } from "@/lib/bootstrap";
import { validateDigest } from "@/lib/brief-store";
import { validateGitHubDigest } from "@/lib/github-store";

export const dynamic = "force-dynamic";

/** Public issues only. No keys, publisher identity, bookmarks, or private settings. */
export async function GET() {
  try {
    await ensureHistory();
    if (!env.DB) throw new Error("数据库不可用");
    const [news, github] = await Promise.all([
      env.DB.prepare("SELECT payload FROM digests ORDER BY date DESC").all<{payload:string}>(),
      env.DB.prepare("SELECT payload FROM github_digests ORDER BY date DESC").all<{payload:string}>(),
    ]);
    const archive = {
      format: "ai-marketing-brief-archive",
      version: 1,
      exportedAt: new Date().toISOString(),
      data: {
        digests: news.results.map(row => JSON.parse(row.payload)),
        githubDigests: github.results.map(row => JSON.parse(row.payload)),
      },
    };
    return new Response(JSON.stringify(archive, null, 2), {headers:{
      "Content-Type":"application/json; charset=utf-8",
      "Content-Disposition":`attachment; filename="ai-brief-full-backup-${archive.exportedAt.slice(0,10)}.json"`,
      "Cache-Control":"no-store",
    }});
  } catch { return Response.json({error:"完整备份导出失败，请稍后重试"}, {status:503}); }
}

/** Add-only migration: existing dates are preserved, and every record is validated first. */
export async function POST(request:Request) {
  if (!isPublisher(request)) return Response.json({error:"仅所有者可以导入历史"}, {status:403});
  const origin=request.headers.get("origin");
  if (origin && origin!==new URL(request.url).origin) return new Response("Forbidden",{status:403});
  try {
    if(Number(request.headers.get("content-length"))>20000000)return new Response("Too large",{status:413});
    const raw=await request.text();
    if(raw.length>20000000)return new Response("Too large",{status:413});
    const archive=JSON.parse(raw);
    if(archive.format!=="ai-marketing-brief-archive"||archive.version!==1)throw new Error("不支持的备份格式");
    const news=archive.data?.digests;
    const github=archive.data?.githubDigests;
    if(!Array.isArray(news)||!Array.isArray(github)||news.length>2000||github.length>2000)throw new Error("备份记录无效或需分批导入");
    const digests=news.map(validateDigest);
    const projects=github.map(validateGitHubDigest);
    if(new Set(digests.map(d=>d.date)).size!==digests.length||new Set(projects.map(d=>d.date)).size!==projects.length)throw new Error("备份包含重复日期");
    await ensureHistory();
    if(!env.DB)throw new Error("数据库不可用");
    const updatedAt=new Date().toISOString();
    const statements=[
      ...digests.map(d=>env.DB!.prepare("INSERT INTO digests (date, payload, updated_at) VALUES (?, ?, ?) ON CONFLICT(date) DO NOTHING").bind(d.date,JSON.stringify(d),updatedAt)),
      ...projects.map(d=>env.DB!.prepare("INSERT INTO github_digests (date, payload, updated_at) VALUES (?, ?, ?) ON CONFLICT(date) DO NOTHING").bind(d.date,JSON.stringify(d),updatedAt)),
    ];
    let inserted=0;
    for(let i=0;i<statements.length;i+=50){
      const results=await env.DB.batch(statements.slice(i,i+50));
      inserted+=results.reduce((n,r)=>n+r.meta.changes,0);
    }
    return Response.json({ok:true,news:digests.length,github:projects.length,inserted,policy:"已有日期保留，重复导入不覆盖"});
  }catch(error){return Response.json({error:error instanceof Error?error.message:"导入失败"},{status:400});}
}
