/** Every file the game downloads goes through here, so the same game also runs as a plain folder (globalThis.__KIB_ASSETS). */
export const asset = (p: string): string => ((globalThis as { __KIB_ASSETS?: string }).__KIB_ASSETS ?? "") + p;
