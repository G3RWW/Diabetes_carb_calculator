"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import Field from "../components/Field";
import LogoutButton from "../components/LogoutButton";
import { MSG, validateGoal, validatePeriod } from "@/lib/validation";
import { api } from "@/lib/api-client";

/** F15: kiek gramų sudaro 1 AV. */
export function CarbUnitCard({ initial }: { initial: number }) {
  const router = useRouter();
  const [value, setValue] = useState(initial);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  async function choose(size: 10 | 12) {
    const previous = value;
    setValue(size);
    setStatus(null);
    const res = await api("/api/settings", { method: "PATCH", json: { carbUnitSize: size } });
    if (!res.ok) {
      setValue(previous);
      setStatus({ ok: false, text: res.error });
      return;
    }
    setStatus({ ok: true, text: `Išsaugota: 1 AV = ${size} g.` });
    router.refresh();
  }

  return (
    <section className="card stack">
      <h2 className="card-title" style={{ marginBottom: 0 }}>
        Angliavandenių vienetas (AV)
      </h2>
      <div className="segmented" role="group" aria-label="1 AV dydis">
        {([10, 12] as const).map((size) => (
          <button key={size} type="button" aria-pressed={value === size} onClick={() => choose(size)}>
            1 AV = {size} g
          </button>
        ))}
      </div>
      {status && (
        <span className={status.ok ? "hint" : "field-error"} role="status">
          {status.text}
        </span>
      )}
    </section>
  );
}

/** F16: dienos angliavandenių tikslas. */
export function GoalCard({ initial }: { initial: string }) {
  const router = useRouter();
  const [goal, setGoal] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaved(null);
    const check = validateGoal(goal);
    if (!check.ok) {
      setError(check.error);
      return;
    }
    setError(null);
    setSaving(true);
    const res = await api("/api/settings", { method: "PATCH", json: { dailyGoal: goal } });
    setSaving(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setSaved(check.value === null ? "Dienos tikslas pašalintas." : "Dienos tikslas išsaugotas.");
    router.refresh();
  }

  return (
    <form className="card stack" onSubmit={handleSubmit} noValidate>
      <h2 className="card-title" style={{ marginBottom: 0 }}>
        Dienos tikslas
      </h2>
      <Field
        id="goal"
        label="Angliavandeniai per dieną"
        unit="g"
        inputMode="decimal"
        autoComplete="off"
        placeholder="pvz., 180"
        value={goal}
        error={error}
        hint="Viršijus tikslą, parodysime įspėjimą. Palikite tuščią, jei tikslo nenorite."
        onChange={(e) => setGoal(e.target.value)}
      />
      {saved && (
        <span className="hint" role="status">
          {saved}
        </span>
      )}
      <button type="submit" className="btn btn-block" disabled={saving}>
        Išsaugoti tikslą
      </button>
    </form>
  );
}

/** F18: dienoraščio eksportas CSV formatu. */
export function ExportCard({ today, defaultFrom }: { today: string; defaultFrom: string }) {
  const [from, setFrom] = useState(defaultFrom);
  const [to, setTo] = useState(today);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleExport(e: React.FormEvent) {
    e.preventDefault();
    const check = validatePeriod({ from, to });
    if (!check.ok) {
      setMessage({ ok: false, text: check.error });
      return;
    }
    setMessage(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/export?${new URLSearchParams({ from, to })}`);
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setMessage({ ok: false, text: data?.error || MSG.serverError });
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `dienorastis_${from}_${to}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setMessage({ ok: true, text: "CSV failas atsisiųstas." });
    } catch {
      setMessage({ ok: false, text: MSG.networkError });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card stack" onSubmit={handleExport} noValidate>
      <h2 className="card-title" style={{ marginBottom: 0 }}>
        Eksportas gydytojui
      </h2>
      <div className="grid-2" style={{ gap: 12 }}>
        <Field id="from" label="Nuo" type="date" max={today} value={from} onChange={(e) => setFrom(e.target.value)} />
        <Field id="to" label="Iki" type="date" max={today} value={to} onChange={(e) => setTo(e.target.value)} />
      </div>
      {message && (
        <div className={`alert ${message.ok ? "alert-success" : "alert-note"}`} role="status">
          {message.text}
        </div>
      )}
      <button type="submit" className="btn btn-block" disabled={busy}>
        Eksportuoti CSV
      </button>
    </form>
  );
}

/** Paskyra: atsijungimas ir paskyros ištrynimas (F2, NF15). */
export function AccountCard({ email }: { email: string }) {
  const [confirming, setConfirming] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleDelete(e: React.FormEvent) {
    e.preventDefault();
    if (!password) {
      setError(MSG.passwordMissing);
      return;
    }
    setBusy(true);
    const res = await api("/api/account", { method: "DELETE", json: { password } });
    if (!res.ok) {
      setError(res.error);
      setBusy(false);
      return;
    }
    await signOut({ callbackUrl: "/login" });
  }

  return (
    <section className="card stack">
      <h2 className="card-title" style={{ marginBottom: 0 }}>
        Paskyra
      </h2>
      <div className="muted">Prisijungta kaip {email}</div>
      <LogoutButton />
      {!confirming ? (
        <>
          <button type="button" className="btn btn-danger btn-block" onClick={() => setConfirming(true)}>
            Ištrinti paskyrą
          </button>
          <span className="hint">Ištrynus paskyrą visi jūsų įrašai bus pašalinti negrįžtamai.</span>
        </>
      ) : (
        <form className="confirm-block stack" onSubmit={handleDelete} noValidate>
          <div>
            <h3>Ištrinti paskyrą?</h3>
            <p style={{ margin: 0, color: "var(--error)" }}>
              Paskyra ir visi jos dienoraščio įrašai, nustatymai bei sukurti produktai bus ištrinti negrįžtamai.
              Patvirtinkite įvesdami slaptažodį.
            </p>
          </div>
          <Field
            id="delete-password"
            label="Slaptažodis"
            type="password"
            autoComplete="current-password"
            value={password}
            error={error}
            onChange={(e) => setPassword(e.target.value)}
          />
          <div className="grid-2" style={{ gap: 12 }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setConfirming(false);
                setPassword("");
                setError(null);
              }}
            >
              Atšaukti
            </button>
            <button type="submit" className="btn btn-danger" disabled={busy}>
              Ištrinti
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
