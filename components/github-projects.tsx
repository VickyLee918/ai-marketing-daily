"use client";
import { ArrowUpRight, GitBranch } from "lucide-react";
import type { GitHubDigest } from "@/lib/github-types";

export default function GitHubProjects({report,date,busy,error,checkedAt}:{report:GitHubDigest|null;date:string;busy:boolean;error:string;checkedAt:string}){
  return <section id="github-projects" className="github-section" aria-labelledby="github-title">
    <div className="section-bar"><div><span className="section-number">02 —</span><h2 id="github-title"><GitBranch size={18}/>GitHub 项目精选</h2></div></div>
    <p className="editor-note">每天跟随早报搜索视频生成、自动剪辑、提示词与 Skill，以及相关制作工作流。首次收录不代表今天发布。</p>
    <div className="github-status" role="status" aria-live="polite"><span>{report?"检索日期 "+report.date.replaceAll("-",".")+" · "+report.projects.length+" 个项目":busy?"正在读取所选记录…":date?date.replaceAll("-",".")+" 暂无已发布记录":"尚无已发布的项目精选"}</span><span>{busy?"正在获取…":checkedAt?checkedAt+" 已检查":""}</span></div>
    {report&&<><p className="github-coverage">{report.note}</p><div className="github-list">{report.projects.map((p,index)=><article key={p.repository.toLowerCase()} className="github-project">
      <div className="github-project-heading"><span className="article-no">{String(index+1).padStart(2,"0")}</span><h3><a href={"https://github.com/"+p.repository} target="_blank" rel="noopener noreferrer">{p.repository}<ArrowUpRight size={15}/></a></h3><span className="github-tag">{p.category}</span></div>
      <p className="github-description">{p.summary}</p><p className="github-value"><strong>对广告制作的价值</strong>{p.value}</p>
      <p className="github-requirements"><strong>使用门槛</strong>{p.requirements}</p>
      <details className="github-details"><summary>试用方法与许可证</summary><p><strong>先做一个小测试</strong>{p.action}</p><p><strong>许可证</strong>{p.license}</p></details>
      <div className="github-project-meta"><span>{p.selection}</span><span>最近推送 {p.lastPushedAt?p.lastPushedAt.slice(0,10).replaceAll("-","."):"未确认"}</span>{p.stars!==null&&<span>★ {p.stars.toLocaleString("zh-CN")} · 检索时快照</span>}</div>
    </article>)}</div>{report.projects.length===0&&<p className="github-empty">本次未发现足够可靠的新项目，覆盖说明见上方。</p>}
    <details className="github-searches"><summary>查看本次检索范围 · {report.queries.length} 个查询</summary><ul>{report.queries.map((query,i)=><li key={i}>{query}</li>)}</ul></details></>}
    {!report&&!busy&&!error&&<p className="github-empty">{date?"所选日期暂无项目精选，可以切换其他日期或最新一期。":"专项结果将在完成搜索与核验后显示。"}</p>}
  </section>;
}
