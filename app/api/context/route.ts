import { context } from "@/lib/brief-store";
import { isPublisher } from "@/lib/publisher";
export const dynamic="force-dynamic";
export async function GET(request:Request) {
  const date=new URL(request.url).searchParams.get("date");
  if(date!==null&&(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date))return Response.json({error:"日期无效"},{status:400});
  try { return Response.json(await context(isPublisher(request) ? request.headers.get("oai-authenticated-user-id") ?? undefined : undefined,date??undefined),{headers:{"Cache-Control":"no-store"}}); }
  catch { return Response.json({error:"早报暂时读取失败，请稍后重试"},{status:503}); }
}
