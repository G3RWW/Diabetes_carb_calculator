// NF13: duomenų bazės atsarginė kopija ir atkūrimas.
// Kopija – JSON failas su visomis lentelėmis; atkuriama vienoje transakcijoje,
// todėl netinkamas failas duomenų nepakeičia.
import "server-only";
import { prisma } from "./prisma";

export const BACKUP_FORMAT = "angliavandeniu-skaiciuokle-backup";
export const BACKUP_VERSION = 1;

export class InvalidBackupError extends Error {}

export async function createBackup() {
  const [roles, users, settings, sources, products, barcodes, meals, diaryEntries, systemSettings, backups] =
    await prisma.$transaction([
      prisma.role.findMany({ orderBy: { id: "asc" } }),
      prisma.user.findMany({ orderBy: { id: "asc" } }),
      prisma.settings.findMany({ orderBy: { id: "asc" } }),
      prisma.source.findMany({ orderBy: { id: "asc" } }),
      prisma.product.findMany({ orderBy: { id: "asc" } }),
      prisma.barcode.findMany({ orderBy: { id: "asc" } }),
      prisma.meal.findMany({ orderBy: { id: "asc" } }),
      prisma.diaryEntry.findMany({ orderBy: { id: "asc" } }),
      prisma.systemSetting.findMany({ orderBy: { id: "asc" } }),
      prisma.backup.findMany({ orderBy: { id: "asc" } }),
    ]);
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    createdAt: new Date().toISOString(),
    tables: { roles, users, settings, sources, products, barcodes, meals, diaryEntries, systemSettings, backups },
  };
}

type Row = Record<string, unknown>;

function rows(tables: Record<string, unknown>, key: string, required: string[]): Row[] {
  const list = tables[key];
  if (!Array.isArray(list)) throw new InvalidBackupError(`Trūksta lentelės ${key}`);
  for (const row of list) {
    if (typeof row !== "object" || row === null) throw new InvalidBackupError(key);
    for (const field of required) {
      if (!(field in row)) throw new InvalidBackupError(`${key}.${field}`);
    }
  }
  return list as Row[];
}

const date = (v: unknown) => (v == null ? null : new Date(v as string));
const dec = (v: unknown) => (v == null ? null : String(v));

export function parseBackup(text: string) {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new InvalidBackupError("Ne JSON");
  }
  const d = data as { format?: unknown; version?: unknown; tables?: unknown };
  if (d?.format !== BACKUP_FORMAT || d.version !== BACKUP_VERSION || typeof d.tables !== "object" || !d.tables) {
    throw new InvalidBackupError("Netinkamas formatas");
  }
  const t = d.tables as Record<string, unknown>;
  return {
    roles: rows(t, "roles", ["id", "name"]),
    users: rows(t, "users", ["id", "email", "passwordHash", "roleId", "registeredAt"]),
    settings: rows(t, "settings", ["id", "userId", "carbUnitSize"]),
    sources: rows(t, "sources", ["id", "name"]),
    products: rows(t, "products", ["id", "name", "carbs100g", "sourceId", "updatedAt"]),
    barcodes: rows(t, "barcodes", ["id", "code", "productId"]),
    meals: rows(t, "meals", ["id", "name"]),
    diaryEntries: rows(t, "diaryEntries", ["id", "productId", "userId", "mealId", "entryDate", "amountG"]),
    systemSettings: rows(t, "systemSettings", ["id", "name", "value"]),
    backups: rows(t, "backups", ["id", "fileName", "createdAt"]),
  };
}

const SEQUENCES: [string, string][] = [
  ["roles", "role_id"],
  ["users", "user_id"],
  ["settings", "settings_id"],
  ["sources", "source_id"],
  ["products", "product_id"],
  ["barcodes", "barcode_id"],
  ["diary_entries", "entry_id"],
  ["system_settings", "setting_id"],
  ["backups", "backup_id"],
];

/** Pakeičia visus duomenis kopijos duomenimis. Klaidos atveju niekas nepakeičiama. */
export async function restoreBackup(text: string): Promise<void> {
  const b = parseBackup(text);
  try {
    await prisma.$transaction(
      async (tx) => {
        await tx.$executeRawUnsafe(
          `TRUNCATE "diary_entries", "barcodes", "products", "settings", "backups", "users", "roles", "sources", "meals", "system_settings" RESTART IDENTITY`,
        );
        await tx.role.createMany({ data: b.roles.map((r) => ({ id: Number(r.id), name: String(r.name) })) });
        await tx.source.createMany({ data: b.sources.map((r) => ({ id: Number(r.id), name: String(r.name) })) });
        await tx.meal.createMany({ data: b.meals.map((r) => ({ id: Number(r.id), name: String(r.name) })) });
        await tx.systemSetting.createMany({
          data: b.systemSettings.map((r) => ({ id: Number(r.id), name: String(r.name), value: String(r.value) })),
        });
        await tx.user.createMany({
          data: b.users.map((r) => ({
            id: Number(r.id),
            email: String(r.email),
            passwordHash: String(r.passwordHash),
            roleId: Number(r.roleId),
            failedAttempts: Number(r.failedAttempts ?? 0),
            lockedUntil: date(r.lockedUntil),
            registeredAt: date(r.registeredAt) as Date,
          })),
        });
        await tx.settings.createMany({
          data: b.settings.map((r) => ({
            id: Number(r.id),
            userId: Number(r.userId),
            carbUnitSize: Number(r.carbUnitSize),
            dailyGoal: dec(r.dailyGoal),
          })),
        });
        await tx.product.createMany({
          data: b.products.map((r) => ({
            id: Number(r.id),
            name: String(r.name),
            carbs100g: String(r.carbs100g),
            sourceId: Number(r.sourceId),
            createdBy: r.createdBy == null ? null : Number(r.createdBy),
            updatedAt: date(r.updatedAt) as Date,
          })),
        });
        await tx.barcode.createMany({
          data: b.barcodes.map((r) => ({ id: Number(r.id), code: String(r.code), productId: Number(r.productId) })),
        });
        await tx.diaryEntry.createMany({
          data: b.diaryEntries.map((r) => ({
            id: Number(r.id),
            productId: Number(r.productId),
            userId: Number(r.userId),
            mealId: Number(r.mealId),
            entryDate: date(r.entryDate) as Date,
            amountG: String(r.amountG),
            createdAt: (date(r.createdAt) ?? new Date()) as Date,
          })),
        });
        await tx.backup.createMany({
          data: b.backups.map((r) => ({
            id: Number(r.id),
            adminId: r.adminId == null ? null : Number(r.adminId),
            fileName: String(r.fileName),
            createdAt: date(r.createdAt) as Date,
          })),
        });
        for (const [table, column] of SEQUENCES) {
          await tx.$executeRawUnsafe(
            `SELECT setval(pg_get_serial_sequence('"${table}"', '${column}'), COALESCE((SELECT MAX("${column}") FROM "${table}"), 0) + 1, false)`,
          );
        }
      },
      { timeout: 60_000, maxWait: 10_000 },
    );
  } catch (err) {
    if (err instanceof InvalidBackupError) throw err;
    // Pažeisti apribojimai ar netinkami tipai – failas netinkamas, transakcija atšaukta.
    throw new InvalidBackupError(err instanceof Error ? err.message : "Atkūrimo klaida");
  }
}
