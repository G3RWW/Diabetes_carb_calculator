// Visai sistemai bendri nustatymai (F20).
import "server-only";
import { prisma } from "./prisma";

const REGISTRATION = "registration_enabled";

export async function isRegistrationEnabled(): Promise<boolean> {
  const row = await prisma.systemSetting.findUnique({ where: { name: REGISTRATION } });
  return row?.value !== "false";
}

export async function setRegistrationEnabled(enabled: boolean): Promise<void> {
  await prisma.systemSetting.upsert({
    where: { name: REGISTRATION },
    create: { name: REGISTRATION, value: String(enabled) },
    update: { value: String(enabled) },
  });
}
