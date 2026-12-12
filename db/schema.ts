import { sqliteTable, text, primaryKey } from "drizzle-orm/sqlite-core";

export const digests = sqliteTable("digests", {
  date: text("date").primaryKey(),
  payload: text("payload").notNull(),
  updatedAt: text("updated_at").notNull(),
});
export const bookmarks = sqliteTable("bookmarks", {
  userId: text("user_id").notNull(),
  articleId: text("article_id").notNull(),
}, (t) => [primaryKey({columns: [t.userId, t.articleId]})]);

export const githubDigests = sqliteTable("github_digests", {
  date: text("date").primaryKey(),
  payload: text("payload").notNull(),
  updatedAt: text("updated_at").notNull(),
});
