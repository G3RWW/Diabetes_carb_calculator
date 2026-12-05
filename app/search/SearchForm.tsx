"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Field from "../components/Field";

export default function SearchForm({ initialQuery, date }: { initialQuery: string; date: string | null }) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [pending, startTransition] = useTransition();
  const empty = query.trim() === "";

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (empty) return; // tuščios paieškos atlikti neleidžiama
    const q = new URLSearchParams({ q: query.trim() });
    if (date) q.set("date", date);
    startTransition(() => router.push(`/search?${q}`));
  }

  return (
    <form className="stack" onSubmit={handleSubmit} role="search">
      <Field
        id="q"
        label="Produkto pavadinimas"
        type="search"
        autoComplete="off"
        placeholder="pvz., avižų dribsniai"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <button type="submit" className="btn btn-block" disabled={empty || pending}>
        {pending ? "Ieškoma…" : "Ieškoti"}
      </button>
    </form>
  );
}
