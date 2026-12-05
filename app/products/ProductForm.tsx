"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Field from "../components/Field";
import { validateProduct } from "@/lib/validation";
import { api } from "@/lib/api-client";

/** Produkto formos langas (L9): F7, F8, NF4, NF7. */
export default function ProductForm({
  mode,
  productId,
  initialName = "",
  initialCarbs = "",
  initialBarcode = "",
  note,
  date,
  cancelHref,
}: {
  mode: "create" | "edit";
  productId?: number;
  initialName?: string;
  initialCarbs?: string;
  initialBarcode?: string;
  note?: string;
  date?: string | null;
  cancelHref: string;
}) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [carbs, setCarbs] = useState(initialCarbs);
  const [barcode, setBarcode] = useState(initialBarcode);
  const [error, setError] = useState<{ message: string; field?: string } | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const check = validateProduct({ name, carbs, barcode: mode === "create" ? barcode : undefined });
    if (!check.ok) {
      setError({ message: check.error, field: check.field });
      return;
    }
    setError(null);
    setSaving(true);
    const res =
      mode === "create"
        ? await api<{ id: number }>("/api/products", { method: "POST", json: { name, carbs, barcode } })
        : await api<{ id: number }>(`/api/products/${productId}`, { method: "PATCH", json: { name, carbs } });
    if (!res.ok) {
      setError({ message: res.error, field: res.field });
      setSaving(false);
      return;
    }
    const q = new URLSearchParams();
    if (date) q.set("date", date);
    if (mode === "edit") q.set("saved", "1");
    const qs = q.toString();
    router.push(`/products/${res.data.id}${qs ? `?${qs}` : ""}`);
    router.refresh();
  }

  const fieldError = (f: string) => (error?.field === f ? error.message : null);

  return (
    <form className="card stack" onSubmit={handleSubmit} noValidate>
      <h1 className="page-title" style={{ marginBottom: 0 }}>
        Produkto duomenys
      </h1>
      {note && <div className="alert alert-note">{note}</div>}
      {error && !error.field && (
        <div className="alert alert-error" role="alert">
          {error.message}
        </div>
      )}
      <Field
        id="name"
        label="Pavadinimas"
        autoComplete="off"
        maxLength={150}
        value={name}
        error={fieldError("name")}
        onChange={(e) => setName(e.target.value)}
      />
      {mode === "create" && (
        <Field
          id="barcode"
          label="Brūkšninis kodas (nebūtina)"
          inputMode="numeric"
          autoComplete="off"
          value={barcode}
          error={fieldError("barcode")}
          onChange={(e) => setBarcode(e.target.value)}
        />
      )}
      <Field
        id="carbs"
        label="Angliavandeniai 100 g produkto"
        unit="g"
        inputMode="decimal"
        autoComplete="off"
        placeholder="pvz., 58,0"
        value={carbs}
        error={fieldError("carbs")}
        onChange={(e) => setCarbs(e.target.value)}
      />
      <div className="grid-2" style={{ gap: 12 }}>
        <button type="button" className="btn btn-secondary" onClick={() => router.push(cancelHref)}>
          Atšaukti
        </button>
        <button type="submit" className="btn" disabled={saving}>
          {saving ? "Saugoma…" : "Išsaugoti"}
        </button>
      </div>
    </form>
  );
}
