import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { apiUser } from "@/lib/session";
import { SOURCE_MANUAL, toProductView } from "@/lib/products";
import { validateProduct } from "@/lib/validation";

const BARCODE_TAKEN = "Šis brūkšninis kodas jau priskirtas kitam produktui. Nuskenuokite jį, kad atidarytumėte tą produktą.";

// F7: produkto sukūrimas ranka.
export async function POST(request: NextRequest) {
  const { user, error } = await apiUser();
  if (error) return error;

  const check = validateProduct(await request.json().catch(() => ({})));
  if (!check.ok) return NextResponse.json({ error: check.error, field: check.field }, { status: 400 });
  const { name, carbs100g, barcode } = check.value;

  try {
    const product = await prisma.product.create({
      data: {
        name,
        carbs100g,
        sourceId: SOURCE_MANUAL,
        createdBy: user.id,
        ...(barcode ? { barcodes: { create: { code: barcode } } } : {}),
      },
      include: { barcodes: true },
    });
    return NextResponse.json(toProductView(product, user.id), { status: 201 });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return NextResponse.json({ error: BARCODE_TAKEN, field: "barcode" }, { status: 409 });
    }
    throw err;
  }
}
