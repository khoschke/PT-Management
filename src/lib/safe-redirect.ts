// Where to send someone after they sign in.
//
// The sign-in link carries ?redirectTo= so a trainer bounced off a page lands
// back on it. Passed straight to redirect(), that is an open redirect: a link
// to our real sign-in page with ?redirectTo=https://lookalike.example sends a
// trainer to someone else's site straight after they type their password, the
// classic set-up for "your session expired, sign in again" phishing. Only a
// path on this site is honoured; anything else falls back to the lead board.

const FALLBACK = "/admin";

export function safeRedirectPath(value: string | null | undefined): string {
  if (!value) return FALLBACK;
  // One leading slash, not two: "//host" and "/\host" are both read by
  // browsers as a link to another host.
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return FALLBACK;
  // Tabs and newlines are stripped by URL parsers, so "/\t/host" would
  // collapse to "//host" after the check above.
  if (/[\u0000-\u001f\u007f]/.test(value)) return FALLBACK;
  return value;
}
