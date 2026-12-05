"use client";
import { useState } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import Field from "../components/Field";
import { validateSignup } from "@/lib/validation";
import { api } from "@/lib/api-client";

/** Registracijos langas (L2): F1, NF7, NF15. */
export default function SignupForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordRepeat, setPasswordRepeat] = useState("");
  const [error, setError] = useState<{ message: string; field?: string } | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const check = validateSignup({ email, password, passwordRepeat });
    if (!check.ok) {
      setError({ message: check.error, field: check.field });
      return;
    }
    setLoading(true);
    const res = await api("/api/signup", { method: "POST", json: { email, password, passwordRepeat } });
    if (!res.ok) {
      setError({ message: res.error, field: res.field });
      setLoading(false);
      return;
    }
    // Paskyra sukurta – vartotojas prijungiamas ir nukreipiamas į pagrindinį langą.
    const login = await signIn("credentials", { email, password, redirect: false });
    window.location.assign(login?.error ? "/login" : "/");
  }

  const fieldError = (name: string) => (error?.field === name ? error.message : null);
  const formError = error && !["email", "password", "passwordRepeat"].includes(error.field ?? "") ? error.message : null;

  return (
    <form className="card stack" onSubmit={handleSubmit} noValidate>
      <div>
        <h1 className="page-title" style={{ marginBottom: 4 }}>
          Sukurkite paskyrą
        </h1>
        <p className="muted" style={{ margin: 0 }}>
          Jūsų duomenys saugomi tik šiame serveryje.
        </p>
      </div>
      {formError && (
        <div className="alert alert-error" role="alert">
          {formError}
        </div>
      )}
      <Field
        id="email"
        label="El. paštas"
        type="email"
        autoComplete="email"
        placeholder="vardas@pastas.lt"
        value={email}
        error={fieldError("email")}
        onChange={(e) => setEmail(e.target.value)}
      />
      <Field
        id="password"
        label="Slaptažodis"
        type="password"
        autoComplete="new-password"
        placeholder="Bent 8 simboliai"
        hint="Bent 8 simboliai"
        value={password}
        error={fieldError("password")}
        onChange={(e) => setPassword(e.target.value)}
      />
      <Field
        id="passwordRepeat"
        label="Pakartokite slaptažodį"
        type="password"
        autoComplete="new-password"
        value={passwordRepeat}
        error={fieldError("passwordRepeat")}
        onChange={(e) => setPasswordRepeat(e.target.value)}
      />
      <button type="submit" className="btn btn-block" disabled={loading}>
        {loading ? "Kuriama…" : "Sukurti paskyrą"}
      </button>
      <p className="muted" style={{ textAlign: "center", margin: 0 }}>
        Jau turite paskyrą? <Link href="/login">Prisijungti</Link>
      </p>
    </form>
  );
}
