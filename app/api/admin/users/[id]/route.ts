import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiUser, ROLE_ADMIN, ROLE_USER } from "@/lib/session";
import { deleteAccount } from "@/lib/accounts";

type Ctx = { params: Promise<{ id: string }> };

async function target(rawId: string, adminId: number) {
  const id = Number(rawId);
  const user = Number.isInteger(id) && id > 0 ? await prisma.user.findUnique({ where: { id } }) : null;
  if (!user) return { error: NextResponse.json({ error: "Paskyra nerasta." }, { status: 404 }) };
  if (user.id === adminId) {
    return {
      error: NextResponse.json(
        { error: "Savo paskyros čia keisti negalite. Ją ištrinti galima nustatymų lange." },
        { status: 400 },
      ),
    };
  }
  return { user };
}

// F20: paskyros šalinimas kartu su visais jos dienoraščio įrašais.
export async function DELETE(_request: NextRequest, { params }: Ctx) {
  const { user: admin, error } = await apiUser({ admin: true });
  if (error) return error;
  const t = await target((await params).id, admin.id);
  if (t.error) return t.error;
  await deleteAccount(t.user.id);
  return NextResponse.json({ success: true });
}

// Administratoriaus rolės suteikimas / atėmimas.
export async function PATCH(request: NextRequest, { params }: Ctx) {
  const { user: admin, error } = await apiUser({ admin: true });
  if (error) return error;
  const t = await target((await params).id, admin.id);
  if (t.error) return t.error;
  const { admin: makeAdmin } = await request.json().catch(() => ({}));
  if (typeof makeAdmin !== "boolean") {
    return NextResponse.json({ error: "Nurodykite rolę." }, { status: 400 });
  }
  await prisma.user.update({ where: { id: t.user.id }, data: { roleId: makeAdmin ? ROLE_ADMIN : ROLE_USER } });
  return NextResponse.json({ success: true });
}
