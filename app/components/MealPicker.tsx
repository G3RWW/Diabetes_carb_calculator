"use client";
import { MEALS } from "@/lib/meals";

/** Valgymo pasirinkimas keturiais mygtukais (4.3.3). */
export default function MealPicker({
  value,
  onChange,
  invalid,
}: {
  value: number | null;
  onChange: (id: number) => void;
  invalid?: boolean;
}) {
  return (
    <div className="field">
      <span className="field-label" id="meal-label">
        Valgymas
      </span>
      <div className={`segmented${invalid ? " invalid" : ""}`} role="group" aria-labelledby="meal-label">
        {MEALS.map((m) => (
          <button key={m.id} type="button" aria-pressed={value === m.id} onClick={() => onChange(m.id)}>
            {m.name}
          </button>
        ))}
      </div>
    </div>
  );
}
