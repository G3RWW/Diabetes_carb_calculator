import TopBar from "../components/TopBar";
import { CarbUnitCard, GoalCard, ExportCard, AccountCard } from "./SettingsCards";
import { requireUser, carbUnitSizeOf, dailyGoalOf, ROLE_ADMIN } from "@/lib/session";
import { formatCompact } from "@/lib/carbs";
import { addDays, todayIso } from "@/lib/dates";

export const dynamic = "force-dynamic";

/** Nustatymų langas (L11): F15, F16, F18, NF15. */
export default async function SettingsPage() {
  const user = await requireUser();
  const goal = dailyGoalOf(user);
  const today = todayIso();
  return (
    <>
      <TopBar isAdmin={user.roleId === ROLE_ADMIN} />
      <main className="page">
        <h1 className="page-title">Nustatymai</h1>
        <div className="grid-2">
          <CarbUnitCard initial={carbUnitSizeOf(user)} />
          <GoalCard initial={goal !== null ? formatCompact(goal) : ""} />
          <ExportCard today={today} defaultFrom={addDays(today, -29)} />
          <AccountCard email={user.email} />
        </div>
      </main>
    </>
  );
}
