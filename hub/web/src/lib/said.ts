/** A sentence the server left for the page we were sent back to (after a platform's sign-in page). Read once, then gone. */
export function takeSaid(): string | null {
  const c = document.cookie.split(/;\s*/).find((x) => x.startsWith("hub-said=")); if (!c) return null;
  document.cookie = `hub-said=; Path=/; Max-Age=0; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`; try { return decodeURIComponent(c.slice(9)) || null; } catch { return null; }
}
