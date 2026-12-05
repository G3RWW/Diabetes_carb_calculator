import { describe, expect, it } from "vitest";
import {
  MSG,
  normalizeScannedBarcode,
  validateAmount,
  validateBarcode,
  validateEntry,
  validateGoal,
  validateLoginInput,
  validateMeal,
  validatePeriod,
  validateProduct,
  validateSignup,
  validateCarbUnitSize,
} from "@/lib/validation";

const err = (r: { ok: boolean; error?: string }) => (r.ok ? null : r.error);

describe("TA1 – registracija (F1, NF7)", () => {
  it("1: teisingi duomenys", () => {
    expect(validateSignup({ email: "jonas.jonaitis@pastas.lt", password: "Saugus123!" })).toEqual({
      ok: true,
      value: { email: "jonas.jonaitis@pastas.lt", password: "Saugus123!" },
    });
  });
  it("2: nėra el. pašto", () => expect(err(validateSignup({ password: "Saugus123!" }))).toBe(MSG.emailMissing));
  it("3: nėra slaptažodžio", () =>
    expect(err(validateSignup({ email: "jonas.jonaitis@pastas.lt" }))).toBe(MSG.passwordMissing));
  it("4: nėra jokių duomenų", () => expect(err(validateSignup({}))).toBe(MSG.emailAndPasswordMissing));
  it("6: neteisingas el. paštas", () =>
    expect(err(validateSignup({ email: "jonas.pastas.lt", password: "Saugus123!" }))).toBe(MSG.emailInvalid));
  it("per trumpas slaptažodis ir nesutampantys slaptažodžiai (L2)", () => {
    expect(err(validateSignup({ email: "a@b.lt", password: "short" }))).toBe(MSG.passwordShort);
    expect(err(validateSignup({ email: "a@b.lt", password: "Saugus123!", passwordRepeat: "kitas123!" }))).toBe(
      MSG.passwordMismatch,
    );
  });
  it("el. paštas normalizuojamas", () => {
    const r = validateSignup({ email: "  Jonas@Pastas.LT ", password: "Saugus123!" });
    expect(r.ok && r.value.email).toBe("jonas@pastas.lt");
  });
});

describe("TA2 – prisijungimo laukai (F2)", () => {
  it("4: nėra jokių duomenų", () => expect(err(validateLoginInput({}))).toBe(MSG.emailAndPasswordMissing));
  it("ok", () => expect(validateLoginInput({ email: "a@b.lt", password: "x" }).ok).toBe(true));
});

describe("TA4 – brūkšninis kodas ranka (F4)", () => {
  it("1: 13 skaitmenų", () => expect(validateBarcode("5449000000996")).toEqual({ ok: true, value: "5449000000996" }));
  it("8 skaitmenys", () => expect(validateBarcode("96385074").ok).toBe(true));
  it("2: per trumpas", () => expect(err(validateBarcode("12345"))).toBe(MSG.barcodeInvalid));
  it("3: su raidėmis", () => expect(err(validateBarcode("54490000abc96"))).toBe(MSG.barcodeInvalid));
  it("4: tuščias", () => expect(err(validateBarcode(""))).toBe(MSG.barcodeMissing));
  it("UPC-A skenuojant paverčiamas į EAN-13", () => {
    expect(normalizeScannedBarcode("012345678905")).toBe("0012345678905");
    expect(normalizeScannedBarcode("5449000000996")).toBe("5449000000996");
  });
});

