import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { createAccount } from "@/lib/accounts";
import { isRegistrationEnabled } from "@/lib/system";
import { MSG, validateSignup } from "@/lib/validation";

// F1: paskyros sukūrimas.
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));

  if (!(await isRegistrationEnabled())) {
    return NextResponse.json({ error: MSG.registrationDisabled }, { status: 403 });
  }

  const check = validateSignup(body);
  if (!check.ok) return NextResponse.json({ error: check.error, field: check.field }, { status: 400 });
  const { email, password } = check.value;

  if (await prisma.user.findUnique({ where: { email } })) {
    return NextResponse.json({ error: MSG.emailTaken, field: "email" }, { status: 409 });
  }

  try {
    const user = await createAccount(email, password);
    return NextResponse.json({ id: user.id, email: user.email }, { status: 201 });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return NextResponse.json({ error: MSG.emailTaken, field: "email" }, { status: 409 });
    }
    throw err;
  }
}
