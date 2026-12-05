import Link from "next/link";
import TopBar from "../components/TopBar";
import { requireUser, carbUnitSizeOf, ROLE_ADMIN } from "@/lib/session";
import { getDayTotals } from "@/lib/diary";
import { formatNumber, toCarbUnits } from "@/lib/carbs";
import {
  addMonths,
  formatLongDate,
  formatMonth,
  isIsoDate,
  monthGrid,
  todayIso,
  WEEKDAYS_SHORT,
} from "@/lib/dates";

export const dynamic = "force-dynamic";

/** Dienos pasirinkimo langas (L4): F14. */
export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; day?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const today = todayIso();

  const selected = isIsoDate(params.day) && params.day <= today ? params.day : today;
  let [year, month] = selected.split("-").map(Number);
  if (params.month && /^\d{4}-\d{2}$/.test(params.month)) {
    const [y, m] = params.month.split("-").map(Number);
    if (m >= 1 && m <= 12 && `${params.month}` <= today.slice(0, 7)) [year, month] = [y, m];
  }

  const weeks = monthGrid(year, month);
  const first = weeks[0][0].iso;
  const last = weeks[weeks.length - 1][6].iso;
  const totals = await getDayTotals(user.id, first < selected ? first : selected, last > selected ? last : selected);
  const unit = carbUnitSizeOf(user);
  const selectedTotal = totals.get(selected) ?? 0;

  const prev = addMonths(year, month, -1);
  const next = addMonths(year, month, 1);
  const monthKey = (y: number, m: number) => `${y}-${String(m).padStart(2, "0")}`;
  const nextAllowed = monthKey(next.year, next.month) <= today.slice(0, 7);

  return (
    <>
      <TopBar isAdmin={user.roleId === ROLE_ADMIN} />
      <main className="page">
        <div className="grid-2">
          <section className="card">
            <h1 className="page-title">Pasirinkite dieną</h1>
            <div className="calendar-head">
              <Link
                href={`/calendar?month=${monthKey(prev.year, prev.month)}&day=${selected}`}
                aria-label="Ankstesnis mėnuo"
              >
                ‹
              </Link>
              <strong>{formatMonth(year, month)}</strong>
              {nextAllowed ? (
                <Link
                  href={`/calendar?month=${monthKey(next.year, next.month)}&day=${selected}`}
                  aria-label="Kitas mėnuo"
                >
                  ›
                </Link>
              ) : (
                <span className="disabled" aria-hidden>
                  ›
                </span>
              )}
            </div>
            <div className="calendar" role="grid" aria-label={formatMonth(year, month)}>
              {WEEKDAYS_SHORT.map((w) => (
                <div key={w} className="wd" role="columnheader">
                  {w}
                </div>
              ))}
              {weeks.flat().map((d) => {
                const future = d.iso > today;
                const has = totals.has(d.iso);
                const cls = [
                  "cal-day",
                  !d.inMonth && "other",
                  future && "future",
                  d.iso === today && "today",
                  d.iso === selected && "selected",
                ]
                  .filter(Boolean)
                  .join(" ");
                const content = (
                  <>
                    {d.day}
                    <span className={`cal-dot${has ? "" : " none"}`} aria-hidden />
                    {has && <span className="sr-only"> (yra įrašų)</span>}
                  </>
                );
                // Ateities dienų pasirinkti negalima.
                return future ? (
                  <span key={d.iso} className={cls} role="gridcell" aria-disabled>
                    {content}
                  </span>
                ) : (
                  <Link
                    key={d.iso}
                    href={`/calendar?month=${monthKey(year, month)}&day=${d.iso}`}
                    className={cls}
                    role="gridcell"
                    aria-selected={d.iso === selected}
                    aria-label={formatLongDate(d.iso)}
                  >
                    {content}
                  </Link>
                );
              })}
            </div>
          </section>

          <section className="stack">
            <div className="card stack">
              <div>
                <div className="muted">Pasirinkta diena</div>
                <div style={{ fontWeight: 600 }}>{formatLongDate(selected)}</div>
              </div>
              <div className="big-number">{formatNumber(selectedTotal)} g</div>
              <div>
                {formatNumber(toCarbUnits(selectedTotal, unit))} AV (1 AV = {unit} g)
              </div>
              {!totals.has(selected) && <div className="muted">Šią dieną įrašų nėra.</div>}
              <Link href={selected === today ? "/" : `/?date=${selected}`} className="btn btn-block">
                Atidaryti dieną
              </Link>
            </div>
            <p className="muted">Taškai po skaičiais rodo dienas, kuriose yra įrašų.</p>
          </section>
        </div>
      </main>
    </>
  );
}
