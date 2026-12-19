import { env } from "cloudflare:workers";
import { getTripMember } from "../../chatgpt-auth";

export const dynamic = "force-dynamic";

const MAX_BYTES = 10 * 1024 * 1024;
const eventCounts = [6, 7, 8, 6, 8, 6, 6, 6, 3];
const headersNoStore = { "Cache-Control": "private, no-store" };

function bucket() {
  return env.BUCKET;
}

function validPoint(day: number, event: number) {
  // Event 0 is the day album; older photos keep their original event number.
  return Number.isInteger(day) && day >= 1 && day <= 9 && Number.isInteger(event) && event >= 0 && event <= eventCounts[day - 1];
}

function detectedType(bytes: Uint8Array): string | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 8 && [137,80,78,71,13,10,26,10].every((n,i) => bytes[i] === n)) return "image/png";
  if (bytes.length >= 12 && String.fromCharCode(...bytes.slice(0,4)) === "RIFF" && String.fromCharCode(...bytes.slice(8,12)) === "WEBP") return "image/webp";
  return null;
}

export async function GET() {
  if (!await getTripMember()) return Response.json({ error: "請先登入" }, { status: 401, headers: headersNoStore });
  const store = bucket();
  if (!store) return Response.json({ error: "照片儲存空間尚未啟用" }, { status: 503, headers: headersNoStore });
  const photos: Array<{ id:string; day:number; event:number; uploadedAt:string; expenseId?:string }> = [];
  let cursor: string | undefined;
  do {
    const options: R2ListOptions & { include: ["customMetadata"] } = { prefix: "photos/", limit: 1000, cursor, include: ["customMetadata"] };
    const result = await store.list(options);
    for (const object of result.objects) {
      const match = /^photos\/(\d+)\/(\d+)\/([a-f0-9-]+)\.(jpg|png|webp)$/.exec(object.key);
      if (!match) continue;
      const day = Number(match[1]), event = Number(match[2]);
      if (!validPoint(day, event)) continue;
      const expenseId = object.customMetadata?.expenseId;
      photos.push({ id: object.key, day, event, uploadedAt: object.customMetadata?.uploadedAt || object.uploaded.toISOString(), ...(expenseId && /^[0-9a-f-]{36}$/.test(expenseId) ? { expenseId } : {}) });
    }
    cursor = result.truncated ? result.cursor : undefined;
  } while (cursor);
  photos.sort((a,b) => a.uploadedAt.localeCompare(b.uploadedAt));
  return Response.json({ photos }, { headers: headersNoStore });
}

export async function POST(request: Request) {
  const user = await getTripMember();
  if (!user) return Response.json({ error: "請先登入" }, { status: 401, headers: headersNoStore });
  if (request.headers.get("origin") !== new URL(request.url).origin) return Response.json({ error: "來源不符" }, { status: 403, headers: headersNoStore });
  const store = bucket();
  if (!store) return Response.json({ error: "照片儲存空間尚未啟用" }, { status: 503, headers: headersNoStore });
  const form = await request.formData();
  const day = Number(form.get("day"));
  const event = Number(form.get("event"));
  const file = form.get("file");
  const expenseId = form.get("expenseId");
  if (expenseId !== null && (typeof expenseId !== "string" || !/^[0-9a-f-]{36}$/.test(expenseId))) return Response.json({ error: "支出照片連結不正確" }, { status: 400, headers: headersNoStore });
  if (!validPoint(day, event) || !(file instanceof File)) return Response.json({ error: "請選擇日期與照片" }, { status: 400, headers: headersNoStore });
  if (file.size === 0 || file.size > MAX_BYTES) return Response.json({ error: "單張照片須小於 10 MB" }, { status: 413, headers: headersNoStore });
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = detectedType(bytes);
  if (!type) return Response.json({ error: "請選擇 JPG、PNG 或 WebP 照片" }, { status: 415, headers: headersNoStore });
  const ext = type === "image/jpeg" ? "jpg" : type === "image/png" ? "png" : "webp";
  const key = `photos/${day}/${event}/${crypto.randomUUID()}.${ext}`;
  const uploadedAt = new Date().toISOString();
  await store.put(key, bytes, { httpMetadata: { contentType: type }, customMetadata: { uploadedAt, uploadedBy: user.userId, ...(typeof expenseId === "string" ? { expenseId } : {}) } });
  return Response.json({ photo: { id: key, day, event, uploadedAt, ...(typeof expenseId === "string" ? { expenseId } : {}) } }, { status: 201, headers: headersNoStore });
}

export async function DELETE(request: Request) {
  if (!await getTripMember()) return Response.json({ error: "請先登入" }, { status: 401, headers: headersNoStore });
  if (request.headers.get("origin") !== new URL(request.url).origin) return Response.json({ error: "來源不符" }, { status: 403, headers: headersNoStore });
  const store = bucket();
  if (!store) return Response.json({ error: "照片儲存空間尚未啟用" }, { status: 503, headers: headersNoStore });
  let id: unknown;
  try { ({ id } = await request.json()); }
  catch { return Response.json({ error: "照片資料格式不正確" }, { status: 400, headers: headersNoStore }); }
  if (typeof id !== "string") return Response.json({ error: "請選擇照片" }, { status: 400, headers: headersNoStore });
  const match = /^photos\/(\d+)\/(\d+)\/([a-f0-9-]+)\.(jpg|png|webp)$/.exec(id);
  if (!match || !validPoint(Number(match[1]), Number(match[2]))) return Response.json({ error: "照片位置不正確" }, { status: 400, headers: headersNoStore });
  if (!await store.head(id)) return Response.json({ error: "找不到這張照片" }, { status: 404, headers: headersNoStore });
  await store.delete(id);
  return Response.json({ deleted: id }, { headers: headersNoStore });
}
