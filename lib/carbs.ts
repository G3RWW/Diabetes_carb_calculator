// Angliavandenių skaičiavimas (F10, F13, F15, F16).

/** Suapvalina iki 0,1 tikslumu. Pataiso slankiojo kablelio paklaidas (pvz., 1.005). */
export function round1(value: number): number {
  return Math.round((value + Number.EPSILON) * 10) / 10;
}

/** F10: kiekis (g) × angliavandeniai 100 g / 100, 0,1 g tikslumu. */
export function calculateCarbs(amountG: number, carbsPer100g: number): number {
  return round1((amountG * carbsPer100g) / 100);
}

/** F15: angliavandenių gramai → AV, 0,1 tikslumu. */
export function toCarbUnits(carbsG: number, carbUnitSize: number): number {
  return round1(carbsG / carbUnitSize);
}

/** Įrašų suma; sumuojamos jau suapvalintos įrašų reikšmės, kad sutaptų su rodomomis. */
export function sumCarbs(values: number[]): number {
  return round1(values.reduce((sum, v) => sum + v, 0));
}

/** F16: keliais gramais viršytas dienos tikslas (0, jei neviršytas ar tikslas nenustatytas). */
export function goalExcess(dailyTotal: number, dailyGoal: number | null): number {
  if (dailyGoal == null || dailyGoal <= 0) return 0;
  return dailyTotal > dailyGoal ? round1(dailyTotal - dailyGoal) : 0;
}

/** NF4: skaičius su kableliu kaip dešimtainiu skyrikliu, pvz., 116,5. */
export function formatNumber(value: number, digits = 1): string {
  return value.toFixed(digits).replace(".", ",");
}

/** Skaičius be nereikšmingos dalies: 150 → „150“, 45,5 → „45,5“. */
export function formatCompact(value: number): string {
  return Number.isInteger(value) ? String(value) : formatNumber(value);
}

/**
 * Perskaito vartotojo įvestą skaičių; leidžiamas ir kablelis, ir taškas.
 * Grąžina null, jei tekstas nėra skaičius.
 */
export function parseDecimal(input: string): number | null {
  const text = input.trim().replace(/\s/g, "").replace(",", ".");
  if (!/^-?\d+(\.\d+)?$/.test(text) && !/^-?\.\d+$/.test(text)) return null;
  const value = Number(text);
  return Number.isFinite(value) ? value : null;
}
