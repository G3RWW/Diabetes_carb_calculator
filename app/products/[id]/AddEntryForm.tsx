"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Field from "../../components/Field";
import MealPicker from "../../components/MealPicker";
import { calculateCarbs, formatCompact, formatNumber, parseDecimal, toCarbUnits } from "@/lib/carbs";
import { validateEntry } from "@/lib/validation";
import { api } from "@/lib/api-client";

/** Įrašo pridėjimas į dienoraštį (F9, F10, NF6). */
export default function AddEntryForm({
  productId,
  carbs100g,
  carbUnitSize,
  initialDate,
  today,
}: {
  productId: number;
  carbs100g: number;
  carbUnitSize: number;
  initialDate: string;
  today: string;
}) {
  const router = useRouter();
  const [amount, setAmount] = useState("");
  const [meal, setMeal] = useState<number | null>(null);
  const [date, setDate] = useState(initialDate);
  const [error, setError] = useState<{ message: string; field?: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const parsed = parseDecimal(amount);
  const preview = parsed !== null && parsed > 0 ? calculateCarbs(parsed, carbs100g) : null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const check = validateEntry({ amount, meal, date }, today);
    if (!check.ok) {
      setError({ message: check.error, field: check.field });
      return;
    }
    setError(null);
    setSaving(true);
    const res = await api("/api/entries", {
      method: "POST",
      json: { productId, amount, meal, date },
    });
    if (!res.ok) {
      setError({ message: res.error, field: res.field });
      setSaving(false);
      return;
    }
    router.push(date === today ? "/" : `/?date=${date}`);
    router.refresh();
  }

  return (
    <form className="card stack" onSubmit={handleSubmit} noValidate>
      <h2 className="card-title" style={{ marginBottom: 0 }}>
        Pridėti į dienoraštį
      </h2>
      <Field
        id="amount"
        label="Kiekis (g)"
        unit="g"
        inputMode="decimal"
        autoComplete="off"
        placeholder="Kiekis gramais"
        autoFocus
        value={amount}
        error={error?.field === "amount" ? error.message : null}
        onChange={(e) => setAmount(e.target.value)}
      />
      <MealPicker value={meal} onChange={setMeal} invalid={error?.field === "meal"} />
      {error?.field === "meal" && (
        <span className="field-error" role="alert">
          {error.message}
        </span>
      )}
      <Field
        id="date"
        label="Diena"
        type="date"
        max={today}
        value={date}
        error={error?.field === "date" ? error.message : null}
        onChange={(e) => setDate(e.target.value)}
      />
      <div className="result-block" aria-live="polite">
        <div className="result-label">Šio įrašo angliavandeniai</div>
        <div className="result-value" data-testid="entry-preview">
          {formatNumber(preview ?? 0)} g
        </div>
        <div className="muted">
          {formatNumber(toCarbUnits(preview ?? 0, carbUnitSize))} AV ·{" "}
          {preview !== null && parsed !== null ? formatCompact(parsed) : "0"} g × {formatNumber(carbs100g)} g / 100
        </div>
      </div>
      {error && !["amount", "meal", "date"].includes(error.field ?? "") && (
        <div className="alert alert-error" role="alert">
          {error.message}
        </div>
      )}
      <button type="submit" className="btn btn-block" disabled={saving}>
        {saving ? "Pridedama…" : "Pridėti į dienoraštį"}
      </button>
    </form>
  );
}
