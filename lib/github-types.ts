export const projectCategories = ["视频生成", "自动剪辑", "提示词与 Skill", "数字人与音频", "工作流与素材", "商品与画面控制"] as const;
export type ProjectCategory = typeof projectCategories[number];
export type GitHubProject = {
  repository: string;
  category: ProjectCategory;
  summary: string;
  value: string;
  action: string;
  requirements: string;
  license: string;
  lastPushedAt: string | null;
  stars: number | null;
  selection: "首次收录" | "重要更新" | "重新评估";
};
export type GitHubDigest = {
  date: string;
  note: string;
  queries: string[];
  projects: GitHubProject[];
};
