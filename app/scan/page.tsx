import TopBar from "../components/TopBar";
import Scanner from "./Scanner";
import { requireUser, ROLE_ADMIN } from "@/lib/session";
import { isIsoDate, todayIso } from "@/lib/dates";

export const dynamic = "force-dynamic";

export default async function ScanPage({ searchParams }: { searchParams: Promise<{ date?: string; manual?: string }> }) {
  const user = await requireUser();
  const { date, manual } = await searchParams;
  const validDate = isIsoDate(date) && date <= todayIso() ? date : null;
  return (
    <>
      <TopBar isAdmin={user.roleId === ROLE_ADMIN} />
      <main className="page">
        <Scanner date={validDate} startManual={manual === "1"} />
      </main>
    </>
  );
}
