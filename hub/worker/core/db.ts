/** The tiny database door the rules use. Cloudflare's object storage sits behind it on the site, Node's SQLite in tests. */
export type Val = string | number | null;
export type Row = Record<string, Val>;
export interface Db {
  all<T = Row>(sql: string, ...args: Val[]): T[];
  /** The same, one row at a time, for a list that may be longer than fits in memory. Ask nothing else until it is through. */
  each<T = Row>(sql: string, row: (r: T) => void, ...args: Val[]): void;
  run(sql: string, ...args: Val[]): void;
  /** All or nothing. If the function throws, nothing in it happened. */
  tx<T>(fn: () => T): T;
}
export const one = <T = Row>(db: Db, sql: string, ...args: Val[]): T | null => db.all<T>(sql, ...args)[0] ?? null;

/** One table with typed rows. JSON and yes/no columns are turned into real values on the way out and back on the way in. */
export class Table<R extends { id: string | number }> {
  readonly db: Db; readonly name: string; private json: Set<string>; private bool: Set<string>;
  constructor(db: Db, name: string, json: (keyof R & string)[] = [], bool: (keyof R & string)[] = []) { this.db = db; this.name = name; this.json = new Set(json); this.bool = new Set(bool); }
  read(r: Row): R {
    const o: Record<string, unknown> = {};
    for (const k in r) { const v = r[k]!; o[k] = this.json.has(k) ? (v == null ? null : JSON.parse(String(v))) : this.bool.has(k) ? !!v : v; }
    return o as R;
  }
  private write(k: string, v: unknown): Val {
    if (v === undefined || v === null) return null;
    if (this.json.has(k)) return JSON.stringify(v);
    if (typeof v === "boolean") return v ? 1 : 0;
    if (typeof v === "number" || typeof v === "string") return v;
    throw new Error(`${this.name}.${k} can't hold that`);
  }
  get(id: string | number | null | undefined): R | null { if (id == null || id === "") return null; const r = this.db.all(`SELECT * FROM ${this.name} WHERE id=?`, id)[0]; return r ? this.read(r) : null; }
  /** `rest` is everything after WHERE. */
  where(rest: string, ...args: Val[]): R[] { return this.db.all(`SELECT * FROM ${this.name} WHERE ${rest}`, ...args).map((r) => this.read(r)); }
  first(rest: string, ...args: Val[]): R | null { return this.where(rest + (/\blimit\b/i.test(rest) ? "" : " LIMIT 1"), ...args)[0] ?? null; }
  many(ids: (string | null | undefined)[]): Map<string, R> {
    const m = new Map<string, R>(), list = [...new Set(ids.filter((x): x is string => !!x))];
    for (let i = 0; i < list.length; i += 80) { const part = list.slice(i, i + 80); for (const r of this.where(`id IN (${part.map(() => "?").join(",")})`, ...part)) m.set(String(r.id), r); }
    return m;
  }
  insert(r: R): R {
    const o = r as Record<string, unknown>, ks = Object.keys(o).filter((k) => o[k] !== undefined);
    this.db.run(`INSERT INTO ${this.name} (${ks.join(",")}) VALUES (${ks.map(() => "?").join(",")})`, ...ks.map((k) => this.write(k, o[k])));
    return r;
  }
  patch(id: string | number, p: Partial<R>): R {
    const o = p as Record<string, unknown>, ks = Object.keys(o).filter((k) => o[k] !== undefined && k !== "id");
    if (ks.length) this.db.run(`UPDATE ${this.name} SET ${ks.map((k) => `${k}=?`).join(",")} WHERE id=?`, ...ks.map((k) => this.write(k, o[k])), id);
    return this.get(id)!;
  }
  remove(id: string | number): void { this.db.run(`DELETE FROM ${this.name} WHERE id=?`, id); }
}
