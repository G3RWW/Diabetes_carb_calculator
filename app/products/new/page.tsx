import TopBar from "../../components/TopBar";
import ProductForm from "../ProductForm";
import { requireUser, ROLE_ADMIN } from "@/lib/session";
import { isIsoDate, todayIso } from "@/lib/dates";

export const dynamic = "force-dynamic";

/** Naujo produkto kūrimas ranka (L9, F7). */
export default async function NewProductPage({
  searchParams,
}: {
  searchParams: Promise<{ barcode?: string; name?: string; reason?: string; date?: string }>;
}) {
  const user = await requireUser();
  const { barcode, name, reason, date } = await searchParams;
  const validDate = isIsoDate(date) && date <= todayIso() ? date : null;
  const note =
    reason === "incomplete"
      ? "Šio produkto duomenys neišsamūs: trūksta angliavandenių kiekio. Įveskite jį ranka."
      : barcode
        ? "Produkto nerasta. Įveskite jo pavadinimą ir angliavandenių kiekį 100 g, nurodytą ant pakuotės."
        : "Įveskite produkto pavadinimą ir angliavandenių kiekį 100 g, nurodytą ant pakuotės.";

  return (
    <>
      <TopBar isAdmin={user.roleId === ROLE_ADMIN} />
      <main className="page-narrow">
        <ProductForm
          mode="create"
          initialName={name?.slice(0, 150) ?? ""}
          initialBarcode={barcode ?? ""}
          note={note}
          date={validDate}
          cancelHref={validDate ? `/?date=${validDate}` : "/"}
        />
      </main>
    </>
  );
}
