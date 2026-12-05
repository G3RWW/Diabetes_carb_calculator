import { describe, expect, it } from "vitest";
import { calculateCarbs, formatCompact, formatNumber, goalExcess, parseDecimal, round1, sumCarbs, toCarbUnits } from "@/lib/carbs";

describe("F10 calculateCarbs", () => {
  it("TA8.1: 200 g × 45,5 g/100 g = 91,0 g", () => {
    expect(calculateCarbs(200, 45.5)).toBe(91);
  });
  it("TA8.2: 33 g × 45,5 g/100 g = 15,015 → 15,0 g", () => {
    expect(calculateCarbs(33, 45.5)).toBe(15);
  });
  it("TA9.1: 100 g → 45,5 g", () => {
    expect(calculateCarbs(100, 45.5)).toBe(45.5);
  });
  it("mockup: 60 g × 58,0 = 34,8 g; 75 g × 58,0 = 43,5 g", () => {
    expect(calculateCarbs(60, 58)).toBe(34.8);
    expect(calculateCarbs(75, 58)).toBe(43.5);
  });
  it("rounds half up without float artefacts", () => {
    expect(round1(1.05)).toBe(1.1);
    expect(round1(0.15)).toBe(0.2);
    expect(calculateCarbs(10.5, 10)).toBe(1.1);
  });
  it("sums rounded entries", () => {
    expect(sumCarbs([91, 15])).toBe(106);
    expect(sumCarbs([0.1, 0.2])).toBe(0.3);
    expect(sumCarbs([])).toBe(0);
  });
});

describe("F15 toCarbUnits", () => {
  it("TA12: 90 g = 9,0 AV (10 g) ir 7,5 AV (12 g)", () => {
    expect(toCarbUnits(90, 10)).toBe(9);
    expect(toCarbUnits(90, 12)).toBe(7.5);
  });
  it("TA8.1: 91,0 g = 9,1 AV", () => {
    expect(toCarbUnits(91, 10)).toBe(9.1);
  });
});

describe("F16 goalExcess", () => {
  it("TA13.1: 106 / 150 – neviršyta", () => expect(goalExcess(106, 150)).toBe(0));
  it("TA13.2: 160 / 150 – viršyta 10,0 g", () => expect(goalExcess(160, 150)).toBe(10));
  it("no goal", () => expect(goalExcess(500, null)).toBe(0));
  it("exactly at goal is not exceeded", () => expect(goalExcess(150, 150)).toBe(0));
});

describe("NF4 formatting", () => {
  it("uses decimal comma", () => {
    expect(formatNumber(116.5)).toBe("116,5");
    expect(formatNumber(0)).toBe("0,0");
    expect(formatCompact(150)).toBe("150");
    expect(formatCompact(45.5)).toBe("45,5");
  });
});

describe("parseDecimal", () => {
  it("accepts comma and dot", () => {
    expect(parseDecimal("45,5")).toBe(45.5);
    expect(parseDecimal("45.5")).toBe(45.5);
    expect(parseDecimal(" 200 ")).toBe(200);
    expect(parseDecimal("-5")).toBe(-5);
  });
  it("rejects non numbers", () => {
    expect(parseDecimal("abc")).toBeNull();
    expect(parseDecimal("")).toBeNull();
    expect(parseDecimal("1,2,3")).toBeNull();
    expect(parseDecimal("12g")).toBeNull();
  });
});
