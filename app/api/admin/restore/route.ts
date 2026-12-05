import { NextRequest, NextResponse } from "next/server";
import { apiUser } from "@/lib/session";
import { InvalidBackupError, restoreBackup } from "@/lib/backup";

const INVALID = "Netinkamas atsarginės kopijos failas.";
const MAX_BYTES = 200 * 1024 * 1024;

// NF13: duomenų atkūrimas iš atsarginės kopijos.
export async function POST(request: NextRequest) {
  const { error } = await apiUser({ admin: true });
  if (error) return error;

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File) || file.size === 0 || file.size > MAX_BYTES) {
    return NextResponse.json({ error: INVALID }, { status: 400 });
  }
  try {
    await restoreBackup(await file.text());
  } catch (err) {
    if (err instanceof InvalidBackupError) return NextResponse.json({ error: INVALID }, { status: 400 });
    throw err;
  }
  return NextResponse.json({ message: "Duomenys atkurti." });
}
