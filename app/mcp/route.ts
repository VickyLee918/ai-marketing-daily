import {context,publish} from "@/lib/brief-store";
import { githubContext, publishGitHubDigest } from "@/lib/github-store";
import { isPublisher } from "@/lib/publisher";
const fields=["id","tool","title","category","summary","value","action","availability","sourceName","sourceUrl","kind"];
const articleProperties=Object.fromEntries(fields.map(k=>[k,{type:"string"}]));
const projectFields=["repository","category","summary","value","action","requirements","license","selection"];
const githubTools=[
 {name:"github_context",description:"读取 GitHub 专项检索规则及最近 30 期，供六方向搜索与去重。",inputSchema:{type:"object",properties:{}}},
 {name:"publish_github_digest",description:"保存 GitHub 每日项目精选，不覆盖新闻早报；写后用 github_context 核对。",inputSchema:{type:"object",properties:{date:{type:"string"},note:{type:"string"},queries:{type:"array",minItems:1,maxItems:60,items:{type:"string"}},projects:{type:"array",maxItems:12,items:{type:"object",properties:{...Object.fromEntries(projectFields.map(k=>[k,{type:"string"}])),lastPushedAt:{type:["string","null"]},stars:{type:["integer","null"]}},required:[...projectFields,"lastPushedAt","stars"]}}},required:["date","note","queries","projects"]}}
];
export async function POST(request:Request) {
  let id:unknown=null;
  try {
    const r=await request.json() as {id:unknown;method:string;params?:{name:string;arguments?:unknown}};id=r.id;
    let result:unknown;
    if(r.method==="server/discover") result={supportedVersions:["2026-07-28"],capabilities:{tools:{}}};
    else if(r.method==="initialize") result={protocolVersion:"2026-07-28",capabilities:{tools:{}},serverInfo:{name:"AI早报",version:"1.0.0"}};
    else if(r.method.startsWith("notifications/")) return new Response(null,{status:202});
    else if(r.method==="tools/list") result={tools:[{name:"brief_context",description:"读取 AI 早报及 GitHub 专项规则、历史和收藏，供每日更新。",inputSchema:{type:"object",properties:{}}},{name:"publish_digest",description:"写入经原始来源核实的中文早报。同日期覆盖，写后用 brief_context 核对。",inputSchema:{type:"object",properties:{date:{type:"string"},note:{type:"string"},articles:{type:"array",maxItems:8,items:{type:"object",properties:{...articleProperties,publishedAt:{type:["string","null"]}},required:[...fields,"publishedAt"]}}},required:["date","note","articles"]}},...githubTools]};
    else if(r.method==="tools/call") {
      try {
        const owner=isPublisher(request);
        if ((r.params?.name==="publish_digest" || r.params?.name==="publish_github_digest") && !owner) throw new Error("仅所有者可发布资讯");
        const data=r.params?.name==="brief_context"?await context(owner ? request.headers.get("oai-authenticated-user-id") ?? undefined : undefined):r.params?.name==="publish_digest"?await publish(r.params.arguments):r.params?.name==="github_context"?await githubContext():r.params?.name==="publish_github_digest"?await publishGitHubDigest(r.params.arguments):(()=>{throw new Error("未知工具")})();
        result={content:[{type:"text",text:JSON.stringify(data)}]};
      }catch(e){result={isError:true,content:[{type:"text",text:e instanceof Error?e.message:"操作失败"}]};}
    }else return Response.json({jsonrpc:"2.0",id,error:{code:-32601,message:"Method not found"}});
    return Response.json({jsonrpc:"2.0",id,result});
  }catch{return Response.json({jsonrpc:"2.0",id,error:{code:-32700,message:"Invalid request"}},{status:400});}
}
