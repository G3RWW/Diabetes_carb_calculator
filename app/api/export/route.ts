import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiUser } from "@/lib/session";
import { calculateCarbs } from "@/lib/carbs";
import { buildCsv } from "@/lib/csv";
import { dateToIso, isoToDate } from "@/lib/dates";
import { mealName } from "@/lib/meals";
import { MSG, validatePeriod } from "@/lib/validation";

// F18: pasirinkto laikotarpio dienoraščio eksportas CSV formatu. Tik šio vartotojo įrašai (NF15).
export async function GET(request: NextRequest) {
  const { user, error } = await apiUser();
  if (error) return error;
  const sp = request.nextUrl.searchParams;
  const check = validatePeriod({ from: sp.get("from"), to: sp.get("to") });
  if (!check.ok) return NextResponse.json({ error: check.error }, { status: 400 });

  const entries = await prisma.diaryEntry.findMany({
    where: {
      userId: user.id,
      entryDate: { gte: isoToDate(check.value.from), lte: isoToDate(check.value.to) },
    },
    include: { product: true },
    orderBy: [{ entryDate: "asc" }, { mealId: "asc" }, { createdAt: "asc" }],
  });
  if (entries.length === 0) return NextResponse.json({ error: MSG.periodEmpty }, { status: 404 });

  const csv = buildCsv(
    entries.map((e) => ({
      date: dateToIso(e.entryDate),
      meal: mealName(e.mealId),
      product: e.product.name,
      amountG: Number(e.amountG),
      carbsG: calculateCarbs(Number(e.amountG), Number(e.product.carbs100g)),
    })),
  );
  const fileName = `dienorastis_${check.value.from}_${check.value.to}.csv`;
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Cache-Control": "no-store",
    },
  });
}
