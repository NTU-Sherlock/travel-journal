import { env } from "cloudflare:workers";
import { desc, eq } from "drizzle-orm";
import { getTripMember } from "../../chatgpt-auth";
import { getDb } from "../../../db";
import { expenses } from "../../../db/schema";

export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "private, no-store" };
const people = ["Mia", "Kai", "Emma", "Noah"];
type ExpenseInput = {
  expenseDate: string;
  title: string;
  currency: "TWD" | "JPY";
  amount: number;
  payer: string;
  shares: number[];
  note: string;
};

function reply(body: unknown, status = 200) {
  return Response.json(body, { status, headers: noStore });
}

function sameOrigin(request: Request) {
  return request.headers.get("origin") === new URL(request.url).origin;
}

async function jsonBody(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const text = await request.text();
    if (text.length > 8000) return null;
    const value: unknown = JSON.parse(text);
    return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
  } catch {
    return null;
  }
}

function validDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  try { return new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value; }
  catch { return false; }
}

function cents(value: unknown): number | null {
  if (typeof value !== "number" && typeof value !== "string") return null;
  const raw = String(value);
  if (!/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/.test(raw)) return null;
  const [whole, fraction = ""] = raw.split(".");
  const result = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return Number.isSafeInteger(result) ? result : null;
}

function parseExpense(value: Record<string, unknown>): ExpenseInput | null {
  const { expenseDate, title, currency, amount, payer, shares, note } = value;
  if (!validDate(expenseDate) || typeof title !== "string" || !title.trim() || title.trim().length > 80) return null;
  if (currency !== "TWD" && currency !== "JPY") return null;
  const amountCents = cents(amount);
  if (amountCents === null || amountCents < 1 || amountCents > 10_000_000_000) return null;
  if (typeof payer !== "string" || !people.includes(payer)) return null;
  if (!Array.isArray(shares) || shares.length !== 4) return null;
  const shareCents = shares.map(cents);
  if (shareCents.some((share) => share === null) || shareCents.reduce<number>((sum, share) => sum + (share ?? 0), 0) !== amountCents) return null;
  if (note !== undefined && (typeof note !== "string" || note.length > 240)) return null;
  return { expenseDate, title: title.trim(), currency, amount: amountCents / 100, payer, shares: shareCents.map((share) => share! / 100), note: typeof note === "string" ? note.trim() : "" };
}

function present(row: typeof expenses.$inferSelect) {
  return {
    id: row.id,
    expenseDate: row.expenseDate,
    title: row.title,
    currency: row.currency,
    amount: row.amount,
    payer: row.payer,
    shares: JSON.parse(row.shares) as number[],
    note: row.note,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    deletedAt: row.deletedAt,
  };
}

function idFrom(value: unknown): string | null {
  return typeof value === "string" && /^[0-9a-f-]{36}$/.test(value) ? value : null;
}

export async function GET() {
  if (!await getTripMember()) return reply({ error: "請先登入" }, 401);
  if (!env.DB) return reply({ error: "記帳資料庫尚未啟用" }, 503);
  const rows = await getDb().select().from(expenses).orderBy(desc(expenses.expenseDate), desc(expenses.createdAt));
  return reply({ expenses: rows.map(present) });
}

export async function POST(request: Request) {
  const user = await getTripMember();
  if (!user) return reply({ error: "請先登入" }, 401);
  if (!sameOrigin(request)) return reply({ error: "來源不符" }, 403);
  if (!env.DB) return reply({ error: "記帳資料庫尚未啟用" }, 503);
  const body = await jsonBody(request);
  const input = body && parseExpense(body);
  if (!input) return reply({ error: "請檢查日期、金額與四人的分攤金額" }, 400);
  const now = new Date().toISOString();
  const [saved] = await getDb().insert(expenses).values({ ...input, id: crypto.randomUUID(), shares: JSON.stringify(input.shares), createdBy: user.userId, createdAt: now, updatedAt: now }).returning();
  return reply({ expense: present(saved) }, 201);
}

export async function PUT(request: Request) {
  if (!await getTripMember()) return reply({ error: "請先登入" }, 401);
  if (!sameOrigin(request)) return reply({ error: "來源不符" }, 403);
  if (!env.DB) return reply({ error: "記帳資料庫尚未啟用" }, 503);
  const body = await jsonBody(request);
  const id = idFrom(body?.id);
  const input = body && parseExpense(body);
  if (!id || !input) return reply({ error: "請檢查這筆費用的內容" }, 400);
  const existing = await getDb().select().from(expenses).where(eq(expenses.id, id)).limit(1);
  if (!existing.length || existing[0].deletedAt) return reply({ error: "找不到這筆費用" }, 404);
  if (body?.expectedUpdatedAt !== existing[0].updatedAt) return reply({ error: "這筆紀錄已被更新，請重新讀取後再修改" }, 409);
  const [saved] = await getDb().update(expenses).set({ ...input, shares: JSON.stringify(input.shares), updatedAt: new Date().toISOString() }).where(eq(expenses.id, id)).returning();
  return reply({ expense: present(saved) });
}

export async function DELETE(request: Request) {
  if (!await getTripMember()) return reply({ error: "請先登入" }, 401);
  if (!sameOrigin(request)) return reply({ error: "來源不符" }, 403);
  if (!env.DB) return reply({ error: "記帳資料庫尚未啟用" }, 503);
  const body = await jsonBody(request);
  const id = idFrom(body?.id);
  if (!id) return reply({ error: "請選擇要移除的費用" }, 400);
  const [saved] = await getDb().update(expenses).set({ deletedAt: new Date().toISOString() }).where(eq(expenses.id, id)).returning();
  if (!saved) return reply({ error: "找不到這筆費用" }, 404);
  return reply({ expense: present(saved) });
}

export async function PATCH(request: Request) {
  if (!await getTripMember()) return reply({ error: "請先登入" }, 401);
  if (!sameOrigin(request)) return reply({ error: "來源不符" }, 403);
  if (!env.DB) return reply({ error: "記帳資料庫尚未啟用" }, 503);
  const body = await jsonBody(request);
  const id = idFrom(body?.id);
  if (!id || body?.action !== "restore") return reply({ error: "無法還原這筆費用" }, 400);
  const [saved] = await getDb().update(expenses).set({ deletedAt: null }).where(eq(expenses.id, id)).returning();
  if (!saved) return reply({ error: "找不到這筆費用" }, 404);
  return reply({ expense: present(saved) });
}
