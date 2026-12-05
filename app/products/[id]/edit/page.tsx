import { notFound, redirect } from "next/navigation";
import TopBar from "../../../components/TopBar";
import ProductForm from "../../ProductForm";
import { requireUser, ROLE_ADMIN } from "@/lib/session";
import { getVisibleProduct, canEditProduct } from "@/lib/products";
import { formatNumber } from "@/lib/carbs";
import { isIsoDate, todayIso } from "@/lib/dates";

export const dynamic = "force-dynamic";

/** Produkto maistinės informacijos taisymas (L9, F8). */
export default async function EditProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ date?: string }>;
}) {
  const user = await requireUser();
  const id = Number((await params).id);
  const { date } = await searchParams;
  if (!Number.isInteger(id) || id <= 0) notFound();
  const product = await getVisibleProduct(id, user.id);
  if (!product) notFound();
  if (!canEditProduct(product, user.id)) redirect(`/products/${id}`);
  const validDate = isIsoDate(date) && date <= todayIso() ? date : null;
  const back = `/products/${id}${validDate ? `?date=${validDate}` : ""}`;

  return (
    <>
      <TopBar isAdmin={user.roleId === ROLE_ADMIN} />
      <main className="page-narrow">
        <ProductForm
          mode="edit"
          productId={id}
          initialName={product.name}
          initialCarbs={formatNumber(Number(product.carbs100g))}
          note={
            product.createdBy === null
              ? "Pakeitimai bus išsaugoti šio serverio duomenų bazėje ir matomi visiems jo vartotojams. Dienoraščio įrašų angliavandeniai bus perskaičiuoti."
              : "Pakeitus angliavandenių kiekį, šio produkto dienoraščio įrašai bus perskaičiuoti."
          }
          date={validDate}
          cancelHref={back}
        />
      </main>
    </>
  );
}
