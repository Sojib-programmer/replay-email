/** Map provider-redirect auth errors (URL hash) to honest copy.
 *
 * 1 Jan 2027 screenshot: Google sign-in returned
 *   #error=server_error&error_description=failed+to+check+consent+required
 * and the page toasted "That provider may not be enabled yet — try
 * Google, Microsoft or GitHub" — wrong when Google itself failed.
 * The consent check runs server-side in the auth broker; the page
 * cannot fix it, so say what happened and point at email sign-in. */
export function authRedirectErrorMessage(
  error: string | null,
  description: string | null,
): string | null {
  if (!error && !description) return null;
  const desc = (description ?? "").toLowerCase();
  if (desc.includes("consent")) {
    return "That sign-in hit a server consent error. Try email sign-in below, or retry in a minute.";
  }
  if (error === "server_error") {
    return "Sign-in hit a server error. Try email sign-in below, or retry in a minute.";
  }
  if (desc.includes("not enabled") || desc.includes("unsupported provider")) {
    return "That provider is not enabled yet — try Google, Microsoft or email.";
  }
  if (error === "access_denied") {
    return "Sign-in was cancelled. Try again when ready.";
  }
  return "Sign-in failed. Please try again, or use email sign-in below.";
}
