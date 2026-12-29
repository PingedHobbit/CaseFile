import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-guard";
import { CaseSchema, parseCaseData, validateCase } from "@/lib/case-schema";
import { isDateString } from "@/lib/utils";

export const dynamic = "force-dynamic";

// GET /api/admin/cases            → list (date, title, theme, published, how players did)
// GET /api/admin/cases?date=…     → one case with full data
export async function GET(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const date = req.nextUrl.searchParams.get("date");
  if (date) {
    const row = await prisma.case.findUnique({ where: { scheduledDate: date } });
    if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ ...row, data: parseCaseData(row.data) });
  }

  const [rows, results] = await Promise.all([
    prisma.case.findMany({
      orderBy: { scheduledDate: "asc" },
      select: { scheduledDate: true, title: true, theme: true, isPublished: true, data: true },
    }),
    prisma.result.groupBy({
      by: ["date", "suspectId"],
      _count: { _all: true, leadsUsed: true },
      _sum: { leadsUsed: true },
    }),
  ]);
  return NextResponse.json(
    rows.map(({ data, ...row }) => {
      const { culpritId } = JSON.parse(data);
      const mine = results.filter((r) => r.date === row.scheduledDate);
      const total = (f: (r: (typeof mine)[number]) => number) => mine.reduce((sum, r) => sum + f(r), 0);
      const counted = total((r) => r._count.leadsUsed);
      return {
        ...row,
        plays: total((r) => r._count._all),
        solved: total((r) => (r.suspectId === culpritId ? r._count._all : 0)),
        avgLeads: counted ? total((r) => r._sum.leadsUsed ?? 0) / counted : null,
      };
    })
  );
}

// PUT /api/admin/cases { date, data, isPublished } → create or update
export async function PUT(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const body = await req.json().catch(() => null);
  if (!isDateString(body?.date)) return NextResponse.json({ error: "Invalid date" }, { status: 400 });

  const parsed = CaseSchema.safeParse(body.data);
  if (!parsed.success) return NextResponse.json({ error: "Case data is malformed" }, { status: 400 });

  const problems = validateCase(parsed.data);
  const isPublished = Boolean(body.isPublished);
  if (isPublished && problems.length) {
    return NextResponse.json({ error: "Fix these before publishing", problems }, { status: 422 });
  }

  const fields = {
    title: parsed.data.title || "Untitled case",
    theme: parsed.data.theme,
    data: JSON.stringify(parsed.data),
    isPublished,
  };
  const row = await prisma.case.upsert({
    where: { scheduledDate: body.date },
    create: { scheduledDate: body.date, ...fields },
    update: fields,
  });
  return NextResponse.json({ ok: true, scheduledDate: row.scheduledDate, problems });
}

// DELETE /api/admin/cases?date=…
export async function DELETE(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const date = req.nextUrl.searchParams.get("date");
  if (!isDateString(date)) return NextResponse.json({ error: "Invalid date" }, { status: 400 });
  await prisma.$transaction([
    prisma.case.deleteMany({ where: { scheduledDate: date } }),
    prisma.result.deleteMany({ where: { date } }),
  ]);
  return NextResponse.json({ ok: true });
}
