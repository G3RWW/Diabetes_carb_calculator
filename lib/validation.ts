// Įvesties tikrinimas. Pranešimai sutampa su testavimo dokumento laukiamais rezultatais (NF7).
import { parseDecimal } from "./carbs";
import { isIsoDate } from "./dates";
import { isMealId, type MealId } from "./meals";

export type Result<T> = { ok: true; value: T } | { ok: false; error: string; field?: string };

const ok = <T>(value: T): Result<T> => ({ ok: true, value });
const fail = <T>(error: string, field?: string): Result<T> => ({ ok: false, error, field });

export const MSG = {
  emailAndPasswordMissing: "Įveskite el. pašto adresą ir slaptažodį!",
  emailMissing: "Įveskite el. pašto adresą!",
  passwordMissing: "Įveskite slaptažodį!",
  emailInvalid: "Neteisingas el. pašto adresas! Patikrinkite, ar adrese yra @ ženklas.",
  passwordShort: "Slaptažodį turi sudaryti bent 8 simboliai.",
  passwordMismatch: "Slaptažodžiai nesutampa. Įveskite tą patį slaptažodį dar kartą.",
  emailTaken: "Su šiuo el. paštu paskyra jau sukurta. Prisijunkite arba naudokite kitą adresą.",
  registrationDisabled: "Naujų vartotojų registracija šiuo metu išjungta.",
  loginInvalid: "Neteisingas el. paštas arba slaptažodis. Bandykite dar kartą.",
  loginLocked:
    "Paskyra laikinai užblokuota 15 minučių. Bandykite vėliau arba kreipkitės į administratorių.",
  barcodeMissing: "Įveskite brūkšninį kodą!",
  barcodeInvalid: "Neteisingas kodas. Brūkšninį kodą turi sudaryti 8 arba 13 skaitmenų.",
  searchMissing: "Įveskite produkto pavadinimą!",
  productNameMissing: "Įveskite produkto pavadinimą!",
  productCarbsMissing: "Įveskite angliavandenių kiekį 100 g!",
  productBothMissing: "Įveskite produkto pavadinimą ir angliavandenių kiekį 100 g!",
  productCarbsRange: "Angliavandenių kiekis turi būti nuo 0 iki 100 g.",
  productCarbsNumber: "Įveskite skaičių, pvz., 45,5.",
  productNameLong: "Pavadinimas per ilgas (daugiausia 150 simbolių).",
  amountMissing: "Įveskite kiekį gramais!",
  amountNumber: "Įveskite kiekį skaičiumi gramais.",
  amountPositive: "Kiekis turi būti didesnis už 0 g.",
  amountTooLarge: "Kiekis per didelis. Įveskite ne daugiau kaip 99 999 g.",
  mealMissing: "Pasirinkite valgymą!",
  dateInvalid: "Pasirinkite dieną.",
  dateFuture: "Ateities dienos pasirinkti negalima.",
  goalNumber: "Įveskite tikslą skaičiumi gramais.",
  goalPositive: "Tikslas turi būti didesnis už 0 g.",
  goalTooLarge: "Tikslas per didelis. Įveskite ne daugiau kaip 9 999 g.",
  carbUnitInvalid: "Pasirinkite 1 AV = 10 g arba 1 AV = 12 g.",
  periodMissing: "Pasirinkite laikotarpį!",
  periodOrder: "Pabaigos data negali būti ankstesnė už pradžios datą.",
  periodEmpty: "Pasirinktu laikotarpiu įrašų nėra.",
  wrongPassword: "Neteisingas slaptažodis.",
  forbiddenEntry: "Neturite teisės peržiūrėti šio įrašo.",
  notLoggedIn: "Prisijunkite, kad galėtumėte tęsti.",
  serverError: "Įvyko klaida. Bandykite dar kartą vėliau.",
  networkError: "Nepavyko susisiekti su serveriu. Patikrinkite interneto ryšį ir bandykite dar kartą.",
} as const;

const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");

// ---------- Paskyra (F1, F2) ----------

export function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 100;
}

export function validateSignup(input: {
  email?: unknown;
  password?: unknown;
  passwordRepeat?: unknown;
}): Result<{ email: string; password: string }> {
  const email = text(input.email).toLowerCase();
  const password = typeof input.password === "string" ? input.password : "";
  if (!email && !password) return fail(MSG.emailAndPasswordMissing);
  if (!email) return fail(MSG.emailMissing, "email");
  if (!password) return fail(MSG.passwordMissing, "password");
  if (!validateEmail(email)) return fail(MSG.emailInvalid, "email");
  if (password.length < 8) return fail(MSG.passwordShort, "password");
  if (input.passwordRepeat !== undefined && input.passwordRepeat !== password)
    return fail(MSG.passwordMismatch, "passwordRepeat");
  return ok({ email, password });
}

