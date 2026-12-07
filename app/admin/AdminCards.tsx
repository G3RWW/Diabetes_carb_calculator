"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api-client";
import { MSG } from "@/lib/validation";

/** F20: naujų vartotojų registracijos įjungimas ir išjungimas. */
export function RegistrationCard({ initial }: { initial: boolean }) {
  const [enabled, setEnabled] = useState(initial);
  const [error, setError] = useState<string | null>(null);

  async function set(value: boolean) {
    setError(null);
    const res = await api("/api/admin/registration", { method: "PATCH", json: { enabled: value } });
    if (!res.ok) return setError(res.error);
    setEnabled(value);
  }

  return (
    <section className="card stack">
      <h2 className="card-title" style={{ marginBottom: 0 }}>
        Registracija
      </h2>
      <div className="segmented" role="group" aria-label="Naujų vartotojų registracija">
        <button type="button" aria-pressed={enabled} onClick={() => set(true)}>
          Įjungta
        </button>
        <button type="button" aria-pressed={!enabled} onClick={() => set(false)}>
          Išjungta
        </button>
      </div>
      <span className="hint" role="status">
        {enabled
          ? "Nauji vartotojai gali susikurti paskyrą."
          : "Naujų vartotojų registracija šiuo metu išjungta."}
      </span>
      {error && <span className="field-error">{error}</span>}
    </section>
  );
}

type UserRow = { id: number; email: string; registeredAt: string; isAdmin: boolean };

