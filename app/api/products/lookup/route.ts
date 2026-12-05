import { NextRequest, NextResponse } from "next/server";
import { apiUser } from "@/lib/session";
import { lookupBarcode, toProductView } from "@/lib/products";
import { validateBarcode } from "@/lib/validation";

// F5, F19: produkto paieška pagal brūkšninį kodą (vietinė DB → „Open Food Facts“).
export async function GET(request: NextRequest) {
  const { user, error } = await apiUser();
  if (error) return error;

  const check = validateBarcode(request.nextUrl.searchParams.get("barcode"));
  if (!check.ok) return NextResponse.json({ error: check.error }, { status: 400 });

  const result = await lookupBarcode(check.value);
  switch (result.status) {
    case "found":
      return NextResponse.json({ ...toProductView(result.product, user.id), fromCache: result.fromCache });
    case "incomplete":
      return NextResponse.json(
        { error: "Šio produkto duomenys neišsamūs: trūksta angliavandenių kiekio. Įveskite jį ranka.", name: result.name },
        { status: 422 },
      );
    case "not_found":
      return NextResponse.json({ error: "Produktas nerastas." }, { status: 404 });
    case "unavailable":
      return NextResponse.json(
        { error: "Nepavyko prisijungti prie „Open Food Facts“. Bandykite dar kartą arba įveskite produkto duomenis patys." },
        { status: 503 },
      );
  }
}