export function validateLoginInput(input: { email?: unknown; password?: unknown }): Result<{
  email: string;
  password: string;
}> {
  const email = text(input.email).toLowerCase();
  const password = typeof input.password === "string" ? input.password : "";
  if (!email && !password) return fail(MSG.emailAndPasswordMissing);
  if (!email) return fail(MSG.emailMissing, "email");
  if (!password) return fail(MSG.passwordMissing, "password");
  return ok({ email, password });
}

// ---------- Brūkšninis kodas (F4) ----------

/** 12 skaitmenų UPC-A kodas paverčiamas į EAN-13 (pridedamas 0 priekyje). */
export function normalizeScannedBarcode(raw: string): string {
  const code = raw.trim();
  return /^\d{12}$/.test(code) ? `0${code}` : code;
}

export function validateBarcode(input: unknown): Result<string> {
  const code = text(input);
  if (!code) return fail(MSG.barcodeMissing);
  if (!/^(\d{8}|\d{13})$/.test(code)) return fail(MSG.barcodeInvalid);
  return ok(code);
}

// ---------- Produktas (F7, F8) ----------

export function validateProduct(input: {
  name?: unknown;
  carbs?: unknown;
  barcode?: unknown;
}): Result<{ name: string; carbs100g: number; barcode: string | null }> {
  const name = text(input.name);
  const carbsText = typeof input.carbs === "number" ? String(input.carbs) : text(input.carbs);
  if (!name && !carbsText) return fail(MSG.productBothMissing);
  if (!name) return fail(MSG.productNameMissing, "name");
  if (name.length > 150) return fail(MSG.productNameLong, "name");
  if (!carbsText) return fail(MSG.productCarbsMissing, "carbs");
  const carbs = parseDecimal(carbsText);
  if (carbs === null) return fail(MSG.productCarbsNumber, "carbs");
  if (carbs < 0 || carbs > 100) return fail(MSG.productCarbsRange, "carbs");

  let barcode: string | null = null;
  const barcodeText = text(input.barcode);
  if (barcodeText) {
    const b = validateBarcode(barcodeText);
    if (!b.ok) return fail(b.error, "barcode");
    barcode = b.value;
  }
  return ok({ name, carbs100g: Math.round(carbs * 10) / 10, barcode });
}

// ---------- Dienoraščio įrašas (F9, F11) ----------

export function validateAmount(input: unknown): Result<number> {
  const raw = typeof input === "number" ? String(input) : text(input);
  if (!raw) return fail(MSG.amountMissing, "amount");
  const amount = parseDecimal(raw);
  if (amount === null) return fail(MSG.amountNumber, "amount");
  if (amount <= 0 || Math.round(amount * 10) / 10 <= 0) return fail(MSG.amountPositive, "amount");
  if (amount > 99999.9) return fail(MSG.amountTooLarge, "amount");
  return ok(Math.round(amount * 10) / 10);
}

export function validateMeal(input: unknown): Result<MealId> {
  const id = typeof input === "string" ? Number(input) : input;
  if (!isMealId(id)) return fail(MSG.mealMissing, "meal");
  return ok(id);
}

export function validateEntryDate(input: unknown, today: string): Result<string> {
  if (!isIsoDate(input)) return fail(MSG.dateInvalid, "date");
  if (input > today) return fail(MSG.dateFuture, "date");
  return ok(input);
}

export function validateEntry(
  input: { amount?: unknown; meal?: unknown; date?: unknown },
  today: string,
): Result<{ amountG: number; mealId: MealId; date: string }> {
  const amount = validateAmount(input.amount);
  if (!amount.ok) return amount;
  const meal = validateMeal(input.meal);
  if (!meal.ok) return meal;
  const date = validateEntryDate(input.date, today);
  if (!date.ok) return date;
  return ok({ amountG: amount.value, mealId: meal.value, date: date.value });
}

// ---------- Nustatymai (F15, F16) ----------

export function validateCarbUnitSize(input: unknown): Result<10 | 12> {
  const n = Number(input);
  if (n !== 10 && n !== 12) return fail(MSG.carbUnitInvalid);
  return ok(n);
}

/** Tuščias tikslas reiškia, kad tikslas nenustatytas (null). */
export function validateGoal(input: unknown): Result<number | null> {
  const raw = typeof input === "number" ? String(input) : text(input);
  if (!raw) return ok(null);
  const goal = parseDecimal(raw);
  if (goal === null) return fail(MSG.goalNumber, "goal");
  if (goal <= 0) return fail(MSG.goalPositive, "goal");
  if (goal > 9999.9) return fail(MSG.goalTooLarge, "goal");
  return ok(Math.round(goal * 10) / 10);
}

// ---------- Eksportas (F18) ----------

export function validatePeriod(input: { from?: unknown; to?: unknown }): Result<{
  from: string;
  to: string;
}> {
  const from = text(input.from);
  const to = text(input.to);
  if (!from || !to || !isIsoDate(from) || !isIsoDate(to)) return fail(MSG.periodMissing);
  if (to < from) return fail(MSG.periodOrder);
  return ok({ from, to });
}
