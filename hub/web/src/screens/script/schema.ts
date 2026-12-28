/**
 * What a page can hold, in the editor's words: the same blocks shared/markdown.ts reads and writes, nothing more.
 * No screens in here, so the tests can check that every page that can be saved can also be opened.
 */
import { Extension, getSchema, InputRule, Mark, markInputRule, mergeAttributes, Node, textblockTypeInputRule, type Extensions } from "@tiptap/react";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import { StarterKit } from "@tiptap/starter-kit";
import { isWeb } from "../../../../shared/markdown";
import { readAddress, refAddress } from "../../../../shared/page";

/** Examples, videos, pictures… stand on their own line, never inside a list or a quote: that is how they are written down. */
const Page = Node.create({ name: "doc", topNode: true, content: "(block | placed)+" });

/** One line. Shift and Enter does the same as Enter, because a heading can't hold a second line. */
const Heading = Node.create({
  name: "heading", group: "block", content: "text*", defining: true,
  addAttributes: () => ({ level: { default: 1, rendered: false } }),
  parseHTML: () => [1, 2, 3, 4, 5, 6].map((level) => ({ tag: `h${level}`, attrs: { level } })),
  renderHTML: ({ node, HTMLAttributes }) => [`h${Number(node.attrs.level) || 1}`, HTMLAttributes, 0],
  addInputRules() { return [1, 2, 3].map((level) => textblockTypeInputRule({ find: new RegExp(`^(#{${level}})\\s$`), type: this.type, getAttributes: { level } })); },
  addKeyboardShortcuts() {
    return { "Shift-Enter": ({ editor }) => editor.isActive("heading") && editor.commands.splitBlock(), ...Object.fromEntries([1, 2, 3].map((level) => [`Mod-Alt-${level}`, () => this.editor.commands.toggleNode("heading", "paragraph", { level })])) };
  },
});

/** Our own instead of the ready-made one: that one can't sit inside bold words, and pages written by a Claude often have that. */
const Code = Mark.create({
  name: "code", excludes: "", code: true, exitable: true,
  parseHTML: () => [{ tag: "code" }], renderHTML: ({ HTMLAttributes }) => ["code", HTMLAttributes, 0],
  addInputRules() { return [markInputRule({ find: /(?:^|[^`])(`([^`]+)`(?!`))$/, type: this.type })]; },
  addKeyboardShortcuts() { return { "Mod-e": () => this.editor.commands.toggleMark("code") }; },
});

/** Only web addresses, email addresses and things in the hub can be linked to. Any other address somebody saved stays in the text as it is written, but it never becomes a link. */
export const mayLink = (href: string) => isWeb(href) || !!readAddress(href);
const Link = Mark.create({
  name: "link", inclusive: false, priority: 1000,
  addAttributes: () => ({ href: { default: null }, title: { default: null }, picture: { default: false, rendered: false } }),
  parseHTML: () => [{ tag: "a[href]", getAttrs: (el) => (mayLink(el.getAttribute("href")!.trim()) ? null : false) }],
  // Nothing happens by itself when it is pressed while writing: the editor shows where it goes and offers to open it.
  renderHTML: ({ mark, HTMLAttributes }) => (mayLink(String(mark.attrs.href)) ? ["a", mergeAttributes(HTMLAttributes, { rel: "noreferrer nofollow" }), 0] : ["span", 0]),
});

/** An example, one of our videos, a whiteboard, a page or a file, on its own line. Its name is what a Claude reads. */
export const Placed = Node.create({
  name: "placed", group: "placed", atom: true, selectable: true, draggable: true,
  addAttributes: () => ({ what: { default: "swipe", rendered: false }, id: { default: "", rendered: false }, name: { default: "Untitled", rendered: false }, picture: { default: false, rendered: false } }),
  parseHTML: () => [{ tag: "div[data-placed]", getAttrs: (el) => { const to = readAddress(`hub:${el.getAttribute("data-placed")}`); return to ? { ...to, name: el.textContent || "Untitled", picture: el.hasAttribute("data-picture") } : false; } }],
  renderHTML: ({ node: { attrs: a } }) => ["div", { "data-placed": refAddress(a.what, a.id).slice(4), ...(a.picture ? { "data-picture": "" } : {}) }, String(a.name)],
});

/* ------------------------------------------------ tables: a plain grid whose top row is its heading */
const ROLES: Record<string, string> = { table: "table", tableRow: "row", tableHeader: "header_cell", tableCell: "cell" };
const TableRoles = Extension.create({ name: "tableRoles", extendNodeSchema: (e: { name: string }) => (ROLES[e.name] ? { tableRole: ROLES[e.name] } : {}) });
const Table = Node.create({ name: "table", group: "block", content: "tableRow+", isolating: true, parseHTML: () => [{ tag: "table" }], renderHTML: ({ HTMLAttributes }) => ["div", { class: "tablebox" }, ["table", HTMLAttributes, ["tbody", 0]]] });
const TableRow = Node.create({ name: "tableRow", content: "(tableHeader | tableCell)+", parseHTML: () => [{ tag: "tr" }], renderHTML: ({ HTMLAttributes }) => ["tr", HTMLAttributes, 0] });
const box = (name: string, tag: "th" | "td") => Node.create({
  name, content: "inline*", isolating: true,
  addAttributes: () => ({
    align: { default: null, parseHTML: (el: HTMLElement) => /^(left|center|right)$/.exec(el.style.textAlign || el.getAttribute("align") || "")?.[0] ?? null, renderHTML: (a: Record<string, unknown>) => (a.align ? { style: `text-align:${String(a.align)}` } : {}) },
    colspan: { default: 1, rendered: false }, rowspan: { default: 1, rendered: false }, colwidth: { default: null, rendered: false }, // the table tools need these three to be there
  }),
  parseHTML: () => [{ tag }], renderHTML: ({ HTMLAttributes }) => [tag, HTMLAttributes, 0],
});

/** "[] " at the start of a line, or of something already in a list, makes a tick list. */
const Tick = TaskItem.extend({
  addInputRules() {
    return [new InputRule({ find: /^\s*\[([ xX]?)\]\s$/, handler: ({ range, match, chain, state }) => {
      const $at = state.doc.resolve(range.from); if ($at.parent.type.name !== "paragraph" || $at.node(-1).type === this.type) return null;
      chain().deleteRange(range).toggleList("taskList", "taskItem").updateAttributes("taskItem", { checked: /x/i.test(match[1]!) }).run();
    } })];
  },
});

/** Everything a page can hold. */
export const blocks = (): Extensions => [
  StarterKit.configure({ document: false, heading: false, code: false, link: false, underline: false, codeBlock: { HTMLAttributes: { spellcheck: "false" } }, dropcursor: { color: "var(--act)", width: 3 }, undoRedo: { depth: 300, newGroupDelay: 600 } }),
  Page, Heading, Code, Link, TaskList, Tick.configure({ nested: true, a11y: { checkboxLabel: (n) => n.firstChild?.textContent || "Empty line" } }), Table, TableRow, box("tableHeader", "th"), box("tableCell", "td"), TableRoles,
];
export const schemaOf = () => getSchema([...blocks(), Placed]);
