/** What the editor does besides holding words: quiet hints on empty lines, web addresses that show as links, the list behind "/", a place kept for a picture on its way, and its keys. */
import { Extension, type Editor } from "@tiptap/react";
import type { Node } from "@tiptap/pm/model";
import { NodeSelection, Plugin, PluginKey, TextSelection, type EditorState } from "@tiptap/pm/state";
import { isInTable, tableEditing } from "@tiptap/pm/tables";
import { Decoration, DecorationSet, type EditorView } from "@tiptap/pm/view";
import { addressesIn } from "../../../../shared/markdown";
import { boxBelow, nextBox, writeAfter } from "./moves";

/** What the page around the editor gives it. It is read at the moment it is needed, so it can change. */
export interface Desk {
  /** Said on the only line of an empty page. */ empty: string;
  /** Said on the empty line under a heading with these words (small letters). */ under: Record<string, string>;
  save: () => void; link: () => void;
  /** Keys for the "/" list while it is open. True: it was for the list. */ list: ((key: string) => boolean) | null;
}

/* ------------------------------------------------ the "/" list */
export interface Slash { /** Where the "/" is. */ at: number; /** What was typed after it. */ words: string }
const slash = new PluginKey<Slash | null>("slash"), holes = new PluginKey<DecorationSet>("holes");
export const slashOf = (s: EditorState) => slash.getState(s) ?? null;
export const closeSlash = (e: Editor) => { if (slashOf(e.state)) e.view.dispatch(e.state.tr.setMeta(slash, "close")); };
function look({ selection: s }: EditorState): Slash | null {
  if (!(s instanceof TextSelection) || !s.empty || s.$from.parent.type.name !== "paragraph") return null;
  const m = /^\/([\p{L}\p{N} ]{0,24})$/u.exec(s.$from.parent.textBetween(0, s.$from.parentOffset, "\n", "\n")); return m ? { at: s.$from.start(), words: m[1]! } : null;
}

/* ------------------------------------------------ web addresses standing in plain words */
export interface Address { from: number; to: number; href: string }
const known = new WeakMap<Node, Address[]>();
/** In one paragraph, counted from its start. */
export function addressesOf(line: Node): Address[] {
  let a = known.get(line); if (a) return a; known.set(line, (a = []));
  line.forEach((n, at) => { if (n.isText && !n.marks.some((m) => m.type.name === "link" || m.type.name === "code")) for (const x of addressesIn(n.text!)) a.push({ from: at + x.from, to: at + x.to, href: x.href }); }); return a;
}
const shown = (doc: Node) => { const l: Decoration[] = []; doc.descendants((n, p) => { if (n.isTextblock && n.type.name !== "codeBlock") for (const a of addressesOf(n)) l.push(Decoration.inline(p + 1 + a.from, p + 1 + a.to, { class: "address" })); return !n.isTextblock; }); return DecorationSet.create(doc, l); };

/* ------------------------------------------------ hints */
const blank = (n: Node) => n.type.name === "paragraph" && !n.content.size;
function hints(doc: Node, desk: Desk): DecorationSet | null {
  const l: Decoration[] = [], say = (p: number, n: Node, text: string) => l.push(Decoration.node(p, p + n.nodeSize, { class: "hint", "data-hint": text }));
  if (doc.childCount === 1 && blank(doc.firstChild!)) say(0, doc.firstChild!, desk.empty);
  else doc.forEach((n, p, i) => { const over = i ? doc.child(i - 1) : null, text = blank(n) && over?.type.name === "heading" && desk.under[over.textContent.trim().toLowerCase()]; if (text) say(p, n, text); });
  return l.length ? DecorationSet.create(doc, l) : null;
}

