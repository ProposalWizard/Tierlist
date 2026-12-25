/**
 * Where a self-contained game finds its files. On the site that is the address
 * itself; a game page built to run on its own (tools/play-page) sets
 * globalThis.__KIB_ASSETS to the folder it sits in.
 */
export const asset = (path: string): string => ((globalThis as { __KIB_ASSETS?: string }).__KIB_ASSETS ?? "") + path;
