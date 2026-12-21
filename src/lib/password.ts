/** Same minimum as sign-up (src/routes/auth.tsx). */
export const MIN_PASSWORD_LENGTH = 8;

/** Why a new password can't be saved, or null when it can. */
export function newPasswordError(password: string, confirm: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH)
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  if (password !== confirm) return "The two passwords don't match.";
  return null;
}
