import { describe, expect, it } from "vitest";
import { buildCsv, CSV_HEADER } from "@/lib/csv";
import { addDays, addMonths, formatLongDate, formatMonth, isIsoDate, monthGrid, todayIso } from "@/lib/dates";
import { isMealId, mealName, MEALS } from "@/lib/meals";

describe("F18 CSV", () => {
  it("stulpeliai: data, valgymas, produktas, kiekis g, angliavandeniai g", () => {
    const csv = buildCsv([{ date: "2026-10-26", meal: "Pusryčiai", product: "Avižų dribsniai; 500 g", amountG: 60, carbsG: 34.8 }]);
    const lines = csv.replace("﻿", "").trim().split("\r\n");
    expect(lines[0]).toBe(CSV_HEADER.join(";"));
    expect(lines[1]).toBe('2026-10-26;Pusryčiai;"Avižų dribsniai; 500 g";60,0;34,8');
    expect(csv.startsWith("﻿")).toBe(true);
  });
  it("neutralizuoja formules", () => {
    const csv = buildCsv([{ date: "2026-10-26", meal: "Pietūs", product: "=HYPERLINK(1)", amountG: 1, carbsG: 1 }]);
    expect(csv).toContain(";'=HYPERLINK(1);");
  });
});

describe("dates", () => {
  it("formatai lietuviškai", () => {
    expect(formatLongDate("2026-10-26")).toBe("2026 m. spalio 26 d.");
    expect(formatMonth(2026, 10)).toBe("2026 m. spalis");
  });
  it("todayIso Lietuvos laiku", () => {
    expect(todayIso(new Date("2026-10-25T22:30:00Z"))).toBe("2026-10-26");
    expect(todayIso(new Date("2026-07-01T20:59:00Z"))).toBe("2026-07-01");
  });
  it("isIsoDate", () => {
    expect(isIsoDate("2026-02-28")).toBe(true);
    expect(isIsoDate("2026-02-30")).toBe(false);
    expect(isIsoDate("26-10-2026")).toBe(false);
    expect(isIsoDate(undefined)).toBe(false);
  });
  it("addDays / addMonths", () => {
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(addMonths(2026, 1, -1)).toEqual({ year: 2025, month: 12 });
    expect(addMonths(2026, 12, 1)).toEqual({ year: 2027, month: 1 });
  });
  it("kalendorius prasideda pirmadieniu (2026 m. spalis kaip makete)", () => {
    const weeks = monthGrid(2026, 10);
    expect(weeks[0].map((d) => d.day)).toEqual([28, 29, 30, 1, 2, 3, 4]);
    expect(weeks[0][0].inMonth).toBe(false);
    expect(weeks.at(-1)!.map((d) => d.day)).toEqual([26, 27, 28, 29, 30, 31, 1]);
    expect(weeks.flat().every((d, i, a) => i === 0 || addDays(a[i - 1].iso, 1) === d.iso)).toBe(true);
  });
});

describe("meals", () => {
  it("keturi valgymai", () => {
    expect(MEALS.map((m) => m.name)).toEqual(["Pusryčiai", "Pietūs", "Vakarienė", "Užkandis"]);
    expect(mealName(4)).toBe("Užkandis");
    expect(isMealId(0)).toBe(false);
  });
});
