import Link from "next/link";
import { redirect } from "next/navigation";
import TopBar from "../../components/TopBar";
import { requireUser, ROLE_ADMIN } from "@/lib/session";
import { lookupBarcode } from "@/lib/products";
import { isIsoDate, todayIso } from "@/lib/dates";
import { validateBarcode } from "@/lib/validation";

export const dynamic = "force-dynamic";

/**
 * Produkto paieška pagal brūkšninį kodą (F5, F19).
 * Radus – atidaroma produkto kortelė (L6), neradus – L8, API nepasiekiamam – L8b.
 */
export default async function LookupPage({
  params,
  searchParams,
}: {
  params: Promise<{ barcode: string }>;
  searchParams: Promise<{ date?: string }>;
}) {
  const user = await requireUser();
  const { barcode: raw } = await params;
  const { date } = await searchParams;
  const validDate = isIsoDate(date) && date <= todayIso() ? date : null;
  const dateQuery = validDate ? `date=${validDate}` : "";

  const check = validateBarcode(decodeURIComponent(raw));
  if (!check.ok) redirect(`/scan?manual=1${dateQuery ? `&${dateQuery}` : ""}`);
  const barcode = check.value;

  const result = await lookupBarcode(barcode);

  if (result.status === "found") {
    redirect(`/products/${result.product.id}${dateQuery ? `?${dateQuery}` : ""}`);
  }
  if (result.status === "incomplete") {
    const q = new URLSearchParams({ barcode, name: result.name, reason: "incomplete" });
    if (validDate) q.set("date", validDate);
    redirect(`/products/new?${q}`);
  }

  const createHref = `/products/new?${new URLSearchParams({ barcode, ...(validDate ? { date: validDate } : {}) })}`;
  const scanHref = `/scan${dateQuery ? `?${dateQuery}` : ""}`;
  const unavailable = result.status === "unavailable";

  return (
    <>
      <TopBar isAdmin={user.roleId === ROLE_ADMIN} />
      <main className="page-narrow">
        <div className="card stack state-card">
          <div className="state-icon" aria-hidden>
            ?
          </div>
          <div>
            <h1 className="page-title" style={{ marginBottom: 4 }}>
              {unavailable ? "Open Food Facts nepasiekiamas" : "Produktas nerastas."}
            </h1>
            <p className="muted" style={{ margin: 0 }}>
              Brūkšninis kodas {barcode}
            </p>
          </div>

          {unavailable ? (
            <>
              <div className="alert alert-note" role="alert" style={{ textAlign: "left" }}>
                Nepavyko prisijungti prie „Open Food Facts“. Patikrinkite interneto ryšį ir bandykite dar
                kartą arba įveskite produkto duomenis patys.
              </div>
              <Link href={`/lookup/${barcode}${dateQuery ? `?${dateQuery}` : ""}`} className="btn btn-block">
                Bandyti dar kartą
              </Link>
              <Link href={createHref} className="btn btn-secondary btn-block">
                Sukurti produktą ranka
              </Link>
            </>
          ) : (
            <>
              <div className="alert alert-note" role="alert" style={{ textAlign: "left" }}>
                Produkto nėra nei jūsų duomenų bazėje, nei „Open Food Facts“. Galite įvesti jo duomenis
                patys.
              </div>
              <Link href={createHref} className="btn btn-block">
                Sukurti produktą ranka
              </Link>
              <Link href={`/search${dateQuery ? `?${dateQuery}` : ""}`} className="btn btn-secondary btn-block">
                Ieškoti pagal pavadinimą
              </Link>
            </>
          )}
          <Link href={scanHref}>{unavailable ? "Skenuoti dar kartą" : "Ieškoti dar kartą"}</Link>
        </div>
      </main>
    </>
  );
}