/* ------------------------------------------------ a place kept for something on its way */
/** Keeps a place in the page. It moves along with the words around it. */
export function hold(view: EditorView, id: string, pos: number, dom: HTMLElement) { view.dispatch(view.state.tr.setMeta(holes, { id, pos, dom }).setMeta("addToHistory", false)); }
export const heldAt = (s: EditorState, id: string): number | null => holes.getState(s)?.find(undefined, undefined, (x) => x.id === id)[0]?.from ?? null;
export const letGo = (view: EditorView, id: string) => view.dispatch(view.state.tr.setMeta(holes, { drop: id }).setMeta("addToHistory", false));

export const extras = (desk: Desk) => Extension.create({
  name: "extras", priority: 900,
  addKeyboardShortcuts() {
    const box = (f: typeof nextBox, by?: 1 | -1) => ({ editor }: { editor: Editor }) => f(editor.state, editor.view.dispatch, by);
    return {
      Tab: box(nextBox, 1), "Shift-Tab": box(nextBox, -1), "Shift-Enter": ({ editor }) => isInTable(editor.state) && editor.commands.setHardBreak(),
      Enter: ({ editor }) => { if (isInTable(editor.state)) return boxBelow(editor.state, editor.view.dispatch); const tr = writeAfter(editor.state); if (tr) editor.view.dispatch(tr); return !!tr; },
      "Mod-s": () => { desk.save(); return true; }, "Mod-u": () => true, // nothing here is underlined: that would look like a link
    };
  },
  addProseMirrorPlugins() {
    return [
      new Plugin<Slash | null>({
        key: slash,
        state: {
          init: () => null,
          apply(tr, was, _, now) {
            if (tr.getMeta(slash) === "close") return null; if (!tr.docChanged && !tr.selectionSet) return was; const x = look(now); if (!x) return null;
            if (was) return tr.mapping.map(was.at, -1) === x.at ? x : null; return tr.docChanged && !x.words && !tr.getMeta("outside") && !tr.getMeta("history$") ? x : null; // only a "/" that was typed this moment opens it
          },
        },
        props: { handleKeyDown: (view, e) => !!slashOf(view.state) && !e.isComposing && !!desk.list?.(e.key) && (e.preventDefault(), true), handleDOMEvents: { blur: (view) => { if (slashOf(view.state)) setTimeout(() => { if (!view.isDestroyed && !view.hasFocus()) view.dispatch(view.state.tr.setMeta(slash, "close")); }, 200); return false; } } },
      }),
      new Plugin<DecorationSet>({ state: { init: (_, s) => shown(s.doc), apply: (tr, was) => (tr.docChanged ? shown(tr.doc) : was) }, props: { decorations(s) { return this.getState(s); } } }),
      new Plugin({ props: { decorations: (s) => hints(s.doc, desk) } }),
      new Plugin<DecorationSet>({
        key: holes,
        state: { init: () => DecorationSet.empty, apply(tr, was) { let set = was.map(tr.mapping, tr.doc); const m = tr.getMeta(holes) as { id: string; pos: number; dom: HTMLElement } | { drop: string } | undefined; if (m && "drop" in m) set = set.remove(set.find(undefined, undefined, (x) => x.id === m.drop)); else if (m) set = set.add(tr.doc, [Decoration.widget(m.pos, m.dom, { id: m.id, key: m.id, side: -1, ignoreSelection: true })]); return set; } },
        props: { decorations(s) { return this.getState(s); } },
      }),
      // With words picked it makes a link of them. Without, it is the hub's own key for finding things.
      new Plugin({ props: { handleKeyDown(view, e) { const { selection: x } = view.state; if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== "k" || !(x instanceof TextSelection) || x.empty) return false; e.preventDefault(); e.stopPropagation(); desk.link(); return true; } } }),
      new Plugin({ props: { handleTextInput(view, _f, _t, text) { const tr = view.state.selection instanceof NodeSelection ? writeAfter(view.state, text) : null; if (tr) view.dispatch(tr); return !!tr; } } }),
      tableEditing(),
    ];
  },
});
