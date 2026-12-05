import Link from "next/link";
import TopBar from "../components/TopBar";
import SearchForm from "./SearchForm";
import { requireUser, ROLE_ADMIN } from "@/lib/session";
import { recentProducts, searchByName, type SearchResults } from "@/lib/products";
import { formatNumber } from "@/lib/carbs";
import { isIsoDate, todayIso } from "@/lib/dates";

export const dynamic = "force-dynamic";

/** Produktų paieškos langas (L7): F6, F7, F17. */
export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string; date?: string }> }) {
  const user = await requireUser();
  const params = await searchParams;
  const q = params.q?.trim().slice(0, 100) ?? "";
  const date = isIsoDate(params.date) && params.date <= todayIso() ? params.date : null;
  const dq = date ? `?date=${date}` : "";

  const [recent, results] = await Promise.all([
    recentProducts(user.id, 10),
    q ? searchByName(q, user.id) : Promise.resolve<SearchResults | null>(null),
  ]);
  const createHref = `/products/new${dq}`;
  const total = results ? results.local.length + results.off.length : 0;

  return (
    <>
      <TopBar isAdmin={user.roleId === ROLE_ADMIN} />
      <main className="page">
        <div className="grid-diary">
          <section className="stack">
            <h1 className="page-title" style={{ marginBottom: 0 }}>
              Paieška
            </h1>
            <SearchForm initialQuery={q} date={date} />
            <div className="stack" style={{ gap: 8 }}>
              <h2 className="card-title" style={{ marginBottom: 0 }}>
                Paskutiniai 10 produktų
              </h2>
              {recent.length === 0 ? (
                <p className="muted" style={{ margin: 0 }}>
                  Čia bus rodomi produktai, kuriuos neseniai pridėjote į dienoraštį.
                </p>
              ) : (
                <div className="chips" data-testid="recent-products">
                  {recent.map((p) => (
                    <Link key={p.id} href={`/products/${p.id}${dq}`} className="chip">
                      {p.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>
            <Link href={createHref} style={{ textAlign: "center" }}>
              Nerandate? Sukurti ranka
            </Link>
          </section>

          <section className="stack" aria-label="Rezultatai">
            {results && (
              <>
                <h2 className="card-title" style={{ marginBottom: 0 }}>
                  Rezultatai
                </h2>
                {results.offUnavailable && (
                  <div className="alert alert-note" role="status">
                    „Open Food Facts“ šiuo metu nepasiekiamas, todėl rodomi tik šio serverio duomenų bazės
                    rezultatai. Bandykite vėliau.
                  </div>
                )}
                {total === 0 ? (
                  <div className="card stack">
                    <div className="alert alert-note" role="status">
                      Produktų nerasta.
                    </div>
                    <Link href={createHref} className="btn btn-block">
                      Sukurti produktą ranka
                    </Link>
                  </div>
                ) : (
                  <div className="result-list">
                    {results.local.map((p) => (
                      <Link key={`l${p.id}`} href={`/products/${p.id}${dq}`} className="result-row">
                        <span className="stack" style={{ gap: 4 }}>
                          <span className="entry-name">{p.name}</span>
                          <span className="row" style={{ gap: 8 }}>
                            <span className="tag">
                              {p.mine ? "Mano duomenys" : p.source === "off" ? "Open Food Facts" : "Rankinis įvedimas"}
                            </span>
                            <span className="muted">angliavandenių 100 g</span>
                          </span>
                        </span>
                        <span className="carbs">{formatNumber(p.carbs100g)} g</span>
                      </Link>
                    ))}
                    {results.off.map((p) => (
                      <Link key={`o${p.barcode}`} href={`/lookup/${p.barcode}${dq}`} className="result-row">
                        <span className="stack" style={{ gap: 4 }}>
                          <span className="entry-name">{p.name}</span>
                          <span className="row" style={{ gap: 8 }}>
                            <span className="tag">Open Food Facts</span>
                            <span className="muted">angliavandenių 100 g</span>
                          </span>
                        </span>
                        <span className="carbs">{formatNumber(p.carbs100g)} g</span>
                      </Link>
                    ))}
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      </main>
    </>
  );
}
