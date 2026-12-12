import { publish } from "@/lib/brief-store";
import { isPublisher } from "@/lib/publisher";
export async function POST(request:Request) {
  if (!isPublisher(request)) return Response.json({error:"仅所有者可更新早报"},{status:403});
  if (request.headers.get("origin") && request.headers.get("origin")!==new URL(request.url).origin) return new Response("Forbidden",{status:403});
  if (Number(request.headers.get("content-length"))>100000) return new Response("Too large",{status:413});
  try {
    const raw=await request.text();
    if(raw.length>100000) return new Response("Too large",{status:413});
    return Response.json(await publish(JSON.parse(raw)));
  } catch(e) {return Response.json({error:e instanceof Error?e.message:"写入失败"},{status:400});}
}
