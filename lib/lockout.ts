// NF16: po 5 nesėkmingų bandymų iš eilės paskyra užblokuojama 15 minučių.

export const MAX_FAILED_ATTEMPTS = 5;
export const LOCK_MINUTES = 15;

export type LockState = { failedAttempts: number; lockedUntil: Date | null };

export function isLocked(state: LockState, now: Date = new Date()): boolean {
  return state.lockedUntil !== null && state.lockedUntil.getTime() > now.getTime();
}

/** Nauja būsena po nesėkmingo bandymo. Pasibaigusi blokuotė pradeda skaičiavimą iš naujo. */
export function afterFailedAttempt(state: LockState, now: Date = new Date()): LockState {
  const expired = state.lockedUntil !== null && state.lockedUntil.getTime() <= now.getTime();
  const attempts = (expired ? 0 : state.failedAttempts) + 1;
  if (attempts >= MAX_FAILED_ATTEMPTS) {
    return {
      failedAttempts: attempts,
      lockedUntil: new Date(now.getTime() + LOCK_MINUTES * 60 * 1000),
    };
  }
  return { failedAttempts: attempts, lockedUntil: null };
}

export const RESET_STATE: LockState = { failedAttempts: 0, lockedUntil: null };
