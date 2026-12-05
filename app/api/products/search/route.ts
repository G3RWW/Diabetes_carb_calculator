import { NextRequest, NextResponse } from "next/server";
import { apiUser } from "@/lib/session";
import { searchByName } from "@/lib/products";
import { MSG } from "@/lib/validation";

// F6: paieška pagal pavadinimą vietinėje DB ir „Open Food Facts“.
export async function GET(request: NextRequest) {
  const { user, error } = await apiUser();
  if (error) return error;
  const q = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (!q) return NextResponse.json({ error: MSG.searchMissing }, { status: 400 });
  return NextResponse.json(await searchByName(q.slice(0, 100), user.id));
}
