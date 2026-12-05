import Link from "next/link";
import { notFound } from "next/navigation";
import TopBar from "../../components/TopBar";
import EditEntryForm from "./EditEntryForm";
import { prisma } from "@/lib/prisma";
import { requireUser, carbUnitSizeOf, ROLE_ADMIN } from "@/lib/session";
import { dateToIso, todayIso } from "@/lib/dates";
import { MSG } from "@/lib/validation";

export const dynamic = "force-dynamic";

/** Dienoraščio įrašo redagavimo langas (L10): F11, F12, NF15. */
export default async function EntryPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const entry = await prisma.diaryEntry.findUnique({ where: { id }, include: { product: true } });
  if (!entry) notFound();

  const isAdmin = user.roleId === ROLE_ADMIN;
  if (entry.userId !== user.id) {
    return (
      <>
        <TopBar isAdmin={isAdmin} />
        <main className="page-narrow">
          <div className="card stack">
            <div className="alert alert-error" role="alert">
              {MSG.forbiddenEntry}
            </div>
            <Link href="/" className="btn btn-block">
              Atgal į dienoraštį
            </Link>
          </div>
        </main>
      </>
    );
  }

  const date = dateToIso(entry.entryDate);
  return (
    <>
      <TopBar isAdmin={isAdmin} />
      <main className="page">
        <EditEntryForm
          entryId={entry.id}
          productName={entry.product.name}
          carbs100g={Number(entry.product.carbs100g)}
          initialAmount={Number(entry.amountG)}
          initialMeal={entry.mealId}
          date={date}
          backHref={date === todayIso() ? "/" : `/?date=${date}`}
          carbUnitSize={carbUnitSizeOf(user)}
        />
      </main>
    </>
  );
}
