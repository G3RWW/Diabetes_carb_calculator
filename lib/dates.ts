// Datos. Dienoraščio diena skaičiuojama Lietuvos laiku (Europe/Vilnius).

export const TIME_ZONE = "Europe/Vilnius";

const MONTHS_NOMINATIVE = [
  "sausis", "vasaris", "kovas", "balandis", "gegužė", "birželis",
  "liepa", "rugpjūtis", "rugsėjis", "spalis", "lapkritis", "gruodis",
];
const MONTHS_GENITIVE = [
  "sausio", "vasario", "kovo", "balandžio", "gegužės", "birželio",
  "liepos", "rugpjūčio", "rugsėjo", "spalio", "lapkričio", "gruodžio",
];
export const WEEKDAYS_SHORT = ["Pr", "An", "Tr", "Kt", "Pn", "Št", "Sk"];

/** Šiandienos data YYYY-MM-DD Lietuvos laiku. */
export function todayIso(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** Ar tekstas yra tikra data YYYY-MM-DD. */
export function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = isoToDate(value);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

/** YYYY-MM-DD → Date (UTC vidurnaktis), kaip saugoma DATE stulpelyje. */
export function isoToDate(iso: string): Date {
  return new Date(`${iso}T00:00:00.000Z`);
}

/** DATE stulpelio reikšmė → YYYY-MM-DD. */
export function dateToIso(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** „2026 m. spalio 26 d.“ */
export function formatLongDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${y} m. ${MONTHS_GENITIVE[m - 1]} ${d} d.`;
}

/** „2026 m. spalis“ */
export function formatMonth(year: number, month: number): string {
  return `${year} m. ${MONTHS_NOMINATIVE[month - 1]}`;
}

export function addDays(iso: string, days: number): string {
  const d = isoToDate(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return dateToIso(d);
}

export function addMonths(year: number, month: number, delta: number): { year: number; month: number } {
  const index = year * 12 + (month - 1) + delta;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

export type CalendarDay = { iso: string; day: number; inMonth: boolean };

/** Mėnesio kalendoriaus tinklelis, savaitė prasideda pirmadieniu (F14). */
export function monthGrid(year: number, month: number): CalendarDay[][] {
  const first = isoToDate(`${year}-${String(month).padStart(2, "0")}-01`);
  const offset = (first.getUTCDay() + 6) % 7; // 0 = pirmadienis
  let cursor = addDays(dateToIso(first), -offset);
  const weeks: CalendarDay[][] = [];
  do {
    const week: CalendarDay[] = [];
    for (let i = 0; i < 7; i++) {
      const d = isoToDate(cursor);
      week.push({ iso: cursor, day: d.getUTCDate(), inMonth: d.getUTCMonth() + 1 === month });
      cursor = addDays(cursor, 1);
    }
    weeks.push(week);
  } while (isoToDate(cursor).getUTCMonth() + 1 === month);
  return weeks;
}
