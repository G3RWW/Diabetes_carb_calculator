import Link from "next/link";
import { notFound } from "next/navigation";
import TopBar from "../../components/TopBar";
import Disclaimer from "../../components/Disclaimer";
import AddEntryForm from "./AddEntryForm";
import { requireUser, carbUnitSizeOf, ROLE_ADMIN } from "@/lib/session";
import { getVisibleProduct, toProductView } from "@/lib/products";
import { formatNumber } from "@/lib/carbs";
import { isIsoDate, todayIso } from "@/lib/dates";

export const dynamic = "force-dynamic";

/** Produkto kortelės langas (L6): F5, F8, F9, F10. */
export default async function ProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ date?: string; saved?: string }>;
}) {
  const user = await requireUser();
  const id = Number((await params).id);
  const { date, saved } = await searchParams;
  if (!Number.isInteger(id) || id <= 0) notFound();
  const row = await getVisibleProduct(id, user.id);
  if (!row) notFound();
  const product = toProductView(row, user.id);
  const today = todayIso();
  const initialDate = isIsoDate(date) && date <= today ? date : today;

  return (
    <>
      <TopBar isAdmin={user.roleId === ROLE_ADMIN} />
      <main className="page">
        <div className="grid-2">
          <section className="stack">
            {saved && <div className="alert alert-success" role="status">Produkto duomenys išsaugoti.</div>}
            <div className="card stack">
              <h1 className="page-title" style={{ marginBottom: 0 }}>
                {product.name}
              </h1>
              <div>
                <span className="tag">
                  Duomenys: {product.source === "off" ? "Open Food Facts" : product.mine ? "Mano duomenys" : "Rankinis įvedimas"}
                </span>
              </div>
              <div className="card-head">
                <span>Angliavandeniai 100 g</span>
                <span style={{ fontSize: 24, fontWeight: 700 }} data-testid="carbs-100g">
                  {formatNumber(product.carbs100g)} g
                </span>
              </div>
              {product.barcodes.length > 0 && (
                <div className="muted">Brūkšninis kodas: {product.barcodes.join(", ")}</div>
              )}
              {product.editable && (
                <Link href={`/products/${product.id}/edit${date ? `?date=${initialDate}` : ""}`}>
                  Redaguoti produktą
                </Link>
              )}
            </div>
            <Disclaimer />
          </section>

          <AddEntryForm
            productId={product.id}
            carbs100g={product.carbs100g}
            carbUnitSize={carbUnitSizeOf(user)}
            initialDate={initialDate}
            today={today}
          />
        </div>
      </main>
    </>
  );
}
