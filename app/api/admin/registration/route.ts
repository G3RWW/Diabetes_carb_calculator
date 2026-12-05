import { NextRequest, NextResponse } from "next/server";
import { apiUser } from "@/lib/session";
import { setRegistrationEnabled } from "@/lib/system";

// F20: naujų vartotojų registracijos įjungimas / išjungimas.
export async function PATCH(request: NextRequest) {
  const { error } = await apiUser({ admin: true });
  if (error) return error;
  const { enabled } = await request.json().catch(() => ({}));
  if (typeof enabled !== "boolean") {
    return NextResponse.json({ error: "Nurodykite, ar registracija įjungta." }, { status: 400 });
  }
  await setRegistrationEnabled(enabled);
  return NextResponse.json({ enabled });
}
