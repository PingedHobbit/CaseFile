import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-guard";
import { aiErrorMessage, draftCase } from "@/lib/ai";

export const maxDuration = 300;

// POST /api/admin/generate { theme, notes } → a draft case for the editor
export async function POST(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const body = await req.json().catch(() => ({}));
  try {
    const data = await draftCase(String(body.theme ?? "").slice(0, 200), String(body.notes ?? "").slice(0, 1000));
    return NextResponse.json({ data });
  } catch (err) {
    return NextResponse.json({ error: aiErrorMessage(err) }, { status: 502 });
  }
}
