// Produktų paieška ir saugojimas (F5, F6, F7, F8, F17, F19).
import "server-only";
import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { getProduct, searchProducts, OffUnavailableError } from "./openfoodfacts";

export const SOURCE_OFF = 1;
export const SOURCE_MANUAL = 2;

export type ProductView = {
  id: number;
  name: string;
  carbs100g: number;
  source: "off" | "manual";
  mine: boolean;
  barcodes: string[];
  editable: boolean;
};

type ProductRow = Prisma.ProductGetPayload<{ include: { barcodes: true } }>;

export function toProductView(p: ProductRow, userId: number): ProductView {
  return {
    id: p.id,
    name: p.name,
    carbs100g: Number(p.carbs100g),
    source: p.sourceId === SOURCE_OFF ? "off" : "manual",
    mine: p.createdBy === userId,
    barcodes: p.barcodes.map((b) => b.code),
    editable: canEditProduct(p, userId),
  };
}

/**
 * Vartotojas mato bendrus („Open Food Facts“) produktus ir savo sukurtus.
 * Pagal brūkšninį kodą randamas bet kuris produktas – tai produkto, o ne asmens duomenys.
 */
export function visibleProducts(userId: number): Prisma.ProductWhereInput {
  return { OR: [{ createdBy: null }, { createdBy: userId }] };
}

/** F8: bendrus produktus gali taisyti bet kuris vartotojas, rankinius – tik jų autorius. */
export function canEditProduct(p: { createdBy: number | null }, userId: number): boolean {
  return p.createdBy === null || p.createdBy === userId;
}

export async function getVisibleProduct(id: number, userId: number) {
  return prisma.product.findFirst({
    where: { id, OR: [visibleProducts(userId), { barcodes: { some: {} } }] },
    include: { barcodes: true },
  });
}

export type BarcodeLookup =
  | { status: "found"; product: ProductRow; fromCache: boolean }
  | { status: "incomplete"; barcode: string; name: string }
  | { status: "not_found"; barcode: string }
  | { status: "unavailable"; barcode: string };

/**
 * F5 + F19: pirmiausia ieškoma vietinėje duomenų bazėje, neradus – „Open Food Facts“.
 * Rastas produktas išsaugomas vietoje, todėl kitą kartą (ir API sutrikus) jis randamas iš karto.
 */
export async function lookupBarcode(barcode: string): Promise<BarcodeLookup> {
  const local = await prisma.barcode.findUnique({
    where: { code: barcode },
    include: { product: { include: { barcodes: true } } },
  });
  if (local) return { status: "found", product: local.product, fromCache: true };

  let off;
  try {
    off = await getProduct(barcode);
  } catch (err) {
    if (err instanceof OffUnavailableError) return { status: "unavailable", barcode };
    throw err;
  }
  if (!off) return { status: "not_found", barcode };
  if (off.carbs100g === null) return { status: "incomplete", barcode, name: off.name };

  try {
    const product = await prisma.product.create({
      data: {
        name: off.name,
        carbs100g: off.carbs100g,
        sourceId: SOURCE_OFF,
        barcodes: { create: { code: barcode } },
      },
      include: { barcodes: true },
    });
    return { status: "found", product, fromCache: false };
  } catch (err) {
    // Lygiagreti užklausa jau išsaugojo tą patį kodą.
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      const again = await prisma.barcode.findUniqueOrThrow({
        where: { code: barcode },
        include: { product: { include: { barcodes: true } } },
      });
      return { status: "found", product: again.product, fromCache: true };
    }
    throw err;
  }
}

export type SearchResults = {
  local: ProductView[];
  off: { barcode: string; name: string; carbs100g: number }[];
  offUnavailable: boolean;
};

/** F6: rezultatai pirmiausia iš vietinės duomenų bazės, po jų – iš „Open Food Facts“. */
export async function searchByName(text: string, userId: number): Promise<SearchResults> {
  const [localRows, offResult] = await Promise.all([
    prisma.product.findMany({
      where: { AND: [visibleProducts(userId), { name: { contains: text, mode: "insensitive" } }] },
      include: { barcodes: true },
      orderBy: [{ name: "asc" }],
      take: 20,
    }),
    searchProducts(text, 15).then(
      (products) => ({ products, unavailable: false }),
      (err) => {
        if (err instanceof OffUnavailableError) return { products: [], unavailable: true };
        throw err;
      },
    ),
  ]);

  const offCodes = offResult.products.map((p) => p.barcode);
  const known = new Set(
    (await prisma.barcode.findMany({ where: { code: { in: offCodes } }, select: { code: true } })).map(
      (b) => b.code,
    ),
  );
  const off = offResult.products
    .filter((p) => p.carbs100g !== null && !known.has(p.barcode))
    .map((p) => ({ barcode: p.barcode, name: p.name, carbs100g: p.carbs100g as number }));

  return {
    local: localRows.map((p) => toProductView(p, userId)),
    off,
    offUnavailable: offResult.unavailable,
  };
}

/** F17: paskutiniai naudoti produktai, naujausias pirmas. */
export async function recentProducts(userId: number, count = 10) {
  const groups = await prisma.diaryEntry.groupBy({
    by: ["productId"],
    where: { userId },
    _max: { createdAt: true },
    orderBy: { _max: { createdAt: "desc" } },
    take: count,
  });
  const ids = groups.map((g) => g.productId);
  const products = await prisma.product.findMany({ where: { id: { in: ids } } });
  const byId = new Map(products.map((p) => [p.id, p]));
  return ids
    .map((id) => byId.get(id))
    .filter((p): p is NonNullable<typeof p> => p !== undefined)
    .map((p) => ({ id: p.id, name: p.name, carbs100g: Number(p.carbs100g) }));
}
