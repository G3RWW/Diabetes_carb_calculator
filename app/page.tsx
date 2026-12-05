import Link from "next/link";
import TopBar from "./components/TopBar";
import Disclaimer from "./components/Disclaimer";
import { requireUser, carbUnitSizeOf, dailyGoalOf, ROLE_ADMIN } from "@/lib/session";
import { getDiaryDay } from "@/lib/diary";
import { formatCompact, formatNumber, goalExcess, round1, toCarbUnits } from "@/lib/carbs";
import { formatLongDate, isIsoDate, todayIso } from "@/lib/dates";

export const dynamic = "force-dynamic";

/** Pagrindinis langas – dienoraštis (L3): F13, F14, F15, F16, NF3. */
export default async function DiaryPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const user = await requireUser();
  const { date: requested } = await searchParams;
  const today = todayIso();
  const date = isIsoDate(requested) && requested <= today ? requested : today;

  const day = await getDiaryDay(user.id, date);
  const unit = carbUnitSizeOf(user);
  const goal = dailyGoalOf(user);
  const excess = goalExcess(day.total, goal);
  const isToday = date === today;
  const dateQuery = isToday ? "" : `?date=${date}`;

  return (
    <>
      <TopBar
        isAdmin={user.roleId === ROLE_ADMIN}
        diaryDate={`${isToday ? "Šiandien · " : ""}${formatLongDate(date)}`}
      />
      <main className="page">
        <div className="grid-diary">
          <section className="stack" aria-label="Dienos suvestinė">
            <div className="summary-card">
              <div className="summary-label">
                {isToday ? "Dienos angliavandeniai" : `${formatLongDate(date)} angliavandeniai`}
              </div>
              <div className="summary-value" data-testid="daily-total">
                {formatNumber(day.total)} g
              </div>
              <div className="summary-sub">
                {formatNumber(toCarbUnits(day.total, unit))} AV (1 AV = {unit} g)
              </div>
              {goal !== null && (
                <>
                  <div
                    className={`progress${excess > 0 ? " over" : ""}`}
                    role="progressbar"
                    aria-label="Dienos tikslo pažanga"
                    aria-valuemin={0}
                    aria-valuemax={goal}
                    aria-valuenow={day.total}
                  >
                    <div style={{ width: `${Math.min(100, (day.total / goal) * 100)}%` }} />
                  </div>
                  <div className="summary-goal">
                    {formatNumber(day.total)} / {formatCompact(goal)} g
                    {excess === 0 && ` · liko ${formatNumber(round1(goal - day.total))} g`}
                  </div>
                </>
              )}
            </div>

            {excess > 0 && (
              <div className="alert alert-note" role="alert">
                Viršijote dienos tikslą {formatNumber(excess)} g.
              </div>
            )}

            <Link href={`/scan${dateQuery}`} className="btn btn-block">
              Skenuoti
            </Link>
            <Link href={`/search${dateQuery}`} className="btn btn-secondary btn-block">
              Ieškoti
            </Link>
            {!isToday && (
              <Link href="/" className="btn btn-secondary btn-block">
                Grįžti į šiandieną
              </Link>
            )}
            <Disclaimer />
          </section>

          <section aria-label="Dienos įrašai" className="stack">
            {day.entryCount === 0 && (
              <div className="alert alert-note">Šią dieną įrašų nėra.</div>
            )}
            <div className="grid-meals">
              {day.meals.map((meal) => (
                <article key={meal.id} className="card meal-card" aria-label={meal.name}>
                  <div className="card-head">
                    <h2 className="card-title" style={{ marginBottom: 0 }}>
                      {meal.name}
                    </h2>
                    <span className="meal-total">{formatNumber(meal.total)} g</span>
                  </div>
                  {meal.entries.length === 0 ? (
                    <p className="empty">Dar nėra įrašų.</p>
                  ) : (
                    <ul className="entry-list">
                      {meal.entries.map((e) => (
                        <li key={e.id}>
                          <Link href={`/entries/${e.id}`} className="entry-link">
                            <span>
                              <span className="entry-name">{e.productName}</span>
                              <br />
                              <span className="entry-formula">
                                {formatCompact(e.amountG)} g × {formatNumber(e.carbs100g)} g/100 g
                              </span>
                            </span>
                            <span className="entry-carbs">{formatNumber(e.carbs)} g</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              ))}
            </div>
          </section>
        </div>
      </main>
    </>
  );
}
