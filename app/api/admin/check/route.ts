import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-guard";
import { aiErrorMessage, checkSolvable } from "@/lib/ai";
import { CaseSchema, validateCase } from "@/lib/case-schema";

export const maxDuration = 120;

// POST /api/admin/check { data } → the AI plays the case from the key leads only
export async function POST(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const body = await req.json().catch(() => null);
  const parsed = CaseSchema.safeParse(body?.data);
  if (!parsed.success) return NextResponse.json({ error: "Case data is malformed" }, { status: 400 });
  const problems = validateCase(parsed.data);
  if (problems.length) return NextResponse.json({ error: problems.join(" ") }, { status: 422 });
  try {
    return NextResponse.json(await checkSolvable(parsed.data));
  } catch (err) {
    return NextResponse.json({ error: aiErrorMessage(err) }, { status: 502 });
  }
}
