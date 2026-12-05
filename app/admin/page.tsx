import TopBar from "../components/TopBar";
import { RegistrationCard, AccountsCard, BackupCard } from "./AdminCards";
import { prisma } from "@/lib/prisma";
import { requireAdmin, ROLE_ADMIN } from "@/lib/session";
import { isRegistrationEnabled } from "@/lib/system";
import { dateToIso, TIME_ZONE } from "@/lib/dates";

export const dynamic = "force-dynamic";

/** Administravimo langas (L12): F20, NF13. Dienoraščių turinys čia nerodomas (NF15). */
export default async function AdminPage() {
  const admin = await requireAdmin();
  const [enabled, users, backups] = await Promise.all([
    isRegistrationEnabled(),
    prisma.user.findMany({
      select: { id: true, email: true, registeredAt: true, roleId: true },
      orderBy: { registeredAt: "asc" },
    }),
    prisma.backup.findMany({ orderBy: { createdAt: "desc" }, take: 5, include: { admin: { select: { email: true } } } }),
  ]);

  return (
    <>
      <TopBar isAdmin />
      <main className="page">
        <h1 className="page-title">Administravimas</h1>
        <div className="grid-2">
          <div className="stack">
            <RegistrationCard initial={enabled} />
            <BackupCard
              recent={backups.map((b) => ({
                id: b.id,
                fileName: b.fileName,
                createdAt: b.createdAt.toLocaleString("lt-LT", { timeZone: TIME_ZONE, dateStyle: "short", timeStyle: "short" }),
                admin: b.admin?.email ?? "—",
              }))}
            />
          </div>
          <AccountsCard
            currentUserId={admin.id}
            users={users.map((u) => ({
              id: u.id,
              email: u.email,
              registeredAt: dateToIso(u.registeredAt),
              isAdmin: u.roleId === ROLE_ADMIN,
            }))}
          />
        </div>
      </main>
    </>
  );
}
