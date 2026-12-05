// Paskyrų kūrimas ir šalinimas (F1, F20, NF15).
import "server-only";
import bcrypt from "bcrypt";
import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { ROLE_ADMIN, ROLE_USER } from "./session";

export async function createAccount(email: string, password: string) {
  const passwordHash = await bcrypt.hash(password, 12); // NF14: saugoma tik maiša
  return prisma.$transaction(
    async (tx) => {
      // Pirmoji sistemos paskyra tampa administratoriaus paskyra.
      const isFirst = (await tx.user.count()) === 0;
      return tx.user.create({
        data: {
          email,
          passwordHash,
          roleId: isFirst ? ROLE_ADMIN : ROLE_USER,
          settings: { create: {} },
        },
      });
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );
}

/**
 * Ištrina paskyrą su visais jos duomenimis (nustatymai, dienoraštis, sukurti produktai).
 * Jei vartotojo sukurtą produktą (pvz., rastą pagal brūkšninį kodą) naudoja kiti vartotojai,
 * produktas paliekamas kaip bendras, kad nebūtų ištrinti svetimi įrašai.
 */
export async function deleteAccount(userId: number): Promise<void> {
  await prisma.$transaction([
    prisma.product.updateMany({
      where: { createdBy: userId, entries: { some: { userId: { not: userId } } } },
      data: { createdBy: null },
    }),
    prisma.user.delete({ where: { id: userId } }),
  ]);
}
