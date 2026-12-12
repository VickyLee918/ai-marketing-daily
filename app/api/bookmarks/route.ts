import { userBookmarks, bookmark } from "@/lib/brief-store";
export const dynamic="force-dynamic";
export async function GET(request:Request) {
  const uid=request.headers.get("oai-authenticated-user-id");
  if(!uid) return Response.json({error:"请先登录"},{status:401});
  return Response.json({ids:await userBookmarks(uid)},{headers:{"Cache-Control":"no-store"}});
}
export async function POST(request:Request) {
  const uid=request.headers.get("oai-authenticated-user-id");
  if(!uid) return Response.json({error:"请先登录"},{status:401});
  if(request.headers.get("origin")!==new URL(request.url).origin) return new Response("Forbidden",{status:403});
  try { const body=await request.json() as {articleId:string;saved:boolean};
    if(typeof body.saved!=="boolean") throw new Error("收藏状态无效");
    await bookmark(uid,body.articleId,body.saved);return Response.json({ok:true});
  } catch {return Response.json({error:"收藏未保存，请重试"},{status:400});}
}
