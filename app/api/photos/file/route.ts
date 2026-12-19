import { env } from "cloudflare:workers";
import { getTripMember } from "../../../chatgpt-auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!await getTripMember()) return new Response("請先登入", { status: 401 });
  const key = new URL(request.url).searchParams.get("key") || "";
  if (!/^photos\/[1-9]\/\d{1,2}\/[a-f0-9-]+\.(jpg|png|webp)$/.test(key)) return new Response("找不到照片", { status: 404 });
  const bucket = env.BUCKET;
  if (!bucket) return new Response("照片儲存空間尚未啟用", { status: 503 });
  const object = await bucket.get(key);
  if (!object) return new Response("找不到照片", { status: 404 });
  const contentType = object.httpMetadata?.contentType || "application/octet-stream";
  return new Response(object.body, { headers: { "Content-Type": contentType, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
}
