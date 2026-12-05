import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiUser } from "@/lib/session";
import { validateCarbUnitSize, validateGoal } from "@/lib/validation";

// F15, F16: AV dydis ir dienos tikslas.
export async function PATCH(request: NextRequest) {
  const { user, error } = await apiUser();
  if (error) return error;
  const body = await request.json().catch(() => ({}));
  const data: { carbUnitSize?: number; dailyGoal?: number | null } = {};

  if ("carbUnitSize" in body) {
    const check = validateCarbUnitSize(body.carbUnitSize);
    if (!check.ok) return NextResponse.json({ error: check.error, field: "carbUnitSize" }, { status: 400 });
    data.carbUnitSize = check.value;
  }
  if ("dailyGoal" in body) {
    const check = validateGoal(body.dailyGoal);
    if (!check.ok) return NextResponse.json({ error: check.error, field: "goal" }, { status: 400 });
    data.dailyGoal = check.value;
  }

  const settings = await prisma.settings.upsert({
    where: { userId: user.id },
    create: { userId: user.id, ...data },
    update: data,
  });
  return NextResponse.json({
    carbUnitSize: settings.carbUnitSize,
    dailyGoal: settings.dailyGoal === null ? null : Number(settings.dailyGoal),
  });
}
