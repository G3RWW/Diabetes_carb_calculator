import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcrypt";
import { prisma } from "@/lib/prisma";
import { apiUser, ROLE_ADMIN } from "@/lib/session";
import { deleteAccount } from "@/lib/accounts";
import { MSG } from "@/lib/validation";

// NF15: vartotojas gali ištrinti savo paskyrą kartu su visais duomenimis.
export async function DELETE(request: NextRequest) {
  const { user, error } = await apiUser();
  if (error) return error;
  const { password } = await request.json().catch(() => ({}));
  if (typeof password !== "string" || !password) {
    return NextResponse.json({ error: MSG.passwordMissing, field: "password" }, { status: 400 });
  }
  if (!(await bcrypt.compare(password, user.passwordHash))) {
    return NextResponse.json({ error: MSG.wrongPassword, field: "password" }, { status: 403 });
  }
  if (user.roleId === ROLE_ADMIN && (await prisma.user.count({ where: { roleId: ROLE_ADMIN } })) === 1) {
    return NextResponse.json(
      { error: "Jūs esate vienintelis administratorius. Prieš trindami paskyrą paskirkite kitą administratorių." },
      { status: 409 },
    );
  }
  await deleteAccount(user.id);
  return NextResponse.json({ success: true });
}
