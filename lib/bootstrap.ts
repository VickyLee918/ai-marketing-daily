import { env } from "cloudflare:workers";
import seed from "./migration-seed.json";

let initialized: Promise<void> | undefined;

/** Import public historical issues once per instance, without overwriting newer work. */
export function ensureHistory() {
  if (!initialized) initialized = (async () => {
    if (!env.DB) throw new Error("历史数据库不可用");
    const updatedAt = new Date().toISOString();
    const statements = [
      ...seed.digests.map(d => env.DB!.prepare("INSERT INTO digests (date, payload, updated_at) VALUES (?, ?, ?) ON CONFLICT(date) DO NOTHING").bind(d.date, JSON.stringify(d), updatedAt)),
      ...seed.githubDigests.map(d => env.DB!.prepare("INSERT INTO github_digests (date, payload, updated_at) VALUES (?, ?, ?) ON CONFLICT(date) DO NOTHING").bind(d.date, JSON.stringify(d), updatedAt)),
    ];
    if (statements.length) await env.DB.batch(statements);
  })().catch(error => { initialized = undefined; throw error; });
  return initialized;
}
