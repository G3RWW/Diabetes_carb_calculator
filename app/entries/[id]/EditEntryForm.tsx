"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Field from "../../components/Field";
import MealPicker from "../../components/MealPicker";
import { calculateCarbs, formatCompact, formatNumber, parseDecimal, toCarbUnits } from "@/lib/carbs";
import { formatLongDate } from "@/lib/dates";
import { mealName } from "@/lib/meals";
import { validateAmount, validateMeal } from "@/lib/validation";
import { api } from "@/lib/api-client";

export default function EditEntryForm({
  entryId,
  productName,
  carbs100g,
  initialAmount,
  initialMeal,
  date,
  backHref,
  carbUnitSize,
}: {
  entryId: number;
  productName: string;
  carbs100g: number;
  initialAmount: number;
  initialMeal: number;
  date: string;
  backHref: string;
  carbUnitSize: number;
}) {
  const router = useRouter();
  const [amount, setAmount] = useState(formatCompact(initialAmount));
  const [meal, setMeal] = useState<number | null>(initialMeal);
  const [error, setError] = useState<{ message: string; field?: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const before = calculateCarbs(initialAmount, carbs100g);
  const parsed = parseDecimal(amount);
  const after = parsed !== null && parsed > 0 ? calculateCarbs(parsed, carbs100g) : null;

  function goBack() {
    router.push(backHref);
    router.refresh();
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const a = validateAmount(amount);
    if (!a.ok) return setError({ message: a.error, field: a.field });
    const m = validateMeal(meal);
    if (!m.ok) return setError({ message: m.error, field: m.field });
    setError(null);
    setBusy(true);
    const res = await api(`/api/entries/${entryId}`, { method: "PATCH", json: { amount, meal } });
    if (!res.ok) {
      setError({ message: res.error, field: res.field });
      setBusy(false);
      return;
    }
    goBack();
  }

  async function handleDelete() {
    setBusy(true);
    const res = await api(`/api/entries/${entryId}`, { method: "DELETE" });
    if (!res.ok) {
      setError({ message: res.error });
      setBusy(false);
      setConfirming(false);
      return;
    }
    goBack();
  }

  return (
    <div className="grid-2">
      <form className="card stack" onSubmit={handleSave} noValidate>
        <div>
          <h1 className="page-title" style={{ marginBottom: 4 }}>
            Redaguoti įrašą
          </h1>
          <p className="muted" style={{ margin: 0 }}>
            {productName} · {mealName(initialMeal)} · {formatLongDate(date)}
          </p>
        </div>
        <Field
          id="amount"
          label="Kiekis (g)"
          unit="g"
          inputMode="decimal"
          autoComplete="off"
          value={amount}
          error={error?.field === "amount" ? error.message : null}
          onChange={(e) => setAmount(e.target.value)}
        />
        <MealPicker value={meal} onChange={setMeal} invalid={error?.field === "meal"} />
        {error && error.field !== "amount" && (
          <div className="alert alert-error" role="alert">
            {error.message}
          </div>
        )}
        <button type="submit" className="btn btn-block" disabled={busy}>
          Išsaugoti
        </button>
        <div className="row">
          <Link href={backHref}>Atgal į dienoraštį</Link>
          <span className="spacer" />
          {!confirming && (
            <button type="button" className="btn btn-danger" onClick={() => setConfirming(true)} disabled={busy}>
              Šalinti
            </button>
          )}
        </div>
      </form>

      <section className="stack">
        <div className="result-block" aria-live="polite">
          <div className="result-label">Naujas angliavandenių kiekis</div>
          <div className="result-value" data-testid="entry-preview">
            {formatNumber(after ?? 0)} g
          </div>
          <div className="muted">
            Buvo {formatNumber(before)} g · {formatNumber(toCarbUnits(after ?? 0, carbUnitSize))} AV
          </div>
        </div>

        {confirming && (
          <div className="confirm-block stack" role="alertdialog" aria-labelledby="confirm-title">
            <div>
              <h3 id="confirm-title">Pašalinti šį įrašą?</h3>
              <p style={{ margin: 0, color: "var(--error)" }}>
                Šio veiksmo atšaukti negalima. Dienos suma bus perskaičiuota.
              </p>
            </div>
            <div className="grid-2" style={{ gap: 12 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setConfirming(false)} autoFocus>
                Atšaukti
              </button>
              <button type="button" className="btn btn-danger" onClick={handleDelete} disabled={busy}>
                Taip, pašalinti
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
