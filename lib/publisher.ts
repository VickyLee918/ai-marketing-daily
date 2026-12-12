import { env } from "cloudflare:workers";

// Identity headers are supplied and verified by Sites dispatch.
// Public visitors and service-only requests do not gain publishing rights.
export function isPublisher(request: Request) {
  const configured = env.PUBLISHER_EMAIL?.trim().toLowerCase();
  const email = request.headers.get("oai-authenticated-user-email")?.trim().toLowerCase();
  return Boolean(configured && email && email === configured);
}

export const publishingRules = `【公开站点的更新权限：优先于旧说明】
页面已准备开放公众阅读，但只有所有者可以发布资讯。每日任务必须通过本站已连接的 MCP 工具，以所有者身份调用 brief_context、github_context、publish_digest、publish_github_digest（名字以 tools/list 为准），分别写后读回核对。平台服务访问凭据只提供访问能力，不提供所有者身份，不能再用它直接 POST 发布接口，也不能伪造身份请求头。不要公开或索取发布者配置值。若所有者 MCP 连接不可用，保留原刊并报告需要恢复连接，不能通过放松权限解决。`;
