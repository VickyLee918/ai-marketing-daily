declare namespace Cloudflare {
  interface Env {
    PUBLISHER_EMAIL?: string;
    DB?: D1Database;
    BUCKET?: R2Bucket;
  }
}
