import { describe, expect, it } from "vitest";
import { afterFailedAttempt, isLocked, LOCK_MINUTES, MAX_FAILED_ATTEMPTS, RESET_STATE } from "@/lib/lockout";

const now = new Date("2026-10-26T10:00:00Z");

describe("NF16 – paskyros blokavimas", () => {
  it("užblokuoja po 5 nesėkmingų bandymų iš eilės 15 minučių", () => {
    let state = RESET_STATE;
    for (let i = 1; i < MAX_FAILED_ATTEMPTS; i++) {
      state = afterFailedAttempt(state, now);
      expect(isLocked(state, now)).toBe(false);
    }
    state = afterFailedAttempt(state, now);
    expect(isLocked(state, now)).toBe(true);
    expect(state.lockedUntil?.getTime()).toBe(now.getTime() + LOCK_MINUTES * 60_000);
  });
  it("TA2.6: per 15 min. paskyra lieka užblokuota, vėliau atsiblokuoja", () => {
    const locked = { failedAttempts: 5, lockedUntil: new Date(now.getTime() + 15 * 60_000) };
    expect(isLocked(locked, new Date(now.getTime() + 14 * 60_000))).toBe(true);
    expect(isLocked(locked, new Date(now.getTime() + 15 * 60_000))).toBe(false);
  });
  it("pasibaigus blokuotei skaičiavimas pradedamas iš naujo", () => {
    const expired = { failedAttempts: 5, lockedUntil: new Date(now.getTime() - 1) };
    const next = afterFailedAttempt(expired, now);
    expect(next).toEqual({ failedAttempts: 1, lockedUntil: null });
  });
});
