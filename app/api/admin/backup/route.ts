import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiUser } from "@/lib/session";
import { createBackup } from "@/lib/backup";

// NF13: duomenų bazės atsarginės kopijos sukūrimas (atsisiunčiamas JSON failas).
export async function POST() {
  const { user, error } = await apiUser({ admin: true });
  if (error) return error;
  const stamp = new Date().toISOString().replace(/[:T]/g, "-").slice(0, 19);
  const fileName = `atsargine_kopija_${stamp}.json`;
  // Žurnalo įrašas sukuriamas prieš kopiją, kad jis būtų ir pačioje kopijoje.
  await prisma.backup.create({ data: { adminId: user.id, fileName } });
  const backup = await createBackup();
  return new NextResponse(JSON.stringify(backup), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Cache-Control": "no-store",
    },
  });
}
