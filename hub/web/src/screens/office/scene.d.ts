/** The 3D office. Kept as plain JavaScript: it only draws what facts.ts hands it. */
export interface Office { go(room: string): void; stick(x: number, y: number): void; pause(on: boolean): void; dispose(): void; people: boolean }
export function makeOffice(el: HTMLElement, data: unknown, on: { video(v: { go?: string }): void; bot(b: { pc?: boolean; meet?: boolean; room?: string; kinds?: string[]; name?: string; who?: string | null }): void; room(k: string): void; jump(): void; busy(): boolean; where(k: string): void }): Promise<Office>;
