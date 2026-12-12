import { githubContext, publishGitHubDigest } from "@/lib/github-store";
import { isPublisher } from "@/lib/publisher";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const date = new URL(request.url).searchParams.get("date");
  if (date !== null && (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0,10)!==date)) return Response.json({error:"日期无效"},{status:400});
  try { return Response.json(await githubContext(date ?? undefined), {headers:{"Cache-Control":"no-store"}}); }
  catch { return Response.json({error:"GitHub 项目暂时读取失败"}, {status:503}); }
}
export async function POST(request: Request) {
  if (!isPublisher(request)) return Response.json({error:"仅所有者可更新项目"},{status:403});
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return new Response("Forbidden", {status:403});
  try {
    if (Number(request.headers.get("content-length")) > 160000) return new Response("Too large", {status:413});
    const raw = await request.text();
    if (raw.length > 160000) return new Response("Too large", {status:413});
    return Response.json(await publishGitHubDigest(JSON.parse(raw)));
  } catch (e) { return Response.json({error:e instanceof Error ? e.message : "项目写入失败"}, {status:400}); }
}