describe("TA6/TA7 – produktas (F7, F8)", () => {
  it("6.1: teisingi duomenys", () => {
    expect(validateProduct({ name: "Naminis obuolių pyragas", carbs: "45,5" })).toEqual({
      ok: true,
      value: { name: "Naminis obuolių pyragas", carbs100g: 45.5, barcode: null },
    });
  });
  it("6.2: nėra pavadinimo", () => expect(err(validateProduct({ carbs: "45,5" }))).toBe(MSG.productNameMissing));
  it("6.3: nėra kiekio", () => expect(err(validateProduct({ name: "Pyragas" }))).toBe(MSG.productCarbsMissing));
  it("6.4: neigiamas", () => expect(err(validateProduct({ name: "P", carbs: "-5" }))).toBe(MSG.productCarbsRange));
  it("6.5: > 100", () => expect(err(validateProduct({ name: "P", carbs: "120" }))).toBe(MSG.productCarbsRange));
  it("6.6: raidės", () => expect(err(validateProduct({ name: "P", carbs: "abc" }))).toBe(MSG.productCarbsNumber));
  it("6.7: tušti", () => expect(err(validateProduct({}))).toBe(MSG.productBothMissing));
  it("7.1: 11,0", () => expect(validateProduct({ name: "Coca-Cola", carbs: "11,0" }).ok).toBe(true));
  it("7.3: 150", () => expect(err(validateProduct({ name: "Coca-Cola", carbs: "150" }))).toBe(MSG.productCarbsRange));
  it("ribos 0 ir 100 leidžiamos", () => {
    expect(validateProduct({ name: "Vanduo", carbs: "0" }).ok).toBe(true);
    expect(validateProduct({ name: "Cukrus", carbs: "100" }).ok).toBe(true);
  });
  it("neteisingas pasirenkamas kodas", () =>
    expect(err(validateProduct({ name: "P", carbs: "1", barcode: "123" }))).toBe(MSG.barcodeInvalid));
});

describe("TA8/TA9 – dienoraščio įrašas (F9, F11)", () => {
  const today = "2026-10-26";
  it("8.1: 200 g, pusryčiai", () =>
    expect(validateEntry({ amount: "200", meal: 1, date: today }, today)).toEqual({
      ok: true,
      value: { amountG: 200, mealId: 1, date: today },
    }));
  it("8.3: 0", () => expect(err(validateAmount("0"))).toBe(MSG.amountPositive));
  it("8.4: -50", () => expect(err(validateAmount("-50"))).toBe(MSG.amountPositive));
  it("8.5: abc", () => expect(err(validateAmount("abc"))).toBe(MSG.amountNumber));
  it("8.6: tuščias", () => expect(err(validateAmount(""))).toBe(MSG.amountMissing));
  it("8.7: valgymas nepasirinktas", () =>
    expect(err(validateEntry({ amount: "200", meal: null, date: today }, today))).toBe(MSG.mealMissing));
  it("neegzistuojantis valgymas", () => expect(validateMeal(7).ok).toBe(false));
  it("ateities diena neleidžiama", () =>
    expect(err(validateEntry({ amount: "1", meal: 2, date: "2026-10-27" }, today))).toBe(MSG.dateFuture));
  it("netikra data", () =>
    expect(err(validateEntry({ amount: "1", meal: 2, date: "2026-02-30" }, today))).toBe(MSG.dateInvalid));
  it("kablelis kiekyje", () => expect(validateAmount("12,5")).toEqual({ ok: true, value: 12.5 }));
});

describe("TA12/TA13 – nustatymai (F15, F16)", () => {
  it("AV tik 10 arba 12", () => {
    expect(validateCarbUnitSize(10).ok).toBe(true);
    expect(validateCarbUnitSize(12).ok).toBe(true);
    expect(validateCarbUnitSize(11).ok).toBe(false);
  });
  it("13.1: 150", () => expect(validateGoal("150")).toEqual({ ok: true, value: 150 }));
  it("13.3: 0", () => expect(err(validateGoal("0"))).toBe(MSG.goalPositive));
  it("13.4: abc", () => expect(err(validateGoal("abc"))).toBe(MSG.goalNumber));
  it("tuščias – tikslas pašalinamas", () => expect(validateGoal("")).toEqual({ ok: true, value: null }));
});

describe("TA14 – eksporto laikotarpis (F18)", () => {
  it("1: teisingas", () =>
    expect(validatePeriod({ from: "2026-10-25", to: "2026-10-26" })).toEqual({
      ok: true,
      value: { from: "2026-10-25", to: "2026-10-26" },
    }));
  it("3: pabaiga ankstesnė", () =>
    expect(err(validatePeriod({ from: "2026-10-26", to: "2026-10-25" }))).toBe(MSG.periodOrder));
  it("4: datos nepasirinktos", () => expect(err(validatePeriod({}))).toBe(MSG.periodMissing));
});
