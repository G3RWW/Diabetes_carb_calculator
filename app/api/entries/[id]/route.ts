import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiUser, type CurrentUser } from "@/lib/session";
import { calculateCarbs } from "@/lib/carbs";
import { dateToIso } from "@/lib/dates";
import { MSG, validateAmount, validateMeal } from "@/lib/validation";

type Ctx = { params: Promise<{ id: string }> };

/** NF15: vartotojas gali pasiekti tik savo įrašus. */
async function ownEntry(user: CurrentUser, rawId: string) {
  const id = Number(rawId);
  const entry =
    Number.isInteger(id) && id > 0
      ? await prisma.diaryEntry.findUnique({ where: { id }, include: { product: true } })
      : null;
  if (!entry) return { error: NextResponse.json({ error: "Įrašas nerastas." }, { status: 404 }) };
  if (entry.userId !== user.id) {
    return { error: NextResponse.json({ error: MSG.forbiddenEntry }, { status: 403 }) };
  }
  return { entry };
}

function view(entry: { id: number; entryDate: Date; mealId: number; amountG: unknown; product: { id: number; name: string; carbs100g: unknown } }) {
  const amountG = Number(entry.amountG);
  return {
    id: entry.id,
    date: dateToIso(entry.entryDate),
    mealId: entry.mealId,
    amountG,
    product: { id: entry.product.id, name: entry.product.name, carbs100g: Number(entry.product.carbs100g) },
    carbs: calculateCarbs(amountG, Number(entry.product.carbs100g)),
  };
}

export async function GET(_request: NextRequest, { params }: Ctx) {
  const { user, error } = await apiUser();
  if (error) return error;
  const res = await ownEntry(user, (await params).id);
  if (res.error) return res.error;
  return NextResponse.json(view(res.entry));
}

// F11: kiekio ar valgymo keitimas.
export async function PATCH(request: NextRequest, { params }: Ctx) {
  const { user, error } = await apiUser();
  if (error) return error;
  const res = await ownEntry(user, (await params).id);
  if (res.error) return res.error;
  const body = await request.json().catch(() => ({}));

  const amount = validateAmount(body.amount);
  if (!amount.ok) return NextResponse.json({ error: amount.error, field: amount.field }, { status: 400 });
  const meal = validateMeal(body.meal);
  if (!meal.ok) return NextResponse.json({ error: meal.error, field: meal.field }, { status: 400 });

  const updated = await prisma.diaryEntry.update({
    where: { id: res.entry.id },
    data: { amountG: amount.value, mealId: meal.value },
    include: { product: true },
  });
  return NextResponse.json(view(updated));
}

// F12: įrašo pašalinimas.
export async function DELETE(_request: NextRequest, { params }: Ctx) {
  const { user, error } = await apiUser();
  if (error) return error;
  const res = await ownEntry(user, (await params).id);
  if (res.error) return res.error;
  await prisma.diaryEntry.delete({ where: { id: res.entry.id } });
  return NextResponse.json({ success: true, date: dateToIso(res.entry.entryDate) });
}
