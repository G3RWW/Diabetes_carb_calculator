import type { InputHTMLAttributes } from "react";

/** Įvesties laukas su pavadinimu virš jo, vienetu ir klaidos tekstu (4.3.3). */
export default function Field({
  id,
  label,
  unit,
  error,
  hint,
  ...input
}: {
  id: string;
  label: string;
  unit?: string;
  error?: string | null;
  hint?: string;
} & InputHTMLAttributes<HTMLInputElement>) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="input-wrap">
        <input
          id={id}
          className={`input${error ? " invalid" : ""}`}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          {...input}
        />
        {unit && <span className="input-unit">{unit}</span>}
      </div>
      {error ? (
        <span id={`${id}-error`} className="field-error" role="alert">
          {error}
        </span>
      ) : hint ? (
        <span id={`${id}-hint`} className="hint">
          {hint}
        </span>
      ) : null}
    </div>
  );
}
