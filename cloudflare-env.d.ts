declare namespace Cloudflare {
  interface Env {
    ADENTRA_LOGIN_PASSWORD: string;
    ADENTRA_SESSION_SECRET: string;
    DB?: D1Database;
    BUCKET?: R2Bucket;
  }
}
