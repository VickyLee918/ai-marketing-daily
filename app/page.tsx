"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUpRight, ArrowDown, Sparkles, Film, Workflow, Coffee, Radio, RotateCw } from "lucide-react";
import { firstDigest } from "@/lib/first-digest";
import type { Digest, Article } from "@/lib/brief-types";
import type { GitHubDigest } from "@/lib/github-types";
import GitHubProjects from "@/components/github-projects";

type DailyData = {digests:Digest[];githubDigests:GitHubDigest[];availableDates:string[]};
const icons={"视频制作":Film,"办公提效":Coffee,"工具与技能":Workflow,"行业动态":Radio};
export default function Home(){
 const [data,setData]=useState<DailyData>({digests:[firstDigest],githubDigests:[],availableDates:[firstDigest.date]});
 const [selectedDate,setSelectedDate]=useState("");
 const selectedDateRef=useRef("");
 const requestVersion=useRef(0);
 const [error,setError]=useState("");
 const [busy,setBusy]=useState(false);
 const [checkedAt,setCheckedAt]=useState("");
 const refresh=useCallback(async()=>{
  const version=++requestVersion.current;
  const chosen=selectedDateRef.current;
  setBusy(true);
  try{
   const r=await fetch("/api/context"+(chosen?"?date="+encodeURIComponent(chosen):""),{cache:"no-store"});
   if(!r.ok)throw new Error();
   const value=await r.json() as DailyData;
   if(!Array.isArray(value.digests)||!Array.isArray(value.githubDigests)||!Array.isArray(value.availableDates))throw new Error();
   if(version!==requestVersion.current)return;
   setData(value);setError("");
   setCheckedAt(new Date().toLocaleTimeString("zh-CN",{timeZone:"Asia/Shanghai",hour:"2-digit",minute:"2-digit"}));
  }catch{if(version===requestVersion.current)setError("该日期内容暂时读取失败，请重试。");}
  finally{if(version===requestVersion.current)setBusy(false);}
 },[]);
 useEffect(()=>{
  const readUrl=()=>{
   const url=new URL(window.location.href);
   const value=url.searchParams.get("date")??url.searchParams.get("githubDate")??"";
   const chosen=/^\d{4}-\d{2}-\d{2}$/.test(value)?value:"";
   selectedDateRef.current=chosen;setSelectedDate(chosen);
   if(url.searchParams.has("githubDate")){url.searchParams.delete("githubDate");if(chosen)url.searchParams.set("date",chosen);window.history.replaceState(window.history.state,"",url);}
   void refresh();
  };
  readUrl();window.addEventListener("popstate",readUrl);
  const timer=setInterval(()=>void refresh(),300000);
  return()=>{clearInterval(timer);window.removeEventListener("popstate",readUrl);requestVersion.current++;};
 },[refresh]);
 function chooseDate(value:string){
  selectedDateRef.current=value;setSelectedDate(value);
  const url=new URL(window.location.href);
  url.searchParams.delete("githubDate");
  if(value)url.searchParams.set("date",value);else url.searchParams.delete("date");
  window.history.replaceState(window.history.state,"",url);
  void refresh();
 }
 const activeDate=selectedDate||data.availableDates[0]||data.digests[0]?.date||firstDigest.date;
 const existingDigest=data.digests.find(item=>item.date===activeDate);
 const digest:Digest=existingDigest??{date:activeDate,note:busy?"正在读取所选日期的早报…":error?"所选日期读取失败，请重新获取。":"该日期暂无新闻早报，可查看下方同日 GitHub 项目记录。",articles:[]};
 const githubReport=data.githubDigests.find(item=>item.date===activeDate)??null;

 const date=new Date(digest.date+"T08:00:00+08:00");
 const news=digest.articles.filter(a=>a.kind==="新消息");
 const catchup=digest.articles.filter(a=>a.kind==="值得补看");
 return <>
  <header className="masthead"><a className="brand" href="/"><span className="brand-mark">a<span>i</span><i/></span><span>AI 早报<small>给营销人的每日灵感</small></span></a><span className="edition">THE DAILY ADVANTAGE <b>✳</b></span><nav className="header-actions" aria-label="页面导航"><a className="header-link" href="#github-projects">GitHub 精选</a><a className="header-link" href="#brief">开始阅读 <ArrowDown size={15}/></a></nav></header>
  <main><div className="report-datebar"><label htmlFor="report-date">查看日期</label><select id="report-date" value={selectedDate} onChange={e=>chooseDate(e.target.value)}><option value="">最新一期</option>{selectedDate&&!data.availableDates.includes(selectedDate)&&<option value={selectedDate}>{selectedDate}（暂无记录）</option>}{data.availableDates.map(value=><option key={value} value={value}>{value.replaceAll("-",".")}</option>)}</select><span>统一查看当天早报与 GitHub 项目</span><span className="report-sync" role="status" aria-live="polite">{busy?"正在读取…":checkedAt?checkedAt+" 已检查":""}</span></div><section className="intro"><div className="intro-copy"><p className="eyebrow"><i/>AI × 电商营销 · 每天值得一试</p><h1>好广告的下一步，<br/>从这里<span>先知道。</span></h1><p className="intro-description">替你找有用的 AI 工具、技能与制作方法。<br/>少翻几十个网页，多做一条好素材。</p><a className="read-link" href="#brief">读这一期 <span>↓</span></a></div><div className="date-block"><span className="date-month">{date.toLocaleDateString("en-US",{month:"short",timeZone:"Asia/Shanghai"}).toUpperCase()} / {date.getFullYear()}</span><span className="date-day">{String(date.getDate()).padStart(2,"0")}</span><span className="date-week">{date.toLocaleDateString("zh-CN",{weekday:"long",timeZone:"Asia/Shanghai"})}<i/>{digest.articles.length} 条精选</span><div className="date-note">为制作质量、素材产能<br/>和工作效率而选。</div></div></section>
  <section id="brief" className="brief"><div className="section-bar"><div><span className="section-number">01 —</span><h2>本期精选</h2><span className="issue-date">{digest.date.replaceAll("-",".")}</span></div><button className="refresh" onClick={refresh} disabled={busy}><RotateCw size={14} className={busy?"spinning":""}/>{busy?"检查中":"检查更新"}</button></div><p className="editor-note">{digest.note}</p>
  {error&&<p role="status" className="notice">{error}<button onClick={refresh}>重试</button></p>}
  {news.length>0&&<div className="news-grid">{news.map((a,i)=><Card key={a.id} a={a} index={i} featured={i===0}/>)}</div>}
  {catchup.length>0&&<><div className="catchup-heading"><span>✳</span><h3>新发现，也值得补一课</h3><p>不一定刚发布，但可能正好用得上。</p></div><div className="catchup-grid">{catchup.map((a,i)=><Card key={a.id} a={a} index={i+news.length}/>)}</div></>}
  {digest.articles.length===0&&<div className="empty"><Sparkles/><h3>{busy?"正在读取…":"该日期暂无新闻条目"}</h3><p>请查看本期说明或下方同日项目记录。</p></div>}
  </section><GitHubProjects report={githubReport} date={activeDate} busy={busy} error={error} checkedAt={checkedAt}/><section className="closing"><span>✳</span><p>消息的价值，在于<span>用起来。</span></p><small>挑一个与你当前项目有关的发现，先做一次小测试。</small></section></main>
  <footer><span>AI 早报 / 给营销人的每日灵感</span><p>原始来源可追溯 · 用途与试法为编辑建议 · 尚未实测</p><a href="/api/backup" download>导出全部历史记录</a></footer>
 </>;
}
function Card({a,index,featured=false}:{a:Article;index:number;featured?:boolean}){
 const Icon=icons[a.category]||Film;
 return <article className={"article"+(featured?" featured":"")}><div className="article-top"><span className="category"><Icon size={13}/>{a.category}</span><span className="article-no">{String(index+1).padStart(2,"0")}</span></div><div className="tool-name">{a.tool}</div><h3>{a.title}</h3><p className="summary">{a.summary}</p><div className="takeaway"><span>对你有什么用</span><p>{a.value}</p></div><div className="try"><span><Sparkles size={13}/>可以这样试</span><p>{a.action}</p></div><p className="availability"><span>可用状态</span>{a.availability}</p><div className="article-bottom"><span>{a.publishedAt?"发布于 "+a.publishedAt.replaceAll("-","."):"发布日期未确认"}</span><a href={a.sourceUrl} target="_blank" rel="noopener noreferrer" aria-label={"查看"+a.tool+"的"+a.sourceName}>{a.sourceName}<ArrowUpRight size={15}/></a></div></article>;
}
