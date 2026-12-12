export type Article = {
  id: string;
  tool: string;
  title: string;
  category: "视频制作" | "办公提效" | "工具与技能" | "行业动态";
  summary: string;
  value: string;
  action: string;
  availability: string;
  sourceName: string;
  sourceUrl: string;
  publishedAt: string | null;
  kind: "新消息" | "值得补看";
};
export type Digest = { date: string; note: string; articles: Article[] };
