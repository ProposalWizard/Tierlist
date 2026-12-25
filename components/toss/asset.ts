/**
 * Every file the game downloads goes through here, so the same game also runs as a plain web page
 * somewhere else: set globalThis.__KIB_ASSETS to where the files are and nothing else changes.
 */
export const asset = (p: string): string => ((globalThis as { __KIB_ASSETS?: string }).__KIB_ASSETS ?? "") + p;
