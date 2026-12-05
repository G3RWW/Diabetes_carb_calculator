"use client";
import { useState } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import Field from "../components/Field";
import { MSG, validateLoginInput } from "@/lib/validation";

/** Prisijungimo langas (L1): F2, NF7, NF16. */
export default function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLocked(false);
    const check = validateLoginInput({ email, password });
    if (!check.ok) {
      setError(check.error);
      return;
    }
    setLoading(true);
    try {
      const result = await signIn("credentials", { email, password, redirect: false });
      if (result?.error) {
        if (result.code === "locked") {
          setLocked(true);
        } else {
          setError(MSG.loginInvalid);
        }
        setLoading(false);
        return;
      }
      window.location.assign("/");
    } catch {
      setError(MSG.networkError);
      setLoading(false);
    }
  }

  return (
    <form className="card stack" onSubmit={handleSubmit} noValidate>
      <h1 className="page-title" style={{ marginBottom: 0 }}>
        Prisijunkite
      </h1>
      {locked && (
        <div className="alert alert-error" role="alert">
          {MSG.loginLocked}
        </div>
      )}
      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}
      <Field
        id="email"
        label="El. paštas"
        type="email"
        autoComplete="email"
        placeholder="vardas@pastas.lt"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <Field
        id="password"
        label="Slaptažodis"
        type="password"
        autoComplete="current-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <button type="submit" className="btn btn-block" disabled={loading}>
        {loading ? "Jungiamasi…" : "Prisijungti"}
      </button>
      <p className="muted" style={{ textAlign: "center", margin: 0 }}>
        Neturite paskyros? <Link href="/signup">Registruotis</Link>
      </p>
    </form>
  );
}
