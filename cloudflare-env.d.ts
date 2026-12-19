declare namespace Cloudflare {
  interface Env {
    TRUSTED_SITE_AUTH?: string;
    TRIP_JOURNAL_CODE?: string;
    DB?: D1Database;
    BUCKET?: R2Bucket;
  }
}
