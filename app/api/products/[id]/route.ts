import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiUser } from "@/lib/session";
import { canEditProduct, getVisibleProduct, toProductView } from "@/lib/products";
import { validateProduct } from "@/lib/validation";

type Ctx = { params: Promise<{ id: string }> };

const NOT_FOUND = "Produktas nerastas.";

export async function GET(_request: NextRequest, { params }: Ctx) {
  const { user, error } = await apiUser();
  if (error) return error;
  const product = await getVisibleProduct(Number((await params).id) || 0, user.id);
  if (!product) return NextResponse.json({ error: NOT_FOUND }, { status: 404 });
  return NextResponse.json(toProductView(product, user.id));
}

// F8: produkto maistinės informacijos taisymas.
export async function PATCH(request: NextRequest, { params }: Ctx) {
  const { user, error } = await apiUser();
  if (error) return error;
  const id = Number((await params).id) || 0;
  const product = await getVisibleProduct(id, user.id);
  if (!product) return NextResponse.json({ error: NOT_FOUND }, { status: 404 });
  if (!canEditProduct(product, user.id)) {
    return NextResponse.json(
      { error: "Šį produktą sukūrė kitas vartotojas, todėl jo taisyti negalite. Sukurkite savo produktą ranka." },
      { status: 403 },
    );
  }

  const body = await request.json().catch(() => ({}));
  const check = validateProduct({ name: body.name, carbs: body.carbs });
  if (!check.ok) return NextResponse.json({ error: check.error, field: check.field }, { status: 400 });

  const updated = await prisma.product.update({
    where: { id },
    data: { name: check.value.name, carbs100g: check.value.carbs100g },
    include: { barcodes: true },
  });
  return NextResponse.json(toProductView(updated, user.id));
}
