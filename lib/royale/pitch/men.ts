/** A footballer as the match knows him. Every skill is 0 to 100, shown on screen only as a bar. */
export interface Skills { pace: number; pass: number; shot: number; tackle: number; keep: number }
export interface Footballer { id: string; name: string; short: string; role: string; good: string; skills: Skills; keeper?: true }