/** F20: paskyrų sąrašas (el. paštas, sukūrimo data) ir šalinimas. */
export function AccountsCard({ users, currentUserId }: { users: UserRow[]; currentUserId: number }) {
  const router = useRouter();
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function remove(id: number) {
    setBusy(true);
    const res = await api(`/api/admin/users/${id}`, { method: "DELETE" });
    setBusy(false);
    setConfirmId(null);
    setMessage(res.ok ? { ok: true, text: "Paskyra pašalinta kartu su visais jos įrašais." } : { ok: false, text: res.error });
    router.refresh();
  }

  async function toggleAdmin(u: UserRow) {
    const res = await api(`/api/admin/users/${u.id}`, { method: "PATCH", json: { admin: !u.isAdmin } });
    setMessage(res.ok ? null : { ok: false, text: res.error });
    router.refresh();
  }

  const target = users.find((u) => u.id === confirmId);

  return (
    <section className="card stack">
      <h2 className="card-title" style={{ marginBottom: 0 }}>
        Paskyros ({users.length})
      </h2>
      {message && (
        <div className={`alert ${message.ok ? "alert-success" : "alert-error"}`} role="status">
          {message.text}
        </div>
      )}
      {target && (
        <div className="confirm-block stack" role="alertdialog" aria-labelledby="del-title">
          <div>
            <h3 id="del-title">Pašalinti paskyrą {target.email}?</h3>
            <p style={{ margin: 0, color: "var(--error)" }}>
              Paskyra bus pašalinta kartu su visais jos dienoraščio įrašais. Šio veiksmo atšaukti negalima.
            </p>
          </div>
          <div className="grid-2" style={{ gap: 12 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setConfirmId(null)} autoFocus>
              Atšaukti
            </button>
            <button type="button" className="btn btn-danger" disabled={busy} onClick={() => remove(target.id)}>
              Taip, pašalinti
            </button>
          </div>
        </div>
      )}
      <div className="table-wrap">
        <table className="table table-stack">
          <thead>
            <tr>
              <th>El. paštas</th>
              <th>Sukurta</th>
              <th>Rolė</th>
              <th>
                <span className="sr-only">Veiksmai</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td className="cell-main">{u.email}</td>
                <td className="cell-sub" style={{ whiteSpace: "nowrap" }}>
                  <span className="cell-label">Sukurta </span>
                  {u.registeredAt}
                </td>
                <td className="cell-sub">
                  {u.id === currentUserId ? (
                    u.isAdmin ? "Administratorius" : "Vartotojas"
                  ) : (
                    <button type="button" className="link-button" onClick={() => toggleAdmin(u)}>
                      {u.isAdmin ? "Administratorius" : "Vartotojas"}
                    </button>
                  )}
                </td>
                <td className="cell-actions" style={{ textAlign: "right" }}>
                  {u.id !== currentUserId && (
                    <button type="button" className="btn btn-danger" onClick={() => setConfirmId(u.id)}>
                      Šalinti
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <span className="hint">Paspaudę ant rolės, galite paskirti ar atšaukti administratorių.</span>
    </section>
  );
}

/** NF13: atsarginė kopija ir atkūrimas. */
export function BackupCard({
  recent,
}: {
  recent: { id: number; fileName: string; createdAt: string; admin: string }[];
}) {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmRestore, setConfirmRestore] = useState(false);

  async function createBackup() {
    setMessage(null);
    setBusy(true);
    try {
      const res = await fetch("/api/admin/backup", { method: "POST" });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setMessage({ ok: false, text: data?.error || MSG.serverError });
        return;
      }
      const name =
        /filename="([^"]+)"/.exec(res.headers.get("Content-Disposition") ?? "")?.[1] ?? "atsargine_kopija.json";
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setMessage({ ok: true, text: "Atsarginė kopija sukurta." });
      router.refresh();
    } catch {
      setMessage({ ok: false, text: MSG.networkError });
    } finally {
      setBusy(false);
    }
  }

  async function restore() {
    if (!file) return;
    setConfirmRestore(false);
    setBusy(true);
    setMessage(null);
    const form = new FormData();
    form.append("file", file);
    const res = await api("/api/admin/restore", { method: "POST", body: form });
    setBusy(false);
    if (!res.ok) {
      setMessage({ ok: false, text: res.error });
      return;
    }
    setMessage({ ok: true, text: "Duomenys atkurti." });
    setFile(null);
    if (fileInput.current) fileInput.current.value = "";
    router.refresh();
  }

  return (
    <section className="card stack">
      <h2 className="card-title" style={{ marginBottom: 0 }}>
        Atsarginės kopijos
      </h2>
      {message && (
        <div className={`alert ${message.ok ? "alert-success" : "alert-error"}`} role="status">
          {message.text}
        </div>
      )}
      <button type="button" className="btn btn-block" onClick={createBackup} disabled={busy}>
        Sukurti kopiją
      </button>
      <div className="field">
        <label htmlFor="restore-file">Atkurti iš kopijos failo</label>
        <input
          ref={fileInput}
          id="restore-file"
          type="file"
          accept=".json,application/json"
          className="input"
          onChange={(e) => {
            setFile(e.target.files?.[0] ?? null);
            setMessage(null);
          }}
        />
      </div>
      {confirmRestore ? (
        <div className="confirm-block stack" role="alertdialog" aria-labelledby="restore-title">
          <div>
            <h3 id="restore-title">Atkurti duomenis?</h3>
            <p style={{ margin: 0, color: "var(--error)" }}>
              Visi dabartiniai duomenys bus pakeisti kopijos duomenimis.
            </p>
          </div>
          <div className="grid-2" style={{ gap: 12 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setConfirmRestore(false)}>
              Atšaukti
            </button>
            <button type="button" className="btn btn-danger" onClick={restore} disabled={busy}>
              Taip, atkurti
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          className="btn btn-secondary btn-block"
          disabled={!file || busy}
          onClick={() => setConfirmRestore(true)}
        >
          Atkurti
        </button>
      )}
      {recent.length > 0 && (
        <div className="stack" style={{ gap: 4 }}>
          <span className="field-label">Paskutinės kopijos</span>
          {recent.map((b) => (
            <span key={b.id} className="muted">
              {b.createdAt} · {b.fileName} · {b.admin}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
