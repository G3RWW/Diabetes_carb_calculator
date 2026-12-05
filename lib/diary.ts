// Dienoraščio duomenys (F9–F14, F16).
import "server-only";
import { prisma } from "./prisma";
import { calculateCarbs, sumCarbs } from "./carbs";
import { MEALS } from "./meals";
import { dateToIso, isoToDate } from "./dates";

export type DiaryEntryView = {
  id: number;
  productId: number;
  productName: string;
  carbs100g: number;
  amountG: number;
  carbs: number;
  mealId: number;
};

export type DiaryDay = {
  date: string;
  meals: { id: number; name: string; total: number; entries: DiaryEntryView[] }[];
  total: number;
  entryCount: number;
};

export async function getDiaryDay(userId: number, date: string): Promise<DiaryDay> {
  const rows = await prisma.diaryEntry.findMany({
    where: { userId, entryDate: isoToDate(date) },
    include: { product: true },
    orderBy: { createdAt: "asc" },
  });
  const entries: DiaryEntryView[] = rows.map((r) => {
    const amountG = Number(r.amountG);
    const carbs100g = Number(r.product.carbs100g);
    return {
      id: r.id,
      productId: r.productId,
      productName: r.product.name,
      carbs100g,
      amountG,
      // Angliavandeniai nesaugomi – apskaičiuojami iš produkto duomenų (3NF).
      carbs: calculateCarbs(amountG, carbs100g),
      mealId: r.mealId,
    };
  });
  const meals = MEALS.map((m) => {
    const list = entries.filter((e) => e.mealId === m.id);
    return { id: m.id, name: m.name, total: sumCarbs(list.map((e) => e.carbs)), entries: list };
  });
  return {
    date,
    meals,
    total: sumCarbs(entries.map((e) => e.carbs)),
    entryCount: entries.length,
  };
}

/** Dienų sumos laikotarpiui – kalendoriaus taškams ir pasirinktos dienos sumai (F14). */
export async function getDayTotals(
  userId: number,
  from: string,
  to: string,
): Promise<Map<string, number>> {
  const rows = await prisma.diaryEntry.findMany({
    where: { userId, entryDate: { gte: isoToDate(from), lte: isoToDate(to) } },
    select: { entryDate: true, amountG: true, product: { select: { carbs100g: true } } },
  });
  const perDay = new Map<string, number[]>();
  for (const r of rows) {
    const key = dateToIso(r.entryDate);
    const list = perDay.get(key) ?? [];
    list.push(calculateCarbs(Number(r.amountG), Number(r.product.carbs100g)));
    perDay.set(key, list);
  }
  return new Map([...perDay].map(([k, v]) => [k, sumCarbs(v)]));
}
