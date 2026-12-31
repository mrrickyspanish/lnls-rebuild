/**
 * One password rule for every place an admin password is chosen. Sign-up
 * (app/admin-signup/actions.ts) has enforced 12 characters since the accounts
 * were introduced; the reset flow must not be a way around it.
 *
 * The upper bound is bcrypt's: Supabase hashes with bcrypt, which only reads
 * the first 72 bytes, and rejects anything longer.
 */
export const MIN_PASSWORD = 12
export const MAX_PASSWORD_BYTES = 72

/** Returns what is wrong with the password, or null when it is acceptable. */
export function passwordProblem(password: string): string | null {
  if (password.length < MIN_PASSWORD) {
    return `Password must be at least ${MIN_PASSWORD} characters.`
  }
  if (new TextEncoder().encode(password).length > MAX_PASSWORD_BYTES) {
    return `Password is too long. Keep it under ${MAX_PASSWORD_BYTES} characters.`
  }
  return null
}
