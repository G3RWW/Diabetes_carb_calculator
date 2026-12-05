// Valgymai (F9). Identifikatoriai sutampa su lentelės „meals“ įrašais.
export const MEALS = [
  { id: 1, name: "Pusryčiai" },
  { id: 2, name: "Pietūs" },
  { id: 3, name: "Vakarienė" },
  { id: 4, name: "Užkandis" },
] as const;

export type MealId = (typeof MEALS)[number]["id"];

export function isMealId(value: unknown): value is MealId {
  return MEALS.some((m) => m.id === value);
}

export function mealName(id: number): string {
  return MEALS.find((m) => m.id === id)?.name ?? "";
}
