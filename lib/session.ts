// Prisijungusio vartotojo gavimas serverio komponentuose ir API maršrutuose.
import "server-only";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "./prisma";
import { MSG } from "./validation";

export const ROLE_USER = 1;
export const ROLE_ADMIN = 2;

export async function getCurrentUser() {
  const session = await auth();
  const id = Number(session?.user?.id);
  if (!Number.isInteger(id) || id <= 0) return null;
  // Paskyra tikrinama duomenų bazėje: ištrintos paskyros sesija nebegalioja (NF15).
  return prisma.user.findUnique({ where: { id }, include: { settings: true } });
}

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser();
  if (user.roleId !== ROLE_ADMIN) redirect("/");
  return user;
}

/** API maršrutams: vartotojas arba paruoštas 401/403 atsakymas. */
export async function apiUser(
  opts: { admin?: boolean } = {},
): Promise<{ user: CurrentUser; error?: never } | { user?: never; error: NextResponse }> {
  const user = await getCurrentUser();
  if (!user) return { error: NextResponse.json({ error: MSG.notLoggedIn }, { status: 401 }) };
  if (opts.admin && user.roleId !== ROLE_ADMIN) {
    return {
      error: NextResponse.json({ error: "Šis veiksmas leidžiamas tik administratoriui." }, { status: 403 }),
    };
  }
  return { user };
}

export function carbUnitSizeOf(user: CurrentUser): number {
  return user.settings?.carbUnitSize ?? 12;
}

export function dailyGoalOf(user: CurrentUser): number | null {
  return user.settings?.dailyGoal != null ? Number(user.settings.dailyGoal) : null;
}
