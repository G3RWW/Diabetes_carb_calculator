import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiUser } from "@/lib/session";
import { getVisibleProduct } from "@/lib/products";
import { calculateCarbs } from "@/lib/carbs";
import { isoToDate, todayIso } from "@/lib/dates";
import { validateEntry } from "@/lib/validation";

// F9, F10: produkto pridėjimas į dienoraštį.
export async function POST(request: NextRequest) {
  const { user, error } = await apiUser();
  if (error) return error;
  const body = await request.json().catch(() => ({}));

  const check = validateEntry(body, todayIso());
  if (!check.ok) return NextResponse.json({ error: check.error, field: check.field }, { status: 400 });

  const product = await getVisibleProduct(Number(body.productId) || 0, user.id);
  if (!product) {
    return NextResponse.json({ error: "Produktas nerastas. Ieškokite jo dar kartą." }, { status: 404 });
  }

  const entry = await prisma.diaryEntry.create({
    data: {
      productId: product.id,
      userId: user.id,
      mealId: check.value.mealId,
      entryDate: isoToDate(check.value.date),
      amountG: check.value.amountG,
    },
  });
  return NextResponse.json(
    {
      id: entry.id,
      date: check.value.date,
      mealId: entry.mealId,
      amountG: check.value.amountG,
      carbs: calculateCarbs(check.value.amountG, Number(product.carbs100g)),
    },
    { status: 201 },
  );
}
